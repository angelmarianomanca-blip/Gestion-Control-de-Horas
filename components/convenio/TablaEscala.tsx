'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { FileUp, History, Lock, Plus, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { ModalNuevaEscala } from './ModalNuevaEscala';
import { CATEGORIAS_MCDONALDS } from '@/lib/dominio/motor-liquidacion';
import { formatearFecha, formatearPesos, formatearPorcentajeBp } from '@/lib/formato';
import type { EscalaDetalle } from '@/lib/servicios/escalas';

const CODIGOS_MC = new Set<number>(CATEGORIAS_MCDONALDS.map((c) => c.codigo));

export function TablaEscala({
  escala,
  codigoPuestoUsuario,
  esAdmin,
  tituloKicker = 'Convenio Colectivo de Trabajo 329/2000 · Rama Servicios Rápidos'
}: {
  escala: EscalaDetalle;
  codigoPuestoUsuario?: number | null;
  esAdmin: boolean;
  tituloKicker?: string;
}) {
  const [busqueda, setBusqueda] = useState('');
  const [soloMcDonalds, setSoloMcDonalds] = useState(true);
  const [modalNuevaOpen, setModalNuevaOpen] = useState(false);

  const filasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return escala.filas.filter((f) => {
      if (soloMcDonalds && !f.puestos.some((p) => CODIGOS_MC.has(p.codigo))) {
        return false;
      }
      if (!q) return true;
      return f.puestos.some(
        (p) => p.nombre.toLowerCase().includes(q) || String(p.codigo).includes(q)
      );
    });
  }, [escala.filas, busqueda, soloMcDonalds]);

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker={tituloKicker}
        titulo={escala.nombre}
        descripcion={`Vigencia desde ${escala.vigenciaDesde} · Origen: ${escala.origen.toUpperCase()} · Convenio ${escala.convenio}`}
        acciones={
          <>
            <Button asChild variant="default">
              <Link href="/convenio/versiones">
                <History className="h-3.5 w-3.5" /> Historial de versiones
              </Link>
            </Button>
            {esAdmin && (
              <>
                <Button asChild variant="amber">
                  <Link href="/convenio/importar">
                    <FileUp className="h-3.5 w-3.5" /> Importar PDF convenio
                  </Link>
                </Button>
                <Button variant="primary" onClick={() => setModalNuevaOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Nueva versión manual
                </Button>
              </>
            )}
          </>
        }
      />

      {/* Parámetros globales CCT 329/2000 */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Card className="p-4">
          <span className="micro-label">Adic. Nocturno / h</span>
          <p className="font-mono-num mt-1 text-xl font-medium text-[#beb2e3]">
            {formatearPesos(escala.parametros.adicNocturnoHora)}
          </p>
          <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
            NR: {formatearPesos(escala.parametros.adicNocturnoNoRemHora)}/h
          </span>
        </Card>
        <Card className="p-4">
          <span className="micro-label">Presentismo Art. 50</span>
          <p className="font-mono-num mt-1 text-xl font-medium text-[#8ad1af]">
            {formatearPorcentajeBp(escala.parametros.pctPresentismo)}
          </p>
        </Card>
        <Card className="p-4">
          <span className="micro-label">Antigüedad Art. 51</span>
          <p className="font-mono-num mt-1 text-xl font-medium">
            {formatearPorcentajeBp(escala.parametros.pctAntiguedadPorAnio)} / año
          </p>
          <span className="text-[11px] text-[var(--ink-muted)]">
            Desde {escala.parametros.aniosMinimosAntiguedad} años
          </span>
        </Card>
        <Card className="p-4">
          <span className="micro-label">Recargo Feriado</span>
          <p className="font-mono-num mt-1 text-xl font-medium text-[var(--amber-glow)]">
            +{formatearPorcentajeBp(escala.parametros.pctRecargoFeriado)}
          </p>
        </Card>
        <Card className="col-span-2 p-4 lg:col-span-1">
          <span className="micro-label">Estado de versión</span>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge variant={escala.activa ? 'emerald' : 'danger'}>
              {escala.activa ? 'Activa' : 'Inactiva'}
            </Badge>
            {escala.enUsoPorLiquidacionCerrada && (
              <Badge variant="amber">
                <Lock className="h-3 w-3" /> En uso
              </Badge>
            )}
          </div>
          <span className="mt-1 block text-[11px] text-[var(--ink-muted)]">
            Creada {formatearFecha(escala.createdAt)}
          </span>
        </Card>
      </div>

      {/* Buscador y filtro McDonald's */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <Input
            className="pl-9"
            placeholder="Buscar categoría (Empleado Principal, Empleado A, Empleado B)..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={soloMcDonalds ? 'amber' : 'ghost'}
            onClick={() => setSoloMcDonalds(true)}
          >
            Solo McDonald&apos;s (3)
          </Button>
          <Button
            size="sm"
            variant={!soloMcDonalds ? 'default' : 'ghost'}
            onClick={() => setSoloMcDonalds(false)}
          >
            Escala completa CCT ({escala.filas.length})
          </Button>
        </div>
      </Card>

      {/* Tabla de categorías */}
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[9.5px] uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Puestos / Códigos</th>
              <th className="px-4 py-3 text-right">Básico Mensual</th>
              <th className="px-4 py-3 text-right">No Rem. Mensual</th>
              <th className="px-4 py-3 text-right">Valor Hora</th>
              <th className="px-4 py-3 text-right">No Rem. Hora</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {filasFiltradas.map((f) => {
              const esMiFila =
                codigoPuestoUsuario != null &&
                f.puestos.some((p) => p.codigo === codigoPuestoUsuario);
              return (
                <tr
                  key={f.orden}
                  className={
                    esMiFila
                      ? 'border-l-2 border-l-[var(--amber-glow)] bg-[var(--amber-soft)]/70'
                      : 'hover:bg-[var(--bg-elevated)]/65'
                  }
                >
                  <td className="font-mono-num px-4 py-3.5 text-xs text-[var(--ink-muted)]">
                    {f.orden}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {(soloMcDonalds
                        ? f.puestos.filter((p) => CODIGOS_MC.has(p.codigo))
                        : f.puestos
                      ).map((p) => {
                        const mc = CATEGORIAS_MCDONALDS.find((c) => c.codigo === p.codigo);
                        return (
                          <Badge
                            key={p.codigo}
                            variant={p.codigo === codigoPuestoUsuario ? 'white' : 'default'}
                          >
                            {p.codigo} · {soloMcDonalds && mc ? mc.etiqueta : p.nombre}
                          </Badge>
                        );
                      })}
                    </div>
                  </td>
                  <td className="font-mono-num px-4 py-3.5 text-right">
                    {formatearPesos(f.basicoMensual)}
                  </td>
                  <td className="font-mono-num px-4 py-3.5 text-right text-[var(--ink-secondary)]">
                    {formatearPesos(f.noRemMensual)}
                  </td>
                  <td className="font-mono-num px-4 py-3.5 text-right font-semibold text-[var(--amber-glow)]">
                    {formatearPesos(f.valorHora)}
                  </td>
                  <td className="font-mono-num px-4 py-3.5 text-right text-[var(--ink-secondary)]">
                    {formatearPesos(f.noRemHora)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {esAdmin && (
        <ModalNuevaEscala
          open={modalNuevaOpen}
          onOpenChange={setModalNuevaOpen}
          escalaBase={escala}
        />
      )}
    </PaginaAnimada>
  );
}
