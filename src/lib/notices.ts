import type { Bill, Payment } from '../types';
import { money, pairBalance } from './bills';
import { nameOf, swapNotices, type Notice, type Slice } from './swaps';

export interface NoticeSlice extends Slice {
  bills: Bill[];
  payments: Payment[];
}

const RECENT_MS = 14 * 24 * 60 * 60 * 1000;

/** "Ratan still owes you $5.00" / "You owe Ratan $5.00" / "You're all square with Ratan" */
export function balanceLine(s: NoticeSlice, me: string, other: string) {
  const n = pairBalance(s, me, other);
  const who = nameOf(s.users, other);
  if (n > 0) return `${who} owes you ${money(n)}`;
  if (n < 0) return `You owe ${who} ${money(-n)}`;
  return `You're all square with ${who}`;
}

/** Bills and payments a roommate added that involve me. */
function billNotices(s: NoticeSlice, me: string, now: number): Notice[] {
  const out: Notice[] = [];
  const name = (id: string) => nameOf(s.users, id);

  for (const b of s.bills) {
    const by = b.updatedBy ?? b.createdBy;
    const inIt = b.paidBy === me || (b.shares[me] ?? 0) > 0;
    if (!inIt || by === me) continue;
    const at = b.updatedAt ?? b.createdAt;
    const unread = !b.seenBy.includes(me);
    if (!unread && now - at > RECENT_MS) continue;
    const back = b.amount - (b.shares[me] ?? 0);
    // If I still owe the payer, the alert opens settle-up straight away so I can pay from it.
    const canPay = b.paidBy !== me && pairBalance(s, me, b.paidBy) < 0;
    out.push({
      id: `bill:${b.id}:${at}`,
      href: canPay ? `/bills?settle=${b.paidBy}&bill=${b.id}` : `/bills/${b.id}`,
      group: unread ? 'update' : 'earlier',
      other: by,
      unread,
      at,
      title: `${name(by)} ${b.updatedAt ? 'updated' : 'added'} ${b.title}`,
      body: b.paidBy === me ? `You paid ${money(b.amount)}. You get back ${money(back)}.` : `You owe ${name(b.paidBy)} ${money(b.shares[me] ?? 0)}.${canPay ? ' Tap to settle up.' : ''}`,
    });
  }

  for (const p of s.payments) {
    if ((p.from !== me && p.to !== me) || p.createdBy === me) continue;
    const unread = !p.seenBy.includes(me);
    if (!unread && now - p.createdAt > RECENT_MS) continue;
    const other = p.from === me ? p.to : p.from;
    out.push({
      id: `pay:${p.id}`,
      href: '/bills',
      group: unread ? 'update' : 'earlier',
      other,
      unread,
      at: p.createdAt,
      title: p.to === me ? `${name(p.from)} paid you ${money(p.amount)}` : `${name(p.to)} recorded your ${money(p.amount)} payment`,
      body: `${balanceLine(s, me, other)}.`,
    });
  }
  return out;
}

/** Everything the inbox, the bell badge and the push banner show for one user, newest first. */
export function noticesFor(s: NoticeSlice, me: string, now = Date.now()): Notice[] {
  return [...swapNotices(s, me), ...billNotices(s, me, now)].sort((a, b) => b.at - a.at);
}
