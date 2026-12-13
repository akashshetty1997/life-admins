import { Pencil, Receipt } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { PersonRow } from '../components/Activity';
import { InlineNotice, Quote, SectionTitle, Tag } from '../components/Basics';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/Overlays';
import { Screen, TopBar } from '../components/Screen';
import { money, myEffect, pairBalance } from '../lib/bills';
import { shortDate, timeAgo } from '../lib/dates';
import { nameOf as nameOfIn } from '../lib/swaps';
import { useApp, useMe } from '../store/app';
import { useUI } from '../store/ui';
import { MissingScreen } from './ActivityDetail';

export default function BillDetail() {
  const { id = '' } = useParams();
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const toast = useUI((u) => u.toast);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const bill = s.bills.find((b) => b.id === id);
  const markBillSeen = useApp((x) => x.markBillSeen);

  useEffect(() => {
    if (bill && !bill.seenBy.includes(me.id)) markBillSeen(bill.id);
  }, [bill, me.id, markBillSeen]);

  if (!bill) return <MissingScreen title="This bill was deleted" body="Someone in your household removed it." backTo="/bills" />;

  const nameOf = (uid: string) => nameOfIn(s.users, uid);
  const you = (uid: string) => (uid === me.id ? 'You' : nameOf(uid));
  const payer = nameOf(bill.paidBy);
  const effect = myEffect(bill, me.id);
  const inIt = bill.paidBy === me.id || (bill.shares[me.id] ?? 0) > 0;
  const ids = s.users.map((u) => u.id).filter((uid) => (bill.shares[uid] ?? 0) > 0);
  const missing = Object.keys(bill.shares).filter((uid) => !s.users.some((u) => u.id === uid));

  return (
    <Screen
      top={
        <TopBar
          backTo="/bills"
          right={
            <Button size="md" variant="secondary" icon={<Pencil size={16} />} onClick={() => navigate(`/bills/${bill.id}/edit`)}>
              Edit
            </Button>
          }
        />
      }
      footer={
        <Button variant="danger-link" size="lg" onClick={() => setConfirmDelete(true)}>
          Delete bill
        </Button>
      }
    >
      <div className="flex items-start gap-4 pt-1">
        <span className="grid size-16 shrink-0 place-items-center rounded-3xl bg-subtle">
          <Receipt size={30} />
        </span>
        <div className="min-w-0">
          <h1 className="text-[28px] font-extrabold leading-tight md:text-[32px]">{bill.title}</h1>
          <p className="text-[34px] font-extrabold leading-tight tabular-nums">{money(bill.amount)}</p>
          <p className="mt-1 text-[15px] text-ink-2">
            Paid by {bill.paidBy === me.id ? 'you' : payer} on {shortDate(bill.date)}
          </p>
          {bill.updatedAt && bill.updatedBy && (
            <p className="text-[15px] text-ink-2">Last edited by {you(bill.updatedBy).replace('You', 'you')} {timeAgo(bill.updatedAt).toLowerCase()}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Tag>{bill.mode === 'equal' ? 'Split equally' : 'Exact amounts'}</Tag>
            <Tag>{ids.length} people</Tag>
          </div>
        </div>
      </div>

      <div className="mt-5">
        {!inIt ? (
          <InlineNotice>You're not part of this bill.</InlineNotice>
        ) : effect > 0 ? (
          <InlineNotice tone="primary">You get back {money(effect)} in total.</InlineNotice>
        ) : effect < 0 ? (
          <InlineNotice tone="danger">You owe {payer} {money(-effect)} for this.</InlineNotice>
        ) : (
          <InlineNotice>You paid for this yourself, so nobody owes you.</InlineNotice>
        )}
      </div>

      <SectionTitle>Who owes what</SectionTitle>
      <div>
        {ids.map((uid, i) => {
          const share = bill.shares[uid];
          const isPayer = uid === bill.paidBy;
          // Balances are per pair, not per bill: "settled" means they're all square with the payer now.
          const settled = !isPayer && pairBalance(s, bill.paidBy, uid) <= 0;
          const toPayer = bill.paidBy === me.id ? 'you' : payer;
          return (
            <PersonRow
              key={uid}
              user={s.users.find((u) => u.id === uid)}
              title={uid === me.id ? `${nameOf(uid)} (you)` : nameOf(uid)}
              subtitle={isPayer ? `Paid ${money(bill.amount)} · own share` : settled ? undefined : `${uid === me.id ? 'Owe' : 'Owes'} ${toPayer}`}
              right={
                <span className="flex items-center gap-2">
                  {settled && <Tag tone="primary">Settled</Tag>}
                  <span className="text-[17px] font-extrabold text-ink tabular-nums">{money(share)}</span>
                </span>
              }
              divider={i < ids.length - 1}
            />
          );
        })}
        {!ids.includes(bill.paidBy) && (
          <p className="mt-2 text-[15px] text-ink-2">{you(bill.paidBy)} paid but {bill.paidBy === me.id ? "aren't" : "isn't"} part of the split.</p>
        )}
        {missing.length > 0 && <p className="mt-2 text-sm text-ink-2">Includes someone who left the household.</p>}
      </div>

      {bill.note && (
        <div className="mt-5">
          <Quote by={`${you(bill.createdBy) === 'You' ? 'Your' : `${nameOf(bill.createdBy)}'s`} note`}>{bill.note}</Quote>
        </div>
      )}

      <p className="mt-6 text-sm text-ink-3">
        Added by {you(bill.createdBy).replace('You', 'you')} {timeAgo(bill.createdAt).toLowerCase()}.
      </p>

      <ConfirmDialog
        open={confirmDelete}
        tone="danger"
        title={`Delete “${bill.title}”?`}
        body="Balances for everyone in it go back to how they were before. You can undo right after."
        confirmLabel="Delete"
        onConfirm={() => {
          const b = s.deleteBill(bill.id);
          navigate('/bills', { replace: true });
          if (b) toast({ message: `${b.title} deleted`, action: { label: 'Undo', run: () => useApp.getState().restoreBill(b) } });
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}
