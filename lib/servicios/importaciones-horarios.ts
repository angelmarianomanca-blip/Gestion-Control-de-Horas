import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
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

const MAX_BYTES_DOC = 6 * 1024 * 1024;

/**
 * Valida PDF o imagen (JPG, PNG, WebP) por bytes mágicos y devuelve el MIME real.
 */
export function validarArchivoDocumento(buffer: Buffer, mimeType?: string): string {
  if (buffer.byteLength > MAX_BYTES_DOC) {
    throw new ApiError(
      413,
      'ARCHIVO_DEMASIADO_GRANDE',
      'El archivo supera el límite máximo permitido de 6 MB.'
    );
  }
  const firmaAscii = buffer.subarray(0, 5).toString('ascii');
  if (firmaAscii === '%PDF-') {
    return 'application/pdf';
  }
  // PNG: 89 50 4E 47
  if (
    buffer.byteLength >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (
    buffer.byteLength >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.byteLength >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  // Fallback seguro si el navegador envió mimeType de imagen válida
  if (mimeType && /^image\/(jpeg|jpg|png|webp)$/i.test(mimeType)) {
    return mimeType.toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeType.toLowerCase();
  }

  throw new ApiError(
    422,
    'ARCHIVO_INVALIDO',
    'Subí un archivo PDF o una imagen válida (JPG, PNG o WebP).'
  );
}

export function validarArchivoPdf(buffer: Buffer, mimeType?: string): string {
  return validarArchivoDocumento(buffer, mimeType);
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
  archivosAgregados?: string[];
}

export interface ResumenBorradorHorarios {
  id: number;
  archivoNombre: string;
  nombreDetectado: string;
  cantidadTurnos: number;
  desde: string | null;
  hasta: string | null;
  archivosAgregados: string[];
  createdAt: string;
}

/**
 * Lista los borradores de quincena/horarios abiertos del usuario para seguir sumando semanas.
 */
export async function listarBorradoresHorarios(
  usuario: UsuarioSesion
): Promise<ResumenBorradorHorarios[]> {
  return listarImportacionesHorariosPorEstado(usuario, 'borrador', 20);
}

/**
 * Lista el historial de quincenas ya confirmadas del usuario para controlarlas cuando quiera.
 */
export async function listarHistorialHorarios(
  usuario: UsuarioSesion
): Promise<ResumenBorradorHorarios[]> {
  return listarImportacionesHorariosPorEstado(usuario, 'confirmada', 10);
}

async function listarImportacionesHorariosPorEstado(
  usuario: UsuarioSesion,
  estado: 'borrador' | 'confirmada',
  limite: number
): Promise<ResumenBorradorHorarios[]> {
  const db = obtenerDb();
  const rows = await db
    .select()
    .from(importaciones)
    .where(
      and(
        eq(importaciones.usuarioId, usuario.id),
        eq(importaciones.tipo, 'horarios'),
        eq(importaciones.estado, estado)
      )
    )
    .orderBy(desc(importaciones.id))
    .limit(limite);

  return rows.map((r) => {
    const prop = JSON.parse(r.propuesta) as PropuestaHorarios;
    const fechas = prop.turnos
      .map((t) => t.fecha)
      .filter(Boolean)
      .sort();
    return {
      id: r.id,
      archivoNombre: r.archivoNombre,
      nombreDetectado: prop.nombreDetectado || 'Sin nombre',
      cantidadTurnos: prop.turnos.length,
      desde: fechas[0] ?? null,
      hasta: fechas[fechas.length - 1] ?? null,
      archivosAgregados: prop.archivosAgregados?.length ? prop.archivosAgregados : [r.archivoNombre],
      createdAt: r.createdAt
    };
  });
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
    importacionId?: number;
  }
) {
  const perfil = await exigirPerfilCompleto(usuario.id);
  const mimeReal = validarArchivoDocumento(args.archivoBuffer, args.mimeType);

  const db = obtenerDb();
  const nombreBuscado = (args.nombreObjetivo || perfil.nombrePlanilla).trim();
  const hashBase = crypto
    .createHash('sha256')
    .update(args.archivoBuffer)
    .update(`|${nombreBuscado.toLowerCase()}`)
    .digest('hex');

  // Si NO se está sumando a un borrador existente, reutilizar borrador idéntico si ya existe
  if (!args.importacionId) {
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
  }

  const mesSugerido = args.mesSugerido || obtenerMesActualArgentina();
  const prompt = construirPromptHorarios({
    nombrePlanilla: nombreBuscado,
    alias: perfil.aliasPlanilla,
    mesSugerido
  });

  const { data: resultadoIa, modelo } = await extraerJsonDePdf<RespuestaIaHorarios>({
    pdf: args.archivoBuffer,
    mimeType: mimeReal,
    prompt,
    schema: RESPONSE_SCHEMA_HORARIOS,
    zod: esquemaRespuestaIaHorarios
  });

  if (!resultadoIa.empleadoEncontrado) {
    // Si es un borrador nuevo, guardamos registro de intento; si es anexo, no ensuciamos el borrador activo
    let impIdErr: number | null = args.importacionId ?? null;
    if (!args.importacionId) {
      const nowErr = new Date().toISOString();
      const [creadaErr] = await db
        .insert(importaciones)
        .values({
          usuarioId: usuario.id,
          tipo: 'horarios',
          archivoNombre: args.archivoNombre,
          archivoHash: hashBase,
          tamanio: args.archivoBuffer.byteLength,
          modelo,
          estado: 'descartada',
          resultadoIa: JSON.stringify(resultadoIa),
          propuesta: JSON.stringify({
            nombreDetectado: nombreBuscado,
            coincidencia: 0,
            politicaConflicto: 'omitir',
            turnos: [],
            empleadosDetectados: resultadoIa.empleadosDetectados,
            advertencias: resultadoIa.advertencias
          }),
          createdAt: nowErr
        })
        .returning();
      impIdErr = creadaErr.id;
    }

    throw new ApiError(
      422,
      'EMPLEADO_NO_ENCONTRADO_EN_PDF',
      `No encontramos a «${nombreBuscado}» en el archivo. Elegí uno de los nombres detectados y volvé a intentar.`,
      {
        importacionId: impIdErr,
        empleadosDetectados: resultadoIa.empleadosDetectados
      }
    );
  }

  // MODO ACUMULATIVO: sumar esta nueva semana al borrador abierto de la quincena
  if (args.importacionId) {
    const [borradorExistente] = await db
      .select()
      .from(importaciones)
      .where(
        and(
          eq(importaciones.id, args.importacionId),
          eq(importaciones.usuarioId, usuario.id),
          eq(importaciones.tipo, 'horarios'),
          eq(importaciones.estado, 'borrador')
        )
      )
      .limit(1);

    if (!borradorExistente) {
      throw new ApiError(404, 'NO_ENCONTRADO', 'El borrador seleccionado ya no está abierto.');
    }

    const actual = JSON.parse(borradorExistente.propuesta) as PropuestaHorarios;
    const porFecha = new Map<string, TurnoIa>();
    for (const t of actual.turnos) {
      porFecha.set(t.fecha, t);
    }
    for (const nuevo of resultadoIa.turnos) {
      const previo = porFecha.get(nuevo.fecha);
      // Si la fecha ya existía, conservamos las extras y el gerente que el usuario haya anotado
      porFecha.set(nuevo.fecha, {
        ...nuevo,
        extrasAntesMin: previo?.extrasAntesMin ?? nuevo.extrasAntesMin ?? 0,
        extrasDespuesMin: previo?.extrasDespuesMin ?? nuevo.extrasDespuesMin ?? 0,
        gerenteAutoriza: previo?.gerenteAutoriza || nuevo.gerenteAutoriza || ''
      });
    }

    const turnosCombinados = Array.from(porFecha.values()).sort((a, b) =>
      a.fecha.localeCompare(b.fecha)
    );
    const archivos = Array.from(
      new Set([
        ...(actual.archivosAgregados?.length ? actual.archivosAgregados : [borradorExistente.archivoNombre]),
        args.archivoNombre
      ])
    );

    const propuestaCombinada: PropuestaHorarios = {
      ...actual,
      nombreDetectado: actual.nombreDetectado || resultadoIa.nombreDetectado || nombreBuscado,
      turnos: turnosCombinados,
      empleadosDetectados: Array.from(
        new Set([...(actual.empleadosDetectados ?? []), ...resultadoIa.empleadosDetectados])
      ),
      advertencias: Array.from(
        new Set([...(actual.advertencias ?? []), ...resultadoIa.advertencias])
      ),
      archivosAgregados: archivos
    };

    await db
      .update(importaciones)
      .set({
        archivoNombre: `${archivos.length} archivos (${archivos[archivos.length - 1]})`,
        propuesta: JSON.stringify(propuestaCombinada)
      })
      .where(eq(importaciones.id, borradorExistente.id));

    const detalle = await obtenerImportacionPorId(usuario, borradorExistente.id);
    return { reutilizada: false, acumulada: true, importacion: detalle };
  }

  const propuesta: PropuestaHorarios = {
    nombreDetectado: resultadoIa.nombreDetectado || nombreBuscado,
    coincidencia: resultadoIa.coincidencia ?? 0.95,
    politicaConflicto: 'omitir',
    turnos: resultadoIa.turnos.sort((a, b) => a.fecha.localeCompare(b.fecha)),
    empleadosDetectados: resultadoIa.empleadosDetectados,
    advertencias: resultadoIa.advertencias,
    archivosAgregados: [args.archivoNombre]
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
