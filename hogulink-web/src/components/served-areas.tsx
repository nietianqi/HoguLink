import { Fragment } from 'react';
import Link from 'next/link';
import type { Locale } from '@hogulink/contracts';
import { areaName } from '@/lib/i18n';

/** Coverage as links to the area pages; plain text while a shop has nobody to send there. */
export function ServedAreas({
  locale: l,
  areas,
  linked = true,
}: {
  locale: Locale;
  areas: string[];
  linked?: boolean;
}) {
  return (
    <span className="served-areas">
      {areas.map((area, i) => (
        <Fragment key={area}>
          {i > 0 && ' · '}
          {linked ? (
            <Link href={`/${l}/areas/tokyo/${area}`}>{areaName(l, area)}</Link>
          ) : (
            areaName(l, area)
          )}
        </Fragment>
      ))}
    </span>
  );
}
