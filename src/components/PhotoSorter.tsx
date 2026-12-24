import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import type { Album } from '../lib/api';
import { sortPhotos, useAlbums } from '../state/albums';

const HOLD_MS = 170;
const SLOP = 8;
const EDGE = 70;

type Drag = { id: string; x: number; y: number; dx: number; dy: number; size: number };

// Manual order of the photos. A short hold lifts a photo, so a plain swipe still scrolls the album.
// During a drag only the CSS `order` changes: moving the touched node in the DOM would end the touch on iOS.
export function PhotoSorter({ album }: { album: Album }) {
  const { reorderPhotos } = useAlbums();
  const grid = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const stop = useRef<() => void>(() => undefined);
  const [lifted, setLifted] = useState<Drag | null>(null);
  const [draft, setDraft] = useState<string[] | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const ids = sortPhotos(album.photos, draft ?? []).map((photo) => photo.id);
  const idsRef = useRef(ids);
  idsRef.current = ids;

  useEffect(() => {
    const el = grid.current;
    const holdScroll = (event: TouchEvent) => { if (drag.current) event.preventDefault(); };
    el?.addEventListener('touchmove', holdScroll, { passive: false });
    return () => { el?.removeEventListener('touchmove', holdScroll); stop.current(); };
  }, []);

  const moved = (id: string, to: number) => {
    const next = idsRef.current.filter((item) => item !== id);
    next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
    return next;
  };

  const follow = () => {
    const el = grid.current;
    const d = drag.current;
    if (!el || !d) return;
    if (ghost.current) ghost.current.style.transform = `translate3d(${d.x - d.dx}px, ${d.y - d.dy}px, 0) scale(1.06)`;
    const box = el.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const step = d.size + gap;
    const columns = Math.round((box.width + gap) / step);
    const column = Math.max(0, Math.min(columns - 1, Math.floor((d.x - box.left) / step)));
    const row = Math.max(0, Math.floor((d.y - box.top) / step));
    const to = Math.min(row * columns + column, idsRef.current.length - 1);
    if (idsRef.current[to] !== d.id) {
      const next = moved(d.id, to);
      idsRef.current = next;
      setDraft(next);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>, id: string) => {
    if (event.button !== 0 || !event.isPrimary || drag.current) return;
    const { pointerId, clientX, clientY, pointerType } = event;
    const box = event.currentTarget.getBoundingClientRect();
    const start: Drag = { id, x: clientX, y: clientY, dx: clientX - box.left, dy: clientY - box.top, size: box.width };
    let frame = 0;

    // Near the top or bottom edge the album scrolls under the finger.
    const autoScroll = () => {
      const d = drag.current;
      const page = grid.current?.closest('.page');
      if (!d || !page) return;
      const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0;
      const bottom = document.querySelector('.bottom')?.getBoundingClientRect().top ?? window.innerHeight;
      const push = d.y < top + EDGE ? d.y - top - EDGE : d.y > bottom - EDGE ? d.y - bottom + EDGE : 0;
      if (push) {
        page.scrollTop += Math.max(-12, Math.min(12, push / 5));
        follow();
      }
      frame = requestAnimationFrame(autoScroll);
    };
    const lift = () => {
      drag.current = start;
      setLifted({ ...start });
      frame = requestAnimationFrame(autoScroll);
    };
    const timer = window.setTimeout(lift, pointerType === 'mouse' ? 0 : HOLD_MS);

    const finish = () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      stop.current = () => undefined;
      drag.current = null;
    };
    const onMove = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (!drag.current) {
        if (Math.hypot(e.clientX - clientX, e.clientY - clientY) > SLOP) finish();
        return;
      }
      drag.current.x = e.clientX;
      drag.current.y = e.clientY;
      follow();
    };
    const settle = (save: boolean) => {
      const wasLifted = drag.current !== null;
      finish();
      if (!wasLifted) return;
      if (save && draftRef.current) reorderPhotos(album.id, idsRef.current);
      setLifted(null);
      setDraft(null);
    };
    const onUp = (e: globalThis.PointerEvent) => { if (e.pointerId === pointerId) settle(true); };
    const onCancel = (e: globalThis.PointerEvent) => { if (e.pointerId === pointerId) settle(false); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    stop.current = finish;
  };

  const onKeyDown = (event: KeyboardEvent, id: string) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const to = ids.indexOf(id) + (delta ?? 0);
    if (!delta || to < 0 || to >= ids.length) return;
    event.preventDefault();
    reorderPhotos(album.id, moved(id, to));
  };

  const photo = lifted && album.photos.find((item) => item.id === lifted.id);

  return (
    <>
      <div className="photo-grid sorting" ref={grid}>
        {album.photos.map((item) => {
          const index = ids.indexOf(item.id);
          return (
            <motion.button
              layout="position"
              transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              type="button"
              key={item.id}
              className={lifted?.id === item.id ? 'lifted' : ''}
              style={{ order: index }}
              aria-label={`Foto ${index + 1} di ${ids.length}. Usa le frecce sinistra e destra per spostarla.`}
              onPointerDown={(event) => onPointerDown(event, item.id)}
              onKeyDown={(event) => onKeyDown(event, item.id)}
              onContextMenu={(event) => event.preventDefault()}
            >
              <img src={item.thumb ?? item.data} alt="" draggable={false} />
            </motion.button>
          );
        })}
      </div>
      {lifted && photo && createPortal(
        <div ref={ghost} className="photo-ghost" style={{ width: lifted.size, height: lifted.size, transform: `translate3d(${lifted.x - lifted.dx}px, ${lifted.y - lifted.dy}px, 0) scale(1.06)` }}>
          <img src={photo.thumb ?? photo.data} alt="" />
        </div>,
        document.body,
      )}
    </>
  );
}
