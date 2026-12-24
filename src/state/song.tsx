import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { song } from '../data/content';

const YOUTUBE = 'https://www.youtube.com';
const PLAYING = 1;
const BUFFERING = 3;

type Song = { playing: boolean; play: () => void; toggle: () => void };
const SongContext = createContext<Song>({ playing: false, play: () => undefined, toggle: () => undefined });
export const useSong = () => useContext(SongContext);

// The YouTube iframe lives above every screen, so the song survives route changes. It starts only from a tap.
// The state follows what the player reports, so it stays right when iOS pauses the song on its own.
export function SongProvider({ children }: { children: ReactNode }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [playing, setPlaying] = useState(false);
  const post = (message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), YOUTUBE);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== YOUTUBE || event.source !== frame.current?.contentWindow) return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        const state = data?.event === 'onStateChange' ? data.info : data?.info?.playerState;
        if (typeof state === 'number') setPlaying(state === PLAYING || state === BUFFERING);
      } catch { /* not a player message */ }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const value = useMemo<Song>(() => {
    const send = (on: boolean) => { post({ event: 'command', func: on ? 'playVideo' : 'pauseVideo', args: '' }); setPlaying(on); };
    return { playing, play: () => { if (!playing) send(true); }, toggle: () => send(!playing) };
  }, [playing]);

  return (
    <SongContext.Provider value={value}>
      {children}
      <iframe
        ref={frame}
        title={song.title}
        className="audio-frame"
        tabIndex={-1}
        src={`${YOUTUBE}/embed/${song.videoId}?enablejsapi=1&autoplay=0&playsinline=1&controls=0&loop=1&playlist=${song.videoId}&origin=${encodeURIComponent(window.location.origin)}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => post({ event: 'listening', id: 'malf-audio' })}
      />
    </SongContext.Provider>
  );
}
