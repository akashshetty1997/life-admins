import { Inbox as InboxIcon } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Avatar, EmptyState, SectionTitle } from '../components/Basics';
import { Screen, TopBar } from '../components/Screen';
import { cx } from '../lib/cx';
import { timeAgo } from '../lib/dates';
import { noticesFor } from '../lib/notices';
import type { NoticeGroup } from '../lib/swaps';
import { useApp, useMe } from '../store/app';

const GROUPS: { id: NoticeGroup; label: string }[] = [
  { id: 'answer', label: 'Needs your answer' },
  { id: 'update', label: 'Updates' },
  { id: 'waiting', label: 'Waiting on others' },
  { id: 'earlier', label: 'Earlier' },
];

export default function Inbox() {
  const me = useMe()!;
  const s = useApp();
  const navigate = useNavigate();
  const notices = noticesFor(s, me.id);

  return (
    <Screen top={<TopBar title="Notifications" />}>
      {notices.length === 0 && (
        <div className="pt-4">
          <EmptyState icon={<InboxIcon size={30} />} title="You're all caught up" body="Swap requests, replies and new bills from your roommates show up here." />
        </div>
      )}
      {GROUPS.map((g) => {
        const items = notices.filter((n) => n.group === g.id);
        if (!items.length) return null;
        return (
          <section key={g.id}>
            <SectionTitle>{g.label}</SectionTitle>
            <div className="space-y-2">
              {items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => navigate(n.href)}
                  className={cx(
                    'flex w-full items-start gap-3 rounded-2xl border-2 px-4 py-3 text-left hover:border-ink',
                    g.id === 'answer' ? 'border-primary bg-primary-soft' : 'border-line',
                  )}
                >
                  <Avatar user={s.users.find((u) => u.id === n.other)} size="sm">
                    {n.other === 'anyone' ? '+' : undefined}
                  </Avatar>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="font-extrabold leading-snug">{n.title}</span>
                      {n.unread && <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-danger" aria-label="New" />}
                    </span>
                    <span className="block text-[15px] text-ink-2">{n.body}</span>
                    <span className="mt-0.5 block text-xs text-ink-3">{timeAgo(n.at)}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </Screen>
  );
}
