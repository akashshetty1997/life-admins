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
    <header className="flex min-h-16 items-center gap-2 px-3 pt-3 pb-1 md:min-h-20 md:px-6 md:pt-6">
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
      {title && <h1 className="min-w-0 flex-1 truncate text-[24px] font-extrabold leading-tight md:text-[30px]">{title}</h1>}
      {right && <div className="ml-auto flex shrink-0 items-center gap-2 pr-2">{right}</div>}
    </header>
  );
}

const WIDTHS = { narrow: 'max-w-2xl', wide: 'max-w-6xl' };

/**
 * Standard page: sticky top bar, content in a centred column, and an optional action bar that
 * sticks to the bottom (above the phone tab bar via --tabbar-h).
 */
export function Screen({
  top,
  children,
  footer,
  width = 'narrow',
  className,
  footerClassName,
}: {
  top?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: keyof typeof WIDTHS;
  className?: string;
  footerClassName?: string;
}) {
  const max = WIDTHS[width];
  return (
    <div className="flex min-h-[calc(100dvh-var(--tabbar-h,0px))] flex-col">
      {top && (
        <div className="sticky top-0 z-20 bg-surface/90 backdrop-blur">
          <div className={cx('mx-auto w-full', max)}>{top}</div>
        </div>
      )}
      <main className={cx('mx-auto w-full flex-1 px-5 pb-8 md:px-8', max, className)}>{children}</main>
      {footer && (
        <footer className={cx('sticky bottom-[var(--tabbar-h,0px)] z-20 border-t border-line bg-surface/95 backdrop-blur', footerClassName)}>
          <div
            className={cx(
              'mx-auto w-full space-y-2 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]',
              'md:flex md:flex-wrap md:items-center md:gap-3 md:space-y-0 md:px-8 md:py-4 md:[&>button]:w-auto md:[&>button]:min-w-48',
              max,
            )}
          >
            {footer}
          </div>
        </footer>
      )}
    </div>
  );
}

export function FooterHint({ children }: { children: ReactNode }) {
  return <p className="pb-1 text-[15px] text-ink-2 md:basis-full md:pb-0">{children}</p>;
}
