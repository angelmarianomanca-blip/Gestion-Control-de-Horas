import { and, desc, eq, gte, lte, ne } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import { jornadas, liquidaciones } from '@/lib/db/schema';
import { calcularAntiguedad } from '@/lib/dominio/antiguedad';
import { esFechaFeriadoConRecargo } from '@/lib/dominio/feriados-reglas';
import {
  buscarFilaPuesto,
  type ResultadoLiquidacion
} from '@/lib/dominio/motor-liquidacion';
import { diasEnMes, MESES_ES, nombreDiaCorto, nombreDiaSemana } from '@/lib/formato';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { calcularAlertasUsuario, type AlertaInApp } from './alertas';
import { resolverEscalaVigente } from './escalas';
import { obtenerTodosFeriadosDominio } from './feriados';
import { listarJornadas, type JornadaPublica } from './jornadas';
import { agregarJornadasDePeriodo, simularLiquidacion } from './liquidaciones';
import { obtenerPerfil } from './perfiles';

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

/**
 * Implementa RF-T1, RF-T2, RF-T3 y RF-A1 (Sección 11.8):
 * Devuelve en una sola consulta todo el estado del tablero mensual, barra interactiva y resumen anual.
 */
export async function obtenerTableroMensual(
  usuario: UsuarioSesion,
  mes: string
): Promise<DatosTablero> {
  const db = obtenerDb();
  const anio = Number(mes.slice(0, 4));
  const perfil = await obtenerPerfil(usuario, mes);
  const escala = await resolverEscalaVigente(db, mes).catch(() => null);
  const feriadosDom = await obtenerTodosFeriadosDominio(db);
  const { data: jornadasMes } = await listarJornadas(usuario, { mes });
  const aggMes = await agregarJornadasDePeriodo(db, usuario.id, mes, 'mensual');

  // Liquidaciones cerradas del mes si existen
  const liqsMes = await db
    .select()
    .from(liquidaciones)
    .where(and(eq(liquidaciones.usuarioId, usuario.id), eq(liquidaciones.periodo, mes)));

  const q1Cerr = liqsMes.find((l) => l.tipo === 'q1' && l.estado === 'cerrada');
  const q2Cerr = liqsMes.find((l) => l.tipo === 'q2' && l.estado === 'cerrada');

  let q1Bruto = 0;
  let q1Neto = 0;
  let q2Bruto = 0;
  let q2Neto = 0;

  const tieneTurnosQ1 = jornadasMes.some(
    (j) => j.tipo === 'trabajada' && Number(j.fecha.slice(8, 10)) <= 15
  );
  const tieneTurnosQ2 = jornadasMes.some(
    (j) => j.tipo === 'trabajada' && Number(j.fecha.slice(8, 10)) >= 16
  );

  if (q1Cerr?.snapshot) {
    const snap = JSON.parse(q1Cerr.snapshot) as ResultadoLiquidacion;
    q1Bruto = snap.totales.bruto;
    q1Neto = snap.totales.neto;
  } else if (perfil && escala && tieneTurnosQ1) {
    const simQ1 = await simularLiquidacion(usuario, { periodo: mes, tipo: 'q1' }).catch(() => null);
    if (simQ1) {
      q1Bruto = simQ1.totales.bruto;
      q1Neto = simQ1.totales.neto;
    }
  }

  if (q2Cerr?.snapshot) {
    const snap = JSON.parse(q2Cerr.snapshot) as ResultadoLiquidacion;
    q2Bruto = snap.totales.bruto;
    q2Neto = snap.totales.neto;
  } else if (perfil && escala && tieneTurnosQ2) {
    const simQ2 = await simularLiquidacion(usuario, { periodo: mes, tipo: 'q2' }).catch(() => null);
    if (simQ2) {
      q2Bruto = simQ2.totales.bruto;
      q2Neto = simQ2.totales.neto;
    }
  }

  // Último recibo emitido (borrador o cerrado) para el Dashboard
  const [ultRow] = await db
    .select({
      id: liquidaciones.id,
      periodo: liquidaciones.periodo,
      tipo: liquidaciones.tipo,
      estado: liquidaciones.estado,
      totalRemunerativo: liquidaciones.totalRemunerativo,
      totalNoRemunerativo: liquidaciones.totalNoRemunerativo,
      neto: liquidaciones.neto,
      cerradaAt: liquidaciones.cerradaAt,
      createdAt: liquidaciones.createdAt
    })
    .from(liquidaciones)
    .where(and(eq(liquidaciones.usuarioId, usuario.id), ne(liquidaciones.estado, 'anulada')))
    .orderBy(desc(liquidaciones.periodo), desc(liquidaciones.id))
    .limit(1);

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

  // Arreglo completo de todos los días del mes (28..31 sin huecos)
  const cantDias = diasEnMes(mes);
  const diasMes: DiaTablero[] = [];

  for (let d = 1; d <= cantDias; d++) {
    const fecha = `${mes}-${String(d).padStart(2, '0')}`;
    const fer = esFechaFeriadoConRecargo(fecha, feriadosDom);
    const jDia = jornadasMes.filter((j) => j.fecha === fecha);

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

  // Resumen anual (12 meses del año seleccionado)
  const jornadasAnio = await db
    .select({
      fecha: jornadas.fecha,
      tipo: jornadas.tipo,
      minutosTotales: jornadas.minutosTotales
    })
    .from(jornadas)
    .where(
      and(
        eq(jornadas.usuarioId, usuario.id),
        gte(jornadas.fecha, `${anio}-01-01`),
        lte(jornadas.fecha, `${anio}-12-31`)
      )
    );

  const liqsAnio = await db
    .select({
      periodo: liquidaciones.periodo,
      estado: liquidaciones.estado,
      neto: liquidaciones.neto
    })
    .from(liquidaciones)
    .where(
      and(
        eq(liquidaciones.usuarioId, usuario.id),
        gte(liquidaciones.periodo, `${anio}-01`),
        lte(liquidaciones.periodo, `${anio}-12`)
      )
    );

  const resumenAnual: ResumenMesAnual[] = [];
  for (let m = 1; m <= 12; m++) {
    const per = `${anio}-${String(m).padStart(2, '0')}`;
    const minMes = jornadasAnio
      .filter((j) => j.tipo === 'trabajada' && j.fecha.startsWith(per))
      .reduce((s, j) => s + j.minutosTotales, 0);
    const centMes = Math.round((minMes * 100) / 60);
    const netoCerr = liqsAnio
      .filter((l) => l.periodo === per && l.estado === 'cerrada')
      .reduce((s, l) => s + l.neto, 0);

    resumenAnual.push({
      periodo: per,
      mesNumero: m,
      labelCorto: MESES_ES[m - 1].slice(0, 3).toUpperCase(),
      centesimasTotales: centMes,
      horasTotales: Number((centMes / 100).toFixed(2)),
      netoEstimado: per === mes ? q1Neto + q2Neto : netoCerr
    });
  }

  const alertas = await calcularAlertasUsuario(usuario, mes);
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
        liquidacionId: q1Cerr?.id ?? liqsMes.find((l) => l.tipo === 'q1' && l.estado === 'borrador')?.id ?? null
      },
      q2: {
        bruto: q2Bruto,
        neto: q2Neto,
        cerrada: Boolean(q2Cerr),
        liquidacionId: q2Cerr?.id ?? liqsMes.find((l) => l.tipo === 'q2' && l.estado === 'borrador')?.id ?? null
      },
      mensual: { bruto: q1Bruto + q2Bruto, neto: q1Neto + q2Neto }
    },
    ultimoRecibo,
    diasMes,
    resumenAnual,
    alertas
  };
}
