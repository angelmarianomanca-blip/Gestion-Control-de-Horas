/**
 * Módulo único de formateadores locales argentinos (Secciones 8 y 10.6).
 * Ningún componente formatea importes, horas o fechas por su cuenta.
 */

export const MESES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
] as const;

export const DIAS_SEMANA_ES = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado'
] as const;

export const DIAS_CORTO_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as const;

export function formatearPesos(centavos: number): string {
  const neg = centavos < 0;
  const abs = Math.abs(Math.round(centavos));
  const pesos = Math.floor(abs / 100);
  const cts = String(abs % 100).padStart(2, '0');
  const miles = pesos.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '-' : ''}$ ${miles},${cts}`;
}

export function formatearHoras(centesimas: number): string {
  const neg = centesimas < 0;
  const abs = Math.abs(Math.round(centesimas));
  const ent = Math.floor(abs / 100);
  const dec = String(abs % 100).padStart(2, '0');
  return `${neg ? '-' : ''}${ent},${dec} h`;
}

export function formatearMinutos(minutos: number): string {
  const total = Math.max(0, Math.round(minutos));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

export function formatearFecha(fechaISO: string | null | undefined): string {
  if (!fechaISO || !/^\d{4}-\d{2}-\d{2}/.test(fechaISO)) return '—';
  const [y, m, d] = fechaISO.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function formatearFechaHora(isoUTC: string | null | undefined): string {
  if (!isoUTC) return '—';
  const dt = new Date(isoUTC);
  if (Number.isNaN(dt.getTime())) return '—';
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(dt);
}

export function formatearPeriodo(
  periodo: string | null | undefined,
  tipo?: 'q1' | 'q2' | 'mensual'
): string {
  if (!periodo || !/^\d{4}-\d{2}$/.test(periodo)) return '—';
  const [y, m] = periodo.split('-').map(Number);
  const base = `${MESES_ES[m - 1] ?? ''} ${y}`;
  if (tipo === 'q1') return `${base} — 1.ª quincena`;
  if (tipo === 'q2') return `${base} — 2.ª quincena`;
  if (tipo === 'mensual') return `${base} — Mensual`;
  return base;
}

export function formatearPorcentajeBp(bp: number): string {
  const decimales = bp % 100 === 0 ? 0 : 2;
  return `${(bp / 100).toFixed(decimales).replace('.', ',')} %`;
}

export function validarCuil(cuil: string | null | undefined): boolean {
  if (!cuil || cuil.trim() === '') return true;
  const digits = cuil.replace(/\D/g, '');
  if (digits.length !== 11) return false;
  const mult = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(digits[i]) * mult[i];
  }
  const mod = 11 - (sum % 11);
  const verif = mod === 11 ? 0 : mod === 10 ? 9 : mod;
  return verif === Number(digits[10]);
}

export function formatearCuil(cuil: string | null | undefined): string {
  if (!cuil || cuil.trim() === '') return 'No informado';
  const d = cuil.replace(/\D/g, '');
  if (d.length !== 11) return cuil;
  return `${d.slice(0, 2)}-${d.slice(2, 10)}-${d.slice(10)}`;
}

export function diaSemanaNumero(fechaISO: string): number {
  const [y, m, d] = fechaISO.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function nombreDiaSemana(fechaISO: string): string {
  return DIAS_SEMANA_ES[diaSemanaNumero(fechaISO)] ?? '';
}

export function nombreDiaCorto(fechaISO: string): string {
  return DIAS_CORTO_ES[diaSemanaNumero(fechaISO)] ?? '';
}

export function diasEnMes(periodo: string): number {
  const [y, m] = periodo.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function sumarDiasISO(fechaISO: string, dias: number): string {
  const [y, m, d] = fechaISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + dias));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function obtenerFechaActualArgentina(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '11';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function obtenerMesActualArgentina(): string {
  return obtenerFechaActualArgentina().slice(0, 7);
}

export function numeroALetrasPesos(centavos: number): string {
  const entero = Math.floor(Math.abs(centavos) / 100);
  if (entero === 0) return 'CERO';

  const unidades = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
  const especiales = [
    'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE',
    'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'
  ];
  const decenas = ['', 'DIEZ', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const centenas = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

  function menor1000(n: number): string {
    if (n === 0) return '';
    if (n === 100) return 'CIEN';
    let out = '';
    const c = Math.floor(n / 100);
    const r = n % 100;
    if (c > 0) out += centenas[c] + (r > 0 ? ' ' : '');
    if (r >= 10 && r <= 19) {
      out += especiales[r - 10];
    } else if (r >= 21 && r <= 29) {
      out += 'VEINTI' + (r === 21 ? 'ÚN' : unidades[r - 20]);
    } else {
      const d = Math.floor(r / 10);
      const u = r % 10;
      if (d > 0) out += decenas[d] + (u > 0 ? ' Y ' : '');
      if (u > 0) out += unidades[u];
    }
    return out.trim();
  }

  const millones = Math.floor(entero / 1_000_000);
  const miles = Math.floor((entero % 1_000_000) / 1_000);
  const resto = entero % 1_000;
  const partes: string[] = [];

  if (millones > 0) {
    partes.push(millones === 1 ? 'UN MILLÓN' : `${menor1000(millones)} MILLONES`);
  }
  if (miles > 0) {
    partes.push(miles === 1 ? 'MIL' : `${menor1000(miles)} MIL`);
  }
  if (resto > 0) {
    let rStr = menor1000(resto);
    if (rStr.endsWith('UN')) rStr = rStr.slice(0, -2) + 'UNO';
    partes.push(rStr);
  }
  return partes.join(' ').trim();
}
