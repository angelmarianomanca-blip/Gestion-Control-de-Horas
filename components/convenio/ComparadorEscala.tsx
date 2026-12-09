'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { CampoFormulario, InsigniaEstado } from '@/components/compartidos/Estados';
import { formatearPesos } from '@/lib/formato';
import type { PropuestaConvenio } from '@/lib/servicios/importaciones-convenio';

export function ComparadorEscala({
  importacion
}: {
  importacion: {
    id: number;
    archivoNombre: string;
    estado: 'borrador' | 'confirmada' | 'descartada';
    modelo: string;
    propuesta: PropuestaConvenio;
  };
}) {
  const router = useRouter();
  const [vigenciaDesde, setVigenciaDesde] = useState(importacion.propuesta.vigenciaDesde);
  const [confirmando, setConfirmando] = useState(false);
  const [descartando, setDescartando] = useState(false);

  const esBorrador = importacion.estado === 'borrador';
  const { comparativa } = importacion.propuesta;

  const confirmar = async () => {
    setConfirmando(true);
    try {
      const res = await fetch(`/api/importaciones/${importacion.id}/confirmar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vigenciaDesde })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error?.message || 'No se pudo confirmar la escala.');
        return;
      }
      const escalaId = json?.escalaId ?? json?.data?.escalaId;
      toast.success('Nueva escala salarial aplicada correctamente.');
      router.push(escalaId ? `/convenio/versiones/${escalaId}` : '/convenio');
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
      toast.success('Importación descartada.');
      router.push('/convenio');
      router.refresh();
    } finally {
      setDescartando(false);
    }
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker={`Comparativa Antes vs. Después · Borrador #${importacion.id}`}
        titulo={importacion.propuesta.nombre}
        descripcion={`Archivo: ${importacion.archivoNombre} · Comparado contra: ${comparativa.escalaAnteriorNombre || 'Sin escala previa'}`}
        acciones={
          <>
            <InsigniaEstado estado={importacion.estado} />
            <Button asChild variant="banner">
              <Link href="/convenio">
                <ArrowLeft className="h-3.5 w-3.5" /> Volver
              </Link>
            </Button>
          </>
        }
      />

      {comparativa.advertenciasValidacion.length > 0 && (
        <Card className="border-[var(--border-amber)] bg-[var(--amber-soft)] p-4">
          <span className="micro-label flex items-center gap-1.5 text-[var(--amber-glow)]">
            <AlertTriangle className="h-3.5 w-3.5" /> Advertencias de validación automática
          </span>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
            {comparativa.advertenciasValidacion.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3">
        <CampoFormulario label="Vigencia desde (AAAA-MM)">
          <Input
            type="month"
            disabled={!esBorrador}
            value={vigenciaDesde}
            onChange={(e) => setVigenciaDesde(e.target.value)}
          />
        </CampoFormulario>
        <div>
          <span className="micro-label block">Adicional Nocturno / h</span>
          <p className="font-mono-num mt-2 text-lg font-medium text-[var(--accent-indigo)]">
            {formatearPesos(importacion.propuesta.parametros.adicNocturnoHora)}
          </p>
        </div>
        <div>
          <span className="micro-label block">Nocturno No Rem. / h</span>
          <p className="font-mono-num mt-2 text-lg">
            {formatearPesos(importacion.propuesta.parametros.adicNocturnoNoRemHora)}
          </p>
        </div>
      </Card>

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[740px] border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[9.5px] uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
              <th className="px-4 py-3">Puestos</th>
              <th className="px-4 py-3 text-right">Básico Anterior</th>
              <th className="px-4 py-3 text-right">Básico Nuevo</th>
              <th className="px-4 py-3 text-right">Valor Hora Ant.</th>
              <th className="px-4 py-3 text-right">Valor Hora Nuevo</th>
              <th className="px-4 py-3 text-right">Variación</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {comparativa.filas.map((f) => (
              <tr key={f.orden} className="hover:bg-[var(--bg-elevated)]/65">
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {f.puestos.map((p) => (
                      <Badge key={p.codigo} variant="default">
                        {p.codigo} · {p.nombre}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className="font-mono-num px-4 py-3 text-right text-[var(--ink-muted)]">
                  {f.basicoAnterior !== null ? formatearPesos(f.basicoAnterior) : 'Nuevo'}
                </td>
                <td className="font-mono-num px-4 py-3 text-right">
                  {formatearPesos(f.basicoNuevo)}
                </td>
                <td className="font-mono-num px-4 py-3 text-right text-[var(--ink-muted)]">
                  {f.valorHoraAnterior !== null ? formatearPesos(f.valorHoraAnterior) : 'Nuevo'}
                </td>
                <td className="font-mono-num px-4 py-3 text-right font-semibold text-[var(--amber-glow)]">
                  {formatearPesos(f.valorHoraNuevo)}
                </td>
                <td className="font-mono-num px-4 py-3 text-right">
                  {f.pctValorHora !== null ? (
                    <Badge variant={f.pctValorHora >= 0 ? 'emerald' : 'danger'}>
                      {f.pctValorHora >= 0 ? '+' : ''}
                      {f.pctValorHora.toFixed(2).replace('.', ',')} %
                    </Badge>
                  ) : (
                    <Badge variant="indigo">Nuevo</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {esBorrador && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button variant="danger" disabled={descartando} onClick={descartar}>
            <XCircle className="h-4 w-4" /> Descartar
          </Button>
          <Button variant="amber" size="lg" disabled={confirmando} onClick={confirmar}>
            <CheckCircle2 className="h-4 w-4" />
            {confirmando ? 'Aplicando escala...' : 'Confirmar y activar nueva escala'}
          </Button>
        </div>
      )}
    </PaginaAnimada>
  );
}
