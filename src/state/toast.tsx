import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';

type Toast = { id: number; text: string; tone: 'info' | 'error'; onTap?: () => void };
type Show = (text: string, options?: { tone?: Toast['tone']; onTap?: () => void }) => void;

const ToastContext = createContext<Show>(() => undefined);
export const useToast = () => useContext(ToastContext);

// One message at a time, just under the top bar, where it never covers a sheet or the cart.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback<Show>((text, options = {}) => {
    window.clearTimeout(timer.current);
    setToast({ id: Date.now(), text, tone: options.tone ?? 'info', onTap: options.onTap });
    timer.current = window.setTimeout(() => setToast(null), options.tone === 'error' ? 6000 : 3800);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-slot" role="status">
        <AnimatePresence>
          {toast && (
            <motion.button
              key={toast.id}
              type="button"
              className={`toast ${toast.tone}`}
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              onClick={() => { setToast(null); toast.onTap?.(); }}
            >
              {toast.text}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
