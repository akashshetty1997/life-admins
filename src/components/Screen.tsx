import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { cx } from '../lib/cx';

/** Go back in history, or to `fallback` when the page was opened directly. */
export function useGoBack(fallback = '/') {
  const navigate = useNavigate();
  const location = useLocation();
  return () => (location.key === 'default' ? navigate(fallback, { replace: true }) : navigate(-1));
}

export function TopBar({
  title,
  onBack,
  backTo,
  right,
}: {
  title?: ReactNode;
  onBack?: () => void;
  backTo?: string;
  right?: ReactNode;
}) {
  const goBack = useGoBack(backTo);
  const showBack = onBack || backTo !== undefined;
  return (
    <header className="flex min-h-16 items-center gap-2 px-3 pt-3 pb-1">
      {showBack ? (
        <button
          type="button"
          aria-label="Back"
          onClick={onBack ?? goBack}
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-subtle"
        >
          <ChevronLeft size={28} strokeWidth={2.4} />
        </button>
      ) : (
        <span className="w-2" />
      )}
      {title && <h1 className="min-w-0 flex-1 truncate text-[24px] font-extrabold leading-tight">{title}</h1>}
      {right && <div className="ml-auto flex shrink-0 items-center gap-1 pr-2">{right}</div>}
    </header>
  );
}

/**
 * Standard screen: top bar, scrolling body, and a footer pinned to the bottom of the phone frame.
 */
export function Screen({
  top,
  children,
  footer,
  className,
}: {
  top?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div className="flex h-full flex-col bg-surface">
      {top}
      <main className={cx('min-h-0 flex-1 overflow-y-auto px-5 pb-6', className)}>{children}</main>
      {footer && <footer className="space-y-2 bg-surface px-5 pt-3 pb-5 shadow-[0_-1px_0_var(--color-line)]">{footer}</footer>}
    </div>
  );
}

export function FooterHint({ children }: { children: ReactNode }) {
  return <p className="pb-1 text-[15px] text-ink-2">{children}</p>;
}
