import { and, asc, desc, eq, gte, lte } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import { jornadas, liquidaciones, perfilesLaborales } from '@/lib/db/schema';
import { calcularAntiguedad } from '@/lib/dominio/antiguedad';
import { minutosACentesimas, parseHoraAMinutos } from '@/lib/dominio/clasificador-jornada';
import { esFechaFeriadoConRecargo } from '@/lib/dominio/feriados-reglas';
import {
  buscarFilaPuesto,
  calcularImporteEstimadoDia,
  calcularLiquidacion,
  type ResultadoLiquidacion
} from '@/lib/dominio/motor-liquidacion';
import {
  diaSemanaNumero,
  diasEnMes,
  formatearFecha,
  MESES_ES,
  nombreDiaCorto,
  nombreDiaSemana,
  sumarDiasISO
} from '@/lib/formato';
import type { UsuarioSesion } from '@/lib/http/sesion';
import type { AlertaInApp } from './alertas';
import { resolverEscalaVigente } from './escalas';
import { obtenerTodosFeriadosDominio } from './feriados';
import type { JornadaPublica } from './jornadas';

export interface DiaTablero {
  fecha: string;
  dia: number;
  diaSemana: string;
  diaCorto: string;
  esFeriado: boolean;
  nombreFeriado: string | null;
  quincena: 1 | 2;
  horasComunes: number;
  horasNocturnas: number;
  horasFeriado: number;
  horasAdicionales: number;
  horasTotal: number;
  importeEstimado: number;
  jornadas: JornadaPublica[];
}

export interface ResumenMesAnual {
  periodo: string;
  mesNumero: number;
  labelCorto: string;
  centesimasTotales: number;
  horasTotales: number;
  netoEstimado: number;
}

export interface UltimoReciboResumen {
  id: number;
  periodo: string;
  tipo: 'q1' | 'q2' | 'mensual';
  estado: 'borrador' | 'cerrada';
  bruto: number;
  neto: number;
  cerradaAt: string | null;
  createdAt: string;
}

export interface DatosTablero {
  mes: string;
  escalaVigente: {
    id: number;
    nombre: string;
    vigenciaDesde: string;
  } | null;
  perfil: {
    completo: boolean;
    nombrePlanilla: string | null;
    codigoPuesto: number | null;
    puestoNombre: string | null;
    valorHora: number | null;
  };
  antiguedad: {
    aniosCumplidos: number;
    porcentajeBp: number;
    proximoSaltoFecha: string | null;
  };
  indicadores: {
    minutosTotales: number;
    centesimasTotales: number;
    centesimasComunes: number;
    centesimasNocturnas: number;
    centesimasFeriado: number;
    centesimasAdicionales: number;
    diasTrabajados: number;
    presentismoOk: boolean;
    motivoPresentismo: string | null;
    q1: { bruto: number; neto: number; cerrada: boolean; liquidacionId: number | null };
    q2: { bruto: number; neto: number; cerrada: boolean; liquidacionId: number | null };
    mensual: { bruto: number; neto: number };
  };
  ultimoRecibo: UltimoReciboResumen | null;
  diasMes: DiaTablero[];
  resumenAnual: ResumenMesAnual[];
  alertas: AlertaInApp[];
}

function agregarTramoEnMemoria(
  todasDelMes: Array<typeof jornadas.$inferSelect>,
  feriadosDom: Awaited<ReturnType<typeof obtenerTodosFeriadosDominio>>,
  tipo: 'q1' | 'q2' | 'mensual'
) {
  const delTramo = todasDelMes.filter((j) => {
    const dia = Number(j.fecha.slice(8, 10));
    if (tipo === 'q1') return dia <= 15;
    if (tipo === 'q2') return dia >= 16;
    return true;
  });

  const trabajadas = delTramo.filter((j) => j.tipo === 'trabajada');
  let minutosTotales = 0;
  let centesimasTotales = 0;
  let centesimasNocturnas = 0;
  let centesimasFeriado = 0;
  let centesimasAdicionales50 = 0;
  let centesimasAdicionales100 = 0;

  for (const j of trabajadas) {
    minutosTotales += j.minutosTotales;
    centesimasTotales += minutosACentesimas(j.minutosTotales);
    centesimasNocturnas += minutosACentesimas(j.minutosNocturnos);
    centesimasFeriado += minutosACentesimas(j.minutosFeriado);
    const adicCent = minutosACentesimas(j.minutosAdicionales);
    const esDomOFer =
      diaSemanaNumero(j.fecha) === 0 ||
      esFechaFeriadoConRecargo(j.fecha, feriadosDom).aplicaRecargo;
    if (esDomOFer) centesimasAdicionales100 += adicCent;
    else centesimasAdicionales50 += adicCent;
  }

  const inasistencia = todasDelMes.find(
    (j) =>
      j.tipo === 'ausencia_injustificada' ||
      j.tipo === 'ausencia_justificada' ||
      j.incumplida
  );

  let motivoPerdidaPresentismo: string | null = null;
  if (inasistencia) {
    if (inasistencia.tipo === 'ausencia_injustificada') {
      motivoPerdidaPresentismo = `Ausencia injustificada el ${formatearFecha(inasistencia.fecha)}.`;
    } else if (inasistencia.tipo === 'ausencia_justificada') {
      motivoPerdidaPresentismo = `Ausencia justificada el ${formatearFecha(inasistencia.fecha)}.`;
    } else {
      motivoPerdidaPresentismo = `Jornada incumplida el ${formatearFecha(inasistencia.fecha)}.`;
    }
  }

  return {
    jornadasTrabajadas: trabajadas.length,
    minutosTotales,
    centesimasTotales,
    centesimasNocturnas,
    centesimasFeriado,
    centesimasAdicionales50,
    centesimasAdicionales100,
    tieneInasistenciaOIncumplidaMes: Boolean(inasistencia),
    motivoPerdidaPresentismo
  };
}

/**
 * Tablero mensual ultra-rápido: UNA sola ronda paralela a Turso y todos los cálculos en memoria (< 2ms).
 */
export async function obtenerTableroMensual(
  usuario: UsuarioSesion,
  mes: string
): Promise<DatosTablero> {
  const db = obtenerDb();
  const anio = Number(mes.slice(0, 4));

  const [perfilRows, escala, feriadosDom, jornadasAnio, liqsUsuario] = await Promise.all([
    db
      .select()
      .from(perfilesLaborales)
      .where(eq(perfilesLaborales.usuarioId, usuario.id))
      .limit(1),
    resolverEscalaVigente(db, mes).catch(() => null),
    obtenerTodosFeriadosDominio(db),
    db
      .select()
      .from(jornadas)
      .where(
        and(
          eq(jornadas.usuarioId, usuario.id),
          gte(jornadas.fecha, `${anio}-01-01`),
          lte(jornadas.fecha, `${anio}-12-31`)
        )
      )
      .orderBy(asc(jornadas.fecha), asc(jornadas.inicio)),
    db
      .select()
      .from(liquidaciones)
      .where(eq(liquidaciones.usuarioId, usuario.id))
      .orderBy(desc(liquidaciones.periodo), desc(liquidaciones.id))
  ]);

  const perfil = perfilRows[0] ?? null;
  const jornadasMesRaw = jornadasAnio.filter((j) => j.fecha.startsWith(mes));
  const liqsMes = liqsUsuario.filter((l) => l.periodo === mes);

  const cerradosSet = new Set<string>();
  for (const l of liqsMes) {
    if (l.estado === 'cerrada') cerradosSet.add(l.tipo);
  }

  const jornadasMes: JornadaPublica[] = jornadasMesRaw.map((j) => {
    const fer0 = esFechaFeriadoConRecargo(j.fecha, feriadosDom);
    const fer1 = esFechaFeriadoConRecargo(sumarDiasISO(j.fecha, 1), feriadosDom);
    const minIni = parseHoraAMinutos(j.inicio);
    const minFin = parseHoraAMinutos(j.fin);
    const cruzaMedianoche = minIni !== null && minFin !== null && minFin <= minIni;
    const esAdicionalAl100 = diaSemanaNumero(j.fecha) === 0 || fer0.aplicaRecargo;
    const diaNum = Number(j.fecha.slice(8, 10));
    const periodoCerrado =
      cerradosSet.has('mensual') || (diaNum <= 15 ? cerradosSet.has('q1') : cerradosSet.has('q2'));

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
      mes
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
  });

  const aggMes = agregarTramoEnMemoria(jornadasMesRaw, feriadosDom, 'mensual');
  const aggQ1 = agregarTramoEnMemoria(jornadasMesRaw, feriadosDom, 'q1');
  const aggQ2 = agregarTramoEnMemoria(jornadasMesRaw, feriadosDom, 'q2');

  const q1Cerr = liqsMes.find((l) => l.tipo === 'q1' && l.estado === 'cerrada');
  const q2Cerr = liqsMes.find((l) => l.tipo === 'q2' && l.estado === 'cerrada');

  let q1Bruto = 0;
  let q1Neto = 0;
  let q2Bruto = 0;
  let q2Neto = 0;
  let baseRemQ1 = 0;

  if (q1Cerr?.snapshot) {
    const snap = JSON.parse(q1Cerr.snapshot) as ResultadoLiquidacion;
    q1Bruto = snap.totales.bruto;
    q1Neto = snap.totales.neto;
    baseRemQ1 = snap.baseRemunerativaSinPresentismo ?? snap.totales.remunerativo;
  } else if (perfil && escala && aggQ1.jornadasTrabajadas > 0) {
    const calcQ1 = calcularLiquidacion({
      periodo: mes,
      tipo: 'q1',
      ...aggQ1,
      escala,
      perfil,
      presentismoModo: 'auto'
    });
    q1Bruto = calcQ1.totales.bruto;
    q1Neto = calcQ1.totales.neto;
    baseRemQ1 = calcQ1.baseRemunerativaSinPresentismo;
  }

  if (q2Cerr?.snapshot) {
    const snap = JSON.parse(q2Cerr.snapshot) as ResultadoLiquidacion;
    q2Bruto = snap.totales.bruto;
    q2Neto = snap.totales.neto;
  } else if (perfil && escala && aggQ2.jornadasTrabajadas > 0) {
    const calcQ2 = calcularLiquidacion({
      periodo: mes,
      tipo: 'q2',
      ...aggQ2,
      escala,
      perfil,
      presentismoModo: 'auto',
      baseRemunerativaQ1ParaPresentismo: baseRemQ1
    });
    q2Bruto = calcQ2.totales.bruto;
    q2Neto = calcQ2.totales.neto;
  }

  const ultRow = liqsUsuario.find((l) => l.estado !== 'anulada') ?? null;
  const ultimoRecibo: UltimoReciboResumen | null = ultRow
    ? {
        id: ultRow.id,
        periodo: ultRow.periodo,
        tipo: ultRow.tipo,
        estado: ultRow.estado === 'cerrada' ? 'cerrada' : 'borrador',
        bruto: ultRow.totalRemunerativo + ultRow.totalNoRemunerativo,
        neto: ultRow.neto,
        cerradaAt: ultRow.cerradaAt,
        createdAt: ultRow.createdAt
      }
    : null;

  // Días del mes
  const jornadasPorFecha = new Map<string, JornadaPublica[]>();
  for (const j of jornadasMes) {
    const arr = jornadasPorFecha.get(j.fecha);
    if (arr) arr.push(j);
    else jornadasPorFecha.set(j.fecha, [j]);
  }

  const cantDias = diasEnMes(mes);
  const diasMes: DiaTablero[] = [];

  for (let d = 1; d <= cantDias; d++) {
    const fecha = `${mes}-${String(d).padStart(2, '0')}`;
    const fer = esFechaFeriadoConRecargo(fecha, feriadosDom);
    const jDia = jornadasPorFecha.get(fecha) ?? [];

    let minTot = 0;
    let minNoct = 0;
    let minFer = 0;
    let minAdic = 0;
    let impDia = 0;

    for (const j of jDia) {
      if (j.tipo === 'trabajada') {
        minTot += j.minutosTotales;
        minNoct += j.minutosNocturnos;
        minFer += j.minutosFeriado;
        minAdic += j.minutosAdicionales;
        impDia += j.importeEstimado;
      }
    }

    const hFer = Number((minFer / 60).toFixed(2));
    const hNoct = Number((Math.min(minNoct, Math.max(0, minTot - minFer)) / 60).toFixed(2));
    const hAdic = Number(
      (Math.min(minAdic, Math.max(0, minTot - minFer - minNoct)) / 60).toFixed(2)
    );
    const hCom = Number(Math.max(0, minTot / 60 - hFer - hNoct - hAdic).toFixed(2));

    diasMes.push({
      fecha,
      dia: d,
      diaSemana: nombreDiaSemana(fecha),
      diaCorto: nombreDiaCorto(fecha),
      esFeriado: fer.esFeriado,
      nombreFeriado: fer.nombre,
      quincena: d <= 15 ? 1 : 2,
      horasComunes: hCom,
      horasNocturnas: hNoct,
      horasFeriado: hFer,
      horasAdicionales: hAdic,
      horasTotal: Number((minTot / 60).toFixed(2)),
      importeEstimado: impDia,
      jornadas: jDia
    });
  }

  // Resumen anual (12 meses) en memoria
  const minPorMes = new Map<string, number>();
  for (const j of jornadasAnio) {
    if (j.tipo === 'trabajada') {
      const per = j.fecha.slice(0, 7);
      minPorMes.set(per, (minPorMes.get(per) ?? 0) + j.minutosTotales);
    }
  }
  const netoCerrPorMes = new Map<string, number>();
  for (const l of liqsUsuario) {
    if (l.estado === 'cerrada' && l.periodo.startsWith(`${anio}-`)) {
      netoCerrPorMes.set(l.periodo, (netoCerrPorMes.get(l.periodo) ?? 0) + l.neto);
    }
  }

  const resumenAnual: ResumenMesAnual[] = [];
  for (let m = 1; m <= 12; m++) {
    const per = `${anio}-${String(m).padStart(2, '0')}`;
    const centMes = Math.round(((minPorMes.get(per) ?? 0) * 100) / 60);
    resumenAnual.push({
      periodo: per,
      mesNumero: m,
      labelCorto: MESES_ES[m - 1].slice(0, 3).toUpperCase(),
      centesimasTotales: centMes,
      horasTotales: Number((centMes / 100).toFixed(2)),
      netoEstimado: per === mes ? q1Neto + q2Neto : (netoCerrPorMes.get(per) ?? 0)
    });
  }

  const puestoInfo =
    escala && perfil ? buscarFilaPuesto(escala, perfil.codigoPuesto) : null;
  const ant =
    perfil && escala
      ? calcularAntiguedad(
          perfil.fechaIngreso,
          mes,
          escala.parametros.pctAntiguedadPorAnio,
          escala.parametros.aniosMinimosAntiguedad
        )
      : { aniosCumplidos: 0, porcentajeBp: 0, proximoSaltoFecha: null };

  const centAdic = aggMes.centesimasAdicionales50 + aggMes.centesimasAdicionales100;
  const centComunes = Math.max(
    0,
    aggMes.centesimasTotales - aggMes.centesimasNocturnas - aggMes.centesimasFeriado
  );

  return {
    mes,
    escalaVigente: escala
      ? { id: escala.id, nombre: escala.nombre, vigenciaDesde: escala.vigenciaDesde }
      : null,
    perfil: {
      completo: Boolean(perfil && perfil.codigoPuesto && perfil.fechaIngreso),
      nombrePlanilla: perfil?.nombrePlanilla ?? null,
      codigoPuesto: perfil?.codigoPuesto ?? null,
      puestoNombre: puestoInfo?.puesto.nombre ?? null,
      valorHora: puestoInfo?.fila.valorHora ?? null
    },
    antiguedad: {
      aniosCumplidos: ant.aniosCumplidos,
      porcentajeBp: ant.porcentajeBp,
      proximoSaltoFecha: ant.proximoSaltoFecha
    },
    indicadores: {
      minutosTotales: aggMes.minutosTotales,
      centesimasTotales: aggMes.centesimasTotales,
      centesimasComunes: centComunes,
      centesimasNocturnas: aggMes.centesimasNocturnas,
      centesimasFeriado: aggMes.centesimasFeriado,
      centesimasAdicionales: centAdic,
      diasTrabajados: aggMes.jornadasTrabajadas,
      presentismoOk: !aggMes.tieneInasistenciaOIncumplidaMes,
      motivoPresentismo: aggMes.motivoPerdidaPresentismo,
      q1: {
        bruto: q1Bruto,
        neto: q1Neto,
        cerrada: Boolean(q1Cerr),
        liquidacionId:
          q1Cerr?.id ??
          liqsMes.find((l) => l.tipo === 'q1' && l.estado === 'borrador')?.id ??
          null
      },
      q2: {
        bruto: q2Bruto,
        neto: q2Neto,
        cerrada: Boolean(q2Cerr),
        liquidacionId:
          q2Cerr?.id ??
          liqsMes.find((l) => l.tipo === 'q2' && l.estado === 'borrador')?.id ??
          null
      },
      mensual: { bruto: q1Bruto + q2Bruto, neto: q1Neto + q2Neto }
    },
    ultimoRecibo,
    diasMes,
    resumenAnual,
    alertas: []
  };
}
