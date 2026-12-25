import { Building2, Camera, Clapperboard, Stars, Utensils, type LucideIcon } from 'lucide-react';
import { navigate, type Tab } from '../lib/router';
import { useBistro } from '../state/bistro';
import { useChristmas } from '../state/christmas';
import { scrollToTop } from './Page';
import { SnowCap } from './SnowCap';

const ITEMS: { to: Tab; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Palazzo', icon: Building2 },
  { to: '/album', label: 'Studio', icon: Camera },
  { to: '/bistro', label: 'Bistrot', icon: Utensils },
  { to: '/rooftop', label: 'Rooftop', icon: Stars },
];

const CINEMA = { to: '/cinema' as Tab, label: 'Cinema', icon: Clapperboard };

// Tab bar. Tapping the current tab returns to its first screen, then to the top of it.
export function Dock({ active }: { active: Tab }) {
  const { openOrders } = useBistro();
  const { cinema } = useChristmas();
  const items = cinema ? [...ITEMS, CINEMA] : ITEMS;
  return (
    <nav className={cinema ? 'dock five' : 'dock'} aria-label="Navigazione MALF">
      <SnowCap on="dock" />
      {items.map(({ to, label, icon: Icon }) => {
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
              <Icon size={24} strokeWidth={isActive ? 2.1 : 1.7} />
              {badge > 0 && <span className="badge">{badge}</span>}
            </span>
            <small>{label}</small>
          </button>
        );
      })}
    </nav>
  );
}
