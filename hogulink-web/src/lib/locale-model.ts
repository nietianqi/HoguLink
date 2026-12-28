import { locales, type Locale } from '@hogulink/contracts';

/** Remembers a language the visitor picked by hand; it outranks the browser setting. */
export const LOCALE_COOKIE = 'hogulink_lang';

/** The site language for one browser language tag, e.g. zh-Hant-TW → zh-cn. */
const fromTag = (tag: string): Locale | undefined => {
  const base = tag.trim().toLowerCase().split('-')[0];
  return base === 'zh' ? 'zh-cn' : base === 'ja' || base === 'en' ? base : undefined;
};

/** The first supported language in an Accept-Language header, by the visitor's own order. */
export function browserLocale(header: string | null | undefined): Locale | undefined {
  const tags = (header ?? '')
    .slice(0, 1024)
    .split(',')
    .map((part) => {
      const match =
        /^([a-z]{2,3}(?:-[a-z0-9]{1,8})*)(?:\s*;\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?|\.\d{1,3}))?$/i.exec(
          part.trim(),
        );
      return { tag: match?.[1] ?? '', weight: Number(match?.[2] ?? 1) };
    })
    .filter(({ tag }) => tag)
    .sort((a, b) => b.weight - a.weight);
  const accepted = tags.filter(({ weight }) => weight > 0);
  const matched = accepted.map(({ tag }) => fromTag(tag)).find(Boolean);
  if (matched) return matched;
  const excluded = new Set(
    tags.filter(({ weight }) => weight === 0).map(({ tag }) => fromTag(tag)),
  );
  if (!accepted.length && !excluded.has('ja')) return undefined;
  return (['en', 'ja', 'zh-cn'] as const).find((locale) => !excluded.has(locale));
}

/** Hand-picked language first, then the browser's. Crawlers send neither, and get no guess. */
export function preferredLocale(
  cookie: string | undefined,
  acceptLanguage: string | null | undefined,
): Locale | undefined {
  return locales.includes(cookie as Locale) ? (cookie as Locale) : browserLocale(acceptLanguage);
}

const sections = new Set([
  'account',
  'admin',
  'areas',
  'book',
  'checkout',
  'discover',
  'guides',
  'legal',
  'merchant',
  'onboarding',
  'services',
  'shops',
  'staff',
  'therapists',
]);

/**
 * Where an address without a usable language prefix should go. An address that already names a
 * language is never redirected: shared links and search results must open what they promise.
 */
export function localeRedirect(
  pathname: string,
  preferred: Locale = 'ja',
): { pathname: string; permanent: boolean } | undefined {
  const [, first = '', ...rest] = pathname.split('/');
  if (locales.includes(first as Locale)) return undefined;
  if (pathname === '/') return { pathname: `/${preferred}`, permanent: false };
  if (sections.has(first)) return { pathname: `/${preferred}${pathname}`, permanent: false };
  // A language tag in the path is an explicit choice too, even in regional spelling.
  const spelled = /^(?:zh(?:-Hans|-Hant)?|en|ja)(?:-[a-z]{2}|-\d{3})?$/i.test(first)
    ? fromTag(first)
    : undefined;
  return spelled ? { pathname: ['', spelled, ...rest].join('/'), permanent: true } : undefined;
}

/** The same page in another language, keeping the search, filters and position. */
export const localePath = (path: string, locale: Locale, query = '') =>
  `${path.replace(/^\/(ja|en|zh-cn)(?=\/|$)/, `/${locale}`)}${query ? `?${query}` : ''}`;

export function rememberLocale(locale: Locale | undefined) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${LOCALE_COOKIE}=${locale ?? ''}; Path=/; Max-Age=${locale ? 31536000 : 0}; SameSite=Lax${secure}`;
}

/** Let the server negotiate again, including on future visits from this browser. */
export function followBrowserLanguage() {
  rememberLocale(undefined);
  const url = new URL(window.location.href);
  url.pathname = url.pathname.replace(/^\/(ja|en|zh-cn)(?=\/|$)/, '') || '/';
  window.location.assign(url.href);
}

export function chooseLanguageLink(anchor: HTMLAnchorElement, locale: Locale) {
  rememberLocale(locale);
  anchor.hash = window.location.hash;
}

export function switchLocale(path: string, locale: Locale, query = '') {
  rememberLocale(locale);
  window.location.assign(localePath(path, locale, query) + window.location.hash);
}
