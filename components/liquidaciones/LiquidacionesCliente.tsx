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
            <Button asChild variant="banner">
              <Link href="/liquidaciones/simulador">
                <Calculator className="h-3.5 w-3.5" /> Simulador en vivo
              </Link>
            </Button>
            <Button variant="amber" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Emitir recibo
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
        <Card className="divide-y divide-[var(--border-hairline)] overflow-hidden p-0">
          {filtrados.map((l) => (
            <div
              key={l.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-xs transition-colors hover:bg-[var(--bg-elevated)]/60"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-semibold text-[var(--ink-primary)]">
                  {formatearPeriodo(l.periodo, l.tipo)}
                </span>
                <InsigniaEstado estado={l.estado} />
                <span className="font-mono-num text-[var(--ink-secondary)]">
                  {formatearHoras(l.centesimasTotales)}
                </span>
                {l.diferenciaOficial !== null && (
                  <Badge variant={l.diferenciaOficial === 0 ? 'emerald' : 'amber'}>
                    Dif {formatearPesos(l.diferenciaOficial)}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono-num text-sm font-semibold text-[var(--amber-glow)]">
                  {formatearPesos(l.neto)}
                </span>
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
            </div>
          ))}
        </Card>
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
            <CampoFormulario label="Presentismo">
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
