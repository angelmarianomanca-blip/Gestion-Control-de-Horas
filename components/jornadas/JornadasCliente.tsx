'use client';

import React, { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Edit3,
  FileUp,
  Lock,
  Plus,
  Search,
  Trash2,
  UserCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { accionEliminarJornada } from '@/lib/acciones';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, SelectNative } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { DialogoConfirmacion, EstadoVacio } from '@/components/compartidos/Estados';
import { ModalJornada } from './ModalJornada';
import {
  formatearFecha,
  formatearHoras,
  formatearMinutos,
  formatearPeriodo,
  formatearPesos
} from '@/lib/formato';
import type { JornadaPublica } from '@/lib/servicios/jornadas';

const ETIQUETA_TIPO: Record<JornadaPublica['tipo'], string> = {
  trabajada: 'Trabajada',
  franco: 'Franco',
  ausencia_injustificada: 'Ausencia injust.',
  ausencia_justificada: 'Ausencia justif.',
  licencia_anual: 'Licencia anual'
};

function cambiarMes(mes: string, delta: number): string {
  const [y, m] = mes.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function JornadasCliente({
  mes,
  jornadas,
  resumen
}: {
  mes: string;
  jornadas: JornadaPublica[];
  resumen: {
    jornadasTrabajadas: number;
    minutosTotales: number;
    minutosNocturnos: number;
    minutosFeriado: number;
    minutosAdicionales: number;
    centesimasTotales: number;
    importeEstimadoTotal: number;
  };
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [mesOptimista, setMesOptimista] = useState(mes);
  const [eliminadosIds, setEliminadosIds] = useState<number[]>([]);
  const [filtroTipo, setFiltroTipo] = useState<string>('todos');
  const [filtroQuincena, setFiltroQuincena] = useState<string>('todas');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    setMesOptimista(mes);
    setEliminadosIds([]);
    router.prefetch(`/jornadas?mes=${cambiarMes(mes, -1)}`);
    router.prefetch(`/jornadas?mes=${cambiarMes(mes, 1)}`);
  }, [mes, jornadas, router]);

  const navegarMes = (nuevoMes: string) => {
    setMesOptimista(nuevoMes);
    startTransition(() => {
      router.push(`/jornadas?mes=${nuevoMes}`);
    });
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editarItem, setEditarItem] = useState<JornadaPublica | null>(null);
  const [eliminarItem, setEliminarItem] = useState<JornadaPublica | null>(null);
  const [eliminando, setEliminando] = useState(false);

  const filtradas = useMemo(() => {
    return jornadas.filter((j) => {
      if (eliminadosIds.includes(j.id)) return false;
      if (filtroTipo !== 'todos' && j.tipo !== filtroTipo) return false;
      const dia = Number(j.fecha.slice(8, 10));
      if (filtroQuincena === 'q1' && dia > 15) return false;
      if (filtroQuincena === 'q2' && dia <= 15) return false;
      if (busqueda.trim()) {
        const q = busqueda.trim().toLowerCase();
        const texto = `${j.fecha} ${j.diaSemana} ${j.gerenteAutoriza ?? ''} ${j.observacion ?? ''} ${j.nombreFeriado ?? ''}`.toLowerCase();
        if (!texto.includes(q)) return false;
      }
      return true;
    });
  }, [jornadas, eliminadosIds, filtroTipo, filtroQuincena, busqueda]);

  const confirmarEliminar = async () => {
    if (!eliminarItem) return;
    const idBorrar = eliminarItem.id;
    setEliminando(true);
    setEliminadosIds((prev) => [...prev, idBorrar]);
    setEliminarItem(null);
    try {
      const res = await accionEliminarJornada(idBorrar);
      if (!res.ok) {
        setEliminadosIds((prev) => prev.filter((x) => x !== idBorrar));
        toast.error(res.error.message);
        return;
      }
      toast.success('Jornada eliminada.');
      router.refresh();
    } finally {
      setEliminando(false);
    }
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Control de asistencia y extras"
        titulo={`Jornadas · ${formatearPeriodo(mes)}`}
        descripcion="Registrá turnos en formato 24h, anotá horas extras antes o después (ej. 1:30) y el gerente que te las pidió."
        acciones={
          <>
            <div className="flex items-center overflow-hidden rounded-xl bg-[#f7f7f4] text-[#10181a] shadow-sm">
              <button
                type="button"
                aria-label="Mes anterior"
                onClick={() => navegarMes(cambiarMes(mesOptimista, -1))}
                className="grid h-10 w-10 cursor-pointer place-items-center transition-colors hover:bg-[#e0b063]"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <span className="font-mono-num min-w-[88px] border-x border-[#10181a]/15 px-3 text-center text-xs font-semibold">
                {mesOptimista}
                {isPending ? ' …' : ''}
              </span>
              <button
                type="button"
                aria-label="Mes siguiente"
                onClick={() => navegarMes(cambiarMes(mesOptimista, 1))}
                className="grid h-10 w-10 cursor-pointer place-items-center transition-colors hover:bg-[#e0b063]"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <Button
              variant="amber"
              onClick={() => {
                setEditarItem(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva jornada
            </Button>
            <Button asChild variant="banner">
              <Link href="/jornadas/importar">
                <FileUp className="h-3.5 w-3.5" />
                Cargar PDF / Foto
              </Link>
            </Button>
          </>
        }
      />

      {/* Resumen en una sola línea horizontal compacta */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[var(--bg-surface)] px-5 py-3.5 shadow-[var(--shadow-soft)] ring-1 ring-[var(--border-hairline)]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <div>
            <span className="text-[var(--ink-muted)]">Turnos: </span>
            <strong className="font-mono-num text-sm">{resumen.jornadasTrabajadas}</strong>
          </div>
          <div>
            <span className="text-[var(--ink-muted)]">Total: </span>
            <strong className="font-mono-num text-sm">
              {formatearHoras(resumen.centesimasTotales)}
            </strong>
          </div>
          <div className="text-[var(--ink-secondary)]">
            Noct: <span className="font-mono-num">{formatearMinutos(resumen.minutosNocturnos)}</span> ·{' '}
            Fer:{' '}
            <span className="font-mono-num text-[var(--amber-glow)]">
              {formatearMinutos(resumen.minutosFeriado)}
            </span>{' '}
            · Ext:{' '}
            <span className="font-mono-num text-[var(--accent-emerald)]">
              {formatearMinutos(resumen.minutosAdicionales)}
            </span>
          </div>
        </div>
        <div className="text-right">
          <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Estimado:{' '}
          </span>
          <span className="font-mono-num text-base font-semibold text-[var(--amber-glow)]">
            {formatearPesos(resumen.importeEstimadoTotal)}
          </span>
        </div>
      </div>

      {/* Filtros */}
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[210px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <Input
            className="pl-10"
            placeholder="Buscar por gerente, feriado u observación..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <SelectNative
          className="w-auto min-w-[165px]"
          value={filtroQuincena}
          onChange={(e) => setFiltroQuincena(e.target.value)}
        >
          <option value="todas">Todo el mes</option>
          <option value="q1">1.ª Quincena (01–15)</option>
          <option value="q2">2.ª Quincena (16–fin)</option>
        </SelectNative>
        <SelectNative
          className="w-auto min-w-[180px]"
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
        >
          <option value="todos">Todos los tipos</option>
          <option value="trabajada">Trabajadas</option>
          <option value="franco">Francos</option>
          <option value="licencia_anual">Licencia anual</option>
          <option value="ausencia_injustificada">Ausencia injustificada</option>
          <option value="ausencia_justificada">Ausencia justificada</option>
        </SelectNative>
      </Card>

      {filtradas.length === 0 ? (
        <EstadoVacio
          titulo="Sin jornadas registradas"
          descripcion="Cargá una jornada manual o subí tu horario semanal en PDF o foto."
          accion={
            <div className="flex flex-wrap justify-center gap-2.5">
              <Button
                variant="amber"
                onClick={() => {
                  setEditarItem(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Nueva jornada
              </Button>
              <Button asChild variant="default">
                <Link href="/jornadas/importar">
                  <FileUp className="h-3.5 w-3.5" /> Cargar PDF / Foto
                </Link>
              </Button>
            </div>
          }
        />
      ) : (
        <Card className="divide-y divide-[var(--border-hairline)] overflow-hidden p-0">
          {filtradas.map((j) => {
            const extMin = j.extrasAntesMin + j.extrasDespuesMin;
            return (
              <div
                key={j.id}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-xs transition-colors hover:bg-[var(--bg-elevated)]/60"
              >
                {/* Izquierda: Fecha + Horario lado a lado */}
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono-num w-[98px] font-semibold text-[var(--ink-primary)]">
                    {formatearFecha(j.fecha).slice(0, 5)}{' '}
                    <span className="font-sans font-normal capitalize text-[var(--ink-muted)]">
                      {j.diaSemana.slice(0, 3)}
                    </span>
                  </span>

                  {j.tipo === 'trabajada' ? (
                    <span className="font-mono-num flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                      <Clock className="h-3.5 w-3.5 text-[var(--amber-glow)]" />
                      {j.inicio}–{j.fin}
                    </span>
                  ) : (
                    <Badge variant={j.tipo === 'franco' ? 'default' : 'danger'}>
                      {ETIQUETA_TIPO[j.tipo]}
                    </Badge>
                  )}

                  {j.esFeriado && <Badge variant="amber">★ Feriado</Badge>}

                  {(extMin > 0 || j.gerenteAutoriza) && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--amber-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--amber-glow)]">
                      <UserCheck className="h-3 w-3" />
                      {extMin > 0 ? `+${formatearMinutos(extMin)}` : 'Extra'}
                      {j.gerenteAutoriza ? ` · ${j.gerenteAutoriza}` : ''}
                    </span>
                  )}
                </div>

                {/* Derecha: Horas + $ + Acciones en una sola línea */}
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-[var(--ink-secondary)]">
                    {j.tipo === 'trabajada' ? formatearHoras(j.centesimasTotales) : '—'}
                  </span>
                  <span className="font-mono-num min-w-[82px] text-right font-semibold text-[var(--amber-glow)]">
                    {formatearPesos(j.importeEstimado)}
                  </span>
                  {j.periodoCerrado ? (
                    <Badge variant="emerald">
                      <Lock className="h-3 w-3" /> Cerrado
                    </Badge>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditarItem(j);
                          setModalOpen(true);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Extras</span>
                      </Button>
                      <Button
                        size="icon"
                        variant="danger"
                        aria-label="Eliminar jornada"
                        onClick={() => setEliminarItem(j)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      )}

      <ModalJornada
        open={modalOpen}
        onOpenChange={setModalOpen}
        jornadaEditar={editarItem}
        fechaInicial={`${mes}-01`}
      />

      <DialogoConfirmacion
        open={Boolean(eliminarItem)}
        onOpenChange={(v) => !v && setEliminarItem(null)}
        titulo="Eliminar jornada"
        mensaje="¿Seguro que querés eliminar esta jornada? Los borradores de liquidación se actualizarán automáticamente."
        confirmarTexto="Eliminar"
        peligro
        cargando={eliminando}
        onConfirmar={confirmarEliminar}
      />
    </PaginaAnimada>
  );
}
