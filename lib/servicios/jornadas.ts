import { and, asc, eq, gte, inArray, lte } from 'drizzle-orm';
import { obtenerDb, type DbExecutor } from '@/lib/db';
import { jornadas, liquidaciones, perfilesLaborales } from '@/lib/db/schema';
import { ApiError } from '@/lib/errores';
import {
  esquemaClasificarJornada,
  esquemaCrearJornada,
  esquemaEditarJornada
} from '@/lib/esquemas/jornadas';
import {
  calcularFranjaRealConExtras,
  clasificarJornada,
  minutosACentesimas,
  parseHoraAMinutos
} from '@/lib/dominio/clasificador-jornada';
import { esFechaFeriadoConRecargo } from '@/lib/dominio/feriados-reglas';
import { calcularImporteEstimadoDia, type EscalaDominio } from '@/lib/dominio/motor-liquidacion';
import { diaSemanaNumero, diasEnMes, nombreDiaSemana, sumarDiasISO } from '@/lib/formato';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { registrarAuditoria } from './auditoria';
import { resolverEscalaVigente } from './escalas';
import { obtenerTodosFeriadosDominio } from './feriados';

export interface JornadaPublica {
  id: number;
  fecha: string;
  diaSemana: string;
  tipo: 'trabajada' | 'franco' | 'ausencia_injustificada' | 'ausencia_justificada' | 'licencia_anual';
  inicio: string | null;
  fin: string | null;
  cruzaMedianoche: boolean;
  programadoInicio: string | null;
  programadoFin: string | null;
  extrasAntesMin: number;
  extrasDespuesMin: number;
  gerenteAutoriza: string | null;
  minutosTotales: number;
  minutosNocturnos: number;
  minutosFeriado: number;
  minutosAdicionales: number;
  centesimasTotales: number;
  centesimasNocturnas: number;
  centesimasFeriado: number;
  centesimasAdicionales: number;
  incumplida: boolean;
  esFeriado: boolean;
  nombreFeriado: string | null;
  origen: 'manual' | 'pdf_ia';
  importeEstimado: number;
  observacion: string | null;
  periodoCerrado: boolean;
}

/**
 * Regla 6.1.6 / RF-J5: verifica si una fecha pertenece a una liquidación cerrada del usuario.
 */
export async function esFechaEnPeriodoCerrado(
  tx: DbExecutor,
  usuarioId: number,
  fechaISO: string
): Promise<boolean> {
  const periodo = fechaISO.slice(0, 7);
  const dia = Number(fechaISO.slice(8, 10));

  const cerradas = await tx
    .select({ tipo: liquidaciones.tipo })
    .from(liquidaciones)
    .where(
      and(
        eq(liquidaciones.usuarioId, usuarioId),
        eq(liquidaciones.periodo, periodo),
        eq(liquidaciones.estado, 'cerrada')
      )
    );

  return cerradas.some(
    (l) => l.tipo === 'mensual' || (l.tipo === 'q1' && dia <= 15) || (l.tipo === 'q2' && dia >= 16)
  );
}

async function verificarSuperposicion(
  tx: DbExecutor,
  usuarioId: number,
  fecha: string,
  inicio: string,
  fin: string,
  excluirId?: number
): Promise<void> {
  const a1 = parseHoraAMinutos(inicio);
  const a2Raw = parseHoraAMinutos(fin);
  if (a1 === null || a2Raw === null) return;
  const a2 = a2Raw <= a1 ? a2Raw + 1440 : a2Raw;

  const delDia = await tx
    .select()
    .from(jornadas)
    .where(
      and(
        eq(jornadas.usuarioId, usuarioId),
        eq(jornadas.fecha, fecha),
        eq(jornadas.tipo, 'trabajada')
      )
    );

  for (const j of delDia) {
    if (excluirId !== undefined && j.id === excluirId) continue;
    if (!j.inicio || !j.fin) continue;
    const b1 = parseHoraAMinutos(j.inicio);
    const b2Raw = parseHoraAMinutos(j.fin);
    if (b1 === null || b2Raw === null) continue;
    const b2 = b2Raw <= b1 ? b2Raw + 1440 : b2Raw;
    if (Math.max(a1, b1) < Math.min(a2, b2)) {
      throw new ApiError(
        409,
        'JORNADA_SUPERPUESTA',
        `La franja ${inicio}–${fin} se superpone con otra jornada (${j.inicio}–${j.fin}) del ${fecha}.`
      );
    }
  }
}

/**
 * Invariante 10.2.4: recalcula dentro de la transacción todas las jornadas de períodos abiertos
 * afectadas por un cambio de feriado (la fecha del feriado y el día anterior por cruce de medianoche).
 */
export async function reclasificarJornadasPorFeriado(
  tx: DbExecutor,
  fechaFeriado: string
): Promise<number> {
  const fechaAnterior = sumarDiasISO(fechaFeriado, -1);
  const afectadas = await tx
    .select()
    .from(jornadas)
    .where(inArray(jornadas.fecha, [fechaFeriado, fechaAnterior]));

  if (afectadas.length === 0) return 0;

  const feriadosDominio = await obtenerTodosFeriadosDominio(tx);
  let contador = 0;

  for (const j of afectadas) {
    const cerrado = await esFechaEnPeriodoCerrado(tx, j.usuarioId, j.fecha);
    if (cerrado) continue;

    const clasif = clasificarJornada(
      {
        fecha: j.fecha,
        tipo: j.tipo,
        inicio: j.inicio,
        fin: j.fin,
        programadoInicio: j.programadoInicio,
        programadoFin: j.programadoFin,
        extrasAntesMin: j.extrasAntesMin,
        extrasDespuesMin: j.extrasDespuesMin,
        gerenteAutoriza: j.gerenteAutoriza,
        minutosAdicionales: j.adicionalesManual ? j.minutosAdicionales : null,
        adicionalesManual: j.adicionalesManual
      },
      feriadosDominio
    );

    await tx
      .update(jornadas)
      .set({
        minutosTotales: clasif.minutosTotales,
        minutosNocturnos: clasif.minutosNocturnos,
        minutosFeriado: clasif.minutosFeriado,
        minutosAdicionales: clasif.minutosAdicionales,
        incumplida: clasif.incumplida
      })
      .where(eq(jornadas.id, j.id));

    contador++;
  }

  return contador;
}

function construirIndicePeriodosCerrados(
  cerradas: Array<{ periodo: string; tipo: 'q1' | 'q2' | 'mensual' }>
): Set<string> {
  const set = new Set<string>();
  for (const c of cerradas) {
    set.add(`${c.periodo}:${c.tipo}`);
  }
  return set;
}

function esFechaCerradaEnIndice(indice: Set<string>, fechaISO: string): boolean {
  const periodo = fechaISO.slice(0, 7);
  const dia = Number(fechaISO.slice(8, 10));
  return (
    indice.has(`${periodo}:mensual`) ||
    (dia <= 15 ? indice.has(`${periodo}:q1`) : indice.has(`${periodo}:q2`))
  );
}

function mapearJornadaPublicaEnMemoria(
  j: typeof jornadas.$inferSelect,
  feriadosDom: Awaited<ReturnType<typeof obtenerTodosFeriadosDominio>>,
  escala: EscalaDominio | null,
  perfil: { codigoPuesto: number; fechaIngreso: string } | null,
  periodoCerrado: boolean
): JornadaPublica {
  const fer0 = esFechaFeriadoConRecargo(j.fecha, feriadosDom);
  const fer1 = esFechaFeriadoConRecargo(sumarDiasISO(j.fecha, 1), feriadosDom);
  const minIni = parseHoraAMinutos(j.inicio);
  const minFin = parseHoraAMinutos(j.fin);
  const cruzaMedianoche = minIni !== null && minFin !== null && minFin <= minIni;
  const esAdicionalAl100 = diaSemanaNumero(j.fecha) === 0 || fer0.aplicaRecargo;

  const centesimasTotales = minutosACentesimas(j.minutosTotales);
  const centesimasNocturnas = minutosACentesimas(j.minutosNocturnos);
  const centesimasFeriado = minutosACentesimas(j.minutosFeriado);
  const centesimasAdicionales = minutosACentesimas(j.minutosAdicionales);

  const importeEstimado = calcularImporteEstimadoDia(
    {
      tipo: j.tipo,
      centesimasTotales,
      centesimasNocturnas,
      centesimasFeriado,
      centesimasAdicionales,
      esAdicionalAl100
    },
    escala,
    perfil,
    j.fecha.slice(0, 7)
  );

  return {
    id: j.id,
    fecha: j.fecha,
    diaSemana: nombreDiaSemana(j.fecha),
    tipo: j.tipo,
    inicio: j.inicio,
    fin: j.fin,
    cruzaMedianoche,
    programadoInicio: j.programadoInicio,
    programadoFin: j.programadoFin,
    extrasAntesMin: j.extrasAntesMin,
    extrasDespuesMin: j.extrasDespuesMin,
    gerenteAutoriza: j.gerenteAutoriza,
    minutosTotales: j.minutosTotales,
    minutosNocturnos: j.minutosNocturnos,
    minutosFeriado: j.minutosFeriado,
    minutosAdicionales: j.minutosAdicionales,
    centesimasTotales,
    centesimasNocturnas,
    centesimasFeriado,
    centesimasAdicionales,
    incumplida: j.incumplida,
    esFeriado: fer0.esFeriado || (j.minutosFeriado > 0 && fer1.esFeriado),
    nombreFeriado: fer0.nombre || (j.minutosFeriado > 0 ? fer1.nombre : null),
    origen: j.origen,
    importeEstimado,
    observacion: j.observacion,
    periodoCerrado
  };
}

async function mapearJornadaPublica(
  tx: DbExecutor,
  j: typeof jornadas.$inferSelect,
  feriadosDom: Awaited<ReturnType<typeof obtenerTodosFeriadosDominio>>,
  escala: EscalaDominio | null,
  perfil: { codigoPuesto: number; fechaIngreso: string } | null
): Promise<JornadaPublica> {
  const periodoCerrado = await esFechaEnPeriodoCerrado(tx, j.usuarioId, j.fecha);
  return mapearJornadaPublicaEnMemoria(j, feriadosDom, escala, perfil, periodoCerrado);
}

/**
 * Implementa RF-J1 y Regla 6.1.3: lista jornadas del usuario autenticado en una sola ronda paralela (sin N+1).
 */
export async function listarJornadas(
  usuario: UsuarioSesion,
  filtros: { mes?: string; desde?: string; hasta?: string }
) {
  const db = obtenerDb();
  let desde = filtros.desde;
  let hasta = filtros.hasta;
  const mes = filtros.mes;

  if (mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) {
    desde = `${mes}-01`;
    hasta = `${mes}-${String(diasEnMes(mes)).padStart(2, '0')}`;
  }

  const condiciones = [eq(jornadas.usuarioId, usuario.id)];
  if (desde) condiciones.push(gte(jornadas.fecha, desde));
  if (hasta) condiciones.push(lte(jornadas.fecha, hasta));

  const periodoRef = mes || (desde ? desde.slice(0, 7) : '2026-11');

  const [rows, feriadosDom, escala, perfilRows, liqsCerradas] = await Promise.all([
    db
      .select()
      .from(jornadas)
      .where(and(...condiciones))
      .orderBy(asc(jornadas.fecha), asc(jornadas.inicio)),
    obtenerTodosFeriadosDominio(db),
    resolverEscalaVigente(db, periodoRef).catch(() => null),
    db
      .select({ codigoPuesto: perfilesLaborales.codigoPuesto, fechaIngreso: perfilesLaborales.fechaIngreso })
      .from(perfilesLaborales)
      .where(eq(perfilesLaborales.usuarioId, usuario.id))
      .limit(1),
    db
      .select({ periodo: liquidaciones.periodo, tipo: liquidaciones.tipo })
      .from(liquidaciones)
      .where(and(eq(liquidaciones.usuarioId, usuario.id), eq(liquidaciones.estado, 'cerrada')))
  ]);

  const perfil = perfilRows[0] ?? null;
  const indiceCerrados = construirIndicePeriodosCerrados(liqsCerradas);

  const items: JornadaPublica[] = rows.map((r) =>
    mapearJornadaPublicaEnMemoria(
      r,
      feriadosDom,
      escala,
      perfil,
      esFechaCerradaEnIndice(indiceCerrados, r.fecha)
    )
  );

  const resumen = {
    jornadasTrabajadas: items.filter((i) => i.tipo === 'trabajada').length,
    minutosTotales: items.reduce((s, i) => s + i.minutosTotales, 0),
    minutosNocturnos: items.reduce((s, i) => s + i.minutosNocturnos, 0),
    minutosFeriado: items.reduce((s, i) => s + i.minutosFeriado, 0),
    minutosAdicionales: items.reduce((s, i) => s + i.minutosAdicionales, 0),
    centesimasTotales: items.reduce((s, i) => s + i.centesimasTotales, 0),
    importeEstimadoTotal: items.reduce((s, i) => s + i.importeEstimado, 0)
  };

  const periodoCerrado =
    items.length > 0
      ? items.every((i) => i.periodoCerrado)
      : mes
        ? esFechaCerradaEnIndice(indiceCerrados, `${mes}-01`) &&
          esFechaCerradaEnIndice(indiceCerrados, `${mes}-16`)
        : false;

  return { data: items, resumen, periodoCerrado };
}

/**
 * Implementa RF-J1 y Regla 6.1.3: devuelve una jornada propia o 404 NO_ENCONTRADO si pertenece a otro usuario.
 */
export async function obtenerJornadaPorId(usuario: UsuarioSesion, id: number): Promise<JornadaPublica> {
  const db = obtenerDb();
  const [row] = await db
    .select()
    .from(jornadas)
    .where(and(eq(jornadas.id, id), eq(jornadas.usuarioId, usuario.id)))
    .limit(1);

  if (!row) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Jornada no encontrada.');
  }

  const feriadosDom = await obtenerTodosFeriadosDominio(db);
  const escala = await resolverEscalaVigente(db, row.fecha.slice(0, 7)).catch(() => null);
  const [perfil] = await db
    .select({ codigoPuesto: perfilesLaborales.codigoPuesto, fechaIngreso: perfilesLaborales.fechaIngreso })
    .from(perfilesLaborales)
    .where(eq(perfilesLaborales.usuarioId, usuario.id))
    .limit(1);

  return mapearJornadaPublica(db, row, feriadosDom, escala, perfil ?? null);
}

/**
 * Implementa RF-J2 y RF-J3: vista previa en vivo de clasificación e importe estimado sin persistir.
 */
export async function previsualizarClasificacionJornada(
  usuario: UsuarioSesion,
  datosSinValidar: unknown
) {
  const input = esquemaClasificarJornada.parse(datosSinValidar);
  const db = obtenerDb();
  const feriadosDom = await obtenerTodosFeriadosDominio(db);

  let inicio = input.inicio ?? null;
  let fin = input.fin ?? null;
  if (
    input.tipo === 'trabajada' &&
    input.programadoInicio &&
    input.programadoFin &&
    ((input.extrasAntesMin ?? 0) > 0 || (input.extrasDespuesMin ?? 0) > 0 || !inicio || !fin)
  ) {
    const real = calcularFranjaRealConExtras(
      input.programadoInicio,
      input.programadoFin,
      input.extrasAntesMin ?? 0,
      input.extrasDespuesMin ?? 0
    );
    inicio = real.inicio;
    fin = real.fin;
  }

  const clasif = clasificarJornada(
    {
      fecha: input.fecha,
      tipo: input.tipo,
      inicio,
      fin,
      programadoInicio: input.programadoInicio ?? null,
      programadoFin: input.programadoFin ?? null,
      extrasAntesMin: input.extrasAntesMin ?? 0,
      extrasDespuesMin: input.extrasDespuesMin ?? 0,
      gerenteAutoriza: input.gerenteAutoriza ?? null,
      minutosAdicionales: input.minutosAdicionales ?? null,
      adicionalesManual:
        input.minutosAdicionales !== undefined &&
        input.minutosAdicionales !== null &&
        (input.extrasAntesMin ?? 0) === 0 &&
        (input.extrasDespuesMin ?? 0) === 0
    },
    feriadosDom
  );

  const escala = await resolverEscalaVigente(db, input.fecha.slice(0, 7)).catch(() => null);
  const [perfil] = await db
    .select({ codigoPuesto: perfilesLaborales.codigoPuesto, fechaIngreso: perfilesLaborales.fechaIngreso })
    .from(perfilesLaborales)
    .where(eq(perfilesLaborales.usuarioId, usuario.id))
    .limit(1);

  const importeEstimado = calcularImporteEstimadoDia(
    clasif,
    escala,
    perfil ?? null,
    input.fecha.slice(0, 7)
  );

  return { ...clasif, importeEstimado };
}

/**
 * Implementa RF-J2 a RF-J5: alta de jornada con clasificación automática, control de cierre y solapamiento.
 */
export async function crearJornada(
  usuario: UsuarioSesion,
  datosSinValidar: unknown,
  opciones: { origen?: 'manual' | 'pdf_ia'; importacionId?: number | null } = {}
): Promise<JornadaPublica> {
  const input = esquemaCrearJornada.parse(datosSinValidar);
  const db = obtenerDb();
  const now = new Date().toISOString();

  const nuevaId = await db.transaction(async (tx) => {
    const cerrado = await esFechaEnPeriodoCerrado(tx, usuario.id, input.fecha);
    if (cerrado) {
      throw new ApiError(
        409,
        'PERIODO_CERRADO',
        `La fecha ${input.fecha} pertenece a una liquidación cerrada.`
      );
    }

    const feriadosDom = await obtenerTodosFeriadosDominio(tx);
    const extAntes = input.extrasAntesMin ?? 0;
    const extDesp = input.extrasDespuesMin ?? 0;

    let inicio = input.inicio ?? null;
    let fin = input.fin ?? null;
    if (
      input.tipo === 'trabajada' &&
      input.programadoInicio &&
      input.programadoFin &&
      (extAntes > 0 || extDesp > 0 || !inicio || !fin)
    ) {
      const real = calcularFranjaRealConExtras(
        input.programadoInicio,
        input.programadoFin,
        extAntes,
        extDesp
      );
      inicio = real.inicio;
      fin = real.fin;
    }

    const adicionalesManual =
      input.minutosAdicionales !== undefined &&
      input.minutosAdicionales !== null &&
      extAntes === 0 &&
      extDesp === 0;

    const clasif = clasificarJornada(
      {
        fecha: input.fecha,
        tipo: input.tipo,
        inicio,
        fin,
        programadoInicio: input.programadoInicio ?? inicio,
        programadoFin: input.programadoFin ?? fin,
        extrasAntesMin: extAntes,
        extrasDespuesMin: extDesp,
        gerenteAutoriza: input.gerenteAutoriza ?? null,
        minutosAdicionales: input.minutosAdicionales ?? null,
        adicionalesManual
      },
      feriadosDom
    );

    if (clasif.tipo === 'trabajada' && clasif.inicio && clasif.fin) {
      await verificarSuperposicion(tx, usuario.id, clasif.fecha, clasif.inicio, clasif.fin);
    }

    const [creada] = await tx
      .insert(jornadas)
      .values({
        usuarioId: usuario.id,
        fecha: clasif.fecha,
        inicio: clasif.inicio,
        fin: clasif.fin,
        tipo: clasif.tipo,
        programadoInicio: input.tipo === 'trabajada' ? (input.programadoInicio ?? clasif.inicio) : null,
        programadoFin: input.tipo === 'trabajada' ? (input.programadoFin ?? clasif.fin) : null,
        extrasAntesMin: clasif.extrasAntesMin,
        extrasDespuesMin: clasif.extrasDespuesMin,
        gerenteAutoriza: clasif.gerenteAutoriza,
        minutosTotales: clasif.minutosTotales,
        minutosNocturnos: clasif.minutosNocturnos,
        minutosFeriado: clasif.minutosFeriado,
        minutosAdicionales: clasif.minutosAdicionales,
        adicionalesManual,
        incumplida: clasif.incumplida,
        origen: opciones.origen ?? 'manual',
        importacionId: opciones.importacionId ?? null,
        observacion: input.observacion ?? null,
        createdAt: now
      })
      .returning();

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'jornada',
      entidadId: creada.id,
      accion: 'CREAR',
      antes: null,
      despues: creada
    });

    return creada.id;
  });

  return obtenerJornadaPorId(usuario, nuevaId);
}

/**
 * Implementa RF-J2 a RF-J5: edición de jornada propia en período abierto.
 */
export async function editarJornada(
  usuario: UsuarioSesion,
  id: number,
  datosSinValidar: unknown
): Promise<JornadaPublica> {
  const input = esquemaEditarJornada.parse(datosSinValidar);
  const db = obtenerDb();

  await db.transaction(async (tx) => {
    const [actual] = await tx
      .select()
      .from(jornadas)
      .where(and(eq(jornadas.id, id), eq(jornadas.usuarioId, usuario.id)))
      .limit(1);

    if (!actual) {
      throw new ApiError(404, 'NO_ENCONTRADO', 'Jornada no encontrada.');
    }

    const fechaFinal = input.fecha ?? actual.fecha;
    if (
      (await esFechaEnPeriodoCerrado(tx, usuario.id, actual.fecha)) ||
      (await esFechaEnPeriodoCerrado(tx, usuario.id, fechaFinal))
    ) {
      throw new ApiError(
        409,
        'PERIODO_CERRADO',
        'No se puede modificar una jornada que pertenece a una liquidación cerrada.'
      );
    }

    const tipoFinal = input.tipo ?? actual.tipo;
    const extAntes = input.extrasAntesMin !== undefined ? input.extrasAntesMin : actual.extrasAntesMin;
    const extDesp = input.extrasDespuesMin !== undefined ? input.extrasDespuesMin : actual.extrasDespuesMin;
    const progIni =
      input.programadoInicio !== undefined ? input.programadoInicio : actual.programadoInicio;
    const progFin =
      input.programadoFin !== undefined ? input.programadoFin : actual.programadoFin;

    let inicioFinal = input.inicio !== undefined ? input.inicio : actual.inicio;
    let finFinal = input.fin !== undefined ? input.fin : actual.fin;

    if (
      tipoFinal === 'trabajada' &&
      progIni &&
      progFin &&
      (input.extrasAntesMin !== undefined ||
        input.extrasDespuesMin !== undefined ||
        input.programadoInicio !== undefined ||
        input.programadoFin !== undefined) &&
      input.inicio === undefined &&
      input.fin === undefined
    ) {
      const real = calcularFranjaRealConExtras(progIni, progFin, extAntes, extDesp);
      inicioFinal = real.inicio;
      finFinal = real.fin;
    }

    const adicionalesManual =
      input.minutosAdicionales !== undefined
        ? input.minutosAdicionales !== null
        : extAntes === 0 && extDesp === 0
          ? actual.adicionalesManual
          : false;

    const feriadosDom = await obtenerTodosFeriadosDominio(tx);
    const clasif = clasificarJornada(
      {
        fecha: fechaFinal,
        tipo: tipoFinal,
        inicio: inicioFinal,
        fin: finFinal,
        programadoInicio: progIni,
        programadoFin: progFin,
        extrasAntesMin: extAntes,
        extrasDespuesMin: extDesp,
        gerenteAutoriza:
          input.gerenteAutoriza !== undefined ? input.gerenteAutoriza : actual.gerenteAutoriza,
        minutosAdicionales:
          input.minutosAdicionales !== undefined
            ? input.minutosAdicionales
            : adicionalesManual
              ? actual.minutosAdicionales
              : null,
        adicionalesManual
      },
      feriadosDom
    );

    if (clasif.tipo === 'trabajada' && clasif.inicio && clasif.fin) {
      await verificarSuperposicion(tx, usuario.id, clasif.fecha, clasif.inicio, clasif.fin, id);
    }

    const [editada] = await tx
      .update(jornadas)
      .set({
        fecha: clasif.fecha,
        tipo: clasif.tipo,
        inicio: clasif.inicio,
        fin: clasif.fin,
        programadoInicio: clasif.tipo === 'trabajada' ? progIni : null,
        programadoFin: clasif.tipo === 'trabajada' ? progFin : null,
        extrasAntesMin: clasif.extrasAntesMin,
        extrasDespuesMin: clasif.extrasDespuesMin,
        gerenteAutoriza: clasif.gerenteAutoriza,
        minutosTotales: clasif.minutosTotales,
        minutosNocturnos: clasif.minutosNocturnos,
        minutosFeriado: clasif.minutosFeriado,
        minutosAdicionales: clasif.minutosAdicionales,
        adicionalesManual,
        incumplida: clasif.incumplida,
        observacion: input.observacion !== undefined ? input.observacion : actual.observacion
      })
      .where(eq(jornadas.id, id))
      .returning();

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'jornada',
      entidadId: id,
      accion: 'EDITAR',
      antes: actual,
      despues: editada
    });
  });

  return obtenerJornadaPorId(usuario, id);
}

/**
 * Implementa RF-J5 y Regla 6.1.8: borrado físico de jornada de período abierto con registro en auditoría.
 */
export async function eliminarJornada(usuario: UsuarioSesion, id: number): Promise<void> {
  const db = obtenerDb();

  await db.transaction(async (tx) => {
    const [actual] = await tx
      .select()
      .from(jornadas)
      .where(and(eq(jornadas.id, id), eq(jornadas.usuarioId, usuario.id)))
      .limit(1);

    if (!actual) {
      throw new ApiError(404, 'NO_ENCONTRADO', 'Jornada no encontrada.');
    }

    if (await esFechaEnPeriodoCerrado(tx, usuario.id, actual.fecha)) {
      throw new ApiError(
        409,
        'PERIODO_CERRADO',
        'No se puede eliminar una jornada de un período con liquidación cerrada.'
      );
    }

    await tx.delete(jornadas).where(eq(jornadas.id, id));

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'jornada',
      entidadId: id,
      accion: 'ELIMINAR',
      antes: actual,
      despues: null
    });
  });
}
