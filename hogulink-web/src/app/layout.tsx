import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { asLocale, localeMap } from '@/lib/i18n';
import { pageCopy } from '@/lib/seo-copy';
import { siteUrl } from '@/lib/seo-model';
import './globals.css';
import './desktop.css';
import './visit.css';
import './mobile.css';
import './merchant.css';
import './staff.css';
import './admin.css';
import './onboarding.css';
import './quality.css';
import './consumer.css';
import './discovery.css';
import './customer-flow.css';
import './coordination.css';
import './governance.css';
import './finance.css';
import './subscription.css';
import './invoicing.css';
import './reporting.css';
import './workday.css';
import './completion.css';
import './refinement.css';
import './customer-auth.css';
import './directory.css';
import './business.css';
import './shops.css';
import './h5-home.css';
import './service-mode.css';
import './therapist-media.css';
import './storefront.css';
import './account.css';
import './merchant-operations.css';
import './staff-operations.css';
import './booking-browse.css';
import './community.css';
import './pc-consumer.css';
import './layout-polish.css';
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#0c1f1a',
};
export async function generateMetadata(): Promise<Metadata> {
  const locale = asLocale((await headers()).get('x-hogu-locale') || 'ja');
  const home = pageCopy(locale, 'home');
  const { GOOGLE_SITE_VERIFICATION: google, BING_SITE_VERIFICATION: bing } = process.env;
  return {
    title: { default: `${home.title} | HoguLink`, template: '%s | HoguLink' },
    description: home.description,
    applicationName: 'HoguLink',
    metadataBase: new URL(siteUrl()),
    // Closed by default: a page is offered to search engines only when it says so itself.
    robots: { index: false, follow: false },
    ...(google || bing
      ? {
          verification: {
            ...(google ? { google } : {}),
            ...(bing ? { other: { 'msvalidate.01': bing } } : {}),
          },
        }
      : {}),
  };
}
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const locale = asLocale(h.get('x-hogu-locale') || 'ja');
  return (
    <html lang={localeMap[locale].code} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
