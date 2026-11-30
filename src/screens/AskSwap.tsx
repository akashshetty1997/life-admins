import { ChevronDown, Plus, Sparkles } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Avatar, Chip, EmptyState, InlineNotice, SummaryBox } from '../components/Basics';
import { Button } from '../components/Button';
import { TextArea } from '../components/Field';
import { Sheet } from '../components/Overlays';
import { FooterHint, Screen, TopBar } from '../components/Screen';
import { cx } from '../lib/cx';
import { addDaysISO, daysBetween, longDate, whenShort } from '../lib/dates';
import { occurrencesInRange } from '../lib/schedule';
import { nameOf as nameOfIn, openOutgoingFor } from '../lib/swaps';
import { useApp, useMe } from '../store/app';
import { useUI } from '../store/ui';
import { ANYONE, type Occurrence, type SwapKind } from '../types';

const HORIZON_DAYS = 27; // swaps can target anything in the next 4 weeks

function nearest(options: Occurrence[], date: string) {
  return [...options].sort((a, b) => Math.abs(daysBetween(date, a.date)) - Math.abs(daysBetween(date, b.date)))[0];
}

function RadioCard({ selected, onClick, children, disabled }: { selected: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-4 rounded-2xl border-2 px-4 py-3 text-left transition-colors',
        selected ? 'border-ink bg-subtle' : 'border-line-strong hover:border-ink',
        disabled && 'cursor-not-allowed opacity-50 hover:border-line-strong',
      )}
    >
      <span className="min-w-0 flex-1">{children}</span>
      <span className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2', selected ? 'border-ink' : 'border-ink-3')}>
        {selected && <span className="size-3 rounded-full bg-ink" />}
      </span>
    </button>
  );
}

export default function AskSwap() {
  const [params] = useSearchParams();
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const toast = useUI((u) => u.toast);
  const nameOf = (id: string) => nameOfIn(s.users, id);

  const all = useMemo(
    () => occurrencesInRange(s.activities, s.overrides, s.today, addDaysISO(s.today, HORIZON_DAYS)),
    [s.activities, s.overrides, s.today],
  );
  const optionsFor = (uid: string) => all.filter((o) => o.assignee === uid && !o.done);
  const giveable = optionsFor(me.id).filter((o) => !openOutgoingFor(s.requests, o.key, s.today));

  const preTo = params.get('to');
  const preTake = params.get('take');
  const [giveKey, setGiveKey] = useState(() => params.get('give') ?? giveable[0]?.key ?? '');
  const [to, setTo] = useState(preTo ?? '');
  const [kind, setKind] = useState<SwapKind>(() => (preTo === ANYONE ? 'cover' : 'swap'));
  const [takeKey, setTakeKey] = useState(() => {
    if (preTake) return preTake;
    if (preTo && preTo !== ANYONE) {
      const g = all.find((o) => o.key === params.get('give'));
      return nearest(optionsFor(preTo), g?.date ?? s.today)?.key ?? '';
    }
    return '';
  });
  const [note, setNote] = useState('');
  const [pickGive, setPickGive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const give = all.find((o) => o.key === giveKey && o.assignee === me.id && !o.done);
  const existing = give ? openOutgoingFor(s.requests, give.key, s.today) : undefined;
  const roommates = s.users.filter((u) => u.id !== me.id);
  const theirs = to && to !== ANYONE ? optionsFor(to) : [];
  const take = theirs.find((o) => o.key === takeKey);
  const swapPossible = to !== ANYONE && (!to || theirs.length > 0);
  const toName = to === ANYONE ? 'someone' : to ? nameOf(to) : 'they';

  const pickPerson = (uid: string) => {
    setError(null);
    setTo(uid);
    if (uid === ANYONE) {
      setKind('cover');
      setTakeKey('');
      return;
    }
    const n = nearest(optionsFor(uid), give?.date ?? s.today);
    setTakeKey(n?.key ?? '');
    if (!n) setKind('cover');
    else if (to === ANYONE || to === '') setKind('swap');
  };

  if (!give && giveable.length === 0) {
    return (
      <Screen top={<TopBar title="Ask to swap" backTo="/activities" />}>
        <div className="pt-6">
          <EmptyState icon={<Sparkles size={28} />} title="Nothing to swap right now" body="You have no open activities in the next 4 weeks, or they already have a swap request." action={<Button size="md" variant="secondary" onClick={() => navigate('/activities')}>See activities</Button>} />
        </div>
      </Screen>
    );
  }

  const canSend = !!give && !existing && !!to && (kind === 'cover' || !!take);
  const send = () => {
    if (!give) return;
    const res = s.sendRequest({ give: give.key, to, kind, take: kind === 'swap' ? take?.key : undefined, note });
    if (res.error) {
      setError(res.error);
      toast({ message: res.error, tone: 'danger' });
      return;
    }
    navigate(`/swap/${res.id}`, { replace: true });
  };

  return (
    <Screen
      top={<TopBar title="Ask to swap" backTo="/activities" />}
      footer={
        <>
          {give && to && <FooterHint>{give.activity.name} stays yours until {toName} accepts.</FooterHint>}
          {!to && give && <FooterHint>Choose who to ask.</FooterHint>}
          <Button disabled={!canSend} onClick={send}>
            {kind === 'cover' ? 'Send cover request' : 'Send swap request'}
          </Button>
        </>
      }
    >
      {/* Your activity */}
      <button
        type="button"
        onClick={() => giveable.length > 1 && setPickGive(true)}
        className={cx('mt-1 flex w-full items-center rounded-2xl border-2 border-ink/85 px-4 py-3 text-left', giveable.length > 1 && 'hover:bg-subtle')}
      >
        <span className="flex-1">
          <span className="block text-sm text-ink-2">Your activity</span>
          <span className="block text-[19px] font-extrabold">{give ? `${give.activity.name}, ${longDate(give.date)}` : 'Pick one'}</span>
        </span>
        {giveable.length > 1 && (
          <span className="flex items-center gap-1 text-sm font-bold">
            Change <ChevronDown size={16} />
          </span>
        )}
      </button>

      {existing && (
        <div className="mt-3">
          <InlineNotice tone="warn" action={<Button variant="link" size="sm" className="!h-auto !p-0 text-warn" onClick={() => navigate(`/swap/${existing.id}`, { replace: true })}>View</Button>}>
            You already asked {existing.to === ANYONE ? 'everyone' : nameOf(existing.to)} about this one.
          </InlineNotice>
        </div>
      )}

      <h2 className="mt-6 mb-3 text-lg font-extrabold">Who do you want to ask?</h2>
      <div className="space-y-2" role="radiogroup" aria-label="Who to ask">
        {roommates.map((u) => {
          const n = nearest(optionsFor(u.id), give?.date ?? s.today);
          return (
            <RadioCard key={u.id} selected={to === u.id} onClick={() => pickPerson(u.id)}>
              <span className="flex items-center gap-3">
                <Avatar user={u} />
                <span>
                  <span className="block text-[17px] font-extrabold">{u.name}</span>
                  <span className="block text-[15px] text-ink-2">{n ? `Has ${n.activity.name}, ${longDate(n.date)}` : 'No activities in the next 4 weeks'}</span>
                </span>
              </span>
            </RadioCard>
          );
        })}
        <RadioCard selected={to === ANYONE} onClick={() => pickPerson(ANYONE)}>
          <span className="flex items-center gap-3">
            <Avatar><Plus size={20} /></Avatar>
            <span>
              <span className="block text-[17px] font-extrabold">Anyone</span>
              <span className="block text-[15px] text-ink-2">First to accept covers it</span>
            </span>
          </span>
        </RadioCard>
      </div>

      {to && (
        <>
          <div className="mt-5 flex flex-wrap gap-2">
            <Chip selected={kind === 'swap'} disabled={!swapPossible} onClick={() => { setKind('swap'); if (!take) setTakeKey(nearest(theirs, give?.date ?? s.today)?.key ?? ''); }}>
              Swap activities
            </Chip>
            <Chip selected={kind === 'cover'} onClick={() => setKind('cover')}>
              Just cover for me
            </Chip>
          </div>
          {!swapPossible && (
            <p className="mt-2 text-sm text-ink-2">
              {to === ANYONE ? 'Pick a specific roommate to trade activities.' : `${nameOf(to)} has nothing to trade in the next 4 weeks, so you can only ask them to cover.`}
            </p>
          )}
        </>
      )}

      {to && kind === 'swap' && theirs.length > 0 && (
        <>
          <h2 className="mt-5 mb-2 text-sm font-bold">Which of {nameOf(to)}'s do you take?</h2>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
            {theirs.slice(0, 8).map((o) => (
              <button
                key={o.key}
                type="button"
                aria-pressed={takeKey === o.key}
                onClick={() => setTakeKey(o.key)}
                className={cx(
                  'shrink-0 rounded-2xl border-2 px-3.5 py-2 text-left',
                  takeKey === o.key ? 'border-ink bg-ink text-white' : 'border-line-strong hover:border-ink',
                )}
              >
                <span className="block font-extrabold">{o.activity.name}</span>
                <span className={cx('block text-sm', takeKey === o.key ? 'text-white/80' : 'text-ink-2')}>{whenShort(o.date, s.today)}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {give && to && (kind === 'cover' || take) && (
        <div className="mt-5">
          <SummaryBox
            rows={
              kind === 'swap' && take
                ? [
                    { left: `${give.activity.name}, ${whenShort(give.date, s.today)}`, right: `goes to ${nameOf(to)}` },
                    { left: `${take.activity.name}, ${whenShort(take.date, s.today)}`, right: 'comes to you' },
                  ]
                : [
                    { left: `${give.activity.name}, ${whenShort(give.date, s.today)}`, right: to === ANYONE ? 'first to accept covers it' : `${nameOf(to)} covers it` },
                    { left: 'Nothing', right: 'comes back to you' },
                  ]
            }
          />
        </div>
      )}

      {to && (
        <TextArea
          className="mt-4"
          placeholder="Add a note (optional)"
          aria-label="Note"
          value={note}
          maxLength={140}
          onChange={(e) => setNote(e.target.value)}
          hint="Say why, like “Evening lab on Tuesday.”"
        />
      )}
      {error && <div className="mt-3"><InlineNotice tone="danger">{error}</InlineNotice></div>}

      <Sheet open={pickGive} onClose={() => setPickGive(false)} title="Which activity?">
        <div className="space-y-2" role="radiogroup">
          {giveable.map((o) => (
            <RadioCard
              key={o.key}
              selected={o.key === giveKey}
              onClick={() => {
                setGiveKey(o.key);
                setPickGive(false);
              }}
            >
              <span className="block font-extrabold">{o.activity.name}</span>
              <span className="block text-[15px] text-ink-2">{longDate(o.date)}</span>
            </RadioCard>
          ))}
        </div>
      </Sheet>
    </Screen>
  );
}
