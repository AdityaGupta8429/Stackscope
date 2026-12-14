/** Google PageSpeed Insights. The API key stays on the server and is never echoed back. */
const ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
const METRICS = {
  fcp: 'first-contentful-paint',
  lcp: 'largest-contentful-paint',
  tbt: 'total-blocking-time',
  cls: 'cumulative-layout-shift',
  si: 'speed-index',
};

export function createPageSpeed({ apiKey, fetchImpl = fetch, ttlMs = 10 * 60_000, timeoutMs = 70_000 }) {
  const cache = new Map();

  return async function pagespeed(url, strategy) {
    if (!apiKey) {
      return {
        ok: false,
        code: 'not_configured',
        message: 'Performance analysis needs a Google PageSpeed Insights API key. Add PAGESPEED_API_KEY to the server .env file and restart. The rest of this report does not depend on it.',
      };
    }
    const cacheKey = `${strategy} ${url}`;
    const hit = cache.get(cacheKey);
    if (hit && Date.now() - hit.at < ttlMs) return hit.value;

    const query = new URLSearchParams({ url, strategy, key: apiKey });
    for (const c of CATEGORIES) query.append('category', c);

    let res;
    let data;
    try {
      res = await fetchImpl(`${ENDPOINT}?${query}`, { signal: AbortSignal.timeout(timeoutMs) });
      data = await res.json();
    } catch (err) {
      return {
        ok: false,
        code: err.name === 'TimeoutError' ? 'timeout' : 'unavailable',
        message: err.name === 'TimeoutError' ? 'PageSpeed Insights took too long. Try again.' : 'Could not reach PageSpeed Insights. Try again.',
      };
    }
    // Google's error text is not passed through, so nothing about the key can leak.
    if (!res.ok) {
      const message = res.status === 429 ? 'The PageSpeed API quota is used up. Try again later.'
        : res.status === 401 || res.status === 403 || (res.status === 400 && /api key/i.test(data?.error?.message || ''))
          ? 'Google rejected the API key. Check PAGESPEED_API_KEY and that the PageSpeed Insights API is enabled.'
          : 'PageSpeed Insights could not analyse this page. It may block Google, or fail to load.';
      return { ok: false, code: `http_${res.status}`, message };
    }

    const lh = data.lighthouseResult;
    if (!lh || lh.runtimeError?.code && lh.runtimeError.code !== 'NO_ERROR') {
      return { ok: false, code: 'lighthouse_error', message: 'Lighthouse could not load this page, so there are no performance results.' };
    }
    const value = {
      ok: true,
      strategy,
      fetchedAt: lh.fetchTime || new Date().toISOString(),
      scores: Object.fromEntries(CATEGORIES.map((c) => {
        const score = lh.categories?.[c]?.score;
        return [c, typeof score === 'number' ? Math.round(score * 100) : null];
      })),
      metrics: Object.fromEntries(Object.entries(METRICS).map(([key, id]) => {
        const audit = lh.audits?.[id];
        return [key, audit && typeof audit.numericValue === 'number'
          ? { value: audit.numericValue, display: audit.displayValue || String(audit.numericValue), score: audit.score }
          : null];
      })),
    };
    cache.set(cacheKey, { at: Date.now(), value });
    if (cache.size > 200) cache.delete(cache.keys().next().value);
    return value;
  };
}
