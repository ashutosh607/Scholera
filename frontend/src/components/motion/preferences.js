import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: reduce)';
const snapshot = () => window.matchMedia(query).matches;
const serverSnapshot = () => true;
function subscribe(callback) {
  const preference = window.matchMedia(query);
  preference.addEventListener('change', callback);
  return () => preference.removeEventListener('change', callback);
}

// React must rerender when the preference changes, including mid-animation.
export function useMotionReduced() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}

export function limitedMotion() {
  return Boolean(navigator.connection?.saveData || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2));
}
