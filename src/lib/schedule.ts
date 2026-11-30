import { addDays, addMonths, differenceInCalendarDays, differenceInCalendarMonths, parseISO, startOfMonth } from 'date-fns';
import type { Activity, ActivityDraft, Frequency, ISODate, Occurrence, Override } from '../types';
import { WEEKDAY_LONG, addDaysISO, toISO } from './dates';

export const occKey = (activityId: string, date: ISODate) => `${activityId}|${date}`;

export function parseKey(key: string) {
  const i = key.lastIndexOf('|');
  return { activityId: key.slice(0, i), date: key.slice(i + 1) };
}

export const FREQ_LABEL: Record<Frequency, string> = {
  daily: 'Every day',
  weekly: 'Every week',
  biweekly: 'Every 2 weeks',
  monthly: 'Every month',
};

type Sched = Pick<Activity, 'frequency' | 'weekday' | 'anchor'>;

function firstWeekdayOfMonth(monthStart: Date, weekday: number): ISODate {
  return toISO(addDays(monthStart, (weekday - monthStart.getDay() + 7) % 7));
}

/** First date on or after `from` that matches the schedule. Used as the anchor of new schedules. */
export function firstOnOrAfter(frequency: Frequency, weekday: number, from: ISODate): ISODate {
  if (frequency === 'daily') return from;
  const d = parseISO(from);
  if (frequency === 'monthly') {
    const thisMonth = firstWeekdayOfMonth(startOfMonth(d), weekday);
    return thisMonth >= from ? thisMonth : firstWeekdayOfMonth(addMonths(startOfMonth(d), 1), weekday);
  }
  return addDaysISO(from, (weekday - d.getDay() + 7) % 7);
}

export function nthDate(a: Sched, n: number): ISODate {
  switch (a.frequency) {
    case 'daily':
      return addDaysISO(a.anchor, n);
    case 'weekly':
      return addDaysISO(a.anchor, 7 * n);
    case 'biweekly':
      return addDaysISO(a.anchor, 14 * n);
    case 'monthly':
      return firstWeekdayOfMonth(addMonths(startOfMonth(parseISO(a.anchor)), n), a.weekday);
  }
}

function startIndex(a: Sched, from: ISODate): number {
  if (from <= a.anchor) return 0;
  const days = differenceInCalendarDays(parseISO(from), parseISO(a.anchor));
  switch (a.frequency) {
    case 'daily':
      return days;
    case 'weekly':
      return Math.floor(days / 7);
    case 'biweekly':
      return Math.floor(days / 14);
    case 'monthly':
      return Math.max(0, differenceInCalendarMonths(parseISO(from), parseISO(a.anchor)) - 1);
  }
}

/** All dates (with their turn number) in [from, to]. */
export function turnsBetween(a: Sched, from: ISODate, to: ISODate) {
  const out: { date: ISODate; turn: number }[] = [];
  const start = startIndex(a, from);
  for (let n = start; n < start + 1000; n++) {
    const date = nthDate(a, n);
    if (date > to) break;
    if (date >= from) out.push({ date, turn: n });
  }
  return out;
}

export function buildOccurrence(a: Activity, date: ISODate, turn: number, overrides: Record<string, Override>): Occurrence {
  const key = occKey(a.id, date);
  const o = overrides[key] ?? {};
  const base = a.rotation[turn % a.rotation.length];
  return {
    key,
    activity: a,
    date,
    turn,
    baseAssignee: base,
    assignee: o.assignee ?? base,
    via: o.via,
    done: !!o.doneBy,
    doneBy: o.doneBy,
    checked: o.checked ?? [],
  };
}

export function occurrencesInRange(
  activities: Activity[],
  overrides: Record<string, Override>,
  from: ISODate,
  to: ISODate,
): Occurrence[] {
  return activities
    .flatMap((a) => turnsBetween(a, from, to).map((t) => buildOccurrence(a, t.date, t.turn, overrides)))
    .sort((x, y) => x.date.localeCompare(y.date) || x.activity.name.localeCompare(y.activity.name));
}

export function findOccurrence(activities: Activity[], overrides: Record<string, Override>, key: string): Occurrence | null {
  const { activityId, date } = parseKey(key);
  const a = activities.find((x) => x.id === activityId);
  if (!a) return null;
  const t = turnsBetween(a, date, date)[0];
  return t ? buildOccurrence(a, date, t.turn, overrides) : null;
}

export function upcomingAfter(a: Activity, overrides: Record<string, Override>, date: ISODate, count: number) {
  return turnsBetween(a, addDaysISO(date, 1), addDaysISO(date, 400))
    .slice(0, count)
    .map((t) => buildOccurrence(a, t.date, t.turn, overrides));
}

export function scheduleChanged(a: Activity, d: ActivityDraft) {
  return (
    a.frequency !== d.frequency ||
    (d.frequency !== 'daily' && a.weekday !== d.weekday) ||
    a.rotation.join() !== d.rotation.join()
  );
}

export function joinNames(names: string[]) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export function describeSchedule(a: Pick<Activity, 'frequency' | 'weekday' | 'rotation'>, nameOf: (id: string) => string) {
  const day = WEEKDAY_LONG[a.weekday];
  const when = {
    daily: 'Every day',
    weekly: `Every ${day}`,
    biweekly: `Every other ${day}`,
    monthly: `First ${day} of every month`,
  }[a.frequency];
  const names = a.rotation.map(nameOf);
  const who = names.length === 1 ? `${names[0]} does it every time.` : `${joinNames(names)} take turns.`;
  return `${when}. ${who}`;
}
