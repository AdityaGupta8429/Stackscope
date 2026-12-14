const get = (headers, name) => (headers[name] === undefined ? null : String(headers[name]));

export function inspectSecurity({ url, headers, tls, redirects, httpUpgrade, meta, cookies }) {
  const https = url.startsWith('https:');
  const checks = [];
  const add = (id, name, status, detail, value = null) => checks.push({ id, name, status, detail, value });

  add('https', 'HTTPS', https ? 'present' : 'missing', https
    ? 'The page was delivered over an encrypted connection.'
    : 'The page was delivered without encryption, so traffic can be read or altered in transit.');

  if (tls) {
    const days = Math.floor((new Date(tls.validTo) - Date.now()) / 86_400_000);
    add('certificate', 'TLS certificate', days < 0 ? 'missing' : days < 14 ? 'weak' : 'present',
      `Verified at scan time. ${days < 0 ? 'Expired.' : `Expires in ${days} days.`}${tls.issuer ? ` Issued by ${tls.issuer}.` : ''}`,
      tls.protocol);
  } else {
    add('certificate', 'TLS certificate', 'unknown', 'No certificate to verify for this connection.');
  }

  if (httpUpgrade !== null) {
    add('redirect', 'HTTP to HTTPS redirect', httpUpgrade === 'unknown' ? 'unknown' : httpUpgrade ? 'present' : 'missing',
      httpUpgrade === 'unknown' ? 'The plain HTTP address could not be checked.'
        : httpUpgrade ? 'Visitors using http:// are redirected to https://.' : 'The http:// address did not redirect to https://.');
  } else if (redirects.some((r) => r.from.startsWith('http:') && r.to.startsWith('https:'))) {
    add('redirect', 'HTTP to HTTPS redirect', 'present', 'Visitors using http:// are redirected to https://.');
  }

  const hsts = get(headers, 'strict-transport-security');
  const maxAge = Number(/max-age="?(\d+)/i.exec(hsts || '')?.[1] || 0);
  add('hsts', 'Strict-Transport-Security (HSTS)', !hsts || !https ? 'missing' : maxAge < 15_552_000 ? 'weak' : 'present',
    !hsts ? 'Browsers are not told to insist on HTTPS for later visits.' : !https ? 'Sent over plain HTTP, where browsers ignore it.' : maxAge < 15_552_000
      ? 'Set, but max-age is shorter than about six months.' : 'Browsers will insist on HTTPS for later visits.', hsts);

  const csp = get(headers, 'content-security-policy');
  const cspMeta = meta['content-security-policy']?.[0];
  const cspReport = get(headers, 'content-security-policy-report-only');
  add('csp', 'Content-Security-Policy',
    csp ? (/unsafe-eval|default-src[^;]*\s\*(?:\s|;|$)/.test(csp) ? 'weak' : 'present') : cspMeta || cspReport ? 'weak' : 'missing',
    csp ? 'A policy restricts where content may load from.' : cspMeta ? 'Set through a meta tag only, which cannot use every directive.'
      : cspReport ? 'Report-only: violations are logged but not blocked.' : 'No policy limiting script and resource sources was observed.',
    csp || cspMeta || cspReport || null);

  const nosniff = get(headers, 'x-content-type-options');
  add('nosniff', 'X-Content-Type-Options', /nosniff/i.test(nosniff || '') ? 'present' : 'missing',
    /nosniff/i.test(nosniff || '') ? 'Browsers will not guess file types.' : 'Browsers may guess file types from content.', nosniff);

  const referrer = get(headers, 'referrer-policy') || meta.referrer?.[0] || null;
  add('referrer', 'Referrer-Policy', !referrer ? 'missing' : /unsafe-url/i.test(referrer) ? 'weak' : 'present',
    referrer ? 'Controls how much of the address is shared with other sites.' : "Not set, so the browser's default applies.", referrer);

  const frame = get(headers, 'x-frame-options');
  const ancestors = /frame-ancestors/i.test(csp || '');
  add('frame', 'X-Frame-Options', frame || ancestors ? 'present' : 'missing',
    frame ? 'Limits which pages may embed this one in a frame.' : ancestors
      ? 'Not sent, but the CSP frame-ancestors directive covers framing.' : 'Nothing observed that stops other sites framing this page.', frame);

  const setCookie = [].concat(headers['set-cookie'] || []);
  const insecure = https ? setCookie.filter((c) => !/;\s*secure/i.test(c)).length : 0;
  if (cookies.length) {
    add('cookies', 'Cookie flags', insecure ? 'weak' : 'present',
      insecure ? `${insecure} of ${cookies.length} cookies on this response lack the Secure flag.` : `All ${cookies.length} cookies on this response use the Secure flag.`);
  }

  return {
    checks,
    tls,
    note: 'These are observations of one response. A missing header is a hardening opportunity, not proof that the site is vulnerable or has been compromised.',
  };
}
