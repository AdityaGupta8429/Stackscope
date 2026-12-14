import { rule, header, cookie, script, resource, inline } from './define.js';

const server = rule('server');
const security = rule('security');

export default [
  server('nginx', 'nginx', 'A web server and reverse proxy.', [header('server', /\bnginx\b/i, 90)]),
  server('openresty', 'OpenResty', 'A web platform built on nginx and Lua.', [header('server', /openresty/i, 90)]),
  server('apache', 'Apache HTTP Server', 'A widely used open-source web server.', [header('server', /^Apache(?!-Coyote)/i, 90)]),
  server('iis', 'Microsoft IIS', "Microsoft's web server.", [header('server', /Microsoft-IIS/i, 90)]),
  server('litespeed', 'LiteSpeed', 'A high-performance web server.', [header('server', /litespeed/i, 90)]),
  server('caddy', 'Caddy', 'A web server with automatic HTTPS.', [header('server', /^Caddy/i, 90)]),
  server('envoy', 'Envoy', 'A service proxy often used at the edge.', [
    header('server', /^envoy/i, 90),
    header('x-envoy-upstream-service-time', null, 85),
  ]),
  server('express', 'Express', 'A minimal web framework for Node.js.', [header('x-powered-by', /^Express$/i, 90)]),
  server('php', 'PHP', 'A server-side scripting language.', [
    header('x-powered-by', /PHP/i, 90),
    header('server', /PHP\/\d/i, 90),
    cookie(/^PHPSESSID$/, 60),
  ]),
  server('aspnet', 'ASP.NET', "Microsoft's web application framework.", [
    header('x-powered-by', /ASP\.NET/i, 90),
    header('x-aspnet-version', null, 95),
    cookie(/^ASP\.NET_SessionId$|^\.AspNetCore\./, 85),
  ]),

  security('recaptcha', 'Google reCAPTCHA', 'A challenge service that filters automated traffic.', [
    script(/(?:google|recaptcha)\.(?:com|net)\/recaptcha\//, 95),
  ]),
  security('hcaptcha', 'hCaptcha', 'A bot-filtering challenge service.', [script(/hcaptcha\.com\/1\/api\.js/, 95)]),
  security('turnstile', 'Cloudflare Turnstile', 'A low-friction bot check.', [
    script(/challenges\.cloudflare\.com\/turnstile/, 95),
  ]),
  security('sucuri', 'Sucuri', 'A website firewall and monitoring service.', [
    header('x-sucuri-id', null, 95),
    header('server', /sucuri/i, 90),
  ]),
  security('imperva', 'Imperva', 'A web application firewall and CDN.', [
    header('x-iinfo', null, 85),
    cookie(/^incap_ses_|^visid_incap_/, 90),
  ]),
  security('aws-waf', 'AWS WAF', "Amazon's web application firewall.", [cookie(/^aws-waf-token$/, 90)]),
  security('onetrust', 'OneTrust', 'Cookie consent management.', [
    resource(/cdn\.cookielaw\.org|onetrust\.com/, 90),
  ]),
  security('cookiebot', 'Cookiebot', 'Cookie consent management.', [
    script(/consent\.cookiebot\.com/, 95),
    inline(/consent\.cookiebot\.com/, 80),
  ]),
];
