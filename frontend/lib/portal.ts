/**
 * Resolves the canonical URL for the Public Mustahik Portal.
 * When accessed from the amil subdomain (e.g. baznas.agentivesolution.id),
 * links directly to portal.agentivesolution.id.
 * On local development, falls back to /portal.
 */
export function getPortalUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host.includes('agentivesolution.id')) {
      return 'https://portal.agentivesolution.id/';
    }
    if (host.includes('muhammadrofiq.my.id')) {
      return 'https://portal.muhammadrofiq.my.id/';
    }
  }
  return '/portal';
}
