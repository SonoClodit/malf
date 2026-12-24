import { motion } from 'motion/react';
import { Building2, Camera, Stars, Utensils, type LucideIcon } from 'lucide-react';
import { navigate, type Tab } from '../lib/router';
import { useBistro } from '../state/bistro';
import { scrollToTop } from './Page';

const ITEMS: { to: Tab; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Palazzo', icon: Building2 },
  { to: '/album', label: 'Studio', icon: Camera },
  { to: '/bistro', label: 'Bistrot', icon: Utensils },
  { to: '/rooftop', label: 'Rooftop', icon: Stars },
];

// Tab bar. Tapping the current tab returns to its first screen, then to the top of it.
export function Dock({ active }: { active: Tab }) {
  const { openOrders } = useBistro();
  return (
    <nav className="dock" aria-label="Navigazione MALF">
      {ITEMS.map(({ to, label, icon: Icon }) => {
        const isActive = active === to;
        const badge = to === '/bistro' ? openOrders.length : 0;
        return (
          <button
            key={to}
            type="button"
            className={isActive ? 'dock-item active' : 'dock-item'}
            aria-current={isActive ? 'page' : undefined}
            aria-label={badge ? `${label}, ${badge} ${badge === 1 ? 'ordine aperto' : 'ordini aperti'}` : label}
            onClick={() => (window.location.pathname === to ? scrollToTop() : navigate(to))}
          >
            <span className="dock-icon">
              {isActive && <motion.span layoutId="dock-indicator" className="dock-indicator" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}
              <Icon size={18} strokeWidth={1.8} />
              {badge > 0 && <span className="badge">{badge}</span>}
            </span>
            <small>{label}</small>
          </button>
        );
      })}
    </nav>
  );
}
