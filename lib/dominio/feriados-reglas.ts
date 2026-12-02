import { diaSemanaNumero } from '@/lib/formato';

export interface FeriadoDominio {
  id: number | string;
  fecha: string; // AAAA-MM-DD
  nombre: string;
  tipo: 'nacional' | 'no_laborable' | 'gremio';
  aplicaRecargo: boolean;
  activo: boolean;
  calculado?: boolean;
}

/**
 * Implementa RF-F2 y Regla 6.3.3 — Día del Gremio Pasteleros (Art. 62 CCT 329/2000):
 * 12 de enero; si cae viernes, sábado o domingo, se traslada al lunes siguiente.
 */
export function calcularDiaDelGremio(anio: number): FeriadoDominio {
  const base = `${anio}-01-12`;
  const dow = diaSemanaNumero(base); // 0=dom, 5=vie, 6=sáb
  let fecha = base;
  if (dow === 5) fecha = `${anio}-01-15`;
  else if (dow === 6) fecha = `${anio}-01-14`;
  else if (dow === 0) fecha = `${anio}-01-13`;

  return {
    id: `gremio-${anio}`,
    fecha,
    nombre: 'Día del Gremio Pasteleros (Art. 62 CCT 329/2000)',
    tipo: 'gremio',
    aplicaRecargo: true,
    activo: true,
    calculado: true
  };
}

/**
 * Devuelve los feriados del año solicitado garantizando el Día del Gremio (RF-F1, RF-F2).
 */
export function obtenerFeriadosConGremio(
  feriadosGuardados: FeriadoDominio[],
  anio: number
): FeriadoDominio[] {
  const delAnio = feriadosGuardados.filter((f) => f.fecha.startsWith(`${anio}-`));
  const gremio = calcularDiaDelGremio(anio);
  const existeGremio = delAnio.some((f) => f.tipo === 'gremio' || f.fecha === gremio.fecha);
  const lista = existeGremio ? [...delAnio] : [gremio, ...delAnio];
  return lista.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export interface InfoFeriadoFecha {
  esFeriado: boolean;
  aplicaRecargo: boolean;
  nombre: string | null;
}

export function esFechaFeriadoConRecargo(
  fechaISO: string,
  feriadosGuardados: FeriadoDominio[]
): InfoFeriadoFecha {
  const anio = Number(fechaISO.slice(0, 4));
  const todos = obtenerFeriadosConGremio(feriadosGuardados, anio);
  const found = todos.find((f) => f.fecha === fechaISO && f.activo);
  if (!found) {
    return { esFeriado: false, aplicaRecargo: false, nombre: null };
  }
  return {
    esFeriado: true,
    aplicaRecargo: Boolean(found.aplicaRecargo),
    nombre: found.nombre
  };
}
