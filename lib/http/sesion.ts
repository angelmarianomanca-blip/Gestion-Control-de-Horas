import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import { usuarios } from '@/lib/db/schema';

export const COOKIE_SESION = 'sigch_session';
const DURACION_SEGUNDOS = 60 * 60 * 24 * 7; // 7 días

export interface UsuarioSesion {
  id: number;
  email: string;
  nombre: string;
  rol: 'admin' | 'trabajador';
  activo: boolean;
}

function obtenerSecretoBytes(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET ||
    'sigch-secreto-fallback-solo-desarrollo-local-minimo-32-caracteres';
  return new TextEncoder().encode(secret);
}

/**
 * Firma un JWT HS256 válido por 7 días con el id de usuario.
 */
export async function firmarTokenSesion(usuarioId: number): Promise<string> {
  return new SignJWT({ uid: usuarioId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${DURACION_SEGUNDOS}s`)
    .sign(obtenerSecretoBytes());
}

/**
 * Verifica la firma del JWT en cookie (usable también desde middleware Edge).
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

export async function establecerCookieSesion(usuarioId: number): Promise<string> {
  const token = await firmarTokenSesion(usuarioId);
  const store = await cookies();
  store.set(COOKIE_SESION, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DURACION_SEGUNDOS
  });
  return token;
}

export async function borrarCookieSesion(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_SESION, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0
  });
}

/**
 * Implementa Sección 10.5: resuelve el usuario contra la base de datos en cada pedido.
 * Si fue desactivado o cambió de rol, refleja el estado actual al instante.
 */
export async function obtenerUsuarioActual(): Promise<UsuarioSesion | null> {
  const store = await cookies();
  const token = store.get(COOKIE_SESION)?.value;
  if (!token) return null;

  const verificado = await verificarTokenSesion(token);
  if (!verificado) return null;

  const db = obtenerDb();
  const [user] = await db
    .select({
      id: usuarios.id,
      email: usuarios.email,
      nombre: usuarios.nombre,
      rol: usuarios.rol,
      activo: usuarios.activo
    })
    .from(usuarios)
    .where(eq(usuarios.id, verificado.uid))
    .limit(1);

  if (!user || !user.activo) return null;
  return user;
}
