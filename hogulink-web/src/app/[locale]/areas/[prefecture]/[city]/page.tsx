import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { travelFeeFor } from '@hogulink/contracts';
import { TherapistCard } from '@/components/catalog';
import { AreaLinks } from '@/components/area-links';
import { GuideLinks } from '@/components/guide-links';
import { PageBreadcrumb } from '@/components/page-breadcrumb';
import { BookingSteps } from '@/components/booking-steps';
import { serverApi, type Catalog } from '@/lib/api';
import { asLocale, t, areas, areaName, languageNames, money } from '@/lib/i18n';
import { bf } from '@/lib/booking-browse-i18n';
import { areaPlaces, lt } from '@/lib/landing-i18n';
import { serviceChoices, choiceModePrices } from '@/lib/consumer-model';
import { coveredAreas } from '@/lib/sitemap-model';
import { areaCopy } from '@/lib/seo-copy';
import { seo } from '@/lib/seo';

type Params = Promise<{ locale: string; prefecture: string; city: string }>;
/** Only areas with real coverage exist; anything else is a 404, never an empty page. */
const areaData = cache(async (prefecture: string, city: string) => {
  if (prefecture !== 'tokyo' || !Object.hasOwn(areas, city)) notFound();
  const catalog = await serverApi<Catalog>(`public/staff-listings?area=${city}`);
  if (!catalog.listings.length) notFound();
  const stores = catalog.stores.filter((s) => catalog.listings.some((x) => x.storeId === s.id));
  const choices = serviceChoices(catalog, { area: city });
  return { catalog, stores, choices, prices: choiceModePrices(choices) };
});
export async function generateMetadata({ params }: { params: Params }) {
  const p = await params;
  const l = asLocale(p.locale);
  const { catalog, stores, prices } = await areaData(p.prefecture, p.city);
  return seo(
    l,
    `/areas/${p.prefecture}/${p.city}`,
    areaCopy(l, p.city, { therapists: catalog.listings.length, shops: stores.length }, prices),
  );
}
export default async function Page({ params }: { params: Params }) {
  const p = await params;
  const l = asLocale(p.locale);
  const { catalog, stores, choices, prices } = await areaData(p.prefecture, p.city);
  const all = await serverApi<Catalog>('public/staff-listings?fulfillmentMode=ALL');
  const place = areaName(l, p.city);
  const copy = areaCopy(
    l,
    p.city,
    { therapists: catalog.listings.length, shops: stores.length },
    prices,
  );
  const fees = choices.map((c) => travelFeeFor(c.offering, c.store.bookingRules, p.city));
  const [low, high] = [Math.min(...fees), Math.max(...fees)];
  const facts = [
    ...(prices[0]
      ? [
          {
            term: lt(l, 'fromPrice'),
            value: `${money(l, prices[0].total)} / ${prices[0].durationMinutes} ${t(l, 'minutes')}`,
          },
          {
            term: lt(l, 'travelFee'),
            value: low === high ? money(l, low) : `${money(l, low)} – ${money(l, high)}`,
          },
        ]
      : []),
    { term: lt(l, 'neighbourhoods'), value: areaPlaces(l, p.city).join(' · ') },
    { term: lt(l, 'provider'), value: String(stores.length) },
    {
      term: lt(l, 'languages'),
      value: [...new Set(catalog.listings.flatMap((x) => x.languages))]
        .map((x) => languageNames[x] ?? x)
        .join(' · '),
    },
  ];
  return (
    <main id="main" className="wrap page-section landing-page">
      <PageBreadcrumb
        locale={l}
        crumbs={[
          { name: lt(l, 'home'), path: `/${l}` },
          { name: bf(l, 'allTherapists'), path: `/${l}/therapists` },
          { name: place, path: `/${l}/areas/tokyo/${p.city}` },
        ]}
      />
      <div className="page-title">
        <h1>{copy.title}</h1>
        <p>{copy.description}</p>
      </div>
      <dl className="landing-facts">
        {facts.map(({ term, value }) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h2>{lt(l, 'therapistsIn', place)}</h2>
      <div className="therapist-grid">
        {catalog.listings.map((listing) => (
          <TherapistCard
            key={listing.id}
            demo={catalog.demo}
            listing={listing}
            store={stores.find((x) => x.id === listing.storeId)!}
            offerings={catalog.offerings}
            locale={l}
            area={p.city}
          />
        ))}
      </div>
      <h2>{lt(l, 'shopsIn', place)}</h2>
      <ul className="landing-shops">
        {stores.map((store) => (
          <li key={store.id}>
            <Link href={`/${l}/shops/${store.slug}`}>
              {store.name[l]}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <BookingSteps locale={l} />
      <GuideLinks locale={l} />
      <AreaLinks
        locale={l}
        areas={coveredAreas(all).filter((area) => area !== p.city)}
        title={lt(l, 'otherAreas')}
      />
    </main>
  );
}
