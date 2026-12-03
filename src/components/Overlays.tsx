import { Check, CircleAlert, House, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import { cx } from '../lib/cx';
import { useApp } from '../store/app';
import { useUI } from '../store/ui';
import { Button } from './Button';

export function Portal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
}

/**
 * Confirmation pop-up. tone="primary" (green) for adding/saving, tone="danger" (red) for
 * destructive actions. Same layout everywhere so the colour carries the meaning.
 */
export function ConfirmDialog({
  open,
  tone = 'primary',
  icon,
  title,
  body,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  tone?: 'primary' | 'danger';
  icon?: ReactNode;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}) {
  const id = useId();
  useEscape(open, onCancel);
  if (!open) return null;
  const danger = tone === 'danger';
  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex animate-fade-in items-center justify-center bg-ink/50 p-6" onClick={onCancel}>
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={`${id}-t`}
          onClick={(e) => e.stopPropagation()}
          className={cx('w-full max-w-md animate-pop-in rounded-3xl border-t-[6px] bg-surface p-6 shadow-2xl', danger ? 'border-danger' : 'border-primary')}
        >
          <span className={cx('mb-4 grid size-12 place-items-center rounded-full', danger ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary')}>
            {icon ?? (danger ? <Trash2 size={22} /> : <Plus size={24} />)}
          </span>
          <h2 id={`${id}-t`} className="text-xl font-extrabold leading-snug">
            {title}
          </h2>
          {body && <div className="mt-2 text-[15px] text-ink-2">{body}</div>}
          {children}
          <div className="mt-6 flex gap-3">
            <Button variant="secondary" size="md" className="flex-1" onClick={onCancel}>
              {cancelLabel}
            </Button>
            <Button variant={danger ? 'danger' : 'primary'} size="md" className="flex-1" onClick={onConfirm} autoFocus>
              {confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </Portal>
  );
}

/**
 * Bottom sheet / dialog. Pass `tone` when the sheet confirms an action so it follows the same
 * colour rule as ConfirmDialog: green bar + icon for accept/add, red for decline/destructive.
 */
export function Sheet({
  open,
  onClose,
  title,
  tone,
  icon,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  tone?: 'primary' | 'danger';
  icon?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <Portal>
      {/* Bottom sheet on phones, centred dialog on larger screens. */}
      <div className="fixed inset-0 z-50 flex animate-fade-in flex-col justify-end bg-ink/50 md:items-center md:justify-center md:p-6" onClick={onClose}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? `${id}-t` : undefined}
          onClick={(e) => e.stopPropagation()}
          className={cx(
            'relative max-h-[88dvh] w-full animate-sheet-up overflow-y-auto rounded-t-[28px] bg-surface px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl md:max-w-lg md:animate-pop-in md:rounded-3xl md:px-7 md:pt-7 md:pb-7',
            tone && 'border-t-[6px]',
            tone === 'danger' ? 'border-danger' : tone === 'primary' && 'border-primary',
          )}
        >
          <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line-strong md:hidden" />
          <button type="button" aria-label="Close" onClick={onClose} className="absolute top-5 right-5 hidden size-9 place-items-center rounded-full text-ink-2 hover:bg-subtle md:grid">
            <X size={20} />
          </button>
          {tone && (
            <span className={cx('mb-3 grid size-12 place-items-center rounded-full', tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary')}>
              {icon ?? (tone === 'danger' ? <X size={24} /> : <Check size={24} strokeWidth={3} />)}
            </span>
          )}
          {title && (
            <h2 id={`${id}-t`} className="mb-3 pr-10 text-xl font-extrabold">
              {title}
            </h2>
          )}
          {children}
        </div>
      </div>
    </Portal>
  );
}

/** Simulated push notification plus toasts, stacked at the top of the phone. */
export function TopStack() {
  const { toasts, dismissToast, banner, hideBanner } = useUI();
  const me = useApp((s) => s.currentUserId);
  const navigate = useNavigate();
  const showBanner = banner && banner.userId === me;
  if (!showBanner && toasts.length === 0) return null;
  return (
    <Portal>
      <div className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex flex-col gap-2 md:inset-x-auto md:top-6 md:right-6 md:w-[380px]" aria-live="polite">
        {showBanner && (
          <div className="pointer-events-auto flex animate-drop-in items-start gap-3 rounded-[22px] border border-line bg-surface/95 p-3.5 shadow-xl backdrop-blur">
            <button
              type="button"
              className="flex min-w-0 flex-1 items-start gap-3 text-left"
              onClick={() => {
                hideBanner();
                navigate(`/swap/${banner.requestId}`);
              }}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-white">
                <House size={20} strokeWidth={2.4} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex justify-between text-[13px] text-ink-2">
                  <span>Life Admins</span>
                  <span>now</span>
                </span>
                <span className="block font-extrabold leading-snug">{banner.title}</span>
                <span className="block truncate text-sm text-ink-2">{banner.body}</span>
              </span>
            </button>
            <button type="button" aria-label="Dismiss notification" onClick={hideBanner} className="grid size-7 place-items-center rounded-full text-ink-3 hover:bg-subtle">
              <X size={16} />
            </button>
          </div>
        )}
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cx(
              'pointer-events-auto flex animate-drop-in items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold text-white shadow-lg',
              t.tone === 'danger' ? 'bg-danger' : 'bg-ink',
            )}
          >
            {t.tone === 'danger' ? <CircleAlert size={18} /> : <Check size={18} className="text-[#8fe0bf]" />}
            <span className="flex-1">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="font-extrabold text-[#8fe0bf] underline underline-offset-2"
                onClick={() => {
                  t.action!.run();
                  dismissToast(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </Portal>
  );
}
