import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSignals } from '../src/detect/signals.js';
import { detect } from '../src/detect/engine.js';
import { rules } from '../src/detect/rules/index.js';

const run = (input) => detect(buildSignals({ url: 'https://site.example.com/', ...input }), rules);
const byId = (list) => Object.fromEntries(list.map((t) => [t.id, t]));

test('rule ids are unique and every rule is well formed', () => {
  assert.equal(new Set(rules.map((r) => r.id)).size, rules.length);
  for (const r of rules) assert.ok(r.name && r.description && r.signals.length, r.id);
});

test('Next.js is detected with evidence and implies React', () => {
  const found = byId(run({ html: '<div id="__next"></div><script id="__NEXT_DATA__" type="application/json">{}</script><script src="/_next/static/chunks/main.js"></script>' }));
  assert.equal(found.nextjs.confidence, 'High');
  assert.equal(found.react.confidence, 'High');
  assert.match(found.react.evidence[0], /Implied by Next\.js/);
});

test('WordPress, WooCommerce, Bootstrap, GA, Cloudflare and nginx', () => {
  const found = byId(run({
    headers: { 'cf-ray': 'abc-BOM', server: 'nginx/1.25' },
    html: `<meta name="generator" content="WordPress 6.5">
      <link rel="stylesheet" href="/wp-content/plugins/woocommerce/a.css">
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css">
      <script src="https://www.googletagmanager.com/gtag/js?id=G-ABC123"></script>`,
  }));
  for (const id of ['wordpress', 'woocommerce', 'bootstrap', 'google-analytics', 'cloudflare', 'nginx', 'jsdelivr']) {
    assert.ok(found[id], id);
    assert.ok(found[id].evidence.length, id);
  }
});

test('mentioning technologies in page text is not a detection', () => {
  const found = run({
    html: '<title>React, Next.js, WordPress and Shopify</title><p>We love wp-content, cdn.shopify.com, __NEXT_DATA__, tailwindcss and gtag("config","G-123").</p><a href="https://wordpress.org">WordPress</a>',
  });
  assert.deepEqual(found, []);
});

test('hotlinked images and resource hints do not identify a platform', () => {
  const found = run({
    html: '<img src="https://other.example.org/wp-content/uploads/a.jpg"><link rel="preconnect" href="https://fonts.gstatic.com"><link rel="canonical" href="https://site.example.com/wp-content/themes/x">',
  });
  assert.deepEqual(found, []);
});

test('weak class evidence alone stays Low', () => {
  const found = byId(run({ html: '<div class="col-md-4"></div><div class="col-lg-8"></div>' }));
  assert.equal(found.bootstrap.confidence, 'Low');
});

test('compiled Tailwind CSS is recognised', () => {
  const found = byId(run({ cssFiles: ['.a{--tw-shadow:0 0 #0000}'] }));
  assert.equal(found.tailwind.confidence, 'High');
});
