'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Lock,
  Printer,
  Scale,
  UserCheck
} from 'lucide-react';
import { toast } from 'sonner';
import {
  accionAnularLiquidacion,
  accionCerrarLiquidacion,
  accionEditarLiquidacion
} from '@/lib/acciones';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative } from '@/components/ui/input';
import { DialogoConfirmacion, InsigniaEstado } from '@/components/compartidos/Estados';
import {
  formatearCuil,
  formatearFecha,
  formatearHoras,
  formatearMinutos,
  formatearPeriodo,
  formatearPesos,
  formatearPorcentajeBp
} from '@/lib/formato';
import type { LiquidacionDetallePublica } from '@/lib/servicios/liquidaciones';

export function VistaEspejoRecibo({
  detalle,
  soloSimulacion = false
}: {
  detalle: LiquidacionDetallePublica;
  soloSimulacion?: boolean;
}) {
  const router = useRouter();
  const [verTodos, setVerTodos] = useState(false);
  const [netoOficialStr, setNetoOficialStr] = useState(
    detalle.netoOficial !== null ? (detalle.netoOficial / 100).toFixed(2).replace('.', ',') : ''
  );
  const [observacion, setObservacion] = useState(detalle.observacion ?? '');
  const [presentismoModo, setPresentismoModo] = useState<'auto' | 'si' | 'no'>(
    detalle.presentismoModo
  );
  const valorHoraBasico =
    detalle.conceptos.find((c) => c.codigo === 1)?.valorUnitario ?? 0;
  const [guardando, setGuardando] = useState(false);
  const [cerrarOpen, setCerrarOpen] = useState(false);
  const [anularOpen, setAnularOpen] = useState(false);
  const [procesandoEstado, setProcesandoEstado] = useState(false);

  const conceptosVisibles = verTodos
    ? detalle.conceptos
    : detalle.conceptos.filter((c) => c.importe !== 0 || c.unidades !== null);

  const guardarConciliacion = async () => {
    if (!detalle.id) return;
    setGuardando(true);
    try {
      let netoOficialCent: number | null = null;
      const limpio = netoOficialStr.trim();
      if (limpio !== '') {
        const norm = limpio.replace(/\./g, '').replace(',', '.');
        const val = Number(norm);
        if (!Number.isFinite(val) || val < 0) {
          toast.error('Ingresá un neto oficial válido (ej. 289219,00).');
          return;
        }
        netoOficialCent = Math.round(val * 100);
      }

      const payload: Record<string, unknown> = {
        netoOficial: netoOficialCent,
        observacion: observacion.trim() || null
      };
      if (detalle.estado === 'borrador') {
        payload.presentismoModo = presentismoModo;
      }

      const res = await accionEditarLiquidacion(detalle.id, payload);
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success('Conciliación actualizada.');
      router.refresh();
    } finally {
      setGuardando(false);
    }
  };

  const confirmarCierre = async () => {
    if (!detalle.id) return;
    setProcesandoEstado(true);
    try {
      const res = await accionCerrarLiquidacion(detalle.id);
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success('Liquidación cerrada. Los datos del período quedaron congelados.');
      setCerrarOpen(false);
      router.refresh();
    } finally {
      setProcesandoEstado(false);
    }
  };

  const confirmarAnulacion = async (motivo?: string) => {
    if (!detalle.id || !motivo) return;
    setProcesandoEstado(true);
    try {
      const res = await accionAnularLiquidacion(detalle.id, { motivo });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success('Liquidación anulada. El período fue liberado.');
      setAnularOpen(false);
      router.refresh();
    } finally {
      setProcesandoEstado(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Barra de controles superior (no-print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {!soloSimulacion && <InsigniaEstado estado={detalle.estado} />}
          <Badge variant="amber">
            Escala: {detalle.escala.nombre} ({formatearPesos(valorHoraBasico)}/h)
          </Badge>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setVerTodos((v) => !v)}
          >
            {verTodos ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {verTodos ? 'Ocultar conceptos en $ 0' : 'Ver todos los conceptos'}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="default" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Imprimir
          </Button>
          {detalle.id && (
            <Button asChild size="sm" variant="primary">
              <a href={`/api/liquidaciones/${detalle.id}/pdf`} download>
                <Download className="h-3.5 w-3.5" /> Descargar PDF
              </a>
            </Button>
          )}
          {detalle.id && detalle.estado === 'borrador' && (
            <Button size="sm" variant="amber" onClick={() => setCerrarOpen(true)}>
              <Lock className="h-3.5 w-3.5" /> Cerrar liquidación
            </Button>
          )}
          {detalle.id && detalle.estado !== 'anulada' && (
            <Button size="sm" variant="danger" onClick={() => setAnularOpen(true)}>
              <Ban className="h-3.5 w-3.5" /> Anular
            </Button>
          )}
        </div>
      </div>

      {/* Hoja espejo arquitectónica blanca */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden border border-[#1a2629]/20 bg-[#f7f7f4] p-5 text-[#10181a] shadow-2xl sm:p-8"
      >
        {/* Marca de agua diagonal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden"
        >
          <span className="-rotate-25 whitespace-nowrap font-editorial text-2xl font-bold uppercase tracking-[0.22em] text-[#10181a]/[0.06] sm:text-4xl">
            PRE-RECIBO ESTIMATIVO — SIN VALIDEZ LEGAL
          </span>
        </div>

        <div className="relative z-10 space-y-5">
          {/* Cabecera del recibo */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#10181a] pb-4">
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.22em] text-[#5b441a]">
                SIGCH · Pre-Recibo Espejo CCT 329/2000 (FTPSRCHPyA)
              </p>
              <h2 className="font-editorial mt-1 text-2xl font-semibold uppercase tracking-[0.06em] sm:text-3xl">
                {formatearPeriodo(detalle.periodo, detalle.tipo)}
              </h2>
              <p className="mt-0.5 text-xs text-[#455659]">
                Escala salarial: {detalle.escala.nombre} · Vigencia {formatearFecha(detalle.escala.vigenciaDesde)}
              </p>
            </div>
            <div className="border border-[#10181a] px-3.5 py-2 text-right">
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#455659]">
                Valor Hora Básico
              </p>
              <p className="font-mono-num text-lg font-bold">
                {formatearPesos(valorHoraBasico)}
              </p>
            </div>
          </div>

          {/* Grilla de datos del trabajador */}
          <div className="grid grid-cols-2 gap-3 border border-[#10181a]/15 bg-white/70 p-3.5 text-xs sm:grid-cols-4">
            <div>
              <span className="block text-[9px] uppercase tracking-[0.16em] text-[#5c6d70]">
                Trabajador
              </span>
              <strong className="mt-0.5 block">{detalle.empleado.nombrePlanilla}</strong>
            </div>
            <div>
              <span className="block text-[9px] uppercase tracking-[0.16em] text-[#5c6d70]">
                Puesto / Categoría
              </span>
              <strong className="mt-0.5 block">
                {detalle.empleado.puesto.nombre} (Cód. {detalle.empleado.puesto.codigo})
              </strong>
            </div>
            <div>
              <span className="block text-[9px] uppercase tracking-[0.16em] text-[#5c6d70]">
                CUIL / Legajo
              </span>
              <strong className="font-mono-num mt-0.5 block">
                {formatearCuil(detalle.empleado.cuil)}
                {detalle.empleado.legajo ? ` · Leg. ${detalle.empleado.legajo}` : ''}
              </strong>
            </div>
            <div>
              <span className="block text-[9px] uppercase tracking-[0.16em] text-[#5c6d70]">
                Ingreso / Antigüedad
              </span>
              <strong className="font-mono-num mt-0.5 block">
                {formatearFecha(detalle.empleado.fechaIngreso)} · {detalle.empleado.antiguedadAnios} años ({formatearPorcentajeBp(detalle.empleado.antiguedadPctBp)})
              </strong>
            </div>
          </div>

          {/* Tabla de conceptos estilo recibo oficial */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-y-2 border-[#10181a] bg-[#10181a]/5 text-[9.5px] font-semibold uppercase tracking-[0.15em] text-[#2b3a3d]">
                  <th className="px-2.5 py-2.5">Cód.</th>
                  <th className="px-2.5 py-2.5">Concepto</th>
                  <th className="px-2.5 py-2.5 text-right">Unid.</th>
                  <th className="px-2.5 py-2.5 text-right">Haberes c/Desc.</th>
                  <th className="px-2.5 py-2.5 text-right">Haberes s/Desc.</th>
                  <th className="px-2.5 py-2.5 text-right">Retenciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#10181a]/12">
                {conceptosVisibles.map((c) => (
                  <tr key={c.codigo} className="hover:bg-[#10181a]/[0.03]">
                    <td className="font-mono-num px-2.5 py-2 text-xs text-[#455659]">
                      {c.codigo}
                    </td>
                    <td className="px-2.5 py-2 font-medium">
                      {c.descripcion}
                      {c.porcentajeBp !== null && (
                        <span className="ml-1.5 text-[11px] font-normal text-[#5c6d70]">
                          ({formatearPorcentajeBp(c.porcentajeBp)})
                        </span>
                      )}
                    </td>
                    <td className="font-mono-num px-2.5 py-2 text-right text-xs text-[#455659]">
                      {c.unidades !== null ? formatearHoras(c.unidades) : ''}
                    </td>
                    <td className="font-mono-num px-2.5 py-2 text-right">
                      {c.tipo === 'remunerativo' ? formatearPesos(c.importe) : ''}
                    </td>
                    <td className="font-mono-num px-2.5 py-2 text-right">
                      {c.tipo === 'no_remunerativo' ? formatearPesos(c.importe) : ''}
                    </td>
                    <td className="font-mono-num px-2.5 py-2 text-right text-[#8c2f27]">
                      {c.tipo === 'retencion' ? formatearPesos(c.importe) : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#10181a] bg-[#10181a]/5 font-semibold">
                  <td colSpan={3} className="px-2.5 py-2.5 text-xs uppercase tracking-[0.14em]">
                    Subtotales
                  </td>
                  <td className="font-mono-num px-2.5 py-2.5 text-right">
                    {formatearPesos(detalle.totales.remunerativo)}
                  </td>
                  <td className="font-mono-num px-2.5 py-2.5 text-right">
                    {formatearPesos(detalle.totales.noRemunerativo)}
                  </td>
                  <td className="font-mono-num px-2.5 py-2.5 text-right text-[#8c2f27]">
                    {formatearPesos(detalle.totales.retenciones)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Neto a cobrar y monto en letras */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-2 border-[#10181a] bg-[#10181a] px-5 py-4 text-[#f7f7f4]">
            <div>
              <p className="text-[9.5px] uppercase tracking-[0.2em] text-[#e0b063]">
                Neto Estimado a Cobrar (Redondeo: {formatearPesos(detalle.totales.redondeo)})
              </p>
              <p className="mt-1 text-xs uppercase tracking-[0.06em] text-[#d3dede]">
                SON PESOS {detalle.totales.netoEnLetras}
              </p>
            </div>
            <p className="font-mono-num text-3xl font-bold text-[#e0b063]">
              {formatearPesos(detalle.totales.neto)}
            </p>
          </div>

          {/* Anexo de Horas Extras y Gerentes Autorizantes */}
          {detalle.anexoExtrasGerentes.length > 0 && (
            <div className="border border-[#5b441a]/35 bg-[#e0b063]/12 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#5b441a]">
                <UserCheck className="h-4 w-4" />
                Anexo de Horas Extras y Gerentes Autorizantes
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#5b441a]/25 text-[10px] uppercase tracking-[0.12em] text-[#5b441a]">
                      <th className="py-1.5 pr-3">Fecha</th>
                      <th className="py-1.5 pr-3">Planilla</th>
                      <th className="py-1.5 pr-3">Real</th>
                      <th className="py-1.5 pr-3">Extras</th>
                      <th className="py-1.5">Gerente Autorizante</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5b441a]/15">
                    {detalle.anexoExtrasGerentes.map((ex, idx) => (
                      <tr key={`${ex.fecha}-${idx}`}>
                        <td className="font-mono-num py-1.5 pr-3">{formatearFecha(ex.fecha)}</td>
                        <td className="font-mono-num py-1.5 pr-3">
                          {ex.programadoInicio}–{ex.programadoFin}
                        </td>
                        <td className="font-mono-num py-1.5 pr-3 font-medium">
                          {ex.inicio}–{ex.fin}
                        </td>
                        <td className="font-mono-num py-1.5 pr-3">
                          +{formatearMinutos(ex.extrasAntesMin + ex.extrasDespuesMin)}
                          {ex.extrasAntesMin > 0 ? ` (antes ${ex.extrasAntesMin}m)` : ''}
                          {ex.extrasDespuesMin > 0 ? ` (desp ${ex.extrasDespuesMin}m)` : ''}
                        </td>
                        <td className="py-1.5 font-medium">
                          {ex.gerenteAutoriza || 'Sin indicar'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Leyendas legales */}
          <div className="space-y-1 border-t border-[#10181a]/15 pt-3 text-[11px] text-[#455659]">
            <p>
              <strong>Presentismo Art. 50:</strong>{' '}
              {detalle.presentismoAplicado
                ? 'Aplica 14 % sobre base remunerativa (2.ª quincena / mensual).'
                : detalle.motivoSinPresentismo || 'No aplica en esta liquidación.'}
            </p>
            <p>
              • Obra Social ({detalle.empleado.obraSocial}): en modalidad tiempo parcial se calcula sobre base de jornada completa (Art. 92 ter LCT).
            </p>
            <p>
              • Documento estimativo de control personal basado en CCT N.º 329/2000 (FTPSRCHPyA). No sustituye el recibo oficial de haberes.
            </p>
          </div>
        </div>
      </motion.section>

      {/* Detalle permanente de TODAS las horas cargadas para controlar este recibo */}
      <Card className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="micro-label flex items-center gap-1.5 text-[var(--amber-glow)]">
              <CalendarClock className="h-3.5 w-3.5" />
              Control de horas cargadas en este recibo ({detalle.jornadasDetalle.length} días)
            </span>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Todas las jornadas de esta quincena quedan guardadas acá junto a tu recibo para que siempre puedas controlarlas.
            </p>
          </div>
          <Button asChild size="sm" variant="ghost" className="no-print">
            <Link href={`/jornadas?mes=${detalle.periodo}`}>Ver mes completo →</Link>
          </Button>
        </div>

        {detalle.jornadasDetalle.length === 0 ? (
          <p className="rounded-xl bg-[var(--bg-deep)] px-4 py-3 text-xs text-[var(--ink-muted)]">
            No hay jornadas cargadas en este tramo.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] overflow-x-auto rounded-xl bg-[var(--bg-deep)]">
            {detalle.jornadasDetalle.map((j) => {
              const extMin = j.extrasAntesMin + j.extrasDespuesMin;
              return (
                <div
                  key={`${j.fecha}-${j.id}`}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3.5 py-2.5 text-xs hover:bg-[var(--bg-elevated)]/60"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-num w-[96px] font-semibold text-[var(--ink-primary)]">
                      {j.diaCorto} {formatearFecha(j.fecha).slice(0, 5)}
                    </span>
                    {j.tipo === 'trabajada' ? (
                      <span className="font-mono-num text-[var(--ink-primary)]">
                        {j.inicio}–{j.fin}
                      </span>
                    ) : (
                      <Badge variant="default">
                        {j.tipo === 'franco' ? 'Franco' : j.tipo.replace('_', ' ')}
                      </Badge>
                    )}
                    {j.esFeriado && <Badge variant="amber">★ Feriado</Badge>}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {extMin > 0 && (
                      <span className="font-mono-num text-[var(--amber-glow)]">
                        +{formatearMinutos(extMin)} extra
                        {j.gerenteAutoriza ? ` (${j.gerenteAutoriza})` : ''}
                      </span>
                    )}
                    {j.centesimasNocturnas > 0 && (
                      <span className="font-mono-num text-[var(--accent-indigo)]">
                        Noct {formatearHoras(j.centesimasNocturnas)}
                      </span>
                    )}
                    <span className="font-mono-num min-w-[56px] text-right font-semibold text-[var(--ink-primary)]">
                      {j.tipo === 'trabajada' ? formatearHoras(j.centesimasTotales) : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Panel de conciliación contra recibo oficial (solo para liquidaciones guardadas) */}
      {!soloSimulacion && detalle.id && detalle.estado !== 'anulada' && (
        <Card className="no-print p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="micro-label flex items-center gap-1.5 text-[var(--amber-glow)]">
                <Scale className="h-3.5 w-3.5" />
                Conciliación contra recibo oficial del empleador
              </span>
              <h3 className="font-editorial mt-1 text-2xl font-normal uppercase tracking-[0.06em]">
                Comparar neto cobrado
              </h3>
            </div>
            {detalle.diferenciaOficial !== null && (
              <Badge variant={detalle.diferenciaOficial === 0 ? 'emerald' : 'amber'}>
                {detalle.diferenciaOficial === 0 ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Conciliación exacta ($ 0,00)
                  </>
                ) : (
                  <>Diferencia: {formatearPesos(detalle.diferenciaOficial)}</>
                )}
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {detalle.estado === 'borrador' && (
              <div>
                <label className="micro-label mb-1.5 block">Presentismo (Art. 50)</label>
                <SelectNative
                  value={presentismoModo}
                  onChange={(e) => setPresentismoModo(e.target.value as 'auto' | 'si' | 'no')}
                >
                  <option value="auto">Automático según jornadas</option>
                  <option value="si">Forzar con presentismo (14 %)</option>
                  <option value="no">Forzar sin presentismo</option>
                </SelectNative>
              </div>
            )}
            <div>
              <label className="micro-label mb-1.5 block">Neto del recibo oficial ($)</label>
              <Input
                className="font-mono-num"
                placeholder="Ej. 289219,00"
                value={netoOficialStr}
                onChange={(e) => setNetoOficialStr(e.target.value)}
              />
            </div>
            <div>
              <label className="micro-label mb-1.5 block">Observación personal</label>
              <Input
                placeholder="Ej. Coincide exacto con transferencia bancaria"
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <Button variant="primary" disabled={guardando} onClick={guardarConciliacion}>
              {guardando ? 'Guardando...' : 'Guardar conciliación'}
            </Button>
          </div>
        </Card>
      )}

      {detalle.estado === 'anulada' && detalle.motivoAnulacion && (
        <Card className="no-print border-[#c9645b]/60 bg-[#c9645b]/10 p-4 text-sm text-[#f2b5af]">
          <strong>Motivo de anulación:</strong> {detalle.motivoAnulacion}
        </Card>
      )}

      <DialogoConfirmacion
        open={cerrarOpen}
        onOpenChange={setCerrarOpen}
        titulo="Cerrar liquidación"
        mensaje="Al cerrar esta liquidación se congelará el cálculo (snapshot) y no podrás modificar ni agregar jornadas en este período. ¿Deseás continuar?"
        confirmarTexto="Cerrar definitivamente"
        cargando={procesandoEstado}
        onConfirmar={confirmarCierre}
      />

      <DialogoConfirmacion
        open={anularOpen}
        onOpenChange={setAnularOpen}
        titulo="Anular liquidación"
        mensaje="Al anular esta liquidación quedará registrada como anulada y se liberará el período para editar jornadas o emitir una nueva."
        confirmarTexto="Anular liquidación"
        peligro
        pedirMotivo
        cargando={procesandoEstado}
        onConfirmar={confirmarAnulacion}
      />
    </div>
  );
}
