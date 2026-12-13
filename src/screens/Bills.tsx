import { CircleCheck, Plus, Receipt } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { PersonRow } from '../components/Activity';
import { Avatar, EmptyState, SectionTitle } from '../components/Basics';
import { BillRow, PaymentRow, PaymentSheet, SettleSheet } from '../components/Bills';
import { Button } from '../components/Button';
import { Screen, TopBar } from '../components/Screen';
import { money, netBalance, pairBalance } from '../lib/bills';
import { cx } from '../lib/cx';
import { useApp, useMe } from '../store/app';
import type { Bill, Payment, User } from '../types';
import { format, parseISO } from 'date-fns';

type Item = { kind: 'bill'; at: string; created: number; bill: Bill } | { kind: 'payment'; at: string; created: number; payment: Payment };

export default function Bills() {
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const [settleWith, setSettleWith] = useState<User | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const markPaymentsSeen = useApp((x) => x.markPaymentsSeen);

  // A "you owe" alert links here with ?settle=<payer>&bill=<id>: mark that bill seen and open settle-up.
  const [params, setParams] = useSearchParams();
  const markBillSeen = useApp((x) => x.markBillSeen);
  useEffect(() => {
    const who = params.get('settle');
    const billId = params.get('bill');
    if (!who && !billId) return;
    if (billId) markBillSeen(billId);
    const u = s.users.find((x) => x.id === who);
    if (u && pairBalance(s, me.id, u.id) < 0) setSettleWith(u);
    setParams({}, { replace: true });
  }, [params, setParams, markBillSeen, s, me.id]);

  // Opening Bills counts as having seen any payments roommates recorded with you.
  useEffect(() => {
    markPaymentsSeen();
  }, [markPaymentsSeen, s.payments.length]);

  const roommates = s.users.filter((u) => u.id !== me.id);
  const net = netBalance(s, s.users, me.id);
  const owe = roommates.reduce((sum, u) => sum + Math.max(0, -pairBalance(s, me.id, u.id)), 0);
  const owed = roommates.reduce((sum, u) => sum + Math.max(0, pairBalance(s, me.id, u.id)), 0);

  const items: Item[] = [
    ...s.bills.map((bill): Item => ({ kind: 'bill', at: bill.date, created: bill.createdAt, bill })),
    ...s.payments.map((p): Item => ({ kind: 'payment', at: p.date, created: p.createdAt, payment: p })),
  ].sort((a, b) => (a.at === b.at ? b.created - a.created : a.at < b.at ? 1 : -1));
  const groups: { label: string; items: Item[] }[] = [];
  for (const it of items) {
    const label = format(parseISO(it.at), 'MMMM yyyy');
    const g = groups[groups.length - 1];
    if (g?.label === label) g.items.push(it);
    else groups.push({ label, items: [it] });
  }

  const addButton = (
    <Button icon={<Plus size={20} strokeWidth={2.6} />} onClick={() => navigate('/bills/new')}>
      Add bill
    </Button>
  );

  return (
    <Screen
      width="wide"
      top={
        <TopBar
          title="Bills"
          right={
            <span className="hidden md:inline-flex">
              <Button size="md" icon={<Plus size={18} strokeWidth={2.6} />} onClick={() => navigate('/bills/new')}>
                Add bill
              </Button>
            </span>
          }
        />
      }
      footerClassName="md:hidden"
      footer={addButton}
    >
      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-10">
        <section>
          {/* Overall balance */}
          <div
            className={cx(
              'mt-1 rounded-3xl px-5 py-5',
              net > 0 ? 'bg-primary-soft text-primary-ink' : net < 0 ? 'bg-danger-soft text-danger' : 'bg-subtle',
            )}
          >
            <p className="text-[15px] font-semibold opacity-80">Overall</p>
            <p className="text-[30px] font-extrabold leading-tight">
              {net > 0 ? `You're owed ${money(net)}` : net < 0 ? `You owe ${money(-net)}` : 'All settled up'}
            </p>
            {(owe > 0 && owed > 0) ? (
              <p className="mt-1 text-[15px] opacity-80">You owe {money(owe)} and are owed {money(owed)}.</p>
            ) : net === 0 ? (
              <p className="mt-1 text-[15px] text-ink-2">Nobody owes anybody in {s.householdName}.</p>
            ) : null}
          </div>

          <SectionTitle>Roommates</SectionTitle>
          <div>
            {roommates.map((u, i) => {
              const b = pairBalance(s, me.id, u.id);
              return (
                <PersonRow
                  key={u.id}
                  user={u}
                  title={u.name}
                  divider={i < roommates.length - 1}
                  subtitle={
                    b > 0 ? (
                      <span className="text-primary">owes you <b>{money(b)}</b></span>
                    ) : b < 0 ? (
                      <span className="text-danger">you owe <b>{money(-b)}</b></span>
                    ) : (
                      <span className="inline-flex items-center gap-1"><CircleCheck size={15} className="text-primary" /> settled up</span>
                    )
                  }
                  right={
                    b !== 0 && (
                      <Button size="sm" variant={b < 0 ? 'primary' : 'secondary'} onClick={() => setSettleWith(u)}>
                        {b < 0 ? 'Settle up' : 'Record payment'}
                      </Button>
                    )
                  }
                />
              );
            })}
          </div>
        </section>

        <section>
          <SectionTitle>Activity</SectionTitle>
          {items.length === 0 && (
            <EmptyState
              icon={<Receipt size={28} />}
              title="No bills yet"
              body="Add a shared cost and Life Admins works out who owes whom."
            />
          )}
          {groups.map((g) => (
            <div key={g.label}>
              <p className="mt-2 mb-1 text-sm font-bold uppercase tracking-wide text-ink-2">{g.label}</p>
              {g.items.map((it) =>
                it.kind === 'bill' ? (
                  <BillRow
                    key={it.bill.id}
                    bill={it.bill}
                    me={me.id}
                    users={s.users}
                    unread={!it.bill.seenBy.includes(me.id)}
                    onOpen={() => navigate(`/bills/${it.bill.id}`)}
                  />
                ) : (
                  <PaymentRow key={it.payment.id} payment={it.payment} me={me.id} users={s.users} onOpen={() => setPayment(it.payment)} />
                ),
              )}
            </div>
          ))}
          {s.bills.length > 0 && (
            <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
              <Avatar size="xs" user={me} /> Amounts are from your point of view.
            </p>
          )}
        </section>
      </div>

      <SettleSheet other={settleWith} onClose={() => setSettleWith(null)} />
      <PaymentSheet payment={payment} onClose={() => setPayment(null)} />
    </Screen>
  );
}
