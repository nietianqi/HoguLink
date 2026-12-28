'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  ArrowUpRight,
  Leaf,
  ShieldCheck,
  Globe2,
  UserRound,
  MapPin,
  ChevronLeft,
  House,
  Compass,
  CalendarDays,
  Store as StoreIcon,
  MessageCircle,
} from 'lucide-react';
import { mt } from '@/lib/mobile-i18n';
import { ut } from '@/lib/consumer-i18n';
import { xt } from '@/lib/discovery-i18n';
import type { Locale } from '@hogulink/contracts';
import { localeMap, locales, t } from '@/lib/i18n';
import { ct } from '@/lib/care-i18n';
import { dt } from '@/lib/desktop-i18n';
import { pc } from '@/lib/pc-consumer-i18n';
import { ht } from '@/lib/h5-i18n';
import { chooseLanguageLink, localePath, switchLocale } from '@/lib/locale-model';
import type { SiteMode } from '@/lib/site-mode';
import { BrowseReturnLink } from './booking-browse';
import { visitPreferences, visitSelection, withServiceMode } from '@/lib/visit-model';
export function Header({ locale, mode }: { locale: Locale; mode: SiteMode }) {
  const path = usePathname();
  const query = useSearchParams();
  const preferences = visitPreferences({
    area: query.get('area'),
    language: query.get('language'),
    mode: query.get('mode'),
    fulfillmentMode: query.get('fulfillmentMode'),
  });
  const workspace = /^\/(ja|en|zh-cn)\/(merchant|staff|admin)(\/|$)/.test(path);
  const base = path.split('/').slice(0, 3).join('/');
  const h5Tab = [
    '',
    '/discover',
    '/services',
    '/therapists',
    '/shops',
    '/account',
    '/account/messages',
  ].some((suffix) => path === `/${locale}${suffix}`);
  const business = /^\/(ja|en|zh-cn)\/(merchant|staff|admin)(\/|$)/.test(path);
  if (/^\/(ja|en|zh-cn)\/(admin|merchant|staff)(\/|$)/.test(path)) return null;
  return (
    <>
      {(mode.demo || mode.simulatedPayment) && (
        <div className={`demo-bar ${business ? '' : 'h5-consumer-demo'}`}>
          <span>
            <span className="demo-dot" />
            {t(locale, mode.demo ? 'demo' : 'trialRun')}
          </span>
          {mode.demo && (
            <nav aria-label="Demo workspaces">
              {(['merchant', 'staff', 'admin'] as const).map((role) => (
                <Link key={role} href={`/${locale}/${role}`}>
                  {t(locale, role)}
                  <ArrowUpRight size={11} />
                </Link>
              ))}
            </nav>
          )}
        </div>
      )}
      <header
        className={`header wrap ${workspace ? 'workspace-header' : 'customer-header'} ${h5Tab ? 'h5-tab-header' : ''}`}
      >
        {/\/(therapists|shops)\//.test(path) ||
        (/\/book\//.test(path) && query.get('from') === 'services') ? (
          <BrowseReturnLink
            locale={locale}
            fallback={
              path.includes('/shops/')
                ? 'shops'
                : query.get('from') === 'services'
                  ? 'services'
                  : 'therapists'
            }
            q={Object.fromEntries(query)}
            className="mobile-back"
          />
        ) : (
          /\/book\//.test(path) && (
            <Link
              className="mobile-back"
              href={`${path.replace('/book/', '/therapists/')}?${new URLSearchParams(visitSelection(Object.fromEntries(query)))}`}
              aria-label={mt(locale, 'back')}
            >
              <ChevronLeft size={22} />
            </Link>
          )
        )}
        <Link
          href={
            workspace ? `/${locale}` : withServiceMode(`/${locale}`, query.get('fulfillmentMode'))
          }
          className="logo"
          aria-label="HoguLink home"
        >
          <span className="logo-icon">
            <Leaf size={23} />
          </span>
          Hogu<span>Link</span>
        </Link>
        {workspace ? (
          <nav className="main-nav workspace-header-nav">
            <Link href={base.endsWith('/account') ? `${base}/bookings` : base}>
              {dt(locale, 'workspace')}
            </Link>
            <span>/</span>
            <Link href={`${base}/support`}>{ct(locale, 'center')}</Link>
          </nav>
        ) : (
          <nav className="main-nav customer-main-nav" aria-label={ht(locale, 'navigation')}>
            {[
              {
                href: `/${locale}`,
                label: ht(locale, 'home'),
                Icon: House,
                desktopOnly: false,
                active: path === `/${locale}`,
              },
              {
                href: `/${locale}/services`,
                label: pc(locale, 'services'),
                Icon: Leaf,
                desktopOnly: true,
                active: path.startsWith(`/${locale}/services`),
              },
              {
                href: `/${locale}/therapists`,
                label: ht(locale, 'booking'),
                Icon: CalendarDays,
                desktopOnly: false,
                active: /\/(therapists|book)(\/|$)/.test(path),
              },
              {
                href: `/${locale}/shops`,
                label: pc(locale, 'shops'),
                Icon: StoreIcon,
                desktopOnly: true,
                active:
                  path.startsWith(`/${locale}/shops`) ||
                  (path.startsWith(`/${locale}/discover`) && query.get('tab') === 'shops'),
              },
              {
                href: `/${locale}/discover`,
                label: xt(locale, 'discover'),
                Icon: Compass,
                desktopOnly: false,
                active: path.startsWith(`/${locale}/discover`) && query.get('tab') !== 'shops',
              },
              {
                href: `/${locale}/account/messages`,
                label: xt(locale, 'inbox'),
                Icon: MessageCircle,
                desktopOnly: false,
                active: path.startsWith(`/${locale}/account/messages`),
              },
            ].map(({ href, label, Icon, active, desktopOnly }) => (
              <Link
                key={href}
                className={
                  desktopOnly
                    ? 'consumer-desktop-nav'
                    : href === `/${locale}`
                      ? 'consumer-home-nav'
                      : undefined
                }
                href={(() => {
                  const target = new URL(href, 'http://hogulink.local');
                  if (!href.includes('/account'))
                    for (const [key, value] of Object.entries(preferences))
                      target.searchParams.set(key, value);
                  return `${target.pathname}${target.searchParams.size ? `?${target.searchParams}` : ''}`;
                })()}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={17} aria-hidden="true" />
                {href === `/${locale}/therapists` ? (
                  <>
                    <span className="consumer-desktop-nav-label">{pc(locale, 'therapists')}</span>
                    <span className="consumer-mobile-nav-label">{label}</span>
                  </>
                ) : (
                  label
                )}
              </Link>
            ))}
          </nav>
        )}
        <div className="header-actions">
          <label className="locale-label">
            <Globe2 size={16} />
            <span className="sr-only">Language</span>
            <select
              aria-label="Language"
              value={locale}
              onChange={(e) => switchLocale(path, e.target.value as Locale, query.toString())}
            >
              {locales.map((x) => (
                <option key={x} value={x}>
                  {localeMap[x].label}
                </option>
              ))}
            </select>
          </label>
          <Link
            className="account-link"
            href={
              base.endsWith('/admin')
                ? base
                : withServiceMode(`/${locale}/account`, query.get('fulfillmentMode'))
            }
            aria-current={
              !business &&
              path.startsWith(`/${locale}/account`) &&
              !path.startsWith(`/${locale}/account/messages`)
                ? 'page'
                : undefined
            }
          >
            <UserRound size={17} />
            <span>{base.endsWith('/admin') ? t(locale, 'admin') : ut(locale, 'mine')}</span>
          </Link>
        </div>
      </header>
    </>
  );
}
export function Footer({ locale, mode }: { locale: Locale; mode: SiteMode }) {
  const path = usePathname();
  const query = useSearchParams();
  if (/^\/(ja|en|zh-cn)\/(admin|merchant|staff)(\/|$)/.test(path)) return null;
  return (
    <footer>
      <div className="wrap footer-content">
        <div>
          <Link className="logo" href={`/${locale}`}>
            <Leaf size={22} />
            Hogu<span>Link</span>
          </Link>
          <p>{t(locale, 'footer')}</p>
        </div>
        <div className="footer-links">
          <Link href={`/${locale}/account/support`}>{ct(locale, 'center')}</Link>
          <Link href={`/${locale}/guides/booking-and-safety`}>{t(locale, 'safety')}</Link>
          <Link href={`/${locale}/guides/terms`}>{t(locale, 'terms')}</Link>
          <Link href={`/${locale}/shops`}>{t(locale, 'legal')}</Link>
        </div>
        {mode.demo && (
          <details className="mobile-demo-workspaces">
            <summary>
              {locale === 'ja'
                ? 'デモの管理画面'
                : locale === 'en'
                  ? 'Demo workspaces'
                  : '演示工作台'}
            </summary>
            <div>
              {(['merchant', 'staff', 'admin'] as const).map((role) => (
                <Link key={role} href={`/${locale}/${role}`}>
                  {t(locale, role)}
                  <ArrowUpRight size={14} />
                </Link>
              ))}
            </div>
          </details>
        )}
      </div>
      <div className="wrap footer-bottom">
        <span>© 2026 HoguLink{mode.demo ? ' · Local development preview' : ''}</span>
        {/* Real links: the header's language menu needs JavaScript and cannot be followed by crawlers. */}
        <nav className="footer-languages" aria-label="Language">
          {locales.map((x) => (
            <a
              key={x}
              href={localePath(path, x, query.toString())}
              onClick={(event) => chooseLanguageLink(event.currentTarget, x)}
              hrefLang={localeMap[x].code}
              lang={localeMap[x].code}
              aria-current={x === locale ? 'true' : undefined}
            >
              {localeMap[x].label}
            </a>
          ))}
        </nav>
        <span>{t(locale, 'nonMedical')}</span>
      </div>
    </footer>
  );
}
export function LocationTag({ children }: { children: React.ReactNode }) {
  return (
    <span className="location-tag">
      <MapPin size={13} />
      {children}
    </span>
  );
}
export function DemoNotice({ locale }: { locale: Locale }) {
  return (
    <p className="notice">
      <ShieldCheck size={17} />
      {t(locale, 'supportText')}
    </p>
  );
}
