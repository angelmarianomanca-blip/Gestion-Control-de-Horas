'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Clock, ShieldAlert, Sparkles, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { accionCrearJornada, accionEditarJornada } from '@/lib/acciones';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, SelectNative, Textarea } from '@/components/ui/input';
import { CampoFormulario } from '@/components/compartidos/Estados';
import { formatearHoras, formatearMinutos, formatearPesos } from '@/lib/formato';
import type { JornadaPublica } from '@/lib/servicios/jornadas';

const HORA_24_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

interface PreviewClasif {
  inicio: string | null;
  fin: string | null;
  minutosTotales: number;
  minutosNocturnos: number;
  minutosFeriado: number;
  minutosAdicionales: number;
  centesimasTotales: number;
  centesimasNocturnas: number;
  centesimasFeriado: number;
  centesimasAdicionales: number;
  cruzaMedianoche: boolean;
  incumplida: boolean;
  esFeriado: boolean;
  nombreFeriado: string | null;
  importeEstimado: number;
}

const GERENTES_SUGERIDOS = [
  'Matías López',
  'Carla Gómez',
  'Lucas Fernández',
  'Sofía Martínez',
  'Nicolás Pérez'
];

export function ModalJornada({
  open,
  onOpenChange,
  jornadaEditar,
  fechaInicial,
  onGuardado
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jornadaEditar?: JornadaPublica | null;
  fechaInicial?: string;
  onGuardado?: () => void;
}) {
  const router = useRouter();
  const [fecha, setFecha] = useState(fechaInicial || '2026-11-01');
  const [tipo, setTipo] = useState<JornadaPublica['tipo']>('trabajada');
  const [programadoInicio, setProgramadoInicio] = useState('16:30');
  const [programadoFin, setProgramadoFin] = useState('21:00');
  const [extrasAntesMin, setExtrasAntesMin] = useState('0');
  const [extrasDespuesMin, setExtrasDespuesMin] = useState('0');
  const [gerenteAutoriza, setGerenteAutoriza] = useState('');
  const [observacion, setObservacion] = useState('');

  const [preview, setPreview] = useState<PreviewClasif | null>(null);
  const [cargandoPreview, setCargandoPreview] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrores({});
    if (jornadaEditar) {
      setFecha(jornadaEditar.fecha);
      setTipo(jornadaEditar.tipo);
      setProgramadoInicio(jornadaEditar.programadoInicio || jornadaEditar.inicio || '16:30');
      setProgramadoFin(jornadaEditar.programadoFin || jornadaEditar.fin || '21:00');
      setExtrasAntesMin(String(jornadaEditar.extrasAntesMin ?? 0));
      setExtrasDespuesMin(String(jornadaEditar.extrasDespuesMin ?? 0));
      setGerenteAutoriza(jornadaEditar.gerenteAutoriza ?? '');
      setObservacion(jornadaEditar.observacion ?? '');
    } else {
      setFecha(fechaInicial || '2026-11-01');
      setTipo('trabajada');
      setProgramadoInicio('16:30');
      setProgramadoFin('21:00');
      setExtrasAntesMin('0');
      setExtrasDespuesMin('0');
      setGerenteAutoriza('');
      setObservacion('');
    }
  }, [open, jornadaEditar, fechaInicial]);

  useEffect(() => {
    if (!open) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      setPreview(null);
      return;
    }
    if (tipo === 'trabajada' && (!HORA_24_REGEX.test(programadoInicio) || !HORA_24_REGEX.test(programadoFin))) {
      setPreview(null);
      return;
    }

    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setCargandoPreview(true);
      try {
        const extA = Math.max(0, Math.min(480, Number.parseInt(extrasAntesMin || '0', 10) || 0));
        const extD = Math.max(0, Math.min(480, Number.parseInt(extrasDespuesMin || '0', 10) || 0));
        const res = await fetch('/api/jornadas/clasificacion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: ctrl.signal,
          body: JSON.stringify({
            fecha,
            tipo,
            programadoInicio: tipo === 'trabajada' ? programadoInicio : null,
            programadoFin: tipo === 'trabajada' ? programadoFin : null,
            extrasAntesMin: tipo === 'trabajada' ? extA : 0,
            extrasDespuesMin: tipo === 'trabajada' ? extD : 0,
            gerenteAutoriza: gerenteAutoriza.trim() || null
          })
        });
        if (res.ok) {
          const json = await res.json();
          setPreview(json.data ?? json);
        }
      } catch {
        // Ignorar aborto
      } finally {
        setCargandoPreview(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [open, fecha, tipo, programadoInicio, programadoFin, extrasAntesMin, extrasDespuesMin, gerenteAutoriza]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrs: Record<string, string> = {};

    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      nextErrs.fecha = 'Fecha inválida (AAAA-MM-DD).';
    }
    if (tipo === 'trabajada') {
      if (!HORA_24_REGEX.test(programadoInicio)) {
        nextErrs.programadoInicio = 'Usá formato 24h HH:mm (ej. 16:30).';
      }
      if (!HORA_24_REGEX.test(programadoFin)) {
        nextErrs.programadoFin = 'Usá formato 24h HH:mm (ej. 21:00).';
      }
    }

    if (Object.keys(nextErrs).length > 0) {
      setErrores(nextErrs);
      return;
    }

    setGuardando(true);
    setErrores({});

    const extA = Math.max(0, Math.min(480, Number.parseInt(extrasAntesMin || '0', 10) || 0));
    const extD = Math.max(0, Math.min(480, Number.parseInt(extrasDespuesMin || '0', 10) || 0));

    const payload = {
      fecha,
      tipo,
      programadoInicio: tipo === 'trabajada' ? programadoInicio : null,
      programadoFin: tipo === 'trabajada' ? programadoFin : null,
      inicio: tipo === 'trabajada' ? (preview?.inicio ?? programadoInicio) : null,
      fin: tipo === 'trabajada' ? (preview?.fin ?? programadoFin) : null,
      extrasAntesMin: tipo === 'trabajada' ? extA : 0,
      extrasDespuesMin: tipo === 'trabajada' ? extD : 0,
      gerenteAutoriza: tipo === 'trabajada' ? gerenteAutoriza.trim() || null : null,
      observacion: observacion.trim() || null
    };

    try {
      const res = jornadaEditar
        ? await accionEditarJornada(jornadaEditar.id, payload)
        : await accionCrearJornada(payload);

      if (!res.ok) {
        if (res.error.details) {
          const mapa: Record<string, string> = {};
          for (const d of res.error.details) {
            mapa[d.campo] = d.mensaje;
          }
          setErrores(mapa);
        }
        toast.error(res.error.message);
        return;
      }

      toast.success(jornadaEditar ? 'Jornada actualizada correctamente.' : 'Jornada registrada correctamente.');
      onOpenChange(false);
      onGuardado?.();
      router.refresh();
    } finally {
      setGuardando(false);
    }
  };

  const extTotal =
    (Number.parseInt(extrasAntesMin || '0', 10) || 0) +
    (Number.parseInt(extrasDespuesMin || '0', 10) || 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        titulo={jornadaEditar ? 'Editar Jornada' : 'Registrar Jornada'}
        subtitulo="Clasificación automática CCT 329/2000 · Formato 24h"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CampoFormulario label="Fecha *" error={errores.fecha}>
              <Input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                required
              />
            </CampoFormulario>
            <CampoFormulario label="Tipo de jornada *" error={errores.tipo}>
              <SelectNative
                value={tipo}
                onChange={(e) => setTipo(e.target.value as JornadaPublica['tipo'])}
              >
                <option value="trabajada">Trabajada</option>
                <option value="franco">Franco / Libre</option>
                <option value="ausencia_injustificada">Ausencia injustificada</option>
                <option value="ausencia_justificada">Ausencia justificada</option>
                <option value="licencia_anual">Licencia anual (Vacaciones)</option>
              </SelectNative>
            </CampoFormulario>
          </div>

          {tipo === 'trabajada' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <CampoFormulario
                  label="Planilla Entrada (24h) *"
                  hint="Ej: 16:30 o 21:00"
                  error={errores.programadoInicio || errores.inicio}
                >
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="16:30"
                    className="font-mono-num"
                    value={programadoInicio}
                    onChange={(e) => setProgramadoInicio(e.target.value)}
                  />
                </CampoFormulario>
                <CampoFormulario
                  label="Planilla Salida (24h) *"
                  hint="Ej: 21:00 o 02:00 (cruza medianoche)"
                  error={errores.programadoFin || errores.fin}
                >
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="21:00"
                    className="font-mono-num"
                    value={programadoFin}
                    onChange={(e) => setProgramadoFin(e.target.value)}
                  />
                </CampoFormulario>
              </div>

              {/* Bloque destacado de horas extras + gerente autorizante */}
              <div className="border border-[var(--border-amber)] bg-[var(--amber-soft)] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="micro-label flex items-center gap-1.5 text-[var(--amber-glow)]">
                    <UserCheck className="h-3.5 w-3.5" />
                    Horas extras solicitadas por gerente
                  </span>
                  {extTotal > 0 && (
                    <Badge variant="amber">+{formatearMinutos(extTotal)} extra</Badge>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <CampoFormulario label="Entré antes (min)" error={errores.extrasAntesMin}>
                    <Input
                      type="number"
                      min={0}
                      max={480}
                      step={5}
                      className="font-mono-num"
                      value={extrasAntesMin}
                      onChange={(e) => setExtrasAntesMin(e.target.value)}
                    />
                  </CampoFormulario>
                  <CampoFormulario label="Me quedé después (min)" error={errores.extrasDespuesMin}>
                    <Input
                      type="number"
                      min={0}
                      max={480}
                      step={5}
                      className="font-mono-num"
                      value={extrasDespuesMin}
                      onChange={(e) => setExtrasDespuesMin(e.target.value)}
                    />
                  </CampoFormulario>
                  <CampoFormulario label="Gerente que lo pidió" error={errores.gerenteAutoriza}>
                    <Input
                      list="gerentes-sigch"
                      placeholder="Ej. Matías López"
                      value={gerenteAutoriza}
                      onChange={(e) => setGerenteAutoriza(e.target.value)}
                    />
                    <datalist id="gerentes-sigch">
                      {GERENTES_SUGERIDOS.map((g) => (
                        <option key={g} value={g} />
                      ))}
                    </datalist>
                  </CampoFormulario>
                </div>
              </div>
            </>
          )}

          {/* Vista previa en vivo */}
          <motion.div
            layout
            className="border border-[var(--border-hairline)] bg-[var(--bg-deep)] p-4"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="micro-label flex items-center gap-1.5 text-[var(--amber-glow)]">
                <Sparkles className="h-3.5 w-3.5" />
                Clasificación en vivo
              </span>
              {cargandoPreview && (
                <span className="text-[11px] text-[var(--ink-muted)]">Recalculando...</span>
              )}
            </div>

            {preview ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {preview.inicio && preview.fin && (
                    <Badge variant="white">
                      <Clock className="h-3 w-3" />
                      Real: {preview.inicio}–{preview.fin}
                    </Badge>
                  )}
                  {preview.cruzaMedianoche && <Badge variant="indigo">Cruza medianoche</Badge>}
                  {preview.esFeriado && (
                    <Badge variant="amber">
                      ★ {preview.nombreFeriado || 'Feriado nacional'}
                    </Badge>
                  )}
                  {preview.incumplida && (
                    <Badge variant="danger">
                      <ShieldAlert className="h-3 w-3" />
                      Jornada incumplida (&lt; 4 h) · Afecta presentismo
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                    <span className="micro-label block">Totales</span>
                    <span className="font-mono-num mt-1 block text-sm font-medium text-[var(--ink-primary)]">
                      {formatearHoras(preview.centesimasTotales)}
                    </span>
                  </div>
                  <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                    <span className="micro-label block">Nocturnas</span>
                    <span className="font-mono-num mt-1 block text-sm text-[#beb2e3]">
                      {formatearHoras(preview.centesimasNocturnas)}
                    </span>
                  </div>
                  <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                    <span className="micro-label block">Feriado</span>
                    <span className="font-mono-num mt-1 block text-sm text-[var(--amber-glow)]">
                      {formatearHoras(preview.centesimasFeriado)}
                    </span>
                  </div>
                  <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                    <span className="micro-label block">Adicionales</span>
                    <span className="font-mono-num mt-1 block text-sm text-[#8ad1af]">
                      {formatearHoras(preview.centesimasAdicionales)}
                    </span>
                  </div>
                  <div className="col-span-2 border border-[var(--border-amber)] bg-[var(--amber-soft)] p-2.5 sm:col-span-1">
                    <span className="micro-label block text-[var(--amber-glow)]">Est. Día</span>
                    <span className="font-mono-num mt-1 block text-sm font-semibold text-[var(--amber-glow)]">
                      {formatearPesos(preview.importeEstimado)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-[12.5px] text-[var(--ink-muted)]">
                Ingresá fecha y franja horaria en formato 24h (ej. 16:30 a 21:00) para previsualizar el recargo y el importe estimado del día.
              </p>
            )}
          </motion.div>

          <CampoFormulario label="Observación (opcional)" error={errores.observacion}>
            <Textarea
              rows={2}
              placeholder="Ej. Cierre de cocina con mayor demanda"
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
            />
          </CampoFormulario>

          <div className="flex justify-end gap-2.5 border-t border-[var(--border-hairline)] pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={guardando}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={guardando}>
              {guardando
                ? 'Guardando...'
                : jornadaEditar
                  ? 'Guardar cambios'
                  : 'Registrar jornada'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
