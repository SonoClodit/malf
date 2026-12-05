import { useState } from 'react';
import { Music2, Pause, Play } from 'lucide-react';

export function PersistentAudioPlayer() {
  const [playing, setPlaying] = useState(false);
  const command = (fn: string) => {
    // The command is sent only from the user's tap: no autoplay before iOS unlocks media.
    const frame = document.getElementById('malf-youtube-audio') as HTMLIFrameElement | null;
    frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: fn, args: '' }), '*');
    setPlaying(fn === 'playVideo');
  };
  return <>
    <iframe
      id="malf-youtube-audio"
      title="La nostra canzone"
      className="audio-frame"
      width="200"
      height="200"
      loading="eager"
      src="https://www.youtube.com/embed/5ptdEemGjrQ?enablejsapi=1&autoplay=0&playsinline=1&controls=0&loop=1&playlist=5ptdEemGjrQ"
      allow="autoplay; encrypted-media; picture-in-picture"
      referrerPolicy="strict-origin-when-cross-origin"
    />
    <div className="audio-pill">
      <span className="audio-art"><Music2 size={15} /></span>
      <span className="audio-copy"><b>La nostra canzone</b><small>Player YouTube · avvio manuale</small></span>
      <button aria-label={playing ? 'Metti in pausa' : 'Riproduci'} onClick={() => command(playing ? 'pauseVideo' : 'playVideo')}>
        {playing ? <Pause size={17} /> : <Play size={17} />}
      </button>
    </div>
  </>;
}
