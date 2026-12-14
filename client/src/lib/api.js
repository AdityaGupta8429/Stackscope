/** Reads the NDJSON scan stream, forwarding each real server stage. */
export async function scanWebsite(url, { onStage, signal } = {}) {
  let res;
  try {
    res = await fetch('/api/scan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }), signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('The scanning server could not be reached. Check that it is running.');
  }
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error?.message || `The scanning server returned an error (${res.status}).`);
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    buffer += value || '';
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines.filter(Boolean)) {
      const message = JSON.parse(line);
      if (message.type === 'stage') onStage?.(message);
      if (message.type === 'report') return message.report;
      if (message.type === 'error') throw new Error(message.error.message);
    }
    if (done) throw new Error('The connection closed before the scan finished. Try again.');
  }
}

export async function fetchPageSpeed(url, strategy, signal) {
  try {
    const res = await fetch('/api/pagespeed', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url, strategy }), signal });
    const data = await res.json();
    return res.ok ? data : { ok: false, code: data.error?.code, message: data.error?.message || 'Performance analysis failed.' };
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    return { ok: false, code: 'unavailable', message: 'Performance analysis could not be reached. Try again.' };
  }
}
