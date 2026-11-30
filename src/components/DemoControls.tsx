import { CalendarDays, LayoutGrid, RotateCcw, Users } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { DEMO_TODAY } from '../data/seed';
import { cx } from '../lib/cx';
import { shortDate } from '../lib/dates';
import { noticesFor } from '../lib/swaps';
import { useApp } from '../store/app';
import { useUI } from '../store/ui';
import { Avatar } from './Basics';
import { Button } from './Button';

/**
 * Wizard-of-Oz style controls for testers and graders: switch roommate to see both sides of a
 * swap, move the demo date, and reset data. Not part of the app itself.
 */
export function DemoControls({ onDone }: { onDone?: () => void }) {
  const s = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const toast = useUI((u) => u.toast);
  const [confirmReset, setConfirmReset] = useState(false);

  const switchTo = (id: string) => {
    s.switchUser(id);
    if (['/login', '/signup', '/forgot'].includes(pathname)) navigate('/');
    onDone?.();
  };

  return (
    <div className="space-y-5 text-ink">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-wider text-ink-2">Prototype controls</p>
        <p className="mt-1 text-sm text-ink-2">Not part of the app. Use these to play every roommate during a test.</p>
      </div>

      <section>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold"><Users size={16} /> Viewing as</h3>
        <div className="space-y-1.5">
          {s.users.map((u) => {
            const unread = noticesFor(s, u.id).filter((n) => n.unread).length;
            const active = s.currentUserId === u.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => switchTo(u.id)}
                aria-pressed={active}
                className={cx(
                  'flex w-full items-center gap-3 rounded-xl border-2 px-3 py-2 text-left font-bold transition-colors',
                  active ? 'border-ink bg-ink text-white' : 'border-line bg-surface hover:border-ink',
                )}
              >
                <Avatar user={u} size="sm" />
                <span className="flex-1">{u.name}</span>
                {unread > 0 && <span className="rounded-full bg-danger px-2 py-0.5 text-xs text-white">{unread} new</span>}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-ink-2">Try it: send a swap as Ratan, switch to Skandhan to answer, then switch back.</p>
      </section>

      <section>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold"><CalendarDays size={16} /> Demo date</h3>
        <p className="mb-2 font-bold">{shortDate(s.today)}</p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => s.shiftDay(-1)}>−1 day</Button>
          <Button variant="secondary" size="sm" onClick={() => s.shiftDay(1)}>+1 day</Button>
          <Button variant="ghost" size="sm" disabled={s.today === DEMO_TODAY} onClick={s.resetDay}>Reset</Button>
        </div>
      </section>

      <section className="space-y-2">
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={() => {
            s.resetHints();
            toast({ message: 'First-time hints will show again.' });
          }}
        >
          Show first-time hints again
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          icon={<LayoutGrid size={16} />}
          onClick={() => {
            navigate('/components');
            onDone?.();
          }}
        >
          Component library
        </Button>
        {confirmReset ? (
          <div className="rounded-xl border-2 border-danger p-3">
            <p className="text-sm font-bold">Reset all demo data? Activities, swaps and accounts go back to the start.</p>
            <div className="mt-2 flex gap-2">
              <Button variant="secondary" size="sm" className="flex-1" onClick={() => setConfirmReset(false)}>Keep</Button>
              <Button
                variant="danger"
                size="sm"
                className="flex-1"
                onClick={() => {
                  s.resetDemo();
                  setConfirmReset(false);
                  toast({ message: 'Demo data reset.' });
                  navigate(useApp.getState().currentUserId ? '/' : '/login');
                  onDone?.();
                }}
              >
                Reset
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="danger-outline" size="sm" className="w-full" icon={<RotateCcw size={16} />} onClick={() => setConfirmReset(true)}>
            Reset demo data
          </Button>
        )}
      </section>
    </div>
  );
}
