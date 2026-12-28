import { discoveryArticles } from './discovery-content';
import { publicMenuSupply } from '@hogulink/contracts';
import type { Catalog } from './api';
import { locales, localeMap, areas } from './i18n';
import { reviewedPages, siteUrl } from './seo-model';

export const sitemapNames = [
  'pages',
  'therapists',
  'shops',
  'areas',
  'services',
  'guides',
] as const;
export type SitemapName = (typeof sitemapNames)[number];

/** Areas with at least one shop that makes visits there and has someone to send. */
export function coveredAreas(catalog: Pick<Catalog, 'stores' | 'listings' | 'offerings'>) {
  const covered = new Set(
    publicMenuSupply(catalog).flatMap(({ mode, store }) =>
      mode === 'HOME_VISIT' ? store.areas : [],
    ),
  );
  return Object.keys(areas).filter((area) => covered.has(area));
}

export function sitemapPaths(
  kind: SitemapName,
  catalog: Pick<Catalog, 'stores' | 'listings' | 'offerings'>,
  reviewed: ReadonlySet<string> = reviewedPages,
): string[] {
  switch (kind) {
    case 'pages':
      return ['', '/services', '/therapists', '/shops', '/discover'];
    case 'therapists': {
      const ids = new Set(
        publicMenuSupply(catalog).flatMap(({ members }) => members.map((x) => x.id)),
      );
      return catalog.listings.filter((x) => ids.has(x.id)).map((x) => `/therapists/${x.slug}`);
    }
    case 'shops': {
      const ids = new Set(publicMenuSupply(catalog).map(({ store }) => store.id));
      return catalog.stores.filter((x) => ids.has(x.id)).map((x) => `/shops/${x.slug}`);
    }
    case 'areas':
      return coveredAreas(catalog).map((x) => `/areas/tokyo/${x}`);
    case 'services':
      return reviewed.has('/services/relaxation') && coveredAreas(catalog).length
        ? ['/services/relaxation']
        : [];
    case 'guides':
      return [
        '/guides/booking-and-safety',
        ...discoveryArticles.map((a) => `/guides/${a.slug}`),
      ].filter((x) => reviewed.has(x));
  }
}

/** Only the guides record when their wording last changed; a guessed date would be worse than none. */
const changedOn = (path: string) =>
  discoveryArticles.find((a) => path === `/guides/${a.slug}`)?.updatedOn;

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!,
  );
const head = '<?xml version="1.0" encoding="UTF-8"?>';

export function urlsetXml(paths: string[], base = siteUrl()) {
  const entries = paths.flatMap((path) => {
    const alternates = [
      ...locales.map((l) => [localeMap[l].code, l] as const),
      ['x-default', 'en'] as const,
    ]
      .map(
        ([lang, l]) =>
          `<xhtml:link rel="alternate" hreflang="${lang}" href="${escape(`${base}/${l}${path}`)}"/>`,
      )
      .join('');
    const date = changedOn(path);
    const lastmod = date ? `<lastmod>${date}</lastmod>` : '';
    return locales.map(
      (l) => `<url><loc>${escape(`${base}/${l}${path}`)}</loc>${lastmod}${alternates}</url>`,
    );
  });
  return `${head}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries.join('')}</urlset>`;
}

export function sitemapIndexXml(names: readonly SitemapName[], base = siteUrl()) {
  return `${head}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${names.map((x) => `<sitemap><loc>${base}/sitemap-${x}.xml</loc></sitemap>`).join('')}</sitemapindex>`;
}
