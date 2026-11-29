import { useLayoutEffect, useRef, useState } from 'react';
import { animate, AnimatePresence, motion, useIsPresent, useReducedMotion, useInView } from 'motion/react';

import { timing, easing } from "./tokens";
import { useListMotion } from "./hooks";
export function AnimatedNumber({ value = 0, decimals = 0, suffix = '', duration = timing.number, initialAnimation = true, className = '' }) {
  const reduced = useReducedMotion();
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const visual = useRef(null);
  const seen = useInView(visual, { once: true, initial: typeof IntersectionObserver === "undefined" });
  const visible = typeof IntersectionObserver === "undefined" || seen;
  const current = useRef(initialAnimation ? 0 : target);
  const format = number => number.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
  const formatted = format(target);
  useLayoutEffect(() => {
    const draw = v => { current.current = v; if (visual.current) visual.current.dataset.display = v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix; };
    if (!visible && !reduced) return;
    if (reduced || current.current === target) { draw(target); return; }
    draw(current.current);
    const animation = animate(current.current, target, { duration, ease: easing.entrance, onUpdate: draw, onComplete: () => draw(target) });
    return () => animation.stop();
  }, [target, decimals, suffix, duration, reduced, visible]);
  return <span role="img" aria-label={formatted} data-animated-number={target} className={`inline-grid tabular-nums ${className}`}>
    <span className="invisible col-start-1 row-start-1" aria-hidden="true">{formatted}</span>
    <span aria-hidden="true" ref={visual} data-display={formatted} className="motion-number-visual col-start-1 row-start-1" />
  </span>;
}

function AccordionBody({ children, className, ...props }) {
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const [moving, setMoving] = useState(true);
  return <motion.div {...props} inert={!present ? true : undefined} aria-hidden={!present ? true : undefined}
    initial={{ height: 0, opacity: reduced ? 1 : 0 }} animate={{ height: 'auto', opacity: 1 }}
    exit={{ height: 0, opacity: reduced ? 1 : 0, transition: { duration: reduced ? 0 : timing.collapse, ease: easing.exit } }}
    transition={{ duration: reduced ? 0 : timing.expand, ease: easing.standard }}
    onAnimationStart={() => setMoving(true)} onAnimationComplete={() => setMoving(false)}
    style={{ overflow: moving || !present ? 'hidden' : 'visible' }} data-motion-accordion="">
    <div className={className}>{children}</div>
  </motion.div>;
}

export function AnimatedAccordion({ open, children, ...props }) {
  return <AnimatePresence initial={false}>{open && <AccordionBody key="body" {...props}>{children}</AccordionBody>}</AnimatePresence>;
}

// Same wrapper identity across navigation: animation never resets child inputs or page state.
export function ContentTransition({ identity, children }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    document.querySelectorAll("[data-motion-exit]").forEach(node => node.remove());
    const element = ref.current;
    if (!element || reduced) return;
    const animation = animate(element, { opacity: [0, 1], y: [6, 0] }, { duration: timing.page, ease: easing.entrance });
    return () => { animation.stop(); element.style.opacity = '1'; element.style.transform = 'none'; };
  }, [identity, reduced]);
  return <div ref={ref} data-motion-content="">{children}</div>;
}

export function MotionList({ children, identity, className }) {
  const ref = useRef(null); useListMotion(ref, identity);
  return <div ref={ref} className={className}><AnimatePresence initial={false}>{children}</AnimatePresence></div>;
}

export function NavigationSurface({ children, ...props }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  return <motion.div {...props} inert={!present ? true : undefined} aria-hidden={!present ? true : undefined}
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    transition={{ duration: reduced ? 0 : timing.popover }}>{children}</motion.div>;
}

