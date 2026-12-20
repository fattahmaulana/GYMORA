import { createContext, useContext } from 'react';
import type { Tab } from './components/ui';

export type Route =
  | { name: 'detail'; id: string }
  | { name: 'session' }
  | { name: 'symptoms'; openForm?: boolean; exerciseId?: string };

export interface Nav {
  tab: Tab;
  setTab: (t: Tab) => void;
  push: (r: Route) => void;
  pop: () => void;
  toast: (msg: string) => void;
}

export const NavCtx = createContext<Nav>(null as unknown as Nav);
export const useNav = () => useContext(NavCtx);
