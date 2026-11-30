import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { animate } from "motion/react";
import { gsap } from 'gsap';
import { useMotionReduced, limitedMotion } from './preferences';
import { timing, easing, gsapEase, distance } from "./tokens";

// Retains the existing React subtree and its inputs while changing a detail view.
export function usePanelMotion(identity) {
  const ref = useRef(null);
  const reduced = useMotionReduced();
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || reduced) return;
    const context = gsap.context(() => {
      gsap.fromTo(element, { opacity: .4, y: distance.content }, {
        opacity: 1, y: 0, duration: timing.content, ease: gsapEase.entrance, clearProps: 'opacity,transform',
      });
    }, element);
    return () => context.revert();
  }, [identity, reduced]);
  return ref;
}
// Retains an exiting overlay even when its owning resource/conditional wrapper unmounts.
// The snapshot is visual-only, inert and aria-hidden; live focus management ends immediately.
export function useOverlayMotion(ref, kind = 'dialog') {
  const reduced = useMotionReduced();
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || reduced) return;
    const panel = element.querySelector('.overlay-panel');
    const context = gsap.context(() => {
      gsap.fromTo(element, { opacity: 0 }, { opacity: 1, duration: timing.overlay, clearProps: 'opacity' });
      if (panel) gsap.fromTo(panel, kind === 'drawer' ? { x: distance.drawer } : { y: distance.panel, scale: .98 }, {
        x: 0, y: 0, scale: 1, duration: timing.overlay, ease: gsapEase.entrance, clearProps: 'transform',
      });
    }, element);
    return () => {
      const snapshot = element.cloneNode(true);
      context.revert();
      // StrictMode replays effects while retaining the element. Only an actual
      // unmount gets an exit snapshot; a preference change must settle instantly.
      queueMicrotask(() => {
        if (element.isConnected || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        snapshot.inert = true; snapshot.setAttribute('aria-hidden', 'true'); snapshot.removeAttribute('role'); snapshot.removeAttribute('aria-modal');
        snapshot.removeAttribute('id');
        snapshot.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        snapshot.style.pointerEvents = 'none'; snapshot.style.opacity = '1';
        const host = document.createElement('div');
        host.dataset.motionExit = '';
        host.inert = true; host.setAttribute('aria-hidden', 'true');
        const shadow = host.attachShadow({ mode: 'closed' });
        // Reuse stylesheet nodes instead of serializing thousands of CSS rules.
        document.querySelectorAll('style, link[rel="stylesheet"]').forEach(style => shadow.append(style.cloneNode(true)));
        shadow.append(snapshot);
        document.body.appendChild(host);
        const exit = gsap.timeline({ onComplete: () => { clearTimeout(timeout); host.remove(); } });
        exit.to(snapshot, { opacity: 0, duration: timing.exit }, 0);
        const exitPanel = snapshot.querySelector('.overlay-panel');
        if (exitPanel) exit.to(exitPanel, { ...(kind === 'drawer' ? { x: distance.drawer } : { y: distance.panel, scale: .98 }), duration: timing.exit, ease: gsapEase.feedback }, 0);
        const timeout = setTimeout(() => { exit.kill(); host.remove(); }, 300);
      });
    };
  }, [ref, kind, reduced]);
}

export function useNumericTween(targets, draw, duration = timing.chart, identities) {
  const current = useRef(new Map());
  const onDraw = useEffectEvent(draw);
  const reduced = useMotionReduced();
  const key = JSON.stringify({ values: targets, ids: identities || targets.map((_, index) => index) });
  useLayoutEffect(() => {
    const { values: to, ids } = JSON.parse(key);
    const from = ids.map(id => current.current.get(id) || 0);
    const render = t => {
      const values = to.map((n, i) => from[i] + (n - from[i]) * t);
      current.current = new Map(ids.map((id, index) => [id, values[index]]));
      onDraw(values);
    };
    if (reduced || to.every((value, index) => value === from[index])) { render(1); return; }
    render(0);
    const progress = { value: 0 };
    const animation = gsap.to(progress, { value: 1, duration, ease: gsapEase.entrance, onUpdate: () => render(progress.value), onComplete: () => render(1) });
    return () => animation.kill();
  }, [key, duration, reduced]);
}

export function useListMotion(ref, identity) {
  const reduced = useMotionReduced();
  const previous = useRef(new Map());
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    // Sortable transforms belong exclusively to dnd-kit.
    const nodes = [...root.querySelectorAll('[data-motion-item]')].filter(node => !node.querySelector('[aria-roledescription="sortable"]') && !node.closest('[data-sortable], [data-dnd-sortable], [data-dragging="true"]'));
    const next = new Map(); const animations = [];
    nodes.forEach((node, index) => {
      const id = node.dataset.motionItem; const rect = node.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      next.set(id, { top });
      if (reduced || index >= (limitedMotion() ? 6 : 20) || rect.bottom < 0 || rect.top > innerHeight) return;
      const old = previous.current.get(id);
      if (old && Math.abs(old.top - top) > 1) animations.push(animate(node, { y: [old.top - top, 0] }, { duration: timing.content, ease: easing.standard }));
      else if (!old) animations.push(animate(node, { opacity: [0, 1], y: [4, 0] }, { duration: timing.content, delay: Math.min(index * .03, .12), ease: easing.entrance }));
    });
    previous.current = next;
    return () => animations.forEach(a => a.stop());
  }, [identity, reduced, ref]);
}

