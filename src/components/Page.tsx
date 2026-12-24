import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { goBack } from '../lib/router';
import { MalfLogo } from './MalfLogo';

type BarProps = { title: string; subtitle?: ReactNode; back?: string; onBack?: () => void; backLabel?: string; action?: ReactNode };

// Top bar of every screen: logo or back button, title, one action.
export function TopBar({ title, subtitle, back, onBack, backLabel = 'Indietro', action }: BarProps) {
  return (
    <header className="topbar">
      <div className="topbar-side">
        {back
          ? <button type="button" className="bar-button" aria-label={backLabel} onClick={onBack ?? (() => goBack(back))}><ChevronLeft size={24} /></button>
          : <MalfLogo variant="monogram" className="brand-mark" title="MALF" />}
      </div>
      <div className="topbar-title"><h1>{title}</h1>{subtitle && <small>{subtitle}</small>}</div>
      <div className="topbar-side end">{action}</div>
    </header>
  );
}

const positions = new Map<string, number>();

// Scrolling screen. It remembers where the user was, so going back returns to the same point.
export function Page({ id, className = '', children, ...bar }: BarProps & { id: string; className?: string; children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (scroller.current) scroller.current.scrollTop = positions.get(id) ?? 0; }, [id]);
  return (
    <>
      <div className="page" ref={scroller} onScroll={(event) => positions.set(id, event.currentTarget.scrollTop)}>
        <div className={`page-inner ${className}`}>{children}</div>
      </div>
      <TopBar {...bar} />
    </>
  );
}

export const scrollToTop = () => document.querySelector('.page')?.scrollTo({ top: 0, behavior: 'smooth' });
