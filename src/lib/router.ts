import { useMemo, useSyncExternalStore } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'albums' }
  | { name: 'album'; albumId: string; photoId?: string }
  | { name: 'bistro' }
  | { name: 'orders' }
  | { name: 'rooftop' }
  | { name: 'christmas'; step?: string }
  | { name: 'cinema'; filmId?: string }
  | { name: 'control' };

export type Tab = '/' | '/album' | '/bistro' | '/rooftop' | '/cinema';

export function parseRoute(path: string): Route {
  const parts = path.split('/').filter(Boolean).map((part) => {
    try { return decodeURIComponent(part); } catch { return part; }
  });
  if (parts[0] === 'album') return parts[1] ? { name: 'album', albumId: parts[1], photoId: parts[2] } : { name: 'albums' };
  if (parts[0] === 'bistro') return { name: parts[1] === 'ordini' ? 'orders' : 'bistro' };
  if (parts[0] === 'rooftop') return { name: 'rooftop' };
  if (parts[0] === 'natale') return { name: 'christmas', step: parts[1] };
  if (parts[0] === 'cinema') return { name: 'cinema', filmId: parts[1] };
  if (parts[0] === 'regia') return { name: 'control' };
  return { name: 'home' };
}

export function tabOf(route: Route): Tab {
  if (route.name === 'albums' || route.name === 'album') return '/album';
  if (route.name === 'bistro' || route.name === 'orders') return '/bistro';
  if (route.name === 'cinema') return '/cinema';
  return route.name === 'rooftop' ? '/rooftop' : '/';
}

export const albumPath = (albumId: string, photoId?: string) =>
  `/album/${encodeURIComponent(albumId)}${photoId ? `/${encodeURIComponent(photoId)}` : ''}`;

// History API router. Each entry stores how many in-app steps precede it, so "back" never leaves the app.
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
window.addEventListener('popstate', emit);

const depth = () => Number(window.history.state?.depth) || 0;

export function navigate(to: string, options: { replace?: boolean } = {}) {
  if (to === window.location.pathname) return;
  if (options.replace) window.history.replaceState({ depth: depth() }, '', to);
  else window.history.pushState({ depth: depth() + 1 }, '', to);
  emit();
}

export function goBack(fallback: string) {
  if (depth() > 0) window.history.back();
  else navigate(fallback, { replace: true });
}

export function useRoute(): Route {
  const path = useSyncExternalStore(
    (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => window.location.pathname,
  );
  return useMemo(() => parseRoute(path), [path]);
}
