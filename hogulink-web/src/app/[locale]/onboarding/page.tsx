import { PartnerPortal } from '@/components/partner-portal';
import { asLocale } from '@/lib/i18n';
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const l = asLocale((await params).locale);
  return {
    title:
      l === 'ja'
        ? '店舗・セラピストの登録申請'
        : l === 'en'
          ? 'Join as a shop or therapist'
          : '商户与技师入驻',
    robots: { index: false, follow: false },
  };
}
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <main id="main" className="wrap page-section onboarding-page">
      <PartnerPortal locale={asLocale(locale)} />
    </main>
  );
}
