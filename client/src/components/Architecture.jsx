import { useState } from 'react';
import { categoryName } from '../lib/catalog.js';

const LAYERS = [
  ['Browser', []],
  ['Frontend', ['frontend', 'libraries', 'css']],
  ['Application', ['cms', 'ecommerce']],
  ['Server', ['server']],
  ['CDN / Infrastructure', ['hosting', 'cdn']],
];

export default function Architecture({ technologies }) {
  const [activeId, setActive] = useState(null);
  const active = technologies.find((t) => t.id === activeId);
  return (
    <div>
      <div className="sheet grid-paper p-5 md:p-8">
        <ol className="arch">
          {LAYERS.map(([name, categories]) => {
            const nodes = technologies.filter((t) => categories.includes(t.category));
            return (
              <li key={name} className="arch-layer">
                <p className="arch-title label mb-4 border-b border-ink bg-surface pb-2 text-ink">{name}</p>
                <ul className="space-y-2">
                  {name === 'Browser' && <li className="arch-node cursor-default">Your visitor</li>}
                  {nodes.map((t) => (
                    <li key={t.id}>
                      <button
                        type="button" className={`arch-node ${t.id === activeId ? 'is-active' : ''}`} aria-pressed={t.id === activeId}
                        onMouseEnter={() => setActive(t.id)} onFocus={() => setActive(t.id)} onClick={() => setActive(t.id)}
                      >
                        {t.name}
                      </button>
                    </li>
                  ))}
                  {name !== 'Browser' && !nodes.length && <li className="muted rounded border border-dashed border-line bg-surface px-3 py-2 text-sm">No public evidence</li>}
                </ul>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="mt-3 min-h-24 rounded border border-line p-4" aria-live="polite">
        {active ? (
          <>
            <p className="font-medium">{active.name} <span className="muted font-normal">in {categoryName(active.category)}, {active.confidence.toLowerCase()} confidence</span></p>
            <ul className="muted mt-1 text-sm break-all">{active.evidence.map((e) => <li key={e}>{e}</li>)}</ul>
          </>
        ) : <p className="muted text-sm">Hover, focus or tap a technology to see its evidence.</p>}
      </div>
      <p className="muted mt-2 text-xs">Layers group detections by role. The arrows show the usual path of a request, not traffic that was observed.</p>
    </div>
  );
}
