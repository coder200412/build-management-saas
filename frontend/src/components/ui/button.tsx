import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[linear-gradient(135deg,#188877,#1f9d6e)] text-white shadow-lg shadow-emerald-900/15 hover:-translate-y-0.5 hover:shadow-xl',
  secondary:
    'border border-slate-200 bg-white/85 text-slate-700 hover:border-canvas-300 hover:bg-canvas-50',
  ghost:
    'bg-transparent text-slate-600 hover:bg-white/70 hover:text-slate-900',
  danger:
    'bg-rose-600 text-white shadow-lg shadow-rose-900/10 hover:-translate-y-0.5 hover:bg-rose-700',
};

export function Button({
  children,
  className,
  type = 'button',
  variant = 'primary',
  ...props
}: PropsWithChildren<ButtonProps>) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-2xl px-4 py-2.5 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-60',
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
