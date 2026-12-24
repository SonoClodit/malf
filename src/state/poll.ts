import { useEffect, useRef } from 'react';

// Runs a task now, on an interval while the app is on screen, and again when the user comes back to it.
export function usePolling(task: () => void, everyMs: number) {
  const latest = useRef(task);
  latest.current = task;
  useEffect(() => {
    const run = () => { if (document.visibilityState === 'visible') latest.current(); };
    run();
    const id = window.setInterval(run, everyMs);
    document.addEventListener('visibilitychange', run);
    window.addEventListener('online', run);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', run);
      window.removeEventListener('online', run);
    };
  }, [everyMs]);
}
