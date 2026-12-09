import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]',
  {
    variants: {
      variant: {
        default: 'bg-[var(--bg-elevated)] text-[var(--ink-secondary)]',
        amber: 'bg-[var(--amber-soft)] text-[var(--amber-glow)]',
        emerald: 'bg-[var(--emerald-ok)]/15 text-[var(--accent-emerald)]',
        indigo: 'bg-[var(--indigo-noct)]/15 text-[var(--accent-indigo)]',
        teal: 'bg-[var(--teal-accent)]/15 text-[var(--accent-teal)]',
        danger: 'bg-[var(--danger)]/15 text-[var(--accent-danger)]',
        white: 'bg-[var(--ink-primary)] text-[var(--bg-surface)]'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
);

export function Badge({
  className,
  variant,
  children
}: VariantProps<typeof badgeVariants> & {
  className?: string;
  children: React.ReactNode;
}) {
  return <span className={cn(badgeVariants({ variant }), className)}>{children}</span>;
}
