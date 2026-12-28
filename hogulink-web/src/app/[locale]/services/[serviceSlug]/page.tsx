import { notFound } from 'next/navigation';
import { TherapistCard } from '@/components/catalog';
import Link from 'next/link';
import { AreaLinks } from '@/components/area-links';
import { GuideLinks } from '@/components/guide-links';
import { BookingSteps } from '@/components/booking-steps';
import { PageBreadcrumb } from '@/components/page-breadcrumb';
import { serverApi, type Catalog } from '@/lib/api';
import { asLocale } from '@/lib/i18n';
import { bf } from '@/lib/booking-browse-i18n';
import { lt } from '@/lib/landing-i18n';
import { visitQuestions } from '@/lib/visit-questions';
import { VisitMenu } from '@/components/visit-menu';
import { visitLanding } from '@/lib/visit-landing';
import { coveredAreas } from '@/lib/sitemap-model';
import { pageCopy } from '@/lib/seo-copy';
import { reviewedPages } from '@/lib/seo-model';
import { seo } from '@/lib/seo';

type Params = Promise<{ locale: string; serviceSlug: string }>;
export async function generateMetadata({ params }: { params: Params }) {
  const p = await params;
  if (p.serviceSlug !== 'relaxation') notFound();
  const l = asLocale(p.locale);
  const path = '/services/relaxation';
  return seo(l, path, pageCopy(l, 'relaxation'), reviewedPages.has(path));
}
export default async function Page({ params }: { params: Params }) {
  const p = await params;
  if (p.serviceSlug !== 'relaxation') notFound();
  const l = asLocale(p.locale);
  const all = await serverApi<Catalog>('public/staff-listings?fulfillmentMode=HOME_VISIT');
  const catalog = visitLanding(all);
  const name =
    l === 'ja'
      ? '出張リラクゼーションとは'
      : l === 'en'
        ? 'In-room relaxation in Tokyo'
        : '什么是上门放松';
  return (
    <main id="main" className="wrap page-section landing-page">
      <PageBreadcrumb
        locale={l}
        crumbs={[
          { name: lt(l, 'home'), path: `/${l}` },
          { name: bf(l, 'allServices'), path: `/${l}/services` },
          { name, path: `/${l}/services/relaxation` },
        ]}
      />
      <div className="page-title">
        <h1>{name}</h1>
        <p>{pageCopy(l, 'relaxation').description}</p>
      </div>
      <VisitMenu locale={l} choices={catalog.choices} />
      <BookingSteps locale={l} />
      <section className="landing-questions" aria-labelledby="landing-questions-title">
        <h2 id="landing-questions-title">{lt(l, 'questions')}</h2>
        {visitQuestions.map(({ question, answer, guide }) => (
          <div key={question.en}>
            <h3>{question[l]}</h3>
            <p>
              {answer[l]}{' '}
              {guide && (
                <Link className="underlined" href={`/${l}/guides/${guide}`}>
                  {lt(l, 'readMore')}
                </Link>
              )}
            </p>
          </div>
        ))}
      </section>
      {!!catalog.listings.length && <h2>{lt(l, 'therapists')}</h2>}
      <div className="therapist-grid">
        {catalog.listings.map((listing) => (
          <TherapistCard
            key={listing.id}
            demo={all.demo}
            offering={catalog.cheapest.get(listing.id)!.offering}
            listing={listing}
            store={catalog.stores.find((x) => x.id === listing.storeId)!}
            offerings={catalog.offerings}
            locale={l}
          />
        ))}
      </div>
      <GuideLinks locale={l} />
      <AreaLinks locale={l} areas={coveredAreas(catalog)} aboutService={false} />
    </main>
  );
}
