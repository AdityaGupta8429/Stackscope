import { useEffect, useState } from 'react';
import Report from '../components/Report.jsx';
import ScanForm from '../components/ScanForm.jsx';
import { Link, PageHeader } from '../components/Brand.jsx';
import { scanWebsite } from '../lib/api.js';
import { measurePerformance, usePerformance } from '../lib/performance.js';
import { navigate } from '../lib/router.js';
import { getReport, saveReport, useReports } from '../lib/storage.js';

const STAGES = [['page', 'Inspect the page'], ['assets', 'Collect public resources'], ['detect', 'Run technology detection'], ['inspect', 'Check SEO and security']];

function LiveScan({ url }) {
  const [stages, setStages] = useState({});
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStages({});
    setError('');
    // Deferred so React's development double-mount does not send two scans.
    const timer = setTimeout(() => {
      scanWebsite(url, { signal: controller.signal, onStage: (s) => setStages((all) => ({ ...all, [s.id]: s })) })
        .then((result) => {
          saveReport(result);
          measurePerformance(result, 'mobile');
          measurePerformance(result, 'desktop');
          navigate(`/report/${result.id}`, { replace: true });
        })
        .catch((err) => err.name !== 'AbortError' && setError(err.message));
    }, 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [url, attempt]);

  return (
    <>
      <PageHeader crumb="Intelligence" index="01" title={error ? 'This scan did not finish' : <>Reading <em className="break-all">{url.replace(/^https?:\/\//, '').slice(0, 60)}</em></>} />
      <div className="wrap">
        {error ? (
          <div role="alert">
            <p className="mb-6 max-w-xl text-lg">{error}</p>
            <button type="button" className="btn mb-10" onClick={() => setAttempt((a) => a + 1)}>Try again</button>
            <ScanForm initial={url} />
          </div>
        ) : (
          <ol className="sheet max-w-2xl divide-y divide-line" aria-live="polite">
            {STAGES.map(([id, label]) => {
              const s = stages[id];
              return (
                <li key={id} className={`flex items-center gap-4 p-4 ${s ? '' : 'opacity-45'}`}>
                  <span className="flex w-5 justify-center" aria-hidden="true">
                    {s?.state === 'active' ? <span className="spinner" /> : s?.state === 'done' ? <span className="text-cobalt">✓</span> : <span className="h-1.5 w-1.5 rounded-full bg-muted" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium">{label}</span>
                    <span className="muted block text-sm break-words">{s?.detail || 'Waiting'}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </>
  );
}

function SavedReport({ id }) {
  const reports = useReports();
  const report = reports.find((r) => r.id === id);
  const [performance, measure] = usePerformance(report);
  if (!report) {
    return (
      <>
        <PageHeader crumb="Intelligence" index="01" title="That report is not saved here">
          It may have been deleted, or created in another browser.
        </PageHeader>
        <div className="wrap"><Link to="/#scanner" className="btn btn-primary">Scan a website</Link></div>
      </>
    );
  }
  return <Report report={report} performance={performance} onMeasure={measure} />;
}

export default function Scan({ path }) {
  if (path.pathname.startsWith('/report/')) return <SavedReport key={path.pathname} id={path.pathname.split('/')[2]} />;
  const url = path.searchParams.get('url');
  if (!url) return <><PageHeader crumb="Intelligence" index="01" title="Scan a website" /><div className="wrap"><ScanForm /></div></>;
  return <LiveScan key={url} url={url} />;
}
