import { useEffect, useState } from 'react';
import CommandPalette from './components/CommandPalette.jsx';
import { Footer, MotionToggle, Nav } from './components/Chrome.jsx';
import Compare from './pages/Compare.jsx';
import History from './pages/History.jsx';
import Home from './pages/Home.jsx';
import Scan from './pages/Scan.jsx';
import { About, Database, NotFound, Privacy, Terms } from './pages/Static.jsx';
import { MotionProvider } from './lib/motion.jsx';
import { useLocation } from './lib/router.js';

const PAGES = { '/': Home, '/compare': Compare, '/history': History, '/database': Database, '/about': About, '/privacy': Privacy, '/terms': Terms };

export default function App() {
  const location = useLocation();
  const path = new URL(location, window.location.origin);
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isScan = path.pathname === '/scan' || path.pathname.startsWith('/report/');
  const Page = PAGES[path.pathname] || NotFound;

  return (
    <MotionProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-surface focus:p-3">Skip to content</a>
      <Nav onPalette={() => setPalette(true)} />
      <main id="main">{isScan ? <Scan path={path} /> : <Page />}</main>
      <Footer />
      <MotionToggle />
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </MotionProvider>
  );
}
