import type { Locale } from '@hogulink/contracts';
import { t } from '@/lib/i18n';

export function BookingSteps({ locale: l }: { locale: Locale }) {
  return (
    <section className="landing-steps" aria-labelledby="booking-steps-title">
      <h2 id="booking-steps-title">{t(l, 'how')}</h2>
      <ol>
        {(
          [
            ['step1', 'step1Text'],
            ['step2', 'step2Text'],
            ['step3', 'step3Text'],
          ] as const
        ).map(([title, text]) => (
          <li key={title}>
            <h3>{t(l, title)}</h3>
            <p>{t(l, text)}</p>
          </li>
        ))}
      </ol>
      <p className="landing-note">{t(l, 'nonMedical')}</p>
    </section>
  );
}
