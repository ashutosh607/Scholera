export const scrollController = { current: null };

export function scrollToElement(element, options = {}) {
  if (!element) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (scrollController.current && !scrollController.current.isStopped) {
    scrollController.current.resize();
    scrollController.current.scrollTo(element, { offset: -88, immediate: reduced });
  } else {
    element.scrollIntoView({ ...options, behavior: reduced ? 'auto' : 'smooth' });
  }
}

