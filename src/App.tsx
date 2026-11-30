import { SlidersHorizontal } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router';
import { DemoControls } from './components/DemoControls';
import { OverlayContext, Sheet, TopStack } from './components/Overlays';
import { noticesFor } from './lib/swaps';
import { useApp, useMe } from './store/app';
import { useUI } from './store/ui';
import Activities from './screens/Activities';
import ActivityDetail from './screens/ActivityDetail';
import ActivityForm from './screens/ActivityForm';
import AskSwap from './screens/AskSwap';
import { ForgotPassword, Login, SignUp } from './screens/Auth';
import Home from './screens/Home';
import HouseholdSetup from './screens/HouseholdSetup';
import Inbox from './screens/Inbox';
import StyleGuide from './screens/StyleGuide';
import SwapStatus from './screens/SwapStatus';

function RequireUser({ children }: { children: ReactNode }) {
  return useMe() ? children : <Navigate to="/login" replace />;
}

/** Shows a simulated push notification the first time the current user has something new. */
function NotificationWatcher() {
  const s = useApp();
  const { banner, showBanner } = useUI();
  const me = s.currentUserId;
  useEffect(() => {
    if (!me || (banner && banner.userId === me)) return;
    const shown = s.bannersShown[me] ?? [];
    const next = noticesFor(s, me).find((n) => n.unread && !shown.includes(n.id));
    if (!next) return;
    const t = setTimeout(() => {
      s.markBannerShown(next.id);
      showBanner({ ...next, userId: me });
    }, 450);
    return () => clearTimeout(t);
  });
  return null;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/forgot" element={<ForgotPassword />} />
      <Route path="/components" element={<StyleGuide />} />
      <Route element={<RequireUser><Outlet /></RequireUser>}>
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<HouseholdSetup />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/activities" element={<Activities />} />
        <Route path="/activity/new" element={<ActivityForm />} />
        <Route path="/activity/:id/edit" element={<ActivityForm />} />
        <Route path="/activity/:id/:date" element={<ActivityDetail />} />
        <Route path="/swap/new" element={<AskSwap />} />
        <Route path="/swap/:id" element={<SwapStatus />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function Shell() {
  const [overlayEl, setOverlayEl] = useState<HTMLDivElement | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);

  return (
    <div className="min-h-dvh sm:flex sm:items-center sm:justify-center sm:gap-12 sm:p-6">
      <aside className="hidden w-72 shrink-0 rounded-3xl bg-surface/70 p-5 shadow-sm lg:block">
        <DemoControls />
      </aside>

      <OverlayContext.Provider value={overlayEl}>
        <div className="relative mx-auto flex h-dvh w-full flex-col overflow-hidden bg-surface sm:mx-0 sm:h-[min(844px,calc(100dvh-3rem))] sm:w-[390px] sm:rounded-[52px] sm:border-[10px] sm:border-ink sm:shadow-[0_40px_90px_-30px_rgba(0,0,0,0.45)]">
          <div className="min-h-0 flex-1">
            <AppRoutes />
          </div>
          <NotificationWatcher />
          <TopStack />
          <button
            type="button"
            onClick={() => setDemoOpen(true)}
            className="absolute top-1/2 left-0 z-30 flex -translate-y-1/2 items-center gap-1 rounded-r-xl bg-ink/85 px-1.5 py-3 text-[11px] font-bold text-white [writing-mode:vertical-rl] lg:hidden"
            aria-label="Open prototype controls"
          >
            <SlidersHorizontal size={14} /> Demo
          </button>
          <Sheet open={demoOpen} onClose={() => setDemoOpen(false)}>
            <DemoControls onDone={() => setDemoOpen(false)} />
          </Sheet>
          <div ref={setOverlayEl} className="pointer-events-none absolute inset-0 z-40 *:pointer-events-auto" />
        </div>
      </OverlayContext.Provider>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  );
}
