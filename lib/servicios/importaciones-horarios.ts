import crypto from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import { importaciones, jornadas } from '@/lib/db/schema';
import { ApiError } from '@/lib/errores';
import {
  esquemaEditarImportacionHorarios,
  esquemaRespuestaIaHorarios,
  type RespuestaIaHorarios,
  type TurnoIa
} from '@/lib/esquemas/ia';
import {
  calcularFranjaRealConExtras,
  clasificarJornada
} from '@/lib/dominio/clasificador-jornada';
import { calcularImporteEstimadoDia } from '@/lib/dominio/motor-liquidacion';
import { extraerJsonDePdf, RESPONSE_SCHEMA_HORARIOS } from '@/lib/ia/gemini';
import { construirPromptHorarios } from '@/lib/ia/prompts';
import { obtenerMesActualArgentina } from '@/lib/formato';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { registrarAuditoria } from './auditoria';
import { resolverEscalaVigente } from './escalas';
import { obtenerTodosFeriadosDominio } from './feriados';
import { esFechaEnPeriodoCerrado } from './jornadas';
import { exigirPerfilCompleto } from './perfiles';

const MAX_BYTES_PDF = 4 * 1024 * 1024;

export function validarArchivoPdf(buffer: Buffer, mimeType?: string) {
  if (buffer.byteLength > MAX_BYTES_PDF) {
    throw new ApiError(
      413,
      'ARCHIVO_DEMASIADO_GRANDE',
      'El archivo PDF supera el límite máximo permitido de 4 MB.'
    );
  }
  const firma = buffer.subarray(0, 5).toString('ascii');
  if (firma !== '%PDF-' || (mimeType && mimeType !== 'application/pdf' && mimeType !== '')) {
    throw new ApiError(
      422,
      'ARCHIVO_INVALIDO',
      'El archivo subido no es un documento PDF válido (%PDF-).'
    );
  }
}

export interface TurnoPropuestaEnriquecido extends TurnoIa {
  inicioReal: string | null;
  finReal: string | null;
  minutosTotales: number;
  minutosNocturnos: number;
  minutosFeriado: number;
  minutosAdicionales: number;
  esFeriado: boolean;
  nombreFeriado: string | null;
  importeEstimado: number;
  conflicto: boolean;
  periodoCerrado: boolean;
}

export interface PropuestaHorarios {
  nombreDetectado: string;
  coincidencia: number;
  politicaConflicto: 'omitir' | 'reemplazar';
  turnos: TurnoIa[];
  empleadosDetectados: string[];
  advertencias: string[];
}

async function enriquecerPropuestaHorarios(
  usuarioId: number,
  propuesta: PropuestaHorarios
) {
  const db = obtenerDb();
  const feriadosDom = await obtenerTodosFeriadosDominio(db);
  const perfil = await exigirPerfilCompleto(usuarioId).catch(() => null);
  const turnosEnriquecidos: TurnoPropuestaEnriquecido[] = [];

  for (const t of propuesta.turnos) {
    const extA = Math.max(0, Number(t.extrasAntesMin) || 0);
    const extD = Math.max(0, Number(t.extrasDespuesMin) || 0);
    const real =
      !t.esFranco && t.entrada && t.salida
        ? calcularFranjaRealConExtras(t.entrada, t.salida, extA, extD)
        : { inicio: null, fin: null };

    let clasif = null;
    if (!t.esFranco && real.inicio && real.fin) {
      try {
        clasif = clasificarJornada(
          {
            fecha: t.fecha,
            tipo: 'trabajada',
            inicio: real.inicio,
            fin: real.fin,
            programadoInicio: t.entrada ?? null,
            programadoFin: t.salida ?? null,
            extrasAntesMin: extA,
            extrasDespuesMin: extD,
            gerenteAutoriza: t.gerenteAutoriza || null
          },
          feriadosDom
        );
      } catch {
        clasif = null;
      }
    }

    const escala = await resolverEscalaVigente(db, t.fecha.slice(0, 7)).catch(() => null);
    const importeEstimado = clasif
      ? calcularImporteEstimadoDia(clasif, escala, perfil, t.fecha.slice(0, 7))
      : 0;

    const [existente] = await db
      .select({ id: jornadas.id })
      .from(jornadas)
      .where(and(eq(jornadas.usuarioId, usuarioId), eq(jornadas.fecha, t.fecha)))
      .limit(1);

    const periodoCerrado = await esFechaEnPeriodoCerrado(db, usuarioId, t.fecha);

    turnosEnriquecidos.push({
      ...t,
      extrasAntesMin: extA,
      extrasDespuesMin: extD,
      gerenteAutoriza: t.gerenteAutoriza || '',
      inicioReal: real.inicio,
      finReal: real.fin,
      minutosTotales: clasif?.minutosTotales ?? 0,
      minutosNocturnos: clasif?.minutosNocturnos ?? 0,
      minutosFeriado: clasif?.minutosFeriado ?? 0,
      minutosAdicionales: clasif?.minutosAdicionales ?? 0,
      esFeriado: clasif?.esFeriado ?? false,
      nombreFeriado: clasif?.nombreFeriado ?? null,
      importeEstimado,
      conflicto: Boolean(existente),
      periodoCerrado
    });
  }

  return {
    ...propuesta,
    turnos: turnosEnriquecidos
  };
}

/**
 * Implementa RF-H1 a RF-H3 y Regla 6.1.4: recibe PDF de horarios, extrae con Gemini,
 * clasifica en servidor y guarda borrador editable.
 */
export async function importarPdfHorarios(
  usuario: UsuarioSesion,
  args: {
    archivoBuffer: Buffer;
    archivoNombre: string;
    mimeType?: string;
    mesSugerido?: string;
    nombreObjetivo?: string;
  }
) {
  const perfil = await exigirPerfilCompleto(usuario.id);
  validarArchivoPdf(args.archivoBuffer, args.mimeType);

  const db = obtenerDb();
  const nombreBuscado = (args.nombreObjetivo || perfil.nombrePlanilla).trim();
  const hashBase = crypto
    .createHash('sha256')
    .update(args.archivoBuffer)
    .update(`|${nombreBuscado.toLowerCase()}`)
    .digest('hex');

  // Reutilizar borrador idéntico del usuario si existe (Sección 9.3 / 11.6)
  const [existenteBorrador] = await db
    .select()
    .from(importaciones)
    .where(
      and(
        eq(importaciones.usuarioId, usuario.id),
        eq(importaciones.tipo, 'horarios'),
        eq(importaciones.estado, 'borrador'),
        eq(importaciones.archivoHash, hashBase)
      )
    )
    .limit(1);

  if (existenteBorrador) {
    const detalle = await obtenerImportacionPorId(usuario, existenteBorrador.id);
    return { reutilizada: true, importacion: detalle };
  }

  const mesSugerido = args.mesSugerido || obtenerMesActualArgentina();
  const prompt = construirPromptHorarios({
    nombrePlanilla: nombreBuscado,
    alias: perfil.aliasPlanilla,
    mesSugerido
  });

  const { data: resultadoIa, modelo } = await extraerJsonDePdf<RespuestaIaHorarios>({
    pdf: args.archivoBuffer,
    prompt,
    schema: RESPONSE_SCHEMA_HORARIOS,
    zod: esquemaRespuestaIaHorarios
  });

  const propuesta: PropuestaHorarios = {
    nombreDetectado: resultadoIa.nombreDetectado || nombreBuscado,
    coincidencia: resultadoIa.coincidencia ?? 0.95,
    politicaConflicto: 'omitir',
    turnos: resultadoIa.turnos,
    empleadosDetectados: resultadoIa.empleadosDetectados,
    advertencias: resultadoIa.advertencias
  };

  const now = new Date().toISOString();
  const [creada] = await db
    .insert(importaciones)
    .values({
      usuarioId: usuario.id,
      tipo: 'horarios',
      archivoNombre: args.archivoNombre,
      archivoHash: hashBase,
      tamanio: args.archivoBuffer.byteLength,
      modelo,
      estado: 'borrador',
      resultadoIa: JSON.stringify(resultadoIa),
      propuesta: JSON.stringify(propuesta),
      createdAt: now
    })
    .returning();

  if (!resultadoIa.empleadoEncontrado) {
    throw new ApiError(
      422,
      'EMPLEADO_NO_ENCONTRADO_EN_PDF',
      `No encontramos a «${nombreBuscado}» en el PDF de horarios. Elegí un nombre detectado y reprocesá.`,
      {
        importacionId: creada.id,
        empleadosDetectados: resultadoIa.empleadosDetectados
      }
    );
  }

  const detalle = await obtenerImportacionPorId(usuario, creada.id);
  return { reutilizada: false, importacion: detalle };
}

/**
 * Implementa RF-H3 y RF-E4: devuelve una importación propia (horarios o convenio) con propuesta en vivo.
 */
export async function obtenerImportacionPorId(usuario: UsuarioSesion, id: number) {
  const db = obtenerDb();
  const [imp] = await db
    .select()
    .from(importaciones)
    .where(and(eq(importaciones.id, id), eq(importaciones.usuarioId, usuario.id)))
    .limit(1);

  if (!imp) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Importación no encontrada.');
  }

  if (imp.tipo === 'horarios') {
    const propuesta = JSON.parse(imp.propuesta) as PropuestaHorarios;
    const enriquecida = await enriquecerPropuestaHorarios(usuario.id, propuesta);
    return {
      id: imp.id,
      tipo: imp.tipo,
      archivoNombre: imp.archivoNombre,
      tamanio: imp.tamanio,
      modelo: imp.modelo,
      estado: imp.estado,
      propuesta: enriquecida,
      confirmadaAt: imp.confirmadaAt,
      createdAt: imp.createdAt
    };
  }

  return {
    id: imp.id,
    tipo: imp.tipo,
    archivoNombre: imp.archivoNombre,
    tamanio: imp.tamanio,
    modelo: imp.modelo,
    estado: imp.estado,
    propuesta: JSON.parse(imp.propuesta),
    confirmadaAt: imp.confirmadaAt,
    createdAt: imp.createdAt
  };
}

/**
 * Implementa RF-H3: guarda ediciones del usuario sobre el borrador de importación de horarios.
 */
export async function editarImportacionHorarios(
  usuario: UsuarioSesion,
  id: number,
  datosSinValidar: unknown
) {
  const input = esquemaEditarImportacionHorarios.parse(datosSinValidar);
  const db = obtenerDb();

  const [imp] = await db
    .select()
    .from(importaciones)
    .where(and(eq(importaciones.id, id), eq(importaciones.usuarioId, usuario.id)))
    .limit(1);

  if (!imp) throw new ApiError(404, 'NO_ENCONTRADO', 'Importación no encontrada.');
  if (imp.estado !== 'borrador') {
    throw new ApiError(409, 'IMPORTACION_PROCESADA', 'Esta importación ya fue confirmada o descartada.');
  }

  const actual = JSON.parse(imp.propuesta) as PropuestaHorarios;
  const nuevaPropuesta: PropuestaHorarios = {
    ...actual,
    politicaConflicto: input.politicaConflicto ?? actual.politicaConflicto,
    turnos: input.turnos ?? actual.turnos
  };

  await db
    .update(importaciones)
    .set({ propuesta: JSON.stringify(nuevaPropuesta) })
    .where(eq(importaciones.id, id));

  return obtenerImportacionPorId(usuario, id);
}

/**
 * Implementa RF-H4 y RF-H5: confirma la importación de horarios en una transacción atómica.
 * Si cualquier fecha cae en período cerrado, hace rollback completo (Lista de Control 10.8.4).
 */
export async function confirmarImportacionHorarios(
  usuario: UsuarioSesion,
  id: number,
  politicaOverride?: 'omitir' | 'reemplazar'
) {
  const db = obtenerDb();
  const now = new Date().toISOString();

  return await db.transaction(async (tx) => {
    const [imp] = await tx
      .select()
      .from(importaciones)
      .where(and(eq(importaciones.id, id), eq(importaciones.usuarioId, usuario.id)))
      .limit(1);

    if (!imp) throw new ApiError(404, 'NO_ENCONTRADO', 'Importación no encontrada.');
    if (imp.estado !== 'borrador') {
      throw new ApiError(409, 'IMPORTACION_PROCESADA', 'Esta importación ya fue confirmada o descartada.');
    }

    const propuesta = JSON.parse(imp.propuesta) as PropuestaHorarios;
    const politica = politicaOverride ?? propuesta.politicaConflicto ?? 'omitir';
    const feriadosDom = await obtenerTodosFeriadosDominio(tx);

    let creadas = 0;
    let omitidas = 0;
    let reemplazadas = 0;

    for (const t of propuesta.turnos) {
      if (await esFechaEnPeriodoCerrado(tx, usuario.id, t.fecha)) {
        throw new ApiError(
          409,
          'PERIODO_CERRADO',
          `La fecha ${t.fecha} pertenece a una liquidación cerrada. Se canceló la importación completa.`
        );
      }

      const existentes = await tx
        .select({ id: jornadas.id })
        .from(jornadas)
        .where(and(eq(jornadas.usuarioId, usuario.id), eq(jornadas.fecha, t.fecha)));

      if (existentes.length > 0) {
        if (politica === 'omitir') {
          omitidas++;
          continue;
        }
        await tx
          .delete(jornadas)
          .where(and(eq(jornadas.usuarioId, usuario.id), eq(jornadas.fecha, t.fecha)));
        reemplazadas += existentes.length;
      }

      const extA = Math.max(0, Number(t.extrasAntesMin) || 0);
      const extD = Math.max(0, Number(t.extrasDespuesMin) || 0);
      const real =
        !t.esFranco && t.entrada && t.salida
          ? calcularFranjaRealConExtras(t.entrada, t.salida, extA, extD)
          : { inicio: null, fin: null };

      const tipo = t.esFranco
        ? t.esVacaciones
          ? 'licencia_anual'
          : 'franco'
        : 'trabajada';

      const clasif = clasificarJornada(
        {
          fecha: t.fecha,
          tipo,
          inicio: real.inicio,
          fin: real.fin,
          programadoInicio: t.esFranco ? null : (t.entrada ?? null),
          programadoFin: t.esFranco ? null : (t.salida ?? null),
          extrasAntesMin: extA,
          extrasDespuesMin: extD,
          gerenteAutoriza: t.gerenteAutoriza || null
        },
        feriadosDom
      );

      await tx.insert(jornadas).values({
        usuarioId: usuario.id,
        fecha: clasif.fecha,
        inicio: clasif.inicio,
        fin: clasif.fin,
        tipo: clasif.tipo,
        programadoInicio: t.esFranco ? null : (t.entrada ?? null),
        programadoFin: t.esFranco ? null : (t.salida ?? null),
        extrasAntesMin: clasif.extrasAntesMin,
        extrasDespuesMin: clasif.extrasDespuesMin,
        gerenteAutoriza: clasif.gerenteAutoriza,
        minutosTotales: clasif.minutosTotales,
        minutosNocturnos: clasif.minutosNocturnos,
        minutosFeriado: clasif.minutosFeriado,
        minutosAdicionales: clasif.minutosAdicionales,
        adicionalesManual: false,
        incumplida: clasif.incumplida,
        origen: 'pdf_ia',
        importacionId: imp.id,
        observacion: `Importado de ${imp.archivoNombre}`,
        createdAt: now
      });
      creadas++;
    }

    await tx
      .update(importaciones)
      .set({ estado: 'confirmada', confirmadaAt: now })
      .where(eq(importaciones.id, id));

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'importacion',
      entidadId: id,
      accion: 'CONFIRMAR',
      antes: { estado: 'borrador' },
      despues: { estado: 'confirmada', creadas, reemplazadas, omitidas }
    });

    return { importacionId: id, estado: 'confirmada', creadas, reemplazadas, omitidas };
  });
}

/**
 * Implementa RF-H5 y RF-E5: descarta una importación borrador (409 si ya fue procesada).
 */
export async function descartarImportacion(usuario: UsuarioSesion, id: number) {
  const db = obtenerDb();
  return await db.transaction(async (tx) => {
    const [imp] = await tx
      .select()
      .from(importaciones)
      .where(and(eq(importaciones.id, id), eq(importaciones.usuarioId, usuario.id)))
      .limit(1);

    if (!imp) throw new ApiError(404, 'NO_ENCONTRADO', 'Importación no encontrada.');
    if (imp.tipo === 'convenio' && usuario.rol !== 'admin') {
      throw new ApiError(403, 'SIN_PERMISO', 'Solo administradores pueden descartar importaciones de convenio.');
    }
    if (imp.estado !== 'borrador') {
      throw new ApiError(409, 'IMPORTACION_PROCESADA', 'Esta importación ya fue confirmada o descartada.');
    }

    await tx.update(importaciones).set({ estado: 'descartada' }).where(eq(importaciones.id, id));

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'importacion',
      entidadId: id,
      accion: 'DESCARTAR',
      antes: { estado: 'borrador' },
      despues: { estado: 'descartada' }
    });

    return { importacionId: id, estado: 'descartada' };
  });
}
