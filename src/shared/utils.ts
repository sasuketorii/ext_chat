import type { UrlMatch } from '../types/profile';

export function generateUUID(): string {
  return crypto.randomUUID();
}

export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function generateUrlPattern(url: string): string {
  try {
    const u = new URL(url);
    const pathParts = u.pathname.split('/').filter(Boolean);
    if (pathParts.length > 0) {
      pathParts[pathParts.length - 1] = '*';
    }
    return `${u.origin}/${pathParts.join('/')}`;
  } catch {
    return url;
  }
}

export function generateLabel(url: string, title?: string): string {
  if (title && title.trim()) {
    return title.trim().slice(0, 30);
  }
  return extractDomain(url);
}

export function matchesUrl(url: string, urlMatch: UrlMatch): boolean {
  if (urlMatch.type === 'prefix') {
    return url.startsWith(urlMatch.pattern);
  }
  if (urlMatch.type === 'glob') {
    const escaped = urlMatch.pattern
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*');
    return new RegExp(`^${escaped}$`).test(url);
  }
  return false;
}
