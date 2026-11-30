import { Bell, ChevronRight, CircleAlert, CircleCheck, CreditCard, House, ListChecks, LogOut, PieChart, ShoppingCart } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Avatar, Tag } from '../components/Basics';
import { Button } from '../components/Button';
import { Sheet } from '../components/Overlays';
import { Screen } from '../components/Screen';
import { cx } from '../lib/cx';
import { addDaysISO, longDate, shortDate } from '../lib/dates';
import { occurrencesInRange } from '../lib/schedule';
import { noticesFor } from '../lib/swaps';
import { useApp, useMe } from '../store/app';

function Tile({ icon, title, body, onClick, soon }: { icon: ReactNode; title: string; body: string; onClick: () => void; soon?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'flex min-h-40 flex-col items-start rounded-3xl border-2 p-4 text-left transition-colors',
        soon ? 'border-line text-ink-2 hover:border-line-strong' : 'border-ink/85 hover:bg-subtle',
      )}
    >
      <span className={cx('grid size-11 place-items-center rounded-2xl', soon ? 'bg-subtle' : 'bg-primary-soft text-primary')}>{icon}</span>
      <span className="mt-auto pt-4 text-[19px] font-extrabold text-ink">{title}</span>
      <span className="mt-0.5 text-[14px] leading-snug">{body}</span>
      {soon && <span className="mt-2"><Tag>Coming soon</Tag></span>}
    </button>
  );
}

export default function Home() {
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [soon, setSoon] = useState<string | null>(null);

  const mine = (from: string, to: string) => occurrencesInRange(s.activities, s.overrides, from, to).filter((o) => o.assignee === me.id);
  const today = mine(s.today, s.today);
  const todo = today.filter((o) => !o.done);
  const overdue = mine(addDaysISO(s.today, -7), addDaysISO(s.today, -1)).filter((o) => !o.done);
  const next = mine(addDaysISO(s.today, 1), addDaysISO(s.today, 62)).find((o) => !o.done);
  const notices = noticesFor(s, me.id);
  const toAnswer = notices.filter((n) => n.group === 'answer');
  const unread = notices.filter((n) => n.unread).length;
  const nameOf = (id: string) => s.users.find((u) => u.id === id);

  return (
    <Screen>
      <header className="flex items-start justify-between pt-7">
        <div>
          <h1 className="text-[32px] font-extrabold leading-tight">Hi {me.name}</h1>
          <p className="text-[16px] text-ink-2">
            {s.householdName}, {s.users.length} roommates
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/inbox')}
            aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}
            className="relative grid size-12 place-items-center rounded-full border-2 border-line hover:border-ink"
          >
            <Bell size={22} />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-xs font-extrabold text-white">{unread}</span>
            )}
          </button>
          <button type="button" onClick={() => setProfileOpen(true)} aria-label="Your profile">
            <Avatar user={me} solid />
          </button>
        </div>
      </header>

      <div className="mt-6 space-y-3">
        {toAnswer.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => navigate(`/swap/${n.requestId}`)}
            className="flex w-full items-center gap-3 rounded-3xl border-2 border-primary bg-primary-soft px-5 py-4 text-left"
          >
            <Avatar user={nameOf(n.other)} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold text-primary-ink">{n.title}</span>
              <span className="block truncate text-[15px] text-primary-ink/80">{n.body}</span>
            </span>
            <span className="shrink-0 text-sm font-extrabold text-primary">Review</span>
          </button>
        ))}

        {overdue.map((o) => (
          <button key={o.key} type="button" onClick={() => navigate(`/activity/${o.activity.id}/${o.date}`)} className="flex w-full items-center gap-3 rounded-3xl bg-danger-soft px-5 py-4 text-left text-danger">
            <CircleAlert size={22} className="shrink-0" />
            <span className="flex-1">
              <span className="block text-sm font-semibold">Overdue since {shortDate(o.date)}</span>
              <span className="block text-[19px] font-extrabold">{o.activity.name}</span>
            </span>
            <ChevronRight />
          </button>
        ))}

        {todo.length > 0 ? (
          todo.map((o) => (
            <button key={o.key} type="button" onClick={() => navigate(`/activity/${o.activity.id}/${o.date}`)} className="flex w-full items-center rounded-3xl bg-subtle px-5 py-4 text-left hover:bg-line/70">
              <span className="flex-1">
                <span className="block text-[15px] text-ink-2">Your turn today</span>
                <span className="block text-[21px] font-extrabold">{o.activity.name}</span>
              </span>
              <ChevronRight />
            </button>
          ))
        ) : (
          <button
            type="button"
            onClick={() => (next ? navigate(`/activity/${next.activity.id}/${next.date}`) : navigate('/activities'))}
            className={cx('flex w-full items-center gap-3 rounded-3xl px-5 py-4 text-left', today.length ? 'bg-primary-soft text-primary-ink' : 'bg-subtle')}
          >
            {today.length > 0 && <CircleCheck size={26} className="shrink-0 text-primary" />}
            <span className="flex-1">
              <span className="block text-[19px] font-extrabold">{today.length ? 'All done for today' : 'Nothing due today'}</span>
              <span className="block text-[15px] opacity-80">{next ? `Next: ${next.activity.name}, ${longDate(next.date)}` : 'No upcoming activities'}</span>
            </span>
            <ChevronRight />
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Tile icon={<ListChecks size={22} />} title="Activities" body="Chores and who does them" onClick={() => navigate('/activities')} />
        <Tile icon={<PieChart size={22} />} title="Split bills" body="Share costs evenly" soon onClick={() => setSoon('Split bills')} />
        <Tile icon={<ShoppingCart size={22} />} title="Orders" body="Shared groceries" soon onClick={() => setSoon('Orders')} />
        <Tile icon={<CreditCard size={22} />} title="Payments" body="Pay and get paid" soon onClick={() => setSoon('Payments')} />
      </div>

      <Sheet open={!!soon} onClose={() => setSoon(null)} title={`${soon} is coming soon`}>
        <p className="text-[16px] text-ink-2">This prototype focuses on household activities and chore swaps. Bills, orders and payments come in a later version.</p>
        <Button className="mt-5" onClick={() => setSoon(null)}>Got it</Button>
      </Sheet>

      <Sheet open={profileOpen} onClose={() => setProfileOpen(false)}>
        <div className="flex items-center gap-4">
          <Avatar user={me} size="lg" />
          <div>
            <p className="text-xl font-extrabold">{me.name}</p>
            <p className="text-ink-2">{me.email}</p>
          </div>
        </div>
        <div className="mt-6 space-y-2">
          <Button variant="secondary" icon={<House size={18} />} onClick={() => navigate('/setup')}>
            Household: {s.householdName}
          </Button>
          <Button variant="ghost" icon={<LogOut size={18} />} onClick={() => { setProfileOpen(false); s.logout(); }}>
            Log out
          </Button>
        </div>
      </Sheet>
    </Screen>
  );
}
