/**
 * The only way this server makes requests to user-supplied addresses.
 *
 * - DNS is resolved inside the socket's `lookup` hook and every returned address is
 *   validated, so the address that is checked is the address that is connected to
 *   (no DNS-rebinding window).
 * - Redirects are followed manually and each hop is re-validated from scratch.
 * - Time, size and content type are all bounded.
 */
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import zlib from 'node:zlib';
import { isPublicAddress } from './ipGuard.js';
import { bareHost, parseTargetUrl } from './urlPolicy.js';
import { ScanError } from './errors.js';

export const USER_AGENT = 'Mozilla/5.0 (compatible; StackscopeBot/1.0; public website inspection)';

const CERT_ERRORS = /CERT|SELF_SIGNED|UNABLE_TO_VERIFY|ALTNAME|ERR_TLS/;

export function createSafeFetch({
  isAllowedAddress = isPublicAddress,
  resolve = (host) => dns.promises.lookup(host, { all: true, verbatim: true }),
  // Only tests replace these, to point the fetcher at a local fixture server.
  connectPort = (url) => (url.protocol === 'https:' ? 443 : 80),
} = {}) {
  const refuse = () => new ScanError('blocked_address', 'That address points to a private or reserved network, so it was not contacted.', 400);

  function guardedLookup(hostname, options, callback) {
    resolve(hostname).then((records) => {
      if (!records.length) return callback(Object.assign(new Error('No addresses'), { code: 'ENOTFOUND' }));
      if (records.some((r) => !isAllowedAddress(r.address))) return callback(refuse());
      if (options.all) return callback(null, records);
      return callback(null, records[0].address, records[0].family);
    }, callback);
  }

  function requestOnce(url, { deadline, maxBytes, accept, types }) {
    return new Promise((done, fail) => {
      const host = bareHost(url);
      // Node skips `lookup` for IP literals, so they are checked here.
      if (net.isIP(host) && !isAllowedAddress(host)) return fail(refuse());

      const remaining = deadline - Date.now();
      if (remaining <= 0) return fail(new ScanError('timeout', 'The website took too long to respond.', 504));

      const transport = url.protocol === 'https:' ? https : http;
      let settled = false;
      const finish = (fn, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        fn(value);
        req.destroy();
      };

      const req = transport.request({
        host,
        port: connectPort(url),
        path: `${url.pathname}${url.search}`,
        method: 'GET',
        agent: false, // no connection reuse, so every request passes the address check
        lookup: guardedLookup,
        servername: net.isIP(host) ? undefined : host,
        maxHeaderSize: 32 * 1024,
        headers: {
          host: url.host,
          'user-agent': USER_AGENT,
          accept: accept || '*/*',
          'accept-encoding': 'gzip, deflate, br',
          'accept-language': 'en;q=0.9,*;q=0.5',
        },
      });

      const timer = setTimeout(() => finish(fail, new ScanError('timeout', 'The website took too long to respond.', 504)), remaining);

      req.on('error', (err) => {
        if (err instanceof ScanError) return finish(fail, err);
        if (err.code === 'ENOTFOUND' || err.code === 'EAI_AGAIN') {
          return finish(fail, new ScanError('dns_failed', 'That domain name could not be resolved. Check the spelling.'));
        }
        if (CERT_ERRORS.test(err.code || '')) {
          return finish(fail, new ScanError('invalid_certificate', `The site's TLS certificate could not be verified (${err.code}), so the page was not inspected.`));
        }
        return finish(fail, new ScanError('unreachable', `Could not connect to the website (${err.code || 'connection error'}).`, 502));
      });

      req.on('response', (res) => {
        const headers = res.headers;
        let tls = null;
        if (url.protocol === 'https:' && res.socket?.getPeerCertificate) {
          const cert = res.socket.getPeerCertificate();
          if (cert?.valid_to) {
            tls = {
              authorized: res.socket.authorized === true,
              protocol: res.socket.getProtocol?.() || null,
              issuer: cert.issuer?.O || cert.issuer?.CN || null,
              validFrom: new Date(cert.valid_from).toISOString(),
              validTo: new Date(cert.valid_to).toISOString(),
            };
          }
        }
        const base = { status: res.statusCode, headers, tls, body: '', truncated: false, skipped: false };

        if ([301, 302, 303, 307, 308].includes(res.statusCode) && headers.location) {
          return finish(done, base);
        }

        const contentType = String(headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        if (types && contentType && !types.some((t) => t.test(contentType))) {
          return finish(done, { ...base, skipped: true, contentType });
        }

        const encoding = String(headers['content-encoding'] || '').toLowerCase();
        let stream = res;
        const decoders = { gzip: zlib.createGunzip, 'x-gzip': zlib.createGunzip, deflate: zlib.createInflate, br: zlib.createBrotliDecompress };
        if (decoders[encoding]) {
          stream = res.pipe(decoders[encoding]());
          res.on('error', () => stream.end());
        } else if (encoding && encoding !== 'identity') {
          return finish(done, { ...base, skipped: true, contentType });
        }

        const chunks = [];
        let size = 0;
        const complete = (truncated) => {
          const charset = /charset=["']?([\w-]+)/i.exec(headers['content-type'] || '')?.[1] || 'utf-8';
          const buffer = Buffer.concat(chunks);
          let body;
          try {
            body = new TextDecoder(charset).decode(buffer);
          } catch {
            body = buffer.toString('utf8');
          }
          finish(done, { ...base, contentType, body, truncated });
        };
        // The cap applies to decompressed bytes, which also defuses compression bombs.
        stream.on('data', (chunk) => {
          if (settled) return;
          const room = maxBytes - size;
          if (chunk.length >= room) {
            chunks.push(chunk.subarray(0, room));
            size = maxBytes;
            complete(true);
          } else {
            chunks.push(chunk);
            size += chunk.length;
          }
        });
        stream.on('end', () => complete(false));
        stream.on('error', () => complete(true));
        res.on('aborted', () => complete(true));
      });

      req.end();
    });
  }

  return async function safeFetch(input, { timeoutMs = 10000, maxBytes = 2_000_000, maxRedirects = 5, accept, types } = {}) {
    let url = parseTargetUrl(String(input));
    const deadline = Date.now() + timeoutMs;
    const redirects = [];
    for (;;) {
      const res = await requestOnce(url, { deadline, maxBytes, accept, types });
      const location = [301, 302, 303, 307, 308].includes(res.status) ? res.headers.location : null;
      if (!location) return { ...res, url: url.href, redirects };
      if (redirects.length >= maxRedirects) throw new ScanError('too_many_redirects', `The website redirected more than ${maxRedirects} times.`);
      let next;
      try {
        next = new URL(location, url);
      } catch {
        throw new ScanError('bad_redirect', 'The website sent an invalid redirect.');
      }
      redirects.push({ from: url.href, to: next.href, status: res.status });
      url = parseTargetUrl(next.href); // full re-validation on every hop
    }
  };
}

/** Resolve a public URL's host and refuse it if any address is internal. Used before handing a URL to PageSpeed. */
export async function assertPublicTarget(url, resolve = (h) => dns.promises.lookup(h, { all: true })) {
  const host = bareHost(url);
  let addresses;
  try {
    addresses = net.isIP(host) ? [host] : (await resolve(host)).map((r) => r.address);
  } catch {
    throw new ScanError('dns_failed', 'That domain name could not be resolved. Check the spelling.');
  }
  if (!addresses.length || !addresses.every(isPublicAddress)) {
    throw new ScanError('blocked_address', 'That address points to a private or reserved network, so it was not contacted.', 400);
  }
}
