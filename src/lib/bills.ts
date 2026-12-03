import type { Bill, BillDraft, Cents, ISODate, Payment, User } from '../types';

export const MAX_BILL: Cents = 1_000_000; // $10,000

/** 1234 -> "$12.34" */
export const money = (c: Cents) =>
  `${c < 0 ? '-' : ''}$${(Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Cents as the plain text shown in an input: 1500 -> "15.00". */
export const toInput = (c: Cents) => (c / 100).toFixed(2);

/** "12.5", "$1,200", "0.99" -> cents. Returns null when it isn't a valid amount (or has more than 2 decimals). */
export function parseMoney(text: string): Cents | null {
  const t = text.trim().replace(/[$,\s]/g, '');
  if (!/^\d*\.?\d{0,2}$/.test(t) || t === '' || t === '.') return null;
  return Math.round(parseFloat(t) * 100);
}

/** Split `total` evenly. Leftover cents go to the first people in `ids`, one each. */
export function splitEqual(total: Cents, ids: string[]): Record<string, Cents> {
  if (!ids.length) return {};
  const base = Math.floor(total / ids.length);
  const extra = total - base * ids.length;
  return Object.fromEntries(ids.map((id, i) => [id, base + (i < extra ? 1 : 0)]));
}

export const sumShares = (shares: Record<string, Cents>) => Object.values(shares).reduce((a, b) => a + b, 0);
export const people = (b: Pick<Bill, 'shares'>) => Object.keys(b.shares).filter((id) => b.shares[id] > 0);

interface Ledger {
  bills: Bill[];
  payments: Payment[];
}

/** How much `other` owes `me`. Negative means I owe them. */
export function pairBalance({ bills, payments }: Ledger, me: string, other: string): Cents {
  let n = 0;
  for (const b of bills) {
    if (b.paidBy === me) n += b.shares[other] ?? 0;
    else if (b.paidBy === other) n -= b.shares[me] ?? 0;
  }
  for (const p of payments) {
    if (p.from === other && p.to === me) n -= p.amount;
    else if (p.from === me && p.to === other) n += p.amount;
  }
  return n;
}

/** My overall balance: positive = I'm owed, negative = I owe. */
export const netBalance = (l: Ledger, users: User[], me: string) =>
  users.filter((u) => u.id !== me).reduce((sum, u) => sum + pairBalance(l, me, u.id), 0);

/** What a bill means for me: positive = I lent, negative = I borrowed, 0 = settled / not in it. */
export function myEffect(b: Bill, me: string): Cents {
  if (b.paidBy === me) return b.amount - (b.shares[me] ?? 0);
  return -(b.shares[me] ?? 0);
}

/** Problems with a bill, keyed by field. Empty object = OK to save. */
export function billErrors(d: BillDraft, users: User[], today: ISODate) {
  const e: Partial<Record<'title' | 'amount' | 'paidBy' | 'date' | 'shares', string>> = {};
  const title = d.title.trim();
  if (!title) e.title = 'Say what the bill is for.';
  else if (title.length > 40) e.title = 'Keep it under 40 characters.';

  if (!(d.amount > 0)) e.amount = 'Enter an amount above $0.';
  else if (d.amount > MAX_BILL) e.amount = `Bills can be up to ${money(MAX_BILL)}.`;

  if (!users.some((u) => u.id === d.paidBy)) e.paidBy = 'Pick who paid.';
  if (!d.date) e.date = 'Pick a date.';
  else if (d.date > today) e.date = "The date can't be in the future.";

  const ids = Object.keys(d.shares);
  if (ids.length === 0) e.shares = 'Pick who shares this bill.';
  else if (!ids.some((id) => id !== d.paidBy)) e.shares = 'Add at least one other person, or nobody owes anything.';
  else if (ids.some((id) => !users.some((u) => u.id === id))) e.shares = 'Someone in this split left the household.';
  else if (d.amount > 0 && d.mode === 'exact') {
    if (ids.some((id) => !(d.shares[id] > 0))) e.shares = 'Enter an amount for everyone selected, or unselect them.';
    else {
      const diff = d.amount - sumShares(d.shares);
      if (diff > 0) e.shares = `${money(diff)} still to assign.`;
      else if (diff < 0) e.shares = `That's ${money(-diff)} more than the bill.`;
    }
  }
  return e;
}
