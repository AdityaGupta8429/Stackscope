import net from 'node:net';
import { ScanError } from './errors.js';

const MAX_URL_LENGTH = 2048;
const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal', '.intranet', '.lan', '.home', '.corp', '.arpa', '.onion', '.test', '.invalid'];
const BLOCKED_HOSTS = new Set(['localhost', 'metadata', 'metadata.google.internal', 'instance-data']);

/** Strip the brackets WHATWG URL keeps around IPv6 literals. */
export const bareHost = (url) => url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');

/**
 * Validate and normalise user input into a URL object.
 * This is the syntactic half of the SSRF defence; DNS results are checked at connect time.
 */
export function parseTargetUrl(input) {
  if (typeof input !== 'string' || !input.trim()) {
    throw new ScanError('invalid_url', 'Enter a website address, such as https://example.com.', 400);
  }
  let raw = input.trim();
  if (raw.length > MAX_URL_LENGTH) throw new ScanError('invalid_url', 'That address is too long.', 400);
  if (/[\s\\\u0000-\u001f]/.test(raw)) throw new ScanError('invalid_url', 'Addresses cannot contain spaces or backslashes.', 400);
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(raw)) throw new ScanError('invalid_protocol', 'Only http and https addresses can be scanned.', 400);
    raw = `https://${raw}`;
  }

  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new ScanError('invalid_url', 'That does not look like a valid website address.', 400);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ScanError('invalid_protocol', 'Only http and https addresses can be scanned.', 400);
  }
  if (url.username || url.password) throw new ScanError('invalid_url', 'Remove the username and password from the address.', 400);
  // URL() already drops default ports, so any remaining port is non-standard.
  if (url.port) throw new ScanError('blocked_port', 'Only the standard web ports (80 and 443) can be scanned.', 400);

  const host = bareHost(url).toLowerCase();
  if (!net.isIP(host)) {
    if (BLOCKED_HOSTS.has(host) || BLOCKED_SUFFIXES.some((s) => host.endsWith(s)) || !host.includes('.')) {
      throw new ScanError('blocked_address', 'Only public websites can be scanned. That host name is local or reserved.', 400);
    }
  }
  url.hash = '';
  return url;
}
