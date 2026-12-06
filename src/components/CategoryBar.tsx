import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';

type Props = {
  titles: string[];
  active: string;
  onSelect: (title: string) => void;
};

// Fixed segmented bar of menu categories. Sticky under the topbar, centred, never dragged.
// The active segment slides between tabs with a spring; it is kept centred in its own scroller.
export function CategoryBar({ titles, active, onSelect }: Props) {
  const tabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tabs = tabsRef.current;
    const el = tabs?.querySelector<HTMLElement>('[data-active="true"]');
    if (!tabs || !el) return;
    // Measure against the scroller: offsetLeft is relative to the wrapper, not to the scroller.
    const tabsRect = tabs.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const target = tabs.scrollLeft + (elRect.left - tabsRect.left) - tabs.clientWidth / 2 + elRect.width / 2;
    tabs.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [active]);

  return (
    <nav className="seg-bar" data-static aria-label="Categorie del menù">
      <div className="seg-tabs" ref={tabsRef}>
        {titles.map((title) => {
          const isActive = active === title;
          return (
            <button
              key={title}
              type="button"
              data-active={isActive}
              className={isActive ? 'seg-tab active' : 'seg-tab'}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => onSelect(title)}
            >
              {isActive && <motion.span layoutId="seg-indicator" className="seg-indicator" transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.8 }} />}
              <span>{title}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
