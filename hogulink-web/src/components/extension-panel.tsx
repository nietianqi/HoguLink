'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlarmClockPlus } from 'lucide-react';
import type { Booking, Locale, Role, VisitExtensionView } from '@hogulink/contracts';
import { api, ClientError } from '@/lib/api';
import { dateTime, money } from '@/lib/i18n';
import { ext, extensionError } from '@/lib/extension-i18n';
import { serverClockNow, type ServerClock } from '@/lib/server-clock';
import { MobileSheet } from './mobile-ui';

type Option = VisitExtensionView['options'][number];

/** Adding time while a home visit is under way: the customer asks, the therapist answers. */
export function ExtensionPanel({
  locale: l,
  booking: b,
  role,
  onUpdated,
}: {
  locale: Locale;
  booking: Booking;
  role: Role;
  onUpdated: () => void;
}) {
  const [view, setView] = useState<VisitExtensionView>(),
    [now, setNow] = useState(0),
    [chosen, setChosen] = useState<Option>(),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const clock = useRef<ServerClock | undefined>(undefined);
  const latest = useRef({ version: b.version, onUpdated });
  latest.current = { version: b.version, onUpdated };
  const relevant =
    b.status === 'IN_SERVICE' &&
    ['CUSTOMER', 'STAFF'].includes(role) &&
    (!!b.quote.extensionRate || !!b.extensions?.length);
  const load = useCallback(async () => {
    const value = await api<VisitExtensionView>(`bookings/${b.id}/extension`);
    clock.current = { serverNow: value.serverNow, sampledAt: performance.now() };
    setNow(value.serverNow);
    setView(value);
    if (value.bookingVersion !== latest.current.version) latest.current.onUpdated();
  }, [b.id]);
  useEffect(() => {
    if (!relevant) return;
    // A missed refresh keeps the last known state; the next one or an action reports trouble.
    const refresh = () => void load().catch(() => {});
    refresh();
    const poll = setInterval(refresh, 10_000),
      tick = setInterval(() => {
        if (clock.current) setNow(serverClockNow(clock.current, performance.now()));
      }, 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [load, relevant, b.version]);
  if (!relevant || !view) return null;
  const last = view.latest,
    pending = last?.status === 'PENDING' ? last : undefined;
  if (role === 'STAFF' && !pending && last?.status !== 'ACCEPTED') return null;
  if (role === 'CUSTOMER' && !view.options.length && !last) return null;
  const time = (at: number) => dateTime(l, at);
  const left = pending ? Math.max(0, Math.ceil((pending.respondBy - now) / 1000)) : 0;
  const leftText = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const free = view.options.filter((x) => x.available);
  async function send(body: Record<string, unknown>) {
    if (busy || !view) return;
    setBusy(true);
    setError('');
    try {
      await api(`bookings/${b.id}/extension`, { version: view.bookingVersion, ...body });
      setChosen(undefined);
      await load();
    } catch (e) {
      setError(extensionError(l, e instanceof ClientError ? e.code : undefined));
      await load().catch(() => {});
    } finally {
      setBusy(false);
    }
  }
  const facts = (minutes: number, fee: number, endsAt: number) => (
    <dl className="completion-times">
      <div>
        <dt>{ext(l, 'added')}</dt>
        <dd>
          +{ext(l, 'minutes', { n: minutes })} · {money(l, fee)}
        </dd>
      </div>
      <div>
        <dt>{ext(l, 'newEnd')}</dt>
        <dd>{time(endsAt)}</dd>
      </div>
    </dl>
  );
  const problem = error && (
    <p className="error-message" role="alert">
      {error}
    </p>
  );
  return (
    <section className="completion-panel extension-panel" aria-live="polite">
      <div className="completion-heading">
        <span className="completion-icon">
          <AlarmClockPlus size={22} aria-hidden="true" />
        </span>
        <h3>{ext(l, role === 'STAFF' && pending ? 'staffTitle' : 'title')}</h3>
        {pending && (
          <span className="completion-status" aria-live="off">
            {role === 'CUSTOMER' && `${ext(l, 'waiting')} · `}
            {ext(l, 'left', { time: leftText })}
          </span>
        )}
      </div>
      {pending ? (
        <>
          {facts(pending.minutes, pending.fee, (view.endsAt ?? 0) + pending.minutes * 60_000)}
          <p className="completion-intro">
            {ext(l, role === 'STAFF' ? 'staffHelp' : 'waitingHelp')}
          </p>
          <div className="completion-actions">
            {role === 'STAFF' ? (
              <>
                <button
                  type="button"
                  className="button"
                  disabled={busy || !left}
                  onClick={() => void send({ action: 'ACCEPT' })}
                >
                  {ext(l, 'accept')}
                </button>
                <button
                  type="button"
                  className="button secondary"
                  disabled={busy || !left}
                  onClick={() => void send({ action: 'DECLINE' })}
                >
                  {ext(l, 'decline')}
                </button>
              </>
            ) : (
              <button
                type="button"
                className="button secondary"
                disabled={busy || !left}
                onClick={() => void send({ action: 'WITHDRAW' })}
              >
                {ext(l, 'withdraw')}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {last && last.status !== 'PENDING' && last.status !== 'CLOSED' && (
            <p className="completion-intro" role="status">
              {ext(l, last.status)}
              {last.status === 'ACCEPTED' &&
                ` · +${ext(l, 'minutes', { n: last.minutes })} · ${money(l, last.fee)}`}
            </p>
          )}
          {view.endsAt !== undefined && (
            <p className="extension-end">
              {ext(l, 'endsAt')} <strong>{time(view.endsAt)}</strong>
            </p>
          )}
          {role === 'CUSTOMER' && view.options.length > 0 && (
            <>
              <div className="extension-options">
                {view.options.map((option) => (
                  <button
                    key={option.minutes}
                    type="button"
                    disabled={busy || !option.available}
                    onClick={() => {
                      setChosen(option);
                      setConsent(false);
                      setError('');
                    }}
                  >
                    <strong>+{ext(l, 'minutes', { n: option.minutes })}</strong>
                    <span>{money(l, option.fee)}</span>
                  </button>
                ))}
              </div>
              <p className="completion-intro">
                {ext(
                  l,
                  !free.length
                    ? 'busy'
                    : free.length < view.options.length
                      ? 'partlyBusy'
                      : 'intro',
                )}
              </p>
            </>
          )}
        </>
      )}
      {!chosen && problem}
      <MobileSheet
        open={!!chosen}
        onClose={() => setChosen(undefined)}
        title={ext(l, 'confirmTitle')}
        locale={l}
        className="completion-dialog"
      >
        {chosen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (consent)
                void send({
                  action: 'REQUEST',
                  minutes: chosen.minutes,
                  expectedFee: chosen.fee,
                });
            }}
          >
            {facts(chosen.minutes, chosen.fee, chosen.endsAt)}
            <div className="completion-amount">
              <span>{ext(l, 'newTotal')}</span>
              <strong>{money(l, b.quote.total + chosen.fee)}</strong>
            </div>
            <label className="completion-consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>{ext(l, 'consent')}</span>
            </label>
            {problem}
            <div className="completion-actions">
              <button className="button" disabled={busy || !consent}>
                {ext(l, 'send')}
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={() => setChosen(undefined)}
              >
                {ext(l, 'cancel')}
              </button>
            </div>
          </form>
        )}
      </MobileSheet>
    </section>
  );
}
