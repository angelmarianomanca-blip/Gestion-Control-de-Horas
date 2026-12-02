import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Primitivas de maquetación propias (Sección 10.6).
 * Las páginas (page.tsx) usan únicamente estas primitivas, componentes shadcn/ui y del dominio.
 */

interface PropsBase {
  children?: React.ReactNode;
  className?: string;
}

export function Contenedor({ children, className }: PropsBase) {
  return (
    <div className={cn('mx-auto w-full max-w-[1380px] px-3.5 sm:px-7', className)}>
      {children}
    </div>
  );
}

export function Pila({ children, className }: PropsBase) {
  return <div className={cn('flex flex-col gap-5', className)}>{children}</div>;
}

export function Fila({ children, className }: PropsBase) {
  return <div className={cn('flex flex-wrap items-center gap-3', className)}>{children}</div>;
}

export function Grilla({
  children,
  className,
  columnas = 2
}: PropsBase & { columnas?: 1 | 2 | 3 | 4 }) {
  const colsMap: Record<number, string> = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 lg:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-3',
    4: 'grid-cols-2 lg:grid-cols-4'
  };
  return <div className={cn('grid gap-4', colsMap[columnas], className)}>{children}</div>;
}

export function Titulo({
  children,
  className,
  nivel = 1
}: PropsBase & { nivel?: 1 | 2 | 3 }) {
  if (nivel === 1) {
    return (
      <h1
        className={cn(
          'font-editorial text-3xl sm:text-4xl font-normal uppercase tracking-[0.06em] text-[var(--ink-primary)]',
          className
        )}
      >
        {children}
      </h1>
    );
  }
  if (nivel === 2) {
    return (
      <h2
        className={cn(
          'font-editorial text-xl sm:text-2xl font-normal uppercase tracking-[0.06em] text-[var(--ink-primary)]',
          className
        )}
      >
        {children}
      </h2>
    );
  }
  return (
    <h3
      className={cn(
        'font-editorial text-lg font-normal uppercase tracking-[0.06em] text-[var(--ink-primary)]',
        className
      )}
    >
      {children}
    </h3>
  );
}

export function Texto({
  children,
  className,
  variante = 'cuerpo'
}: PropsBase & { variante?: 'cuerpo' | 'secundario' | 'micro' | 'mono' }) {
  const styles = {
    cuerpo: 'text-[13.5px] text-[var(--ink-primary)]',
    secundario: 'text-[13px] text-[var(--ink-secondary)]',
    micro: 'micro-label',
    mono: 'font-mono-num text-[13px] text-[var(--ink-primary)]'
  };
  return <p className={cn(styles[variante], className)}>{children}</p>;
}
