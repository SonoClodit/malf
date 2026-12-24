import { Music2, Pause, Play } from 'lucide-react';
import { song } from '../data/content';
import { useSong } from '../state/song';

export function AudioPlayer() {
  const { playing, toggle } = useSong();
  return (
    <button type="button" className="audio" aria-label={playing ? `Metti in pausa ${song.title}` : `Riproduci ${song.title}`} onClick={toggle}>
      <span className="audio-art"><Music2 size={15} /></span>
      <span className="audio-copy"><b>{song.title}</b><small>{playing ? 'In riproduzione' : 'Tocca per ascoltare'}</small></span>
      <span className="audio-play">{playing ? <Pause size={16} /> : <Play size={16} />}</span>
    </button>
  );
}
