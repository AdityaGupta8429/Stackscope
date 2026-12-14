/**
 * Decides whether an IP address is safe for the scanner to connect to.
 * Policy: only globally routable unicast addresses are allowed.
 */
import net from 'node:net';

const blocked4 = new net.BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], // "this" network
  ['10.0.0.0', 8], // private
  ['100.64.0.0', 10], // carrier-grade NAT (includes some cloud metadata)
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local, cloud metadata
  ['172.16.0.0', 12], // private
  ['192.0.0.0', 24], // IETF protocol assignments
  ['192.0.2.0', 24], // documentation
  ['192.31.196.0', 24], // AS112
  ['192.52.193.0', 24], // AMT
  ['192.88.99.0', 24], // 6to4 relay
  ['192.168.0.0', 16], // private
  ['192.175.48.0', 24], // AS112
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24], // documentation
  ['203.0.113.0', 24], // documentation
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved and broadcast
]) blocked4.addSubnet(address, prefix, 'ipv4');
// Azure's platform endpoint is a public-looking address that is only reachable internally.
blocked4.addAddress('168.63.129.16', 'ipv4');

const global6 = new net.BlockList();
global6.addSubnet('2000::', 3, 'ipv6');

const blocked6 = new net.BlockList();
for (const [address, prefix] of [
  ['2001::', 23], // IETF protocol assignments, Teredo
  ['2001:db8::', 32], // documentation
  ['2002::', 16], // 6to4 (can embed private IPv4)
  ['3fff::', 20], // documentation
]) blocked6.addSubnet(address, prefix, 'ipv6');

export function isPublicAddress(address) {
  const family = net.isIP(address);
  if (family === 4) return !blocked4.check(address, 'ipv4');
  if (family === 6) {
    // Everything outside global unicast (::1, fe80::, fc00::, ::ffff:x, 64:ff9b:: ...) is refused.
    return global6.check(address, 'ipv6') && !blocked6.check(address, 'ipv6');
  }
  return false;
}
