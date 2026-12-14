import { useState } from 'react';
import Architecture from './Architecture.jsx';
import Performance from './Performance.jsx';
import { CATEGORIES } from '../lib/catalog.js';
import { CountUp, Reveal } from '../lib/motion.jsx';
import { toggleFavourite, useFavourites } from '../lib/storage.js';

const SECTIONS = [['overview', 'Overview'], ['stack', 'Technology stack'], ['architecture', 'Architecture'], ['performance', 'Performance'], ['seo', 'SEO'], ['security', 'Security']];

const jump = (id) => document.getElementById(id)?.scrollIntoView();

function Section({ id, title, children }) {
  return (
    <Reveal as="section" id={id} className="border-t border-ink pt-6 pb-16" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="mb-8 text-3xl">{title}</h2>
      {children}
    </Reveal>
  );
}

export function Confidence({ level }) {
  const filled = { High: 3, Medium: 2, Low: 1 }[level];
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
      <span className="flex gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((i) => <span key={i} className={`h-3 w-1.5 ${i <= filled ? 'bg-cobalt' : 'bg-panel'}`} />)}
      </span>
      {level}
    </span>
  );
}

const STATUS = {
  pass: ['Good', 'text-[#1f7a4d]'], note: ['Review', 'text-[#a35d00]'], issue: ['Fix', 'text-[#b3261e]'],
  present: ['Present', 'text-[#1f7a4d]'], weak: ['Partial', 'text-[#a35d00]'], missing: ['Not observed', 'text-[#a35d00]'], unknown: ['Unknown', 'muted'],
};

function Row({ status, label, detail, value }) {
  const [word, tone] = STATUS[status];
  return (
    <li className="grid gap-1 border-b border-line py-3 md:grid-cols-[15rem_7rem_1fr] md:gap-4">
      <span className="font-medium">{label}</span>
      <span className={`text-sm font-medium ${tone}`}>{word}</span>
      <span className="muted min-w-0 text-sm break-words">
        {detail}
        {value && <code className="mt-1 block font-sans text-xs break-all text-ink">{value.length > 220 ? `${value.slice(0, 220)}…` : value}</code>}
      </span>
    </li>
  );
}

function Stack({ technologies }) {
  const [level, setLevel] = useState('All');
  if (!technologies.length) {
    return <p className="muted max-w-xl">No technology had enough public evidence to be listed. Sites that render entirely in the browser, or that strip identifying headers, can look like this.</p>;
  }
  const shown = technologies.filter((t) => level === 'All' || t.confidence === level);
  const empty = CATEGORIES.filter(([id]) => !technologies.some((t) => t.category === id)).map(([, name]) => (/^(?:JavaScript|CSS|CMS|CDN)/.test(name) ? name : name.toLowerCase()));
  return (
    <>
      <div className="seg mb-4" role="group" aria-label="Filter by confidence">
        {['All', 'High', 'Medium', 'Low'].map((l) => <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>)}
      </div>
      {!shown.length && <p className="muted">No detections at this confidence level.</p>}
      {CATEGORIES.map(([id, name]) => {
        const list = shown.filter((t) => t.category === id);
        if (!list.length) return null;
        return (
          <div key={id} className="mb-8">
            <h3 className="label mb-2 !leading-normal !tracking-[0.14em]">{name}</h3>
            <ul className="sheet divide-y divide-line">
              {list.map((t) => (
                <li key={t.id} className="grid gap-x-6 gap-y-2 p-4 md:grid-cols-[14rem_1fr_7rem] md:p-5">
                  <div>
                    <p className="text-xl font-medium tracking-tight">{t.name}</p>
                    <p className="muted text-xs">{name}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm">{t.description}</p>
                    <ul className="muted mt-2 space-y-1 border-l-2 border-line pl-3 text-xs break-all">{t.evidence.map((e) => <li key={e}>{e}</li>)}</ul>
                  </div>
                  <div className="md:text-right"><Confidence level={t.confidence} /></div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <p className="muted text-sm">Nothing detected for {empty.join(', ') || 'no category'}. That means no public evidence, not proof of absence.</p>
    </>
  );
}

function Seo({ seo }) {
  if (!seo) return <p className="muted">SEO inspection needs the real page, and this scan could not read it.</p>;
  const og = Object.entries(seo.openGraph);
  return (
    <>
      <ul className="border-t border-line">{seo.findings.map((f) => <Row key={f.label} {...f} />)}</ul>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="sheet min-w-0 p-5">
          <p className="label mb-3">Heading structure</p>
          <p className="mb-3 text-sm tabular-nums">{Object.entries(seo.headingCounts).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(',  ')}</p>
          <ol className="max-h-64 space-y-1 overflow-auto text-sm" tabIndex={0} aria-label="Headings">
            {seo.headings.map((h, i) => <li key={i} style={{ paddingLeft: (h.level - 1) * 12 }} className="break-words"><span className="muted mr-2 text-xs">H{h.level}</span>{h.text || '(empty)'}</li>)}
          </ol>
        </div>
        <div className="sheet min-w-0 p-5">
          <p className="label mb-3">Social metadata and robots</p>
          <dl className="max-h-64 space-y-2 overflow-auto text-sm break-words" tabIndex={0} aria-label="Metadata">
            {og.map(([k, v]) => <div key={k}><dt className="muted text-xs">{k}</dt><dd>{v}</dd></div>)}
            {!og.length && <div className="muted">No Open Graph or Twitter tags.</div>}
            <div><dt className="muted text-xs">robots meta</dt><dd>{seo.robots.meta || 'Not set'}</dd></div>
            <div><dt className="muted text-xs">X-Robots-Tag</dt><dd>{seo.robots.header || 'Not set'}</dd></div>
            <div><dt className="muted text-xs">robots.txt</dt><dd>{seo.robots.txt.found ? (seo.robots.txt.blocksAll ? 'Found. Disallows all crawling.' : 'Found.') : 'Not found or unreadable'}</dd></div>
            {seo.images.examples.length > 0 && <div><dt className="muted text-xs">Images without alt</dt>{seo.images.examples.map((src, i) => <dd key={i}>{src}</dd>)}</div>}
          </dl>
        </div>
      </div>
    </>
  );
}

export default function Report({ report, performance, onMeasure }) {
  const favourites = useFavourites();
  const [exporting, setExporting] = useState('');
  const favourite = favourites.includes(report.host);

  const exportPdf = async () => {
    setExporting('working');
    try {
      const { downloadPdf } = await import('../lib/pdf.js');
      downloadPdf(report, performance);
      setExporting('');
    } catch (err) {
      console.error(err);
      setExporting('failed');
    }
  };
  const count = (level) => report.technologies.filter((t) => t.confidence === level).length;

  return (
    <div className="wrap">
      <header className="pt-12 pb-10 md:pt-16">
        <p className="label mb-6">Stackscope / Intelligence / 01</p>
        <h1 className="h-page break-all">{report.host}</h1>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={exportPdf} disabled={exporting === 'working'}>{exporting === 'working' ? 'Preparing PDF…' : 'Export PDF'}</button>
          <button type="button" className="btn" aria-pressed={favourite} onClick={() => toggleFavourite(report.host)}>{favourite ? '★ Favourite' : '☆ Add to favourites'}</button>
          <a className="btn" href={`/scan?url=${encodeURIComponent(report.requestedUrl)}`}>Scan again</a>
        </div>
        {exporting === 'failed' && <p role="alert" className="mt-2 text-sm text-[#b3261e]">The PDF could not be created. Reload the page and try again.</p>}
        {report.limitations.length > 0 && (
          <ul className={`mt-6 max-w-3xl space-y-2 border-l-2 pl-4 text-sm ${report.blocked ? 'border-[#a35d00]' : 'border-line'}`}>
            {report.limitations.map((l) => <li key={l} className={report.blocked ? '' : 'muted'}>{l}</li>)}
          </ul>
        )}
      </header>

      <div className="grid gap-x-12 lg:grid-cols-[11rem_minmax(0,1fr)]">
        <nav aria-label="Report sections" className="hidden lg:block">
          <ul className="sticky top-24 space-y-2">
            {SECTIONS.map(([id, label]) => <li key={id}><button type="button" className="navlink cursor-pointer" onClick={() => jump(id)}>{label}</button></li>)}
          </ul>
        </nav>
        <div className="min-w-0">
          <Section id="overview" title="Overview">
            <div className="mb-8 grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-4">
              {[['Technologies', report.technologies.length], ['High confidence', count('High')], ['HTTP status', report.status], ['Scan time, ms', report.durationMs]].map(([label, value]) => (
                <div key={label} className="bg-surface p-4 md:p-5">
                  <p className="text-4xl tracking-tighter tabular-nums md:text-5xl"><CountUp value={value} /></p>
                  <p className="muted mt-1 text-sm">{label}</p>
                </div>
              ))}
            </div>
            <dl>
              {[['Website URL', report.url], ['Page title', report.title], ['Description', report.description], ['Scanned', new Date(report.scannedAt).toLocaleString()], ['Redirects', report.redirects.map((r) => `${r.status} to ${r.to}`).join(', ') || 'None']].map(([k, v]) => (
                <div key={k} className="grid gap-1 border-b border-line py-3 md:grid-cols-[15rem_1fr]">
                  <dt className="muted">{k}</dt>
                  <dd className="min-w-0 break-words">{v || <span className="muted">Not found</span>}</dd>
                </div>
              ))}
            </dl>
          </Section>
          <Section id="stack" title="Technology stack"><Stack technologies={report.technologies} /></Section>
          <Section id="architecture" title="Website architecture"><Architecture technologies={report.technologies} /></Section>
          <Section id="performance" title="Performance analysis"><Performance results={performance} onRetry={onMeasure} /></Section>
          <Section id="seo" title="SEO inspection"><Seo seo={report.seo} /></Section>
          <Section id="security" title="Security inspection">
            <p className="muted mb-4 max-w-2xl text-sm">{report.security.note}</p>
            <ul className="border-t border-line">{report.security.checks.map((c) => <Row key={c.id} status={c.status} label={c.name} detail={c.detail} value={c.value} />)}</ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
