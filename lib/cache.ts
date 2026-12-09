/**
 * Caché liviana en memoria (TTL corto) para tablas maestras de lectura frecuente
 * (feriados y escalas salariales). Se invalida instantáneamente en cada escritura
 * y al reiniciar la conexión en tests.
 */

interface EntradaCache<T> {
  valor: T;
  expiraEn: number;
}

const TTL_MS = 60_000; // 60 segundos

const cacheEscalasPorPeriodo = new Map<string, EntradaCache<unknown>>();
let cacheFeriadosTodos: EntradaCache<unknown> | null = null;

export function leerCacheFeriados<T>(): T | null {
  if (cacheFeriadosTodos && cacheFeriadosTodos.expiraEn > Date.now()) {
    return cacheFeriadosTodos.valor as T;
  }
  return null;
}

export function guardarCacheFeriados<T>(valor: T): void {
  cacheFeriadosTodos = { valor, expiraEn: Date.now() + TTL_MS };
}

export function invalidarCacheFeriados(): void {
  cacheFeriadosTodos = null;
}

export function leerCacheEscala<T>(periodo: string): T | null {
  const hit = cacheEscalasPorPeriodo.get(periodo);
  if (hit && hit.expiraEn > Date.now()) {
    return hit.valor as T;
  }
  return null;
}

export function guardarCacheEscala<T>(periodo: string, valor: T): void {
  cacheEscalasPorPeriodo.set(periodo, { valor, expiraEn: Date.now() + TTL_MS });
}

export function invalidarCacheEscalas(): void {
  cacheEscalasPorPeriodo.clear();
}

export function limpiarTodoElCache(): void {
  cacheFeriadosTodos = null;
  cacheEscalasPorPeriodo.clear();
}
