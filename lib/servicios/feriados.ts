import { asc, eq, ne, and } from 'drizzle-orm';
import { obtenerDb, type DbExecutor } from '@/lib/db';
import { feriados } from '@/lib/db/schema';
import { ApiError } from '@/lib/errores';
import { esquemaCrearFeriado, esquemaEditarFeriado } from '@/lib/esquemas/feriados';
import {
  obtenerFeriadosConGremio,
  type FeriadoDominio
} from '@/lib/dominio/feriados-reglas';
import type { UsuarioSesion } from '@/lib/http/sesion';
import {
  guardarCacheFeriados,
  invalidarCacheFeriados,
  leerCacheFeriados
} from '@/lib/cache';
import { registrarAuditoria } from './auditoria';
import { reclasificarJornadasPorFeriado } from './jornadas';

function exigirAdmin(usuario: UsuarioSesion) {
  if (usuario.rol !== 'admin') {
    throw new ApiError(403, 'SIN_PERMISO', 'Solo administradores pueden gestionar feriados.');
  }
}

export async function obtenerTodosFeriadosDominio(tx: DbExecutor): Promise<FeriadoDominio[]> {
  const esDbRaiz = tx === obtenerDb();
  if (esDbRaiz) {
    const cached = leerCacheFeriados<FeriadoDominio[]>();
    if (cached) return cached;
  }
  const rows = await tx.select().from(feriados).orderBy(asc(feriados.fecha));
  const res: FeriadoDominio[] = rows.map((r) => ({
    id: r.id,
    fecha: r.fecha,
    nombre: r.nombre,
    tipo: r.tipo,
    aplicaRecargo: r.aplicaRecargo,
    activo: r.activo
  }));
  if (esDbRaiz) guardarCacheFeriados(res);
  return res;
}

/**
 * Implementa RF-F1 y RF-F2: lista los feriados de un año incluyendo el Día del Gremio automático.
 */
export async function listarFeriadosPorAnio(anio: number): Promise<FeriadoDominio[]> {
  const db = obtenerDb();
  const todos = await obtenerTodosFeriadosDominio(db);
  return obtenerFeriadosConGremio(todos, anio);
}

/**
 * Implementa RF-F3 e Invariante 10.2.4: alta de feriado + reclasificación transaccional de jornadas abiertas.
 */
export async function crearFeriado(usuario: UsuarioSesion, datosSinValidar: unknown) {
  exigirAdmin(usuario);
  const input = esquemaCrearFeriado.parse(datosSinValidar);
  const db = obtenerDb();
  const now = new Date().toISOString();

  return await db.transaction(async (tx) => {
    const [dup] = await tx
      .select({ id: feriados.id })
      .from(feriados)
      .where(eq(feriados.fecha, input.fecha))
      .limit(1);

    if (dup) {
      throw new ApiError(409, 'FERIADO_DUPLICADO', `Ya existe un feriado registrado el ${input.fecha}.`);
    }

    const [creado] = await tx
      .insert(feriados)
      .values({
        fecha: input.fecha,
        nombre: input.nombre,
        tipo: input.tipo,
        aplicaRecargo: input.aplicaRecargo,
        activo: input.activo ?? true,
        creadoPorId: usuario.id,
        createdAt: now
      })
      .returning();

    const jornadasReclasificadas = await reclasificarJornadasPorFeriado(tx, creado.fecha);

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'feriado',
      entidadId: creado.id,
      accion: 'CREAR',
      antes: null,
      despues: { ...creado, jornadasReclasificadas }
    });

    invalidarCacheFeriados();
    return { ...creado, jornadasReclasificadas };
  });
}

/**
 * Implementa RF-F3 e Invariante 10.2.4: edición / baja lógica de feriado + reclasificación transaccional.
 */
export async function editarFeriado(
  usuario: UsuarioSesion,
  id: number,
  datosSinValidar: unknown
) {
  exigirAdmin(usuario);
  const input = esquemaEditarFeriado.parse(datosSinValidar);
  const db = obtenerDb();

  return await db.transaction(async (tx) => {
    const [actual] = await tx.select().from(feriados).where(eq(feriados.id, id)).limit(1);
    if (!actual) {
      throw new ApiError(404, 'NO_ENCONTRADO', 'Feriado no encontrado.');
    }

    const fechaFinal = input.fecha ?? actual.fecha;
    if (fechaFinal !== actual.fecha) {
      const [dup] = await tx
        .select({ id: feriados.id })
        .from(feriados)
        .where(and(eq(feriados.fecha, fechaFinal), ne(feriados.id, id)))
        .limit(1);
      if (dup) {
        throw new ApiError(409, 'FERIADO_DUPLICADO', `Ya existe otro feriado el ${fechaFinal}.`);
      }
    }

    const [editado] = await tx
      .update(feriados)
      .set({
        fecha: fechaFinal,
        nombre: input.nombre ?? actual.nombre,
        tipo: input.tipo ?? actual.tipo,
        aplicaRecargo: input.aplicaRecargo ?? actual.aplicaRecargo,
        activo: input.activo ?? actual.activo
      })
      .where(eq(feriados.id, id))
      .returning();

    let jornadasReclasificadas = await reclasificarJornadasPorFeriado(tx, actual.fecha);
    if (fechaFinal !== actual.fecha) {
      jornadasReclasificadas += await reclasificarJornadasPorFeriado(tx, fechaFinal);
    }

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'feriado',
      entidadId: id,
      accion: 'EDITAR',
      antes: actual,
      despues: { ...editado, jornadasReclasificadas }
    });

    invalidarCacheFeriados();
    return { ...editado, jornadasReclasificadas };
  });
}
