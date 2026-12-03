import { ArrowLeftRight, Check, Plus, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ActivityCard, CoachMark, PersonRow } from '../components/Activity';
import { Avatar, Checkbox, Chip, EmptyState, InlineNotice, Quote, StatusHero, SummaryBox, Tag } from '../components/Basics';
import { Button } from '../components/Button';
import { BillRow, EffectText, PaymentRow } from '../components/Bills';
import { MoneyInput, TextArea, TextField } from '../components/Field';
import { ConfirmDialog, Sheet } from '../components/Overlays';
import { Screen, TopBar } from '../components/Screen';
import { seedActivities, seedLedger, seedUsers } from '../data/seed';
import { useApp } from '../store/app';
import { buildOccurrence } from '../lib/schedule';
import { useUI } from '../store/ui';
import type { SwapRequest } from '../types';

function Block({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="border-b border-line py-6">
      <h2 className="text-lg font-extrabold">{title}</h2>
      {note && <p className="mb-3 text-sm text-ink-2">{note}</p>}
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

const SWATCHES = [
  ['Primary', 'bg-primary', 'Add, save, accept'],
  ['Primary soft', 'bg-primary-soft', 'Success, incoming requests'],
  ['Danger', 'bg-danger', 'Delete, decline, cancel'],
  ['Danger soft', 'bg-danger-soft', 'Errors, overdue'],
  ['Warn soft', 'bg-warn-soft', 'Pending, caution'],
  ['Ink', 'bg-ink', 'Text, selected chips'],
  ['Subtle', 'bg-subtle', 'Neutral fills'],
];

/** Living component library: every reusable UI piece and its variants. */
export default function StyleGuide() {
  const toast = useUI((u) => u.toast);
  const [dialog, setDialog] = useState<null | 'add' | 'delete'>(null);
  const [sheet, setSheet] = useState<null | 'plain' | 'accept' | 'decline'>(null);
  const [chip, setChip] = useState('weekly');
  const [checked, setChecked] = useState(true);
  const today = useApp((s) => s.today);
  const occ = buildOccurrence(seedActivities(today)[0], today, 0, {});
  const fakeReq = { to: 'skandhan', from: 'akash' } as SwapRequest;
  const ledger = seedLedger(today);
  const [amount, setAmount] = useState('47.50');
  const nameOf = (id: string) => seedUsers.find((u) => u.id === id)?.name ?? id;

  return (
    <Screen top={<TopBar title="Component library" backTo="/" />}>
      <p className="text-[15px] text-ink-2">Reusable components in the Life Admins prototype. Each one lives in src/components and is used across the screens.</p>

      <Block title="Colour tokens" note="Colour carries meaning: green for adding and accepting, red for destructive actions.">
        <div className="grid grid-cols-2 gap-2">
          {SWATCHES.map(([name, cls, use]) => (
            <div key={name} className="flex items-center gap-2">
              <span className={`size-10 shrink-0 rounded-xl border border-line ${cls}`} />
              <span>
                <span className="block text-sm font-bold">{name}</span>
                <span className="block text-xs text-ink-2">{use}</span>
              </span>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Button" note="variant: primary · secondary · danger · danger-outline · ghost · link · danger-link">
        <Button icon={<Plus size={20} />}>Primary</Button>
        <Button variant="secondary" icon={<ArrowLeftRight size={18} />}>Secondary</Button>
        <Button variant="danger" icon={<Trash2 size={18} />}>Danger</Button>
        <Button variant="danger-outline">Danger outline</Button>
        <Button disabled>Disabled</Button>
        <div className="flex flex-wrap gap-2">
          <Button size="md">Medium</Button>
          <Button size="sm" variant="secondary">Small</Button>
          <Button variant="link">Link</Button>
          <Button variant="danger-link">Danger link</Button>
        </div>
      </Block>

      <Block title="Chip" note="Selectable. Optional order badge for rotations.">
        <div className="flex flex-wrap gap-2">
          {['daily', 'weekly', 'monthly'].map((c) => (
            <Chip key={c} selected={chip === c} onClick={() => setChip(c)}>{c}</Chip>
          ))}
          <Chip selected badge={1}>Ratan</Chip>
          <Chip disabled>Disabled</Chip>
          <Chip size="sm">Small</Chip>
        </div>
      </Block>

      <Block title="Tag">
        <div className="flex flex-wrap gap-2">
          <Tag tone="dark">Today</Tag>
          <Tag tone="primary" icon={<Check size={13} strokeWidth={3} />}>Done</Tag>
          <Tag tone="danger">Overdue</Tag>
          <Tag tone="warn">Swap pending</Tag>
          <Tag>New</Tag>
        </div>
      </Block>

      <Block title="Avatar">
        <div className="flex items-center gap-3">
          {seedUsers.map((u) => <Avatar key={u.id} user={u} />)}
          <Avatar user={seedUsers[0]} solid />
          <Avatar user={seedUsers[1]} size="lg" />
          <Avatar><Plus size={20} /></Avatar>
        </div>
      </Block>

      <Block title="Text field and text area" note="States: default, error, with hint and counter.">
        <TextField placeholder="What needs doing?" aria-label="Example" />
        <TextField placeholder="Email" aria-label="Example error" defaultValue="ratan@" error="Enter a valid email." />
        <TextArea placeholder="Add a note (optional)" aria-label="Example note" value="Evening lab on Tuesday." maxLength={140} onChange={() => {}} hint="Hint text" />
        <Checkbox label="Sweep the floor" checked={checked} onChange={() => setChecked(!checked)} />
      </Block>

      <Block title="Activity card" note="Swap action sits on every card (usability feedback #2).">
        <ActivityCard occ={occ} me="ratan" today={today} nameOf={nameOf} onOpen={() => {}} onSwap={() => toast({ message: 'Swap tapped' })} />
        <ActivityCard occ={occ} me="ratan" today={today} nameOf={nameOf} outgoing={fakeReq} onOpen={() => {}} />
        <CoachMark title="Can't make it?" body="Tap Swap on any of your activities to trade it." onDismiss={() => {}} />
      </Block>

      <Block title="Money" note="Amounts are stored in cents. Green when you get money back, red when you owe.">
        <MoneyInput aria-label="Example amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <MoneyInput aria-label="Example error" value="12.345" onChange={() => {}} error="Enter an amount like 12.50 (up to 2 decimals)." />
        <div className="flex flex-wrap gap-4 text-[15px]">
          <EffectText cents={4000} />
          <EffectText cents={-2000} />
          <EffectText cents={0} />
        </div>
        <div>
          <BillRow bill={ledger.bills[0]} me="ratan" users={seedUsers} onOpen={() => {}} />
          <BillRow bill={ledger.bills[2]} me="ratan" users={seedUsers} unread onOpen={() => {}} />
          <PaymentRow payment={ledger.payments[0]} me="ratan" users={seedUsers} onOpen={() => {}} />
        </div>
      </Block>

      <Block title="Person row">
        <PersonRow user={seedUsers[2]} title="Skandhan" subtitle="Trash" right="Thu" />
        <PersonRow user={seedUsers[1]} title="Akash" subtitle="Bathroom" right={<Tag>New</Tag>} divider={false} />
      </Block>

      <Block title="Summary, quote, notices">
        <SummaryBox rows={[{ left: 'Sweep kitchen, Tue', right: 'goes to Skandhan' }, { left: 'Trash, Thu', right: 'comes to you' }]} />
        <Quote by="Ratan's note">Evening lab on Tuesday.</Quote>
        <InlineNotice>Info notice</InlineNotice>
        <InlineNotice tone="primary">Success notice</InlineNotice>
        <InlineNotice tone="warn">Pending / caution notice</InlineNotice>
        <InlineNotice tone="danger">Error notice</InlineNotice>
      </Block>

      <Block title="Status hero and empty state">
        <StatusHero icon={<Check size={40} />} tone="primary" title="Skandhan accepted" subtitle="Your schedule is updated." />
        <EmptyState icon={<Check size={28} />} title="You're all caught up" body="Empty states explain what will appear here." />
      </Block>

      <Block title="Pop-ups" note="Same layout; colour and icon signal add (green) vs destructive (red). Feedback #5.">
        <div className="flex flex-wrap gap-2">
          <Button size="md" onClick={() => setDialog('add')}>Add pop-up</Button>
          <Button size="md" variant="danger" onClick={() => setDialog('delete')}>Delete pop-up</Button>
          <Button size="md" variant="secondary" onClick={() => setSheet('plain')}>Bottom sheet</Button>
          <Button size="md" variant="secondary" onClick={() => setSheet('accept')}>Accept sheet</Button>
          <Button size="md" variant="danger-outline" onClick={() => setSheet('decline')}>Decline sheet</Button>
          <Button size="md" variant="secondary" onClick={() => toast({ message: 'Sweep kitchen marked done', action: { label: 'Undo', run: () => {} } })}>Toast</Button>
        </div>
      </Block>

      <ConfirmDialog open={dialog === 'add'} title="Add “Sweep kitchen”?" body="Every week. Ratan goes first on Tue, Nov 17." confirmLabel="Add activity" onConfirm={() => setDialog(null)} onCancel={() => setDialog(null)} />
      <ConfirmDialog open={dialog === 'delete'} tone="danger" title="Delete “Sweep kitchen”?" body="It's removed for all 3 roommates. This can't be undone." confirmLabel="Delete" onConfirm={() => setDialog(null)} onCancel={() => setDialog(null)} />
      <Sheet open={sheet === 'plain'} onClose={() => setSheet(null)} title="Bottom sheet">
        <p className="text-ink-2">Neutral sheet for pickers and menus.</p>
        <Button className="mt-4" onClick={() => setSheet(null)}>Close</Button>
      </Sheet>
      <Sheet open={sheet === 'accept'} tone="primary" onClose={() => setSheet(null)} title="Accept the swap?">
        <p className="text-ink-2">You take Sweep kitchen, Tue Nov 17. Akash takes your Take out trash.</p>
        <Button className="mt-4" onClick={() => setSheet(null)}>Accept swap</Button>
      </Sheet>
      <Sheet open={sheet === 'decline'} tone="danger" onClose={() => setSheet(null)} title="Decline the request?">
        <p className="text-ink-2">Akash keeps Sweep kitchen, Tue Nov 17.</p>
        <Button className="mt-4" variant="danger" onClick={() => setSheet(null)}>Decline</Button>
      </Sheet>
    </Screen>
  );
}
