import React from 'react';
import { cn } from '@/lib/utils';

const baseField =
  'w-full min-h-[44px] rounded-xl bg-[var(--bg-deep)] px-3.5 py-2 text-[13.5px] text-[var(--ink-primary)] ring-1 ring-[var(--border-hairline)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--amber-glow)]/60 disabled:cursor-not-allowed disabled:opacity-50';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(baseField, className)} {...props} />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(baseField, 'min-h-[84px]', className)} {...props} />
));
Textarea.displayName = 'Textarea';

export const SelectNative = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select ref={ref} className={cn(baseField, className)} {...props} />
));
SelectNative.displayName = 'SelectNative';
