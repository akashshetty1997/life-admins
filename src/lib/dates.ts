import { addDays, differenceInCalendarDays, format, parseISO, startOfWeek } from 'date-fns';
import type { ISODate } from '../types';

export const toISO = (d: Date): ISODate => format(d, 'yyyy-MM-dd');
export const addDaysISO = (d: ISODate, n: number): ISODate => toISO(addDays(parseISO(d), n));
/** Calendar days from `from` to `to` (positive when `to` is later). */
export const daysBetween = (from: ISODate, to: ISODate) => differenceInCalendarDays(parseISO(to), parseISO(from));
export const weekStartOf = (d: ISODate) => toISO(startOfWeek(parseISO(d), { weekStartsOn: 1 }));
export const weekdayOf = (d: ISODate) => parseISO(d).getDay();

export const dow = (d: ISODate) => format(parseISO(d), 'EEE'); // Tue
export const shortDate = (d: ISODate) => format(parseISO(d), 'EEE, MMM d'); // Tue, Nov 17
export const longDate = (d: ISODate) => format(parseISO(d), 'EEE MMM d'); // Tue Nov 17

/** "Tue" within the coming week, otherwise "Tue, Nov 24". */
export function whenShort(d: ISODate, today: ISODate) {
  const n = daysBetween(today, d);
  return n >= 0 && n < 7 ? dow(d) : shortDate(d);
}

export function rangeLabel(from: ISODate, to: ISODate) {
  const a = parseISO(from);
  const b = parseISO(to);
  return a.getMonth() === b.getMonth()
    ? `${format(a, 'MMM d')} to ${format(b, 'd')}`
    : `${format(a, 'MMM d')} to ${format(b, 'MMM d')}`;
}

export function relativeLabel(d: ISODate, today: ISODate): string | null {
  const n = daysBetween(today, d);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  return null;
}

export function timeAgo(ts: number, now = Date.now()) {
  const m = Math.floor((now - ts) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const days = Math.floor(h / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

/** Display order Mon..Sun, values are JS getDay() numbers. */
export const WEEKDAYS = [
  { value: 1, short: 'Mon' },
  { value: 2, short: 'Tue' },
  { value: 3, short: 'Wed' },
  { value: 4, short: 'Thu' },
  { value: 5, short: 'Fri' },
  { value: 6, short: 'Sat' },
  { value: 0, short: 'Sun' },
];

export const WEEKDAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
