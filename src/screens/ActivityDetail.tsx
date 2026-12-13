import { ArrowLeftRight, Check, SearchX } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { PersonRow, viaText } from '../components/Activity';
import { Checkbox, EmptyState, InlineNotice, SectionTitle, Tag } from '../components/Basics';
import { Button } from '../components/Button';
import { FooterHint, Screen, TopBar } from '../components/Screen';
import { addDaysISO, longDate, relativeLabel, shortDate } from '../lib/dates';
import { describeSchedule, findOccurrence, occKey, occurrencesInRange, upcomingAfter } from '../lib/schedule';
import { nameOf as nameOfIn, openIncomingFor, openOutgoingFor } from '../lib/swaps';
import { useApp, useMe } from '../store/app';
import { useUI } from '../store/ui';
import { ANYONE } from '../types';

export function MissingScreen({ title, body, backTo = '/activities' }: { title: string; body: string; backTo?: string }) {
  const navigate = useNavigate();
  return (
    <Screen top={<TopBar backTo={backTo} />}>
      <div className="pt-10">
        <EmptyState
          icon={<SearchX size={32} />}
          title={title}
          body={body}
          action={<Button size="md" variant="secondary" onClick={() => navigate(backTo, { replace: true })}>Go back</Button>}
        />
      </div>
    </Screen>
  );
}

export default function ActivityDetail() {
  const { id = '', date = '' } = useParams();
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const toast = useUI((u) => u.toast);
  const occ = findOccurrence(s.activities, s.overrides, occKey(id, date));

  if (!occ) {
    const exists = s.activities.some((a) => a.id === id);
    return <MissingScreen title={exists ? 'No turn on this date' : 'This activity was deleted'} body={exists ? 'Pick a date from the activities list.' : 'Someone in your household removed it.'} />;
  }

  const nameOf = (uid: string) => nameOfIn(s.users, uid);
  const mineHere = occ.assignee === me.id;
  const rel = relativeLabel(occ.date, s.today);
  const future = occ.date > s.today;
  const past = occ.date < s.today;
  const outgoing = openOutgoingFor(s.requests, occ.key, s.today);
  const incoming = openIncomingFor(s.requests, occ.key, me.id, s.today);
  const upNext = upcomingAfter(occ.activity, s.overrides, occ.date, 3);
  const via = viaText(occ, me.id, nameOf);
  const owner = s.users.find((u) => u.id === occ.assignee);

  const markDone = () => {
    s.markDone(occ.key);
    toast({ message: `${occ.activity.name} marked done`, action: { label: 'Undo', run: () => useApp.getState().undoDone(occ.key) } });
  };

  // For someone else's turn: offer to trade one of mine for it.
  const myNext = occurrencesInRange(s.activities, s.overrides, s.today, addDaysISO(s.today, 27)).find(
    (o) => o.assignee === me.id && !o.done && !openOutgoingFor(s.requests, o.key, s.today),
  );

  let footer = null;
  if (mineHere && !occ.done) {
    footer = (
      <>
        {!past && !outgoing && <FooterHint>Can't make it? Ask a roommate to swap.</FooterHint>}
        {future && <FooterHint>You can mark this done from {shortDate(occ.date)}.</FooterHint>}
        <Button icon={<Check size={20} strokeWidth={3} />} disabled={future} onClick={markDone}>
          Mark done
        </Button>
        {!past &&
          (outgoing ? (
            <Button variant="secondary" onClick={() => navigate(`/swap/${outgoing.id}`)}>View swap request</Button>
          ) : (
            <Button variant="secondary" icon={<ArrowLeftRight size={18} />} onClick={() => navigate(`/swap/new?give=${encodeURIComponent(occ.key)}`)}>
              Ask to swap
            </Button>
          ))}
      </>
    );
  } else if (!mineHere && !occ.done && !past) {
    footer = incoming ? (
      <Button onClick={() => navigate(`/swap/${incoming.id}`)}>Review {nameOf(incoming.from)}'s request</Button>
    ) : myNext ? (
      <>
        <FooterHint>Want this one? Offer {owner?.name} one of yours.</FooterHint>
        <Button
          variant="secondary"
          icon={<ArrowLeftRight size={18} />}
          onClick={() => navigate(`/swap/new?to=${occ.assignee}&take=${encodeURIComponent(occ.key)}&give=${encodeURIComponent(myNext.key)}`)}
        >
          Ask {owner?.name} to trade
        </Button>
      </>
    ) : null;
  }

  return (
    <Screen
      top={
        <TopBar
          title={occ.activity.name}
          backTo="/activities"
          right={<Button variant="link" size="sm" onClick={() => navigate(`/activity/${occ.activity.id}/edit`)}>Edit</Button>}
        />
      }
      footer={footer}
    >
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <h2 className="text-[21px] font-extrabold">
          {rel ? `${rel}, ` : ''}
          {longDate(occ.date)}
        </h2>
        {mineHere ? <Tag tone="dark">Yours</Tag> : <Tag>{owner?.name}'s turn</Tag>}
      </div>
      <p className="mt-2 text-[15px] text-ink-2">{describeSchedule(occ.activity, nameOf)}</p>

      <div className="mt-4 space-y-2 empty:hidden">
        {occ.done && (
          <InlineNotice
            tone="primary"
            action={occ.doneBy === me.id && <Button variant="link" size="sm" className="!h-auto !p-0 text-primary-ink" onClick={() => s.undoDone(occ.key)}>Undo</Button>}
          >
            Done by {occ.doneBy === me.id ? 'you' : nameOf(occ.doneBy!)}
          </InlineNotice>
        )}
        {past && !occ.done && <InlineNotice tone="danger">This was due {shortDate(occ.date)}.{mineHere && ' Mark it done once you catch up.'}</InlineNotice>}
        {via && <InlineNotice icon={<ArrowLeftRight size={18} />}>{mineHere ? via : `${owner?.name} ${via}`}.</InlineNotice>}
        {outgoing && (
          <InlineNotice tone="warn" action={<Button variant="link" size="sm" className="!h-auto !p-0 text-warn" onClick={() => navigate(`/swap/${outgoing.id}`)}>View</Button>}>
            Swap request sent to {outgoing.to === ANYONE ? 'everyone' : nameOf(outgoing.to)}. Still yours until they accept.
          </InlineNotice>
        )}
        {incoming && (
          <InlineNotice tone="primary" icon={<ArrowLeftRight size={18} />}>
            {nameOf(incoming.from)} wants this one in exchange for their {incoming.giveName}.
          </InlineNotice>
        )}
      </div>

      {occ.activity.steps.length > 0 &&
        (mineHere && !future || occ.done ? (
          <div className="mt-4">
            {occ.activity.steps.map((step, i) => (
              <Checkbox
                key={i}
                label={step}
                checked={occ.checked.includes(i)}
                disabled={!mineHere || occ.done}
                onChange={() => s.toggleStep(occ.key, i)}
              />
            ))}
          </div>
        ) : (
          // Can't tick these yet, so show plain steps instead of greyed-out checkboxes that look broken.
          <div className="mt-4">
            <SectionTitle>Steps</SectionTitle>
            <ol className="list-decimal space-y-1.5 pl-6 text-[16px]">
              {occ.activity.steps.map((step, i) => <li key={i}>{step}</li>)}
            </ol>
            <p className="mt-2 text-sm text-ink-2">
              {mineHere ? `You can tick these off on ${shortDate(occ.date)}.` : `${owner?.name} ticks these off on the day.`}
            </p>
          </div>
        ))}

      <SectionTitle>Up next</SectionTitle>
      {upNext.map((o) => {
        const u = s.users.find((x) => x.id === o.assignee);
        return (
          <PersonRow
            key={o.key}
            user={u}
            title={o.assignee === me.id ? 'You' : u?.name}
            subtitle={o.via ? viaText(o, me.id, nameOf) : undefined}
            right={shortDate(o.date)}
          />
        );
      })}
    </Screen>
  );
}
