import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rateLimit } from 'express-rate-limit';
import { runScan } from './analyze/scan.js';
import { createPageSpeed } from './analyze/pagespeed.js';
import { createSafeFetch, assertPublicTarget } from './security/safeFetch.js';
import { parseTargetUrl } from './security/urlPolicy.js';
import { ScanError } from './security/errors.js';
import { rules } from './detect/rules/index.js';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

export function createApp({
  apiKey = '',
  safeFetch = createSafeFetch(),
  pagespeed = createPageSpeed({ apiKey }),
  checkTarget = assertPublicTarget,
  resolveCnames,
  scansPerMinute = 12,
  maxConcurrent = 6,
  trustProxy = 0,
} = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    });
    next();
  });
  app.use('/api', express.json({ limit: '4kb' }));

  const limiter = (limit) => rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({ error: { code: 'rate_limited', message: 'Too many requests. Wait a minute and try again.' } }),
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true, pagespeedConfigured: Boolean(apiKey) }));

  app.get('/api/technologies', (_req, res) => {
    res.json(rules.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      description: r.description,
      methods: [...new Set(r.signals.map((s) => s.type))],
    })));
  });

  let active = 0;
  // Progress is streamed as newline-delimited JSON, one line per real stage change.
  app.post('/api/scan', limiter(scansPerMinute), async (req, res, next) => {
    let url;
    try {
      url = parseTargetUrl(req.body?.url);
    } catch (err) {
      return next(err);
    }
    if (active >= maxConcurrent) return next(new ScanError('busy', 'The scanner is busy. Try again in a few seconds.', 503));
    active += 1;
    res.status(200).set({ 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
    res.flushHeaders();
    const send = (message) => res.write(`${JSON.stringify(message)}\n`);
    try {
      const report = await runScan(url.href, { safeFetch, resolveCnames, onStage: (s) => send({ type: 'stage', ...s }) });
      send({ type: 'report', report });
    } catch (err) {
      if (!(err instanceof ScanError)) console.error(err);
      send({
        type: 'error',
        error: err instanceof ScanError ? { code: err.code, message: err.message } : { code: 'internal', message: 'The scan failed unexpectedly.' },
      });
    } finally {
      active -= 1;
      res.end();
    }
    return undefined;
  });

  app.post('/api/pagespeed', limiter(scansPerMinute * 2), async (req, res, next) => {
    try {
      const url = parseTargetUrl(req.body?.url);
      const strategy = req.body?.strategy === 'desktop' ? 'desktop' : 'mobile';
      await checkTarget(url);
      res.json(await pagespeed(url.href, strategy));
    } catch (err) {
      next(err);
    }
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: { code: 'not_found', message: 'Unknown API route.' } }));

  if (fs.existsSync(DIST)) {
    app.use(express.static(DIST, { index: false, maxAge: '1h' }));
    app.get('/{*path}', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
  }

  app.use((err, _req, res, _next) => {
    if (err instanceof ScanError) return res.status(err.status).json({ error: { code: err.code, message: err.message } });
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    return res.status(status).json({ error: { code: 'bad_request', message: status >= 500 ? 'Something went wrong on the server.' : 'The request could not be read.' } });
  });

  return app;
}
