export const STORAGE = {
  roomKey: 'malf_room_key',
  albumsCache: 'malf_albums_cache_v2',
  lightMode: 'malf-light-mode',
  userSites: 'malf_universe_user_sites',

} as const;

export const DEFAULT_ROOM_KEY = 'malf-2026-alfo-mary';

export function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  } catch {
    // Storage full or disabled: the cloud copy stays authoritative.
  }
}
