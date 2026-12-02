import { and, desc, eq, gt } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import { importaciones, liquidaciones, perfilesLaborales, versionesEscala } from '@/lib/db/schema';
import { calcularAntiguedad } from '@/lib/dominio/antiguedad';
import { formatearFecha, formatearPeriodo, obtenerFechaActualArgentina } from '@/lib/formato';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { resolverEscalaVigente } from './escalas';
import { agregarJornadasDePeriodo } from './liquidaciones';

export interface AlertaInApp {
  id: string;
  tipo:
    | 'antiguedad'
    | 'presentismo'
    | 'escala'
    | 'quincena_sin_liquidar'
    | 'perfil_incompleto'
    | 'importacion_pendiente';
  nivel: 'info' | 'warning' | 'danger';
  titulo: string;
  detalle: string;
  enlace: string;
}

/**
 * Implementa RF-A1: calcula en el servidor todas las alertas in-app del usuario autenticado.
 */
export async function calcularAlertasUsuario(
  usuario: UsuarioSesion,
  mesReferencia: string
): Promise<AlertaInApp[]> {
  const db = obtenerDb();
  const alertas: AlertaInApp[] = [];
  const hoy = obtenerFechaActualArgentina();

  // (e) Perfil incompleto
  const [perfil] = await db
    .select()
    .from(perfilesLaborales)
    .where(eq(perfilesLaborales.usuarioId, usuario.id))
    .limit(1);

  if (!perfil || !perfil.codigoPuesto || !perfil.fechaIngreso) {
    alertas.push({
      id: 'perfil-incompleto',
      tipo: 'perfil_incompleto',
      nivel: 'danger',
      titulo: 'Perfil laboral incompleto',
      detalle: 'Cargá tu categoría/puesto y fecha de ingreso para liquidar e importar horarios.',
      enlace: '/perfil'
    });
  } else {
    const escala = await resolverEscalaVigente(db, mesReferencia).catch(() => null);
    if (escala) {
      // (a) Salto de antigüedad dentro de los próximos 45 días
      const ant = calcularAntiguedad(
        perfil.fechaIngreso,
        mesReferencia,
        escala.parametros.pctAntiguedadPorAnio,
        escala.parametros.aniosMinimosAntiguedad
      );
      if (
        ant.diasHastaProximoSalto !== null &&
        ant.diasHastaProximoSalto >= 0 &&
        ant.diasHastaProximoSalto <= 45
      ) {
        alertas.push({
          id: 'antiguedad-proxima',
          tipo: 'antiguedad',
          nivel: 'warning',
          titulo: 'Próximo salto de antigüedad',
          detalle: `El ${formatearFecha(ant.proximoSaltoFecha)} pasás al ${ant.aniosCumplidos < 2 ? 2 : ant.aniosCumplidos + 1} % (Art. 51).`,
          enlace: '/perfil'
        });
      }

      // (c) Escala vigente con más de 60 días
      const [vy, vm] = escala.vigenciaDesde.split('-').map(Number);
      const fechaEsc = new Date(Date.UTC(vy, vm - 1, 1));
      const fechaHoy = new Date(`${hoy}T00:00:00Z`);
      const diasEscala = Math.floor((fechaHoy.getTime() - fechaEsc.getTime()) / 86_400_000);
      if (diasEscala > 60) {
        alertas.push({
          id: 'escala-antigua',
          tipo: 'escala',
          nivel: 'info',
          titulo: 'Escala salarial con más de 60 días',
          detalle: `La escala "${escala.nombre}" rige desde ${formatearPeriodo(escala.vigenciaDesde)}. Verificá si hay una actualización paritaria.`,
          enlace: '/convenio'
        });
      }
    }
  }

  // (c2) Escala futura publicada
  const [futura] = await db
    .select()
    .from(versionesEscala)
    .where(and(eq(versionesEscala.activa, true), gt(versionesEscala.vigenciaDesde, mesReferencia)))
    .orderBy(desc(versionesEscala.vigenciaDesde))
    .limit(1);

  if (futura) {
    alertas.push({
      id: `escala-futura-${futura.id}`,
      tipo: 'escala',
      nivel: 'info',
      titulo: 'Nueva escala salarial próxima',
      detalle: `"${futura.nombre}" entra en vigencia en ${formatearPeriodo(futura.vigenciaDesde)}.`,
      enlace: '/convenio'
    });
  }

  // (b) Presentismo en riesgo en el mes
  const aggMes = await agregarJornadasDePeriodo(db, usuario.id, mesReferencia, 'mensual');
  if (aggMes.tieneInasistenciaOIncumplidaMes) {
    alertas.push({
      id: `presentismo-riesgo-${mesReferencia}`,
      tipo: 'presentismo',
      nivel: 'warning',
      titulo: `Presentismo en riesgo (${formatearPeriodo(mesReferencia)})`,
      detalle: aggMes.motivoPerdidaPresentismo || 'Se detectaron ausencias o jornadas incumplidas.',
      enlace: `/jornadas?mes=${mesReferencia}`
    });
  }

  // (d) Quincena terminada sin liquidación cerrada
  const aggQ1 = await agregarJornadasDePeriodo(db, usuario.id, mesReferencia, 'q1');
  if (aggQ1.centesimasTotales > 0) {
    const [q1Cerrada] = await db
      .select({ id: liquidaciones.id })
      .from(liquidaciones)
      .where(
        and(
          eq(liquidaciones.usuarioId, usuario.id),
          eq(liquidaciones.periodo, mesReferencia),
          eq(liquidaciones.tipo, 'q1'),
          eq(liquidaciones.estado, 'cerrada')
        )
      )
      .limit(1);

    if (!q1Cerrada) {
      alertas.push({
        id: `quincena-abierta-${mesReferencia}-q1`,
        tipo: 'quincena_sin_liquidar',
        nivel: 'info',
        titulo: `1.ª Quincena sin cerrar (${formatearPeriodo(mesReferencia)})`,
        detalle: 'Tenés jornadas cargadas en la 1.ª quincena sin liquidación cerrada.',
        enlace: '/liquidaciones'
      });
    }
  }

  // (f) Importaciones en borrador con más de 24 h
  const borradores = await db
    .select()
    .from(importaciones)
    .where(and(eq(importaciones.usuarioId, usuario.id), eq(importaciones.estado, 'borrador')));

  const limite24h = Date.now() - 24 * 60 * 60 * 1000;
  for (const imp of borradores) {
    if (new Date(imp.createdAt).getTime() < limite24h) {
      alertas.push({
        id: `importacion-pendiente-${imp.id}`,
        tipo: 'importacion_pendiente',
        nivel: 'warning',
        titulo: 'Importación PDF pendiente de confirmar',
        detalle: `El borrador "${imp.archivoNombre}" lleva más de 24 h sin confirmarse.`,
        enlace:
          imp.tipo === 'horarios'
            ? `/jornadas/importar/${imp.id}`
            : `/convenio/importar/${imp.id}`
      });
    }
  }

  return alertas;
}
