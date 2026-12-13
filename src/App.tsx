import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { AppLayout } from './components/Layout';
import { TopStack } from './components/Overlays';
import { noticesFor } from './lib/notices';
import { useApp, useMe } from './store/app';
import { useUI } from './store/ui';
import Activities from './screens/Activities';
import ActivityDetail from './screens/ActivityDetail';
import ActivityForm from './screens/ActivityForm';
import AskSwap from './screens/AskSwap';
import { ForgotPassword, Login, SignUp } from './screens/Auth';
import BillDetail from './screens/BillDetail';
import BillForm from './screens/BillForm';
import Bills from './screens/Bills';
import Home from './screens/Home';
import HouseholdSetup from './screens/HouseholdSetup';
import Inbox from './screens/Inbox';
import StyleGuide from './screens/StyleGuide';
import SwapStatus from './screens/SwapStatus';

function RequireUser({ children }: { children: ReactNode }) {
  return useMe() ? children : <Navigate to="/login" replace />;
}

/** Someone who hasn't set up their household yet (e.g. Ratan, or a new sign-up) goes to setup first,
 *  however they arrive: logging in, Switch account, or a direct link. */
function RequireOnboarded({ children }: { children: ReactNode }) {
  const onboarded = useApp((s) => !!s.currentUserId && !!s.onboarded[s.currentUserId]);
  return onboarded ? children : <Navigate to="/setup" replace />;
}

/** Shows a push-style notification the first time the signed-in user has something new. */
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

/** New page starts at the top; otherwise it opens scrolled and content sits under the top bar on small phones. */
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Keep "today" in sync with the real clock (e.g. a tab left open past midnight). */
function useClock() {
  useEffect(() => {
    const sync = () => useApp.getState().syncToday();
    const timer = setInterval(sync, 60_000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
}

export default function App() {
  useClock();
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/forgot" element={<ForgotPassword />} />
        <Route path="/components" element={<StyleGuide />} />
        <Route element={<RequireUser><Outlet /></RequireUser>}>
          <Route path="/setup" element={<HouseholdSetup />} />
          <Route element={<RequireOnboarded><AppLayout /></RequireOnboarded>}>
            <Route path="/" element={<Home />} />
            <Route path="/inbox" element={<Inbox />} />
            <Route path="/activities" element={<Activities />} />
            <Route path="/activity/new" element={<ActivityForm />} />
            <Route path="/activity/:id/edit" element={<ActivityForm />} />
            <Route path="/activity/:id/:date" element={<ActivityDetail />} />
            <Route path="/swap/new" element={<AskSwap />} />
            <Route path="/swap/:id" element={<SwapStatus />} />
            <Route path="/bills" element={<Bills />} />
            <Route path="/bills/new" element={<BillForm />} />
            <Route path="/bills/:id" element={<BillDetail />} />
            <Route path="/bills/:id/edit" element={<BillForm />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ScrollToTop />
      <NotificationWatcher />
      <TopStack />
    </BrowserRouter>
  );
}
