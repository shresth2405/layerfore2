export function getBackendUrl() {
  const raw = (process.env.NEXT_PUBLIC_BACKEND_URL || '/api').trim().replace(/\/+$/, '');
  if (!raw) return '/api';

  if (raw.startsWith('/')) {
    return raw;
  }

  if (typeof window !== 'undefined') {
    try {
      const parsed = new URL(raw, window.location.origin);
      const isBrowserLocal = ['localhost', '127.0.0.1'].includes(window.location.hostname);
      const isConfiguredLocal = ['localhost', '127.0.0.1'].includes(parsed.hostname);

      // Avoid localhost / mixed-content Network Errors when NEXT_PUBLIC_BACKEND_URL points to localhost on a remote HTTPS preview
      if (!isBrowserLocal && isConfiguredLocal) {
        return '/api';
      }
      if (window.location.protocol === 'https:' && parsed.protocol === 'http:') {
        return '/api';
      }
      if (
        parsed.hostname !== window.location.hostname &&
        parsed.hostname.endsWith('.run.app') &&
        window.location.hostname.endsWith('.run.app')
      ) {
        return '/api';
      }
      if (
        parsed.origin === window.location.origin &&
        (!parsed.pathname || parsed.pathname === '/')
      ) {
        return '/api';
      }
    } catch {
      return '/api';
    }
  }

  return raw;
}
