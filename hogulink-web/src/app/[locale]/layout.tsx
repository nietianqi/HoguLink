import { Suspense } from 'react';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { asLocale, locales } from '@/lib/i18n';
import { Header, Footer } from '@/components/shell';
import { MobileNavigation } from '@/components/mobile-ui';
import { BrowseHistoryManager } from '@/components/booking-browse';
import { LanguageSuggestion } from '@/components/language-suggestion';
import { siteMode } from '@/lib/site-mode';
import type { Locale } from '@hogulink/contracts';
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) notFound();
  const l = locale as Locale;
  const mode = await siteMode();
  const preferred = asLocale((await headers()).get('x-hogu-preferred-locale') ?? l);
  return (
    <>
      <a className="skip-link" href="#main">
        {l === 'ja' ? '本文へ' : l === 'en' ? 'Skip to content' : '跳至正文'}
      </a>
      {/* No Suspense here: a streamed header arrives late and pushes the page down. */}
      {preferred !== l && <LanguageSuggestion preferred={preferred} />}
      <Header locale={l} mode={mode} />
      {children}
      <Suspense>
        <BrowseHistoryManager />
      </Suspense>
      <Footer locale={l} mode={mode} />
      <Suspense>
        <MobileNavigation locale={l} />
      </Suspense>
    </>
  );
}
