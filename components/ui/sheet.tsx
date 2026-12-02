'use client';

import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

/**
 * Panel lateral derecho en PC y Bottom Sheet nativo en celular (≤ 768px, Sección 4 y 8).
 */
export function SheetContent({
  className,
  children,
  titulo,
  subtitulo
}: {
  className?: string;
  children: React.ReactNode;
  titulo: string;
  subtitulo?: string;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#080d0f]/70 backdrop-blur-xs" />
      <DialogPrimitive.Content
        className={cn(
          'fixed z-50 flex flex-col overflow-hidden bg-[var(--bg-surface)] shadow-2xl',
          'inset-x-0 bottom-0 max-h-[88vh] border-t-2 border-[var(--amber-glow)]',
          'md:inset-y-0 md:left-auto md:right-0 md:max-h-screen md:w-full md:max-w-[480px] md:border-l md:border-t-0 md:border-[var(--border-strong)]',
          className
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-5 py-4">
          <div>
            {subtitulo && <p className="micro-label text-[var(--amber-glow)]">{subtitulo}</p>}
            <DialogPrimitive.Title className="font-editorial mt-0.5 text-2xl font-normal uppercase tracking-[0.06em] text-[var(--ink-primary)]">
              {titulo}
            </DialogPrimitive.Title>
          </div>
          <DialogPrimitive.Close
            aria-label="Cerrar"
            className="grid h-9 w-9 shrink-0 place-items-center border border-[var(--border-hairline)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--amber-glow)] hover:text-[var(--amber-glow)]"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
