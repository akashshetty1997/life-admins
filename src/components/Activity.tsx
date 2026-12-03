import { ArrowLeftRight, Check, ChevronRight, Lightbulb } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import { relativeLabel, shortDate } from '../lib/dates';
import type { Occurrence, SwapRequest, User } from '../types';
import { ANYONE } from '../types';
import { Avatar, Tag } from './Basics';

type NameOf = (id: string) => string;

/** "Swapped with Akash" / "Covering for Ratan", from the point of view of `me`. */
export function viaText(o: Occurrence, me: string, nameOf: NameOf): string | null {
  if (!o.via) return null;
  const other = o.via.with === me ? 'you' : nameOf(o.via.with);
  return o.via.kind === 'swap' ? `Swapped with ${other}` : `Covering for ${other}`;
}

/** Card for one of *your* activities, with the Swap action right on it. */
export function ActivityCard({
  occ,
  me,
  today,
  nameOf,
  outgoing,
  incoming,
  onOpen,
  onSwap,
  highlightSwap,
}: {
  occ: Occurrence;
  me: string;
  today: string;
  nameOf: NameOf;
  outgoing?: SwapRequest;
  incoming?: SwapRequest;
  onOpen: () => void;
  onSwap?: () => void;
  highlightSwap?: boolean;
}) {
  const rel = relativeLabel(occ.date, today);
  const overdue = !occ.done && occ.date < today;
  const via = viaText(occ, me, nameOf);
  const canSwap = !occ.done && occ.date >= today && !outgoing;

  return (
    <div className={cx('flex items-stretch rounded-2xl border-2 bg-surface', occ.done ? 'border-line' : 'border-ink/85')}>
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 flex-col items-start gap-1 rounded-l-2xl px-4 py-3.5 text-left hover:bg-subtle/60">
        <span className={cx('text-[18px] font-extrabold leading-tight', occ.done && 'text-ink-2')}>{occ.activity.name}</span>
        <span className="text-[15px] text-ink-2">{shortDate(occ.date)}</span>
        <span className="flex flex-wrap gap-1.5 empty:hidden">
          {occ.done && <Tag tone="primary" icon={<Check size={13} strokeWidth={3} />}>Done</Tag>}
          {!occ.done && rel === 'Today' && <Tag tone="dark">Today</Tag>}
          {!occ.done && rel === 'Tomorrow' && <Tag>Tomorrow</Tag>}
          {overdue && <Tag tone="danger">Overdue</Tag>}
          {via && <Tag icon={<ArrowLeftRight size={13} strokeWidth={2.6} />}>{via}</Tag>}
          {outgoing && <Tag tone="warn">Swap pending · {outgoing.to === ANYONE ? 'Anyone' : nameOf(outgoing.to)}</Tag>}
          {incoming && <Tag tone="primary">{nameOf(incoming.from)} asked to swap</Tag>}
        </span>
      </button>
      <div className="flex items-center gap-1 pr-3">
        {canSwap && onSwap && (
          <button
            type="button"
            onClick={onSwap}
            aria-label={`Ask to swap ${occ.activity.name} on ${shortDate(occ.date)}`}
            className={cx(
              'flex h-10 items-center gap-1.5 rounded-xl border-2 border-ink px-3 text-sm font-bold hover:bg-subtle',
              highlightSwap && 'ring-4 ring-primary/35',
            )}
          >
            <ArrowLeftRight size={16} />
            Swap
          </button>
        )}
        <button type="button" onClick={onOpen} aria-label="Open" className="grid size-9 place-items-center rounded-full text-ink hover:bg-subtle">
          <ChevronRight size={22} />
        </button>
      </div>
    </div>
  );
}

export function PersonRow({
  user,
  avatar,
  title,
  subtitle,
  right,
  onClick,
  divider = true,
}: {
  user?: User | null;
  avatar?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  onClick?: () => void;
  divider?: boolean;
}) {
  const body = (
    <>
      {avatar ?? <Avatar user={user} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-extrabold">{title}</span>
        {subtitle && <span className="block truncate text-[15px] text-ink-2">{subtitle}</span>}
      </span>
      {right && <span className="shrink-0 text-right text-[15px] text-ink-2">{right}</span>}
    </>
  );
  const cls = cx('flex w-full items-center gap-4 py-3.5 text-left', divider && 'border-b border-line');
  return onClick ? (
    <button type="button" onClick={onClick} className={cx(cls, 'hover:bg-subtle/60')}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** First-time hint pointing at the Swap button below it. */
export function CoachMark({ title, body, onDismiss }: { title: string; body: string; onDismiss: () => void }) {
  return (
    <div role="note" className="relative mb-4 animate-pop-in rounded-2xl bg-ink p-4 text-white">
      <div className="flex gap-3">
        <Lightbulb size={20} className="mt-0.5 shrink-0 text-[#ffd479]" />
        <div>
          <p className="font-extrabold">{title}</p>
          <p className="mt-0.5 text-[15px] text-white/80">{body}</p>
          <button type="button" onClick={onDismiss} className="mt-3 rounded-lg bg-white px-3 py-1.5 text-sm font-bold text-ink hover:bg-white/90">
            Got it
          </button>
        </div>
      </div>
      <span className="absolute -bottom-2 right-[70px] size-4 rotate-45 bg-ink" />
    </div>
  );
}
