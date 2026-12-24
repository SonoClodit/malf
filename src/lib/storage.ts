export const STORAGE = {
  roomKey: 'malf_room_key',
  // Per-room keys: the couple code is appended, so switching code never shows another room's data.
  albums: 'malf_albums_v3:',
  cart: 'malf_cart_v1:',
} as const;

export const DEFAULT_ROOM_KEY = 'malf-2026-alfo-mary';

export function readRoom(): string {
  try { return window.localStorage.getItem(STORAGE.roomKey) || DEFAULT_ROOM_KEY; } catch { return DEFAULT_ROOM_KEY; }
}

export function readJson<T>(key: string, fallback: T): T {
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
