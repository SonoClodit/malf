import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useDragControls, LayoutGroup } from 'motion/react';
import { GripVertical } from 'lucide-react';

type Props = {
  titles: string[];
  active: string;
  onSelect: (title: string) => void;
  // Overlay that spans the area between the topbar and the dock; the pill is kept inside it.
  host: HTMLElement | null;
  // Space to keep free at the bottom of the host (e.g. the order summary bar).
  bottomGap: number;
};

const EDGE = 8;
const START_TOP = 12;

// Compact floating pill of menu categories. The grip is the only drag handle, so taps on the
// categories never start a drag. Its bounds are measured from the host, so it stays on screen.
export function CategoryPill({ titles, active, onSelect, host, bottomGap }: Props) {
  const controls = useDragControls();
  const pillRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [bounds, setBounds] = useState<{ left: number; right: number; top: number; bottom: number } | null>(null);

  // Drag limits relative to the pill's starting spot (centred, START_TOP from the host top).
  useLayoutEffect(() => {
    if (!host || !pillRef.current) return;
    const measure = () => {
      const hostW = host.clientWidth;
      const hostH = host.clientHeight;
      const pillW = pillRef.current!.offsetWidth;
      const pillH = pillRef.current!.offsetHeight;
      const startLeft = (hostW - pillW) / 2;
      setBounds({
        left: EDGE - startLeft,
        right: hostW - pillW - EDGE - startLeft,
        top: EDGE - START_TOP,
        bottom: hostH - pillH - bottomGap - START_TOP,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, [host, bottomGap, titles.length]);

  // Keep the active category visible inside the pill's own horizontal scroller.
  useEffect(() => {
    const tabs = tabsRef.current;
    const el = tabs?.querySelector<HTMLElement>('[data-active="true"]');
    if (!tabs || !el) return;
    // Measure against the scroller itself: offsetLeft is relative to the pill, not to the scroller.
    const tabsRect = tabs.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const target = tabs.scrollLeft + (elRect.left - tabsRect.left) - tabs.clientWidth / 2 + elRect.width / 2;
    tabs.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [active]);

  if (!host) return null;

  return createPortal(
    <div className="cat-pill-layer">
      <LayoutGroup id="categories">
        <motion.div
          ref={pillRef}
          className="cat-pill"
          drag
          dragControls={controls}
          dragListener={false}
          dragConstraints={bounds ?? undefined}
          dragElastic={0.15}
          dragMomentum={false}
          whileDrag={{ scale: 1.04 }}
          onDragStart={() => { dragging.current = true; }}
          onDragEnd={() => { window.setTimeout(() => { dragging.current = false; }, 180); }}
          initial={false}
        >
          <button type="button" className="cat-grip" aria-label="Sposta la barra delle categorie" onPointerDown={(e) => controls.start(e)}>
            <GripVertical size={14} />
          </button>
          <div className="cat-tabs" ref={tabsRef}>
            {titles.map((title) => {
              const isActive = active === title;
              return (
                <button
                  key={title}
                  type="button"
                  data-active={isActive}
                  className={isActive ? 'cat-tab active' : 'cat-tab'}
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => { if (!dragging.current) onSelect(title); }}
                >
                  {isActive && <motion.span layoutId="cat-indicator" className="cat-indicator" transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.8 }} />}
                  <span>{title}</span>
                </button>
              );
            })}
          </div>
        </motion.div>
      </LayoutGroup>
    </div>,
    host,
  );
}
