import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MalfLogo } from './MalfLogo';

const SEEN_KEY = 'malf-splash-seen';
const HOLD_MS = 1900;

// Opening card: the full logo fades in over the burgundy, then gives way to the app.
// Shown once per session, so it does not repeat on every route change or reload within the tab.
export function Splash() {
  const [show, setShow] = useState(() => !sessionStorage.getItem(SEEN_KEY));

  useEffect(() => {
    if (!show) return;
    sessionStorage.setItem(SEEN_KEY, '1');
    const id = window.setTimeout(() => setShow(false), HOLD_MS);
    return () => window.clearTimeout(id);
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="splash"
          className="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, filter: 'blur(12px)' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden="true"
        >
          <motion.div initial={{ opacity: 0, scale: 0.96, filter: 'blur(8px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}>
            <MalfLogo variant="full" className="splash-logo" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
