import { and, asc, desc, eq, lte, ne } from 'drizzle-orm';
import { obtenerDb, type DbExecutor } from '@/lib/db';
import { escalaFilas, liquidaciones, usuarios, versionesEscala } from '@/lib/db/schema';
import { ApiError } from '@/lib/errores';
import {
  esquemaCrearEscala,
  esquemaEditarEscala,
  esquemaParametrosEscala,
  type ParametrosEscala,
  type PuestoEscala
} from '@/lib/esquemas/escalas';
import type { EscalaDominio, FilaEscalaDominio } from '@/lib/dominio/motor-liquidacion';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { registrarAuditoria } from './auditoria';

export interface EscalaDetalle extends EscalaDominio {
  convenio: string;
  rama: string;
  origen: 'seed' | 'manual' | 'pdf_ia';
  parcial: boolean;
  activa: boolean;
  enUsoPorLiquidacionCerrada: boolean;
  creadoPor: string | null;
  createdAt: string;
}

function exigirAdmin(usuario: UsuarioSesion) {
  if (usuario.rol !== 'admin') {
    throw new ApiError(403, 'SIN_PERMISO', 'Solo administradores pueden gestionar escalas.');
  }
}

function validarCodigosUnicos(filas: Array<{ puestos: PuestoEscala[] }>) {
  const vistos = new Set<number>();
  for (const f of filas) {
    for (const p of f.puestos) {
      if (vistos.has(p.codigo)) {
        throw new ApiError(
          422,
          'VALIDACION',
          `El código de puesto ${p.codigo} está repetido dentro de la misma escala.`,
          [{ campo: 'filas', mensaje: `Código duplicado: ${p.codigo}` }]
        );
      }
      vistos.add(p.codigo);
    }
  }
}

export async function escalaEnUsoPorCerrada(tx: DbExecutor, escalaId: number): Promise<boolean> {
  const [uso] = await tx
    .select({ id: liquidaciones.id })
    .from(liquidaciones)
    .where(and(eq(liquidaciones.versionEscalaId, escalaId), eq(liquidaciones.estado, 'cerrada')))
    .limit(1);
  return Boolean(uso);
}

async function hidratarEscala(
  tx: DbExecutor,
  version: typeof versionesEscala.$inferSelect
): Promise<EscalaDetalle> {
  const filasRows = await tx
    .select()
    .from(escalaFilas)
    .where(eq(escalaFilas.versionEscalaId, version.id))
    .orderBy(asc(escalaFilas.orden));

  const [creador] = await tx
    .select({ nombre: usuarios.nombre })
    .from(usuarios)
    .where(eq(usuarios.id, version.creadoPorId))
    .limit(1);

  const enUso = await escalaEnUsoPorCerrada(tx, version.id);
  const parametros: ParametrosEscala = esquemaParametrosEscala.parse(JSON.parse(version.parametros));

  const filas: FilaEscalaDominio[] = filasRows.map((r) => ({
    orden: r.orden,
    puestos: JSON.parse(r.puestos) as PuestoEscala[],
    basicoMensual: r.basicoMensual,
    noRemMensual: r.noRemMensual,
    valorHora: r.valorHora,
    noRemHora: r.noRemHora,
    baseObraSocialMensual: r.baseObraSocialMensual
  }));

  return {
    id: version.id,
    nombre: version.nombre,
    convenio: version.convenio,
    rama: version.rama,
    vigenciaDesde: version.vigenciaDesde,
    origen: version.origen,
    parcial: version.parcial,
    activa: version.activa,
    enUsoPorLiquidacionCerrada: enUso,
    creadoPor: creador?.nombre ?? null,
    createdAt: version.createdAt,
    parametros,
    filas
  };
}

/**
 * Invariante 10.2.3 y Regla 6.1.5: resuelve la única versión activa cuya vigenciaDesde <= periodo sea máxima.
 */
export async function resolverEscalaVigente(
  tx: DbExecutor,
  periodo: string
): Promise<EscalaDetalle> {
  const [version] = await tx
    .select()
    .from(versionesEscala)
    .where(and(eq(versionesEscala.activa, true), lte(versionesEscala.vigenciaDesde, periodo)))
    .orderBy(desc(versionesEscala.vigenciaDesde))
    .limit(1);

  if (!version) {
    throw new ApiError(
      404,
      'ESCALA_NO_VIGENTE',
      `No existe una versión de escala salarial vigente para el período ${periodo}.`
    );
  }

  return hidratarEscala(tx, version);
}

export async function verificarPuestoExisteEnEscalas(
  tx: DbExecutor,
  codigoPuesto: number
): Promise<boolean> {
  const rows = await tx
    .select({ puestos: escalaFilas.puestos })
    .from(escalaFilas)
    .innerJoin(versionesEscala, eq(escalaFilas.versionEscalaId, versionesEscala.id))
    .where(eq(versionesEscala.activa, true));

  for (const r of rows) {
    const lista = JSON.parse(r.puestos) as PuestoEscala[];
    if (lista.some((p) => Number(p.codigo) === Number(codigoPuesto))) return true;
  }
  return false;
}

/**
 * Implementa RF-E2: historial de versiones de escala ordenadas por vigencia descendente.
 */
export async function listarEscalas() {
  const db = obtenerDb();
  const versiones = await db
    .select()
    .from(versionesEscala)
    .orderBy(desc(versionesEscala.vigenciaDesde), desc(versionesEscala.id));

  const resultado = [];
  for (const v of versiones) {
    const det = await hidratarEscala(db, v);
    const cantidadPuestos = det.filas.reduce((s, f) => s + f.puestos.length, 0);
    resultado.push({
      id: det.id,
      nombre: det.nombre,
      convenio: det.convenio,
      rama: det.rama,
      vigenciaDesde: det.vigenciaDesde,
      origen: det.origen,
      parcial: det.parcial,
      activa: det.activa,
      cantidadFilas: det.filas.length,
      cantidadPuestos,
      enUsoPorLiquidacionCerrada: det.enUsoPorLiquidacionCerrada,
      creadoPor: det.creadoPor,
      createdAt: det.createdAt
    });
  }
  return resultado;
}

/**
 * Implementa RF-E1 y RF-E2: detalle completo de una versión de escala por id.
 */
export async function obtenerEscalaPorId(id: number): Promise<EscalaDetalle> {
  const db = obtenerDb();
  const [version] = await db
    .select()
    .from(versionesEscala)
    .where(eq(versionesEscala.id, id))
    .limit(1);

  if (!version) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Versión de escala no encontrada.');
  }

  return hidratarEscala(db, version);
}

/**
 * Implementa RF-E6 y Regla 6.1.5: alta manual (o seed) de nueva versión de escala en transacción.
 */
export async function crearEscala(
  usuario: UsuarioSesion,
  datosSinValidar: unknown,
  opciones: { origen?: 'seed' | 'manual' | 'pdf_ia'; importacionId?: number | null } = {}
): Promise<EscalaDetalle> {
  exigirAdmin(usuario);
  const input = esquemaCrearEscala.parse(datosSinValidar);
  validarCodigosUnicos(input.filas);

  const db = obtenerDb();
  const now = new Date().toISOString();

  const nuevaId = await db.transaction(async (tx) => {
    const [dup] = await tx
      .select({ id: versionesEscala.id })
      .from(versionesEscala)
      .where(
        and(eq(versionesEscala.activa, true), eq(versionesEscala.vigenciaDesde, input.vigenciaDesde))
      )
      .limit(1);

    if (dup) {
      throw new ApiError(
        409,
        'VIGENCIA_DUPLICADA',
        `Ya existe una escala salarial activa con vigencia desde ${input.vigenciaDesde}.`
      );
    }

    const [version] = await tx
      .insert(versionesEscala)
      .values({
        nombre: input.nombre,
        convenio: input.convenio,
        rama: input.rama,
        vigenciaDesde: input.vigenciaDesde,
        origen: opciones.origen ?? 'manual',
        parametros: JSON.stringify(input.parametros),
        parcial: input.parcial ?? false,
        activa: true,
        importacionId: opciones.importacionId ?? null,
        creadoPorId: usuario.id,
        createdAt: now
      })
      .returning();

    for (const fila of input.filas) {
      await tx.insert(escalaFilas).values({
        versionEscalaId: version.id,
        orden: fila.orden,
        puestos: JSON.stringify(fila.puestos),
        basicoMensual: fila.basicoMensual,
        noRemMensual: fila.noRemMensual,
        valorHora: fila.valorHora,
        noRemHora: fila.noRemHora,
        baseObraSocialMensual: fila.baseObraSocialMensual ?? fila.basicoMensual,
        createdAt: now
      });
    }

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'escala',
      entidadId: version.id,
      accion: 'CREAR',
      antes: null,
      despues: {
        nombre: version.nombre,
        vigenciaDesde: version.vigenciaDesde,
        origen: version.origen,
        cantidadFilas: input.filas.length
      }
    });

    return version.id;
  });

  return obtenerEscalaPorId(nuevaId);
}

/**
 * Implementa RF-E6 y Regla 6.1.5: edita o desactiva una escala, bloqueando si está en uso (409 ESCALA_EN_USO).
 */
export async function editarEscala(
  usuario: UsuarioSesion,
  id: number,
  datosSinValidar: unknown
): Promise<EscalaDetalle> {
  exigirAdmin(usuario);
  const input = esquemaEditarEscala.parse(datosSinValidar);
  if (input.filas) validarCodigosUnicos(input.filas);

  const db = obtenerDb();
  const actual = await obtenerEscalaPorId(id);

  if (actual.enUsoPorLiquidacionCerrada) {
    throw new ApiError(
      409,
      'ESCALA_EN_USO',
      'No se puede modificar ni desactivar una escala referenciada por liquidaciones cerradas.'
    );
  }

  const now = new Date().toISOString();

  await db.transaction(async (tx) => {
    const vigenciaFinal = input.vigenciaDesde ?? actual.vigenciaDesde;
    const activaFinal = input.activa ?? actual.activa;

    if (activaFinal) {
      const [dup] = await tx
        .select({ id: versionesEscala.id })
        .from(versionesEscala)
        .where(
          and(
            eq(versionesEscala.activa, true),
            eq(versionesEscala.vigenciaDesde, vigenciaFinal),
            ne(versionesEscala.id, id)
          )
        )
        .limit(1);
      if (dup) {
        throw new ApiError(
          409,
          'VIGENCIA_DUPLICADA',
          `Ya existe otra escala activa con vigencia desde ${vigenciaFinal}.`
        );
      }
    }

    await tx
      .update(versionesEscala)
      .set({
        nombre: input.nombre ?? actual.nombre,
        vigenciaDesde: vigenciaFinal,
        parcial: input.parcial ?? actual.parcial,
        activa: activaFinal,
        parametros: input.parametros
          ? JSON.stringify(input.parametros)
          : JSON.stringify(actual.parametros)
      })
      .where(eq(versionesEscala.id, id));

    if (input.filas) {
      await tx.delete(escalaFilas).where(eq(escalaFilas.versionEscalaId, id));
      for (const fila of input.filas) {
        await tx.insert(escalaFilas).values({
          versionEscalaId: id,
          orden: fila.orden,
          puestos: JSON.stringify(fila.puestos),
          basicoMensual: fila.basicoMensual,
          noRemMensual: fila.noRemMensual,
          valorHora: fila.valorHora,
          noRemHora: fila.noRemHora,
          baseObraSocialMensual: fila.baseObraSocialMensual ?? fila.basicoMensual,
          createdAt: now
        });
      }
    }

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'escala',
      entidadId: id,
      accion: 'EDITAR',
      antes: { nombre: actual.nombre, vigenciaDesde: actual.vigenciaDesde, activa: actual.activa },
      despues: { nombre: input.nombre ?? actual.nombre, vigenciaDesde: vigenciaFinal, activa: activaFinal }
    });
  });

  return obtenerEscalaPorId(id);
}
