import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';

import { scrollController } from './scroll';

export function SmoothScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scroller;
    const syncLock = () => {
      if (!scroller) return;
      if (document.body.style.overflow === 'hidden') scroller.stop();
      else scroller.start();
    };
    const configure = () => {
      scroller?.destroy();
      scroller = null;
      scrollController.current = null;
      if (preference.matches) return;
      scroller = new Lenis({
        autoRaf: true,
        lerp: 0.12,
        smoothWheel: true,
        syncTouch: false,
        anchors: { offset: -88 },
        // Keep dialogs, sidebars, and form controls on their native scroll path.
        prevent: node => node.matches?.('[role="dialog"], .course-sidebar, [data-lenis-prevent], textarea, select'),
      });
      scrollController.current = scroller;
      syncLock();
    };
    configure();
    const observer = new MutationObserver(syncLock);
    observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    preference.addEventListener('change', configure);
    return () => {
      observer.disconnect();
      preference.removeEventListener('change', configure);
      scroller?.destroy();
      scrollController.current = null;
    };
  }, []);

  useEffect(() => {
    // Cancel old momentum without overriding the browser's restored position.
    scrollController.current?.scrollTo(window.scrollY, { immediate: true });
  }, [pathname]);

  return null;
}
