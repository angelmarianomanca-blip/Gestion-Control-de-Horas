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
import { ItemAnimado, ListaEscalonada, PaginaAnimada } from '@/components/ui/motion';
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

      {/* Resumen compacto del mes */}
      <ListaEscalonada className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <ItemAnimado>
          <Card className="p-4">
            <span className="micro-label">Turnos trabajados</span>
            <p className="font-mono-num mt-1 text-2xl font-medium">{resumen.jornadasTrabajadas}</p>
          </Card>
        </ItemAnimado>
        <ItemAnimado>
          <Card className="p-4">
            <span className="micro-label">Horas totales</span>
            <p className="font-mono-num mt-1 text-2xl font-medium">
              {formatearHoras(resumen.centesimasTotales)}
            </p>
          </Card>
        </ItemAnimado>
        <ItemAnimado>
          <Card className="p-4">
            <span className="micro-label">Noct. / Fer. / Extras</span>
            <p className="font-mono-num mt-1 text-sm text-[var(--ink-secondary)]">
              {formatearMinutos(resumen.minutosNocturnos)} ·{' '}
              <span className="text-[var(--amber-glow)]">
                {formatearMinutos(resumen.minutosFeriado)}
              </span>{' '}
              ·{' '}
              <span className="text-[var(--accent-emerald)]">
                {formatearMinutos(resumen.minutosAdicionales)}
              </span>
            </p>
          </Card>
        </ItemAnimado>
        <ItemAnimado>
          <Card className="p-4">
            <span className="micro-label text-[var(--amber-glow)]">Estimado mes</span>
            <p className="font-mono-num mt-1 text-2xl font-medium text-[var(--amber-glow)]">
              {formatearPesos(resumen.importeEstimadoTotal)}
            </p>
          </Card>
        </ItemAnimado>
      </ListaEscalonada>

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
        <>
          <Card className="hidden overflow-x-auto p-0 md:block">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[9.5px] uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Planilla / Real</th>
                  <th className="px-4 py-3">Extras y Gerente</th>
                  <th className="px-4 py-3 text-right">Horas</th>
                  <th className="px-4 py-3 text-right">Est. Día</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filtradas.map((j) => {
                  const extMin = j.extrasAntesMin + j.extrasDespuesMin;
                  return (
                    <tr
                      key={j.id}
                      className="transition-colors hover:bg-[var(--bg-elevated)]/65"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-mono-num font-medium">{formatearFecha(j.fecha)}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] capitalize text-[var(--ink-secondary)]">
                          <span>{j.diaSemana}</span>
                          {j.esFeriado && (
                            <Badge variant="amber">★ {j.nombreFeriado || 'Feriado'}</Badge>
                          )}
                          {j.origen === 'pdf_ia' && <Badge variant="indigo">Archivo</Badge>}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        {j.tipo === 'trabajada' ? (
                          <div>
                            <div className="font-mono-num font-medium text-[var(--ink-primary)]">
                              {j.inicio} – {j.fin}
                              {j.cruzaMedianoche && (
                                <span className="ml-1 text-[11px] text-[var(--accent-indigo)]">
                                  (+1d)
                                </span>
                              )}
                            </div>
                            {j.programadoInicio &&
                              j.programadoFin &&
                              (j.programadoInicio !== j.inicio || j.programadoFin !== j.fin) && (
                                <div className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                                  Planilla: {j.programadoInicio}–{j.programadoFin}
                                </div>
                              )}
                          </div>
                        ) : (
                          <Badge variant={j.tipo === 'franco' ? 'default' : 'danger'}>
                            {ETIQUETA_TIPO[j.tipo]}
                          </Badge>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        {extMin > 0 || j.gerenteAutoriza ? (
                          <div className="space-y-1">
                            {extMin > 0 && (
                              <Badge variant="amber">+{formatearMinutos(extMin)}</Badge>
                            )}
                            {j.gerenteAutoriza && (
                              <div className="flex items-center gap-1 text-xs text-[var(--ink-primary)]">
                                <UserCheck className="h-3.5 w-3.5 text-[var(--amber-glow)]" />
                                {j.gerenteAutoriza}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--ink-muted)]">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right font-mono-num">
                        <div className="font-medium">{formatearHoras(j.centesimasTotales)}</div>
                        <div className="text-[11px] text-[var(--ink-secondary)]">
                          {j.centesimasNocturnas > 0 && (
                            <span className="text-[var(--accent-indigo)]">
                              N:{formatearHoras(j.centesimasNocturnas)}{' '}
                            </span>
                          )}
                          {j.centesimasFeriado > 0 && (
                            <span className="text-[var(--amber-glow)]">
                              F:{formatearHoras(j.centesimasFeriado)}{' '}
                            </span>
                          )}
                          {j.centesimasAdicionales > 0 && (
                            <span className="text-[var(--accent-emerald)]">
                              E:{formatearHoras(j.centesimasAdicionales)}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-[var(--amber-glow)]">
                        {formatearPesos(j.importeEstimado)}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        {j.periodoCerrado ? (
                          <Badge variant="emerald">
                            <Lock className="h-3 w-3" /> Cerrado
                          </Badge>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setEditarItem(j);
                                setModalOpen(true);
                              }}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Extras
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
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          {/* Tarjetas móvil */}
          <div className="space-y-3 md:hidden">
            {filtradas.map((j) => {
              const extMin = j.extrasAntesMin + j.extrasDespuesMin;
              return (
                <Card key={j.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono-num text-sm font-semibold">
                        {formatearFecha(j.fecha)}{' '}
                        <span className="font-sans text-xs font-normal capitalize text-[var(--ink-secondary)]">
                          ({j.diaSemana})
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge variant={j.tipo === 'trabajada' ? 'teal' : 'default'}>
                          {ETIQUETA_TIPO[j.tipo]}
                        </Badge>
                        {j.esFeriado && <Badge variant="amber">★ Feriado</Badge>}
                        {j.periodoCerrado && <Badge variant="emerald">Cerrado</Badge>}
                      </div>
                    </div>
                    <span className="font-mono-num text-base font-semibold text-[var(--amber-glow)]">
                      {formatearPesos(j.importeEstimado)}
                    </span>
                  </div>

                  {j.tipo === 'trabajada' && (
                    <div className="mt-3 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5 text-xs">
                      <span className="font-mono-num flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[var(--amber-glow)]" />
                        {j.inicio} – {j.fin}
                      </span>
                      <span className="font-mono-num text-[var(--ink-secondary)]">
                        {formatearHoras(j.centesimasTotales)}
                      </span>
                    </div>
                  )}

                  {(extMin > 0 || j.gerenteAutoriza) && (
                    <div className="mt-2.5 rounded-xl bg-[var(--amber-soft)] px-3 py-2 text-xs">
                      <span className="font-medium text-[var(--amber-glow)]">
                        +{formatearMinutos(extMin)} extra
                      </span>
                      {j.gerenteAutoriza && (
                        <span className="text-[var(--ink-primary)]">
                          {' '}
                          · Gerente: {j.gerenteAutoriza}
                        </span>
                      )}
                    </div>
                  )}

                  {!j.periodoCerrado && (
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-3">
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => {
                          setEditarItem(j);
                          setModalOpen(true);
                        }}
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Editar / Extras
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setEliminarItem(j)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Eliminar
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </>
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
