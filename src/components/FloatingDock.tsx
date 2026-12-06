import { motion } from 'motion/react';
import { Home, Camera, Utensils, Building2 } from 'lucide-react';
export type Room = 'home' | 'studio' | 'bistro' | 'building';
const items = [
  ['home', 'Home', Home],
  ['studio', 'Album', Camera],
  ['bistro', 'Bistrot', Utensils],
  ['building', 'Palazzo', Building2],
] as const;
export function FloatingDock({ active, onChange }: { active: Room; onChange: (r: Room) => void }) {
  return (
    <nav className="dock" aria-label="Navigazione MALF">
      {items.map(([id, label, Icon]) => (
        <button key={id} onClick={() => onChange(id)} className={active === id ? 'active' : ''} aria-current={active === id ? 'page' : undefined}>
          <span className="dock-icon">{active === id && <motion.i layoutId="dock-active" transition={{ type: 'spring', stiffness: 300, damping: 30 }} />}<Icon size={17} /></span>
          <small>{label}</small>
        </button>
      ))}
    </nav>
  );
}
