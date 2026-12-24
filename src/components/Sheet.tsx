import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls } from 'motion/react';

// Height covered by the on-screen keyboard: iOS overlays it on the page without resizing the layout.
function useKeyboardInset() {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const update = () => setInset(Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop)));
    update();
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => { view.removeEventListener('resize', update); view.removeEventListener('scroll', update); };
  }, []);
  return inset;
}

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode };

// Bottom sheet, rendered above the whole app. Closes on backdrop tap, Escape, or dragging the handle down.
export function Sheet(props: Props) {
  return createPortal(<AnimatePresence>{props.open && <SheetPanel key="sheet" {...props} />}</AnimatePresence>, document.body);
}

function SheetPanel({ onClose, title, children }: Props) {
  const drag = useDragControls();
  const panel = useRef<HTMLElement>(null);
  const keyboard = useKeyboardInset();
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    if (!panel.current?.contains(previous)) panel.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopImmediatePropagation();
      close.current();
    };
    window.addEventListener('keydown', onKey, true);
    return () => { window.removeEventListener('keydown', onKey, true); previous?.focus?.({ preventScroll: true }); };
  }, []);

  return (
    <motion.div className="sheet-backdrop" style={{ paddingBottom: keyboard }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose}>
      <motion.section
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 420, damping: 42 }}
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, info) => { if (info.offset.y > 90 || info.velocity.y > 500) onClose(); }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-head" onPointerDown={(event) => drag.start(event)}>
          <span className="sheet-grabber" aria-hidden="true" />
          <h2>{title}</h2>
        </div>
        <div className="sheet-body">{children}</div>
      </motion.section>
    </motion.div>
  );
}

// Two-button confirmation for anything that cannot be undone.
export function ConfirmSheet({ open, title, text, action, onConfirm, onClose }: { open: boolean; title: string; text: string; action: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p>{text}</p>
      <div className="sheet-actions">
        <button type="button" className="button" onClick={onClose}>Annulla</button>
        <button type="button" className="button danger" onClick={() => { onClose(); onConfirm(); }}>{action}</button>
      </div>
    </Sheet>
  );
}
