import { rule, script, inline, resource } from './define.js';

const r = rule('analytics');

export default [
  r('google-analytics', 'Google Analytics', "Google's traffic measurement service.", [
    script(/googletagmanager\.com\/gtag\/js\?id=(?:G|UA)-|google-analytics\.com\/(?:analytics|ga)\.js/, 95),
    inline(/gtag\(\s*['"]config['"]\s*,\s*['"](?:G|UA)-[\w-]+['"]/, 90),
    inline(/google-analytics\.com\/analytics\.js/, 85),
  ]),
  r('gtm', 'Google Tag Manager', 'A container that loads marketing and analytics tags.', [
    script(/googletagmanager\.com\/gtm\.js/, 95),
    inline(/googletagmanager\.com\/gtm\.js|['"]gtm\.start['"]/, 90),
    resource(/googletagmanager\.com\/ns\.html\?id=GTM-/, 90),
  ]),
  r('meta-pixel', 'Meta Pixel', 'Conversion tracking for Meta advertising.', [
    script(/connect\.facebook\.net\/[^/]+\/fbevents\.js/, 95),
    inline(/fbq\(\s*['"]init['"]|connect\.facebook\.net\/[^/'"]+\/fbevents\.js/, 90),
  ]),
  r('hotjar', 'Hotjar', 'Heatmaps and session recordings.', [
    script(/static\.hotjar\.com/, 95),
    inline(/static\.hotjar\.com|_hjSettings/, 90),
  ]),
  r('clarity', 'Microsoft Clarity', 'Session replay and heatmaps from Microsoft.', [
    script(/clarity\.ms\/tag\//, 95),
    inline(/clarity\.ms\/tag\//, 90),
  ]),
  r('plausible', 'Plausible', 'A lightweight, privacy-focused analytics service.', [
    script(/plausible\.io\/js\//, 95),
  ]),
  r('fathom', 'Fathom', 'Privacy-focused website analytics.', [
    script(/cdn\.usefathom\.com/, 95),
  ]),
  r('matomo', 'Matomo', 'Open-source web analytics.', [
    script(/\/(?:matomo|piwik)\.js/, 90),
    inline(/_paq\.push\(/, 80),
  ]),
  r('segment', 'Segment', 'A pipeline that routes customer data to other tools.', [
    script(/cdn\.segment\.com\/analytics\.js/, 95),
    inline(/cdn\.segment\.com\/analytics\.js/, 90),
  ]),
  r('mixpanel', 'Mixpanel', 'Product analytics.', [
    script(/cdn\.mxpnl\.com|mixpanel(?:-[\w.]+)?\.min\.js/, 90),
    inline(/mixpanel\.init\(/, 85),
  ]),
  r('vercel-analytics', 'Vercel Analytics', 'Traffic and performance insights from Vercel.', [
    script(/\/_vercel\/(?:insights|speed-insights)\//, 95),
  ]),
  r('cf-analytics', 'Cloudflare Web Analytics', "Cloudflare's cookie-free measurement beacon.", [
    script(/static\.cloudflareinsights\.com\/beacon/, 95),
  ]),
  r('hubspot', 'HubSpot Tracking', 'Marketing analytics and lead tracking.', [
    script(/js(?:-\w+)?\.hs-(?:scripts|analytics)\.(?:com|net)/, 95),
  ]),
];
