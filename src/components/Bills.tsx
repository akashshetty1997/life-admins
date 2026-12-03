import { Banknote, ChevronRight, Receipt, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { money, myEffect, pairBalance, parseMoney, toInput } from '../lib/bills';
import { cx } from '../lib/cx';
import { shortDate, timeAgo } from '../lib/dates';
import { nameOf as nameOfIn } from '../lib/swaps';
import { useApp } from '../store/app';
import { useUI } from '../store/ui';
import type { Bill, Payment, User } from '../types';
import { Chip, InlineNotice } from './Basics';
import { Button } from './Button';
import { MoneyInput } from './Field';
import { ConfirmDialog, Sheet } from './Overlays';

/** What a bill means for me, coloured: green when I get money back, red when I owe. */
export function EffectText({ cents, className }: { cents: number; className?: string }) {
  if (cents === 0) return <span className={cx('text-ink-3', className)}>not involved</span>;
  // Label and amount stack on phones so the bill title keeps its room.
  return (
    <span className={cx('flex flex-col items-end leading-tight sm:flex-row sm:gap-1', cents > 0 ? 'text-primary' : 'text-danger', className)}>
      <span className="text-[13px] sm:text-[inherit]">{cents > 0 ? 'you lent' : 'you owe'}</span>
      <b className="font-extrabold">{money(Math.abs(cents))}</b>
    </span>
  );
}

export function BillRow({ bill, me, users, unread, onOpen }: { bill: Bill; me: string; users: User[]; unread?: boolean; onOpen: () => void }) {
  const payer = bill.paidBy === me ? 'You' : nameOfIn(users, bill.paidBy);
  const effect = bill.paidBy === me && (bill.shares[me] ?? 0) === bill.amount ? 0 : myEffect(bill, me);
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-4 border-b border-line py-3.5 text-left hover:bg-subtle/60">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-subtle text-ink">
        <Receipt size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-[17px] font-extrabold">{bill.title}</span>
          {unread && <span className="size-2.5 shrink-0 rounded-full bg-danger" aria-label="New" />}
        </span>
        <span className="block truncate text-[15px] text-ink-2">
          {payer} paid {money(bill.amount)} · {shortDate(bill.date)}
        </span>
      </span>
      <EffectText cents={effect} className="shrink-0 text-right text-[15px]" />
      <ChevronRight size={20} className="shrink-0 text-ink-3" />
    </button>
  );
}

export function PaymentRow({ payment, me, users, unread, onOpen }: { payment: Payment; me: string; users: User[]; unread?: boolean; onOpen: () => void }) {
  const who = (id: string) => (id === me ? 'You' : nameOfIn(users, id));
  const to = payment.to === me ? 'you' : nameOfIn(users, payment.to);
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-4 border-b border-line py-3.5 text-left hover:bg-subtle/60">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Banknote size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-[17px] font-extrabold">
            {who(payment.from)} paid {to}
          </span>
          {unread && <span className="size-2.5 shrink-0 rounded-full bg-danger" aria-label="New" />}
        </span>
        <span className="block truncate text-[15px] text-ink-2">Payment · {shortDate(payment.date)}</span>
      </span>
      <span className="shrink-0 text-[15px] font-extrabold">{money(payment.amount)}</span>
      <ChevronRight size={20} className="shrink-0 text-ink-3" />
    </button>
  );
}

/**
 * Record money changing hands with one roommate. Works in whichever direction the debt goes:
 * "Pay Ratan" when I owe, "Did Ratan pay you?" when they owe me.
 */
export function SettleSheet({ other, onClose }: { other: User | null; onClose: () => void }) {
  const s = useApp();
  const me = s.currentUserId!;
  const toast = useUI((u) => u.toast);
  const balance = other ? pairBalance(s, me, other.id) : 0;
  const owed = Math.abs(balance);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [lastOther, setLastOther] = useState<string | null>(null);

  // Reset the amount to the full balance each time the sheet opens for someone.
  if ((other?.id ?? null) !== lastOther) {
    setLastOther(other?.id ?? null);
    setText(owed ? toInput(owed) : '');
    setError(null);
  }
  if (!other) return null;

  const iOwe = balance < 0;
  const amount = parseMoney(text);
  const submit = () => {
    if (amount == null || amount <= 0) return setError('Enter an amount above $0, like 12.50.');
    const err = s.recordPayment({ from: iOwe ? me : other.id, to: iOwe ? other.id : me, amount });
    if (err) return setError(err);
    onClose();
    toast({ message: iOwe ? `Recorded ${money(amount)} to ${other.name}` : `Recorded ${money(amount)} from ${other.name}` });
  };

  return (
    <Sheet open onClose={onClose} tone="primary" icon={<Banknote size={24} />} title={iOwe ? `Pay ${other.name}` : `Did ${other.name} pay you?`}>
      <p className="text-[15px] text-ink-2">
        {iOwe
          ? `You owe ${other.name} ${money(owed)}. Pay them however you like (cash, Venmo, bank), then record it here.`
          : `${other.name} owes you ${money(owed)}. Record it once you've got the money.`}
      </p>
      <MoneyInput
        className="mt-4"
        aria-label="Payment amount"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
        error={error}
        hint={amount != null && amount > 0 && amount < owed ? `Partial payment. ${money(owed - amount)} will still be owed.` : undefined}
      />
      <div className="mt-3 flex gap-2">
        <Chip size="sm" selected={amount === owed} onClick={() => { setText(toInput(owed)); setError(null); }}>
          Full amount {money(owed)}
        </Chip>
        {owed >= 200 && (
          <Chip size="sm" selected={amount === Math.round(owed / 2)} onClick={() => { setText(toInput(Math.round(owed / 2))); setError(null); }}>
            Half
          </Chip>
        )}
      </div>
      <Button className="mt-5" onClick={submit}>
        Record {amount != null && amount > 0 ? money(amount) : ''} payment
      </Button>
    </Sheet>
  );
}

/** Details of a recorded payment, with a (red) way to remove it if it was a mistake. */
export function PaymentSheet({ payment, onClose }: { payment: Payment | null; onClose: () => void }) {
  const s = useApp();
  const me = s.currentUserId!;
  const toast = useUI((u) => u.toast);
  const [confirm, setConfirm] = useState(false);
  if (!payment) return null;
  const who = (id: string) => (id === me ? 'You' : nameOfIn(s.users, id));
  const toWho = payment.to === me ? 'you' : nameOfIn(s.users, payment.to);
  const involved = payment.from === me || payment.to === me;

  return (
    <>
      <Sheet open={!confirm} onClose={onClose} title={`${who(payment.from)} paid ${toWho} ${money(payment.amount)}`}>
        <p className="text-[15px] text-ink-2">
          {shortDate(payment.date)} · recorded by {payment.createdBy === me ? 'you' : nameOfIn(s.users, payment.createdBy)} {timeAgo(payment.createdAt).toLowerCase()}
        </p>
        {!involved && <div className="mt-4"><InlineNotice>This payment is between two other roommates. It doesn't change your balance.</InlineNotice></div>}
        <div className="mt-5 space-y-2">
          {involved && (
            <Button variant="danger-outline" icon={<Trash2 size={18} />} onClick={() => setConfirm(true)}>
              Delete payment
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </Sheet>
      <ConfirmDialog
        open={confirm}
        tone="danger"
        title="Delete this payment?"
        body={`${money(payment.amount)} goes back onto the balance between ${who(payment.from) === 'You' ? 'you' : who(payment.from)} and ${toWho}.`}
        confirmLabel="Delete"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          const p = s.deletePayment(payment.id);
          setConfirm(false);
          onClose();
          if (p) toast({ message: 'Payment deleted', action: { label: 'Undo', run: () => useApp.getState().restorePayment(p) } });
        }}
      />
    </>
  );
}
