import { useEffect, useRef, useState } from 'react';
import { Link, Logo } from './Brand.jsx';
import { useMotion } from '../lib/motion.jsx';
import { useLocation } from '../lib/router.js';

const LINKS = [
  ['Product', '/#scanner'],
  ['Technology Database', '/database'],
  ['Features', '/#features'],
  ['About', '/about'],
];
const MORE = [['Compare websites', '/compare'], ['Scan history', '/history']];

export function Nav({ onPalette }) {
  const location = useLocation();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const bar = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      setSolid(window.scrollY > 12);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    const observer = new ResizeObserver(onScroll);
    observer.observe(document.body);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      observer.disconnect();
    };
  }, []);
  useEffect(() => setOpen(false), [location]);

  const current = (to) => (location === to ? 'page' : undefined);
  return (
    <>
      <div ref={bar} className="progress-bar" aria-hidden="true" />
      <header className={`nav ${solid || open ? 'is-solid' : ''}`}>
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
            {LINKS.map(([label, to]) => <Link key={to} to={to} className="navlink" aria-current={current(to)}>{label}</Link>)}
          </nav>
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-sm hidden md:inline-flex" onClick={onPalette} aria-label="Open command palette">
              <kbd className="font-sans">⌘ / Ctrl K</kbd>
            </button>
            <Link to="/#scanner" className="btn btn-primary btn-sm">Scan Website</Link>
            <button type="button" className="btn btn-sm lg:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
              {open ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>
        {open && (
          <nav id="menu" aria-label="Mobile" className="wrap flex flex-col border-t border-line pb-4 lg:hidden">
            {[...LINKS, ...MORE].map(([label, to]) => <Link key={to} to={to} className="border-b border-line py-3">{label}</Link>)}
          </nav>
        )}
      </header>
    </>
  );
}

export function Footer() {
  const columns = [
    ['Product', [['Scan a website', '/#scanner'], ['Compare', '/compare'], ['History', '/history']]],
    ['Reference', [['Technology Database', '/database'], ['About', '/about']]],
    ['Legal', [['Privacy', '/privacy'], ['Terms', '/terms']]],
    ['Studio', [['Aetherix Studio', 'https://aetherix.oneapp.dev/']]],
  ];
  return (
    <footer className="mt-28 border-t border-line bg-panel">
      <div className="wrap grid gap-10 py-16 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-6 max-w-xs text-3xl leading-tight tracking-tight">Know the technology. <em>Understand the website.</em></p>
        </div>
        {columns.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <p className="label mb-4">{title}</p>
            <ul className="space-y-2">
              {links.map(([label, to]) => <li key={to}>{to.startsWith('https://') ? <a href={to} target="_blank" rel="noopener noreferrer" className="navlink">{label}</a> : <Link to={to} className="navlink">{label}</Link>}</li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wrap border-t border-line py-5">
        <div className="flex flex-col items-center justify-center gap-2 text-center sm:flex-row sm:gap-3">
          <span className="text-xs text-muted">Created &amp; Built by</span>
          <span className="text-sm font-medium tracking-tight">Aditya Gupta</span>
          <span className="hidden text-muted sm:inline" aria-hidden="true">·</span>
          <a
            href="https://www.instagram.com/adixanarchy/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Aditya Gupta on Instagram, @adixanarchy"
            className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors duration-200 hover:text-cobalt focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
            </svg>
            @adixanarchy
          </a>
        </div>
      </div>
    </footer>
  );
}

export function MotionToggle() {
  const { paused, reduced, toggle } = useMotion();
  if (reduced) return null;
  return (
    <button type="button" onClick={toggle} aria-pressed={paused} className="btn btn-sm fixed right-4 bottom-4 z-30 bg-paper">
      <span aria-hidden="true">{paused ? '▶' : '❚❚'}</span>
      <span className="max-sm:sr-only">{paused ? 'Resume motion' : 'Pause motion'}</span>
    </button>
  );
}
