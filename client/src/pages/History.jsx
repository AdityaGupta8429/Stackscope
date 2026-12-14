import { useState } from 'react';
import { Link, PageHeader } from '../components/Brand.jsx';
import { clearReports, deleteReport, MAX_REPORTS, toggleFavourite, useFavourites, useReports } from '../lib/storage.js';

export default function History() {
  const reports = useReports();
  const favourites = useFavourites();
  const [only, setOnly] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const shown = only ? reports.filter((r) => favourites.includes(r.host)) : reports;

  return (
    <>
      <PageHeader crumb="History" index="03" title={<>Your scans, <em>kept here</em></>}>Saved in this browser only, up to the {MAX_REPORTS} most recent.</PageHeader>
      <div className="wrap">
        <div className="mb-4 flex flex-wrap justify-between gap-3">
          <div className="seg" role="group" aria-label="Filter history">
            <button type="button" aria-pressed={!only} onClick={() => setOnly(false)}>All</button>
            <button type="button" aria-pressed={only} onClick={() => setOnly(true)}>Favourites</button>
          </div>
          {reports.length > 0 && (confirming ? (
            <span className="flex items-center gap-2 text-sm">
              Delete every saved report?
              <button type="button" className="btn btn-sm" onClick={() => { clearReports(); setConfirming(false); }}>Delete all</button>
              <button type="button" className="btn btn-sm" onClick={() => setConfirming(false)}>Keep</button>
            </span>
          ) : <button type="button" className="btn btn-sm" onClick={() => setConfirming(true)}>Clear history</button>)}
        </div>

        {!shown.length ? (
          <div className="grid-paper border border-line p-10 text-center">
            <p className="mb-4">{only ? 'No favourite websites in your history yet. Use the star beside a scan.' : 'No scans yet.'}</p>
            {!only && <Link to="/#scanner" className="btn btn-primary">Scan your first website</Link>}
          </div>
        ) : (
          <ul className="border-t border-ink">
            {shown.map((r) => {
              const fav = favourites.includes(r.host);
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-4">
                  <button type="button" className="cursor-pointer text-2xl text-cobalt" aria-pressed={fav} aria-label={`Favourite ${r.host}`} onClick={() => toggleFavourite(r.host)}>{fav ? '★' : '☆'}</button>
                  <Link to={`/report/${r.id}`} className="group min-w-0 flex-1 basis-60">
                    <span className="block text-xl font-medium break-all group-hover:text-cobalt">{r.host}</span>
                    <span className="muted block text-sm">{new Date(r.scannedAt).toLocaleString()}. HTTP {r.status}. {r.technologies.length} technologies.</span>
                  </Link>
                  <Link to={`/report/${r.id}`} className="btn btn-sm">Open</Link>
                  <button type="button" className="btn btn-sm" onClick={() => deleteReport(r.id)} aria-label={`Delete report for ${r.host}`}>Delete</button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
