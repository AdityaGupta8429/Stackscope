# STACKSCOPE

Understand what's behind every website. Enter a public URL and get its detectable technologies
(with evidence and confidence), performance, SEO and security configuration.

React + Vite + Tailwind CSS on the front, Node + Express on the back, a custom rule-based
detection engine, and one external API: Google PageSpeed Insights.

## Requirements
Node.js 20.19+ or 22.12+, and npm. The server needs direct outbound access to ports 80 and 443
and working DNS. It deliberately does not route scans through an HTTP proxy.

## Install
```bash
npm install
cp .env.example .env
```

## PageSpeed API key
1. In Google Cloud Console, create or pick a project and enable **PageSpeed Insights API**.
2. Under **APIs & Services > Credentials**, create an API key. Restrict it to that API.
3. Put it in `.env` as `PAGESPEED_API_KEY=...` and restart the server.

The key stays on the server. Without it, every other part of a report still works.

## Develop
```bash
npm run dev      # API on :8787, web on http://localhost:5173
npm test         # security, detection and API tests (no internet needed)
```

## Production and deployment
```bash
npm ci
npm run build
npm start        # Express serves the API and the built site on $PORT
```
Deploy as one long-running Node service (a VM, Render, Railway, Fly.io or a container):
build command `npm ci && npm run build`, start command `npm start`, health check `/api/health`.

- Terminate HTTPS at your host or reverse proxy, and set `TRUST_PROXY` to the number of proxies
  so rate limiting sees real client addresses.
- Disable response buffering for `/api/scan`, which streams progress.
- Allow request durations of at least 90 seconds for PageSpeed.
- Rate limits and the PageSpeed cache are in memory, per process.
- Serverless and static-only hosting are not suitable as is.
- As defence in depth, also block egress to private ranges and the cloud metadata address
  with your host's firewall.

## Layout
```
client/src/   components, pages, lib (API, storage, PDF, motion), styles
server/src/
  security/   URL policy, IP policy, the only outbound fetcher
  detect/     signal extraction, engine, rules/
  analyze/    scan pipeline, SEO, security headers, PageSpeed
```

## Add a technology
Add a rule to a file in `server/src/detect/rules/`:

```js
r('example', 'Example', 'One sentence about it.', [
  script(/cdn\.example\.com\/sdk\.js/, 95),
  meta('generator', /example/i, 95),
]),
```
Each signal that matches adds its weight. 85+ is High, 55+ Medium, 30+ Low, less is not shown.
`implies` (fifth argument) lists ids that the technology guarantees. The database page updates itself.

## Scanner safeguards
HTTP/HTTPS on ports 80 and 443 only; no credentials in URLs; local host names refused; every DNS
answer checked at connect time (no rebinding window); IP literals checked; each redirect
revalidated, five at most; time, decompressed size and content-type limits; rate and concurrency
limits. There is no endpoint that returns a fetched body.

## Known limits
- Pages are not executed, so client-rendered content and runtime-only libraries can be missed.
  Detections rely on markers, so bundled or renamed libraries may not appear.
- At most four stylesheets and five scripts are read per scan.
- The PDF uses built-in fonts: characters outside Latin-1 appear as `?`.
- History is per browser and capped at 30 reports.
- Privacy and Terms pages hold placeholder wording. Replace it before a public launch.
