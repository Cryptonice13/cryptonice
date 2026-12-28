export const DEFAULT_AUTH_REDIRECT = '/chat?tab=agent';

/** Returns a same-origin in-app path, or the default destination when the value is missing or unsafe. */
export function safeRedirect(value: string | null | undefined, fallback = DEFAULT_AUTH_REDIRECT): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return fallback;
  // Browsers treat backslashes as slashes and strip control characters.
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    const origin = window.location.origin;
    const url = new URL(value, origin);
    if (url.origin !== origin) return fallback;
    const path = `${url.pathname}${url.search}${url.hash}`;
    if (path.startsWith('//') || url.pathname === '/login' || url.pathname === '/') return fallback;
    return path;
  } catch {
    return fallback;
  }
}

export function loginPath(redirect?: string): string {
  if (!redirect) return '/login';
  return `/login?redirect=${encodeURIComponent(redirect)}`;
}
