import { and, asc, desc, eq, gte, lte, ne } from 'drizzle-orm';
import { obtenerDb, type DbExecutor } from '@/lib/db';
import { jornadas, liquidacionConceptos, liquidaciones } from '@/lib/db/schema';
import { ApiError } from '@/lib/errores';
import {
  esquemaAnularLiquidacion,
  esquemaCrearLiquidacion,
  esquemaEditarLiquidacion
} from '@/lib/esquemas/liquidaciones';
import {
  calcularLiquidacion,
  type ResultadoLiquidacion
} from '@/lib/dominio/motor-liquidacion';
import { esFechaFeriadoConRecargo } from '@/lib/dominio/feriados-reglas';
import { minutosACentesimas } from '@/lib/dominio/clasificador-jornada';
import { diaSemanaNumero, diasEnMes, formatearFecha, nombreDiaCorto } from '@/lib/formato';
import type { UsuarioSesion } from '@/lib/http/sesion';
import { registrarAuditoria } from './auditoria';
import { resolverEscalaVigente } from './escalas';
import { obtenerTodosFeriadosDominio } from './feriados';
import { exigirPerfilCompleto } from './perfiles';

export interface DetalleExtraGerente {
  fecha: string;
  programadoInicio: string | null;
  programadoFin: string | null;
  inicio: string | null;
  fin: string | null;
  extrasAntesMin: number;
  extrasDespuesMin: number;
  gerenteAutoriza: string | null;
}

export interface JornadaResumenRecibo {
  id: number;
  fecha: string;
  diaCorto: string;
  tipo: 'trabajada' | 'franco' | 'ausencia_injustificada' | 'ausencia_justificada' | 'licencia_anual';
  programadoInicio: string | null;
  programadoFin: string | null;
  inicio: string | null;
  fin: string | null;
  extrasAntesMin: number;
  extrasDespuesMin: number;
  gerenteAutoriza: string | null;
  centesimasTotales: number;
  centesimasNocturnas: number;
  centesimasFeriado: number;
  centesimasAdicionales: number;
  esFeriado: boolean;
  nombreFeriado: string | null;
  observacion: string | null;
}

export interface LiquidacionDetallePublica extends ResultadoLiquidacion {
  id: number | null;
  estado: 'simulacion' | 'borrador' | 'cerrada' | 'anulada';
  netoOficial: number | null;
  diferenciaOficial: number | null;
  observacion: string | null;
  motivoAnulacion: string | null;
  cerradaAt: string | null;
  anuladaAt: string | null;
  createdAt: string | null;
  anexoExtrasGerentes: DetalleExtraGerente[];
  jornadasDetalle: JornadaResumenRecibo[];
}

export async function agregarJornadasDePeriodo(
  tx: DbExecutor,
  usuarioId: number,
  periodo: string,
  tipo: 'q1' | 'q2' | 'mensual'
) {
  const ultimoDia = diasEnMes(periodo);
  const desdeMes = `${periodo}-01`;
  const hastaMes = `${periodo}-${String(ultimoDia).padStart(2, '0')}`;

  const todasDelMes = await tx
    .select()
    .from(jornadas)
    .where(
      and(
        eq(jornadas.usuarioId, usuarioId),
        gte(jornadas.fecha, desdeMes),
        lte(jornadas.fecha, hastaMes)
      )
    )
    .orderBy(asc(jornadas.fecha), asc(jornadas.inicio));

  const delTramo = todasDelMes.filter((j) => {
    const dia = Number(j.fecha.slice(8, 10));
    if (tipo === 'q1') return dia <= 15;
    if (tipo === 'q2') return dia >= 16;
    return true;
  });

  const feriadosDom = await obtenerTodosFeriadosDominio(tx);
  const trabajadas = delTramo.filter((j) => j.tipo === 'trabajada');

  let centesimasTotales = 0;
  let centesimasNocturnas = 0;
  let centesimasFeriado = 0;
  let centesimasAdicionales50 = 0;
  let centesimasAdicionales100 = 0;
  let minutosTotales = 0;

  const anexoExtrasGerentes: DetalleExtraGerente[] = [];
  const jornadasDetalle: JornadaResumenRecibo[] = delTramo.map((j) => {
    const fer = esFechaFeriadoConRecargo(j.fecha, feriadosDom);
    return {
      id: j.id,
      fecha: j.fecha,
      diaCorto: nombreDiaCorto(j.fecha),
      tipo: j.tipo,
      programadoInicio: j.programadoInicio,
      programadoFin: j.programadoFin,
      inicio: j.inicio,
      fin: j.fin,
      extrasAntesMin: j.extrasAntesMin,
      extrasDespuesMin: j.extrasDespuesMin,
      gerenteAutoriza: j.gerenteAutoriza,
      centesimasTotales: minutosACentesimas(j.minutosTotales),
      centesimasNocturnas: minutosACentesimas(j.minutosNocturnos),
      centesimasFeriado: minutosACentesimas(j.minutosFeriado),
      centesimasAdicionales: minutosACentesimas(j.minutosAdicionales),
      esFeriado: fer.esFeriado,
      nombreFeriado: fer.nombre,
      observacion: j.observacion
    };
  });

  for (const j of trabajadas) {
    minutosTotales += j.minutosTotales;
    centesimasTotales += minutosACentesimas(j.minutosTotales);
    centesimasNocturnas += minutosACentesimas(j.minutosNocturnos);
    centesimasFeriado += minutosACentesimas(j.minutosFeriado);
    const adicCent = minutosACentesimas(j.minutosAdicionales);
    const esDomOFer =
      diaSemanaNumero(j.fecha) === 0 || esFechaFeriadoConRecargo(j.fecha, feriadosDom).aplicaRecargo;
    if (esDomOFer) {
      centesimasAdicionales100 += adicCent;
    } else {
      centesimasAdicionales50 += adicCent;
    }

    if (j.extrasAntesMin > 0 || j.extrasDespuesMin > 0 || (j.gerenteAutoriza && j.gerenteAutoriza.trim())) {
      anexoExtrasGerentes.push({
        fecha: j.fecha,
        programadoInicio: j.programadoInicio,
        programadoFin: j.programadoFin,
        inicio: j.inicio,
        fin: j.fin,
        extrasAntesMin: j.extrasAntesMin,
        extrasDespuesMin: j.extrasDespuesMin,
        gerenteAutoriza: j.gerenteAutoriza
      });
    }
  }

  const inasistencia = todasDelMes.find(
    (j) =>
      j.tipo === 'ausencia_injustificada' ||
      j.tipo === 'ausencia_justificada' ||
      j.incumplida
  );

  let motivoPerdidaPresentismo: string | null = null;
  if (inasistencia) {
    if (inasistencia.tipo === 'ausencia_injustificada') {
      motivoPerdidaPresentismo = `Ausencia injustificada el ${formatearFecha(inasistencia.fecha)}.`;
    } else if (inasistencia.tipo === 'ausencia_justificada') {
      motivoPerdidaPresentismo = `Ausencia justificada el ${formatearFecha(inasistencia.fecha)} (Art. 50 solo exceptúa licencia anual).`;
    } else {
      motivoPerdidaPresentismo = `Jornada incumplida el ${formatearFecha(inasistencia.fecha)}.`;
    }
  }

  return {
    jornadasTrabajadas: trabajadas.length,
    minutosTotales,
    centesimasTotales,
    centesimasNocturnas,
    centesimasFeriado,
    centesimasAdicionales50,
    centesimasAdicionales100,
    tieneInasistenciaOIncumplidaMes: Boolean(inasistencia),
    motivoPerdidaPresentismo,
    anexoExtrasGerentes,
    jornadasDetalle
  };
}

async function calcularEnVivoParaUsuario(
  tx: DbExecutor,
  usuarioId: number,
  periodo: string,
  tipo: 'q1' | 'q2' | 'mensual',
  presentismoModo: 'auto' | 'si' | 'no'
) {
  const perfil = await exigirPerfilCompleto(usuarioId);
  const escala = await resolverEscalaVigente(tx, periodo);
  const agg = await agregarJornadasDePeriodo(tx, usuarioId, periodo, tipo);

  let baseRemunerativaQ1ParaPresentismo = 0;
  if (tipo === 'q2') {
    const [q1Cerrada] = await tx
      .select()
      .from(liquidaciones)
      .where(
        and(
          eq(liquidaciones.usuarioId, usuarioId),
          eq(liquidaciones.periodo, periodo),
          eq(liquidaciones.tipo, 'q1'),
          eq(liquidaciones.estado, 'cerrada')
        )
      )
      .limit(1);

    if (q1Cerrada?.snapshot) {
      const snap = JSON.parse(q1Cerrada.snapshot) as ResultadoLiquidacion;
      baseRemunerativaQ1ParaPresentismo =
        snap.baseRemunerativaSinPresentismo ?? snap.totales.remunerativo;
    } else {
      const aggQ1 = await agregarJornadasDePeriodo(tx, usuarioId, periodo, 'q1');
      const calcQ1 = calcularLiquidacion({
        periodo,
        tipo: 'q1',
        ...aggQ1,
        escala,
        perfil,
        presentismoModo: 'auto'
      });
      baseRemunerativaQ1ParaPresentismo = calcQ1.baseRemunerativaSinPresentismo;
    }
  }

  const calculo = calcularLiquidacion({
    periodo,
    tipo,
    ...agg,
    escala,
    perfil,
    presentismoModo,
    baseRemunerativaQ1ParaPresentismo
  });

  return {
    calculo,
    escala,
    anexoExtrasGerentes: agg.anexoExtrasGerentes,
    jornadasDetalle: agg.jornadasDetalle
  };
}

/**
 * Implementa RF-L1: simulador en vivo del pre-recibo sin persistir.
 */
export async function simularLiquidacion(
  usuario: UsuarioSesion,
  params: { periodo: string; tipo: 'q1' | 'q2' | 'mensual'; presentismoModo?: 'auto' | 'si' | 'no' }
): Promise<LiquidacionDetallePublica> {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(params.periodo)) {
    throw new ApiError(422, 'VALIDACION', 'Período inválido. Usá el formato AAAA-MM.');
  }
  const db = obtenerDb();
  const { calculo, anexoExtrasGerentes, jornadasDetalle } = await calcularEnVivoParaUsuario(
    db,
    usuario.id,
    params.periodo,
    params.tipo,
    params.presentismoModo ?? 'auto'
  );

  return {
    ...calculo,
    id: null,
    estado: 'simulacion',
    netoOficial: null,
    diferenciaOficial: null,
    observacion: null,
    motivoAnulacion: null,
    cerradaAt: null,
    anuladaAt: null,
    createdAt: null,
    anexoExtrasGerentes,
    jornadasDetalle
  };
}

/**
 * Implementa RF-L3 y Regla 6.1.6: obtiene el detalle completo de una liquidación propia.
 * Si está en borrador se recalcula en vivo; si está cerrada devuelve su snapshot inmutable + todas sus jornadas.
 */
export async function obtenerLiquidacionPorId(
  usuario: UsuarioSesion,
  id: number
): Promise<LiquidacionDetallePublica> {
  const db = obtenerDb();
  const [liq] = await db
    .select()
    .from(liquidaciones)
    .where(and(eq(liquidaciones.id, id), eq(liquidaciones.usuarioId, usuario.id)))
    .limit(1);

  if (!liq) {
    throw new ApiError(404, 'NO_ENCONTRADO', 'Liquidación no encontrada.');
  }

  let calculo: ResultadoLiquidacion;
  let anexoExtrasGerentes: DetalleExtraGerente[] = [];
  let jornadasDetalle: JornadaResumenRecibo[] = [];

  if ((liq.estado === 'cerrada' || liq.estado === 'anulada') && liq.snapshot) {
    const parsed = JSON.parse(liq.snapshot) as ResultadoLiquidacion & {
      jornadasDetalleSnapshot?: JornadaResumenRecibo[];
    };
    calculo = parsed;
    const agg = await agregarJornadasDePeriodo(db, usuario.id, liq.periodo, liq.tipo);
    anexoExtrasGerentes = agg.anexoExtrasGerentes;
    jornadasDetalle =
      parsed.jornadasDetalleSnapshot && parsed.jornadasDetalleSnapshot.length > 0
        ? parsed.jornadasDetalleSnapshot
        : agg.jornadasDetalle;
  } else {
    const vivo = await calcularEnVivoParaUsuario(
      db,
      usuario.id,
      liq.periodo,
      liq.tipo,
      liq.presentismoModo
    );
    calculo = vivo.calculo;
    anexoExtrasGerentes = vivo.anexoExtrasGerentes;
    jornadasDetalle = vivo.jornadasDetalle;
  }

  const diferenciaOficial =
    liq.netoOficial !== null ? calculo.totales.neto - liq.netoOficial : null;

  return {
    ...calculo,
    id: liq.id,
    estado: liq.estado,
    netoOficial: liq.netoOficial,
    diferenciaOficial,
    observacion: liq.observacion,
    motivoAnulacion: liq.motivoAnulacion,
    cerradaAt: liq.cerradaAt,
    anuladaAt: liq.anuladaAt,
    createdAt: liq.createdAt,
    anexoExtrasGerentes,
    jornadasDetalle
  };
}

/**
 * Implementa RF-L9: listado de liquidaciones optimizado (usa snapshots para cerradas/anuladas
 * y ejecuta en paralelo los borradores sin N+1 secuencial).
 */
export async function listarLiquidaciones(
  usuario: UsuarioSesion,
  filtros: { anio?: string; tipo?: string; estado?: string } = {}
) {
  const db = obtenerDb();
  const rows = await db
    .select()
    .from(liquidaciones)
    .where(eq(liquidaciones.usuarioId, usuario.id))
    .orderBy(desc(liquidaciones.periodo), desc(liquidaciones.id));

  const filtradas = rows.filter((r) => {
    if (filtros.anio && filtros.anio !== 'todos' && !r.periodo.startsWith(filtros.anio)) return false;
    if (filtros.tipo && filtros.tipo !== 'todos' && r.tipo !== filtros.tipo) return false;
    if (filtros.estado && filtros.estado !== 'todos' && r.estado !== filtros.estado) return false;
    return true;
  });

  return Promise.all(
    filtradas.map(async (r) => {
      if ((r.estado === 'cerrada' || r.estado === 'anulada') && r.snapshot) {
        const snap = JSON.parse(r.snapshot) as ResultadoLiquidacion;
        return {
          id: r.id,
          periodo: r.periodo,
          tipo: r.tipo,
          estado: r.estado,
          presentismoModo: r.presentismoModo,
          escalaNombre: snap.escala.nombre,
          centesimasTotales: snap.resumenHoras.centesimasTotales,
          bruto: snap.totales.bruto,
          neto: snap.totales.neto,
          netoOficial: r.netoOficial,
          diferenciaOficial: r.netoOficial !== null ? snap.totales.neto - r.netoOficial : null,
          cerradaAt: r.cerradaAt,
          createdAt: r.createdAt
        };
      }
      const det = await obtenerLiquidacionPorId(usuario, r.id);
      return {
        id: r.id,
        periodo: r.periodo,
        tipo: r.tipo,
        estado: r.estado,
        presentismoModo: r.presentismoModo,
        escalaNombre: det.escala.nombre,
        centesimasTotales: det.resumenHoras.centesimasTotales,
        bruto: det.totales.bruto,
        neto: det.totales.neto,
        netoOficial: r.netoOficial,
        diferenciaOficial: det.diferenciaOficial,
        cerradaAt: r.cerradaAt,
        createdAt: r.createdAt
      };
    })
  );
}

/**
 * Implementa RF-L2: emite una nueva liquidación en estado borrador validando superposición (409 LIQUIDACION_EXISTENTE).
 */
export async function crearLiquidacion(
  usuario: UsuarioSesion,
  datosSinValidar: unknown
): Promise<LiquidacionDetallePublica> {
  const input = esquemaCrearLiquidacion.parse(datosSinValidar);
  const db = obtenerDb();
  const now = new Date().toISOString();

  const nuevaId = await db.transaction(async (tx) => {
    // Exigir perfil completo y escala vigente antes de emitir
    const { calculo, escala } = await calcularEnVivoParaUsuario(
      tx,
      usuario.id,
      input.periodo,
      input.tipo,
      input.presentismoModo
    );

    const activas = await tx
      .select()
      .from(liquidaciones)
      .where(
        and(
          eq(liquidaciones.usuarioId, usuario.id),
          eq(liquidaciones.periodo, input.periodo),
          ne(liquidaciones.estado, 'anulada')
        )
      );

    const superpuesta = activas.some(
      (l) => l.tipo === input.tipo || l.tipo === 'mensual' || input.tipo === 'mensual'
    );
    if (superpuesta) {
      throw new ApiError(
        409,
        'LIQUIDACION_EXISTENTE',
        'Ya existe una liquidación activa que se superpone con ese período y tipo.'
      );
    }

    const [creada] = await tx
      .insert(liquidaciones)
      .values({
        usuarioId: usuario.id,
        periodo: input.periodo,
        tipo: input.tipo,
        estado: 'borrador',
        presentismoModo: input.presentismoModo,
        versionEscalaId: escala.id,
        snapshot: null,
        totalRemunerativo: calculo.totales.remunerativo,
        totalNoRemunerativo: calculo.totales.noRemunerativo,
        totalRetenciones: calculo.totales.retenciones,
        redondeo: calculo.totales.redondeo,
        neto: calculo.totales.neto,
        netoOficial: input.netoOficial ?? null,
        observacion: input.observacion ?? null,
        createdAt: now
      })
      .returning();

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'liquidacion',
      entidadId: creada.id,
      accion: 'CREAR',
      antes: null,
      despues: { periodo: creada.periodo, tipo: creada.tipo, estado: creada.estado }
    });

    return creada.id;
  });

  return obtenerLiquidacionPorId(usuario, nuevaId);
}

/**
 * Implementa RF-L4 y RF-L5: edita presentismo (solo en borrador), netoOficial y observación.
 */
export async function editarLiquidacion(
  usuario: UsuarioSesion,
  id: number,
  datosSinValidar: unknown
): Promise<LiquidacionDetallePublica> {
  const input = esquemaEditarLiquidacion.parse(datosSinValidar);
  const db = obtenerDb();

  await db.transaction(async (tx) => {
    const [actual] = await tx
      .select()
      .from(liquidaciones)
      .where(and(eq(liquidaciones.id, id), eq(liquidaciones.usuarioId, usuario.id)))
      .limit(1);

    if (!actual) {
      throw new ApiError(404, 'NO_ENCONTRADO', 'Liquidación no encontrada.');
    }

    if (actual.estado === 'anulada') {
      throw new ApiError(409, 'LIQUIDACION_ANULADA', 'No se puede editar una liquidación anulada.');
    }

    if (
      actual.estado === 'cerrada' &&
      input.presentismoModo !== undefined &&
      input.presentismoModo !== actual.presentismoModo
    ) {
      throw new ApiError(
        409,
        'LIQUIDACION_CERRADA',
        'En una liquidación cerrada solo se puede actualizar el neto oficial y la observación.'
      );
    }

    const [editada] = await tx
      .update(liquidaciones)
      .set({
        presentismoModo:
          actual.estado === 'borrador' && input.presentismoModo !== undefined
            ? input.presentismoModo
            : actual.presentismoModo,
        netoOficial: input.netoOficial !== undefined ? input.netoOficial : actual.netoOficial,
        observacion: input.observacion !== undefined ? input.observacion : actual.observacion
      })
      .where(eq(liquidaciones.id, id))
      .returning();

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'liquidacion',
      entidadId: id,
      accion: 'EDITAR',
      antes: {
        presentismoModo: actual.presentismoModo,
        netoOficial: actual.netoOficial,
        observacion: actual.observacion
      },
      despues: {
        presentismoModo: editada.presentismoModo,
        netoOficial: editada.netoOficial,
        observacion: editada.observacion
      }
    });
  });

  return obtenerLiquidacionPorId(usuario, id);
}

/**
 * Implementa RF-L6 y Regla 6.1.6: cierra una liquidación en transacción congelando snapshot y conceptos.
 */
export async function cerrarLiquidacion(
  usuario: UsuarioSesion,
  id: number
): Promise<LiquidacionDetallePublica> {
  const db = obtenerDb();
  const now = new Date().toISOString();

  await db.transaction(async (tx) => {
    const [actual] = await tx
      .select()
      .from(liquidaciones)
      .where(and(eq(liquidaciones.id, id), eq(liquidaciones.usuarioId, usuario.id)))
      .limit(1);

    if (!actual) {
      throw new ApiError(404, 'NO_ENCONTRADO', 'Liquidación no encontrada.');
    }
    if (actual.estado === 'cerrada') {
      throw new ApiError(409, 'LIQUIDACION_CERRADA', 'La liquidación ya se encuentra cerrada.');
    }
    if (actual.estado === 'anulada') {
      throw new ApiError(409, 'LIQUIDACION_ANULADA', 'No se puede cerrar una liquidación anulada.');
    }

    const { calculo, escala, jornadasDetalle } = await calcularEnVivoParaUsuario(
      tx,
      usuario.id,
      actual.periodo,
      actual.tipo,
      actual.presentismoModo
    );

    await tx
      .update(liquidaciones)
      .set({
        estado: 'cerrada',
        versionEscalaId: escala.id,
        snapshot: JSON.stringify({ ...calculo, jornadasDetalleSnapshot: jornadasDetalle }),
        totalRemunerativo: calculo.totales.remunerativo,
        totalNoRemunerativo: calculo.totales.noRemunerativo,
        totalRetenciones: calculo.totales.retenciones,
        redondeo: calculo.totales.redondeo,
        neto: calculo.totales.neto,
        cerradaAt: now
      })
      .where(eq(liquidaciones.id, id));

    await tx.delete(liquidacionConceptos).where(eq(liquidacionConceptos.liquidacionId, id));
    for (const c of calculo.conceptos) {
      await tx.insert(liquidacionConceptos).values({
        liquidacionId: id,
        codigo: c.codigo,
        descripcion: c.descripcion,
        tipo: c.tipo,
        unidades: c.unidades,
        valorUnitario: c.valorUnitario,
        base: c.base,
        porcentaje: c.porcentajeBp,
        importe: c.importe,
        orden: c.orden,
        createdAt: now
      });
    }

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'liquidacion',
      entidadId: id,
      accion: 'CERRAR',
      antes: { estado: 'borrador' },
      despues: {
        estado: 'cerrada',
        neto: calculo.totales.neto,
        escalaId: escala.id
      }
    });
  });

  return obtenerLiquidacionPorId(usuario, id);
}

/**
 * Implementa RF-L7: anula una liquidación con motivo obligatorio y libera el período.
 */
export async function anularLiquidacion(
  usuario: UsuarioSesion,
  id: number,
  datosSinValidar: unknown
): Promise<LiquidacionDetallePublica> {
  const { motivo } = esquemaAnularLiquidacion.parse(datosSinValidar);
  const db = obtenerDb();
  const now = new Date().toISOString();

  await db.transaction(async (tx) => {
    const [actual] = await tx
      .select()
      .from(liquidaciones)
      .where(and(eq(liquidaciones.id, id), eq(liquidaciones.usuarioId, usuario.id)))
      .limit(1);

    if (!actual) {
      throw new ApiError(404, 'NO_ENCONTRADO', 'Liquidación no encontrada.');
    }
    if (actual.estado === 'anulada') {
      throw new ApiError(409, 'LIQUIDACION_ANULADA', 'La liquidación ya estaba anulada.');
    }

    let snapshot = actual.snapshot;
    if (!snapshot) {
      const vivo = await calcularEnVivoParaUsuario(
        tx,
        usuario.id,
        actual.periodo,
        actual.tipo,
        actual.presentismoModo
      ).catch(() => null);
      if (vivo) {
        snapshot = JSON.stringify(vivo.calculo);
      }
    }

    await tx
      .update(liquidaciones)
      .set({
        estado: 'anulada',
        snapshot,
        motivoAnulacion: motivo,
        anuladaAt: now
      })
      .where(eq(liquidaciones.id, id));

    await registrarAuditoria(tx, {
      usuarioId: usuario.id,
      entidad: 'liquidacion',
      entidadId: id,
      accion: 'ANULAR',
      antes: { estado: actual.estado },
      despues: { estado: 'anulada', motivo }
    });
  });

  return obtenerLiquidacionPorId(usuario, id);
}
