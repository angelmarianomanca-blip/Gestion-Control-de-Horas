import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { ApiError, type DetalleErrorCampo } from '@/lib/errores';
import { obtenerUsuarioActual, type UsuarioSesion } from './sesion';

export function detallesDesdeZod(err: ZodError): DetalleErrorCampo[] {
  return err.issues.map((issue) => ({
    campo: issue.path.join('.') || 'general',
    mensaje: issue.message
  }));
}

export function convertirErrorARespuesta(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json(err.toJSON(), { status: err.status });
  }
  if (err instanceof ZodError) {
    const apiErr = new ApiError(422, 'VALIDACION', 'Hay campos con errores.', detallesDesdeZod(err));
    return NextResponse.json(apiErr.toJSON(), { status: 422 });
  }
  console.error('[SIGCH API ERROR]', err);
  const interno = new ApiError(500, 'ERROR_INTERNO', 'Ocurrió un error interno inesperado.');
  return NextResponse.json(interno.toJSON(), { status: 500 });
}

export async function leerJsonBody(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, 'JSON_INVALIDO', 'El cuerpo de la solicitud no es un JSON válido.');
  }
}

export interface ContextoRuta<P = Record<string, string>> {
  req: NextRequest;
  params: P;
  usuario: UsuarioSesion | null;
}

export interface OpcionesRuta {
  publico?: boolean;
  rol?: 'admin';
}

/**
 * Envoltorio común para todos los Route Handlers REST (Sección 10.3).
 * Exige sesión, verifica rol si corresponde y estandariza errores según Sección 11.1.
 */
export function conRuta<P = Record<string, string>>(
  opciones: OpcionesRuta,
  handler: (ctx: ContextoRuta<P>) => Promise<NextResponse | Response>
) {
  return async (
    req: NextRequest,
    context: { params: Promise<P> }
  ): Promise<NextResponse | Response> => {
    try {
      const params = context?.params ? await context.params : ({} as P);
      let usuario: UsuarioSesion | null = null;

      if (!opciones.publico) {
        usuario = await obtenerUsuarioActual();
        if (!usuario) {
          throw new ApiError(401, 'NO_AUTENTICADO', 'Debés iniciar sesión para continuar.');
        }
        if (opciones.rol === 'admin' && usuario.rol !== 'admin') {
          throw new ApiError(403, 'SIN_PERMISO', 'No tenés permisos de administrador para esta acción.');
        }
      }

      return await handler({ req, params, usuario });
    } catch (err) {
      return convertirErrorARespuesta(err);
    }
  };
}
