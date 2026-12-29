import type { Listing, Locale } from '@hogulink/contracts';
import type { PublicStore } from './api';
import type { ModePrice } from './consumer-model';
import { areaName, localeMap } from './i18n';
import { servedAreas } from './seo-copy';
import { siteUrl, snippet } from './seo-model';

/**
 * Search markup may only repeat what the page itself shows. No star ratings, no therapist portraits,
 * and no place of business for shops that only make visits.
 */
type Data = Record<string, unknown>;
const context = 'https://schema.org';
const absolute = (path: string) => new URL(path, `${siteUrl()}/`).toString();
const platform = () => ({ '@id': absolute('/#organization') });

export function platformData(l: Locale): Data {
  return {
    '@context': context,
    '@graph': [
      {
        '@type': 'Organization',
        ...platform(),
        name: 'HoguLink',
        url: absolute('/ja'),
        logo: absolute('/og/logo.png'),
      },
      {
        '@type': 'WebSite',
        '@id': absolute(`/${l}#website`),
        name: 'HoguLink',
        url: absolute(`/${l}`),
        inLanguage: localeMap[l].code,
        publisher: platform(),
      },
    ],
  };
}

export type Crumb = { name: string; path: string };
export function breadcrumbData(crumbs: Crumb[]): Data {
  return {
    '@context': context,
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absolute(c.path),
    })),
  };
}

export function therapistListData(l: Locale, listings: Listing[]): Data {
  return {
    '@context': context,
    '@type': 'ItemList',
    numberOfItems: listings.length,
    itemListElement: listings.map((listing, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: listing.name[l],
      url: absolute(`/${l}/therapists/${listing.slug}`),
    })),
  };
}

const served = (l: Locale, store: PublicStore, modes: ModePrice['mode'][]) =>
  servedAreas(store, modes).map((area) => ({
    '@type': 'AdministrativeArea',
    name: `${l === 'en' ? 'Tokyo, ' : l === 'ja' ? '東京都' : '东京都'}${areaName(l, area)}`,
  }));
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clock = (minute: number) =>
  minute >= 1440
    ? '23:59'
    : `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

export type ShopOffer = { name: string; about?: string; minutes: number; total: number };
export function shopData(
  l: Locale,
  store: PublicStore,
  offers: ShopOffer[],
  modes: ModePrice['mode'][],
): Data {
  const venue = store.venue?.status === 'APPROVED' && store.venue.enabled ? store.venue : undefined;
  const about = store.storefront?.tagline[l] || store.description?.[l];
  const cover = store.storefront?.cover?.url;
  return {
    '@context': context,
    '@type': venue ? 'HealthAndBeautyBusiness' : 'Organization',
    '@id': absolute(`/shops/${store.slug}#shop`),
    name: store.name[l],
    legalName: store.legalName,
    url: absolute(`/${l}/shops/${store.slug}`),
    ...(about ? { description: snippet(about, l) } : {}),
    ...(cover ? { image: absolute(cover) } : {}),
    areaServed: served(l, store, modes),
    ...(venue
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: venue.address,
            addressRegion: '東京都',
            addressCountry: 'JP',
          },
          geo: {
            '@type': 'GeoCoordinates',
            latitude: venue.latitude,
            longitude: venue.longitude,
          },
          openingHoursSpecification: {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: days.filter((_, day) => !venue.closedWeekdays?.includes(day)),
            opens: clock(venue.businessHours.startMinute),
            closes: clock(venue.businessHours.endMinute),
          },
        }
      : {}),
    ...(offers.length
      ? {
          makesOffer: offers.map((o) => ({
            '@type': 'Offer',
            price: o.total,
            priceCurrency: 'JPY',
            itemOffered: {
              '@type': 'Service',
              name: `${o.name} · ${o.minutes} min`,
              ...(o.about ? { description: snippet(o.about, l) } : {}),
            },
          })),
        }
      : {}),
  };
}

/** The service a shop's therapist provides; the shop stays the provider. */
export function therapistData(
  l: Locale,
  listing: Listing,
  store: PublicStore,
  totals: number[],
  modes: ModePrice['mode'][],
): Data {
  return {
    '@context': context,
    '@type': 'Service',
    '@id': absolute(`/therapists/${listing.slug}#service`),
    name: `${listing.name[l]} · ${store.name[l]}`,
    serviceType: 'Relaxation',
    description: snippet(listing.description[l], l),
    url: absolute(`/${l}/therapists/${listing.slug}`),
    areaServed: served(l, store, modes),
    provider: {
      '@type': 'Organization',
      '@id': absolute(`/shops/${store.slug}#shop`),
      name: store.name[l],
      url: absolute(`/${l}/shops/${store.slug}`),
    },
    ...(totals.length
      ? {
          offers: {
            '@type': 'AggregateOffer',
            priceCurrency: 'JPY',
            lowPrice: Math.min(...totals),
            highPrice: Math.max(...totals),
            offerCount: totals.length,
          },
        }
      : {}),
  };
}

export function articleData(
  l: Locale,
  path: string,
  title: string,
  description: string,
  dates: { published: string; modified: string },
): Data {
  return {
    '@context': context,
    '@type': 'Article',
    headline: title,
    description: snippet(description, l),
    inLanguage: localeMap[l].code,
    datePublished: dates.published,
    dateModified: dates.modified,
    mainEntityOfPage: absolute(`/${l}${path}`),
    image: absolute(`/og/${l}.jpg`),
    author: { '@type': 'Organization', name: 'HoguLink', url: absolute('/ja') },
    publisher: { '@type': 'Organization', name: 'HoguLink', logo: absolute('/og/logo.png') },
  };
}

/** Shop-written text ends up inside a script element, so a closing tag must never survive. */
export const scriptJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
