import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Locale } from '@hogulink/contracts';
import { money, t } from '@/lib/i18n';
import { lt } from '@/lib/landing-i18n';
import { visitPriceRows, type visitLanding } from '@/lib/visit-landing';

export function VisitMenu({
  locale: l,
  choices,
  area,
}: {
  locale: Locale;
  choices: ReturnType<typeof visitLanding>['choices'];
  area?: string;
}) {
  const rows = visitPriceRows(l, choices, area);
  if (!rows.length) return null;
  return (
    <section className="landing-menu" aria-labelledby="landing-menu-title">
      <h2 id="landing-menu-title">{lt(l, area ? 'byLength' : 'menu')}</h2>
      <ul className="visit-menu">
        {rows.map(({ name, minutes, total, href }) => (
          <li key={href}>
            <Link href={href} prefetch={false}>
              <span>
                {!area && `${name} · `}
                {minutes} {t(l, 'minutes')}
              </span>
              <strong>
                {l === 'en' && 'From '}
                {money(l, total)}
                {l === 'ja' ? '〜' : l === 'zh-cn' ? ' 起' : ''}
              </strong>
              <small>
                {lt(l, 'compare')}
                <ArrowRight size={15} aria-hidden="true" />
              </small>
            </Link>
          </li>
        ))}
      </ul>
      <p className="landing-note">{lt(l, area ? 'areaPriceNote' : 'menuNote')}</p>
    </section>
  );
}
