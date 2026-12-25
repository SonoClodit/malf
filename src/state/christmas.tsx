import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { DECOR_END, LETTER_DRAFT } from '../data/christmas';
import { readJson, writeStorage } from '../lib/storage';
import { usePolling } from './poll';

type Saved = { startedAt: number; letter: string; cinemaAt?: number };
type Christmas = {
  active: boolean;
  decor: boolean;
  preview: boolean;
  started: boolean;
  loaded: boolean;
  cinema: boolean; // the cinema opens once the film of the surprise is over
  letter: string;
  setPreview: (on: boolean) => void;
  update: (change: { started?: boolean; letter?: string; cinema?: true }) => Promise<boolean>;
};

const ChristmasContext = createContext<Christmas | null>(null);
export const useChristmas = () => useContext(ChristmasContext)!;

const PREVIEW = 'malf-natale-anteprima';
const POLL_MS = 8_000;

// The surprise stays invisible until it is started from /regia. A preview lives only in the tab that asked for it.
export function ChristmasProvider({ room, children }: { room: string; children: ReactNode }) {
  const key = `malf_natale_v1:${room}`;
  const [saved, setSaved] = useState<Saved>(() => readJson<Saved>(key, { startedAt: 0, letter: '' }));
  const [loaded, setLoaded] = useState(false);
  const [preview, setPreviewState] = useState(() => sessionStorage.getItem(PREVIEW) === '1');

  const request = useCallback(async (init?: RequestInit) => {
    const response = await fetch(`/api/natale?room=${encodeURIComponent(room)}`, { cache: 'no-store', ...init });
    if (!response.ok) throw new Error('natale');
    const next = (await response.json()) as Saved;
    setSaved((current) => (current.startedAt === next.startedAt && current.letter === next.letter && current.cinemaAt === next.cinemaAt ? current : next));
    writeStorage(key, next);
    setLoaded(true);
  }, [room, key]);

  usePolling(() => { request().catch(() => undefined); }, POLL_MS);

  const value = useMemo<Christmas>(() => {
    const started = saved.startedAt > 0;
    const active = started || preview;
    return {
      active,
      decor: active && Date.now() < DECOR_END.getTime(),
      preview: preview && !started,
      started,
      loaded,
      cinema: Boolean(saved.cinemaAt) || (preview && !started),
      letter: saved.letter || LETTER_DRAFT,
      setPreview: (on) => {
        if (on) sessionStorage.setItem(PREVIEW, '1'); else sessionStorage.removeItem(PREVIEW);
        setPreviewState(on);
      },
      update: (change) => request({ method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(change) }).then(() => true, () => false),
    };
  }, [saved, preview, loaded, request]);

  return <ChristmasContext.Provider value={value}>{children}</ChristmasContext.Provider>;
}
