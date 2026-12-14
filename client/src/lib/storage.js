/** Browser-side history, favourites and preferences. Every access tolerates blocked or full storage. */
import { useSyncExternalStore } from 'react';

const REPORTS = 'stackscope:reports';
const FAVOURITES = 'stackscope:favourites';
const PREFS = 'stackscope:prefs';
export const MAX_REPORTS = 30;

const listeners = new Set();
const memory = new Map();

function read(key, fallback) {
  if (memory.has(key)) return memory.get(key);
  let value = fallback;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key));
    if (parsed && Array.isArray(parsed) === Array.isArray(fallback)) value = parsed;
  } catch { /* storage unavailable or corrupt */ }
  memory.set(key, value);
  return value;
}

function write(key, value) {
  let next = value;
  for (;;) {
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
      break;
    } catch {
      // Quota: drop the oldest report and retry. Anything else: keep it in memory only.
      if (key !== REPORTS || next.length <= 1) break;
      next = next.slice(0, -1);
    }
  }
  memory.set(key, next);
  listeners.forEach((l) => l());
}

window.addEventListener('storage', () => {
  memory.clear();
  listeners.forEach((l) => l());
});

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const EMPTY = [];
export const useReports = () => useSyncExternalStore(subscribe, () => read(REPORTS, EMPTY));
export const useFavourites = () => useSyncExternalStore(subscribe, () => read(FAVOURITES, EMPTY));

export const getReport = (id) => read(REPORTS, EMPTY).find((r) => r.id === id);
export function saveReport(report) {
  write(REPORTS, [report, ...read(REPORTS, EMPTY).filter((r) => r.id !== report.id)].slice(0, MAX_REPORTS));
}
export const deleteReport = (id) => write(REPORTS, read(REPORTS, EMPTY).filter((r) => r.id !== id));
export const clearReports = () => write(REPORTS, []);
export function toggleFavourite(host) {
  const list = read(FAVOURITES, EMPTY);
  write(FAVOURITES, list.includes(host) ? list.filter((h) => h !== host) : [...list, host]);
}
export const readPrefs = () => read(PREFS, {});
export const writePrefs = (patch) => write(PREFS, { ...readPrefs(), ...patch });
