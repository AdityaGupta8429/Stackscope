import { useState } from 'react';
import { navigate } from '../lib/router.js';

const EXAMPLES = ['wordpress.org', 'nextjs.org', 'getbootstrap.com'];

export default function ScanForm({ initial = '' }) {
  const [url, setUrl] = useState(initial);
  const [error, setError] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const value = url.trim();
    if (!value || /\s/.test(value) || !value.includes('.')) return setError('Enter a full website address, such as https://example.com.');
    return navigate(`/scan?url=${encodeURIComponent(value)}`);
  };
  return (
    <div className="max-w-xl">
      <form onSubmit={submit} noValidate className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="url" className="sr-only">Website address</label>
        <input
          id="url" className="field" type="url" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck="false"
          placeholder="https://example.com" value={url} aria-invalid={Boolean(error)} aria-describedby="url-help"
          onChange={(e) => { setUrl(e.target.value); setError(''); }}
        />
        <button type="submit" className="btn btn-primary">Analyze Website</button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-cobalt">{error}</p>}
      <p className="muted mt-3 text-sm">
        Try{' '}
        {EXAMPLES.map((x) => (
          <button key={x} type="button" className="mr-3 cursor-pointer text-ink underline decoration-line underline-offset-4 hover:decoration-cobalt" onClick={() => { setUrl(`https://${x}`); setError(''); }}>{x}</button>
        ))}
      </p>
      <p id="url-help" className="muted mt-2 text-xs">
        Public pages only. The address is sent to our server, and to Google PageSpeed Insights when performance analysis is enabled. Reports are saved in this browser.
      </p>
    </div>
  );
}
