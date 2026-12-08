export type ISODate = string; // yyyy-MM-dd

export type Frequency = 'daily' | 'weekly' | 'biweekly' | 'monthly';
export type AvatarColor = 'amber' | 'sky' | 'violet' | 'rose' | 'teal' | 'lime';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  color: AvatarColor;
  /** The household this account belongs to; empty until they create or join one. */
  householdId?: string;
}

export interface Invite {
  id: string;
  contact: string;
  sentAt: number;
}

/** A recurring chore. Turns rotate through `rotation`, starting at `anchor`. */
export interface Activity {
  id: string;
  name: string;
  steps: string[];
  frequency: Frequency;
  /** 0 = Sunday ... 6 = Saturday. For monthly: the first such weekday of each month. Ignored for daily. */
  weekday: number;
  rotation: string[];
  anchor: ISODate;
  createdBy: string;
}

export type ActivityDraft = Pick<Activity, 'name' | 'steps' | 'frequency' | 'weekday' | 'rotation'>;

export type SwapKind = 'swap' | 'cover';

/** Per-occurrence changes on top of the rotation (swaps, covers, completion). */
export interface Override {
  assignee?: string;
  via?: { kind: SwapKind; with: string; requestId: string };
  doneBy?: string;
  doneAt?: number;
  checked?: number[];
}

/** One dated instance of an activity, with overrides applied. */
export interface Occurrence {
  key: string;
  activity: Activity;
  date: ISODate;
  turn: number;
  baseAssignee: string;
  assignee: string;
  via?: Override['via'];
  done: boolean;
  doneBy?: string;
  checked: number[];
}

export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';
export type EffectiveStatus = RequestStatus | 'expired';

export interface Decline {
  by: string;
  reason?: string;
  at: number;
}

export interface SwapRequest {
  id: string;
  from: string;
  /** A user id, or ANYONE. */
  to: string;
  kind: SwapKind;
  /** Occurrence key the requester gives away. */
  give: string;
  giveName: string;
  /** Occurrence key the requester takes in return (swap only). */
  take?: string;
  takeName?: string;
  note?: string;
  status: RequestStatus;
  acceptNote?: string;
  declines: Decline[];
  respondedBy?: string;
  respondedAt?: number;
  createdAt: number;
  seenByRequester: boolean;
  cancelNote?: string;
}

export const ANYONE = 'anyone';

/* ---------- Split bills ---------- */

/** Money is stored in cents to avoid rounding errors. */
export type Cents = number;
export type SplitMode = 'equal' | 'exact';

/** A shared cost. `shares` says how much of it each person owes (including the payer's own part). */
export interface Bill {
  id: string;
  title: string;
  amount: Cents;
  paidBy: string;
  date: ISODate;
  mode: SplitMode;
  shares: Record<string, Cents>;
  note?: string;
  createdBy: string;
  createdAt: number;
  updatedBy?: string;
  updatedAt?: number;
  /** Who has opened it since it was added or last changed (drives notifications). */
  seenBy: string[];
}

export type BillDraft = Pick<Bill, 'title' | 'amount' | 'paidBy' | 'date' | 'mode' | 'shares' | 'note'>;

/** Money handed over outside the app (cash, Venmo...) to settle up. */
export interface Payment {
  id: string;
  from: string;
  to: string;
  amount: Cents;
  date: ISODate;
  createdBy: string;
  createdAt: number;
  seenBy: string[];
}
