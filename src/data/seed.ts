import { splitEqual } from '../lib/bills';
import { addDaysISO, weekdayOf } from '../lib/dates';
import { firstOnOrAfter } from '../lib/schedule';
import type { Activity, Bill, ISODate, Payment, User } from '../types';

export const DEMO_PASSWORD = 'lifeadmins';

export const seedUsers: User[] = [
  { id: 'ratan', name: 'Ratan', email: 'ratan@apt3b.com', password: DEMO_PASSWORD, color: 'amber', householdId: 'apt3b' },
  { id: 'akash', name: 'Akash', email: 'akash@apt3b.com', password: DEMO_PASSWORD, color: 'sky', householdId: 'apt3b' },
  { id: 'skandhan', name: 'Skandhan', email: 'skandhan@apt3b.com', password: DEMO_PASSWORD, color: 'violet', householdId: 'apt3b' },
];

/**
 * Demo household built around the real current date, so it always matches the wireframe story:
 * Ratan sweeps the kitchen today, Akash has the bathroom tomorrow, Skandhan has trash the day after.
 */
export function seedActivities(today: ISODate): Activity[] {
  const weekly = (
    id: string,
    name: string,
    steps: string[],
    offset: number,
    rotation: string[],
    createdBy: string,
  ): Activity => {
    const anchor = addDaysISO(today, offset);
    return { id, name, steps, frequency: 'weekly', weekday: weekdayOf(anchor), rotation, anchor, createdBy };
  };

  return [
    weekly('sweep', 'Sweep kitchen', ['Sweep the floor', 'Wipe the stove top', 'Clear the sink'], 0, ['ratan', 'skandhan', 'akash'], 'ratan'),
    weekly('bathroom', 'Bathroom', ['Scrub the sink and toilet', 'Wipe the mirror', 'Swap out the towels'], 1, ['akash', 'ratan', 'skandhan'], 'akash'),
    weekly('trash', 'Trash', ['Empty every bin', 'Take bags to the curb', 'Put in fresh liners'], 2, ['skandhan', 'akash', 'ratan'], 'skandhan'),
    weekly('plants', 'Water plants', ['Living room plants', 'Balcony herbs'], 4, ['ratan', 'akash', 'skandhan'], 'ratan'),
    {
      id: 'fridge',
      name: 'Clean fridge',
      steps: ['Toss expired food', 'Wipe the shelves'],
      frequency: 'monthly',
      weekday: 0,
      rotation: ['akash', 'skandhan', 'ratan'],
      anchor: firstOnOrAfter('monthly', 0, today),
      createdBy: 'akash',
    },
  ];
}

/**
 * A few shared costs from the past couple of weeks, so the Bills screen has real balances:
 * an even split, one that doesn't divide evenly, an exact split, and a payment.
 */
export function seedLedger(today: ISODate, now = Date.now()): { bills: Bill[]; payments: Payment[] } {
  const ago = (days: number) => now - days * 86_400_000;
  const everyone = seedUsers.map((u) => u.id);
  return {
    bills: [
      {
        id: 'internet', title: 'Internet', amount: 6000, paidBy: 'akash', date: addDaysISO(today, -9), mode: 'equal',
        shares: splitEqual(6000, everyone), createdBy: 'akash', createdAt: ago(9), seenBy: everyone,
      },
      {
        id: 'electricity', title: 'Electricity', amount: 8400, paidBy: 'skandhan', date: addDaysISO(today, -6), mode: 'exact',
        shares: { ratan: 3000, akash: 2400, skandhan: 3000 }, note: 'Akash was away for a week, so his part is smaller.',
        createdBy: 'skandhan', createdAt: ago(6), seenBy: everyone,
      },
      {
        id: 'groceries', title: 'Groceries', amount: 4750, paidBy: 'ratan', date: addDaysISO(today, -4), mode: 'equal',
        shares: splitEqual(4750, everyone), createdBy: 'ratan', createdAt: ago(4), seenBy: everyone,
      },
    ],
    payments: [
      { id: 'pay-1', from: 'skandhan', to: 'akash', amount: 2000, date: addDaysISO(today, -3), createdBy: 'skandhan', createdAt: ago(3), seenBy: everyone },
    ],
  };
}
