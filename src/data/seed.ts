import type { Activity, User } from '../types';

/** The prototype runs on a fixed "today" so every tester sees the same schedule as the wireframes. */
export const DEMO_TODAY = '2026-11-17'; // Tuesday

export const DEMO_PASSWORD = 'lifeadmins';

export const seedUsers: User[] = [
  { id: 'ratan', name: 'Ratan', email: 'ratan@apt3b.com', password: DEMO_PASSWORD, color: 'amber' },
  { id: 'akash', name: 'Akash', email: 'akash@apt3b.com', password: DEMO_PASSWORD, color: 'sky' },
  { id: 'skandhan', name: 'Skandhan', email: 'skandhan@apt3b.com', password: DEMO_PASSWORD, color: 'violet' },
];

export const seedActivities: Activity[] = [
  {
    id: 'sweep',
    name: 'Sweep kitchen',
    steps: ['Sweep the floor', 'Wipe the stove top', 'Clear the sink'],
    frequency: 'weekly',
    weekday: 2,
    rotation: ['ratan', 'skandhan', 'akash'],
    anchor: '2026-11-17',
    createdBy: 'ratan',
  },
  {
    id: 'bathroom',
    name: 'Bathroom',
    steps: ['Scrub the sink and toilet', 'Wipe the mirror', 'Swap out the towels'],
    frequency: 'weekly',
    weekday: 3,
    rotation: ['akash', 'ratan', 'skandhan'],
    anchor: '2026-11-18',
    createdBy: 'akash',
  },
  {
    id: 'trash',
    name: 'Trash',
    steps: ['Empty every bin', 'Take bags to the curb', 'Put in fresh liners'],
    frequency: 'weekly',
    weekday: 4,
    rotation: ['skandhan', 'akash', 'ratan'],
    anchor: '2026-11-19',
    createdBy: 'skandhan',
  },
  {
    id: 'plants',
    name: 'Water plants',
    steps: ['Living room plants', 'Balcony herbs'],
    frequency: 'weekly',
    weekday: 6,
    rotation: ['ratan', 'akash', 'skandhan'],
    anchor: '2026-11-21',
    createdBy: 'ratan',
  },
  {
    id: 'fridge',
    name: 'Clean fridge',
    steps: ['Toss expired food', 'Wipe the shelves'],
    frequency: 'monthly',
    weekday: 0,
    rotation: ['akash', 'skandhan', 'ratan'],
    anchor: '2026-11-01',
    createdBy: 'akash',
  },
];
