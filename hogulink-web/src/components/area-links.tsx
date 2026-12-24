import Link from 'next/link';
import { MapPin } from 'lucide-react';
import type { Locale } from '@hogulink/contracts';
import { areaName } from '@/lib/i18n';
import { lt } from '@/lib/landing-i18n';

/** Plain links to every area that has someone to send; never a list of empty area pages. */
export function AreaLinks({
  locale: l,
  areas,
  title = lt(l, 'byArea'),
  className = '',
  aboutService = true,
}: {
  locale: Locale;
  areas: string[];
  title?: string;
  className?: string;
  aboutService?: boolean;
}) {
  if (!areas.length) return null;
  return (
    <section className={`area-links ${className}`} aria-labelledby="area-links-title">
      <h2 id="area-links-title">{title}</h2>
      <nav aria-labelledby="area-links-title">
        {areas.map((area) => (
          <Link key={area} href={`/${l}/areas/tokyo/${area}`}>
            <MapPin size={14} aria-hidden="true" />
            {areaName(l, area)}
          </Link>
        ))}
        {aboutService && <Link href={`/${l}/services/relaxation`}>{lt(l, 'aboutService')}</Link>}
      </nav>
    </section>
  );
}
