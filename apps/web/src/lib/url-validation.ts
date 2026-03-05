import { URL } from 'node:url'
import { resolve as dnsResolve } from 'node:dns/promises'

const BLOCKED_IP_RANGES = [
  /^127\./,                    // Loopback
  /^10\./,                     // Private Class A
  /^172\.(1[6-9]|2\d|3[01])\./, // Private Class B
  /^192\.168\./,               // Private Class C
  /^169\.254\./,               // Link-local
  /^0\./,                      // Current network
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, // Carrier-grade NAT
  /^::1$/,                     // IPv6 loopback
  /^fc00:/i,                   // IPv6 unique local
  /^fe80:/i,                   // IPv6 link-local
  /^fd/i,                      // IPv6 private
]

const BLOCKED_HOSTNAMES = [
  'localhost',
  'metadata.google.internal',  // GCP metadata
  'instance-data',             // AWS-style alias
  '169.254.169.254',           // AWS/GCP metadata IP
]

function isPrivateIp(ip: string): boolean {
  return BLOCKED_IP_RANGES.some(p => p.test(ip))
}

/** Synchronous hostname + IP-literal check (no DNS) */
export function isPrivateUrl(urlString: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(urlString)
  } catch {
    return true // Malformed URLs are blocked
  }

  const hostname = parsed.hostname.toLowerCase()

  if (BLOCKED_HOSTNAMES.includes(hostname)) {
    return true
  }

  if (isPrivateIp(hostname)) {
    return true
  }

  return false
}

/** Async check that also resolves DNS to prevent rebinding attacks */
export async function isPrivateUrlStrict(urlString: string): Promise<boolean> {
  if (isPrivateUrl(urlString)) return true

  let parsed: URL
  try {
    parsed = new URL(urlString)
  } catch {
    return true
  }

  // Resolve hostname to IPs and check each one
  try {
    const addresses = await dnsResolve(parsed.hostname)
    for (const addr of addresses) {
      if (isPrivateIp(addr)) {
        return true
      }
    }
  } catch {
    // DNS resolution failure — block to be safe
    return true
  }

  return false
}
