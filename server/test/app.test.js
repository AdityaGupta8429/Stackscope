import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createPageSpeed } from '../src/analyze/pagespeed.js';

const page = {
  status: 200,
  headers: { server: 'nginx', 'content-type': 'text/html' },
  body: '<html lang="en"><head><title>Fixture page title</title><meta name="viewport" content="width=device-width"></head><body><h1>Hello</h1><img src="a.png"></body></html>',
  tls: null,
  redirects: [],
  truncated: false,
  skipped: false,
};
const fakeFetch = async (url) => {
  const path = new URL(url).pathname;
  if (path === '/robots.txt' || path === '/sitemap.xml') return { ...page, status: 404, body: '', url };
  return { ...page, url: url.replace(/^http:/, 'https:') };
};

async function serve(options) {
  const server = createApp({ safeFetch: fakeFetch, checkTarget: async () => {}, resolveCnames: async () => [], ...options }).listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (path, body) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { base, post, close: () => server.close() };
}

test('scan streams real stages then a report', async () => {
  const app = await serve();
  const lines = (await (await app.post('/api/scan', { url: 'site.example.com' })).text()).trim().split('\n').map(JSON.parse);
  assert.deepEqual([...new Set(lines.filter((l) => l.type === 'stage').map((l) => l.id))], ['page', 'assets', 'detect', 'inspect']);
  const { report } = lines.at(-1);
  assert.equal(report.title, 'Fixture page title');
  assert.equal(report.technologies[0].id, 'nginx');
  assert.equal(report.seo.images.missingAlt, 1);
  assert.equal(report.security.checks.find((c) => c.id === 'hsts').status, 'missing');
  app.close();
});

test('a challenged page is reported as blocked without SEO results', async () => {
  const app = await serve({ safeFetch: async (url) => ({ ...page, url, status: 403, headers: { 'cf-ray': 'x', server: 'cloudflare' }, body: '<title>Just a moment...</title>' }) });
  const lines = (await (await app.post('/api/scan', { url: 'https://site.example.com' })).text()).trim().split('\n').map(JSON.parse);
  const { report } = lines.at(-1);
  assert.equal(report.blocked, true);
  assert.equal(report.seo, null);
  assert.equal(report.technologies[0].id, 'cloudflare');
  app.close();
});

test('invalid input is rejected and scans are rate limited', async () => {
  const app = await serve({ scansPerMinute: 2 });
  assert.equal((await app.post('/api/scan', { url: 'http://localhost' })).status, 400);
  assert.equal((await app.post('/api/scan', { url: 'file:///etc/passwd' })).status, 400);
  assert.equal((await app.post('/api/scan', { url: 'site.example.com' })).status, 429);
  app.close();
});

test('missing PageSpeed key gives setup guidance', async () => {
  const app = await serve();
  const data = await (await app.post('/api/pagespeed', { url: 'https://site.example.com', strategy: 'mobile' })).json();
  assert.equal(data.code, 'not_configured');
  app.close();
});

test('PageSpeed results are normalised and errors never leak the key', async () => {
  const ok = createPageSpeed({
    apiKey: 'SECRET',
    fetchImpl: async () => ({ ok: true, json: async () => ({ lighthouseResult: { categories: { performance: { score: 0.91 } }, audits: { 'largest-contentful-paint': { numericValue: 1800, displayValue: '1.8 s', score: 0.9 } } } }) }),
  });
  const result = await ok('https://site.example.com/', 'mobile');
  assert.equal(result.scores.performance, 91);
  assert.equal(result.scores.seo, null);
  assert.equal(result.metrics.lcp.display, '1.8 s');

  const bad = createPageSpeed({ apiKey: 'SECRET', fetchImpl: async () => ({ ok: false, status: 400, json: async () => ({ error: { message: 'API key SECRET not valid' } }) }) });
  const failure = await bad('https://site.example.com/', 'mobile');
  assert.equal(failure.ok, false);
  assert.ok(!JSON.stringify(failure).includes('SECRET'));
});
