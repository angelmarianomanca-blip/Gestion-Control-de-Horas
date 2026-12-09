import { cache } from 'react';
import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import { usuarios } from '@/lib/db/schema';
import {
  COOKIE_SESION,
  DURACION_SESION_SEGUNDOS,
  firmarTokenSesion,
  verificarTokenSesion
} from './token';

export { COOKIE_SESION, firmarTokenSesion, verificarTokenSesion };

export interface UsuarioSesion {
  id: number;
  email: string;
  nombre: string;
  rol: 'admin' | 'trabajador';
  activo: boolean;
}

export async function establecerCookieSesion(usuarioId: number): Promise<string> {
  const token = await firmarTokenSesion(usuarioId);
  const store = await cookies();
  store.set(COOKIE_SESION, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DURACION_SESION_SEGUNDOS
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
 * Memoizado por request con React.cache() para evitar consultas duplicadas entre layout y page.
 */
export const obtenerUsuarioActual = cache(async (): Promise<UsuarioSesion | null> => {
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
});

export const obtenerUsuarioSesion = obtenerUsuarioActual;
