import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TabBar, Toast, type Tab } from './components/ui';
import { NavCtx, type Route } from './nav';
import { useApp } from './lib/store';
import { onBackButton } from './lib/native';
import Home from './screens/Home';
import Library from './screens/Library';
import Nutrition from './screens/Nutrition';
import Progress from './screens/Progress';
import Profile from './screens/Profile';
import Onboarding from './screens/Onboarding';

const Detail = lazy(() => import('./screens/Detail'));
const Session = lazy(() => import('./screens/Session'));
const Symptoms = lazy(() => import('./screens/Symptoms'));

export default function App() {
  const onboarded = useApp((s) => s.onboarded);
  const [tab, setTabState] = useState<Tab>('home');
  const [stack, setStack] = useState<Route[]>([]);
  const [toastMsg, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number>();

  const setTab = useCallback((t: Tab) => { setStack([]); setTabState(t); }, []);
  const push = useCallback((r: Route) => setStack((s) => [...s, r]), []);
  const pop = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const toast = useCallback((m: string) => {
    setToast(m); window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const stackRef = useRef(stack); stackRef.current = stack;
  const tabRef = useRef(tab); tabRef.current = tab;
  useEffect(() => {
    let off: (() => void) | undefined;
    onBackButton(() => {
      if (stackRef.current.length) { pop(); return true; }
      if (tabRef.current !== 'home') { setTab('home'); return true; }
      return false;
    }).then((f) => { off = f; });
    return () => off?.();
  }, [pop, setTab]);

  // Warm up the lazy screens once the app is idle, so opening them never flashes an empty frame.
  useEffect(() => {
    const t = window.setTimeout(() => {
      import('./screens/Detail'); import('./screens/Session'); import('./screens/Symptoms'); import('./vision/Coach');
    }, 1200);
    return () => window.clearTimeout(t);
  }, []);

  const nav = useMemo(() => ({ tab, setTab, push, pop, toast }), [tab, setTab, push, pop, toast]);

  if (!onboarded) return <div className="shell"><Onboarding /></div>;

  const top = stack[stack.length - 1];
  const hideTabs = top?.name === 'session';

  return (
    <NavCtx.Provider value={nav}>
      <div className="shell">
        {!top && (
          <main key={tab} className="screen enter">
            {tab === 'home' && <Home />}
            {tab === 'library' && <Library />}
            {tab === 'nutrition' && <Nutrition />}
            {tab === 'progress' && <Progress />}
            {tab === 'profile' && <Profile />}
          </main>
        )}
        {top && (
          <Suspense fallback={<div className="screen" />}>
            <main key={stack.length + top.name} className={`screen enter-push ${hideTabs ? 'no-tab' : ''}`}>
              {top.name === 'detail' && <Detail id={top.id} />}
              {top.name === 'session' && <Session />}
              {top.name === 'symptoms' && <Symptoms openForm={top.openForm} exerciseId={top.exerciseId} />}
            </main>
          </Suspense>
        )}
        {!hideTabs && <TabBar tab={tab} onChange={setTab} />}
        <Toast msg={toastMsg} />
      </div>
    </NavCtx.Provider>
  );
}
