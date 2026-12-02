import { desc, eq, sql } from 'drizzle-orm';
import { obtenerDb, type DbExecutor } from '@/lib/db';
import { auditoria, usuarios } from '@/lib/db/schema';
import { ApiError } from '@/lib/errores';
import type { UsuarioSesion } from '@/lib/http/sesion';

export interface EntradaAuditoria {
  usuarioId: number | null;
  entidad: string;
  entidadId: number;
  accion: string;
  antes?: unknown;
  despues?: unknown;
}

/**
 * Implementa Regla 6.1.7 e Invariante 10.2.5.
 * Asienta el estado anterior y posterior en la tabla auditoria dentro de la transacción activa.
 */
export async function registrarAuditoria(tx: DbExecutor, entrada: EntradaAuditoria): Promise<void> {
  await tx.insert(auditoria).values({
    usuarioId: entrada.usuarioId,
    entidad: entrada.entidad,
    entidadId: entrada.entidadId,
    accion: entrada.accion,
    antes: entrada.antes !== undefined ? JSON.stringify(entrada.antes) : null,
    despues: entrada.despues !== undefined ? JSON.stringify(entrada.despues) : null,
    createdAt: new Date().toISOString()
  });
}

/**
 * Implementa Regla 6.1.7 (solo Administrador).
 */
export async function listarAuditoria(
  usuario: UsuarioSesion,
  filtros: { entidad?: string; page?: number; pageSize?: number } = {}
) {
  if (usuario.rol !== 'admin') {
    throw new ApiError(403, 'SIN_PERMISO', 'Solo administradores pueden consultar la auditoría.');
  }

  const db = obtenerDb();
  const page = Math.max(1, filtros.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filtros.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const whereClause =
    filtros.entidad && filtros.entidad !== 'todos'
      ? eq(auditoria.entidad, filtros.entidad)
      : undefined;

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(auditoria)
    .where(whereClause);

  const rows = await db
    .select({
      id: auditoria.id,
      usuarioId: auditoria.usuarioId,
      usuarioNombre: usuarios.nombre,
      usuarioEmail: usuarios.email,
      entidad: auditoria.entidad,
      entidadId: auditoria.entidadId,
      accion: auditoria.accion,
      antes: auditoria.antes,
      despues: auditoria.despues,
      createdAt: auditoria.createdAt
    })
    .from(auditoria)
    .leftJoin(usuarios, eq(auditoria.usuarioId, usuarios.id))
    .where(whereClause)
    .orderBy(desc(auditoria.id))
    .limit(pageSize)
    .offset(offset);

  return {
    data: rows.map((r) => ({
      ...r,
      antes: r.antes ? JSON.parse(r.antes) : null,
      despues: r.despues ? JSON.parse(r.despues) : null
    })),
    page,
    pageSize,
    total: Number(total)
  };
}
