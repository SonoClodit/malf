import { useState } from 'react';
import { motion } from 'motion/react';
import { Music2, Pause, Play } from 'lucide-react';
import { song } from '../data/content';

// The YouTube iframe lives in the app shell, so it survives route changes.
// Playback starts only from a user tap (iOS blocks audio that is not unlocked by a gesture).
// Compact by default, like a Dynamic Island; a tap on the body expands it.
export function AudioPlayer() {
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);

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
      <motion.div className="audio-island" layout transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.8 }}>
        <div className="audio-compact">
          <button type="button" className="audio-art-button" aria-expanded={expanded} aria-label={expanded ? 'Riduci il player' : 'Mostra il player'} onClick={() => setExpanded(!expanded)}>
            <span className="audio-art"><Music2 size={15} /></span>
          </button>
          <span className="audio-copy"><b>{song.title}</b><small>{playing ? 'In riproduzione' : 'Avvio manuale'}</small></span>
          <button type="button" className="audio-play" aria-label={playing ? 'Metti in pausa' : 'Riproduci'} onClick={toggle}>
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
        </div>
        {expanded && (
          <motion.div className="audio-expanded" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <span>La nostra canzone, sempre con noi mentre cambi stanza.</span>
            <button type="button" onClick={() => setExpanded(false)}>Chiudi</button>
          </motion.div>
        )}
      </motion.div>
    </>
  );
}
