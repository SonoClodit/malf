import { useEffect, useSyncExternalStore } from 'react';

type Film = { url: string | null; progress: number; failed: boolean };
type Manifest = { version: string; parts: number; size: number };

const TRIES = 4;
const AT_ONCE = 3;
const pause = (ms: number) => new Promise((resolve) => { window.setTimeout(resolve, ms); });

// The film is fetched whole, once, while the present is being unwrapped: on the wall it never stops to load.
let film: Film = { url: null, progress: 0, failed: false };
let loading = '';
const listeners = new Set<() => void>();
const set = (next: Partial<Film>) => { film = { ...film, ...next }; listeners.forEach((listener) => listener()); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

async function read(url: string): Promise<Response | null> {
  for (let i = 0; ; i += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
      if (response.status === 404) return null;
      throw new Error(String(response.status));
    } catch (error) {
      if (i + 1 >= TRIES) throw error;
      await pause(800 * 2 ** i);
    }
  }
}

async function load(room: string) {
  const base = `/api/film?room=${encodeURIComponent(room)}`;
  const answer = await read(base);
  if (!answer) throw new Error('no film');
  const { version, parts, size } = (await answer.json()) as Manifest;
  if (!version || !(parts > 0)) throw new Error('no film');
  const pieces: Blob[] = [];
  let next = 0;
  let done = 0;
  const work = async () => {
    while (next < parts) {
      const i = next; next += 1;
      const part = await read(`${base}&version=${version}&part=${i}`);
      if (!part) throw new Error('missing part');
      pieces[i] = await part.blob();
      done += pieces[i].size;
      set({ progress: Math.min(1, done / size) });
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  if (done !== size) throw new Error('incomplete');
  set({ url: URL.createObjectURL(new Blob(pieces, { type: 'video/mp4' })), progress: 1 });
}

export function useFilm(room: string): Film {
  useEffect(() => {
    if (loading === room && !film.failed) return;
    loading = room;
    if (film.url) URL.revokeObjectURL(film.url);
    set({ url: null, progress: 0, failed: false });
    load(room).catch(() => set({ failed: true }));
  }, [room]);
  return useSyncExternalStore(subscribe, () => film);
}
