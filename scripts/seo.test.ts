import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import type { Listing } from '@hogulink/contracts';
import type { PublicStore } from '../hogulink-web/src/lib/api.js';
import { areas, locales } from '../hogulink-web/src/lib/i18n.js';
import { discoveryArticles } from '../hogulink-web/src/lib/discovery-content.js';
import { areaPlaces } from '../hogulink-web/src/lib/landing-i18n.js';
import { visitQuestions } from '../hogulink-web/src/lib/visit-questions.js';
import {
  indexingOpen,
  pageMetadata,
  robotsRules,
  snippet,
} from '../hogulink-web/src/lib/seo-model.js';
import { areaCopy, pageCopy, shopCopy, therapistCopy } from '../hogulink-web/src/lib/seo-copy.js';
import {
  coveredAreas,
  sitemapIndexXml,
  sitemapPaths,
  urlsetXml,
} from '../hogulink-web/src/lib/sitemap-model.js';
import {
  articleData,
  breadcrumbData,
  scriptJson,
  shopData,
  therapistData,
} from '../hogulink-web/src/lib/structured-data.js';

const words = (text: string) => ({ ja: text, en: text, 'zh-cn': text });
const store = {
  id: 's1',
  slug: 'calm',
  name: words('Calm'),
  legalName: 'Calm LLC',
  legalAddress: 'Registered office 1',
  contact: 'private@example.invalid',
  areas: ['shinjuku', 'shibuya', 'minato'],
} as PublicStore;
const listing = {
  id: 'l1',
  slug: 'mei',
  storeId: 's1',
  name: words('Mei'),
  description: words('Quiet and careful.'),
  languages: ['ja', 'en'],
  photo: '/v1/public/portraits/l1',
} as Listing;
const prices = [
  { mode: 'HOME_VISIT' as const, total: 12300, durationMinutes: 90 },
  { mode: 'HOME_VISIT' as const, total: 8700, durationMinutes: 60 },
];
const venue = {
  status: 'APPROVED',
  enabled: true,
  address: '1-1 Test, Shinjuku',
  area: 'shinjuku',
  latitude: 35.69,
  longitude: 139.7,
  businessHours: { startMinute: 600, endMinute: 1440 },
  closedWeekdays: [0],
} as PublicStore['venue'];

test('search engines need the switch and a public HTTPS address', () => {
  assert.equal(indexingOpen('true', 'https://hogulink.example'), true);
  assert.equal(indexingOpen('true', 'http://localhost:3000'), false);
  assert.equal(indexingOpen('false', 'https://hogulink.example'), false);
  assert.equal(indexingOpen(undefined, 'https://hogulink.example'), false);
});
test('a page is indexable only on an open site, with its own canonical and all languages', () => {
  const page = { title: 'Title', description: 'Text' };
  const robots = (open: boolean, index?: boolean) =>
    pageMetadata('en', '/shops', page, { open, index }).robots as Record<string, unknown>;
  assert.equal(robots(true).index, true);
  assert.equal(robots(false).index, false);
  assert.deepEqual(robots(true, false), { index: false, follow: true });
  const meta = pageMetadata('en', '/shops', page, { open: true });
  assert.equal(meta.alternates?.canonical, '/en/shops');
  assert.deepEqual(meta.alternates?.languages, {
    'ja-JP': '/ja/shops',
    en: '/en/shops',
    'zh-CN': '/zh-cn/shops',
    'x-default': '/ja/shops',
  });
});
test('robots.txt closes the whole site or only its private areas', () => {
  assert.deepEqual(robotsRules(false).rules, { userAgent: '*', disallow: '/' });
  const rules = robotsRules(true).rules as { allow: string[]; disallow: string[] };
  const blocked = (path: string) =>
    rules.disallow.some((x) => path.startsWith(x)) &&
    !rules.allow.some((x) => x !== '/' && path.startsWith(x));
  for (const l of locales) {
    for (const path of [
      'account/bookings',
      'book/mei',
      'checkout/h1',
      'merchant',
      'staff',
      'admin',
    ])
      assert.equal(blocked(`/${l}/${path}`), true, path);
    for (const path of [
      '',
      '/guides/booking-and-safety',
      '/therapists/staff-pick',
      '/shops/book-spa',
    ])
      assert.equal(blocked(`/${l}${path}`), false, path);
  }
  assert.equal(blocked('/v1/bookings'), true);
  assert.equal(blocked('/v1/public/portraits/l1'), false);
});
test('every public page has its own title and a usable description in each language', () => {
  const names = ['home', 'services', 'therapists', 'shops', 'discover', 'relaxation'] as const;
  for (const l of locales) {
    const copies = [
      ...names.map((name) => pageCopy(l, name)),
      therapistCopy(l, listing, store, prices),
      shopCopy(l, store, ['ja'], prices),
      ...Object.keys(areas).map((area) => areaCopy(l, area, { therapists: 3, shops: 2 }, prices)),
      ...discoveryArticles.map((a) => ({
        title: a.title[l],
        description: `${a.summary[l]} ${a.sections[0].text[l]}`,
      })),
    ];
    assert.equal(new Set(copies.map((c) => c.title)).size, copies.length);
    assert.equal(new Set(copies.map((c) => c.description)).size, copies.length);
    for (const c of copies) {
      assert.ok(c.title.length <= (l === 'en' ? 60 : 32), c.title);
      assert.ok(snippet(c.description, l).length <= (l === 'en' ? 160 : 110));
      // Licensed massage and treatment claims are not something these shops may advertise.
      assert.doesNotMatch(`${c.title}${c.description}`, /マッサージ|massage|按摩|推拿|治る|cure/i);
    }
  }
});
test('area pages name the neighbourhoods visitors search for, each in one ward only', () => {
  for (const l of locales) {
    const all = Object.keys(areas).flatMap((area) => {
      const places = areaPlaces(l, area);
      assert.ok(places.length >= 3, area);
      const { title, description } = areaCopy(l, area, { therapists: 1, shops: 1 }, prices);
      assert.ok(title.includes(places[0]) && description.includes(places[0]), title);
      return places;
    });
    assert.equal(new Set(all).size, all.length);
  }
});
test('guides carry real dates and artwork, and every answer links to an existing guide', () => {
  const slugs = new Set(discoveryArticles.map((a) => a.slug));
  for (const a of discoveryArticles) {
    assert.match(a.publishedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(a.publishedOn <= a.updatedOn, a.slug);
    assert.ok(
      a.images.every((src) => existsSync(`hogulink-web/public${src}`)),
      a.slug,
    );
  }
  for (const q of visitQuestions) {
    if (q.guide) assert.ok(slugs.has(q.guide), q.guide);
    for (const l of locales) assert.ok(q.question[l] && q.answer[l]);
  }
  const dates = { published: '2026-10-19', modified: '2026-12-25' };
  const data = articleData('ja', '/guides/x', 'T', 'D', dates);
  assert.equal(data.datePublished, '2026-10-19');
  assert.equal(data.dateModified, '2026-12-25');
  const xml = urlsetXml(['/guides/choose-your-visit', '/shops'], 'https://hogulink.example');
  assert.equal(xml.match(/<lastmod>2026-12-25<\/lastmod>/g)?.length, 3);
});
test('descriptions quote the lowest price and never the operator’s legal name', () => {
  assert.match(therapistCopy('en', listing, store, prices).description, /¥8,700 for 60 minutes/);
  assert.doesNotMatch(shopCopy('en', store, ['ja'], prices).description, /LLC/);
  assert.doesNotMatch(shopCopy('en', store, ['ja'], []).description, /¥|undefined/);
});
test('the sitemap lists real coverage and reviewed editorial pages only', () => {
  const catalog = { stores: [store], listings: [listing] };
  assert.deepEqual(coveredAreas(catalog), ['shinjuku', 'shibuya', 'minato']);
  assert.deepEqual(coveredAreas({ stores: [store], listings: [] }), []);
  assert.deepEqual(
    coveredAreas({ stores: [{ ...store, homeVisitsEnabled: false }], listings: [listing] }),
    [],
  );
  assert.ok(sitemapPaths('pages', catalog).includes(''));
  assert.deepEqual(sitemapPaths('guides', catalog, new Set()), []);
  assert.deepEqual(sitemapPaths('guides', catalog, new Set(['/guides/choose-your-visit'])), [
    '/guides/choose-your-visit',
  ]);
});
test('sitemap XML is escaped and links all languages both ways', () => {
  const xml = urlsetXml(['/shops/a&b'], 'https://hogulink.example');
  assert.equal(xml.match(/<url>/g)?.length, 3);
  assert.equal(xml.match(/hreflang="x-default"/g)?.length, 3);
  assert.match(xml, /<loc>https:\/\/hogulink\.example\/ja\/shops\/a&amp;b<\/loc>/);
  assert.doesNotMatch(xml, /a&b/);
  assert.match(sitemapIndexXml(['shops'], 'https://x.example'), /x\.example\/sitemap-shops\.xml/);
});
test('a visiting shop never gets a place of business; a reviewed venue does', () => {
  const visiting = shopData('en', store, [{ name: 'Relax', minutes: 60, total: 8200 }]);
  assert.equal(visiting['@type'], 'Organization');
  assert.equal(visiting.address, undefined);
  assert.doesNotMatch(JSON.stringify(visiting), /Registered office|private@|aggregateRating/);
  const open = shopData('en', { ...store, venue }, []) as Record<string, any>;
  assert.equal(open['@type'], 'HealthAndBeautyBusiness');
  assert.equal(open.address.streetAddress, venue!.address);
  assert.equal(open.openingHoursSpecification.opens, '10:00');
  assert.equal(open.openingHoursSpecification.closes, '23:59');
  assert.equal(open.openingHoursSpecification.dayOfWeek.includes('Sunday'), false);
  assert.equal(
    shopData('en', { ...store, venue: { ...venue!, status: 'PENDING' } }, [])['@type'],
    'Organization',
  );
});
test('therapist markup names the shop as provider and leaves the portrait out', () => {
  const data = therapistData('ja', listing, store, [12300, 8700]) as Record<string, any>;
  assert.equal(data.provider.name, 'Calm');
  assert.equal(data.offers.lowPrice, 8700);
  assert.equal(data.offers.highPrice, 12300);
  assert.doesNotMatch(JSON.stringify(data), /portraits/);
  assert.equal(therapistData('ja', listing, store, []).offers, undefined);
});
test('markup is absolute, ordered and cannot close its script element', () => {
  const crumbs = breadcrumbData([
    { name: 'A', path: '/ja/shops' },
    { name: 'B', path: '/ja/shops/b' },
  ]) as Record<string, any>;
  assert.deepEqual(
    crumbs.itemListElement.map((x: any) => x.position),
    [1, 2],
  );
  assert.match(crumbs.itemListElement[1].item, /^https?:\/\/.+\/ja\/shops\/b$/);
  const text = scriptJson({ name: '</script><script>alert(1)</script>' });
  assert.doesNotMatch(text, /</);
  assert.equal(JSON.parse(text).name, '</script><script>alert(1)</script>');
});
