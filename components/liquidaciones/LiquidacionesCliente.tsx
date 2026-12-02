'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calculator, Download, Eye, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { accionCrearLiquidacion } from '@/lib/acciones';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, SelectNative } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import {
  CampoFormulario,
  EstadoVacio,
  InsigniaEstado
} from '@/components/compartidos/Estados';
import { formatearHoras, formatearPeriodo, formatearPesos } from '@/lib/formato';

interface ItemLiquidacion {
  id: number;
  periodo: string;
  tipo: 'q1' | 'q2' | 'mensual';
  estado: 'borrador' | 'cerrada' | 'anulada';
  presentismoModo: 'auto' | 'si' | 'no';
  escalaNombre: string;
  centesimasTotales: number;
  bruto: number;
  neto: number;
  netoOficial: number | null;
  diferenciaOficial: number | null;
  cerradaAt: string | null;
  createdAt: string;
}

export function LiquidacionesCliente({
  items
}: {
  items: ItemLiquidacion[];
}) {
  const router = useRouter();
  const [filtroAnio, setFiltroAnio] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  const [modalOpen, setModalOpen] = useState(false);
  const [periodo, setPeriodo] = useState('2026-11');
  const [tipo, setTipo] = useState<'q1' | 'q2' | 'mensual'>('q1');
  const [presentismoModo, setPresentismoModo] = useState<'auto' | 'si' | 'no'>('auto');
  const [creando, setCreando] = useState(false);

  const aniosDisponibles = useMemo(() => {
    const set = new Set(items.map((i) => i.periodo.slice(0, 4)));
    return Array.from(set).sort().reverse();
  }, [items]);

  const filtrados = useMemo(() => {
    return items.filter((i) => {
      if (filtroAnio !== 'todos' && !i.periodo.startsWith(filtroAnio)) return false;
      if (filtroTipo !== 'todos' && i.tipo !== filtroTipo) return false;
      if (filtroEstado !== 'todos' && i.estado !== filtroEstado) return false;
      return true;
    });
  }, [items, filtroAnio, filtroTipo, filtroEstado]);

  const crear = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreando(true);
    try {
      const res = await accionCrearLiquidacion({ periodo, tipo, presentismoModo });
      if (!res.ok) {
        toast.error(res.error.message);
        return;
      }
      toast.success('Pre-recibo emitido en borrador.');
      setModalOpen(false);
      router.push(`/liquidaciones/${res.data.id}`);
      router.refresh();
    } finally {
      setCreando(false);
    }
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Pre-recibos quincenales y conciliación"
        titulo="Liquidaciones"
        descripcion="Emití borradores quincenales, compará contra tu recibo oficial, cerrá períodos y descargá el PDF con anexo de extras."
        acciones={
          <>
            <Button asChild variant="default">
              <Link href="/liquidaciones/simulador">
                <Calculator className="h-3.5 w-3.5" /> Simulador en vivo
              </Link>
            </Button>
            <Button variant="amber" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Emitir liquidación
            </Button>
          </>
        }
      />

      <Card className="flex flex-wrap items-center gap-3 p-4">
        <SelectNative
          className="w-auto min-w-[140px]"
          value={filtroAnio}
          onChange={(e) => setFiltroAnio(e.target.value)}
        >
          <option value="todos">Todos los años</option>
          {aniosDisponibles.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </SelectNative>
        <SelectNative
          className="w-auto min-w-[165px]"
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
        >
          <option value="todos">Todos los tipos</option>
          <option value="q1">1.ª Quincena</option>
          <option value="q2">2.ª Quincena</option>
          <option value="mensual">Mensual</option>
        </SelectNative>
        <SelectNative
          className="w-auto min-w-[160px]"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
        >
          <option value="todos">Todos los estados</option>
          <option value="borrador">Borrador</option>
          <option value="cerrada">Cerrada</option>
          <option value="anulada">Anulada</option>
        </SelectNative>
      </Card>

      {filtrados.length === 0 ? (
        <EstadoVacio
          titulo="Sin liquidaciones emitidas"
          descripcion="Usá el simulador en vivo o emití tu primer pre-recibo quincenal para comparar contra tu recibo oficial."
          accion={
            <Button variant="amber" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Emitir liquidación
            </Button>
          }
        />
      ) : (
        <>
          {/* Tabla escritorio */}
          <Card className="hidden overflow-x-auto p-0 md:block">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[9.5px] uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
                  <th className="px-4 py-3">Período</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Horas</th>
                  <th className="px-4 py-3 text-right">Bruto</th>
                  <th className="px-4 py-3 text-right">Neto Est.</th>
                  <th className="px-4 py-3 text-right">Diferencia</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filtrados.map((l) => (
                  <tr key={l.id} className="hover:bg-[var(--bg-elevated)]/65">
                    <td className="px-4 py-3.5">
                      <div className="font-medium">{formatearPeriodo(l.periodo, l.tipo)}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{l.escalaNombre}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <InsigniaEstado estado={l.estado} />
                    </td>
                    <td className="font-mono-num px-4 py-3.5 text-right">
                      {formatearHoras(l.centesimasTotales)}
                    </td>
                    <td className="font-mono-num px-4 py-3.5 text-right text-[var(--ink-secondary)]">
                      {formatearPesos(l.bruto)}
                    </td>
                    <td className="font-mono-num px-4 py-3.5 text-right font-semibold text-[var(--amber-glow)]">
                      {formatearPesos(l.neto)}
                    </td>
                    <td className="font-mono-num px-4 py-3.5 text-right">
                      {l.diferenciaOficial !== null ? (
                        <Badge variant={l.diferenciaOficial === 0 ? 'emerald' : 'amber'}>
                          {formatearPesos(l.diferenciaOficial)}
                        </Badge>
                      ) : (
                        <span className="text-xs text-[var(--ink-muted)]">Sin conciliar</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button asChild size="sm" variant="default">
                          <Link href={`/liquidaciones/${l.id}`}>
                            <Eye className="h-3.5 w-3.5" /> Abrir
                          </Link>
                        </Button>
                        <Button asChild size="icon" variant="ghost" title="Descargar PDF">
                          <a href={`/api/liquidaciones/${l.id}/pdf`} download>
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {/* Tarjetas móvil */}
          <div className="space-y-3 md:hidden">
            {filtrados.map((l) => (
              <Card key={l.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{formatearPeriodo(l.periodo, l.tipo)}</p>
                    <p className="text-xs text-[var(--ink-muted)]">{l.escalaNombre}</p>
                  </div>
                  <InsigniaEstado estado={l.estado} />
                </div>
                <div className="flex items-end justify-between border-t border-[var(--border-hairline)] pt-2.5">
                  <div>
                    <span className="micro-label block">Horas</span>
                    <span className="font-mono-num text-sm">
                      {formatearHoras(l.centesimasTotales)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="micro-label block text-[var(--amber-glow)]">Neto Est.</span>
                    <span className="font-mono-num text-lg font-semibold text-[var(--amber-glow)]">
                      {formatearPesos(l.neto)}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild size="sm" variant="primary">
                    <Link href={`/liquidaciones/${l.id}`}>Abrir recibo</Link>
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <a href={`/api/liquidaciones/${l.id}/pdf`} download>
                      <Download className="h-3.5 w-3.5" /> PDF
                    </a>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent titulo="Emitir liquidación" subtitulo="Nuevo borrador quincenal o mensual">
          <form onSubmit={crear} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CampoFormulario label="Período (AAAA-MM) *">
                <Input
                  type="month"
                  value={periodo}
                  onChange={(e) => setPeriodo(e.target.value)}
                  required
                />
              </CampoFormulario>
              <CampoFormulario label="Tipo *">
                <SelectNative
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as 'q1' | 'q2' | 'mensual')}
                >
                  <option value="q1">1.ª Quincena (01 al 15)</option>
                  <option value="q2">2.ª Quincena (16 a fin de mes)</option>
                  <option value="mensual">Mensual completo</option>
                </SelectNative>
              </CampoFormulario>
            </div>
            <CampoFormulario label="Presentismo (Art. 50 CCT 329/2000)">
              <SelectNative
                value={presentismoModo}
                onChange={(e) => setPresentismoModo(e.target.value as 'auto' | 'si' | 'no')}
              >
                <option value="auto">Automático (evalúa faltas o incumplimientos)</option>
                <option value="si">Forzar con presentismo (14 %)</option>
                <option value="no">Forzar sin presentismo</option>
              </SelectNative>
            </CampoFormulario>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="amber" disabled={creando}>
                {creando ? 'Emitiendo...' : 'Emitir borrador'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </PaginaAnimada>
  );
}
