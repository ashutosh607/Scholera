import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import Lenis from 'lenis';
import { gsap } from 'gsap';

import { scrollController, scrollToTop } from './scroll';

export function SmoothScroll() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scroller;
    let dragging = false;
    const tick = time => scroller?.raf(time * 1000);
    const setDragging = active => {
      if (dragging === active) return;
      dragging = active;
      if (!scroller) return;
      scroller.scrollTo(window.scrollY, { immediate: true });
      // Native wheel and dnd-kit edge scrolling must not fight scroll inertia.
      scroller.options.smoothWheel = !active;
    };
    const dragPointer = event => {
      if (event.target.closest?.('[aria-roledescription="sortable"]')) setDragging(true);
    };
    const endDrag = () => setDragging(false);
    const dragKey = event => {
      if (event.key === 'Escape' || event.key === 'Tab') endDrag();
      else if (!event.repeat && [' ', 'Enter'].includes(event.key) && event.target.closest?.('[aria-roledescription="sortable"]')) setDragging(!dragging);
    };
    const syncLock = () => {
      if (!scroller) return;
      if (document.body.style.overflow === 'hidden') scroller.stop();
      else scroller.start();
    };
    const configure = () => {
      gsap.ticker.remove(tick);
      scroller?.destroy();
      scroller = null;
      scrollController.current = null;
      if (preference.matches) return;
      scroller = new Lenis({
        autoRaf: false,
        lerp: 0.12,
        smoothWheel: !dragging,
        syncTouch: false,
        anchors: { offset: -88 },
        allowNestedScroll: true,
        // Keep dialogs, sidebars, and form controls on their native scroll path.
        prevent: node => node.matches?.('[role="dialog"], [role="listbox"], [role="menu"], .course-sidebar, [data-lenis-prevent], textarea, select'),
      });
      scrollController.current = scroller;
      gsap.ticker.add(tick);
      syncLock();
    };
    configure();
    const observer = new MutationObserver(syncLock);
    observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    preference.addEventListener('change', configure);
    document.addEventListener('pointerdown', dragPointer, true);
    document.addEventListener('pointerup', endDrag, true);
    document.addEventListener('pointercancel', endDrag, true);
    document.addEventListener('keydown', dragKey, true);
    window.addEventListener('blur', endDrag);
    return () => {
      observer.disconnect();
      preference.removeEventListener('change', configure);
      document.removeEventListener('pointerdown', dragPointer, true);
      document.removeEventListener('pointerup', endDrag, true);
      document.removeEventListener('pointercancel', endDrag, true);
      document.removeEventListener('keydown', dragKey, true);
      window.removeEventListener('blur', endDrag);
      gsap.ticker.remove(tick);
      scroller?.destroy();
      scrollController.current = null;
    };
  }, []);

  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;
    if (navigationType === 'POP') {
      // Cancel old momentum without overriding the browser's restored position on Back/Forward.
      scrollController.current?.scrollTo(window.scrollY, { immediate: true });
      return;
    }
    scrollToTop();
  }, [pathname, navigationType]);

  return null;
}
