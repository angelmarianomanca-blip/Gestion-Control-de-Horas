import { ZodError } from 'zod';
import { ApiError, type DetalleErrorCampo } from '@/lib/errores';
import { detallesDesdeZod } from '@/lib/http/ruta';
import { obtenerUsuarioActual, type UsuarioSesion } from '@/lib/http/sesion';

export type ResultadoAccion<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; details?: DetalleErrorCampo[] } };

/**
 * Envoltorio común para Server Actions (Sección 10.3).
 * Nunca lanza excepciones no controladas al cliente; devuelve errores estructurados por campo.
 */
export async function conAccion<T>(
  fn: (usuario: UsuarioSesion) => Promise<T>,
  opciones?: { rol?: 'admin' }
): Promise<ResultadoAccion<T>> {
  try {
    const usuario = await obtenerUsuarioActual();
    if (!usuario) {
      return {
        ok: false,
        error: { code: 'NO_AUTENTICADO', message: 'Debés iniciar sesión para continuar.' }
      };
    }
    if (opciones?.rol === 'admin' && usuario.rol !== 'admin') {
      return {
        ok: false,
        error: { code: 'SIN_PERMISO', message: 'Solo administradores pueden realizar esta acción.' }
      };
    }
    const data = await fn(usuario);
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ApiError) {
      return {
        ok: false,
        error: {
          code: err.code,
          message: err.message,
          details: Array.isArray(err.details) ? (err.details as DetalleErrorCampo[]) : undefined
        }
      };
    }
    if (err instanceof ZodError) {
      return {
        ok: false,
        error: {
          code: 'VALIDACION',
          message: 'Hay campos con errores.',
          details: detallesDesdeZod(err)
        }
      };
    }
    console.error('[SIGCH ACTION ERROR]', err);
    return {
      ok: false,
      error: { code: 'ERROR_INTERNO', message: 'Ocurrió un error interno inesperado.' }
    };
  }
}
