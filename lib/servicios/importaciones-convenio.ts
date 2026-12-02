import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import { escalaFilas, importaciones, versionesEscala } from '@/lib/db/schema';
import { ApiError } from '@/lib/errores';
import {
  esquemaEditarImportacionConvenio,
  esquemaRespuestaIaConvenio,
  type RespuestaIaConvenio
} from '@/lib/esquemas/ia';
import type { FilaEscalaInput, ParametrosEscala } from '@/lib/esquemas/escalas';
import {
  buscarFilaPuesto,
  PARAMETROS_ESCALA_DEFECTO,
  type EscalaDominio
} from '@/lib/dominio/motor-liquidacion';
import { extraerJsonDePdf, RESPONSE_SCHEMA_CONVENIO } from '@/lib/ia/gemini';
import { construirPromptConvenio } from '@/lib/ia/prompts';
import { obtenerMesActualArgentina } from '@/lib/formato';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { registrarAuditoria } from './auditoria';
import { obtenerEscalaPorId } from './escalas';
import { validarArchivoPdf } from './importaciones-horarios';

export interface ItemComparativaEscala {
  orden: number;
  puestos: Array<{ codigo: number; nombre: string }>;
  basicoAnterior: number | null;
  basicoNuevo: number;
  diffBasico: number | null;
  pctBasico: number | null;
  noRemAnterior: number | null;
  noRemNuevo: number;
  valorHoraAnterior: number | null;
  valorHoraNuevo: number;
  diffValorHora: number | null;
  pctValorHora: number | null;
  noRemHoraAnterior: number | null;
  noRemHoraNuevo: number;
  esNuevo: boolean;
}

export interface ComparativaEscala {
  escalaAnteriorId: number | null;
  escalaAnteriorNombre: string | null;
  filas: ItemComparativaEscala[];
  puestosFaltantes: Array<{ codigo: number; nombre: string }>;
  advertenciasValidacion: string[];
}

export interface PropuestaConvenio {
  nombre: string;
  convenio: string;
  rama: string;
  vigenciaDesde: string;
  parametros: ParametrosEscala;
  filas: FilaEscalaInput[];
  advertenciasIa: string[];
  comparativa: ComparativaEscala;
}

/**
 * Construye la comparativa «Antes vs. Después» y ejecuta las validaciones de Sección 9.3.
 */
export function construirComparativaEscalas(
  filasNuevas: FilaEscalaInput[],
  escalaVigente: EscalaDominio | null
): ComparativaEscala {
  const advertencias: string[] = [];
  const codigosNuevos = new Set<number>();

  const filasComp: ItemComparativaEscala[] = filasNuevas.map((f) => {
    for (const p of f.puestos) codigosNuevos.add(p.codigo);

    // Validar relación valorHora ≈ basicoMensual / 190 (±1%)
    const esperadoHora = f.basicoMensual / 190;
    const desvioHora = Math.abs(f.valorHora - esperadoHora) / esperadoHora;
    if (desvioHora > 0.01) {
      advertencias.push(
        `Fila ${f.orden} (${f.puestos[0]?.nombre}): valor hora difiere más de 1% respecto de básico / 190.`
      );
    }

    if (f.noRemMensual > 0) {
      const esperadoNr = f.noRemMensual / 190;
      const desvioNr = Math.abs(f.noRemHora - esperadoNr) / esperadoNr;
      if (desvioNr > 0.01) {
        advertencias.push(
          `Fila ${f.orden} (${f.puestos[0]?.nombre}): no remunerativo hora difiere más de 1% respecto de no rem. mensual / 190.`
        );
      }
    }

    const prev = escalaVigente
      ? f.puestos
          .map((p) => buscarFilaPuesto(escalaVigente, p.codigo)?.fila ?? null)
          .find((x) => x !== null) ?? null
      : null;

    const diffBasico = prev ? f.basicoMensual - prev.basicoMensual : null;
    const pctBasico =
      prev && prev.basicoMensual > 0
        ? Number((((f.basicoMensual - prev.basicoMensual) / prev.basicoMensual) * 100).toFixed(2))
        : null;

    const diffValorHora = prev ? f.valorHora - prev.valorHora : null;
    const pctValorHora =
      prev && prev.valorHora > 0
        ? Number((((f.valorHora - prev.valorHora) / prev.valorHora) * 100).toFixed(2))
        : null;

    if (pctBasico !== null && Math.abs(pctBasico) > 25) {
      advertencias.push(
        `Fila ${f.orden} (${f.puestos[0]?.nombre}): variación de básico del ${pctBasico}% (> 25%).`
      );
    }
    if (pctValorHora !== null && Math.abs(pctValorHora) > 25) {
      advertencias.push(
        `Fila ${f.orden} (${f.puestos[0]?.nombre}): variación de valor hora del ${pctValorHora}% (> 25%).`
      );
    }

    return {
      orden: f.orden,
      puestos: f.puestos,
      basicoAnterior: prev?.basicoMensual ?? null,
      basicoNuevo: f.basicoMensual,
      diffBasico,
      pctBasico,
      noRemAnterior: prev?.noRemMensual ?? null,
      noRemNuevo: f.noRemMensual,
      valorHoraAnterior: prev?.valorHora ?? null,
      valorHoraNuevo: f.valorHora,
      diffValorHora,
      pctValorHora,
      noRemHoraAnterior: prev?.noRemHora ?? null,
      noRemHoraNuevo: f.noRemHora,
      esNuevo: !prev
    };
  });

  const puestosFaltantes: Array<{ codigo: number; nombre: string }> = [];
  if (escalaVigente) {
    for (const filaAnt of escalaVigente.filas) {
      for (const p of filaAnt.puestos) {
        if (!codigosNuevos.has(p.codigo)) {
          puestosFaltantes.push(p);
        }
      }
    }
    if (puestosFaltantes.length > 0) {
      advertencias.push(
        `Faltan ${puestosFaltantes.length} puesto(s) presentes en la escala vigente: ${puestosFaltantes
          .slice(0, 5)
          .map((p) => `${p.nombre} (${p.codigo})`)
          .join(', ')}.`
      );
    }
  }

  return {
    escalaAnteriorId: escalaVigente?.id ?? null,
    escalaAnteriorNombre: escalaVigente?.nombre ?? null,
    filas: filasComp,
    puestosFaltantes,
    advertenciasValidacion: advertencias
  };
}

/**
 * Implementa RF-E3 y RF-E4 (solo Admin): sube PDF de convenio, extrae con Gemini,
 * convierte a centavos enteros y arma comparativa «Antes vs. Después».
 */
export async function importarPdfConvenio(
  usuario: UsuarioSesion,
  args: { archivoBuffer: Buffer; archivoNombre: string; mimeType?: string }
) {
  if (usuario.rol !== 'admin') {
    throw new ApiError(403, 'SIN_PERMISO', 'Solo administradores pueden importar escalas salariales.');
  }

  validarArchivoPdf(args.archivoBuffer, args.mimeType);
  const db = obtenerDb();
  const hash = crypto.createHash('sha256').update(args.archivoBuffer).digest('hex');

  const [existente] = await db
    .select()
    .from(importaciones)
    .where(
      and(
        eq(importaciones.usuarioId, usuario.id),
        eq(importaciones.tipo, 'convenio'),
        eq(importaciones.estado, 'borrador'),
        eq(importaciones.archivoHash, hash)
      )
    )
    .limit(1);

  if (existente) {
    return {
      reutilizada: true,
      importacion: {
        id: existente.id,
        tipo: existente.tipo,
        archivoNombre: existente.archivoNombre,
        modelo: existente.modelo,
        estado: existente.estado,
        propuesta: JSON.parse(existente.propuesta) as PropuestaConvenio,
        createdAt: existente.createdAt
      }
    };
  }

  const { data: resultadoIa, modelo } = await extraerJsonDePdf<RespuestaIaConvenio>({
    pdf: args.archivoBuffer,
    prompt: construirPromptConvenio(),
    schema: RESPONSE_SCHEMA_CONVENIO,
    zod: esquemaRespuestaIaConvenio
  });

  if (resultadoIa.filas.length === 0) {
    throw new ApiError(
      422,
      'VALIDACION',
      'No se detectaron categorías en el PDF de escala salarial.'
    );
  }

  const filasCents: FilaEscalaInput[] = resultadoIa.filas.map((f, idx) => ({
    orden: idx + 1,
    puestos: f.puestos,
    basicoMensual: Math.round(f.basicoMensual * 100),
    noRemMensual: Math.round(f.noRemMensual * 100),
    valorHora: Math.round(f.valorHora * 100),
    noRemHora: Math.round(f.noRemHora * 100),
    baseObraSocialMensual: Math.round(f.basicoMensual * 100)
  }));

  // Validar códigos únicos (bloqueante)
  const cods = new Set<number>();
  for (const f of filasCents) {
    for (const p of f.puestos) {
      if (cods.has(p.codigo)) {
        throw new ApiError(422, 'VALIDACION', `Código de puesto duplicado en PDF: ${p.codigo}.`);
      }
      cods.add(p.codigo);
    }
  }

  const [ultimaEscalaRow] = await db
    .select({ id: versionesEscala.id })
    .from(versionesEscala)
    .where(eq(versionesEscala.activa, true))
    .orderBy(desc(versionesEscala.vigenciaDesde))
    .limit(1);

  const escalaVigente = ultimaEscalaRow ? await obtenerEscalaPorId(ultimaEscalaRow.id) : null;
  const comparativa = construirComparativaEscalas(filasCents, escalaVigente);

  const vigenciaDesde = resultadoIa.mesVigencia || obtenerMesActualArgentina();
  const parametros: ParametrosEscala = {
    ...(escalaVigente?.parametros ?? {
      ...PARAMETROS_ESCALA_DEFECTO,
      adicNocturnoHora: 73633,
      adicNocturnoNoRemHora: 1620
    }),
    ...(resultadoIa.jornadaNocturna
      ? {
          adicNocturnoHora: Math.round(resultadoIa.jornadaNocturna.valorHora * 100),
          adicNocturnoNoRemHora: Math.round(resultadoIa.jornadaNocturna.noRemHora * 100)
        }
      : {}),
    ...(resultadoIa.articulos?.presentismoPct !== undefined
      ? { pctPresentismo: Math.round(resultadoIa.articulos.presentismoPct * 100) }
      : {}),
    ...(resultadoIa.articulos?.antiguedadPctPorAnio !== undefined
      ? { pctAntiguedadPorAnio: Math.round(resultadoIa.articulos.antiguedadPctPorAnio * 100) }
      : {}),
    ...(resultadoIa.articulos?.antiguedadAniosMinimos !== undefined
      ? { aniosMinimosAntiguedad: resultadoIa.articulos.antiguedadAniosMinimos }
      : {}),
    ...(resultadoIa.articulos?.feriadoRecargoVeces !== undefined
      ? { pctRecargoFeriado: Math.round(resultadoIa.articulos.feriadoRecargoVeces * 10000) }
      : {})
  };

  const propuesta: PropuestaConvenio = {
    nombre: `Escala ${vigenciaDesde} — ${resultadoIa.rama || 'Servicios Rápidos'} (PDF IA)`,
    convenio: resultadoIa.convenio || '329/2000',
    rama: resultadoIa.rama || 'Servicios Rápidos',
    vigenciaDesde,
    parametros,
    filas: filasCents,
    advertenciasIa: resultadoIa.advertencias,
    comparativa
  };

  const now = new Date().toISOString();
  const [creada] = await db
    .insert(importaciones)
    .values({
      usuarioId: usuario.id,
      tipo: 'convenio',
      archivoNombre: args.archivoNombre,
      archivoHash: hash,
      tamanio: args.archivoBuffer.byteLength,
      modelo,
      estado: 'borrador',
      resultadoIa: JSON.stringify(resultadoIa),
      propuesta: JSON.stringify(propuesta),
      createdAt: now
    })
    .returning();

  return {
    reutilizada: false,
    importacion: {
      id: creada.id,
      tipo: creada.tipo,
      archivoNombre: creada.archivoNombre,
      modelo: creada.modelo,
      estado: creada.estado,
      propuesta,
      createdAt: creada.createdAt
    }
  };
}

/**
 * Implementa RF-E4: edita valores de la propuesta de escala antes de confirmar y recalcula comparativa.
 */
export async function editarImportacionConvenio(
  usuario: UsuarioSesion,
  id: number,
  datosSinValidar: unknown
) {
  if (usuario.rol !== 'admin') {
    throw new ApiError(403, 'SIN_PERMISO', 'Solo administradores pueden editar importaciones de convenio.');
  }
  const input = esquemaEditarImportacionConvenio.parse(datosSinValidar);
  const db = obtenerDb();

  const [imp] = await db
    .select()
    .from(importaciones)
    .where(and(eq(importaciones.id, id), eq(importaciones.usuarioId, usuario.id)))
    .limit(1);

  if (!imp || imp.tipo !== 'convenio') {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Importación de convenio no encontrada.');
  }
  if (imp.estado !== 'borrador') {
    throw new ApiError(409, 'IMPORTACION_PROCESADA', 'La importación ya fue procesada.');
  }

  const actual = JSON.parse(imp.propuesta) as PropuestaConvenio;
  const filasFinales = input.filas ?? actual.filas;
  const escalaVigente = actual.comparativa.escalaAnteriorId
    ? await obtenerEscalaPorId(actual.comparativa.escalaAnteriorId).catch(() => null)
    : null;

  const nuevaPropuesta: PropuestaConvenio = {
    ...actual,
    nombre: input.nombre ?? actual.nombre,
    vigenciaDesde: input.vigenciaDesde ?? actual.vigenciaDesde,
    parametros: {
      ...actual.parametros,
      adicNocturnoHora: input.adicNocturnoHora ?? actual.parametros.adicNocturnoHora,
      adicNocturnoNoRemHora: input.adicNocturnoNoRemHora ?? actual.parametros.adicNocturnoNoRemHora
    },
    filas: filasFinales,
    comparativa: construirComparativaEscalas(filasFinales, escalaVigente)
  };

  await db
    .update(importaciones)
    .set({ propuesta: JSON.stringify(nuevaPropuesta) })
    .where(eq(importaciones.id, id));

  return {
    id: imp.id,
    tipo: imp.tipo,
    archivoNombre: imp.archivoNombre,
    modelo: imp.modelo,
    estado: imp.estado,
    propuesta: nuevaPropuesta,
    createdAt: imp.createdAt
  };
}

/**
 * Implementa RF-E5: aplica la nueva escala en una transacción atómica sin alterar liquidaciones cerradas.
 */
export async function confirmarImportacionConvenio(
  usuario: UsuarioSesion,
  id: number,
  vigenciaOverride?: string
) {
  if (usuario.rol !== 'admin') {
    throw new ApiError(403, 'SIN_PERMISO', 'Solo administradores pueden confirmar escalas.');
  }
  const db = obtenerDb();
  const now = new Date().toISOString();

  return await db.transaction(async (tx) => {
    const [imp] = await tx
      .select()
      .from(importaciones)
      .where(and(eq(importaciones.id, id), eq(importaciones.usuarioId, usuario.id)))
      .limit(1);

    if (!imp || imp.tipo !== 'convenio') {
      throw new ApiError(404, 'NO_ENCONTRADO', 'Importación de convenio no encontrada.');
    }
    if (imp.estado !== 'borrador') {
      throw new ApiError(409, 'IMPORTACION_PROCESADA', 'Esta importación ya fue confirmada o descartada.');
    }

    const propuesta = JSON.parse(imp.propuesta) as PropuestaConvenio;
    const vigenciaDesde = vigenciaOverride || propuesta.vigenciaDesde;

    const [dup] = await tx
      .select({ id: versionesEscala.id })
      .from(versionesEscala)
      .where(
        and(eq(versionesEscala.activa, true), eq(versionesEscala.vigenciaDesde, vigenciaDesde))
      )
      .limit(1);

    if (dup) {
      throw new ApiError(
        409,
        'VIGENCIA_DUPLICADA',
        `Ya existe una escala activa con vigencia desde ${vigenciaDesde}.`
      );
    }

    const [version] = await tx
      .insert(versionesEscala)
      .values({
        nombre: propuesta.nombre,
        convenio: propuesta.convenio,
        rama: propuesta.rama,
        vigenciaDesde,
        origen: 'pdf_ia',
        parametros: JSON.stringify(propuesta.parametros),
        parcial: false,
        activa: true,
        importacionId: imp.id,
        creadoPorId: usuario.id,
        createdAt: now
      })
      .returning();

    for (const fila of propuesta.filas) {
      await tx.insert(escalaFilas).values({
        versionEscalaId: version.id,
        orden: fila.orden,
        puestos: JSON.stringify(fila.puestos),
        basicoMensual: fila.basicoMensual,
        noRemMensual: fila.noRemMensual,
        valorHora: fila.valorHora,
        noRemHora: fila.noRemHora,
        baseObraSocialMensual: fila.baseObraSocialMensual ?? fila.basicoMensual,
        createdAt: now
      });
    }

    await tx
      .update(importaciones)
      .set({ estado: 'confirmada', confirmadaAt: now })
      .where(eq(importaciones.id, id));

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'escala',
      entidadId: version.id,
      accion: 'IMPORTAR_PDF_IA',
      antes: null,
      despues: {
        escalaId: version.id,
        vigenciaDesde,
        filas: propuesta.filas.length,
        importacionId: imp.id
      }
    });

    return { importacionId: id, escalaId: version.id, vigenciaDesde, estado: 'confirmada' };
  });
}
