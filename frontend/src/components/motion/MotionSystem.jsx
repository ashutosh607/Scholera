import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useIsPresent, useInView } from 'motion/react';
import { gsap } from 'gsap';
import { useMotionReduced, limitedMotion } from './preferences';

import { timing, easing, gsapEase, distance } from "./tokens";
import { useListMotion } from "./hooks";
export function AnimatedNumber({ value = 0, decimals = 0, suffix = '', duration = timing.number, initialAnimation = true, className = '', formatter }) {
  const reduced = useMotionReduced();
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const visual = useRef(null);
  const seen = useInView(visual, { once: true, initial: typeof IntersectionObserver === "undefined" });
  const visible = typeof IntersectionObserver === "undefined" || seen;
  const current = useRef(initialAnimation ? 0 : target);
  const format = number => formatter ? formatter(number) : number.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
  const formatted = format(target);
  useLayoutEffect(() => {
    const draw = v => { current.current = v; if (visual.current) visual.current.dataset.display = formatter ? formatter(v) : v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix; };
    if (!visible && !reduced) return;
    if (reduced || current.current === target) { draw(target); return; }
    draw(current.current);
    const value = { number: current.current };
    const animation = gsap.to(value, { number: target, duration, ease: gsapEase.entrance, onUpdate: () => draw(value.number), onComplete: () => draw(target) });
    return () => animation.kill();
  }, [target, decimals, suffix, duration, reduced, visible, formatter]);
  return <span role="img" aria-label={formatted} data-animated-number={target} className={`inline-grid tabular-nums ${className}`}>
    <span className="invisible col-start-1 row-start-1" aria-hidden="true">{formatted}</span>
    <span aria-hidden="true" ref={visual} data-display={formatted} className="motion-number-visual col-start-1 row-start-1" />
  </span>;
}

function AccordionBody({ children, className, ...props }) {
  const reduced = useMotionReduced();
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
  const reduced = useMotionReduced();
  useLayoutEffect(() => {
    document.querySelectorAll("[data-motion-exit]").forEach(node => node.remove());
    const element = ref.current;
    if (!element || reduced) return;
    // Animate leaf surfaces, never the page wrapper: it contains sticky panels
    // and fixed overlays whose containing blocks must remain unchanged.
    const candidates = [...element.querySelectorAll('h1, [data-motion-summary], .overview-card')];
    const targets = candidates.filter(node => !node.closest('[role="dialog"]') && !candidates.some(parent => parent !== node && parent.contains(node)) && node.getBoundingClientRect().top < window.innerHeight);
    if (!targets.length) return;
    const context = gsap.context(() => {
      gsap.fromTo(targets.slice(0, limitedMotion() ? 2 : 8), { opacity: .35, y: distance.content }, {
        opacity: 1, y: 0, duration: timing.page, stagger: limitedMotion() ? 0 : timing.stagger,
        ease: gsapEase.entrance, clearProps: 'opacity,transform',
      });
    }, element);
    return () => context.revert();
  }, [identity, reduced]);
  return <div ref={ref} data-motion-content="">{children}</div>;
}

export function MotionList({ children, identity, className }) {
  const ref = useRef(null); useListMotion(ref, identity);
  return <div ref={ref} className={className}><AnimatePresence initial={false}>{children}</AnimatePresence></div>;
}

export function NavigationSurface({ children, ...props }) {
  const present = useIsPresent();
  const reduced = useMotionReduced();
  const ref = useRef(null);
  useLayoutEffect(() => {
    const panel = ref.current?.querySelector('aside');
    if (!panel || reduced) return;
    const context = gsap.context(() => {
      if (present) gsap.fromTo(panel, { x: -distance.drawer }, { x: 0, duration: timing.overlay, ease: gsapEase.entrance, clearProps: 'transform' });
      else gsap.to(panel, { x: -distance.drawer, duration: timing.exit, ease: gsapEase.feedback });
    }, ref.current);
    return () => context.revert();
  }, [present, reduced]);
  return <motion.div ref={ref} {...props} inert={!present ? true : undefined} aria-hidden={!present ? true : undefined}
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    transition={{ duration: reduced ? 0 : timing.popover }}>{children}</motion.div>;
}

