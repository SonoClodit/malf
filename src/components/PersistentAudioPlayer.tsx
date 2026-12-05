import { useState } from 'react';
import { Music2, Pause, Play } from 'lucide-react';
export function PersistentAudioPlayer() {
 const [playing,setPlaying]=useState(false);
 const command=(fn:string)=>{ const frame=document.getElementById('malf-youtube-audio') as HTMLIFrameElement|null; frame?.contentWindow?.postMessage(JSON.stringify({event:'command',func:fn,args:''}),'*'); setPlaying(fn==='playVideo'); };
 return <><iframe id="malf-youtube-audio" title="La nostra canzone" className="audio-frame" src="https://www.youtube.com/embed/5ptdEemGjrQ?enablejsapi=1&autoplay=0&loop=1&playlist=5ptdEemGjrQ" allow="autoplay; encrypted-media"/><div className="audio-pill"><span className="audio-art"><Music2 size={15}/></span><span className="audio-copy"><b>La nostra canzone</b><small>La nostra canzone · YouTube</small></span><button aria-label={playing?'Metti in pausa':'Riproduci'} onClick={()=>command(playing?'pauseVideo':'playVideo')}>{playing?<Pause size={17}/>:<Play size={17}/>}</button></div></>;
}