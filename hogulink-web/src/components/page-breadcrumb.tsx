import { Fragment } from 'react';
import Link from 'next/link';
import type { Locale } from '@hogulink/contracts';
import { breadcrumbData, type Crumb } from '@/lib/structured-data';
import { JsonLd } from './json-ld';

/** The visible trail and its search markup come from one list, so they cannot disagree. */
export function PageBreadcrumb({ locale: l, crumbs }: { locale: Locale; crumbs: Crumb[] }) {
  return (
    <>
      <JsonLd data={breadcrumbData(crumbs)} />
      <nav
        className="detail-breadcrumb"
        aria-label={l === 'en' ? 'Breadcrumb' : l === 'ja' ? 'パンくず' : '面包屑导航'}
      >
        {crumbs.map((c, i) => (
          <Fragment key={c.path}>
            {i > 0 && <span aria-hidden="true">/</span>}
            {i === crumbs.length - 1 ? (
              <span aria-current="page">{c.name}</span>
            ) : (
              <Link href={c.path}>{c.name}</Link>
            )}
          </Fragment>
        ))}
      </nav>
    </>
  );
}
