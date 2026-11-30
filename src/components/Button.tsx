import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/cx';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'danger-outline' | 'ghost' | 'link' | 'danger-link';
export type ButtonSize = 'lg' | 'md' | 'sm';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover active:bg-primary-ink disabled:bg-ink-3/40',
  secondary: 'border-2 border-ink bg-surface text-ink hover:bg-subtle disabled:border-line-strong disabled:text-ink-3 disabled:bg-surface',
  danger: 'bg-danger text-white hover:bg-danger-hover disabled:opacity-50',
  'danger-outline': 'border-2 border-danger bg-surface text-danger hover:bg-danger-soft disabled:opacity-50',
  ghost: 'text-ink hover:bg-subtle disabled:text-ink-3',
  link: 'text-ink underline decoration-2 underline-offset-4 hover:text-primary disabled:text-ink-3 disabled:no-underline',
  'danger-link': 'text-danger underline decoration-2 underline-offset-4 hover:text-danger-hover',
};

const SIZES: Record<ButtonSize, string> = {
  lg: 'h-14 w-full rounded-2xl px-5 text-[17px]',
  md: 'h-11 rounded-xl px-4 text-[15px]',
  sm: 'h-9 rounded-lg px-3 text-sm',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
}

export function Button({ variant = 'primary', size = 'lg', icon, className, children, type = 'button', ...rest }: ButtonProps) {
  const isLink = variant === 'link' || variant === 'danger-link';
  return (
    <button
      type={type}
      className={cx(
        'inline-flex shrink-0 select-none items-center justify-center gap-2 font-bold transition-colors disabled:cursor-not-allowed',
        VARIANTS[variant],
        isLink ? cx('h-11 px-2 text-base', size === 'lg' && 'w-full') : SIZES[size],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
