import { Children, isValidElement, type ReactNode } from 'react';
import { motion, useReducedMotion, type Variants } from 'motion/react';

// Staggered entrance for a screen. Each child rises in with a blur-fade, 60 ms apart.
// Children marked `data-static` (sticky bars, overlays) are rendered as they are, outside the sequence.
const EASE = [0.22, 1, 0.36, 1] as const;

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};

const rise: Variants = {
  hidden: { opacity: 0, y: 16, filter: 'blur(8px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.7, ease: EASE },
    // Drop the filter once settled: a filter left in place creates a containing block for overlays.
    transitionEnd: { filter: 'none' },
  },
};

const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.4 } },
};

export function Stagger({ className, children }: { className: string; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} variants={container} initial="hidden" animate="show">
      {Children.map(children, (child) => {
        if (!isValidElement(child)) return child;
        if ((child.props as { 'data-static'?: boolean })['data-static']) return child;
        return <motion.div variants={reduce ? fade : rise}>{child}</motion.div>;
      })}
    </motion.div>
  );
}
