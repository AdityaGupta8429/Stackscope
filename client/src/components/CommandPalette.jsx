import { useEffect, useMemo, useRef, useState } from 'react';
import { navigate } from '../lib/router.js';
import { useReports } from '../lib/storage.js';
import { useMotion } from '../lib/motion.jsx';

export default function CommandPalette({ open, onClose }) {
  const dialog = useRef(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const reports = useReports();
  const { toggle, paused } = useMotion();

  useEffect(() => {
    const el = dialog.current;
    if (open && !el.open) {
      setQuery('');
      setIndex(0);
      el.showModal();
    } else if (!open && el.open) el.close();
  }, [open]);

  const commands = useMemo(() => {
    const go = (to) => () => navigate(to);
    const all = [
      ['Scan a website', go('/#scanner')],
      ['Compare two websites', go('/compare')],
      ['Scan history', go('/history')],
      ['Technology Database', go('/database')],
      ['Features', go('/#features')],
      ['About', go('/about')],
      [paused ? 'Resume motion' : 'Pause motion', toggle],
      ...reports.slice(0, 8).map((r) => [`Open report: ${r.host}`, go(`/report/${r.id}`)]),
    ];
    const q = query.trim().toLowerCase();
    const matches = all.filter(([label]) => label.toLowerCase().includes(q));
    if (/^\S+\.\S{2,}$/.test(q)) matches.unshift([`Scan ${query.trim()}`, go(`/scan?url=${encodeURIComponent(query.trim())}`)]);
    return matches;
  }, [query, reports, paused, toggle]);

  const run = (command) => {
    if (!command) return;
    onClose();
    command[1]();
  };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setIndex((i) => (i + step + commands.length) % Math.max(commands.length, 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(commands[index]);
    }
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      aria-label="Command palette"
      className="sheet m-auto mt-[12vh] w-[min(36rem,92vw)] p-0 backdrop:bg-ink/30"
    >
      <input
        autoFocus
        className="w-full border-b border-line px-4 py-4 outline-none"
        placeholder="Type a command or a website address"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
        onKeyDown={onKeyDown}
        role="combobox"
        aria-expanded="true"
        aria-controls="commands"
        aria-activedescendant={commands[index] ? `cmd-${index}` : undefined}
      />
      <ul id="commands" role="listbox" className="max-h-80 overflow-auto p-2">
        {commands.map((c, i) => (
          <li
            key={c[0] + i}
            id={`cmd-${i}`}
            role="option"
            aria-selected={i === index}
            onMouseEnter={() => setIndex(i)}
            onClick={() => run(c)}
            className={`cursor-pointer rounded px-3 py-2 ${i === index ? 'bg-cobalt text-white' : ''}`}
          >
            {c[0]}
          </li>
        ))}
        {!commands.length && <li className="muted px-3 py-2">No matching command.</li>}
      </ul>
    </dialog>
  );
}
