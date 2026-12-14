import { useEffect, useState } from 'react';
import { categoryName } from '../lib/catalog.js';

const GROUPS = {
  Frontend: ['frontend', 'libraries', 'css'],
  Backend: ['server', 'security'],
  CMS: ['cms', 'ecommerce'],
  Analytics: ['analytics'],
  Infrastructure: ['hosting', 'cdn'],
};
const groupOf = (category) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(category));
const METHODS = { header: 'headers', cookie: 'cookies', script: 'script URLs', style: 'stylesheet URLs', resource: 'resource URLs', image: 'image URLs', meta: 'meta tags', attr: 'HTML attributes', id: 'element ids', tag: 'custom elements', classes: 'class names', inline: 'inline scripts', css: 'CSS content', js: 'bundle content', cname: 'DNS records' };

const ICONS = {
  Frontend: <path d="M4 5h16v14H4zM4 9h16M9 9v10" />,
  Backend: <path d="M4 5h16v5H4zM4 14h16v5H4zM7 7.5h.01M7 16.500h.01" />,
  CMS: <path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7" />,
  Analytics: <path d="M4 20V10M10 20V4M16 20v-7M3 20h18" />,
  Infrastructure: <path d="M12 3v6M12 9l-7 7M12 9l7 7M3 16h4v4H3zM17 16h4v4h-4zM10 3h4" />,
};

export default function Library({ limit }) {
  const [rules, setRules] = useState(null);
  const [failed, setFailed] = useState(false);
  const [group, setGroup] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/technologies').then((r) => (r.ok ? r.json() : Promise.reject())).then(setRules).catch(() => setFailed(true));
  }, []);

  if (failed) return <p className="muted">The technology list comes from the scanning server, which could not be reached.</p>;
  if (!rules) return <div className="skeleton h-64" aria-label="Loading technologies" />;

  let shown = rules.filter((r) => (group === 'All' || groupOf(r.category) === group) && r.name.toLowerCase().includes(search.trim().toLowerCase()));
  if (limit && group === 'All') shown = Object.keys(GROUPS).flatMap((g) => shown.filter((r) => groupOf(r.category) === g).slice(0, 2));
  if (limit) shown = shown.slice(0, limit);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="seg" role="group" aria-label="Filter technologies">
          {['All', ...Object.keys(GROUPS)].map((g) => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>)}
        </div>
        {!limit && <input className="field !w-64" type="search" placeholder="Search by name" aria-label="Search technologies" value={search} onChange={(e) => setSearch(e.target.value)} />}
      </div>
      {!shown.length && <p className="muted">No technology matches that search.</p>}
      <ul className="grid border-t border-ink md:grid-cols-2 md:gap-x-12">
        {shown.map((r) => (
          <li key={r.id} className="group grid grid-cols-[2.5rem_1fr] gap-4 border-b border-line py-5">
            <svg viewBox="0 0 24 24" className="mt-1 h-7 w-7 transition-colors group-hover:text-cobalt" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" aria-hidden="true">{ICONS[groupOf(r.category)]}</svg>
            <div className="transition-transform duration-300 group-hover:translate-x-1">
              <h3 className="text-2xl">{r.name}</h3>
              <p className="mt-1 text-sm">{r.description}</p>
              <p className="muted mt-2 text-xs">{categoryName(r.category)}. Read from {r.methods.map((m) => METHODS[m]).join(', ')}.</p>
            </div>
          </li>
        ))}
      </ul>
      {!limit && <p className="muted mt-4 text-sm">{shown.length} of {rules.length} signatures shown.</p>}
    </div>
  );
}
