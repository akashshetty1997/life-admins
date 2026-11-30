import { Check, CircleAlert, House, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import type { AvatarColor } from '../types';

/* ---------- Chip: selectable pill (filters, frequency, weekdays, people) ---------- */

export function Chip({
  selected,
  disabled,
  onClick,
  children,
  badge,
  size = 'md',
  title,
}: {
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
  badge?: number;
  size?: 'md' | 'sm';
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={!!selected}
      disabled={disabled}
      onClick={onClick}
      title={title}
      className={cx(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 font-bold transition-colors',
        size === 'md' ? 'h-11 px-4 text-[15px]' : 'h-9 px-3.5 text-sm',
        selected ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:border-ink',
        disabled && 'cursor-not-allowed opacity-40 hover:border-line-strong',
      )}
    >
      {badge != null && (
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-xs font-extrabold text-ink">{badge}</span>
      )}
      {children}
    </button>
  );
}

/* ---------- Tag: small status label ---------- */

export type TagTone = 'neutral' | 'dark' | 'primary' | 'danger' | 'warn';

const TAG_TONES: Record<TagTone, string> = {
  neutral: 'bg-subtle text-ink',
  dark: 'bg-ink text-white',
  primary: 'bg-primary-soft text-primary-ink',
  danger: 'bg-danger-soft text-danger',
  warn: 'bg-warn-soft text-warn',
};

export function Tag({ tone = 'neutral', icon, children }: { tone?: TagTone; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-bold', TAG_TONES[tone])}>
      {icon}
      {children}
    </span>
  );
}

/* ---------- Avatar ---------- */

const AVATAR_COLORS: Record<AvatarColor, string> = {
  amber: 'bg-[#fbe5bf] text-[#6f4400]',
  sky: 'bg-[#d4e8fb] text-[#0f4672]',
  violet: 'bg-[#e5dcfb] text-[#44267f]',
  rose: 'bg-[#fbdbe2] text-[#801b36]',
  teal: 'bg-[#cfeee7] text-[#0b5447]',
  lime: 'bg-[#e2f2c6] text-[#38540b]',
};

const AVATAR_SIZES = { xs: 'size-7 text-xs', sm: 'size-9 text-sm', md: 'size-12 text-base', lg: 'size-16 text-xl' };

export function Avatar({
  user,
  size = 'md',
  solid,
  children,
}: {
  user?: { name: string; color: AvatarColor } | null;
  size?: keyof typeof AVATAR_SIZES;
  solid?: boolean;
  children?: ReactNode;
}) {
  return (
    <span
      aria-hidden
      className={cx(
        'grid shrink-0 place-items-center rounded-full font-extrabold',
        AVATAR_SIZES[size],
        solid ? 'bg-ink text-white' : user ? AVATAR_COLORS[user.color] : 'bg-subtle text-ink',
      )}
    >
      {children ?? user?.name.charAt(0).toUpperCase()}
    </span>
  );
}

/* ---------- Notice: inline message box ---------- */

const NOTICE_TONES = {
  info: { cls: 'bg-subtle text-ink', icon: <Info size={18} /> },
  primary: { cls: 'bg-primary-soft text-primary-ink', icon: <Check size={18} /> },
  warn: { cls: 'bg-warn-soft text-warn', icon: <TriangleAlert size={18} /> },
  danger: { cls: 'bg-danger-soft text-danger', icon: <CircleAlert size={18} /> },
};

export function InlineNotice({
  tone = 'info',
  children,
  action,
  icon,
}: {
  tone?: keyof typeof NOTICE_TONES;
  children: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  const t = NOTICE_TONES[tone];
  return (
    <div role={tone === 'danger' ? 'alert' : undefined} className={cx('flex items-start gap-3 rounded-2xl px-4 py-3 text-[15px] font-medium', t.cls)}>
      <span className="mt-0.5 shrink-0">{icon ?? t.icon}</span>
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ---------- Small pieces ---------- */

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 mt-7 flex items-center justify-between gap-3">
      <h2 className="text-lg font-extrabold">{children}</h2>
      {right}
    </div>
  );
}

export function Logo({ size = 'lg' }: { size?: 'lg' | 'sm' }) {
  return (
    <span
      className={cx(
        'grid place-items-center bg-primary text-white',
        size === 'lg' ? 'size-20 rounded-[26px]' : 'size-10 rounded-xl',
      )}
    >
      <House size={size === 'lg' ? 38 : 20} strokeWidth={2.4} />
    </span>
  );
}

export function StatusHero({
  icon,
  tone = 'neutral',
  title,
  subtitle,
}: {
  icon: ReactNode;
  tone?: 'neutral' | 'primary' | 'danger' | 'warn';
  title: string;
  subtitle?: ReactNode;
}) {
  const ring = {
    neutral: 'border-2 border-ink text-ink',
    primary: 'bg-primary-soft text-primary',
    danger: 'bg-danger-soft text-danger',
    warn: 'bg-warn-soft text-warn',
  }[tone];
  return (
    <div className="flex flex-col items-center pt-6 pb-2 text-center">
      <span className={cx('grid size-24 place-items-center rounded-full', ring)}>{icon}</span>
      <h2 className="mt-5 text-[26px] font-extrabold leading-tight">{title}</h2>
      {subtitle && <p className="mt-1.5 text-[15px] text-ink-2">{subtitle}</p>}
    </div>
  );
}

/** Two-column summary used throughout the swap flow ("Sweep kitchen, Tue | goes to Skandhan"). */
export function SummaryBox({ rows, label }: { rows: { left: ReactNode; right: ReactNode }[]; label?: string }) {
  return (
    <div className="rounded-2xl border-2 border-ink/85 px-4">
      {label && <p className="pt-3 text-sm text-ink-2">{label}</p>}
      {rows.map((r, i) => (
        <div key={i} className={cx('flex items-center justify-between gap-3 py-3.5', i > 0 && 'border-t border-line')}>
          <span className="font-bold">{r.left}</span>
          <span className="text-right text-ink-2">{r.right}</span>
        </div>
      ))}
    </div>
  );
}

export function Quote({ by, children }: { by?: string; children: ReactNode }) {
  return (
    <figure className="rounded-2xl bg-subtle px-4 py-3">
      {by && <figcaption className="mb-0.5 text-sm font-semibold text-ink-2">{by}</figcaption>}
      <blockquote className="text-[16px]">“{children}”</blockquote>
    </figure>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-line-strong px-6 py-8 text-center">
      <span className="text-ink-3">{icon}</span>
      <p className="mt-3 font-bold">{title}</p>
      {body && <p className="mt-1 text-sm text-ink-2">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Checkbox({ checked, onChange, disabled, label }: { checked: boolean; onChange?: () => void; disabled?: boolean; label: string }) {
  return (
    <label className={cx('flex items-center gap-4 py-2.5 text-[17px]', disabled ? 'cursor-default' : 'cursor-pointer')}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={onChange} disabled={disabled} />
      <span
        className={cx(
          'grid size-8 shrink-0 place-items-center rounded-lg border-2 transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-primary/30',
          checked ? 'border-primary bg-primary text-white' : 'border-ink/70 bg-surface',
          disabled && !checked && 'border-line-strong',
        )}
      >
        {checked && <Check size={18} strokeWidth={3} />}
      </span>
      <span className={cx(checked && 'text-ink-2 line-through decoration-ink-3')}>{label}</span>
    </label>
  );
}
