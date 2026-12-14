import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import zlib from 'node:zlib';
import { isPublicAddress } from '../src/security/ipGuard.js';
import { parseTargetUrl } from '../src/security/urlPolicy.js';
import { createSafeFetch } from '../src/security/safeFetch.js';

test('private, loopback, link-local and reserved addresses are refused', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.100.100.200', '0.0.0.0',
    '224.0.0.1', '255.255.255.255', '168.63.129.16', '::1', '::', 'fe80::1', 'fc00::1', 'fd00:ec2::254', '::ffff:127.0.0.1',
    '::ffff:a9fe:a9fe', '64:ff9b::7f00:1', '2002:7f00:1::', '2001:db8::1', 'not-an-ip']) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
  for (const ip of ['8.8.8.8', '93.184.216.34', '1.1.1.1', '2606:4700:4700::1111']) assert.equal(isPublicAddress(ip), true, ip);
});

test('URL policy rejects dangerous or malformed input', () => {
  for (const input of ['', '   ', 'ftp://example.com', 'file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,x',
    'http://localhost', 'http://foo.localhost', 'http://metadata.google.internal', 'http://intranet', 'http://printer.local',
    'http://user:pass@example.com', 'http://example.com:8080', 'http://exa mple.com', 'http://example.com\\@127.0.0.1']) {
    assert.throws(() => parseTargetUrl(input), undefined, input);
  }
  assert.equal(parseTargetUrl('example.com/path#frag').href, 'https://example.com/path');
  assert.equal(parseTargetUrl('HTTP://Example.COM:80/').href, 'http://example.com/');
});

test('IP literals in any notation are refused before connecting', async () => {
  const safeFetch = createSafeFetch({ resolve: async () => { throw new Error('should not resolve'); } });
  for (const url of ['http://127.0.0.1', 'http://2130706433', 'http://0x7f.0.0.1', 'http://017700000001', 'http://[::1]',
    'http://[::ffff:127.0.0.1]', 'http://169.254.169.254/latest/meta-data/']) {
    await assert.rejects(safeFetch(url), { code: 'blocked_address' }, url);
  }
});

test('a public name that resolves to any private address is refused', async () => {
  const safeFetch = createSafeFetch({
    resolve: async () => [{ address: '93.184.216.34', family: 4 }, { address: '10.0.0.5', family: 4 }],
  });
  await assert.rejects(safeFetch('http://rebind.example.com'), { code: 'blocked_address' });
});

/** Local fixture server. Only these tests may treat loopback as "public". */
async function fixture(handler) {
  const server = http.createServer(handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const safeFetch = createSafeFetch({
    resolve: async (host) => [{ address: host.startsWith('internal') ? '10.0.0.1' : '127.0.0.1', family: 4 }],
    isAllowedAddress: (ip) => ip === '127.0.0.1',
    connectPort: () => server.address().port,
  });
  return { safeFetch, close: () => { server.closeAllConnections(); server.close(); } };
}

test('every redirect destination is revalidated and redirects are limited', async () => {
  const { safeFetch, close } = await fixture((req, res) => {
    const to = { '/meta': 'http://169.254.169.254/', '/name': 'http://internal.example.com/', '/file': 'file:///etc/passwd', '/loop': '/loop' }[req.url];
    res.writeHead(302, { location: to });
    res.end();
  });
  await assert.rejects(safeFetch('http://site.example.com/meta'), { code: 'blocked_address' });
  await assert.rejects(safeFetch('http://site.example.com/name'), { code: 'blocked_address' });
  await assert.rejects(safeFetch('http://site.example.com/file'), { code: 'invalid_protocol' });
  await assert.rejects(safeFetch('http://site.example.com/loop'), { code: 'too_many_redirects' });
  close();
});

test('response size, decompressed size, content type and time are bounded', async () => {
  const { safeFetch, close } = await fixture((req, res) => {
    if (req.url === '/bomb') {
      res.writeHead(200, { 'content-type': 'text/html', 'content-encoding': 'gzip' });
      return res.end(zlib.gzipSync(Buffer.alloc(5_000_000, 'a')));
    }
    if (req.url === '/binary') {
      res.writeHead(200, { 'content-type': 'application/zip' });
      return res.end('PK');
    }
    return undefined; // never answer
  });
  const bomb = await safeFetch('http://site.example.com/bomb', { maxBytes: 1000 });
  assert.equal(bomb.body.length, 1000);
  assert.equal(bomb.truncated, true);
  const binary = await safeFetch('http://site.example.com/binary', { types: [/^text\/html$/] });
  assert.equal(binary.skipped, true);
  assert.equal(binary.body, '');
  await assert.rejects(safeFetch('http://site.example.com/slow', { timeoutMs: 300 }), { code: 'timeout' });
  close();
});
