'use client';

import React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium uppercase tracking-[0.18em] transition-all duration-200 cursor-pointer disabled:pointer-events-none disabled:opacity-40 active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'border border-[var(--border-strong)] bg-transparent text-[var(--ink-primary)] hover:bg-[var(--stark-white)] hover:text-[var(--ink-dark)] hover:border-[var(--stark-white)]',
        primary:
          'border border-[var(--stark-white)] bg-[var(--stark-white)] text-[var(--ink-dark)] font-semibold hover:bg-[var(--amber-glow)] hover:border-[var(--amber-glow)]',
        amber:
          'border border-[var(--amber-glow)] bg-[var(--amber-glow)] text-[var(--ink-dark)] font-semibold hover:bg-[#ecc37c] hover:border-[#ecc37c]',
        ghost:
          'border border-[var(--border-hairline)] bg-transparent text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]',
        danger:
          'border border-[#c9645b]/60 bg-transparent text-[#e49088] hover:bg-[#c9645b] hover:text-[#f4f5f2] hover:border-[#c9645b]',
        editorial:
          'border border-[#f4f5f2]/65 bg-transparent text-[#f4f5f2] tracking-[0.24em] hover:bg-[#f7f7f4] hover:text-[#10181a] hover:border-[#f7f7f4]'
      },
      size: {
        sm: 'min-h-[36px] px-3 py-1.5 text-[9.5px]',
        md: 'min-h-[42px] px-4 py-2 text-[10px]',
        lg: 'min-h-[48px] px-7 py-3 text-[10.5px]',
        icon: 'h-9 w-9 p-0 text-sm'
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
