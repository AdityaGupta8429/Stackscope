import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { readPrefs, writePrefs } from './storage.js';

const Motion = createContext({ still: false, paused: false, toggle: () => {} });
export const useMotion = () => useContext(Motion);

export function MotionProvider({ children }) {
  const [paused, setPaused] = useState(() => Boolean(readPrefs().motionPaused));
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.motion = paused ? 'paused' : 'running';
    writePrefs({ motionPaused: paused });
  }, [paused]);

  const value = useMemo(() => ({ paused, reduced, still: paused || reduced, toggle: () => setPaused((p) => !p) }), [paused, reduced]);
  return <Motion.Provider value={value}>{children}</Motion.Provider>;
}

export function Reveal({ as: Tag = 'div', className = '', children, ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return setVisible(true);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <Tag ref={ref} className={`reveal ${visible ? 'is-visible' : ''} ${className}`} {...rest}>{children}</Tag>;
}

/** Counts up to a real value once; jumps straight to it when motion is off. */
export function CountUp({ value }) {
  const { still } = useMotion();
  const [shown, setShown] = useState(still ? value : 0);
  useEffect(() => {
    if (still) return setShown(value);
    let frame;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 800);
      setShown(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, still]);
  return <>{shown}</>;
}
