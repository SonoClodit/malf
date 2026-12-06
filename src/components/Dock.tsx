import { motion } from 'motion/react';
import { Building2, Camera, Stars, Utensils, type LucideIcon } from 'lucide-react';
import type { Route } from '../lib/router';

const ITEMS: { to: Route; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Palazzo', icon: Building2 },
  { to: '/album', label: 'Studio', icon: Camera },
  { to: '/bistro', label: 'Bistrot', icon: Utensils },
  { to: '/rooftop', label: 'Rooftop', icon: Stars },
];

// Floating glass dock. The active pill is a shared layout element that springs between tabs.
export function Dock({ active, onNavigate }: { active: Route; onNavigate: (to: Route) => void }) {
  return (
    <nav className="dock" aria-label="Navigazione MALF">
      {ITEMS.map(({ to, label, icon: Icon }) => {
        const isActive = active === to;
        return (
          <button key={to} type="button" className={isActive ? 'dock-item active' : 'dock-item'} onClick={() => onNavigate(to)} aria-current={isActive ? 'page' : undefined}>
            <span className="dock-icon">
              {isActive && <motion.span layoutId="dock-indicator" className="dock-indicator" transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.8 }} />}
              <Icon size={18} strokeWidth={1.8} />
            </span>
            <small>{label}</small>
          </button>
        );
      })}
    </nav>
  );
}
