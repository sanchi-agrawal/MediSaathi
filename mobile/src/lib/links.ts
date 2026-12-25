// Link checks without URL(): React Native's URL polyfill doesn't implement
// hostname, so we parse the parts we need ourselves. Pure, unit tested.

/** Same list as the backend registry (pricing_dataset) and the web app. */
export const PHARMACY_HOSTS = [
  '1mg.com',
  'www.1mg.com',
  'pharmeasy.in',
  'www.pharmeasy.in',
  'apollo247.com',
  'www.apollo247.com',
  'apollopharmacy.in',
  'www.apollopharmacy.in',
] as const;

/** Host of a plain https URL (no user info, port 443 or none), lower-cased; otherwise null. */
export function httpsHost(url: string): string | null {
  const match = /^https:\/\/([^/?#]*)(?:[/?#]|$)/i.exec(url.trim());
  if (!match) return null;
  const authority = match[1];
  if (authority.includes('@')) return null;
  const hostPort = /^([a-z0-9.-]+)(?::(\d+))?$/i.exec(authority);
  if (!hostPort || (hostPort[2] !== undefined && hostPort[2] !== '443')) return null;
  return hostPort[1].toLowerCase();
}

export function isPharmacyListingUrl(url: string): boolean {
  const host = httpsHost(url);
  return host !== null && (PHARMACY_HOSTS as readonly string[]).includes(host);
}
