import { useEffect, useRef, useState } from 'react';
import { Music2, Pause, Play } from 'lucide-react';
import { song } from '../data/content';

const YOUTUBE = 'https://www.youtube.com';
const PLAYING = 1;
const BUFFERING = 3;

// The YouTube iframe lives in the app shell, so the song survives route changes. It starts only from a tap.
// The button follows the state the player reports, so it stays right when iOS pauses the song on its own.
export function AudioPlayer() {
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

  const toggle = () => {
    post({ event: 'command', func: playing ? 'pauseVideo' : 'playVideo', args: '' });
    setPlaying(!playing);
  };

  return (
    <>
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
      <button type="button" className="audio" aria-label={playing ? `Metti in pausa ${song.title}` : `Riproduci ${song.title}`} onClick={toggle}>
        <span className="audio-art"><Music2 size={15} /></span>
        <span className="audio-copy"><b>{song.title}</b><small>{playing ? 'In riproduzione' : 'Tocca per ascoltare'}</small></span>
        <span className="audio-play">{playing ? <Pause size={16} /> : <Play size={16} />}</span>
      </button>
    </>
  );
}
