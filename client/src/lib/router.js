import { useSyncExternalStore } from 'react';

const listeners = new Set();
const notify = () => listeners.forEach((l) => l());
window.addEventListener('popstate', notify);

export function navigate(to, { replace = false } = {}) {
  const next = new URL(to, window.location.origin);
  const samePage = next.pathname === window.location.pathname;
  window.history[replace ? 'replaceState' : 'pushState']({}, '', next);
  notify();
  requestAnimationFrame(() => {
    const target = next.hash && document.getElementById(next.hash.slice(1));
    if (target) target.scrollIntoView();
    else if (!samePage) window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useLocation = () => useSyncExternalStore(subscribe, () => window.location.pathname + window.location.search);
