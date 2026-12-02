import { eq } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import { perfilesLaborales } from '@/lib/db/schema';
import { ApiError } from '@/lib/errores';
import { esquemaPerfil } from '@/lib/esquemas/perfil';
import { obtenerMesActualArgentina } from '@/lib/formato';
import { calcularAntiguedad } from '@/lib/dominio/antiguedad';
import { buscarFilaPuesto, type PerfilLiquidacion } from '@/lib/dominio/motor-liquidacion';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { registrarAuditoria } from './auditoria';
import { resolverEscalaVigente, verificarPuestoExisteEnEscalas } from './escalas';

export interface PerfilPublico extends PerfilLiquidacion {
  id: number;
  usuarioId: number;
  aliasPlanilla: string[];
  antiguedad: {
    aniosCumplidos: number;
    porcentajeBp: number;
    proximoSaltoFecha: string | null;
    diasHastaProximoSalto: number | null;
  };
  puestoActual: {
    codigo: number;
    nombre: string;
    valorHora: number;
    noRemHora: number;
    basicoMensual: number;
  } | null;
}

/**
 * Implementa RF-P3: exige que el usuario tenga perfil laboral completo.
 */
export async function exigirPerfilCompleto(usuarioId: number) {
  const db = obtenerDb();
  const [perfil] = await db
    .select()
    .from(perfilesLaborales)
    .where(eq(perfilesLaborales.usuarioId, usuarioId))
    .limit(1);

  if (!perfil || !perfil.codigoPuesto || !perfil.fechaIngreso) {
    throw new ApiError(
      422,
      'PERFIL_INCOMPLETO',
      'Completá tu categoría/puesto y fecha de ingreso en tu perfil laboral antes de continuar.'
    );
  }

  return {
    ...perfil,
    aliasPlanilla: JSON.parse(perfil.aliasPlanilla || '[]') as string[]
  };
}

/**
 * Implementa RF-P1 y RF-P2: devuelve el perfil laboral propio con cálculo vivo de antigüedad y puesto.
 */
export async function obtenerPerfil(
  usuario: UsuarioSesion,
  periodoRef?: string
): Promise<PerfilPublico | null> {
  const db = obtenerDb();
  const [perfil] = await db
    .select()
    .from(perfilesLaborales)
    .where(eq(perfilesLaborales.usuarioId, usuario.id))
    .limit(1);

  if (!perfil) return null;

  const periodo = periodoRef || obtenerMesActualArgentina();
  const escala = await resolverEscalaVigente(db, periodo).catch(() => null);
  const ant = calcularAntiguedad(
    perfil.fechaIngreso,
    periodo,
    escala?.parametros.pctAntiguedadPorAnio ?? 100,
    escala?.parametros.aniosMinimosAntiguedad ?? 2
  );
  const puestoInfo = escala ? buscarFilaPuesto(escala, perfil.codigoPuesto) : null;

  return {
    id: perfil.id,
    usuarioId: perfil.usuarioId,
    nombrePlanilla: perfil.nombrePlanilla,
    aliasPlanilla: JSON.parse(perfil.aliasPlanilla || '[]') as string[],
    legajo: perfil.legajo,
    cuil: perfil.cuil,
    codigoPuesto: perfil.codigoPuesto,
    fechaIngreso: perfil.fechaIngreso,
    jornada: perfil.jornada,
    obraSocial: perfil.obraSocial,
    antiguedad: ant,
    puestoActual: puestoInfo
      ? {
          codigo: puestoInfo.puesto.codigo,
          nombre: puestoInfo.puesto.nombre,
          valorHora: puestoInfo.fila.valorHora,
          noRemHora: puestoInfo.fila.noRemHora,
          basicoMensual: puestoInfo.fila.basicoMensual
        }
      : null
  };
}

/**
 * Implementa RF-P1 y RF-P2: crea o actualiza el perfil laboral del usuario autenticado.
 * Valida CUIL módulo 11 y existencia del código de puesto en alguna escala activa.
 */
export async function guardarPerfil(usuario: UsuarioSesion, datosSinValidar: unknown) {
  const input = esquemaPerfil.parse(datosSinValidar);
  const db = obtenerDb();

  const existePuesto = await verificarPuestoExisteEnEscalas(db, input.codigoPuesto);
  if (!existePuesto) {
    throw new ApiError(
      422,
      'PUESTO_INEXISTENTE',
      `El código de puesto ${input.codigoPuesto} no existe en ninguna versión activa de escala salarial.`
    );
  }

  const now = new Date().toISOString();
  const aliasJson = JSON.stringify(input.aliasPlanilla ?? []);

  await db.transaction(async (tx) => {
    const [actual] = await tx
      .select()
      .from(perfilesLaborales)
      .where(eq(perfilesLaborales.usuarioId, usuario.id))
      .limit(1);

    if (actual) {
      const [editado] = await tx
        .update(perfilesLaborales)
        .set({
          nombrePlanilla: input.nombrePlanilla,
          aliasPlanilla: aliasJson,
          legajo: input.legajo || null,
          cuil: input.cuil || null,
          codigoPuesto: input.codigoPuesto,
          fechaIngreso: input.fechaIngreso,
          jornada: input.jornada,
          obraSocial: input.obraSocial,
          updatedAt: now
        })
        .where(eq(perfilesLaborales.id, actual.id))
        .returning();

      await registrarAuditoria(tx, {
        usuarioId: usuario.id,
        entidad: 'perfil',
        entidadId: actual.id,
        accion: 'EDITAR',
        antes: actual,
        despues: editado
      });
    } else {
      const [creado] = await tx
        .insert(perfilesLaborales)
        .values({
          usuarioId: usuario.id,
          nombrePlanilla: input.nombrePlanilla,
          aliasPlanilla: aliasJson,
          legajo: input.legajo || null,
          cuil: input.cuil || null,
          codigoPuesto: input.codigoPuesto,
          fechaIngreso: input.fechaIngreso,
          jornada: input.jornada,
          obraSocial: input.obraSocial,
          createdAt: now,
          updatedAt: now
        })
        .returning();

      await registrarAuditoria(tx, {
        usuarioId: usuario.id,
        entidad: 'perfil',
        entidadId: creado.id,
        accion: 'CREAR',
        antes: null,
        despues: creado
      });
    }
  });

  return (await obtenerPerfil(usuario))!;
}
