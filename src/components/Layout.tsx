import { Bell, ChevronsUpDown, CreditCard, House, LayoutGrid, ListChecks, LogOut, PieChart, RotateCcw, ShoppingCart, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router';
import { cx } from '../lib/cx';
import { noticesFor } from '../lib/notices';
import { useApp, useMe } from '../store/app';
import { useUI } from '../store/ui';
import { Avatar, Logo, Tag } from './Basics';
import { Button } from './Button';
import { ConfirmDialog, Sheet } from './Overlays';

interface LayoutContext {
  openComingSoon: (feature: string) => void;
  openAccount: () => void;
}

export const useLayout = () => useOutletContext<LayoutContext>();

const SOON: { name: string; icon: LucideIcon }[] = [
  { name: 'Orders', icon: ShoppingCart },
  { name: 'Payments', icon: CreditCard },
];

/** Screens that show the phone tab bar. Everything else is a focused flow with a back button. */
const TAB_ROUTES = ['/', '/activities', '/bills', '/inbox'];

function useUnread() {
  const s = useApp();
  return s.currentUserId ? noticesFor(s, s.currentUserId).filter((n) => n.unread).length : 0;
}

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return <span className="grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-xs font-extrabold text-white">{n}</span>;
}

function SideLink({ to, icon: Icon, active, children, badge }: { to: string; icon: LucideIcon; active: boolean; children: ReactNode; badge?: number }) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={cx(
        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition-colors',
        active ? 'bg-ink text-white' : 'text-ink hover:bg-line/60',
      )}
    >
      <Icon size={20} />
      <span className="flex-1">{children}</span>
      {badge ? <Badge n={badge} /> : null}
    </Link>
  );
}

function TabLink({ to, icon: Icon, active, label, badge }: { to: string; icon: LucideIcon; active: boolean; label: string; badge?: number }) {
  return (
    <Link to={to} aria-current={active ? 'page' : undefined} className={cx('flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-bold', active ? 'text-ink' : 'text-ink-3')}>
      <span className="relative">
        <Icon size={24} strokeWidth={active ? 2.5 : 2} />
        {badge ? <span className="absolute -top-1.5 -right-2.5"><Badge n={badge} /></span> : null}
      </span>
      {label}
    </Link>
  );
}

/** Account menu: switch between household members (to test both sides of a swap), settings, log out. */
function AccountMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const me = useMe();
  const s = useApp();
  const navigate = useNavigate();
  const toast = useUI((u) => u.toast);
  const [confirmReset, setConfirmReset] = useState(false);
  if (!me) return null;
  const others = s.users.filter((u) => u.id !== me.id);
  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  return (
    <>
      <Sheet open={open} onClose={onClose}>
        <div className="flex items-center gap-4">
          <Avatar user={me} size="lg" />
          <div className="min-w-0">
            <p className="text-xl font-extrabold">{me.name}</p>
            <p className="truncate text-ink-2">{me.email}</p>
          </div>
        </div>

        <p className="mt-6 mb-2 text-sm font-extrabold">Switch account</p>
        <div className="space-y-1.5">
          {others.map((u) => {
            const unread = noticesFor(s, u.id).filter((n) => n.unread).length;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  s.switchUser(u.id);
                  onClose();
                  toast({ message: `Switched to ${u.name}` });
                }}
                className="flex w-full items-center gap-3 rounded-2xl border-2 border-line px-3 py-2.5 text-left hover:border-ink"
              >
                <Avatar user={u} size="sm" />
                <span className="flex-1">
                  <span className="block font-bold">{u.name}</span>
                  <span className="block text-sm text-ink-2">{u.email}</span>
                </span>
                {unread > 0 && <Tag tone="danger">{unread} new</Tag>}
              </button>
            );
          })}
        </div>

        <div className="mt-6 space-y-1 border-t border-line pt-4">
          <Button variant="ghost" size="md" className="w-full !justify-start" icon={<House size={18} />} onClick={() => go('/setup')}>
            Household: {s.householdName}
          </Button>
          <Button variant="ghost" size="md" className="w-full !justify-start" icon={<LayoutGrid size={18} />} onClick={() => go('/components')}>
            Component library
          </Button>
          <Button variant="ghost" size="md" className="w-full !justify-start" icon={<LogOut size={18} />} onClick={() => { onClose(); s.logout(); }}>
            Log out
          </Button>
          <Button variant="ghost" size="md" className="w-full !justify-start !text-danger" icon={<RotateCcw size={18} />} onClick={() => setConfirmReset(true)}>
            Reset demo data
          </Button>
        </div>
      </Sheet>
      <ConfirmDialog
        open={confirmReset}
        tone="danger"
        icon={<RotateCcw size={22} />}
        title="Reset demo data?"
        body="Activities, swaps, bills and new accounts go back to the starting demo household."
        confirmLabel="Reset"
        onConfirm={() => {
          s.resetDemo();
          setConfirmReset(false);
          onClose();
          toast({ message: 'Demo data reset' });
          navigate(useApp.getState().currentUserId ? '/' : '/login');
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  );
}

export function AppLayout() {
  const me = useMe()!;
  const householdName = useApp((s) => s.householdName);
  const { pathname } = useLocation();
  const unread = useUnread();
  const [account, setAccount] = useState(false);
  const [soon, setSoon] = useState<string | null>(null);
  const showTabs = TAB_ROUTES.includes(pathname);
  const inActivities = pathname.startsWith('/activit') || pathname.startsWith('/swap');
  const inBills = pathname.startsWith('/bills');

  return (
    <div className="md:flex">
      {/* Desktop / tablet sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-subtle/70 px-4 py-6 md:flex lg:w-72">
        <Link to="/" className="flex items-center gap-3 px-2">
          <Logo size="sm" />
          <span>
            <span className="block text-lg font-extrabold leading-tight">Life Admins</span>
            <span className="block text-sm text-ink-2">{householdName}</span>
          </span>
        </Link>
        <nav className="mt-8 space-y-1" aria-label="Main">
          <SideLink to="/" icon={House} active={pathname === '/'}>Home</SideLink>
          <SideLink to="/activities" icon={ListChecks} active={inActivities}>Activities</SideLink>
          <SideLink to="/bills" icon={PieChart} active={inBills}>Split bills</SideLink>
          <SideLink to="/inbox" icon={Bell} active={pathname === '/inbox'} badge={unread}>Notifications</SideLink>
        </nav>
        <p className="mt-8 mb-1 px-3 text-xs font-extrabold uppercase tracking-wider text-ink-3">Coming soon</p>
        <div className="space-y-1">
          {SOON.map(({ name, icon: Icon }) => (
            <button key={name} type="button" onClick={() => setSoon(name)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold text-ink-3 hover:bg-line/60">
              <Icon size={20} />
              {name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setAccount(true)}
          className="mt-auto flex items-center gap-3 rounded-2xl border-2 border-line bg-surface px-3 py-2.5 text-left hover:border-ink"
        >
          <Avatar user={me} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold">{me.name}</span>
            <span className="block truncate text-sm text-ink-2">Switch account</span>
          </span>
          <ChevronsUpDown size={18} className="text-ink-2" />
        </button>
      </aside>

      {/* pb reserves room for the fixed tab bar so the last rows and the action bar aren't hidden under it */}
      <div className={cx('min-w-0 flex-1 pb-[var(--tabbar-h)]', showTabs ? '[--tabbar-h:4.5rem] md:[--tabbar-h:0px]' : '[--tabbar-h:0px]')}>
        <Outlet context={{ openComingSoon: setSoon, openAccount: () => setAccount(true) } satisfies LayoutContext} />
      </div>

      {/* Phone tab bar */}
      {showTabs && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex h-[4.5rem] border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
          <TabLink to="/" icon={House} active={pathname === '/'} label="Home" />
          <TabLink to="/activities" icon={ListChecks} active={pathname === '/activities'} label="Activities" />
          <TabLink to="/bills" icon={PieChart} active={pathname === '/bills'} label="Bills" />
          <TabLink to="/inbox" icon={Bell} active={pathname === '/inbox'} label="Alerts" badge={unread} />
          <button type="button" onClick={() => setAccount(true)} className="flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-bold text-ink-3">
            <Avatar user={me} size="xs" />
            Account
          </button>
        </nav>
      )}

      <AccountMenu open={account} onClose={() => setAccount(false)} />
      <Sheet open={!!soon} onClose={() => setSoon(null)} title={`${soon} is coming soon`}>
        <p className="text-[16px] text-ink-2">This prototype covers household activities, chore swaps and split bills. Shared orders and in-app payments come in a later version.</p>
        <Button className="mt-5" onClick={() => setSoon(null)}>Got it</Button>
      </Sheet>
    </div>
  );
}
