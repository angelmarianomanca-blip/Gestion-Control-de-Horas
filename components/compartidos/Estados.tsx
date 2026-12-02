'use client';

import React, { useState } from 'react';
import { AlertTriangle, Inbox } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';

export function EstadoVacio({
  titulo,
  descripcion,
  accion
}: {
  titulo: string;
  descripcion: string;
  accion?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center py-12 text-center">
      <Inbox className="mb-3 h-8 w-8 text-[var(--amber-glow)] opacity-80" />
      <h3 className="font-editorial text-2xl uppercase tracking-[0.06em]">{titulo}</h3>
      <p className="mt-1 max-w-md text-[13px] text-[var(--ink-secondary)]">{descripcion}</p>
      {accion && <div className="mt-5">{accion}</div>}
    </Card>
  );
}

export function EstadoError({
  mensaje,
  onReintentar
}: {
  mensaje: string;
  onReintentar?: () => void;
}) {
  return (
    <Card className="flex flex-col items-center justify-center border-[#c9645b]/50 py-10 text-center">
      <AlertTriangle className="mb-3 h-7 w-7 text-[#e8968f]" />
      <p className="text-[13.5px] text-[#e8968f]">{mensaje}</p>
      {onReintentar && (
        <Button variant="ghost" size="sm" className="mt-4" onClick={onReintentar}>
          Reintentar
        </Button>
      )}
    </Card>
  );
}

export function EsqueletoListado({ filas = 5 }: { filas?: number }) {
  return (
    <Card className="space-y-3">
      {Array.from({ length: filas }).map((_, i) => (
        <div key={i} className="sigch-shimmer h-11 w-full border border-[var(--border-hairline)]" />
      ))}
    </Card>
  );
}

export function InsigniaEstado({ estado }: { estado: string }) {
  switch (estado) {
    case 'cerrada':
    case 'confirmada':
    case 'activo':
      return <Badge variant="emerald">{estado}</Badge>;
    case 'borrador':
      return <Badge variant="amber">Borrador</Badge>;
    case 'anulada':
    case 'descartada':
    case 'inactivo':
      return <Badge variant="danger">{estado}</Badge>;
    case 'pdf_ia':
      return <Badge variant="indigo">PDF IA</Badge>;
    default:
      return <Badge variant="teal">{estado}</Badge>;
  }
}

export function CampoFormulario({
  label,
  error,
  hint,
  children,
  className
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
      <label className="text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--ink-secondary)]">
        {label}
      </label>
      {children}
      {hint && !error && <span className="text-[11px] text-[var(--ink-muted)]">{hint}</span>}
      {error && <span className="text-[11.5px] text-[#e8968f]">{error}</span>}
    </div>
  );
}

export function Paginador({
  page,
  pageSize,
  total,
  onCambiarPagina
}: {
  page: number;
  pageSize: number;
  total: number;
  onCambiarPagina: (nuevaPagina: number) => void;
}) {
  const totalPaginas = Math.max(1, Math.ceil(total / pageSize));
  if (totalPaginas <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
      <span className="micro-label">
        Página {page} de {totalPaginas} · {total} registros
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={page <= 1}
          onClick={() => onCambiarPagina(page - 1)}
        >
          ← Anterior
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={page >= totalPaginas}
          onClick={() => onCambiarPagina(page + 1)}
        >
          Siguiente →
        </Button>
      </div>
    </div>
  );
}

export function DialogoConfirmacion({
  open,
  onOpenChange,
  titulo,
  mensaje,
  confirmarTexto = 'Confirmar',
  peligro = false,
  pedirMotivo = false,
  cargando = false,
  onConfirmar
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titulo: string;
  mensaje: string;
  confirmarTexto?: string;
  peligro?: boolean;
  pedirMotivo?: boolean;
  cargando?: boolean;
  onConfirmar: (motivo?: string) => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState('');

  const handleConfirm = () => {
    if (pedirMotivo) {
      const limpio = motivo.trim();
      if (limpio.length < 5) {
        setErrorMotivo('Ingresá un motivo de al menos 5 caracteres.');
        return;
      }
      setErrorMotivo('');
      onConfirmar(limpio);
      return;
    }
    onConfirmar();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent titulo={titulo} subtitulo="Confirmación de acción">
        <p className="text-[13.5px] text-[var(--ink-secondary)]">{mensaje}</p>
        {pedirMotivo && (
          <div className="mt-4">
            <CampoFormulario label="Motivo obligatorio *" error={errorMotivo}>
              <Textarea
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Indicá el motivo de la anulación..."
              />
            </CampoFormulario>
          </div>
        )}
        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={cargando}>
            Cancelar
          </Button>
          <Button
            variant={peligro ? 'danger' : 'amber'}
            onClick={handleConfirm}
            disabled={cargando}
          >
            {cargando ? 'Procesando...' : confirmarTexto}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
