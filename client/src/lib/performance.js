/** PageSpeed requests live outside any one view, so navigating never loses or repeats a measurement. */
import { useCallback, useSyncExternalStore } from 'react';
import { fetchPageSpeed } from './api.js';
import { getReport, saveReport } from './storage.js';

const listeners = new Set();
let state = {};
const set = (id, strategy, result) => {
  state = { ...state, [id]: { ...state[id], [strategy]: result } };
  listeners.forEach((l) => l());
};
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export async function measurePerformance(report, strategy) {
  if (state[report.id]?.[strategy]?.loading) return;
  set(report.id, strategy, { loading: true });
  const result = await fetchPageSpeed(report.url, strategy);
  set(report.id, strategy, result);
  const saved = getReport(report.id);
  if (result.ok && saved) saveReport({ ...saved, performance: { ...saved.performance, [strategy]: result } });
}

export function usePerformance(report) {
  const all = useSyncExternalStore(subscribe, () => state);
  const measure = useCallback((strategy) => measurePerformance(report, strategy), [report]);
  return [{ ...report?.performance, ...all[report?.id] }, measure];
}
