import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { seedActivities, seedLedger, seedUsers } from '../data/seed';
import { billErrors, money, pairBalance, splitEqual } from '../lib/bills';
import { toISO } from '../lib/dates';
import { findOccurrence, firstOnOrAfter, parseKey, scheduleChanged } from '../lib/schedule';
import { blockingReason, canRespond, isOpen, openOutgoingFor } from '../lib/swaps';
import type { Activity, ActivityDraft, AvatarColor, Bill, BillDraft, Cents, Invite, ISODate, Override, Payment, SwapKind, SwapRequest, User } from '../types';
import { ANYONE } from '../types';

const uid = () => Math.random().toString(36).slice(2, 10);
const COLORS: AvatarColor[] = ['rose', 'teal', 'lime', 'amber', 'sky', 'violet'];
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A household's own data. The open household's copy lives in the top-level fields below. */
export interface Household {
  id: string;
  name: string;
  code: string;
  invites: Invite[];
  activities: Activity[];
  overrides: Record<string, Override>;
  requests: SwapRequest[];
  bills: Bill[];
  payments: Payment[];
}

interface Data {
  /** Every account in every household (used to log in). */
  accounts: User[];
  /** Other households, saved while they aren't open. */
  households: Record<string, Household>;
  householdId: string | null;
  householdCode: string;
  /** Members of the open household. */
  users: User[];
  householdName: string;
  invites: Invite[];
  currentUserId: string | null;
  today: ISODate;
  activities: Activity[];
  overrides: Record<string, Override>;
  requests: SwapRequest[];
  bills: Bill[];
  payments: Payment[];
  onboarded: Record<string, boolean>;
  hintsSeen: Record<string, string[]>;
  bannersShown: Record<string, string[]>;
}

interface Actions {
  login(email: string, password: string): string | null;
  signUp(name: string, email: string, password: string): string | null;
  logout(): void;
  switchUser(id: string): void;
  setHouseholdName(name: string): void;
  createHousehold(name: string): string | null;
  joinHousehold(code: string): string | null;
  addInvite(contact: string): string | null;
  removeInvite(id: string): void;
  finishOnboarding(): void;
  addActivity(d: ActivityDraft): Activity;
  updateActivity(id: string, d: ActivityDraft): void;
  deleteActivity(id: string): void;
  toggleStep(key: string, index: number): void;
  markDone(key: string): void;
  undoDone(key: string): void;
  sendRequest(input: { give: string; to: string; kind: SwapKind; take?: string; note?: string }): { id?: string; error?: string };
  cancelRequest(id: string, note?: string): void;
  respond(id: string, accept: boolean, message?: string): string | null;
  markOutcomeSeen(id: string): void;
  dismissHint(hint: string): void;
  resetHints(): void;
  markBannerShown(noticeId: string): void;
  addBill(d: BillDraft): { id?: string; error?: string };
  updateBill(id: string, d: BillDraft): string | null;
  deleteBill(id: string): Bill | undefined;
  restoreBill(b: Bill): void;
  markBillSeen(id: string): void;
  recordPayment(input: { from: string; to: string; amount: Cents }): string | null;
  deletePayment(id: string): Payment | undefined;
  restorePayment(p: Payment): void;
  /** Mark payments involving the current user as seen (they opened Bills). */
  markPaymentsSeen(): void;
  /** Move `today` forward when the real date changes (tab left open overnight). */
  syncToday(): void;
  resetDemo(): void;
}

export type AppState = Data & Actions;

const realToday = () => toISO(new Date());

function initialData(today: ISODate): Data {
  const accounts = seedUsers.map((u) => ({ ...u }));
  return {
    accounts,
    households: {},
    householdId: 'apt3b',
    householdCode: 'APT3B8',
    users: accounts,
    householdName: 'Apt 3B',
    invites: [],
    currentUserId: null,
    today,
    activities: seedActivities(today),
    overrides: {},
    requests: [],
    ...seedLedger(today),
    // Ratan sees household setup on first login (matches the wireframe flow).
    onboarded: { ratan: false, akash: true, skandhan: true },
    hintsSeen: {},
    bannersShown: {},
  };
}

/** Every household, with the open one's latest data written back. */
function allHouseholds(s: Data): Record<string, Household> {
  if (!s.householdId) return s.households;
  const { invites, activities, overrides, requests, bills, payments } = s;
  return { ...s.households, [s.householdId]: { id: s.householdId, name: s.householdName, code: s.householdCode, invites, activities, overrides, requests, bills, payments } };
}

/** Make a household the open one: its data becomes the app's working data. */
function openHousehold(households: Record<string, Household>, accounts: User[], id: string): Partial<Data> {
  const { name, code, ...h } = households[id];
  return {
    households,
    householdId: id,
    householdName: name,
    householdCode: code,
    users: accounts.filter((a) => a.householdId === id),
    invites: h.invites,
    activities: h.activities,
    overrides: h.overrides,
    requests: h.requests,
    bills: h.bills,
    payments: h.payments,
  };
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode(households: Record<string, Household>) {
  const used = new Set(Object.values(households).map((h) => h.code));
  for (;;) {
    const c = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
    if (!used.has(c)) return c;
  }
}

const dropInvite = (h: Household, email: string): Household => ({ ...h, invites: h.invites.filter((i) => i.contact.toLowerCase() !== email) });

/** Trim text, keep only selected people (in household order) and recompute even splits so cents always add up. */
function cleanBill(d: BillDraft, users: User[]): BillDraft {
  const ids = users.map((u) => u.id).filter((id) => id in d.shares);
  const extra = Object.keys(d.shares).filter((id) => !ids.includes(id));
  const all = [...ids, ...extra];
  return {
    title: d.title.trim(),
    amount: Math.round(d.amount),
    paidBy: d.paidBy,
    date: d.date,
    mode: d.mode,
    shares: d.mode === 'equal' ? splitEqual(Math.round(d.amount), all) : Object.fromEntries(all.map((id) => [id, Math.round(d.shares[id])])),
    note: d.note?.trim() || undefined,
  };
}

const cleanSteps = (steps: string[]) => steps.map((s) => s.trim()).filter(Boolean);

/** Open requests that point at a future occurrence of this activity. */
const touchesActivity = (r: SwapRequest, activityId: string, today: ISODate) =>
  isOpen(r, today) &&
  [r.give, r.take].some((k) => k && parseKey(k).activityId === activityId && parseKey(k).date >= today);

export const affectedRequestCount = (s: Data, activityId: string) =>
  s.requests.filter((r) => touchesActivity(r, activityId, s.today)).length;

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialData(realToday()),

      login(email, password) {
        const e = email.trim().toLowerCase();
        if (!e && !password) return 'Enter your email and password.';
        if (!e) return 'Enter your email.';
        if (!password) return 'Enter your password.';
        const s = get();
        const u = s.accounts.find((x) => x.email === e);
        if (!u) return "We couldn't find an account with that email.";
        if (u.password !== password) return "That password isn't right. Try again.";
        const open = u.householdId && u.householdId !== s.householdId ? openHousehold(allHouseholds(s), s.accounts, u.householdId) : {};
        set({ ...open, currentUserId: u.id });
        return null;
      },

      signUp(name, email, password) {
        const s = get();
        const e = email.trim().toLowerCase();
        if (s.accounts.some((u) => u.email === e)) return 'An account with this email already exists. Log in instead.';
        // Someone invited this email: they join that household straight away.
        const all = allHouseholds(s);
        const invitedTo = Object.values(all).find((h) => h.invites.some((i) => i.contact.toLowerCase() === e));
        const user: User = {
          id: `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${uid().slice(0, 4)}`,
          name: name.trim(),
          email: e,
          password,
          color: COLORS[s.accounts.length % COLORS.length],
          householdId: invitedTo?.id,
        };
        const accounts = [...s.accounts, user];
        if (invitedTo) {
          set({
            accounts,
            ...openHousehold({ ...all, [invitedTo.id]: dropInvite(invitedTo, e) }, accounts, invitedTo.id),
            currentUserId: user.id,
            onboarded: { ...s.onboarded, [user.id]: true },
          });
        } else {
          set({ accounts, currentUserId: user.id, onboarded: { ...s.onboarded, [user.id]: false } });
        }
        return null;
      },

      logout: () => set({ currentUserId: null }),
      switchUser: (id) => set({ currentUserId: id }),
      setHouseholdName: (name) => set({ householdName: name.trim() }),

      createHousehold(name) {
        const s = get();
        const n = name.trim();
        if (!n) return 'Give your household a name, like “Apt 3B”.';
        if (n.length > 30) return 'Keep the name under 30 characters.';
        const me = s.currentUserId;
        const all = allHouseholds(s);
        const id = `h-${uid()}`;
        const accounts = s.accounts.map((a) => (a.id === me ? { ...a, householdId: id } : a));
        const fresh: Household = { id, name: n, code: newCode(all), invites: [], activities: [], overrides: {}, requests: [], bills: [], payments: [] };
        set({ accounts, ...openHousehold({ ...all, [id]: fresh }, accounts, id) });
        return null;
      },

      joinHousehold(code) {
        const s = get();
        const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!c) return 'Enter the code your roommate shared.';
        const all = allHouseholds(s);
        const h = Object.values(all).find((x) => x.code === c);
        if (!h) return 'No household has that code. Check it with your roommate.';
        const me = s.accounts.find((a) => a.id === s.currentUserId);
        if (!me) return 'Log in first.';
        const accounts = s.accounts.map((a) => (a.id === me.id ? { ...a, householdId: h.id } : a));
        set({ accounts, ...openHousehold({ ...all, [h.id]: dropInvite(h, me.email) }, accounts, h.id), onboarded: { ...s.onboarded, [me.id]: true } });
        return null;
      },

      addInvite(contact) {
        const s = get();
        const c = contact.trim();
        if (!c) return 'Enter an email or phone number.';
        const isEmail = EMAIL_RE.test(c);
        const digits = c.replace(/\D/g, '');
        const isPhone = /^[\d\s()+.-]+$/.test(c) && digits.length >= 10 && digits.length <= 15;
        if (!isEmail && !isPhone) return "That doesn't look like an email or phone number.";
        const lc = c.toLowerCase();
        if (s.users.some((u) => u.email === lc)) return `${c} is already in your household.`;
        if (s.invites.some((i) => i.contact.toLowerCase() === lc)) return `You already invited ${c}.`;
        set({ invites: [...s.invites, { id: uid(), contact: c, sentAt: Date.now() }] });
        return null;
      },

      removeInvite: (id) => set({ invites: get().invites.filter((i) => i.id !== id) }),

      finishOnboarding() {
        const s = get();
        if (s.currentUserId) set({ onboarded: { ...s.onboarded, [s.currentUserId]: true } });
      },

      addActivity(d) {
        const s = get();
        const a: Activity = {
          id: uid(),
          name: d.name.trim(),
          steps: cleanSteps(d.steps),
          frequency: d.frequency,
          weekday: d.weekday,
          rotation: [...d.rotation],
          anchor: firstOnOrAfter(d.frequency, d.weekday, s.today),
          createdBy: s.currentUserId ?? '',
        };
        set({ activities: [...s.activities, a] });
        return a;
      },

      updateActivity(id, d) {
        const s = get();
        const a = s.activities.find((x) => x.id === id);
        if (!a) return;
        const name = d.name.trim();
        const steps = cleanSteps(d.steps);
        if (!scheduleChanged(a, d)) {
          set({ activities: s.activities.map((x) => (x.id === id ? { ...x, name, steps } : x)) });
          return;
        }
        // New schedule: restart turns from today, drop future swaps and cancel open requests on it.
        const updated: Activity = {
          ...a, name, steps,
          frequency: d.frequency,
          weekday: d.weekday,
          rotation: [...d.rotation],
          anchor: firstOnOrAfter(d.frequency, d.weekday, s.today),
        };
        const overrides = Object.fromEntries(
          Object.entries(s.overrides).filter(([k]) => {
            const p = parseKey(k);
            return !(p.activityId === id && p.date >= s.today);
          }),
        );
        set({
          activities: s.activities.map((x) => (x.id === id ? updated : x)),
          overrides,
          requests: s.requests.map((r) =>
            touchesActivity(r, id, s.today) ? { ...r, status: 'cancelled', cancelNote: `The ${a.name} schedule changed.` } : r,
          ),
        });
      },

      deleteActivity(id) {
        const s = get();
        const a = s.activities.find((x) => x.id === id);
        set({
          activities: s.activities.filter((x) => x.id !== id),
          overrides: Object.fromEntries(Object.entries(s.overrides).filter(([k]) => parseKey(k).activityId !== id)),
          requests: s.requests.map((r) =>
            touchesActivity(r, id, s.today) ? { ...r, status: 'cancelled', cancelNote: `${a?.name ?? 'The activity'} was deleted.` } : r,
          ),
        });
      },

      toggleStep(key, index) {
        const s = get();
        const o = s.overrides[key] ?? {};
        const checked = o.checked ?? [];
        const next = checked.includes(index) ? checked.filter((i) => i !== index) : [...checked, index];
        set({ overrides: { ...s.overrides, [key]: { ...o, checked: next } } });
      },

      markDone(key) {
        const s = get();
        const me = s.currentUserId;
        const occ = findOccurrence(s.activities, s.overrides, key);
        if (!me || !occ) return;
        const o = s.overrides[key] ?? {};
        const meName = s.users.find((u) => u.id === me)?.name ?? 'Someone';
        set({
          overrides: { ...s.overrides, [key]: { ...o, doneBy: me, doneAt: Date.now(), checked: occ.activity.steps.map((_, i) => i) } },
          requests: s.requests.map((r) =>
            isOpen(r, s.today) && (r.give === key || r.take === key)
              ? { ...r, status: 'cancelled', cancelNote: `${meName} already did ${occ.activity.name}.` }
              : r,
          ),
        });
      },

      undoDone(key) {
        const s = get();
        const { doneBy: _d, doneAt: _a, ...rest } = s.overrides[key] ?? {};
        set({ overrides: { ...s.overrides, [key]: { ...rest, checked: [] } } });
      },

      sendRequest({ give, to, kind, take, note }) {
        const s = get();
        const me = s.currentUserId;
        if (!me) return { error: 'Log in first.' };
        const g = findOccurrence(s.activities, s.overrides, give);
        if (!g || g.assignee !== me) return { error: "That activity isn't yours to swap." };
        if (g.done) return { error: 'You already finished this one.' };
        if (g.date < s.today) return { error: 'That date has already passed.' };
        if (openOutgoingFor(s.requests, give, s.today)) return { error: `You already have an open request for ${g.activity.name}.` };
        if (to === ANYONE && kind === 'swap') return { error: 'Swaps need a specific roommate.' };
        if (to !== ANYONE && (to === me || !s.users.some((u) => u.id === to))) return { error: 'Pick who to ask.' };
        let t = null;
        if (kind === 'swap') {
          t = take ? findOccurrence(s.activities, s.overrides, take) : null;
          if (!t || t.assignee !== to || t.done || t.date < s.today) return { error: 'Pick one of their activities to take.' };
        }
        const req: SwapRequest = {
          id: uid(),
          from: me,
          to,
          kind,
          give,
          giveName: g.activity.name,
          take: t?.key,
          takeName: t?.activity.name,
          note: note?.trim() || undefined,
          status: 'pending',
          declines: [],
          createdAt: Date.now(),
          seenByRequester: false,
        };
        set({ requests: [...s.requests, req] });
        return { id: req.id };
      },

      cancelRequest(id, note) {
        set({
          requests: get().requests.map((r) => (r.id === id ? { ...r, status: 'cancelled', cancelNote: note } : r)),
        });
      },

      respond(id, accept, message) {
        const s = get();
        const me = s.currentUserId;
        const r = s.requests.find((x) => x.id === id);
        if (!me || !r) return 'Request not found.';
        if (!canRespond(r, me, s.today)) return 'This request is no longer open.';
        const msg = message?.trim() || undefined;
        const now = Date.now();

        if (!accept) {
          const declines = [...r.declines, { by: me, reason: msg, at: now }];
          const roommates = s.users.filter((u) => u.id !== r.from).length;
          // An "Anyone" request only closes once every roommate has passed.
          const final = r.to !== ANYONE || declines.length >= roommates;
          set({
            requests: s.requests.map((x) =>
              x.id === id
                ? { ...x, declines, ...(final ? { status: 'declined' as const, respondedBy: me, respondedAt: now, seenByRequester: false } : {}) }
                : x,
            ),
          });
          return null;
        }

        const block = blockingReason(s, r, me);
        if (block) return block;

        const overrides = { ...s.overrides };
        overrides[r.give] = { ...overrides[r.give], assignee: me, via: { kind: r.kind, with: r.from, requestId: r.id } };
        if (r.kind === 'swap' && r.take) {
          overrides[r.take] = { ...overrides[r.take], assignee: r.from, via: { kind: 'swap', with: me, requestId: r.id } };
        }
        const touched = new Set([r.give, r.take].filter(Boolean));
        set({
          overrides,
          requests: s.requests.map((x): SwapRequest => {
            if (x.id === id) return { ...x, status: 'accepted', acceptNote: msg, respondedBy: me, respondedAt: now, seenByRequester: false };
            if (isOpen(x, s.today) && (touched.has(x.give) || (x.take && touched.has(x.take)))) {
              return { ...x, status: 'cancelled', cancelNote: 'The schedule changed because of another swap.' };
            }
            return x;
          }),
        });
        return null;
      },

      markOutcomeSeen: (id) =>
        set({ requests: get().requests.map((r) => (r.id === id ? { ...r, seenByRequester: true } : r)) }),

      dismissHint(hint) {
        const s = get();
        const me = s.currentUserId;
        if (!me) return;
        set({ hintsSeen: { ...s.hintsSeen, [me]: [...(s.hintsSeen[me] ?? []), hint] } });
      },

      resetHints: () => set({ hintsSeen: {} }),

      markBannerShown(noticeId) {
        const s = get();
        const me = s.currentUserId;
        if (!me) return;
        set({ bannersShown: { ...s.bannersShown, [me]: [...(s.bannersShown[me] ?? []), noticeId] } });
      },

      addBill(d) {
        const s = get();
        const me = s.currentUserId;
        if (!me) return { error: 'Log in first.' };
        const clean = cleanBill(d, s.users);
        const errs = billErrors(clean, s.users, s.today);
        const first = Object.values(errs)[0];
        if (first) return { error: first };
        const b: Bill = { ...clean, id: uid(), createdBy: me, createdAt: Date.now(), seenBy: [me] };
        set({ bills: [...s.bills, b] });
        return { id: b.id };
      },

      updateBill(id, d) {
        const s = get();
        const me = s.currentUserId;
        const old = s.bills.find((b) => b.id === id);
        if (!me || !old) return 'This bill was deleted.';
        const clean = cleanBill(d, s.users);
        const first = Object.values(billErrors(clean, s.users, s.today))[0];
        if (first) return first;
        set({
          bills: s.bills.map((b) => (b.id === id ? { ...b, ...clean, updatedBy: me, updatedAt: Date.now(), seenBy: [me] } : b)),
        });
        return null;
      },

      deleteBill(id) {
        const s = get();
        const b = s.bills.find((x) => x.id === id);
        set({ bills: s.bills.filter((x) => x.id !== id) });
        return b;
      },

      restoreBill: (b) => set({ bills: [...get().bills.filter((x) => x.id !== b.id), b] }),

      markBillSeen(id) {
        const s = get();
        const me = s.currentUserId;
        if (!me) return;
        const b = s.bills.find((x) => x.id === id);
        if (!b || b.seenBy.includes(me)) return;
        set({ bills: s.bills.map((x) => (x.id === id ? { ...x, seenBy: [...x.seenBy, me] } : x)) });
      },

      recordPayment({ from, to, amount }) {
        const s = get();
        const me = s.currentUserId;
        if (!me) return 'Log in first.';
        if (from === to || ![from, to].includes(me)) return 'Pick who paid whom.';
        if (!s.users.some((u) => u.id === from) || !s.users.some((u) => u.id === to)) return 'That roommate left the household.';
        if (!Number.isInteger(amount) || amount <= 0) return 'Enter an amount above $0.';
        const owed = pairBalance(s, to, from);
        const fromName = s.users.find((u) => u.id === from)!.name;
        if (owed <= 0) return `${from === me ? "You don't" : `${fromName} doesn't`} owe anything right now.`;
        if (amount > owed) return `That's more than ${from === me ? 'you owe' : `${fromName} owes`} (${money(owed)}).`;
        const p: Payment = { id: uid(), from, to, amount, date: s.today, createdBy: me, createdAt: Date.now(), seenBy: [me] };
        set({ payments: [...s.payments, p] });
        return null;
      },

      deletePayment(id) {
        const s = get();
        const p = s.payments.find((x) => x.id === id);
        set({ payments: s.payments.filter((x) => x.id !== id) });
        return p;
      },

      restorePayment: (p) => set({ payments: [...get().payments.filter((x) => x.id !== p.id), p] }),

      markPaymentsSeen() {
        const s = get();
        const me = s.currentUserId;
        if (!me || !s.payments.some((p) => (p.from === me || p.to === me) && !p.seenBy.includes(me))) return;
        set({
          payments: s.payments.map((p) => ((p.from === me || p.to === me) && !p.seenBy.includes(me) ? { ...p, seenBy: [...p.seenBy, me] } : p)),
        });
      },

      syncToday() {
        const t = realToday();
        if (t !== get().today) set({ today: t });
      },

      resetDemo() {
        const cur = get().currentUserId;
        set({ ...initialData(realToday()), currentUserId: seedUsers.some((u) => u.id === cur) ? cur : null });
      },
    }),
    {
      name: 'life-admins-v3',
      version: 3,
      // `today` always comes from the real clock, never from storage.
      partialize: ({ today: _today, ...rest }) => rest,
    },
  ),
);

export function useMe() {
  return useApp((s) => s.accounts.find((u) => u.id === s.currentUserId) ?? null);
}
