'use client';

import React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium uppercase tracking-[0.14em] transition-all duration-200 cursor-pointer disabled:pointer-events-none disabled:opacity-40 active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--bg-elevated)] text-[var(--ink-primary)] ring-1 ring-[var(--border-hairline)] hover:bg-[var(--ink-primary)] hover:text-[var(--bg-surface)]',
        primary:
          'bg-[var(--ink-primary)] text-[var(--bg-surface)] font-semibold shadow-sm hover:opacity-90',
        amber:
          'bg-[#e0b063] text-[#10181a] font-semibold shadow-sm hover:bg-[#ecc37c]',
        ghost:
          'bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)]',
        danger:
          'bg-[var(--danger)]/12 text-[var(--accent-danger)] hover:bg-[var(--danger)] hover:text-white',
        editorial:
          'rounded-full border border-white/40 bg-white/10 text-white backdrop-blur-sm tracking-[0.18em] hover:bg-white hover:text-[#10181a] hover:border-white',
        banner:
          'bg-white/14 text-[#f4f5f2] backdrop-blur-sm ring-1 ring-white/25 hover:bg-white hover:text-[#10181a]'
      },
      size: {
        sm: 'min-h-[36px] px-3.5 py-1.5 text-[10px]',
        md: 'min-h-[42px] px-4.5 py-2 text-[10.5px]',
        lg: 'min-h-[48px] px-7 py-3 text-[11px]',
        icon: 'h-9 w-9 p-0 text-sm rounded-full'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'md'
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
