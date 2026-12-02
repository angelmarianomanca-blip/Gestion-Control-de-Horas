import { SignJWT, jwtVerify } from 'jose';

export const COOKIE_SESION = 'sigch_session';
export const DURACION_SESION_SEGUNDOS = 60 * 60 * 24 * 7; // 7 días

function obtenerSecretoBytes(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    process.env.SESSION_SECRET ||
    'sigch-secreto-fallback-solo-desarrollo-local-minimo-32-caracteres';
  return new TextEncoder().encode(secret);
}

/**
 * Firma un JWT HS256 válido por 7 días con el id de usuario (Edge-compatible).
 */
export async function firmarTokenSesion(usuarioId: number): Promise<string> {
  return new SignJWT({ uid: usuarioId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${DURACION_SESION_SEGUNDOS}s`)
    .sign(obtenerSecretoBytes());
}

/**
 * Verifica la firma del JWT en cookie (seguro para Edge Runtime y middleware.ts).
 */
export async function verificarTokenSesion(token: string): Promise<{ uid: number } | null> {
  try {
    const { payload } = await jwtVerify(token, obtenerSecretoBytes(), {
      algorithms: ['HS256']
    });
    const uid = Number(payload.uid);
    if (!Number.isInteger(uid) || uid <= 0) return null;
    return { uid };
  } catch {
    return null;
  }
}
