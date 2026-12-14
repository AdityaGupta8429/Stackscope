/** Orchestrates one scan and reports each real stage as it starts and finishes. */
import crypto from 'node:crypto';
import dns from 'node:dns';
import { bareHost, parseTargetUrl } from '../security/urlPolicy.js';
import { ScanError } from '../security/errors.js';
import { buildSignals } from '../detect/signals.js';
import { detect } from '../detect/engine.js';
import { rules } from '../detect/rules/index.js';
import { inspectSeo } from './seo.js';
import { inspectSecurity } from './securityHeaders.js';

const HTML = [/^text\/html$/, /^application\/xhtml\+xml$/];
const CSS = [/^text\/css$/];
const JS = [/javascript/, /ecmascript/];
const TEXT = [/^text\/plain$/];
const XML = [/xml/, /^text\/plain$/];

const siteKey = (host) => host.split('.').slice(-2).join('.');

async function lookupCnames(host) {
  try {
    let timer;
    const limit = new Promise((_, reject) => { timer = setTimeout(reject, 2500); });
    const result = await Promise.race([dns.promises.resolveCname(host), limit]);
    clearTimeout(timer);
    return result;
  } catch {
    return [];
  }
}

/** Prefer the site's own files; they carry framework signatures. */
function pickAssets(list, pageUrl, limit) {
  const key = siteKey(new URL(pageUrl).hostname);
  const own = list.filter((u) => siteKey(new URL(u).hostname) === key);
  const other = list.filter((u) => !own.includes(u));
  const main = own.filter((u) => /(?:main|index|app|framework|chunk|entry|runtime|style)/i.test(u));
  return [...new Set([...main, ...own, ...other])].slice(0, limit);
}

export async function runScan(input, { safeFetch, onStage = () => {}, resolveCnames = lookupCnames }) {
  const target = parseTargetUrl(input);
  const started = Date.now();
  const limitations = [];
  const stage = (id, state, detail) => onStage({ id, state, detail });

  stage('page', 'active', `Requesting ${target.host}`);
  const page = await safeFetch(target.href, {
    accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
    types: HTML,
    timeoutMs: 12000,
    maxBytes: 2_000_000,
  });
  stage('page', 'done', `HTTP ${page.status}${page.redirects.length ? ` after ${page.redirects.length} redirect(s)` : ''}`);

  const challenged = Boolean(page.headers['cf-mitigated'])
    || /<title>\s*(?:Just a moment|Attention Required|Access Denied)|cf-challenge-running|_cf_chl_opt/i.test(page.body.slice(0, 20000));
  const blocked = challenged || [401, 403, 429, 503].includes(page.status);
  if (blocked) {
    limitations.push(`The website refused or challenged automated inspection (HTTP ${page.status}). Its real page content was not analysed; findings come from response headers only, and SEO results are omitted.`);
  } else if (page.status >= 400) {
    limitations.push(`The website answered with HTTP ${page.status}, so these findings describe an error page.`);
  }
  if (page.skipped) limitations.push(`The address returned ${page.contentType || 'an unsupported content type'}, not HTML, so only the headers were inspected.`);
  if (page.truncated) limitations.push('The page was larger than 2 MB, so only the first part was inspected.');

  const inspectable = !blocked && !page.skipped;
  const html = inspectable ? page.body : '';

  stage('assets', 'active', 'Reading stylesheets, scripts, robots.txt and sitemap');
  const preliminary = buildSignals({ url: page.url, headers: page.headers, html });
  const fetchAsset = async (url, types, maxBytes) => {
    try {
      const res = await safeFetch(url, { types, maxBytes, timeoutMs: 6000, maxRedirects: 3 });
      return res.status === 200 && !res.skipped ? res.body : '';
    } catch {
      return '';
    }
  };
  const [cssFiles, jsFiles, cnames] = await Promise.all([
    Promise.all(pickAssets(preliminary.styles, page.url, 4).map((u) => fetchAsset(u, CSS, 800_000))),
    Promise.all(pickAssets(preliminary.scripts, page.url, 5).map((u) => fetchAsset(u, JS, 1_500_000))),
    resolveCnames(bareHost(new URL(page.url))),
  ]);

  const origin = new URL(page.url).origin;
  let robotsTxt = { found: false, blocksAll: false };
  let sitemap = { found: false, url: null, detail: 'Not checked because page inspection was blocked.' };
  if (!blocked) {
    const robots = await fetchAsset(`${origin}/robots.txt`, TEXT, 200_000);
    if (robots) {
      const block = /user-agent:\s*\*\s*([\s\S]*?)(?=\n\s*user-agent:|$)/i.exec(robots)?.[1] || '';
      robotsTxt = { found: true, blocksAll: /^\s*disallow:\s*\/\s*$/im.test(block) };
    }
    const declared = [...robots.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]);
    const candidate = declared[0] || `${origin}/sitemap.xml`;
    const xml = await fetchAsset(candidate, XML, 300_000);
    sitemap = /<(?:urlset|sitemapindex)\b/i.test(xml)
      ? { found: true, url: candidate, detail: declared.length ? 'Declared in robots.txt.' : 'Found at the default location.' }
      : { found: false, url: null, detail: 'No readable XML sitemap at the declared or default location.' };
  }
  stage('assets', 'done', `${cssFiles.filter(Boolean).length} stylesheet(s) and ${jsFiles.filter(Boolean).length} script(s) read`);

  stage('detect', 'active', `Testing ${rules.length} technology signatures`);
  const signals = buildSignals({ url: page.url, headers: page.headers, html, cssFiles, jsFiles, cnames });
  const technologies = detect(signals, rules);
  stage('detect', 'done', `${technologies.length} technologies with evidence`);

  stage('inspect', 'active', 'Checking SEO signals and security configuration');
  let httpUpgrade = null;
  if (new URL(page.url).protocol === 'https:') {
    try {
      const plain = await safeFetch(`http://${new URL(page.url).host}/`, { maxBytes: 1024, timeoutMs: 6000 });
      httpUpgrade = plain.url.startsWith('https:');
    } catch {
      httpUpgrade = 'unknown';
    }
  }
  const seo = inspectable
    ? inspectSeo({ $: signals.$, url: page.url, headers: page.headers, meta: signals.meta, robotsTxt, sitemap })
    : null;
  const security = inspectSecurity({
    url: page.url, headers: page.headers, tls: page.tls, redirects: page.redirects,
    httpUpgrade, meta: signals.meta, cookies: signals.cookies,
  });
  stage('inspect', 'done', `${security.checks.length} security checks`);

  if (inspectable) {
    limitations.push('Inspection reads the HTML and files the server sends without running JavaScript. Content rendered in the browser, and private back-end systems, may not be visible.');
  }

  if (!page.status) throw new ScanError('unreachable', 'The website did not return a usable response.', 502);

  return {
    id: crypto.randomUUID(),
    requestedUrl: target.href,
    url: page.url,
    host: new URL(page.url).host,
    scannedAt: new Date().toISOString(),
    durationMs: Date.now() - started,
    status: page.status,
    redirects: page.redirects,
    blocked,
    title: seo?.title || '',
    description: seo?.description || '',
    technologies,
    seo,
    security,
    limitations,
  };
}
