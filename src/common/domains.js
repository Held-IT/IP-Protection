/**
 * Pure helpers for working with domain names. No `chrome.*` calls, so they
 * can be unit-tested in Node (see tests/).
 */

/**
 * Normalises user input to a bare domain (`sub.example.com`).
 *
 * Accepts a domain or a full URL. Internationalised names are converted to
 * punycode (`één.nl` → `xn--n-9faa.nl`), the form Chrome uses internally and
 * `declarativeNetRequest` expects in `requestDomains`. A leading `www.` is
 * dropped because every rule covers all subdomains anyway.
 *
 * @param {unknown} input
 * @returns {string} empty string when the input is not a usable domain
 */
export function normalizeDomain(input) {
  if (typeof input !== 'string') return '';
  const value = input.trim();
  if (!value) return '';

  let hostname;
  try {
    hostname = new URL(value.includes('://') ? value : `http://${value}`).hostname;
  } catch {
    return '';
  }

  hostname = hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  // At least one dot, only ASCII after URL parsing, no empty labels, and not
  // an IP address (requestDomains is for names).
  if (!/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(hostname)) return '';
  if (/^\d+(\.\d+){3}$/.test(hostname)) return '';
  if (hostname.length > 253) return '';
  return hostname;
}

/**
 * Checks whether `hostname` is one of `domains` or a subdomain of one.
 *
 * @param {string} hostname
 * @param {Iterable<string>} domains
 * @returns {string|null} the matching entry from `domains`, or null
 */
export function matchDomain(hostname, domains) {
  if (!hostname) return null;
  const host = hostname.toLowerCase().replace(/\.$/, '');
  for (const domain of domains) {
    if (host === domain || host.endsWith(`.${domain}`)) return domain;
  }
  return null;
}
