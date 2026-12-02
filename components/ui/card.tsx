import React from 'react';
import { cn } from '@/lib/utils';

export function Card({
  className,
  children
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-6 transition-colors duration-200',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className,
  children
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h2
      className={cn(
        'font-editorial text-lg sm:text-[21px] font-normal uppercase tracking-[0.06em] text-[var(--ink-primary)]',
        className
      )}
    >
      {children}
    </h2>
  );
}

export function CardContent({
  className,
  children
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn(className)}>{children}</div>;
}
