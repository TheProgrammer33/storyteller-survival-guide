// Hash routing: #/tab/detail. GitHub Pages has no server-side routing (spec section 3).
import { useCallback, useEffect, useState } from 'react';
import { isTabId, type TabId } from './tabs';

export interface Route {
  tab: TabId;
  detail: string[];
}

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [first, ...rest] = parts;
  return first && isTabId(first) ? { tab: first, detail: rest } : { tab: 'setup', detail: [] };
}

export function routeHash(tab: TabId, ...detail: string[]): string {
  return `#/${[tab, ...detail].map(encodeURIComponent).join('/')}`;
}

export function useHashRoute(): [Route, (tab: TabId, ...detail: string[]) => void] {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const navigate = useCallback((tab: TabId, ...detail: string[]) => {
    window.location.hash = routeHash(tab, ...detail);
  }, []);
  return [route, navigate];
}
