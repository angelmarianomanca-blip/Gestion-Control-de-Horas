import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 border px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.14em]',
  {
    variants: {
      variant: {
        default: 'border-[var(--border-hairline)] text-[var(--ink-secondary)]',
        amber: 'border-[var(--border-amber)] bg-[var(--amber-soft)] text-[var(--amber-glow)]',
        emerald: 'border-[#5ca684]/50 bg-[#5ca684]/15 text-[#8ad1af]',
        indigo: 'border-[#8c7db8]/50 bg-[#8c7db8]/15 text-[#beb2e3]',
        teal: 'border-[#5f949b]/50 bg-[#5f949b]/15 text-[#94c7ce]',
        danger: 'border-[#c9645b]/50 bg-[#c9645b]/15 text-[#e8968f]',
        white: 'border-[var(--stark-white)] bg-[var(--stark-white)] text-[var(--ink-dark)]'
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
