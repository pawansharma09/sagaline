const SITE_NAME = 'SagaLine';
const DEFAULT_ORIGIN = 'https://sagaline.app';

export interface RouteSeoOptions {
  title: string;
  description: string;
  path: string;
  themeColor?: string;
}

function upsertMeta(
  selector: string,
  attributeName: 'name' | 'property',
  attributeValue: string,
  content: string
): void {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attributeName, attributeValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function updateRouteSeo({
  title,
  description,
  path,
  themeColor = '#08090C',
}: RouteSeoOptions): void {
  if (typeof document === 'undefined') return;

  const fullTitle = title.includes(SITE_NAME) ? title : `${title} — ${SITE_NAME}`;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : DEFAULT_ORIGIN;
  const url = `${origin}${normalizedPath}`;

  document.title = fullTitle;

  upsertMeta('meta[name="description"]', 'name', 'description', description);
  upsertMeta('meta[name="theme-color"]', 'name', 'theme-color', themeColor);
  upsertMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', url);
  upsertMeta('meta[property="og:type"]', 'property', 'og:type', 'website');
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
  upsertCanonical(url);
}
