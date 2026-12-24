import { useState } from 'react';
import { Music2, Pause, Play } from 'lucide-react';
import { song } from '../data/content';
import { SnowCap } from './SnowCap';
import { useSong } from '../state/song';

export function AudioPlayer() {
  const { playing, toggle } = useSong();
  const [cover, setCover] = useState(true);
  return (
    <button type="button" className="audio" aria-label={playing ? `Metti in pausa ${song.title}` : `Riproduci ${song.title}`} onClick={toggle}>
      <SnowCap on="player" />
      <span className="audio-art">{cover ? <img src={song.cover} alt="" onError={() => setCover(false)} /> : <Music2 size={18} />}</span>
      <span className="audio-copy"><b>{song.title}</b><small>{song.artist}</small></span>
      <span className="audio-play">{playing ? <Pause size={22} fill="currentColor" strokeWidth={0} /> : <Play size={22} fill="currentColor" strokeWidth={0} />}</span>
    </button>
  );
}
