'use client';
import { useState } from 'react';
import {
  DEFAULT_BUSINESS_HOURS,
  EXTENSION_RULES,
  TIME_SURCHARGE_RULES,
  makeCancellationPolicy,
  storeBookingRulesInput,
  type BookingRulesHistory,
  type BusinessHours,
  type Locale,
  type StoreBookingRules,
} from '@hogulink/contracts';
import { br } from '@/lib/booking-rules-i18n';
import { areaName, dateTime, money, surchargeBands } from '@/lib/i18n';
import { policyText } from '@/lib/visit-i18n';
import { st } from '@/lib/merchant-i18n';

const clock = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** "HH:MM" from a time input to minutes after 00:00 JST; invalid input fails validation. */
const minutes = (value: string) => {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : -1;
};

const allDay = (h: BusinessHours) => h.startMinute === 0 && h.endMinute === 1440;
const hoursText = (l: Locale, h: BusinessHours = DEFAULT_BUSINESS_HOURS) =>
  allDay(h)
    ? br(l, 'hoursAllDay')
    : `${clock(h.startMinute)}–${h.endMinute <= h.startMinute ? br(l, 'nextDay') : ''}${clock(h.endMinute)}`;

const travelText = (l: Locale, fees: Record<string, number> = {}, order: string[] = []) => {
  const rank = (area: string) => (order.includes(area) ? order.indexOf(area) : order.length);
  return Object.entries(fees)
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([area, fee]) => `${areaName(l, area)} ${money(l, fee)}`)
    .join(' · ');
};

export function BookingRulesSettings({
  rules,
  areas = [],
  history,
  locale: l,
  busy,
  onSave,
}: {
  rules: StoreBookingRules;
  /** The shop's service areas; travel fees can be set only for these. */
  areas?: string[];
  history: BookingRulesHistory[];
  locale: Locale;
  busy: boolean;
  onSave: (input: unknown) => Promise<boolean>;
}) {
  const p = rules.cancellationPolicy;
  const [fee, setFee] = useState(String(rules.nominationFee));
  const [extension, setExtension] = useState(String(rules.extensionRate ?? ''));
  const [template, setTemplate] = useState<'FLEXIBLE_2H' | 'STANDARD_24H' | 'CUSTOM'>(
    rules.templateId === 'LEGACY' ? 'FLEXIBLE_2H' : rules.templateId,
  );
  const [custom, setCustom] = useState({
    free: String(p.freeBeforeMinutes / 60),
    late: String(p.lateFeeBps / 100),
    near: String(
      p.scheduledTiers && p.scheduledTiers.length > 1 ? p.scheduledTiers[0].withinMinutes / 60 : 0,
    ),
    nearFee: String(
      p.scheduledTiers?.[0]?.feeBps ? p.scheduledTiers[0].feeBps / 100 : p.lateFeeBps / 100,
    ),
    noShow: String((p.noShow?.feeBps ?? p.lateFeeBps) / 100),
  });
  const [bands, setBands] = useState(() =>
    (rules.timeSurcharges ?? []).map((b) => ({
      start: clock(b.startMinute),
      end: clock(b.endMinute),
      amount: String(b.amount),
    })),
  );
  const [travel, setTravel] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(rules.areaTransportFees ?? {}).map(([area, fee]) => [area, String(fee)]),
    ),
  );
  const [hours, setHours] = useState(() => {
    const h = rules.businessHours ?? DEFAULT_BUSINESS_HOURS;
    return { start: clock(h.startMinute), end: clock(h.endMinute % 1440), allDay: allDay(h) };
  });
  const [error, setError] = useState('');
  const end = minutes(hours.end);
  // A 00:00 end means midnight, the end of the day.
  const businessHours: BusinessHours = hours.allDay
    ? { startMinute: 0, endMinute: 1440 }
    : { startMinute: minutes(hours.start), endMinute: end === 0 ? 1440 : end };
  const hoursChanged =
    JSON.stringify(businessHours) !== JSON.stringify(rules.businessHours ?? DEFAULT_BUSINESS_HOURS);
  const input = {
    version: rules.version,
    nominationFee: Number(fee),
    templateId: template,
    timeSurcharges: bands.map((b) => ({
      startMinute: minutes(b.start),
      endMinute: minutes(b.end),
      amount: Number(b.amount),
    })),
    // Blank stops offering extra time.
    extensionRate: extension.trim() ? Number(extension) : 0,
    // Blank areas fall back to each menu's travel fee.
    areaTransportFees: Object.fromEntries(
      areas.flatMap((area) =>
        travel[area]?.trim() ? [[area, Number(travel[area])] as const] : [],
      ),
    ),
    // Untouched default hours are not written, so saving other rules keeps the platform default.
    ...(rules.businessHours || hoursChanged ? { businessHours } : {}),
    ...(template === 'CUSTOM'
      ? {
          customPolicy: {
            freeBeforeMinutes: Math.round(Number(custom.free) * 60),
            lateFeeBps: Math.round(Number(custom.late) * 100),
            nearBeforeMinutes: Math.round(Number(custom.near) * 60),
            nearFeeBps: Math.round(Number(custom.nearFee) * 100),
            noShowFeeBps: Math.round(Number(custom.noShow) * 100),
          },
        }
      : {}),
  };
  const parsed = storeBookingRulesInput.safeParse(input);
  const preview = parsed.success
    ? makeCancellationPolicy(template, 'preview', parsed.data.customPolicy)
    : null;
  const extensionText = (rate?: number) =>
    `${br(l, 'extensionTitle')} · ${rate ? money(l, rate) : br(l, 'extensionNone')}`;
  return (
    <section className="merchant-panel booking-rules-settings" id="booking-prices-policy">
      <div className="merchant-panel-heading">
        <h2>{br(l, 'title')}</h2>
        <span>v{rules.version}</span>
      </div>
      <form
        className="merchant-settings-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          if (!parsed.success) {
            setError(br(l, 'error'));
            return;
          }
          if (!(await onSave(parsed.data))) setError(br(l, 'failed'));
        }}
      >
        <fieldset disabled={busy}>
          <label className="field">
            {br(l, 'fee')}
            <input
              name="nominationFee"
              type="number"
              min={0}
              max={200000}
              step={1}
              required
              value={fee}
              onChange={(e) => setFee(e.target.value)}
            />
          </label>
          <p>{br(l, 'feeHelp')}</p>
          <label className="field">
            {br(l, 'extensionTitle')}
            <input
              name="extensionRate"
              type="number"
              min={EXTENSION_RULES.minRate}
              max={EXTENSION_RULES.maxRate}
              step={1}
              placeholder={br(l, 'extensionNone')}
              value={extension}
              onChange={(e) => setExtension(e.target.value)}
            />
          </label>
          <p>{br(l, 'extensionHelp')}</p>
          <label className="field">
            {br(l, 'template')}
            <select
              name="policyTemplate"
              value={template}
              onChange={(e) => setTemplate(e.target.value as typeof template)}
            >
              {(['FLEXIBLE_2H', 'STANDARD_24H', 'CUSTOM'] as const).map((id) => (
                <option key={id} value={id}>
                  {br(l, id)}
                </option>
              ))}
            </select>
          </label>
          {template === 'CUSTOM' && (
            <div className="booking-policy-fields">
              {(
                [
                  ['free', 'free', 0.5, 168, 0.5],
                  ['late', 'late', 0, 99, 0.01],
                  ['near', 'near', 0, 168, 0.5],
                  ['nearFee', 'nearFee', 0, 99, 0.01],
                  ['noShow', 'noShow', 0, 99, 0.01],
                ] as const
              ).map(([name, key, min, max, step]) => (
                <label className="field" key={name}>
                  {br(l, key)}
                  <input
                    name={name}
                    type="number"
                    required
                    min={min}
                    max={max}
                    step={step}
                    value={custom[name]}
                    onChange={(e) =>
                      setCustom((previous) => ({ ...previous, [name]: e.target.value }))
                    }
                  />
                </label>
              ))}
              <p>{br(l, 'nearHelp')}</p>
              <p>{br(l, 'rateHelp')}</p>
            </div>
          )}
          {areas.length > 0 && (
            <fieldset className="booking-surcharge-fields booking-travel-fields">
              <legend>{br(l, 'travelTitle')}</legend>
              <div className="booking-travel-grid">
                {areas.map((area) => (
                  <label className="field" key={area}>
                    {areaName(l, area)}
                    <input
                      name={`travel-${area}`}
                      type="number"
                      min={0}
                      max={20000}
                      step={1}
                      placeholder={br(l, 'travelBlank')}
                      value={travel[area] ?? ''}
                      onChange={(e) => setTravel((all) => ({ ...all, [area]: e.target.value }))}
                    />
                  </label>
                ))}
              </div>
              <p>{br(l, 'travelHelp')}</p>
            </fieldset>
          )}
          <fieldset className="booking-surcharge-fields">
            <legend>{br(l, 'hoursTitle')}</legend>
            <label className="acceptance-check">
              <input
                type="checkbox"
                name="hoursAllDay"
                checked={hours.allDay}
                onChange={(e) => setHours((h) => ({ ...h, allDay: e.target.checked }))}
              />
              {br(l, 'hoursAllDay')}
            </label>
            {!hours.allDay && (
              <div className="booking-surcharge-row">
                <label className="field">
                  {br(l, 'hoursStart')}
                  <input
                    name="hoursStart"
                    type="time"
                    step={1800}
                    required
                    value={hours.start}
                    onChange={(e) => setHours((h) => ({ ...h, start: e.target.value }))}
                  />
                </label>
                <label className="field">
                  {br(l, 'hoursEnd')}
                  <input
                    name="hoursEnd"
                    type="time"
                    step={1800}
                    required
                    value={hours.end}
                    onChange={(e) => setHours((h) => ({ ...h, end: e.target.value }))}
                  />
                </label>
              </div>
            )}
            <p>{br(l, 'hoursHelp')}</p>
          </fieldset>
          <fieldset className="booking-surcharge-fields">
            <legend>{br(l, 'surchargeTitle')}</legend>
            {bands.map((band, i) => (
              <div className="booking-surcharge-row" key={i}>
                <label className="field">
                  {br(l, 'surchargeStart')}
                  <input
                    name={`surchargeStart${i}`}
                    type="time"
                    step={TIME_SURCHARGE_RULES.stepMinutes * 60}
                    required
                    value={band.start}
                    onChange={(e) =>
                      setBands((all) =>
                        all.map((b, j) => (j === i ? { ...b, start: e.target.value } : b)),
                      )
                    }
                  />
                </label>
                <label className="field">
                  {br(l, 'surchargeEnd')}
                  <input
                    name={`surchargeEnd${i}`}
                    type="time"
                    step={TIME_SURCHARGE_RULES.stepMinutes * 60}
                    required
                    value={band.end}
                    onChange={(e) =>
                      setBands((all) =>
                        all.map((b, j) => (j === i ? { ...b, end: e.target.value } : b)),
                      )
                    }
                  />
                </label>
                <label className="field">
                  {br(l, 'surchargeAmount')}
                  <input
                    name={`surchargeAmount${i}`}
                    type="number"
                    min={TIME_SURCHARGE_RULES.minAmount}
                    max={TIME_SURCHARGE_RULES.maxAmount}
                    step={1}
                    required
                    value={band.amount}
                    onChange={(e) =>
                      setBands((all) =>
                        all.map((b, j) => (j === i ? { ...b, amount: e.target.value } : b)),
                      )
                    }
                  />
                </label>
                <button
                  type="button"
                  className="button secondary small"
                  onClick={() => setBands((all) => all.filter((_, j) => j !== i))}
                >
                  {br(l, 'surchargeRemove')}
                </button>
              </div>
            ))}
            {bands.length < TIME_SURCHARGE_RULES.maxBands && (
              <button
                type="button"
                className="button secondary small"
                onClick={() =>
                  setBands((all) => [...all, { start: '22:00', end: '06:00', amount: '1000' }])
                }
              >
                {br(l, 'surchargeAdd')}
              </button>
            )}
            <p>{br(l, 'surchargeHelp')}</p>
            <p>{br(l, 'surchargeHours')}</p>
          </fieldset>
          <div className="booking-policy-preview" aria-live="polite">
            <h3>{br(l, 'preview')}</h3>
            <strong>
              {br(l, 'fee')} ·{' '}
              {money(l, parsed.success ? parsed.data.nominationFee : rules.nominationFee)}
            </strong>
            <p>{preview ? policyText(l, preview) : br(l, 'error')}</p>
            <p>
              {br(l, 'hoursTitle')} ·{' '}
              {hoursText(
                l,
                parsed.success ? (parsed.data.businessHours ?? businessHours) : undefined,
              )}
            </p>
            <p>
              {br(l, 'surchargeTitle')} ·{' '}
              {parsed.success && parsed.data.timeSurcharges?.length
                ? surchargeBands(l, parsed.data.timeSurcharges)
                : br(l, 'surchargeNone')}
            </p>
            <p>
              {br(l, 'travelTitle')} ·{' '}
              {travelText(l, parsed.success ? parsed.data.areaTransportFees : undefined, areas) ||
                br(l, 'travelNone')}
            </p>
            <p>{extensionText(parsed.success ? parsed.data.extensionRate : rules.extensionRate)}</p>
          </div>
          <p>{br(l, 'applies')}</p>
          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}
          <button className="button">{st(l, 'save')}</button>
        </fieldset>
      </form>
      <details className="booking-policy-current">
        <summary>
          {br(l, 'effective')} · {br(l, rules.templateId)} · v{rules.version}
        </summary>
        <p>
          {br(l, 'fee')} · {money(l, rules.nominationFee)}
        </p>
        <p>{policyText(l, rules.cancellationPolicy)}</p>
        <p>
          {br(l, 'hoursTitle')} · {hoursText(l, rules.businessHours)}
        </p>
        <p>
          {br(l, 'surchargeTitle')} ·{' '}
          {rules.timeSurcharges?.length
            ? surchargeBands(l, rules.timeSurcharges)
            : br(l, 'surchargeNone')}
        </p>
        <p>
          {br(l, 'travelTitle')} ·{' '}
          {travelText(l, rules.areaTransportFees, areas) || br(l, 'travelNone')}
        </p>
        <p>{extensionText(rules.extensionRate)}</p>
        <small>{rules.cancellationPolicy.version}</small>
      </details>
      {history.length > 0 && (
        <details className="booking-policy-current">
          <summary>{br(l, 'history')}</summary>
          <ul>
            {history.map((h) => (
              <li key={h.version}>
                <strong>
                  v{h.version} · {br(l, h.templateId)} · {money(l, h.nominationFee)}
                  {h.timeSurcharges?.length ? ` · ${surchargeBands(l, h.timeSurcharges)}` : ''}
                </strong>
                <span>
                  {dateTime(l, h.changedAt)} JST · {h.changedBy}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="booking-policy-note">{br(l, 'boundary')}</p>
    </section>
  );
}
