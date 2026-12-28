import { advanceVisit, bookable, confirmVisit } from './qa-clock.mjs';
import assert from 'node:assert/strict';
const origin = process.env.SMOKE_ORIGIN || 'http://127.0.0.1:3000';
const apiBase = `${process.env.SMOKE_API_ORIGIN || origin}/v1`;
let cookie = '';
let assertions = 0;
function check(value, message) {
  assert.ok(value, message);
  assertions++;
}
async function request(
  path,
  body,
  method = body === undefined ? 'GET' : 'POST',
  expected = 200,
  headers = {},
) {
  const res = await fetch(`${apiBase}/${path}`, {
    method,
    headers: {
      Origin: origin,
      ...(cookie && path !== 'auth/demo' ? { Cookie: cookie } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  assert.equal(res.status, expected, JSON.stringify(data));
  assertions++;
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  return data;
}
const login = (role, extra = {}) => request('auth/demo', { role, ...extra });
check(
  (await request('health')).productionReady === false,
  'demo must not claim production readiness',
);
await request('bookings', undefined, 'GET', 401);
await request('auth/demo', { role: 'CUSTOMER' }, 'POST', 403, {
  Origin: 'https://untrusted.example',
});
const c = await request('public/staff-listings');
check(c.listings.length > 0, 'public demo catalog exists');
check(c.offerings[0].durationMinutes === 60, 'default service is shortest duration');
check(
  c.stores.every((s) => !s.pspAccount && !s.emergencyContact),
  'public catalog strips internal accounts and contacts',
);
await login('CUSTOMER');
const customerCookie = cookie;
await request('quotes', { merchantId: 'forged' }, 'POST', 422);
const startAt = bookable(Date.now() + 5 * 24 * 60 * 60_000);
const quote = await request(
  'quotes',
  {
    listingId: 'listing-aoi',
    offeringId: 'store-nagi-60',
    bookingMode: 'SCHEDULED',
    nominationType: 'NOMINATED',
    startAt,
    area: 'shinjuku',
    requiredLanguage: 'en',
  },
  'POST',
  201,
);
let hold = await request('booking-holds', { quoteId: quote.id }, 'POST', 201);
const address = {
  name: 'HTTP Demo Guest',
  area: 'shinjuku',
  type: 'HOTEL',
  detail: 'Demo Shinjuku street 123',
  hotelName: 'HTTP Demo Hotel',
  room: 'QA-101',
  hotelPermission: true,
};
const data = {
  holdId: hold.id,
  quoteId: quote.id,
  paymentId: 'forged',
  address,
  termsAccepted: true,
  policyVersion: quote.cancellationPolicy.version,
};
await request('bookings', data, 'POST', 402, { 'Idempotency-Key': crypto.randomUUID() });
await request(
  'payments/demo-authorizations',
  { holdId: hold.id, challengePassed: false },
  'POST',
  402,
);
await request(`booking-holds/${hold.id}`, undefined, 'GET', 409);
await request(
  'payments/demo-authorizations',
  { holdId: hold.id, challengePassed: true },
  'POST',
  409,
);
hold = await request('booking-holds', { quoteId: quote.id }, 'POST', 201);
data.holdId = hold.id;
const payment = await request('payments/demo-authorizations', {
  holdId: hold.id,
  challengePassed: true,
});
const resumed = await request(`booking-holds/${hold.id}`);
check(
  resumed.payment.id === payment.id,
  'payment authentication survives a reload or language switch',
);
data.paymentId = payment.id;
const key = crypto.randomUUID();
let b = await request('bookings', data, 'POST', 201, { 'Idempotency-Key': key });
const retry = await request('bookings', data, 'POST', 201, { 'Idempotency-Key': key });
check(b.id === retry.id, 'HTTP idempotent booking replay');
check(b.status === 'ACCEPTED' && b.merchantAcceptance === 'AUTO_ACCEPTED', 'auto acceptance');
const messages = await request(`customer/bookings/${b.id}/messages`, {
  text: 'Contact +81 90 1111 2222 test@example.com',
});
check(!messages[0].text.includes('@') && !messages[0].text.includes('1111'), 'contact masking');
await login('MERCHANT', { storeId: 'store-mori' });
await request(`bookings/${b.id}`, undefined, 'GET', 404);
await login('STAFF', { staffId: 'staff-ren' });
await request(`bookings/${b.id}`, undefined, 'GET', 404);
await login('STAFF', { staffId: 'staff-aoi' });
check(!(await request(`bookings/${b.id}`)).address, 'address hidden before acknowledgment');
b = await request(`staff/tasks/${b.id}/ack`, { version: b.version });
check(!!b.address, 'address available only during confirmed work');
await request(`staff/tasks/${b.id}/events`, { version: b.version, event: 'COMPLETE' }, 'POST', 409);
for (const event of ['EN_ROUTE', 'ARRIVED', 'START', 'COMPLETE']) {
  await advanceVisit(b, event);
  // Moving the clock can run the booking's scheduled pre-authorization; use its new version.
  b = await request(`bookings/${b.id}`);
  b = await request(`staff/tasks/${b.id}/events`, { version: b.version, event });
}
b = await confirmVisit(customerCookie, b);
b = await request(`bookings/${b.id}`);
check(
  b.status === 'COMPLETED' && b.paymentStatus === 'PAID',
  'service completion captures the demo payment',
);
check(!b.address, 'completion response redacts address');
check(!('capturedAmount' in b), 'staff completion response omits financial amounts');
await request(`staff/tasks/${b.id}/events`, { version: b.version, event: 'COMPLETE' }, 'POST', 409);
await login('MERCHANT', { storeId: 'store-nagi' });
b = await request(`bookings/${b.id}`);
b = await request(`merchant/bookings/${b.id}/refunds`, {
  version: b.version,
  amount: b.capturedAmount,
});
check(b.paymentStatus === 'REFUNDED', 'merchant refund');
await login('ADMIN');
const dashboard = await request('dashboard');
check(
  dashboard.audit.some((x) => x.bookingId === b.id),
  'audit records persisted',
);
await request('auth/logout', {});
await request('auth/session', undefined, 'GET', 401);
cookie = customerCookie;
await request('auth/logout', {});
cookie = customerCookie;
await request('auth/session', undefined, 'GET', 401);
for (const [path, languages, chosen, status, target] of [
  ['/', 'zh-TW,ja;q=0.5', '', 307, '/zh-cn'],
  ['/', 'ja-JP', '', 307, '/ja'],
  ['/', 'ko-KR', '', 307, '/en'],
  ['/services?area=chuo&duration=75', 'en-GB', 'ja', 307, '/ja/services?area=chuo&duration=75'],
  ['/areas/tokyo/taito', 'ja;q=0.3,en-GB;q=0.7', '', 307, '/en/areas/tokyo/taito'],
  ['/zh-Hant-TW/shops?area=chuo', 'en', 'en', 308, '/zh-cn/shops?area=chuo'],
  [
    '/ja-JP/account/settings?section=language',
    'zh',
    '',
    308,
    '/ja/account/settings?section=language',
  ],
]) {
  const r = await fetch(origin + path, {
    redirect: 'manual',
    headers: {
      'Accept-Language': languages,
      ...(chosen ? { Cookie: `hogulink_lang=${chosen}` } : {}),
    },
  });
  check(r.status === status, `language redirect status for ${path}`);
  const location = new URL(r.headers.get('location'), origin);
  check(location.pathname + location.search === target, `language redirect preserves ${target}`);
  if (status === 307) {
    check(/no-store/i.test(r.headers.get('cache-control')), 'no shared language redirects');
    check(
      ['cookie', 'accept-language'].every((key) =>
        r.headers.get('vary')?.toLowerCase().includes(key),
      ),
      'vary by manual and browser language',
    );
  }
}
for (const [locale, lang] of [
  ['ja', 'ja-JP'],
  ['en', 'en'],
  ['zh-cn', 'zh-CN'],
]) {
  const res = await fetch(`${origin}/${locale}`);
  const html = await res.text();
  check(res.ok, `${locale} home serves`);
  check(html.includes(`<html lang="${lang}"`), `${locale} HTML language`);
  check(
    html.includes('rel="canonical"') && html.includes('hrefLang="zh-CN"'),
    `${locale} canonical and language alternates`,
  );
  check(html.includes('noindex'), `${locale} fictional demo is not indexable`);
  check((html.match(/<h1[\s>]/g) || []).length === 1, `${locale} home has one main heading`);
  const named = await fetch(`${origin}/${locale}/areas/tokyo/shinjuku`, {
    redirect: 'manual',
    headers: { 'Accept-Language': locale === 'ja' ? 'en' : 'ja' },
  });
  const area = await named.text();
  check(
    named.status === 200 && area.includes(`<html lang="${lang}"`),
    'shared link keeps its language',
  );
  check(
    area.includes('class="language-suggestion"'),
    'a different language is offered without redirection',
  );
  check(
    area.includes(
      `/${locale}/services?fulfillmentMode=HOME_VISIT&amp;duration=60&amp;sort=price&amp;area=shinjuku`,
    ),
    'ward links to its own home menus',
  );
  check(
    area.includes('hrefLang="x-default"') && area.includes('/en/areas/tokyo/shinjuku'),
    'alternate language links keep their ward',
  );
  const service = await (await fetch(`${origin}/${locale}/services/relaxation`)).text();
  check(
    area.includes('"@type":"ItemList"') && area.includes(`/${locale}/therapists/aoi-tokyo"`),
    'area lists public profiles as localized canonical URLs',
  );
  check(
    !area.includes('class="slot-preview"') && !service.includes('class="slot-preview"'),
    'pages without a schedule query never report a schedule failure',
  );
  check(
    service.includes('class="visit-menu"') && service.includes('sort=price&amp;offering='),
    'home service guide opens a real offering',
  );
  const settings = await (await fetch(`${origin}/${locale}/account/settings`)).text();
  check(settings.includes('value="auto"'), 'account language can be set back to automatic');
}
const publicTitles = new Set();
const publicPaths = [
  '/ja',
  '/ja/services',
  '/ja/therapists',
  '/ja/shops',
  '/ja/areas/tokyo/shinjuku',
  '/ja/therapists/aoi-tokyo',
  '/ja/shops/nagi-tokyo',
];
for (const path of publicPaths) {
  const html = await (await fetch(`${origin}${path}`)).text();
  const head = html.slice(0, html.indexOf('</head>'));
  publicTitles.add(head.match(/<title>([^<]*)</)?.[1]);
  check(
    head.includes('name="description"') &&
      head.includes('property="og:image"') &&
      head.includes('name="twitter:card"'),
    `${path} has a description and share card in head`,
  );
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([^<]*)</g))
    check(
      JSON.parse(json)['@context'] === 'https://schema.org',
      `${path} structured data is valid`,
    );
}
check(publicTitles.size === publicPaths.length, 'public pages have different titles');
for (const path of [
  '/robots.txt',
  '/sitemap.xml',
  '/sitemap-pages.xml',
  '/sitemap-therapists.xml',
  '/sitemap-shops.xml',
  '/sitemap-areas.xml',
  '/sitemap-services.xml',
  '/sitemap-guides.xml',
])
  check((await fetch(`${origin}${path}`)).ok, `${path} serves`);
const sitemap = await (await fetch(`${origin}/sitemap-therapists.xml`)).text();
check(
  !(await (await fetch(`${origin}/sitemap.xml`)).text()).includes('<loc>'),
  'closed sitemap index has no sections',
);
check(!sitemap.includes('aoi-tokyo'), 'fictional listings are absent from real sitemap');
const privatePage = await (await fetch(`${origin}/en/checkout/missing`)).text();
check(privatePage.includes('noindex'), 'private routes are noindex');
check(
  (await fetch(`${origin}/ja/therapists/not-a-real-person`)).status === 404,
  'missing therapist is a true HTTP 404',
);
console.log(
  `PASS: ${assertions} HTTP / SSR assertions. Demo booking ${b.id.slice(-8)} was fully refunded.`,
);
