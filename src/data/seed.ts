import { addDaysISO, weekdayOf } from '../lib/dates';
import { firstOnOrAfter } from '../lib/schedule';
import type { Activity, ISODate, User } from '../types';

export const DEMO_PASSWORD = 'lifeadmins';

export const seedUsers: User[] = [
  { id: 'ratan', name: 'Ratan', email: 'ratan@apt3b.com', password: DEMO_PASSWORD, color: 'amber' },
  { id: 'akash', name: 'Akash', email: 'akash@apt3b.com', password: DEMO_PASSWORD, color: 'sky' },
  { id: 'skandhan', name: 'Skandhan', email: 'skandhan@apt3b.com', password: DEMO_PASSWORD, color: 'violet' },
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
