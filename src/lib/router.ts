import { useCallback, useEffect, useState } from 'react';

export const ROUTES = ['/', '/album', '/bistro', '/palazzo'] as const;
export type Route = (typeof ROUTES)[number];

const toRoute = (path: string): Route => ((ROUTES as readonly string[]).includes(path) ? (path as Route) : '/');

// Minimal History API router: real URLs (/album, /bistro, /palazzo) that work on refresh and deep links.
export function useRoute(): [Route, (to: Route) => void] {
  const [route, setRoute] = useState<Route>(() => toRoute(window.location.pathname));

  useEffect(() => {
    const onPop = () => setRoute(toRoute(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: Route) => {
    if (toRoute(window.location.pathname) !== to) window.history.pushState(null, '', to);
    setRoute(to);
    window.scrollTo(0, 0);
  }, []);

  return [route, navigate];
}
