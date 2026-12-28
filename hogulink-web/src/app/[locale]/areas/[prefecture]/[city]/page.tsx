import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { VisitMenu } from '@/components/visit-menu';
import { JsonLd } from '@/components/json-ld';
import { therapistListData } from '@/lib/structured-data';
import { visitLanding } from '@/lib/visit-landing';
import { TherapistCard } from '@/components/catalog';
import { AreaLinks } from '@/components/area-links';
import { GuideLinks } from '@/components/guide-links';
import { PageBreadcrumb } from '@/components/page-breadcrumb';
import { BookingSteps } from '@/components/booking-steps';
import { serverApi, type Catalog } from '@/lib/api';
import { asLocale, areas, areaName, languageNames, money } from '@/lib/i18n';
import { bf } from '@/lib/booking-browse-i18n';
import { areaPlaces, lt } from '@/lib/landing-i18n';
import { choiceModePrices } from '@/lib/consumer-model';
import { coveredAreas } from '@/lib/sitemap-model';
import { areaCopy } from '@/lib/seo-copy';
import { seo } from '@/lib/seo';

type Params = Promise<{ locale: string; prefecture: string; city: string }>;
/** Only areas with real coverage exist; anything else is a 404, never an empty page. */
const areaData = cache(async (prefecture: string, city: string) => {
  if (prefecture !== 'tokyo' || !Object.hasOwn(areas, city)) notFound();
  const all = await serverApi<Catalog>('public/staff-listings?fulfillmentMode=HOME_VISIT');
  const catalog = visitLanding(all, city);
  if (!catalog.choices.length) notFound();
  return {
    catalog,
    stores: catalog.stores,
    choices: catalog.choices,
    prices: choiceModePrices(catalog.choices),
    demo: all.demo,
    otherAreas: coveredAreas(all).filter((area) => area !== city),
  };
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
  const { catalog, stores, choices, prices, demo, otherAreas } = await areaData(
    p.prefecture,
    p.city,
  );
  const place = areaName(l, p.city);
  const copy = areaCopy(
    l,
    p.city,
    { therapists: catalog.listings.length, shops: stores.length },
    prices,
  );
  const fees = choices.map((c) => c.transportFee);
  const [low, high] = [Math.min(...fees), Math.max(...fees)];
  const facts = [
    {
      term: lt(l, 'travelFee'),
      value: low === high ? money(l, low) : `${money(l, low)} – ${money(l, high)}`,
    },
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
      <VisitMenu locale={l} choices={choices} area={p.city} />
      <h2>{lt(l, 'therapistsIn', place)}</h2>
      <JsonLd data={therapistListData(l, catalog.listings)} />
      <div className="therapist-grid">
        {catalog.listings.map((listing) => (
          <TherapistCard
            key={listing.id}
            demo={demo}
            offering={catalog.cheapest.get(listing.id)!.offering}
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
            <Link href={`/${l}/shops/${store.slug}?area=${p.city}&fulfillmentMode=HOME_VISIT`}>
              {store.name[l]}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <BookingSteps locale={l} />
      <GuideLinks locale={l} />
      <AreaLinks locale={l} areas={otherAreas} title={lt(l, 'otherAreas')} />
    </main>
  );
}
