import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { desc, eq, sql } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import { usuarios } from '@/lib/db/schema';
import { ApiError } from '@/lib/errores';
import { esquemaCrearUsuario, esquemaEditarUsuario } from '@/lib/esquemas/auth';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { registrarAuditoria } from './auditoria';

function exigirAdmin(usuario: UsuarioSesion) {
  if (usuario.rol !== 'admin') {
    throw new ApiError(403, 'SIN_PERMISO', 'Esta operación es exclusiva para administradores.');
  }
}

/**
 * Implementa RF-U4: listado paginado de usuarios (solo Admin).
 */
export async function listarUsuarios(
  usuario: UsuarioSesion,
  filtros: { page?: number; pageSize?: number } = {}
) {
  exigirAdmin(usuario);
  const db = obtenerDb();
  const page = Math.max(1, filtros.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filtros.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(usuarios);

  const data = await db
    .select({
      id: usuarios.id,
      email: usuarios.email,
      nombre: usuarios.nombre,
      rol: usuarios.rol,
      activo: usuarios.activo,
      createdAt: usuarios.createdAt
    })
    .from(usuarios)
    .orderBy(desc(usuarios.id))
    .limit(pageSize)
    .offset(offset);

  return { data, page, pageSize, total: Number(total) };
}

/**
 * Implementa RF-U4: alta de usuario (solo Admin). Verifica unicidad de email.
 */
export async function crearUsuario(usuario: UsuarioSesion, datosSinValidar: unknown) {
  exigirAdmin(usuario);
  const input = esquemaCrearUsuario.parse(datosSinValidar);
  const emailNorm = input.email.toLowerCase();
  const db = obtenerDb();

  const [existente] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .where(eq(usuarios.email, emailNorm))
    .limit(1);

  if (existente) {
    throw new ApiError(409, 'EMAIL_DUPLICADO', 'Ya existe un usuario registrado con ese email.');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const now = new Date().toISOString();

  return await db.transaction(async (tx) => {
    const [creado] = await tx
      .insert(usuarios)
      .values({
        email: emailNorm,
        nombre: input.nombre,
        passwordHash,
        rol: input.rol,
        activo: input.activo ?? true,
        createdAt: now
      })
      .returning({
        id: usuarios.id,
        email: usuarios.email,
        nombre: usuarios.nombre,
        rol: usuarios.rol,
        activo: usuarios.activo,
        createdAt: usuarios.createdAt
      });

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'usuario',
      entidadId: creado.id,
      accion: 'CREAR',
      antes: null,
      despues: creado
    });

    return creado;
  });
}

/**
 * Implementa RF-U4 y Regla 6.1.8: edición y baja lógica de usuario.
 * Impide que un admin se desactive o quite el rol a sí mismo (422 OPERACION_SOBRE_SI_MISMO).
 */
export async function editarUsuario(
  usuario: UsuarioSesion,
  objetivoId: number,
  datosSinValidar: unknown
) {
  exigirAdmin(usuario);
  const input = esquemaEditarUsuario.parse(datosSinValidar);
  const db = obtenerDb();

  const [actual] = await db
    .select({
      id: usuarios.id,
      email: usuarios.email,
      nombre: usuarios.nombre,
      rol: usuarios.rol,
      activo: usuarios.activo,
      createdAt: usuarios.createdAt
    })
    .from(usuarios)
    .where(eq(usuarios.id, objetivoId))
    .limit(1);

  if (!actual) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }

  if (
    objetivoId === usuario.id &&
    ((input.activo !== undefined && !input.activo) || (input.rol !== undefined && input.rol !== 'admin'))
  ) {
    throw new ApiError(
      422,
      'OPERACION_SOBRE_SI_MISMO',
      'No podés desactivarte ni quitarte el rol de administrador.'
    );
  }

  const emailNuevo = input.email ? input.email.toLowerCase() : actual.email;
  if (emailNuevo !== actual.email) {
    const [dup] = await db
      .select({ id: usuarios.id })
      .from(usuarios)
      .where(eq(usuarios.email, emailNuevo))
      .limit(1);
    if (dup) {
      throw new ApiError(409, 'EMAIL_DUPLICADO', 'Ya existe otro usuario con ese email.');
    }
  }

  return await db.transaction(async (tx) => {
    const [editado] = await tx
      .update(usuarios)
      .set({
        nombre: input.nombre ?? actual.nombre,
        email: emailNuevo,
        rol: input.rol ?? actual.rol,
        activo: input.activo ?? actual.activo
      })
      .where(eq(usuarios.id, objetivoId))
      .returning({
        id: usuarios.id,
        email: usuarios.email,
        nombre: usuarios.nombre,
        rol: usuarios.rol,
        activo: usuarios.activo,
        createdAt: usuarios.createdAt
      });

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'usuario',
      entidadId: objetivoId,
      accion: 'EDITAR',
      antes: actual,
      despues: editado
    });

    return editado;
  });
}

/**
 * Implementa RF-U5: restablece contraseña de un usuario generando clave temporal única.
 */
export async function restablecerPassword(usuario: UsuarioSesion, objetivoId: number) {
  exigirAdmin(usuario);
  const db = obtenerDb();

  const [actual] = await db
    .select({ id: usuarios.id, email: usuarios.email, nombre: usuarios.nombre })
    .from(usuarios)
    .where(eq(usuarios.id, objetivoId))
    .limit(1);

  if (!actual) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  }

  const passwordTemporal = `SIGCH-${crypto.randomBytes(4).toString('hex').toUpperCase()}!`;
  const passwordHash = await bcrypt.hash(passwordTemporal, 10);

  await db.transaction(async (tx) => {
    await tx.update(usuarios).set({ passwordHash }).where(eq(usuarios.id, objetivoId));
    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'usuario',
      entidadId: objetivoId,
      accion: 'RESET_PASSWORD',
      antes: null,
      despues: { email: actual.email, restablecida: true }
    });
  });

  return { usuarioId: objetivoId, passwordTemporal };
}
