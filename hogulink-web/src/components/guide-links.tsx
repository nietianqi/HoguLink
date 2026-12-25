import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Locale } from '@hogulink/contracts';
import { discoveryArticles } from '@/lib/discovery-content';
import { lt } from '@/lib/landing-i18n';

/** Links to the written guides, titled with the question each one answers. */
export function GuideLinks({
  locale: l,
  except,
  title = lt(l, 'guides'),
}: {
  locale: Locale;
  except?: string;
  title?: string;
}) {
  return (
    <section className="guide-links" aria-labelledby="guide-links-title">
      <h2 id="guide-links-title">{title}</h2>
      <ul>
        {discoveryArticles
          .filter((a) => a.slug !== except)
          .map((a) => (
            <li key={a.slug}>
              <Link href={`/${l}/guides/${a.slug}`}>
                {a.title[l]}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
      </ul>
    </section>
  );
}
