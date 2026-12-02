'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Plus,
  Save,
  Trash2,
  XCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { DialogoConfirmacion, InsigniaEstado } from '@/components/compartidos/Estados';
import { formatearFecha, formatearPesos, nombreDiaCorto } from '@/lib/formato';
import type { TurnoPropuestaEnriquecido } from '@/lib/servicios/importaciones-horarios';

interface DatosImportacion {
  id: number;
  archivoNombre: string;
  estado: 'borrador' | 'confirmada' | 'descartada';
  modelo: string;
  propuesta: {
    nombreDetectado: string;
    coincidencia: number;
    politicaConflicto: 'omitir' | 'reemplazar';
    turnos: TurnoPropuestaEnriquecido[];
    advertencias: string[];
  };
}

export function TablaRevisionHorarios({
  importacion
}: {
  importacion: DatosImportacion;
}) {
  const router = useRouter();
  const [turnos, setTurnos] = useState<TurnoPropuestaEnriquecido[]>(importacion.propuesta.turnos);
  const [politica, setPolitica] = useState<'omitir' | 'reemplazar'>(
    importacion.propuesta.politicaConflicto
  );
  const [guardando, setGuardando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [descartarOpen, setDescartarOpen] = useState(false);
  const [descartando, setDescartando] = useState(false);

  const esBorrador = importacion.estado === 'borrador';

  const actualizar = (idx: number, patch: Partial<TurnoPropuestaEnriquecido>) => {
    setTurnos((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  };

  const eliminarFila = (idx: number) => {
    setTurnos((prev) => prev.filter((_, i) => i !== idx));
  };

  const agregarFila = () => {
    const ultimaFecha = turnos[turnos.length - 1]?.fecha ?? '2026-11-01';
    setTurnos((prev) => [
      ...prev,
      {
        fecha: ultimaFecha,
        entrada: '16:30',
        salida: '21:00',
        esFranco: false,
        esVacaciones: false,
        extrasAntesMin: 0,
        extrasDespuesMin: 0,
        gerenteAutoriza: '',
        confianza: 1,
        textoOriginal: 'Manual',
        inicioReal: '16:30',
        finReal: '21:00',
        minutosTotales: 270,
        minutosNocturnos: 0,
        minutosFeriado: 0,
        minutosAdicionales: 0,
        esFeriado: false,
        nombreFeriado: null,
        importeEstimado: 0,
        conflicto: false,
        periodoCerrado: false
      }
    ]);
  };

  const serializarTurnos = () =>
    turnos.map((t) => ({
      fecha: t.fecha,
      entrada: t.esFranco ? null : t.entrada || null,
      salida: t.esFranco ? null : t.salida || null,
      esFranco: Boolean(t.esFranco),
      esVacaciones: Boolean(t.esVacaciones),
      extrasAntesMin: Math.max(0, Number(t.extrasAntesMin) || 0),
      extrasDespuesMin: Math.max(0, Number(t.extrasDespuesMin) || 0),
      gerenteAutoriza: t.gerenteAutoriza?.trim() || '',
      confianza: t.confianza ?? 1,
      textoOriginal: t.textoOriginal ?? ''
    }));

  const guardarCambios = async (silencioso = false) => {
    setGuardando(true);
    try {
      const res = await fetch(`/api/importaciones/${importacion.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          politicaConflicto: politica,
          turnos: serializarTurnos()
        })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudieron guardar los cambios.');
        return false;
      }
      const nuevosTurnos = json?.propuesta?.turnos ?? json?.data?.propuesta?.turnos;
      if (nuevosTurnos) {
        setTurnos(nuevosTurnos);
      }
      if (!silencioso) toast.success('Cambios guardados y reclasificados.');
      return true;
    } finally {
      setGuardando(false);
    }
  };

  const confirmar = async () => {
    setConfirmando(true);
    try {
      const ok = await guardarCambios(true);
      if (!ok) return;

      const res = await fetch(`/api/importaciones/${importacion.id}/confirmar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ politicaConflicto: politica })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo confirmar la importación.');
        return;
      }
      const d = json?.data ?? json;
      toast.success(
        `Importación confirmada: ${d.creadas} cargadas${d.omitidas ? `, ${d.omitidas} omitidas` : ''}.`
      );
      router.push('/jornadas');
      router.refresh();
    } finally {
      setConfirmando(false);
    }
  };

  const descartar = async () => {
    setDescartando(true);
    try {
      const res = await fetch(`/api/importaciones/${importacion.id}/descartar`, {
        method: 'POST'
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        toast.error(json?.error?.message || 'No se pudo descartar.');
        return;
      }
      toast.success('Borrador descartado.');
      router.push('/jornadas');
      router.refresh();
    } finally {
      setDescartando(false);
    }
  };

  const hayConflictos = turnos.some((t) => t.conflicto);
  const hayCerrados = turnos.some((t) => t.periodoCerrado);

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker={`Revisión de borrador #${importacion.id} · ${importacion.modelo}`}
        titulo={importacion.propuesta.nombreDetectado || 'Revisión de Horarios'}
        descripcion={`Archivo: ${importacion.archivoNombre} · Revisá horarios en formato 24h, agregá extras antes/después y anotá el gerente autorizante antes de confirmar.`}
        acciones={
          <>
            <InsigniaEstado estado={importacion.estado} />
            <Button asChild variant="ghost">
              <Link href="/jornadas/importar">
                <ArrowLeft className="h-3.5 w-3.5" /> Subir otro PDF
              </Link>
            </Button>
          </>
        }
      />

      {hayCerrados && (
        <Card className="flex items-start gap-3 border-[#c9645b]/60 bg-[#c9645b]/12 p-4 text-sm text-[#f2b5af]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Algunas fechas pertenecen a una liquidación cerrada. Quitalas de la tabla antes de confirmar para evitar un rechazo atómico.
          </p>
        </Card>
      )}

      {importacion.propuesta.advertencias.length > 0 && (
        <Card className="border-[var(--border-amber)] bg-[var(--amber-soft)] p-4">
          <span className="micro-label text-[var(--amber-glow)]">Advertencias de la extracción</span>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[var(--ink-primary)]">
            {importacion.propuesta.advertencias.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </Card>
      )}

      {/* Barra de política y acciones */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="micro-label">Si ya existe jornada en esa fecha:</span>
          <SelectNative
            className="w-auto min-w-[210px]"
            disabled={!esBorrador}
            value={politica}
            onChange={(e) => setPolitica(e.target.value as 'omitir' | 'reemplazar')}
          >
            <option value="omitir">Omitir fechas existentes</option>
            <option value="reemplazar">Reemplazar con este PDF</option>
          </SelectNative>
          {hayConflictos && (
            <Badge variant="amber">
              <AlertTriangle className="h-3 w-3" /> Hay fechas ya cargadas
            </Badge>
          )}
        </div>

        {esBorrador && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={agregarFila}>
              <Plus className="h-3.5 w-3.5" /> Agregar fila
            </Button>
            <Button size="sm" variant="default" disabled={guardando} onClick={() => guardarCambios()}>
              <Save className="h-3.5 w-3.5" /> {guardando ? 'Recalculando...' : 'Recalcular'}
            </Button>
          </div>
        )}
      </Card>

      {/* Tabla escritorio (lg+) */}
      <Card className="hidden overflow-x-auto p-0 lg:block">
        <table className="w-full border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[9.5px] uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
              <th className="px-3 py-3">Fecha</th>
              <th className="px-3 py-3">Planilla Ent. (24h)</th>
              <th className="px-3 py-3">Planilla Sal. (24h)</th>
              <th className="px-3 py-3 text-center">Franco</th>
              <th className="px-3 py-3">Antes (min)</th>
              <th className="px-3 py-3">Después (min)</th>
              <th className="px-3 py-3">Gerente que pidió</th>
              <th className="px-3 py-3 text-right">Real / Est.</th>
              <th className="px-3 py-3 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {turnos.map((t, idx) => {
              const bajaConf = (t.confianza ?? 1) < 0.8;
              return (
                <tr
                  key={`${t.fecha}-${idx}`}
                  className={
                    t.periodoCerrado
                      ? 'bg-[#c9645b]/10'
                      : bajaConf
                        ? 'bg-[var(--amber-soft)]/50'
                        : ''
                  }
                >
                  <td className="px-3 py-2.5">
                    <Input
                      type="date"
                      disabled={!esBorrador}
                      value={t.fecha}
                      onChange={(e) => actualizar(idx, { fecha: e.target.value })}
                      className="min-h-[36px] w-[142px] font-mono-num text-xs"
                    />
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className="text-[10.5px] text-[var(--ink-muted)]">
                        {nombreDiaCorto(t.fecha)} {formatearFecha(t.fecha)}
                      </span>
                      {t.esFeriado && <Badge variant="amber">★</Badge>}
                      {t.conflicto && <Badge variant="indigo">Existe</Badge>}
                      {t.periodoCerrado && <Badge variant="danger">Cerrado</Badge>}
                    </div>
                  </td>

                  <td className="px-3 py-2.5">
                    <Input
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      placeholder="16:30"
                      disabled={!esBorrador || t.esFranco}
                      value={t.esFranco ? '' : (t.entrada ?? '')}
                      onChange={(e) => actualizar(idx, { entrada: e.target.value })}
                      className="min-h-[36px] w-[78px] font-mono-num text-xs"
                    />
                  </td>

                  <td className="px-3 py-2.5">
                    <Input
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      placeholder="21:00"
                      disabled={!esBorrador || t.esFranco}
                      value={t.esFranco ? '' : (t.salida ?? '')}
                      onChange={(e) => actualizar(idx, { salida: e.target.value })}
                      className="min-h-[36px] w-[78px] font-mono-num text-xs"
                    />
                  </td>

                  <td className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      disabled={!esBorrador}
                      checked={t.esFranco}
                      onChange={(e) => actualizar(idx, { esFranco: e.target.checked })}
                      className="h-4 w-4 accent-[var(--amber-glow)]"
                    />
                  </td>

                  <td className="px-3 py-2.5">
                    <Input
                      type="number"
                      min={0}
                      max={480}
                      step={5}
                      disabled={!esBorrador || t.esFranco}
                      value={t.extrasAntesMin}
                      onChange={(e) =>
                        actualizar(idx, { extrasAntesMin: Number(e.target.value) || 0 })
                      }
                      className="min-h-[36px] w-[76px] font-mono-num text-xs"
                    />
                  </td>

                  <td className="px-3 py-2.5">
                    <Input
                      type="number"
                      min={0}
                      max={480}
                      step={5}
                      disabled={!esBorrador || t.esFranco}
                      value={t.extrasDespuesMin}
                      onChange={(e) =>
                        actualizar(idx, { extrasDespuesMin: Number(e.target.value) || 0 })
                      }
                      className="min-h-[36px] w-[76px] font-mono-num text-xs"
                    />
                  </td>

                  <td className="px-3 py-2.5">
                    <Input
                      placeholder="Nombre gerente"
                      disabled={!esBorrador || t.esFranco}
                      value={t.gerenteAutoriza ?? ''}
                      onChange={(e) => actualizar(idx, { gerenteAutoriza: e.target.value })}
                      className="min-h-[36px] min-w-[140px] text-xs"
                    />
                  </td>

                  <td className="px-3 py-2.5 text-right font-mono-num">
                    {t.esFranco ? (
                      <span className="text-xs text-[var(--ink-muted)]">Franco</span>
                    ) : (
                      <>
                        <div className="text-xs">
                          {t.inicioReal || t.entrada}–{t.finReal || t.salida}
                        </div>
                        <div className="text-xs font-semibold text-[var(--amber-glow)]">
                          {formatearPesos(t.importeEstimado)}
                        </div>
                      </>
                    )}
                  </td>

                  <td className="px-3 py-2.5 text-right">
                    {esBorrador && (
                      <Button
                        size="icon"
                        variant="danger"
                        aria-label="Quitar fila"
                        onClick={() => eliminarFila(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {/* Tarjetas táctiles móvil (< lg) */}
      <div className="space-y-3 lg:hidden">
        {turnos.map((t, idx) => (
          <Card key={`${t.fecha}-${idx}`} className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-sm font-semibold">
                  {nombreDiaCorto(t.fecha)} {formatearFecha(t.fecha)}
                </span>
                {t.esFeriado && <Badge variant="amber">★</Badge>}
                {t.conflicto && <Badge variant="indigo">Existe</Badge>}
              </div>
              {esBorrador && (
                <Button size="icon" variant="danger" onClick={() => eliminarFila(idx)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <span className="micro-label block">Fecha</span>
                <Input
                  type="date"
                  disabled={!esBorrador}
                  value={t.fecha}
                  onChange={(e) => actualizar(idx, { fecha: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2 self-end border border-[var(--border-hairline)] bg-[var(--bg-deep)] px-3 py-2.5 text-xs">
                <input
                  type="checkbox"
                  disabled={!esBorrador}
                  checked={t.esFranco}
                  onChange={(e) => actualizar(idx, { esFranco: e.target.checked })}
                  className="h-4 w-4 accent-[var(--amber-glow)]"
                />
                Es Franco / Libre
              </label>
            </div>

            {!t.esFranco && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <span className="micro-label block">Entrada (24h)</span>
                    <Input
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      disabled={!esBorrador}
                      className="font-mono-num"
                      value={t.entrada ?? ''}
                      onChange={(e) => actualizar(idx, { entrada: e.target.value })}
                    />
                  </div>
                  <div>
                    <span className="micro-label block">Salida (24h)</span>
                    <Input
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      disabled={!esBorrador}
                      className="font-mono-num"
                      value={t.salida ?? ''}
                      onChange={(e) => actualizar(idx, { salida: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 border border-[var(--border-amber)] bg-[var(--amber-soft)] p-3">
                  <div>
                    <span className="micro-label block text-[var(--amber-glow)]">Antes (min)</span>
                    <Input
                      type="number"
                      min={0}
                      max={480}
                      disabled={!esBorrador}
                      className="font-mono-num"
                      value={t.extrasAntesMin}
                      onChange={(e) =>
                        actualizar(idx, { extrasAntesMin: Number(e.target.value) || 0 })
                      }
                    />
                  </div>
                  <div>
                    <span className="micro-label block text-[var(--amber-glow)]">Después (min)</span>
                    <Input
                      type="number"
                      min={0}
                      max={480}
                      disabled={!esBorrador}
                      className="font-mono-num"
                      value={t.extrasDespuesMin}
                      onChange={(e) =>
                        actualizar(idx, { extrasDespuesMin: Number(e.target.value) || 0 })
                      }
                    />
                  </div>
                  <div className="col-span-2">
                    <span className="micro-label block text-[var(--amber-glow)]">
                      Gerente que lo pidió
                    </span>
                    <Input
                      disabled={!esBorrador}
                      placeholder="Nombre del gerente"
                      value={t.gerenteAutoriza ?? ''}
                      onChange={(e) => actualizar(idx, { gerenteAutoriza: e.target.value })}
                    />
                  </div>
                </div>
              </>
            )}
          </Card>
        ))}
      </div>

      {esBorrador && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
          <Button variant="danger" onClick={() => setDescartarOpen(true)}>
            <XCircle className="h-4 w-4" /> Descartar borrador
          </Button>
          <Button
            variant="amber"
            size="lg"
            disabled={confirmando || turnos.length === 0 || hayCerrados}
            onClick={confirmar}
          >
            <CheckCircle2 className="h-4 w-4" />
            {confirmando ? 'Confirmando...' : `Confirmar ${turnos.length} jornadas`}
          </Button>
        </div>
      )}

      <DialogoConfirmacion
        open={descartarOpen}
        onOpenChange={setDescartarOpen}
        titulo="Descartar borrador"
        mensaje="¿Seguro que querés descartar esta importación? No se creará ninguna jornada."
        confirmarTexto="Descartar"
        peligro
        cargando={descartando}
        onConfirmar={descartar}
      />
    </PaginaAnimada>
  );
}
