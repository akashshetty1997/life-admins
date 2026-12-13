import { Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Avatar, Chip, InlineNotice } from '../components/Basics';
import { Button } from '../components/Button';
import { FieldError, MoneyInput, TextArea, TextField } from '../components/Field';
import { ConfirmDialog } from '../components/Overlays';
import { FooterHint, Screen, TopBar, useGoBack } from '../components/Screen';
import { billErrors, money, parseMoney, splitEqual, sumShares, toInput } from '../lib/bills';
import { cx } from '../lib/cx';
import { joinNames } from '../lib/schedule';
import { useApp, useMe } from '../store/app';
import { useUI } from '../store/ui';
import type { BillDraft, SplitMode } from '../types';
import { MissingScreen } from './ActivityDetail';

interface Form {
  title: string;
  amount: string;
  paidBy: string;
  date: string;
  mode: SplitMode;
  people: string[];
  exact: Record<string, string>;
  note: string;
}

type Dialog = null | 'add' | 'delete' | 'discard';

export default function BillForm() {
  const { id } = useParams();
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const goBack = useGoBack('/bills');
  const toast = useUI((u) => u.toast);
  const existing = id ? s.bills.find((b) => b.id === id) : undefined;

  const initial = useMemo<Form>(
    () =>
      existing
        ? {
            title: existing.title,
            amount: toInput(existing.amount),
            paidBy: existing.paidBy,
            date: existing.date,
            mode: existing.mode,
            people: s.users.map((u) => u.id).filter((uid) => uid in existing.shares),
            exact: Object.fromEntries(Object.entries(existing.shares).map(([k, v]) => [k, toInput(v)])),
            note: existing.note ?? '',
          }
        : { title: '', amount: '', paidBy: me.id, date: s.today, mode: 'equal', people: s.users.map((u) => u.id), exact: {}, note: '' },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );
  const [f, setF] = useState<Form>(initial);
  const [submitted, setSubmitted] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (id && !existing) return <MissingScreen title="This bill was deleted" body="Someone in your household removed it." backTo="/bills" />;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setSaveError(null);
    setF((prev) => ({ ...prev, [k]: v }));
  };
  const nameOf = (uid: string) => (uid === me.id ? 'You' : s.users.find((u) => u.id === uid)?.name ?? 'Someone');

  const parsed = parseMoney(f.amount);
  const amountBad = f.amount.trim() !== '' && parsed == null;
  const amount = parsed ?? 0;
  const ordered = s.users.map((u) => u.id).filter((uid) => f.people.includes(uid));
  const shares =
    f.mode === 'equal' ? splitEqual(amount, ordered) : Object.fromEntries(ordered.map((uid) => [uid, parseMoney(f.exact[uid] ?? '') ?? 0]));
  const draft: BillDraft = { title: f.title, amount, paidBy: f.paidBy, date: f.date, mode: f.mode, shares, note: f.note };
  const errors = billErrors(draft, s.users, s.today);
  if (amountBad) errors.amount = 'Enter an amount like 12.50 (up to 2 decimals).';
  const show = (k: keyof typeof errors) => (submitted ? errors[k] : null);
  const ok = Object.keys(errors).length === 0;
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);

  const remaining = amount - sumShares(shares);
  // The "left to assign" line under the split already says this, so don't repeat it as an error.
  const sumError = f.mode === 'exact' && !!errors.shares && /to assign|more than the bill/.test(errors.shares);
  // Exact amounts that don't add up can't be saved, so the Save button is off until they do (the hint says why).
  const unbalanced = f.mode === 'exact' && amount > 0 && ordered.length > 0 && remaining !== 0;
  const base = ordered.length ? Math.floor(amount / ordered.length) : 0;
  const paysMore = f.mode === 'equal' ? ordered.filter((uid) => shares[uid] > base) : [];

  const togglePerson = (uid: string) => set('people', f.people.includes(uid) ? f.people.filter((x) => x !== uid) : [...f.people, uid]);
  const setMode = (mode: SplitMode) => {
    if (mode === 'exact' && f.mode === 'equal' && amount > 0) {
      // Start from the even split so people only adjust what's different.
      const even = splitEqual(amount, ordered);
      setF((prev) => ({ ...prev, mode, exact: Object.fromEntries(ordered.map((uid) => [uid, toInput(even[uid])])) }));
    } else set('mode', mode);
  };

  const back = () => (dirty ? setDialog('discard') : goBack());
  const save = () => {
    setSubmitted(true);
    if (!ok) return;
    if (!existing) return setDialog('add');
    const err = s.updateBill(existing.id, draft);
    if (err) return setSaveError(err);
    toast({ message: 'Changes saved' });
    goBack();
  };
  const commitAdd = () => {
    setDialog(null);
    const res = s.addBill(draft);
    if (res.error) return setSaveError(res.error);
    toast({ message: `${draft.title.trim()} added` });
    navigate('/bills', { replace: true });
  };

  const others = ordered.filter((uid) => uid !== me.id).map((uid) => nameOf(uid));

  return (
    <Screen
      top={<TopBar title={existing ? 'Edit bill' : 'New bill'} onBack={back} />}
      footer={
        <>
          {unbalanced && <FooterHint>Amounts need to add up to {money(amount)} before you can save.</FooterHint>}
          <Button onClick={save} disabled={unbalanced} icon={existing ? undefined : <Plus size={20} strokeWidth={2.6} />}>
            {existing ? 'Save changes' : 'Save bill'}
          </Button>
          {existing && (
            <Button variant="danger-link" size="lg" onClick={() => setDialog('delete')}>
              Delete bill
            </Button>
          )}
        </>
      }
    >
      <TextField
        className="pt-1"
        placeholder="What was it for?"
        aria-label="Bill title"
        value={f.title}
        maxLength={60}
        onChange={(e) => set('title', e.target.value)}
        error={show('title')}
      />
      <MoneyInput className="mt-3" aria-label="Amount" value={f.amount} onChange={(e) => set('amount', e.target.value)} error={amountBad ? errors.amount : show('amount')} />

      <h2 className="mt-6 mb-2 text-sm font-bold">Who paid?</h2>
      <div className="flex flex-wrap gap-2">
        {s.users.map((u) => (
          <Chip key={u.id} selected={f.paidBy === u.id} onClick={() => set('paidBy', u.id)}>
            {u.id === me.id ? 'You' : u.name}
          </Chip>
        ))}
      </div>

      <TextField
        className="mt-6"
        label="When?"
        type="date"
        max={s.today}
        value={f.date}
        onChange={(e) => set('date', e.target.value)}
        error={show('date') ?? (f.date > s.today ? errors.date : null)}
      />

      <h2 className="mt-6 mb-2 text-sm font-bold">Split between</h2>
      <div className="flex flex-wrap gap-2">
        {s.users.map((u) => (
          <Chip key={u.id} selected={f.people.includes(u.id)} onClick={() => togglePerson(u.id)}>
            {u.id === me.id ? 'You' : u.name}
          </Chip>
        ))}
      </div>

      <h2 className="mt-6 mb-2 text-sm font-bold">How?</h2>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="How to split">
        <Chip selected={f.mode === 'equal'} onClick={() => setMode('equal')}>Equally</Chip>
        <Chip selected={f.mode === 'exact'} onClick={() => setMode('exact')}>Exact amounts</Chip>
      </div>

      <div className="mt-4 rounded-2xl border-2 border-ink/85 px-4">
        {ordered.length === 0 ? (
          <p className="py-4 text-[15px] text-ink-2">Pick who shares this bill.</p>
        ) : (
          ordered.map((uid, i) => {
            const u = s.users.find((x) => x.id === uid)!;
            return (
              <div key={uid} className={cx('flex items-center gap-3 py-3', i > 0 && 'border-t border-line')}>
                <Avatar user={u} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{nameOf(uid)}</span>
                  {uid === f.paidBy && <span className="block text-sm text-ink-2">paid {amount ? money(amount) : ''}</span>}
                </span>
                {f.mode === 'equal' ? (
                  <span className="text-[17px] font-extrabold tabular-nums">{money(shares[uid] ?? 0)}</span>
                ) : (
                  <MoneyInput
                    size="sm"
                    className="w-32"
                    aria-label={`${u.name}'s share`}
                    value={f.exact[uid] ?? ''}
                    invalid={submitted && !(shares[uid] > 0)}
                    onChange={(e) => set('exact', { ...f.exact, [uid]: e.target.value })}
                  />
                )}
              </div>
            );
          })
        )}
      </div>
      {f.mode === 'exact' && amount > 0 && ordered.length > 0 && (
        <p role={submitted && sumError ? 'alert' : undefined} className={cx('mt-2 text-[15px] font-semibold', remaining === 0 ? 'text-primary' : submitted ? 'text-danger' : 'text-warn')}>
          {remaining === 0 ? 'Adds up to the total.' : remaining > 0 ? `${money(remaining)} left to assign` : `${money(-remaining)} over the total`}
        </p>
      )}
      {f.mode === 'equal' && paysMore.length > 0 && (
        <p className="mt-2 text-[15px] text-ink-2">
          {money(amount)} doesn't split evenly, so {joinNames(paysMore.map(nameOf))} {paysMore.length === 1 && paysMore[0] !== me.id ? 'pays' : 'pay'} 1¢ more.
        </p>
      )}
      {show('shares') && !sumError && <FieldError>{errors.shares}</FieldError>}

      <TextArea
        className="mt-5"
        placeholder="Add a note (optional)"
        aria-label="Note"
        value={f.note}
        maxLength={140}
        onChange={(e) => set('note', e.target.value)}
        hint="Like “Akash was away for a week.”"
      />
      {saveError && <div className="mt-3"><InlineNotice tone="danger">{saveError}</InlineNotice></div>}

      <ConfirmDialog
        open={dialog === 'add'}
        title={`Add “${f.title.trim()}”?`}
        body={
          <>
            {money(amount)} paid by {f.paidBy === me.id ? 'you' : nameOf(f.paidBy)}, split {f.mode === 'equal' ? 'equally' : 'by exact amounts'} between {ordered.length}.
            {others.length > 0 && ` ${joinNames(others)} will be notified.`}
          </>
        }
        confirmLabel="Add bill"
        onConfirm={commitAdd}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'delete'}
        tone="danger"
        title={`Delete “${existing?.title}”?`}
        body={`Balances for everyone in it go back to how they were before. You can undo right after.`}
        confirmLabel="Delete"
        onConfirm={() => {
          const b = s.deleteBill(existing!.id);
          navigate('/bills', { replace: true });
          if (b) toast({ message: `${b.title} deleted`, action: { label: 'Undo', run: () => useApp.getState().restoreBill(b) } });
        }}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'discard'}
        tone="danger"
        icon={<X size={22} />}
        title="Discard your changes?"
        body="You'll lose what you've entered on this screen."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setDialog(null);
          goBack();
        }}
        onCancel={() => setDialog(null)}
      />
    </Screen>
  );
}
