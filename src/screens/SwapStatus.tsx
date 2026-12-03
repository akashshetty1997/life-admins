import { ArrowLeftRight, Check, Clock, Hourglass, Info, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PersonRow } from '../components/Activity';
import { Avatar, Chip, InlineNotice, Quote, StatusHero, SummaryBox, Tag } from '../components/Basics';
import { Button } from '../components/Button';
import { TextArea } from '../components/Field';
import { ConfirmDialog, Sheet } from '../components/Overlays';
import { FooterHint, Screen, TopBar } from '../components/Screen';
import { timeAgo } from '../lib/dates';
import { blockingReason, canRespond, effectiveStatus, giveLong, giveShort, nameOf as nameOfIn, takeLong, takeShort } from '../lib/swaps';
import { useApp, useMe } from '../store/app';
import { useUI } from '../store/ui';
import { ANYONE, type SwapRequest } from '../types';
import { MissingScreen } from './ActivityDetail';

const ACCEPT_REPLIES = ['No problem', 'Happy to help', 'Anytime'];
const DECLINE_REPLIES = ["I'm busy that day", 'I already have a lot this week', "Can't this time, sorry"];

export default function SwapStatus() {
  const { id } = useParams();
  const me = useMe()!;
  const r = useApp((s) => s.requests.find((x) => x.id === id));
  if (!r) return <MissingScreen title="Request not found" body="It may have been removed when the demo was reset." backTo="/" />;
  if (r.from === me.id) return <RequesterView r={r} />;
  if (r.to === me.id || r.to === ANYONE) return <RecipientView r={r} />;
  return <MissingScreen title="This request isn't for you" body="Switch to the roommate it was sent to." backTo="/" />;
}

/* ------------------------------ Person who asked ------------------------------ */

function RequesterView({ r }: { r: SwapRequest }) {
  const s = useApp();
  const navigate = useNavigate();
  const toast = useUI((u) => u.toast);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const st = effectiveStatus(r, s.today);
  const nameOf = (id: string) => nameOfIn(s.users, id);
  const toName = r.to === ANYONE ? 'a roommate' : nameOf(r.to);
  const user = (id: string) => s.users.find((u) => u.id === id);

  useEffect(() => {
    if ((st === 'accepted' || st === 'declined') && !r.seenByRequester) s.markOutcomeSeen(r.id);
  }, [st, r.seenByRequester, r.id, s]);

  const askAgain = () => navigate(`/swap/new?give=${encodeURIComponent(r.give)}`, { replace: true });
  const rows =
    r.kind === 'swap'
      ? [
          { left: giveShort(r), right: `to ${nameOf(r.to)}` },
          { left: takeShort(r), right: 'to you' },
        ]
      : [{ left: giveShort(r), right: r.to === ANYONE ? 'to whoever accepts' : `${nameOf(r.to)} covers it` }];

  if (st === 'pending') {
    return (
      <Screen
        top={<TopBar title={r.kind === 'swap' ? 'Swap request sent' : 'Cover request sent'} backTo="/activities" />}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                s.cancelRequest(r.id, `${nameOf(r.from)} asked someone else.`);
                askAgain();
              }}
            >
              Ask someone else
            </Button>
            <Button variant="danger-link" size="lg" onClick={() => setConfirmCancel(true)}>
              Cancel request
            </Button>
          </>
        }
      >
        <StatusHero icon={<Hourglass size={38} />} title={`Waiting for ${toName}`} subtitle={`Sent ${timeAgo(r.createdAt).toLowerCase()}`} />
        <div className="mt-5 space-y-3">
          <SummaryBox rows={rows} />
          {r.note && <Quote by="Your note">{r.note}</Quote>}
          <div className="rounded-2xl border-2 border-dashed border-ink/60 px-4 py-3.5 text-[15px] text-ink-2">
            Still yours until {r.to === ANYONE ? 'someone' : nameOf(r.to)} accepts. We'll tell you when {r.to === ANYONE ? 'someone answers' : 'they answer'}.
          </div>
          {r.declines.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-bold text-ink-2">Can't make it</p>
              {r.declines.map((d) => (
                <PersonRow key={d.by} user={user(d.by)} title={nameOf(d.by)} subtitle={d.reason ? `“${d.reason}”` : 'No reason given'} />
              ))}
            </div>
          )}
        </div>
        <ConfirmDialog
          open={confirmCancel}
          tone="danger"
          icon={<X size={22} />}
          title="Cancel this request?"
          body={`${r.to === ANYONE ? 'Your roommates' : nameOf(r.to)} won't be able to accept it anymore. ${r.giveName} stays yours.`}
          confirmLabel="Cancel request"
          cancelLabel="Keep it"
          onConfirm={() => {
            s.cancelRequest(r.id);
            toast({ message: 'Request cancelled' });
            navigate('/activities', { replace: true });
          }}
          onCancel={() => setConfirmCancel(false)}
        />
      </Screen>
    );
  }

  if (st === 'accepted') {
    const by = r.respondedBy!;
    return (
      <Screen
        top={<TopBar title={r.kind === 'swap' ? 'Swap accepted' : 'Cover accepted'} backTo="/" />}
        footer={
          <>
            <Button onClick={() => navigate('/activities', { replace: true })}>See my activities</Button>
            <Button variant="link" size="lg" onClick={() => navigate('/', { replace: true })}>Back to home</Button>
          </>
        }
      >
        <StatusHero icon={<Check size={42} strokeWidth={2.6} />} tone="primary" title={r.kind === 'swap' ? `${nameOf(by)} accepted` : `${nameOf(by)} is covering`} subtitle="Your schedule is updated." />
        <div className="mt-5">
          {r.kind === 'swap' && <PersonRow user={user(r.from)} title="You" subtitle={takeLong(r)} right={<Tag>New</Tag>} />}
          <PersonRow user={user(by)} title={nameOf(by)} subtitle={giveLong(r)} right={<Tag>New</Tag>} />
          {r.acceptNote && <div className="mt-4"><Quote by={`${nameOf(by)} says`}>{r.acceptNote}</Quote></div>}
          <p className="mt-4 text-[15px] text-ink-2">{r.kind === 'swap' ? 'You both see this change.' : 'Nothing comes back to you this time. Everyone sees the change.'}</p>
        </div>
      </Screen>
    );
  }

  if (st === 'declined') {
    return (
      <Screen
        top={<TopBar title="Request declined" backTo="/" />}
        footer={
          <>
            <Button onClick={askAgain}>Ask someone else</Button>
            <Button variant="link" size="lg" onClick={() => navigate('/activities', { replace: true })}>Keep it myself</Button>
          </>
        }
      >
        <StatusHero icon={<X size={42} strokeWidth={2.6} />} tone="danger" title={r.to === ANYONE ? 'No one could cover' : `${nameOf(r.to)} declined`} subtitle={`${giveLong(r)} is still yours.`} />
        <div className="mt-5 space-y-2">
          {r.declines.map((d) => (
            <div key={d.by} className="flex gap-3 rounded-2xl bg-subtle px-4 py-3">
              <Avatar user={user(d.by)} size="sm" />
              <div>
                <p className="font-extrabold">{nameOf(d.by)}</p>
                <p className="text-[15px] text-ink-2">{d.reason ? `“${d.reason}”` : 'No reason given'}</p>
              </div>
            </div>
          ))}
        </div>
      </Screen>
    );
  }

  return (
    <Screen
      top={<TopBar title={st === 'expired' ? 'Request expired' : 'Request cancelled'} backTo="/" />}
      footer={<Button variant="secondary" onClick={() => navigate('/activities', { replace: true })}>Back to activities</Button>}
    >
      <StatusHero
        icon={st === 'expired' ? <Clock size={38} /> : <X size={38} />}
        title={st === 'expired' ? 'This request expired' : 'Request cancelled'}
        subtitle={st === 'expired' ? `${giveLong(r)} passed before anyone answered.` : (r.cancelNote ?? 'You cancelled this request.')}
      />
      <div className="mt-5">
        <SummaryBox rows={rows} />
      </div>
    </Screen>
  );
}

/* ------------------------------ Person being asked ------------------------------ */

function RecipientView({ r }: { r: SwapRequest }) {
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<null | 'accept' | 'decline'>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const st = effectiveStatus(r, s.today);
  const nameOf = (id: string) => nameOfIn(s.users, id);
  const from = nameOf(r.from);
  const user = (id: string) => s.users.find((u) => u.id === id);
  const myDecline = r.declines.find((d) => d.by === me.id);
  const homeFooter = <Button variant="secondary" onClick={() => navigate('/', { replace: true })}>Back to home</Button>;

  if (canRespond(r, me.id, s.today)) {
    const block = blockingReason(s, r, me.id);
    const open = (k: 'accept' | 'decline') => {
      setMessage('');
      setError(null);
      setSheet(k);
    };
    const submit = () => {
      const err = s.respond(r.id, sheet === 'accept', message);
      if (err) return setError(err);
      setSheet(null);
    };
    const accepting = sheet === 'accept';
    const replies = accepting ? ACCEPT_REPLIES : DECLINE_REPLIES;

    return (
      <Screen
        top={<TopBar title={r.kind === 'swap' ? 'Swap request' : 'Cover request'} backTo="/" />}
        footer={
          <>
            <FooterHint>Nothing changes until you choose.</FooterHint>
            <Button disabled={!!block} onClick={() => open('accept')} icon={<Check size={20} strokeWidth={3} />}>
              {r.kind === 'swap' ? 'Accept swap' : 'Cover it'}
            </Button>
            <Button variant="danger-outline" onClick={() => open('decline')}>Decline</Button>
          </>
        }
      >
        <div className="flex items-center gap-4 pt-1">
          <Avatar user={user(r.from)} size="lg" />
          <div>
            <p className="text-[21px] font-extrabold leading-tight">{r.kind === 'swap' ? `${from} wants to swap` : `${from} needs a cover`}</p>
            <p className="text-ink-2">{timeAgo(r.createdAt)}</p>
          </div>
        </div>
        <div className="mt-5 rounded-2xl border-2 border-ink/85 px-4">
          <p className="pt-3 text-sm text-ink-2">You take</p>
          <p className="pb-3 text-[18px] font-extrabold">{giveLong(r)}</p>
          <div className="border-t border-line" />
          <p className="pt-3 text-sm text-ink-2">{from} takes</p>
          <p className="pb-3 text-[18px] font-extrabold">{r.kind === 'swap' ? `Your ${takeLong(r)}` : 'Nothing. This one is a favor.'}</p>
        </div>
        {r.note && <div className="mt-4"><Quote by={`${from}'s note`}>{r.note}</Quote></div>}
        {r.to === ANYONE && <div className="mt-3"><InlineNotice icon={<Info size={18} />}>Sent to everyone. The first to accept takes it.</InlineNotice></div>}
        {block && <div className="mt-3"><InlineNotice tone="danger">{block} This swap can't go ahead, but you can still decline.</InlineNotice></div>}

        <Sheet open={!!sheet} onClose={() => setSheet(null)} tone={accepting ? 'primary' : 'danger'} title={accepting ? (r.kind === 'swap' ? 'Accept the swap?' : `Cover for ${from}?`) : 'Decline the request?'}>
          <p className="text-[15px] text-ink-2">
            {accepting
              ? r.kind === 'swap'
                ? `You take ${giveLong(r)}. ${from} takes your ${takeLong(r)}.`
                : `You take ${giveLong(r)}.`
              : `${from} keeps ${giveLong(r)}.`}
          </p>
          <p className="mt-4 mb-2 text-sm font-bold">{accepting ? `Add a note for ${from} (optional)` : `Tell ${from} why (optional)`}</p>
          <div className="mb-3 flex flex-wrap gap-2">
            {replies.map((q) => (
              <Chip key={q} size="sm" selected={message === q} onClick={() => setMessage(message === q ? '' : q)}>
                {q}
              </Chip>
            ))}
          </div>
          <TextArea
            aria-label={accepting ? 'Note' : 'Reason'}
            placeholder={accepting ? 'Write a note' : 'Write a reason'}
            value={message}
            maxLength={140}
            onChange={(e) => setMessage(e.target.value)}
            hint={`${from} will see this.`}
          />
          {error && <div className="mt-2"><InlineNotice tone="danger">{error}</InlineNotice></div>}
          <div className="mt-5 flex gap-3">
            <Button variant="secondary" size="md" className="flex-1 !h-14 !rounded-2xl" onClick={() => setSheet(null)}>Cancel</Button>
            <Button variant={accepting ? 'primary' : 'danger'} size="md" className="flex-1 !h-14 !rounded-2xl" onClick={submit}>
              {accepting ? (r.kind === 'swap' ? 'Accept swap' : 'Cover it') : 'Decline'}
            </Button>
          </div>
        </Sheet>
      </Screen>
    );
  }

  // Already answered / closed.
  if (st === 'accepted' && r.respondedBy === me.id) {
    return (
      <Screen
        top={<TopBar title={r.kind === 'swap' ? 'Swap done' : 'Cover confirmed'} backTo="/" />}
        footer={
          <>
            <Button onClick={() => navigate('/activities', { replace: true })}>See my activities</Button>
            <Button variant="link" size="lg" onClick={() => navigate('/', { replace: true })}>Back to home</Button>
          </>
        }
      >
        <StatusHero icon={<Check size={42} strokeWidth={2.6} />} tone="primary" title={r.kind === 'swap' ? `You swapped with ${from}` : `You're covering for ${from}`} subtitle="Your schedule is updated." />
        <div className="mt-5">
          <PersonRow user={me} title="You" subtitle={giveLong(r)} right={<Tag>New</Tag>} />
          {r.kind === 'swap' && <PersonRow user={user(r.from)} title={from} subtitle={takeLong(r)} right={<Tag>New</Tag>} />}
          {r.acceptNote && <div className="mt-4"><Quote by="Your note">{r.acceptNote}</Quote></div>}
          <p className="mt-4 text-[15px] text-ink-2">You both see this change.</p>
        </div>
      </Screen>
    );
  }

  if (myDecline) {
    return (
      <Screen top={<TopBar title="Request declined" backTo="/" />} footer={homeFooter}>
        <StatusHero icon={<X size={40} />} title={st === 'pending' ? 'You passed on this one' : 'You declined'} subtitle={st === 'pending' ? 'Others can still pick it up.' : `${from} keeps ${giveLong(r)}.`} />
        <div className="mt-5">{myDecline.reason ? <Quote by={`Your reason (${from} can see this)`}>{myDecline.reason}</Quote> : <p className="text-center text-ink-2">{from} has been told.</p>}</div>
      </Screen>
    );
  }

  const closed =
    st === 'accepted'
      ? { icon: <ArrowLeftRight size={38} />, title: `${nameOf(r.respondedBy!)} took this one`, body: 'Nothing changes for you.' }
      : st === 'cancelled'
        ? { icon: <X size={38} />, title: `${from} cancelled this request`, body: r.cancelNote ?? 'Nothing changes for you.' }
        : { icon: <Clock size={38} />, title: 'This request expired', body: `${giveLong(r)} has passed.` };

  return (
    <Screen top={<TopBar title="Swap request" backTo="/" />} footer={homeFooter}>
      <StatusHero icon={closed.icon} title={closed.title} subtitle={closed.body} />
    </Screen>
  );
}
