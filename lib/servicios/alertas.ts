import { and, desc, eq, gt, gte, lte } from 'drizzle-orm';
import { obtenerDb } from '@/lib/db';
import {
  importaciones,
  jornadas,
  liquidaciones,
  perfilesLaborales,
  versionesEscala
} from '@/lib/db/schema';
import { calcularAntiguedad } from '@/lib/dominio/antiguedad';
import {
  diasEnMes,
  formatearFecha,
  formatearPeriodo,
  obtenerFechaActualArgentina
} from '@/lib/formato';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { resolverEscalaVigente } from './escalas';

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
 * Implementa RF-A1 en UNA sola ronda paralela contra Turso (sin cascadas secuenciales).
 */
export async function calcularAlertasUsuario(
  usuario: UsuarioSesion,
  mesReferencia: string
): Promise<AlertaInApp[]> {
  const db = obtenerDb();
  const alertas: AlertaInApp[] = [];
  const hoy = obtenerFechaActualArgentina();
  const desdeMes = `${mesReferencia}-01`;
  const hastaMes = `${mesReferencia}-${String(diasEnMes(mesReferencia)).padStart(2, '0')}`;

  const [perfilRows, escala, futuraRows, jornadasMes, liqsMes, borradores] = await Promise.all([
    db
      .select()
      .from(perfilesLaborales)
      .where(eq(perfilesLaborales.usuarioId, usuario.id))
      .limit(1),
    resolverEscalaVigente(db, mesReferencia).catch(() => null),
    db
      .select({
        id: versionesEscala.id,
        nombre: versionesEscala.nombre,
        vigenciaDesde: versionesEscala.vigenciaDesde
      })
      .from(versionesEscala)
      .where(and(eq(versionesEscala.activa, true), gt(versionesEscala.vigenciaDesde, mesReferencia)))
      .orderBy(desc(versionesEscala.vigenciaDesde))
      .limit(1),
    db
      .select({
        fecha: jornadas.fecha,
        tipo: jornadas.tipo,
        minutosTotales: jornadas.minutosTotales,
        incumplida: jornadas.incumplida
      })
      .from(jornadas)
      .where(
        and(
          eq(jornadas.usuarioId, usuario.id),
          gte(jornadas.fecha, desdeMes),
          lte(jornadas.fecha, hastaMes)
        )
      ),
    db
      .select({ tipo: liquidaciones.tipo, estado: liquidaciones.estado })
      .from(liquidaciones)
      .where(and(eq(liquidaciones.usuarioId, usuario.id), eq(liquidaciones.periodo, mesReferencia))),
    db
      .select({
        id: importaciones.id,
        tipo: importaciones.tipo,
        archivoNombre: importaciones.archivoNombre,
        createdAt: importaciones.createdAt
      })
      .from(importaciones)
      .where(and(eq(importaciones.usuarioId, usuario.id), eq(importaciones.estado, 'borrador')))
  ]);

  const perfil = perfilRows[0];
  const futura = futuraRows[0];

  if (!perfil || !perfil.codigoPuesto || !perfil.fechaIngreso) {
    alertas.push({
      id: 'perfil-incompleto',
      tipo: 'perfil_incompleto',
      nivel: 'danger',
      titulo: 'Perfil laboral incompleto',
      detalle: 'Cargá tu categoría y fecha de ingreso para calcular tus recibos.',
      enlace: '/perfil'
    });
  } else if (escala) {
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
        detalle: `El ${formatearFecha(ant.proximoSaltoFecha)} pasás al ${ant.aniosCumplidos < 2 ? 2 : ant.aniosCumplidos + 1} %.`,
        enlace: '/perfil'
      });
    }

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
        detalle: `La escala "${escala.nombre}" rige desde ${formatearPeriodo(escala.vigenciaDesde)}. Verificá si salió una actualización.`,
        enlace: '/convenio'
      });
    }
  }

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

  const inasistencia = jornadasMes.find(
    (j) =>
      j.tipo === 'ausencia_injustificada' ||
      j.tipo === 'ausencia_justificada' ||
      j.incumplida
  );
  if (inasistencia) {
    alertas.push({
      id: `presentismo-riesgo-${mesReferencia}`,
      tipo: 'presentismo',
      nivel: 'warning',
      titulo: `Presentismo en riesgo (${formatearPeriodo(mesReferencia)})`,
      detalle: `Se registró una novedad el ${formatearFecha(inasistencia.fecha)}.`,
      enlace: `/jornadas?mes=${mesReferencia}`
    });
  }

  const tieneQ1 = jornadasMes.some(
    (j) => j.tipo === 'trabajada' && Number(j.fecha.slice(8, 10)) <= 15 && j.minutosTotales > 0
  );
  if (tieneQ1 && !liqsMes.some((l) => l.tipo === 'q1' && l.estado === 'cerrada')) {
    alertas.push({
      id: `quincena-abierta-${mesReferencia}-q1`,
      tipo: 'quincena_sin_liquidar',
      nivel: 'info',
      titulo: `1.ª Quincena sin cerrar (${formatearPeriodo(mesReferencia)})`,
      detalle: 'Tenés jornadas cargadas en la 1.ª quincena sin recibo cerrado.',
      enlace: '/liquidaciones'
    });
  }

  const limite24h = Date.now() - 24 * 60 * 60 * 1000;
  for (const imp of borradores) {
    if (new Date(imp.createdAt).getTime() < limite24h) {
      alertas.push({
        id: `importacion-pendiente-${imp.id}`,
        tipo: 'importacion_pendiente',
        nivel: 'warning',
        titulo: 'Borrador de horarios pendiente',
        detalle: `El borrador "${imp.archivoNombre}" lleva más de 24 h abierto.`,
        enlace:
          imp.tipo === 'horarios'
            ? `/jornadas/importar/${imp.id}`
            : `/convenio/importar/${imp.id}`
      });
    }
  }

  return alertas;
}
