import { useState } from 'react';
import { Link, PageHeader } from '../components/Brand.jsx';
import { fetchPageSpeed, scanWebsite } from '../lib/api.js';
import { SCORE_INFO } from '../lib/catalog.js';
import { saveReport } from '../lib/storage.js';

const names = (report, categories) => report.technologies.filter((t) => categories.includes(t.category)).map((t) => `${t.name} (${t.confidence})`);

function Line({ label, sides, render }) {
  return (
    <tr className="border-b border-line align-top">
      <th scope="row" className="muted py-3 pr-3 text-left text-sm font-normal">{label}</th>
      {sides.map((s, i) => <td key={i} className="py-3 pr-3 text-sm break-words">{s.report ? render(s) : ''}</td>)}
    </tr>
  );
}

const list = (items) => (items.length ? items.map((x) => <span key={x} className="block">{x}</span>) : <span className="muted">No public evidence</span>);
const value = (v) => v ?? <span className="muted">Not available</span>;

export default function Compare() {
  const [urls, setUrls] = useState(['', '']);
  const [sides, setSides] = useState(null);
  const [strategy, setStrategy] = useState('mobile');
  const busy = sides?.some((s) => s.status === 'scanning');

  const update = (i, patch) => setSides((all) => all.map((s, j) => (j === i ? { ...s, ...patch(s) } : s)));

  const measure = async (i, url, device) => {
    update(i, (s) => ({ performance: { ...s.performance, [device]: { loading: true } } }));
    const result = await fetchPageSpeed(url, device);
    update(i, (s) => ({ performance: { ...s.performance, [device]: result } }));
  };

  const submit = (e) => {
    e.preventDefault();
    setSides(urls.map((url) => ({ url, status: 'scanning', stage: 'Starting', performance: {} })));
    urls.forEach(async (url, i) => {
      try {
        const report = await scanWebsite(url.trim(), { onStage: (s) => update(i, () => ({ stage: s.detail })) });
        saveReport(report);
        update(i, () => ({ status: 'done', report }));
        await measure(i, report.url, strategy);
      } catch (err) {
        update(i, () => ({ status: 'failed', error: err.message }));
      }
    });
  };

  const device = (next) => {
    setStrategy(next);
    sides?.forEach((s, i) => s.report && !s.performance[next] && measure(i, s.report.url, next));
  };

  const perf = (s, key) => {
    const p = s.performance[strategy];
    if (!p || p.loading) return <span className="muted">Measuring…</span>;
    return p.ok ? value(p.scores[key]) : <span className="muted">Not available</span>;
  };

  const perfError = sides?.map((s) => s.performance[strategy]).find((p) => p && !p.loading && !p.ok);

  return (
    <>
      <PageHeader crumb="Compare" index="02" title={<>Two websites, <em>side by side</em></>}>Scan both and read their stacks, search signals and scores together.</PageHeader>
      <div className="wrap">
        <form onSubmit={submit} className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          {[0, 1].map((i) => (
            <input key={i} className="field" required aria-label={`Website ${i + 1}`} placeholder={i ? 'https://example.org' : 'https://example.com'} value={urls[i]} onChange={(e) => setUrls(urls.map((u, j) => (j === i ? e.target.value : u)))} />
          ))}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Scanning…' : 'Compare'}</button>
        </form>

        {!sides && <p className="muted mt-10 border-t border-line pt-6">Enter two addresses to start a comparison.</p>}
        {sides && (
          <div className="mt-10" aria-live="polite">
            <div className="seg mb-4" role="group" aria-label="Performance device">
              {['mobile', 'desktop'].map((d) => <button key={d} type="button" aria-pressed={strategy === d} onClick={() => device(d)}>{d === 'mobile' ? 'Mobile' : 'Desktop'}</button>)}
            </div>
            {perfError && <p className="muted mb-4 max-w-2xl text-sm">{perfError.message}</p>}
            <div className="sheet overflow-x-auto p-4 md:p-6">
              <table className="w-full min-w-[34rem] table-fixed">
                <thead>
                  <tr className="border-b border-ink text-left align-bottom">
                    <th className="w-32 md:w-48"><span className="sr-only">Measure</span></th>
                    {sides.map((s, i) => (
                      <th key={i} scope="col" className="pb-4 pr-3 font-normal">
                        <span className="block text-xl font-medium break-all">{s.report?.host || s.url}</span>
                        {s.status === 'scanning' && <span className="muted flex items-center gap-2 text-sm"><span className="spinner" />{s.stage}</span>}
                        {s.status === 'failed' && <span role="alert" className="text-sm text-[#b3261e]">{s.error}</span>}
                        {s.report && <Link to={`/report/${s.report.id}`} className="text-sm text-cobalt hover:underline">Open full report</Link>}
                        {s.report?.blocked && <span className="block text-sm text-[#a35d00]">Inspection was blocked</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <Line label="Frameworks" sides={sides} render={(s) => list(names(s.report, ['frontend', 'css']))} />
                  <Line label="CMS and commerce" sides={sides} render={(s) => list(names(s.report, ['cms', 'ecommerce']))} />
                  <Line label="Hosting indicators" sides={sides} render={(s) => list(names(s.report, ['hosting']))} />
                  <Line label="CDN" sides={sides} render={(s) => list(names(s.report, ['cdn']))} />
                  {SCORE_INFO.map(([key, label]) => <Line key={key} label={`${label} score`} sides={sides} render={(s) => perf(s, key)} />)}
                  <Line label="Title length" sides={sides} render={(s) => value(s.report.seo?.title.length)} />
                  <Line label="Description length" sides={sides} render={(s) => value(s.report.seo?.description.length)} />
                  <Line label="H1 headings" sides={sides} render={(s) => value(s.report.seo?.headingCounts.h1)} />
                  <Line label="Images without alt" sides={sides} render={(s) => value(s.report.seo && `${s.report.seo.images.missingAlt} of ${s.report.seo.images.total}`)} />
                  <Line label="Canonical URL" sides={sides} render={(s) => value(s.report.seo && (s.report.seo.canonical ? 'Declared' : 'Missing'))} />
                  <Line label="Sitemap" sides={sides} render={(s) => value(s.report.seo && (s.report.seo.sitemap.found ? 'Found' : 'Not found'))} />
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
