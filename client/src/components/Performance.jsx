import { useState } from 'react';
import { METRIC_INFO, SCORE_INFO } from '../lib/catalog.js';
import { CountUp } from '../lib/motion.jsx';

const band = (score) => (score >= 90 ? ['Good', '#1f7a4d'] : score >= 50 ? ['Needs work', '#a35d00'] : ['Poor', '#b3261e']);

function Score({ label, score }) {
  const [word, colour] = score === null ? ['Not available', '#77746c'] : band(score);
  return (
    <figure className="flex flex-col items-center text-center">
      <svg viewBox="0 0 100 100" className="w-28" role="img" aria-label={`${label}: ${score ?? 'not available'}`}>
        <circle cx="50" cy="50" r="44" fill="none" stroke="var(--color-panel)" strokeWidth="5" />
        {score !== null && (
          <circle cx="50" cy="50" r="44" fill="none" stroke={colour} strokeWidth="5" pathLength="100" strokeDasharray={`${score} 100`} transform="rotate(-90 50 50)" />
        )}
        <text x="50" y="52" textAnchor="middle" dominantBaseline="middle" fontSize="28" fill="var(--color-ink)">
          {score === null ? '-' : <CountUp value={score} />}
        </text>
      </svg>
      <figcaption className="mt-2">
        <span className="block font-medium">{label}</span>
        <span className="text-xs" style={{ color: colour }}>{word}</span>
      </figcaption>
    </figure>
  );
}

export default function Performance({ results, onRetry }) {
  const [strategy, setStrategy] = useState('mobile');
  const result = results[strategy];
  return (
    <div>
      <div className="seg mb-4" role="group" aria-label="Device">
        {['mobile', 'desktop'].map((s) => (
          <button key={s} type="button" aria-pressed={strategy === s} onClick={() => setStrategy(s)}>{s === 'mobile' ? 'Mobile' : 'Desktop'}</button>
        ))}
      </div>
      <div className="sheet p-5 md:p-8" aria-live="polite">
        {!result && onRetry && <button type="button" className="btn" onClick={() => onRetry(strategy)}>Measure {strategy} performance</button>}
        {result?.loading && (
          <div>
            <p className="muted flex items-center gap-3 text-sm"><span className="spinner" />Waiting for Google PageSpeed Insights. This often takes 30 seconds or more.</p>
            <div className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-4">{SCORE_INFO.map(([k]) => <div key={k} className="skeleton mx-auto h-28 w-28 !rounded-full" />)}</div>
          </div>
        )}
        {result && !result.loading && !result.ok && (
          <div>
            <p className="font-medium">No {strategy} performance results</p>
            <p className="muted mt-1 max-w-xl text-sm">{result.message}</p>
            {onRetry && <button type="button" className="btn btn-sm mt-4" onClick={() => onRetry(strategy)}>Try again</button>}
          </div>
        )}
        {result?.ok && (
          <>
            <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
              {SCORE_INFO.map(([key, label]) => <Score key={`${strategy}-${key}`} label={label} score={result.scores[key]} />)}
            </div>
            <dl className="mt-8 border-t border-line">
              {Object.entries(METRIC_INFO).map(([key, [label, help]]) => (
                <div key={key} className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 border-b border-line py-3">
                  <dt><span className="font-medium">{label}</span><span className="muted block text-sm">{help}</span></dt>
                  <dd className="text-2xl tracking-tight tabular-nums">{result.metrics[key]?.display || 'n/a'}</dd>
                </div>
              ))}
            </dl>
            <p className="muted mt-3 text-xs">Lab data from Google PageSpeed Insights, measured {new Date(result.fetchedAt).toLocaleString()}.</p>
          </>
        )}
      </div>
    </div>
  );
}
