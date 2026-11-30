import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { animate, useReducedMotion } from "motion/react";
import { timing, easing } from "./tokens";
// Retains an exiting overlay even when its owning resource/conditional wrapper unmounts.
// The snapshot is visual-only, inert and aria-hidden; live focus management ends immediately.
export function useOverlayMotion(ref, kind = 'dialog') {
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || reduced) return;
    const panel = element.querySelector('.overlay-panel');
    const entrance = animate(element, { opacity: [0, 1] }, { duration: timing.overlay });
    const panelMotion = panel && animate(panel, kind === 'drawer' ? { x: [24, 0] } : { y: [6, 0], scale: [.97, 1] }, { duration: timing.overlay, ease: easing.entrance });
    return () => {
      entrance.stop(); panelMotion?.stop();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const snapshot = element.cloneNode(true);
      snapshot.inert = true; snapshot.setAttribute('aria-hidden', 'true'); snapshot.removeAttribute('role'); snapshot.removeAttribute('aria-modal');
      snapshot.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
      snapshot.style.pointerEvents = 'none'; snapshot.style.opacity = '1';
      const host = document.createElement('div');
      host.dataset.motionExit = '';
      host.inert = true; host.setAttribute('aria-hidden', 'true');
      const shadow = host.attachShadow({ mode: 'closed' });
      const style = document.createElement('style');
      style.textContent = [...document.styleSheets].map(sheet => { try { return [...sheet.cssRules].map(rule => rule.cssText).join('\n'); } catch { return ''; } }).join('\n');
      shadow.append(style, snapshot);
      document.body.appendChild(host);
      const exit = animate(snapshot, { opacity: 0 }, { duration: .16, ease: easing.exit, onComplete: () => host.remove() });
      const timeout = setTimeout(() => { exit.stop(); host.remove(); }, 220);
      exit.then(() => clearTimeout(timeout));
    };
  }, [ref, kind, reduced]);
}

export function useNumericTween(targets, draw, duration = timing.chart) {
  const current = useRef(targets.map(() => 0));
  const onDraw = useEffectEvent(draw);
  const reduced = useReducedMotion();
  const key = JSON.stringify(targets);
  useLayoutEffect(() => {
    const to = JSON.parse(key);
    const from = to.map((_, i) => current.current[i] || 0);
    const render = t => { current.current = to.map((n, i) => from[i] + (n - from[i]) * t); onDraw(current.current); };
    if (reduced || to.every((value, index) => value === from[index])) { render(1); return; }
    render(0);
    const animation = animate(0, 1, { duration, ease: easing.entrance, onUpdate: render, onComplete: () => render(1) });
    return () => animation.stop();
  }, [key, duration, reduced]);
}

export function useListMotion(ref, identity) {
  const reduced = useReducedMotion();
  const previous = useRef(new Map());
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const nodes = [...root.querySelectorAll('[data-motion-item]')];
    const next = new Map(); const animations = [];
    nodes.forEach((node, index) => {
      const id = node.dataset.motionItem; const rect = node.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      next.set(id, { top });
      if (reduced || index > 19 || rect.bottom < 0 || rect.top > innerHeight) return;
      const old = previous.current.get(id);
      if (old && Math.abs(old.top - top) > 1) animations.push(animate(node, { y: [old.top - top, 0] }, { duration: timing.content, ease: easing.standard }));
      else if (!old) animations.push(animate(node, { opacity: [0, 1], y: [4, 0] }, { duration: timing.content, delay: Math.min(index * .03, .12), ease: easing.entrance }));
    });
    previous.current = next;
    return () => animations.forEach(a => a.stop());
  }, [identity, reduced, ref]);
}

