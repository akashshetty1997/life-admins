import { create } from 'zustand';
import type { Notice } from '../lib/swaps';

export interface Toast {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'danger';
  action?: { label: string; run: () => void };
}

export type Banner = Notice & { userId: string };

interface UIState {
  toasts: Toast[];
  toast(t: Omit<Toast, 'id'>): void;
  dismissToast(id: string): void;
  banner: Banner | null;
  showBanner(b: Banner): void;
  hideBanner(): void;
}

let bannerTimer: ReturnType<typeof setTimeout> | undefined;

/** Short-lived UI state (not saved): toasts and the simulated push banner. */
export const useUI = create<UIState>()((set, get) => ({
  toasts: [],
  toast(t) {
    const id = Math.random().toString(36).slice(2);
    // One toast at a time so they never pile up over the screen title.
    set({ toasts: [{ ...t, id }] });
    setTimeout(() => get().dismissToast(id), t.action ? 4500 : 2600);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  banner: null,
  showBanner(b) {
    clearTimeout(bannerTimer);
    set({ banner: b });
    bannerTimer = setTimeout(() => set({ banner: null }), 6500);
  },
  hideBanner() {
    clearTimeout(bannerTimer);
    set({ banner: null });
  },
}));
