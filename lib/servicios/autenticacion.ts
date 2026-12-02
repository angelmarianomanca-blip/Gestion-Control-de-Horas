import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import { perfilesLaborales, usuarios } from '@/lib/db/schema';
import { ApiError } from '@/lib/errores';
import { esquemaCambiarPassword, esquemaLogin } from '@/lib/esquemas/auth';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { registrarAuditoria } from './auditoria';

/**
 * Implementa RF-U1 y RF-U2. Autentica usuario activo con bcryptjs (costo 10).
 */
export async function iniciarSesion(datosSinValidar: unknown) {
  const { email, password } = esquemaLogin.parse(datosSinValidar);
  const emailNorm = email.toLowerCase();
  const db = obtenerDb();

  const [user] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.email, emailNorm))
    .limit(1);

  if (!user || !user.activo) {
    throw new ApiError(401, 'CREDENCIALES_INVALIDAS', 'Email o contraseña incorrectos.');
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    throw new ApiError(401, 'CREDENCIALES_INVALIDAS', 'Email o contraseña incorrectos.');
  }

  const [perfil] = await db
    .select({ id: perfilesLaborales.id })
    .from(perfilesLaborales)
    .where(eq(perfilesLaborales.usuarioId, user.id))
    .limit(1);

  return {
    id: user.id,
    nombre: user.nombre,
    email: user.email,
    rol: user.rol,
    perfilCompleto: Boolean(perfil)
  };
}

/**
 * Implementa RF-U2: devuelve datos del usuario autenticado y estado de su perfil laboral.
 */
export async function obtenerResumenUsuario(usuario: UsuarioSesion) {
  const db = obtenerDb();
  const [perfil] = await db
    .select()
    .from(perfilesLaborales)
    .where(eq(perfilesLaborales.usuarioId, usuario.id))
    .limit(1);

  return {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol,
    perfilCompleto: Boolean(perfil && perfil.codigoPuesto && perfil.fechaIngreso),
    perfil: perfil
      ? {
          nombrePlanilla: perfil.nombrePlanilla,
          codigoPuesto: perfil.codigoPuesto,
          fechaIngreso: perfil.fechaIngreso,
          jornada: perfil.jornada
        }
      : null
  };
}

/**
 * Implementa RF-U5: cada usuario cambia su propia contraseña validando la actual.
 */
export async function cambiarPassword(usuario: UsuarioSesion, datosSinValidar: unknown) {
  const { actual, nueva } = esquemaCambiarPassword.parse(datosSinValidar);
  const db = obtenerDb();

  const [user] = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.id, usuario.id))
    .limit(1);

  if (!user) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }

  const ok = await bcrypt.compare(actual, user.passwordHash);
  if (!ok) {
    throw new ApiError(
      422,
      'CONTRASENA_ACTUAL_INCORRECTA',
      'La contraseña actual ingresada es incorrecta.'
    );
  }

  const passwordHash = await bcrypt.hash(nueva, 10);

  await db.transaction(async (tx) => {
    await tx.update(usuarios).set({ passwordHash }).where(eq(usuarios.id, usuario.id));
    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'usuario',
      entidadId: usuario.id,
      accion: 'CAMBIAR_PASSWORD',
      antes: null,
      despues: { cambiado: true }
    });
  });
}
