import { motion } from 'motion/react';
import { Building2, Camera, Utensils, Stars } from 'lucide-react';
export type Room = 'building'|'studio'|'bistro'|'rooftop';
const items=[['building','Palazzo',Building2],['studio','Studio',Camera],['bistro','Bistrot',Utensils],['rooftop','Rooftop',Stars]] as const;
export function FloatingDock({active,onChange}:{active:Room;onChange:(r:Room)=>void}) { return <nav className="dock" aria-label="Navigazione MALF">{items.map(([id,label,Icon])=><button key={id} onClick={()=>onChange(id)} className={active===id?'active':''}><span className="dock-icon">{active===id&&<motion.i layoutId="dock-active" transition={{type:'spring',stiffness:300,damping:30}}/>}<Icon size={17}/></span><small>{label}</small></button>)}</nav>; }