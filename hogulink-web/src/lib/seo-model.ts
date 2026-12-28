import type { Metadata, MetadataRoute } from 'next';
import type { Locale } from '@hogulink/contracts';
import { locales, localeMap } from './i18n';

export const siteUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** Search engines are let in only by an explicit switch on a public HTTPS address. */
export function indexingOpen(flag = process.env.SEO_INDEXING_ENABLED, url = siteUrl()) {
  if (flag !== 'true') return false;
  try {
    const address = new URL(url);
    const host = address.hostname.replace(/\.$/, '');
    return (
      address.protocol === 'https:' &&
      host.includes('.') &&
      !/^(?:\d+\.){3}\d+$/.test(host) &&
      !/\.(?:local|localhost|internal)$/.test(host) &&
      !address.username &&
      !address.password &&
      address.pathname === '/' &&
      !address.search &&
      !address.hash
    );
  } catch {
    return false;
  }
}

/**
 * Editorial pages whose wording a person has reviewed in all three languages, by path without the
 * locale, e.g. '/services/relaxation'. Everything else stays readable but out of search and sitemaps.
 */
export const reviewedPages: ReadonlySet<string> = new Set<string>([]);

const ogLocales: Record<Locale, string> = { ja: 'ja_JP', en: 'en_US', 'zh-cn': 'zh_CN' };

/** One line of plain text, cut at a natural length for a result snippet. */
export function snippet(text: string, locale: Locale) {
  const line = text.replace(/\s+/g, ' ').trim();
  const limit = locale === 'en' ? 160 : 110;
  return line.length <= limit ? line : `${line.slice(0, limit - 1).trimEnd()}…`;
}

export type PageSeo = {
  title: string;
  description: string;
  type?: 'website' | 'article';
  /** Shop-approved artwork only. Therapist portraits are not licensed for promotion elsewhere. */
  image?: string;
};

export function pageMetadata(
  locale: Locale,
  path: string,
  page: PageSeo,
  { open, index = true }: { open: boolean; index?: boolean },
): Metadata {
  const description = snippet(page.description, locale);
  const shared = `${page.title} | HoguLink`;
  const images = page.image
    ? [{ url: page.image, alt: page.title }]
    : [{ url: `/og/${locale}.jpg`, width: 1200, height: 630, alt: 'HoguLink' }];
  return {
    title: page.title,
    description,
    alternates: {
      canonical: `/${locale}${path}`,
      languages: Object.fromEntries([
        ...locales.map((l) => [localeMap[l].code, `/${l}${path}`]),
        // For readers of other languages; Japanese readers are matched by ja-JP above.
        ['x-default', `/en${path}`],
      ]),
    },
    robots:
      open && index
        ? {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          }
        : { index: false, follow: open },
    openGraph: {
      type: page.type ?? 'website',
      siteName: 'HoguLink',
      title: shared,
      description,
      url: `/${locale}${path}`,
      locale: ogLocales[locale],
      alternateLocale: locales.filter((l) => l !== locale).map((l) => ogLocales[l]),
      images,
    },
    twitter: { card: 'summary_large_image', title: shared, description, images },
  };
}

/** Private areas are named per locale so that a public slug such as 'booking-and-safety' never matches. */
export function robotsRules(open: boolean): MetadataRoute.Robots {
  const sitemap = `${siteUrl()}/sitemap.xml`;
  if (!open) return { rules: { userAgent: '*', disallow: '/' }, sitemap };
  return {
    rules: {
      userAgent: '*',
      // Public photos are served by the API and may appear with the pages that show them.
      allow: ['/', '/v1/public/'],
      disallow: [
        '/v1/',
        ...locales.flatMap((l) =>
          ['account', 'admin', 'book/', 'checkout/', 'merchant', 'staff'].map((x) => `/${l}/${x}`),
        ),
      ],
    },
    sitemap,
  };
}
