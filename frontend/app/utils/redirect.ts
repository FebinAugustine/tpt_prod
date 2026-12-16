/**
 * Validates a post-login "next" path. Only same-site relative paths are
 * allowed, so a crafted link can't bounce a user to another site after login
 * (open-redirect protection).
 */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let path: string;
  try {
    path = decodeURIComponent(raw).trim();
  } catch {
    return null;
  }
  if (!path.startsWith("/")) return null; // absolute URLs, "javascript:", etc.
  if (path.startsWith("//") || path.startsWith("/\\")) return null; // protocol-relative
  if (/[\u0000-\u001f]/.test(path)) return null; // control characters
  if (path.startsWith("/login") || path.startsWith("/register")) return null; // no loops
  return path;
}

/** "/login?next=<current path>" for a "log in to continue" link. */
export function loginHref(currentPath: string): string {
  const next = safeNextPath(currentPath);
  return next ? `/login?next=${encodeURIComponent(next)}` : "/login";
}
