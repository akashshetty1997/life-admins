import { Check, Plus, Sparkles, UserRound } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router';
import { ActivityCard, CoachMark, PersonRow, viaText } from '../components/Activity';
import { Chip, EmptyState, SectionTitle, Tag } from '../components/Basics';
import { Button } from '../components/Button';
import { Screen, TopBar } from '../components/Screen';
import { cx } from '../lib/cx';
import { addDaysISO, dow, rangeLabel, relativeLabel, shortDate, weekStartOf } from '../lib/dates';
import { occurrencesInRange } from '../lib/schedule';
import { openIncomingFor, openOutgoingFor } from '../lib/swaps';
import { useApp, useMe } from '../store/app';
import { useUI } from '../store/ui';

type View = 'this' | 'next' | 'month';
const VIEWS: { id: View; label: string }[] = [
  { id: 'this', label: 'This week' },
  { id: 'next', label: 'Next week' },
  { id: 'month', label: 'Month' },
];

export default function Activities() {
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  // The URL wins (so links and Back work); otherwise fall back to the last tab/filter used,
  // so coming back via a "See my activities" button or the nav keeps your place.
  const prefs = useUI((u) => u.activitiesPrefs);
  const setPrefs = useUI((u) => u.setActivitiesPrefs);
  const rawView = params.get('view') ?? prefs.view;
  const view: View = VIEWS.some((v) => v.id === rawView) ? (rawView as View) : 'this';
  const rawWho = params.get('who') ?? prefs.who;
  const who = rawWho === 'all' || s.users.some((u) => u.id === rawWho) ? rawWho : 'all';
  const setParam = (k: 'view' | 'who', v: string) => {
    const p = new URLSearchParams(params);
    p.set('view', view);
    p.set('who', who);
    p.set(k, v);
    setParams(p, { replace: true });
    setPrefs({ [k]: v });
  };

  const ws = weekStartOf(s.today);
  const [from, to] =
    view === 'this' ? [ws, addDaysISO(ws, 6)] : view === 'next' ? [addDaysISO(ws, 7), addDaysISO(ws, 13)] : [ws, addDaysISO(ws, 27)];
  const all = occurrencesInRange(s.activities, s.overrides, from, to);
  const mine = all.filter((o) => o.assignee === me.id);
  const everyone = who === 'all' ? all : all.filter((o) => o.assignee === who);

  const nameOf = (id: string) => s.users.find((u) => u.id === id)?.name ?? 'Someone';
  const hintSeen = (s.hintsSeen[me.id] ?? []).includes('swap-button');
  const firstSwappable = mine.findIndex((o) => !o.done && o.date >= s.today && !openOutgoingFor(s.requests, o.key, s.today));
  const showHint = !hintSeen && firstSwappable >= 0;
  const open = (o: (typeof all)[number]) => navigate(`/activity/${o.activity.id}/${o.date}`);

  // Month view groups the "Everyone" list by week.
  const groups: { label: string | null; items: typeof everyone }[] = [];
  for (const o of everyone) {
    const label = view === 'month' ? rangeLabel(weekStartOf(o.date), addDaysISO(weekStartOf(o.date), 6)) : null;
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(o);
    else groups.push({ label, items: [o] });
  }
  const whoLabel = who === 'all' ? 'Everyone' : who === me.id ? 'You' : nameOf(who);
  const rangeWords = view === 'month' ? 'in the next 4 weeks' : view === 'next' ? 'next week' : 'this week';

  return (
    <Screen
      width="wide"
      top={
        <TopBar
          title="Activities"
          right={
            <span className="hidden md:inline-flex">
              <Button size="md" icon={<Plus size={18} strokeWidth={2.6} />} onClick={() => navigate('/activity/new')}>
                Add activity
              </Button>
            </span>
          }
        />
      }
      // One Add button only: pinned at the bottom on phones, in the header on larger screens.
      footerClassName="md:hidden"
      footer={
        <Button icon={<Plus size={20} strokeWidth={2.6} />} onClick={() => navigate('/activity/new')}>
          Add activity
        </Button>
      }
    >
      <div className="flex gap-2 pt-1" role="tablist" aria-label="Time range">
        {VIEWS.map((v) => (
          <Chip key={v.id} selected={view === v.id} onClick={() => setParam('view', v.id)}>
            {v.label}
          </Chip>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
      <section>
      <SectionTitle>Yours</SectionTitle>
      {showHint && (
        <CoachMark
          title="Can't make it?"
          body="Tap Swap on any of your activities to trade it with a roommate, or ask them to cover."
          onDismiss={() => s.dismissHint('swap-button')}
        />
      )}
      <div className="space-y-3">
        {mine.length === 0 && (
          <EmptyState icon={<Sparkles size={28} />} title={`Nothing for you ${rangeWords}`} body="Enjoy the break." />
        )}
        {mine.map((o, i) => (
          <ActivityCard
            key={o.key}
            occ={o}
            me={me.id}
            today={s.today}
            nameOf={nameOf}
            outgoing={openOutgoingFor(s.requests, o.key, s.today)}
            incoming={openIncomingFor(s.requests, o.key, me.id, s.today)}
            onOpen={() => open(o)}
            onSwap={() => {
              if (showHint) s.dismissHint('swap-button');
              navigate(`/swap/new?give=${encodeURIComponent(o.key)}`);
            }}
            highlightSwap={showHint && i === firstSwappable}
          />
        ))}
      </div>

      </section>

      <section>
      <SectionTitle>
        {whoLabel}, {rangeLabel(from, to)}
      </SectionTitle>
      <div className="-mx-5 mb-2 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0" aria-label="Filter by roommate">
        <Chip size="sm" selected={who === 'all'} onClick={() => setParam('who', 'all')}>Everyone</Chip>
        {s.users.map((u) => (
          <Chip key={u.id} size="sm" selected={who === u.id} onClick={() => setParam('who', u.id)}>
            {u.id === me.id ? 'You' : u.name}
          </Chip>
        ))}
      </div>

      {everyone.length === 0 && (
        <EmptyState
          icon={who === 'all' ? <Sparkles size={28} /> : <UserRound size={28} />}
          title={who === 'all' ? 'No activities in this range' : `${who === me.id ? 'You have' : `${whoLabel} has`} nothing ${rangeWords}`}
          body={who === 'all' ? 'Add an activity to start a rotation.' : 'Try another week, or pick someone else.'}
        />
      )}
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.label && <p className="mt-4 mb-1 text-sm font-bold uppercase tracking-wide text-ink-2">{g.label}</p>}
          {g.items.map((o) => {
            const u = s.users.find((x) => x.id === o.assignee);
            const via = viaText(o, me.id, nameOf);
            const rel = relativeLabel(o.date, s.today);
            const overdue = !o.done && o.date < s.today;
            const pending = !o.done && openOutgoingFor(s.requests, o.key, s.today);
            return (
              <PersonRow
                key={o.key}
                user={u}
                title={o.assignee === me.id ? `${u?.name} (you)` : u?.name}
                subtitle={`${o.activity.name}${via ? `, ${via.charAt(0).toLowerCase()}${via.slice(1)}` : ''}`}
                onClick={() => open(o)}
                right={
                  <span className={cx('flex items-center gap-1.5', rel === 'Today' && 'font-extrabold text-ink')}>
                    {o.done && <Check size={16} className="text-primary" strokeWidth={3} aria-label="Done" />}
                    {overdue && <Tag tone="danger">Overdue</Tag>}
                    {pending && <Tag tone="warn">Swap pending</Tag>}
                    {rel === 'Today' ? 'Today' : view === 'month' ? shortDate(o.date) : dow(o.date)}
                  </span>
                }
              />
            );
          })}
        </div>
      ))}
      </section>
      </div>
    </Screen>
  );
}
