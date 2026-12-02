'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Clock, Edit3, Lock, Plus, Trash2, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { accionEliminarJornada } from '@/lib/acciones';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { DialogoConfirmacion } from '@/components/compartidos/Estados';
import { formatearFecha, formatearHoras, formatearMinutos, formatearPesos } from '@/lib/formato';
import type { JornadaPublica } from '@/lib/servicios/jornadas';
import type { DiaTablero } from '@/lib/servicios/tablero';

const ETIQUETA_TIPO: Record<JornadaPublica['tipo'], string> = {
  trabajada: 'Trabajada',
  franco: 'Franco / Libre',
  ausencia_injustificada: 'Ausencia injustificada',
  ausencia_justificada: 'Ausencia justificada',
  licencia_anual: 'Licencia anual'
};

export function DetalleDiaSheet({
  dia,
  open,
  onOpenChange,
  onAgregarEnFecha,
  onEditarJornada
}: {
  dia: DiaTablero | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAgregarEnFecha: (fecha: string) => void;
  onEditarJornada: (jornada: JornadaPublica) => void;
}) {
  const router = useRouter();
  const [confirmarEliminar, setConfirmarEliminar] = useState<JornadaPublica | null>(null);
  const [eliminando, setEliminando] = useState(false);

  if (!dia) return null;

  const ejecutarEliminar = async () => {
    if (!confirmarEliminar) return;
    setEliminando(true);
    try {
      const res = await accionEliminarJornada(confirmarEliminar.id);
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success('Jornada eliminada.');
      setConfirmarEliminar(null);
      onOpenChange(false);
      router.refresh();
    } finally {
      setEliminando(false);
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          titulo={`${dia.diaSemana} ${formatearFecha(dia.fecha)}`}
          subtitulo={`${dia.quincena === 1 ? '1.ª Quincena' : '2.ª Quincena'} · Detalle diario`}
        >
          <div className="space-y-4">
            {/* Badges de estado del día */}
            <div className="flex flex-wrap items-center gap-2">
              {dia.esFeriado && (
                <Badge variant="amber">★ {dia.nombreFeriado || 'Feriado nacional'}</Badge>
              )}
              <Badge variant="teal">{dia.horasTotal.toFixed(2).replace('.', ',')} h totales</Badge>
              <Badge variant="white">{formatearPesos(dia.importeEstimado)} est.</Badge>
            </div>

            {dia.jornadas.length === 0 ? (
              <div className="border border-dashed border-[var(--border-strong)] bg-[var(--bg-deep)] p-6 text-center">
                <Calendar className="mx-auto mb-2 h-6 w-6 text-[var(--amber-glow)] opacity-80" />
                <p className="text-[13.5px] text-[var(--ink-secondary)]">
                  No hay jornadas registradas para este día.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    onOpenChange(false);
                    onAgregarEnFecha(dia.fecha);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Registrar jornada
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {dia.jornadas.map((j) => {
                  const extMin = j.extrasAntesMin + j.extrasDespuesMin;
                  return (
                    <div
                      key={j.id}
                      className="border border-[var(--border-hairline)] bg-[var(--bg-deep)] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={j.tipo === 'trabajada' ? 'teal' : 'default'}>
                              {ETIQUETA_TIPO[j.tipo]}
                            </Badge>
                            {j.origen === 'pdf_ia' && <Badge variant="indigo">PDF IA</Badge>}
                            {j.periodoCerrado && (
                              <Badge variant="emerald">
                                <Lock className="h-3 w-3" /> Cerrado
                              </Badge>
                            )}
                          </div>
                          {j.tipo === 'trabajada' && (
                            <p className="font-mono-num mt-2 flex items-center gap-1.5 text-base font-medium text-[var(--ink-primary)]">
                              <Clock className="h-4 w-4 text-[var(--amber-glow)]" />
                              {j.inicio} – {j.fin}
                              {j.cruzaMedianoche && (
                                <span className="text-xs text-[#beb2e3]">(+1 día)</span>
                              )}
                            </p>
                          )}
                        </div>
                        <span className="font-mono-num text-base font-semibold text-[var(--amber-glow)]">
                          {formatearPesos(j.importeEstimado)}
                        </span>
                      </div>

                      {j.tipo === 'trabajada' && (
                        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs">
                          <div>
                            <span className="text-[var(--ink-muted)]">Planilla: </span>
                            <span className="font-mono-num">
                              {j.programadoInicio ?? j.inicio}–{j.programadoFin ?? j.fin}
                            </span>
                          </div>
                          <div>
                            <span className="text-[var(--ink-muted)]">Totales: </span>
                            <span className="font-mono-num">{formatearHoras(j.centesimasTotales)}</span>
                          </div>
                          <div>
                            <span className="text-[var(--ink-muted)]">Nocturnas: </span>
                            <span className="font-mono-num text-[#beb2e3]">
                              {formatearHoras(j.centesimasNocturnas)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[var(--ink-muted)]">Feriado / Adic.: </span>
                            <span className="font-mono-num text-[#8ad1af]">
                              {formatearHoras(j.centesimasFeriado + j.centesimasAdicionales)}
                            </span>
                          </div>
                        </div>
                      )}

                      {(extMin > 0 || j.gerenteAutoriza) && (
                        <div className="mt-3 border border-[var(--border-amber)] bg-[var(--amber-soft)] px-3 py-2 text-xs">
                          <div className="flex items-center gap-1.5 font-medium text-[var(--amber-glow)]">
                            <UserCheck className="h-3.5 w-3.5" />
                            Extras: +{formatearMinutos(extMin)}
                            {j.extrasAntesMin > 0 && ` (Antes: ${j.extrasAntesMin}m)`}
                            {j.extrasDespuesMin > 0 && ` (Después: ${j.extrasDespuesMin}m)`}
                          </div>
                          {j.gerenteAutoriza && (
                            <p className="mt-0.5 text-[var(--ink-primary)]">
                              Gerente autorizante: <strong>{j.gerenteAutoriza}</strong>
                            </p>
                          )}
                        </div>
                      )}

                      {j.observacion && (
                        <p className="mt-2.5 text-xs text-[var(--ink-secondary)]">
                          Nota: {j.observacion}
                        </p>
                      )}

                      {!j.periodoCerrado && (
                        <div className="mt-3 flex gap-2 border-t border-[var(--border-hairline)] pt-3">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => {
                              onOpenChange(false);
                              onEditarJornada(j);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Editar / Extras
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setConfirmarEliminar(j)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Eliminar
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}

                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    onOpenChange(false);
                    onAgregarEnFecha(dia.fecha);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Agregar otro turno en esta fecha
                </Button>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <DialogoConfirmacion
        open={Boolean(confirmarEliminar)}
        onOpenChange={(v) => !v && setConfirmarEliminar(null)}
        titulo="Eliminar jornada"
        mensaje="¿Seguro que querés eliminar esta jornada? El tablero y los borradores se recalcularán automáticamente."
        confirmarTexto="Eliminar"
        peligro
        cargando={eliminando}
        onConfirmar={ejecutarEliminar}
      />
    </>
  );
}
