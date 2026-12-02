'use client';

import React, { useEffect, useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function ModalInstalarApp({
  open,
  onOpenChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (ev: Event) => {
      ev.preventDefault();
      setDeferred(ev as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const instalarNativo = async () => {
    if (!deferred) {
      toast.info('Usá el menú de tu navegador → "Agregar a pantalla principal".');
      return;
    }
    await deferred.prompt();
    const res = await deferred.userChoice;
    setDeferred(null);
    if (res.outcome === 'accepted') {
      toast.success('¡App SIGCH instalada en tu dispositivo!');
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent titulo="App SIGCH e Ícono" subtitulo="PWA Instalable · Celular & Escritorio">
        <div className="mb-5 grid grid-cols-1 items-center gap-5 border border-[var(--border-hairline)] bg-[var(--bg-deep)] p-4 sm:grid-cols-[116px_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-512.png"
            alt="Ícono oficial SIGCH"
            className="mx-auto h-28 w-28 rounded-3xl border border-[var(--border-amber)] object-cover shadow-xl"
          />
          <div>
            <span className="micro-label text-[var(--amber-glow)]">Ícono Oficial SIGCH</span>
            <h4 className="font-editorial mt-1 text-2xl font-normal uppercase tracking-[0.06em]">
              Listo para tu celular
            </h4>
            <p className="mt-1 text-[12.5px] text-[var(--ink-secondary)]">
              Instalalo como aplicación nativa en Android o iPhone (modo standalone con caché offline del último tablero) o descargá el ícono oficial en HD.
            </p>
            <div className="mt-3">
              {deferred ? (
                <Button variant="amber" size="sm" onClick={instalarNativo}>
                  <Smartphone className="h-3.5 w-3.5" /> Instalar App ahora
                </Button>
              ) : (
                <Badge variant="teal">Compatible con Android (Chrome) e iPhone (Safari)</Badge>
              )}
            </div>
          </div>
        </div>

        <div className="mb-5">
          <span className="micro-label mb-2.5 block">Descargar Ícono de la App</span>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="primary" size="sm">
              <a href="/icons/icon-512.png" download="SIGCH-icono-512x512.png">
                <Download className="h-3.5 w-3.5" /> PNG 512×512 (HD)
              </a>
            </Button>
            <Button asChild variant="default" size="sm">
              <a href="/icons/icon-192.png" download="SIGCH-icono-192x192.png">
                <Download className="h-3.5 w-3.5" /> PNG 192×192
              </a>
            </Button>
            <Button asChild variant="default" size="sm">
              <a href="/icons/apple-touch-icon.png" download="SIGCH-icono-iOS-180x180.png">
                <Download className="h-3.5 w-3.5" /> PNG 180×180 (iOS)
              </a>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <a href="/icons/icon-sigch.svg" download="SIGCH-icono-vector.svg">
                <Download className="h-3.5 w-3.5" /> SVG Vector
              </a>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-deep)] p-3.5">
            <span className="micro-label text-[var(--amber-glow)]">Android (Chrome / Edge)</span>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-[12px] text-[var(--ink-secondary)]">
              <li>Abrí SIGCH en Chrome desde tu celular.</li>
              <li>Tocá el menú <strong>⋮</strong> arriba a la derecha.</li>
              <li>Elegí <strong>«Instalar aplicación»</strong>.</li>
            </ol>
          </div>
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-deep)] p-3.5">
            <span className="micro-label text-[var(--amber-glow)]">iPhone / iPad (Safari)</span>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-[12px] text-[var(--ink-secondary)]">
              <li>Abrí SIGCH en Safari.</li>
              <li>Tocá <strong>Compartir</strong> (cuadrado con flecha).</li>
              <li>Elegí <strong>«Agregar a inicio»</strong>.</li>
            </ol>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
