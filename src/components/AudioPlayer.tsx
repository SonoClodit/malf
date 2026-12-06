import { useState } from 'react';
import { Music2, Pause, Play } from 'lucide-react';
import { song } from '../data/content';

// The YouTube iframe lives in the app shell, so it survives route changes.
// Playback starts only from a user tap (iOS blocks audio that is not unlocked by a gesture).
export function AudioPlayer() {
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const frame = document.getElementById('malf-audio') as HTMLIFrameElement | null;
    const func = playing ? 'pauseVideo' : 'playVideo';
    frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: '' }), '*');
    setPlaying(!playing);
  };
  return (
    <>
      <iframe
        id="malf-audio"
        title={song.title}
        className="audio-frame"
        src={`https://www.youtube.com/embed/${song.videoId}?enablejsapi=1&autoplay=0&playsinline=1&controls=0&loop=1&playlist=${song.videoId}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <div className="audio-pill">
        <span className="audio-art"><Music2 size={15} /></span>
        <span className="audio-copy"><b>{song.title}</b><small>Avvio manuale</small></span>
        <button type="button" aria-label={playing ? 'Metti in pausa' : 'Riproduci'} onClick={toggle}>
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
      </div>
    </>
  );
}
