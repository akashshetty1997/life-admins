import type { Activity, EffectiveStatus, ISODate, Override, SwapRequest, User } from '../types';
import { ANYONE } from '../types';
import { dow, longDate } from './dates';
import { findOccurrence, parseKey } from './schedule';

export interface Slice {
  users: User[];
  requests: SwapRequest[];
  today: ISODate;
  activities: Activity[];
  overrides: Record<string, Override>;
}

export const nameOf = (users: User[], id: string) =>
  id === ANYONE ? 'Anyone' : (users.find((u) => u.id === id)?.name ?? 'Someone');

/** A pending request whose dates have passed counts as expired. */
export function effectiveStatus(r: SwapRequest, today: ISODate): EffectiveStatus {
  if (r.status !== 'pending') return r.status;
  const g = parseKey(r.give).date;
  const t = r.take ? parseKey(r.take).date : null;
  if (g < today || (t && t < today)) return 'expired';
  return 'pending';
}

export const isOpen = (r: SwapRequest, today: ISODate) => effectiveStatus(r, today) === 'pending';

export function canRespond(r: SwapRequest, userId: string, today: ISODate) {
  return (
    isOpen(r, today) &&
    r.from !== userId &&
    (r.to === userId || (r.to === ANYONE && !r.declines.some((d) => d.by === userId)))
  );
}

export const openOutgoingFor = (requests: SwapRequest[], key: string, today: ISODate) =>
  requests.find((r) => r.give === key && isOpen(r, today));

export const openIncomingFor = (requests: SwapRequest[], key: string, userId: string, today: ISODate) =>
  requests.find((r) => r.take === key && canRespond(r, userId, today));

export const giveShort = (r: SwapRequest) => `${r.giveName}, ${dow(parseKey(r.give).date)}`;
export const giveLong = (r: SwapRequest) => `${r.giveName}, ${longDate(parseKey(r.give).date)}`;
export const takeShort = (r: SwapRequest) => (r.take ? `${r.takeName}, ${dow(parseKey(r.take).date)}` : '');
export const takeLong = (r: SwapRequest) => (r.take ? `${r.takeName}, ${longDate(parseKey(r.take).date)}` : '');

/** Why this request can no longer be accepted, or null if it can. */
export function blockingReason(s: Slice, r: SwapRequest, accepterId: string): string | null {
  const from = nameOf(s.users, r.from);
  const give = findOccurrence(s.activities, s.overrides, r.give);
  if (!give) return `${r.giveName} was removed from the schedule.`;
  if (give.assignee !== r.from) return `${giveLong(r)} is no longer ${from}'s turn.`;
  if (give.done) return `${from} already finished ${r.giveName}.`;
  if (r.kind === 'swap' && r.take) {
    const take = findOccurrence(s.activities, s.overrides, r.take);
    if (!take) return `${r.takeName} was removed from the schedule.`;
    if (take.assignee !== accepterId) return `Your ${takeLong(r)} was already swapped or reassigned.`;
    if (take.done) return `You already finished ${r.takeName}.`;
  }
  return null;
}

export type NoticeGroup = 'answer' | 'update' | 'waiting' | 'earlier';

export interface Notice {
  id: string;
  /** Where tapping it goes. */
  href: string;
  group: NoticeGroup;
  /** The other person involved, for the avatar. */
  other: string;
  title: string;
  body: string;
  unread: boolean;
  at: number;
}

/** Swap-request notices for one user (see lib/notices for the full list). */
export function swapNotices(s: Slice, me: string): Notice[] {
  const out: Notice[] = [];
  const name = (id: string) => nameOf(s.users, id);

  for (const r of s.requests) {
    const st = effectiveStatus(r, s.today);
    const at = r.respondedAt ?? r.createdAt;
    const base = { id: `${r.id}:${st}`, href: `/swap/${r.id}`, at };

    if (r.from === me) {
      const toName = r.to === ANYONE ? 'a roommate' : name(r.to);
      const lastDecline = r.declines[r.declines.length - 1];
      if (st === 'pending') {
        out.push({ ...base, group: 'waiting', other: r.to, unread: false, title: `Waiting for ${toName}`,
          body: r.kind === 'swap' ? `${giveShort(r)} for their ${takeShort(r)}` : `Cover for ${giveLong(r)}` });
      } else if (st === 'accepted') {
        const by = name(r.respondedBy!);
        out.push({ ...base, group: 'update', other: r.respondedBy!, unread: !r.seenByRequester,
          title: r.kind === 'swap' ? `${by} accepted your swap` : `${by} is covering for you`,
          body: r.acceptNote ? `“${r.acceptNote}”` : r.kind === 'swap' ? `You now have ${takeLong(r)}.` : `${giveLong(r)} is off your list.` });
      } else if (st === 'declined') {
        out.push({ ...base, group: 'update', other: lastDecline?.by ?? r.to, unread: !r.seenByRequester,
          title: r.to === ANYONE ? 'No one could cover' : `${name(r.to)} declined your request`,
          body: lastDecline?.reason ? `“${lastDecline.reason}”` : `${giveLong(r)} is still yours.` });
      } else if (st === 'cancelled') {
        out.push({ ...base, group: 'earlier', other: r.to, unread: false, title: 'Request cancelled',
          body: r.cancelNote ?? `You cancelled your request for ${giveLong(r)}.` });
      } else {
        out.push({ ...base, group: 'earlier', other: r.to, unread: false, title: 'Request expired',
          body: `${giveLong(r)} passed before anyone answered.` });
      }
      continue;
    }

    if (r.to !== me && r.to !== ANYONE) continue;
    const from = name(r.from);
    const iDeclined = r.declines.some((d) => d.by === me);

    if (canRespond(r, me, s.today)) {
      out.push({ ...base, id: `${r.id}:incoming`, group: 'answer', other: r.from, unread: true,
        title: r.kind === 'swap' ? `${from} sent you a swap request` : r.to === ANYONE ? `${from} needs someone to cover` : `${from} asked you to cover`,
        body: r.kind === 'swap' ? `${giveShort(r)} for your ${takeShort(r)}` : r.to === ANYONE ? `${giveLong(r)}. First to accept takes it.` : giveLong(r) });
    } else if (st === 'accepted' && r.respondedBy === me) {
      out.push({ ...base, group: 'earlier', other: r.from, unread: false,
        title: r.kind === 'swap' ? `You swapped with ${from}` : `You're covering for ${from}`, body: `You have ${giveLong(r)} now.` });
    } else if (st === 'accepted') {
      out.push({ ...base, group: 'earlier', other: r.respondedBy!, unread: false,
        title: `${name(r.respondedBy!)} took ${from}'s ${r.giveName}`, body: 'Nothing changes for you.' });
    } else if (iDeclined) {
      out.push({ ...base, group: 'earlier', other: r.from, unread: false, title: `You declined ${from}'s request`, body: giveLong(r) });
    } else if (st === 'cancelled') {
      out.push({ ...base, group: 'earlier', other: r.from, unread: false, title: `${from} cancelled a request`, body: r.cancelNote ?? giveLong(r) });
    } else if (st === 'expired') {
      out.push({ ...base, group: 'earlier', other: r.from, unread: false, title: `${from}'s request expired`, body: giveLong(r) });
    }
  }
  return out;
}
