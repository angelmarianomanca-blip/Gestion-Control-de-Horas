'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { SelectNative } from '@/components/ui/input';
import { PaginaAnimada } from '@/components/ui/motion';
import { EncabezadoPagina } from '@/components/compartidos/EncabezadoPagina';
import { Paginador } from '@/components/compartidos/Estados';
import { formatearFechaHora } from '@/lib/formato';

interface RegistroAuditoria {
  id: number;
  usuarioId: number | null;
  usuarioNombre: string | null;
  usuarioEmail: string | null;
  entidad: string;
  entidadId: number;
  accion: string;
  antes: unknown;
  despues: unknown;
  createdAt: string;
}

export function AuditoriaCliente({
  registros,
  entidadActiva,
  page,
  pageSize,
  total
}: {
  registros: RegistroAuditoria[];
  entidadActiva: string;
  page: number;
  pageSize: number;
  total: number;
}) {
  const router = useRouter();
  const [detalle, setDetalle] = useState<RegistroAuditoria | null>(null);

  const cambiarFiltro = (ent: string) => {
    router.push(`/usuarios/auditoria?entidad=${encodeURIComponent(ent)}&page=1`);
  };

  return (
    <PaginaAnimada className="space-y-5">
      <EncabezadoPagina
        kicker="Trazabilidad inmutable · Solo Admin"
        titulo="Registro de Auditoría"
        descripcion="Cada operación relevante registra actor, entidad, acción y estado Antes / Después en la misma transacción."
        acciones={
          <Button asChild variant="banner">
            <Link href="/usuarios">
              <ArrowLeft className="h-3.5 w-3.5" /> Volver a usuarios
            </Link>
          </Button>
        }
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <SelectNative
          className="w-auto min-w-[200px]"
          value={entidadActiva}
          onChange={(e) => cambiarFiltro(e.target.value)}
        >
          <option value="todos">Todas las entidades</option>
          <option value="usuario">Usuarios</option>
          <option value="perfil">Perfiles</option>
          <option value="jornada">Jornadas</option>
          <option value="liquidacion">Liquidaciones</option>
          <option value="escala">Escalas salariales</option>
          <option value="feriado">Feriados</option>
          <option value="importacion">Importaciones PDF</option>
        </SelectNative>
        <span className="micro-label">{total} eventos registrados</span>
      </Card>

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[680px] border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-deep)] text-[9.5px] uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
              <th className="px-4 py-3">Fecha / Hora</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Entidad</th>
              <th className="px-4 py-3">Acción</th>
              <th className="px-4 py-3 text-right">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {registros.map((r) => (
              <tr key={r.id} className="hover:bg-[var(--bg-elevated)]/65">
                <td className="font-mono-num px-4 py-3 text-xs text-[var(--ink-secondary)]">
                  {formatearFechaHora(r.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <div>{r.usuarioNombre || 'Sistema'}</div>
                  <div className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                    {r.usuarioEmail || '—'}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="teal">
                    {r.entidad} #{r.entidadId}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="amber">{r.accion}</Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <Button size="sm" variant="ghost" onClick={() => setDetalle(r)}>
                    <Eye className="h-3.5 w-3.5" /> Ver diff
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Paginador
        page={page}
        pageSize={pageSize}
        total={total}
        onCambiarPagina={(p) =>
          router.push(`/usuarios/auditoria?entidad=${encodeURIComponent(entidadActiva)}&page=${p}`)
        }
      />

      <Dialog open={Boolean(detalle)} onOpenChange={(v) => !v && setDetalle(null)}>
        <DialogContent
          grande
          titulo={detalle ? `${detalle.entidad} #${detalle.entidadId} · ${detalle.accion}` : ''}
          subtitulo="Estado Antes vs. Después"
        >
          {detalle && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <span className="micro-label mb-2 block text-[var(--ink-secondary)]">Antes</span>
                <pre className="max-h-[360px] overflow-auto border border-[var(--border-hairline)] bg-[var(--bg-deep)] p-3 font-mono-num text-[11.5px] text-[var(--ink-secondary)]">
                  {JSON.stringify(detalle.antes, null, 2)}
                </pre>
              </div>
              <div>
                <span className="micro-label mb-2 block text-[var(--amber-glow)]">Después</span>
                <pre className="max-h-[360px] overflow-auto border border-[var(--border-amber)] bg-[var(--bg-deep)] p-3 font-mono-num text-[11.5px] text-[var(--ink-primary)]">
                  {JSON.stringify(detalle.despues, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PaginaAnimada>
  );
}
