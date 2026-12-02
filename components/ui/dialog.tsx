'use client';

import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className,
  children,
  titulo,
  subtitulo,
  grande = false
}: {
  className?: string;
  children: React.ReactNode;
  titulo: string;
  subtitulo?: string;
  grande?: boolean;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#080d0f]/80 backdrop-blur-sm animate-in fade-in duration-200" />
      <DialogPrimitive.Content
        className={cn(
          'fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-20px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl',
          grande ? 'max-w-4xl' : 'max-w-2xl',
          className
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6">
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
        <div className="p-5 sm:p-6">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
