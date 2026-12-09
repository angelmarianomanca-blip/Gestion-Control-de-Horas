'use client';

import React from 'react';
import { CheckCircle2, Download, Laptop, Share, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { usePwaInstall } from './usePwaInstall';

export function ModalInstalarApp({
  open,
  onOpenChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { esAppInstalada, puedeInstalarNativo, plataforma, instalarNativo } = usePwaInstall();

  const handleInstalar = async () => {
    const res = await instalarNativo();
    if (res === 'accepted') {
      toast.success('¡Aplicación SIGCH instalada correctamente!');
      onOpenChange(false);
    } else if (res === 'unavailable') {
      toast.info('Seguí los pasos de tu dispositivo para instalar la app en 5 segundos.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        titulo="Instalar SIGCH"
        subtitulo="Aplicación para celular y computadora"
      >
        {esAppInstalada ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-[var(--bg-deep)] p-6 text-center">
            <CheckCircle2 className="h-10 w-10 text-[var(--accent-emerald)]" />
            <p className="text-sm font-medium text-[var(--ink-primary)]">
              Ya estás usando la aplicación instalada.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Bloque principal de instalación */}
            <div className="flex flex-col items-center gap-4 rounded-2xl bg-[var(--bg-deep)] p-5 text-center sm:flex-row sm:text-left">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192.png"
                alt="SIGCH"
                className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-lg ring-1 ring-[var(--border-amber)]"
              />
              <div className="flex-1">
                <h4 className="font-editorial text-2xl font-normal uppercase tracking-[0.04em]">
                  Abrila directo desde tu inicio
                </h4>
                <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                  Instalá SIGCH en tu celular o computadora para abrirla en pantalla completa, sin barras del navegador y con acceso instantáneo.
                </p>

                {puedeInstalarNativo ? (
                  <div className="mt-4">
                    <Button variant="amber" size="lg" onClick={handleInstalar}>
                      <Download className="h-4 w-4" />
                      {plataforma === 'desktop'
                        ? 'Instalar en esta computadora'
                        : 'Instalar en este celular'}
                    </Button>
                  </div>
                ) : (
                  <p className="mt-3 text-[12px] font-medium text-[var(--amber-glow)]">
                    {plataforma === 'ios'
                      ? 'En iPhone/iPad se instala desde el botón Compartir de Safari.'
                      : 'Si no aparece el botón automático, usá la opción de instalar en la barra de tu navegador.'}
                  </p>
                )}
              </div>
            </div>

            {/* Guías claras por dispositivo */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-[var(--bg-deep)] p-4">
                <div className="mb-2 flex items-center gap-2 text-[var(--amber-glow)]">
                  <Smartphone className="h-4 w-4" />
                  <span className="micro-label text-[var(--amber-glow)]">Android</span>
                </div>
                <ol className="list-decimal space-y-1.5 pl-4 text-[12px] text-[var(--ink-secondary)]">
                  <li>Abrí esta web en <strong>Chrome</strong> o <strong>Edge</strong>.</li>
                  <li>Tocá el menú <strong>⋮</strong> arriba a la derecha.</li>
                  <li>Elegí <strong>«Instalar aplicación»</strong>.</li>
                </ol>
              </div>

              <div className="rounded-2xl bg-[var(--bg-deep)] p-4">
                <div className="mb-2 flex items-center gap-2 text-[var(--amber-glow)]">
                  <Share className="h-4 w-4" />
                  <span className="micro-label text-[var(--amber-glow)]">iPhone / iPad</span>
                </div>
                <ol className="list-decimal space-y-1.5 pl-4 text-[12px] text-[var(--ink-secondary)]">
                  <li>Abrí esta web en <strong>Safari</strong>.</li>
                  <li>Tocá <strong>Compartir</strong> (cuadrado con flecha).</li>
                  <li>Elegí <strong>«Agregar a inicio»</strong>.</li>
                </ol>
              </div>

              <div className="rounded-2xl bg-[var(--bg-deep)] p-4">
                <div className="mb-2 flex items-center gap-2 text-[var(--amber-glow)]">
                  <Laptop className="h-4 w-4" />
                  <span className="micro-label text-[var(--amber-glow)]">Computadora</span>
                </div>
                <ol className="list-decimal space-y-1.5 pl-4 text-[12px] text-[var(--ink-secondary)]">
                  <li>Abrí en <strong>Chrome</strong> o <strong>Edge</strong>.</li>
                  <li>Tocá el ícono de <strong>instalar (⊕)</strong> en la barra de dirección.</li>
                  <li>Confirmá <strong>«Instalar»</strong>.</li>
                </ol>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
