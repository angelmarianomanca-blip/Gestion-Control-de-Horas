import { ApiError } from '@/lib/errores';
import { diaSemanaNumero, nombreDiaSemana, sumarDiasISO } from '@/lib/formato';
import { esFechaFeriadoConRecargo, type FeriadoDominio } from './feriados-reglas';
import type { TipoJornada } from '@/lib/esquemas/jornadas';

export function parseHoraAMinutos(hhmm: string | null | undefined): number | null {
  if (!hhmm || !/^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function minutosAHora(totalMin: number): string {
  const norm = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = String(Math.floor(norm / 60)).padStart(2, '0');
  const m = String(norm % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function minutosACentesimas(minutos: number): number {
  return Math.round((minutos * 100) / 60);
}

/**
 * Calcula la franja real efectiva extendiendo la planilla por minutos de ingreso anticipado
 * o permanencia posterior solicitada por un gerente.
 */
export function calcularFranjaRealConExtras(
  planillaInicio: string,
  planillaFin: string,
  extrasAntesMin = 0,
  extrasDespuesMin = 0
): { inicio: string; fin: string } {
  const pIni = parseHoraAMinutos(planillaInicio);
  const pFin = parseHoraAMinutos(planillaFin);
  if (pIni === null || pFin === null) {
    return { inicio: planillaInicio, fin: planillaFin };
  }
  const antes = Math.max(0, Math.round(extrasAntesMin));
  const despues = Math.max(0, Math.round(extrasDespuesMin));
  return {
    inicio: minutosAHora(pIni - antes),
    fin: minutosAHora(pFin + despues)
  };
}

function interseccionIntervalos(a1: number, a2: number, b1: number, b2: number): number {
  const start = Math.max(a1, b1);
  const end = Math.min(a2, b2);
  return Math.max(0, end - start);
}

export interface EntradaClasificacionJornada {
  fecha: string;
  tipo: TipoJornada;
  inicio?: string | null;
  fin?: string | null;
  programadoInicio?: string | null;
  programadoFin?: string | null;
  extrasAntesMin?: number;
  extrasDespuesMin?: number;
  gerenteAutoriza?: string | null;
  minutosAdicionales?: number | null;
  adicionalesManual?: boolean;
}

export interface ResultadoClasificacionJornada {
  fecha: string;
  diaSemana: string;
  tipo: TipoJornada;
  inicio: string | null;
  fin: string | null;
  cruzaMedianoche: boolean;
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
  esAdicionalAl100: boolean;
  incumplida: boolean;
  esFeriado: boolean;
  nombreFeriado: string | null;
}

/**
 * Función pura única de clasificación de jornadas (Regla 6.3, Invariante 10.2.1).
 * Altas manuales, ediciones, reclasificaciones por feriado e importaciones PDF llaman aquí.
 */
export function clasificarJornada(
  entrada: EntradaClasificacionJornada,
  feriadosGuardados: FeriadoDominio[]
): ResultadoClasificacionJornada {
  const {
    fecha,
    tipo,
    inicio = null,
    fin = null,
    programadoInicio = null,
    programadoFin = null,
    extrasAntesMin = 0,
    extrasDespuesMin = 0,
    gerenteAutoriza = null,
    minutosAdicionales = null,
    adicionalesManual = false
  } = entrada;

  const infoFerDia0 = esFechaFeriadoConRecargo(fecha, feriadosGuardados);

  if (tipo !== 'trabajada') {
    return {
      fecha,
      diaSemana: nombreDiaSemana(fecha),
      tipo,
      inicio: null,
      fin: null,
      cruzaMedianoche: false,
      extrasAntesMin: 0,
      extrasDespuesMin: 0,
      gerenteAutoriza: null,
      minutosTotales: 0,
      minutosNocturnos: 0,
      minutosFeriado: 0,
      minutosAdicionales: 0,
      centesimasTotales: 0,
      centesimasNocturnas: 0,
      centesimasFeriado: 0,
      centesimasAdicionales: 0,
      esAdicionalAl100: false,
      incumplida: false,
      esFeriado: infoFerDia0.esFeriado,
      nombreFeriado: infoFerDia0.nombre
    };
  }

  const extAntes = Math.max(0, Math.round(extrasAntesMin || 0));
  const extDesp = Math.max(0, Math.round(extrasDespuesMin || 0));

  let inicioEf = inicio;
  let finEf = fin;
  if ((!inicioEf || !finEf) && programadoInicio && programadoFin) {
    const calc = calcularFranjaRealConExtras(programadoInicio, programadoFin, extAntes, extDesp);
    inicioEf = calc.inicio;
    finEf = calc.fin;
  }

  const minIni = parseHoraAMinutos(inicioEf);
  const minFinRaw = parseHoraAMinutos(finEf);
  if (minIni === null || minFinRaw === null) {
    throw new ApiError(422, 'VALIDACION', 'Horario inválido: usá el formato HH:mm (24 hs).', [
      { campo: 'inicio', mensaje: 'Usá el formato HH:mm.' }
    ]);
  }

  const cruzaMedianoche = minFinRaw <= minIni;
  const minFin = cruzaMedianoche ? minFinRaw + 1440 : minFinRaw;
  const minutosTotales = minFin - minIni;

  if (minutosTotales < 1 || minutosTotales > 960) {
    throw new ApiError(
      422,
      'VALIDACION',
      'La jornada debe durar entre 1 minuto y 16 horas.',
      [{ campo: 'fin', mensaje: 'Duración permitida: entre 1 minuto y 16 horas.' }]
    );
  }

  // Ventanas nocturnas 21:00–06:00 (Art. 54): [0, 360), [1260, 1800), [2700, 3240)
  let minutosNocturnos = 0;
  minutosNocturnos += interseccionIntervalos(minIni, minFin, 0, 360);
  minutosNocturnos += interseccionIntervalos(minIni, minFin, 1260, 1800);
  minutosNocturnos += interseccionIntervalos(minIni, minFin, 2700, 3240);

  // Intersección con días feriados con recargo (día 0 y día +1 si cruza medianoche)
  const fechaSig = sumarDiasISO(fecha, 1);
  const infoFerDia1 = esFechaFeriadoConRecargo(fechaSig, feriadosGuardados);
  let minutosFeriado = 0;
  if (infoFerDia0.aplicaRecargo) {
    minutosFeriado += interseccionIntervalos(minIni, minFin, 0, 1440);
  }
  if (infoFerDia1.aplicaRecargo) {
    minutosFeriado += interseccionIntervalos(minIni, minFin, 1440, 2880);
  }

  // Franja programada e incumplimiento
  let minutosProgramados: number | null = null;
  if (programadoInicio && programadoFin) {
    const pIni = parseHoraAMinutos(programadoInicio);
    const pFinRaw = parseHoraAMinutos(programadoFin);
    if (pIni !== null && pFinRaw !== null) {
      const pFin = pFinRaw <= pIni ? pFinRaw + 1440 : pFinRaw;
      minutosProgramados = pFin - pIni;
    }
  }

  const incumplida = minutosProgramados !== null && minutosTotales < minutosProgramados;
  const sumaExtrasDesglosada = extAntes + extDesp;

  let minAdic = 0;
  if (adicionalesManual && minutosAdicionales !== null && minutosAdicionales !== undefined) {
    minAdic = Math.max(0, Math.min(minutosTotales, Math.round(minutosAdicionales)));
  } else if (sumaExtrasDesglosada > 0) {
    minAdic = Math.max(0, Math.min(minutosTotales, sumaExtrasDesglosada));
  } else if (minutosProgramados !== null) {
    minAdic = Math.max(0, minutosTotales - minutosProgramados);
  } else if (minutosAdicionales !== null && minutosAdicionales !== undefined) {
    minAdic = Math.max(0, Math.min(minutosTotales, Math.round(minutosAdicionales)));
  }

  const esDomingoOFeriado = diaSemanaNumero(fecha) === 0 || infoFerDia0.aplicaRecargo;

  return {
    fecha,
    diaSemana: nombreDiaSemana(fecha),
    tipo,
    inicio: inicioEf,
    fin: finEf,
    cruzaMedianoche,
    extrasAntesMin: extAntes,
    extrasDespuesMin: extDesp,
    gerenteAutoriza: gerenteAutoriza ? gerenteAutoriza.trim() || null : null,
    minutosTotales,
    minutosNocturnos,
    minutosFeriado,
    minutosAdicionales: minAdic,
    centesimasTotales: minutosACentesimas(minutosTotales),
    centesimasNocturnas: minutosACentesimas(minutosNocturnos),
    centesimasFeriado: minutosACentesimas(minutosFeriado),
    centesimasAdicionales: minutosACentesimas(minAdic),
    esAdicionalAl100: esDomingoOFeriado,
    incumplida,
    esFeriado: infoFerDia0.esFeriado || (minutosFeriado > 0 && infoFerDia1.esFeriado),
    nombreFeriado: infoFerDia0.nombre || (minutosFeriado > 0 ? infoFerDia1.nombre : null)
  };
}
