'use client';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, CalendarClock, LoaderCircle, RefreshCw } from 'lucide-react';
import {
  openReschedule,
  type Booking,
  type Locale,
  type RescheduleView,
  type Role,
  type VisitReschedule,
} from '@hogulink/contracts';
import { api, ClientError } from '@/lib/api';
import { dateTime, money } from '@/lib/i18n';
import { visitTimeRange } from '@/lib/booking-presentation';
import { mv, rescheduleError } from '@/lib/reschedule-i18n';
import { canAskReschedule, rescheduleOutcome, rescheduleToAnswer } from '@/lib/reschedule-model';
import { MobileSheet } from './mobile-ui';
import { VisitTimePicker } from './visit-time-picker';

const codeOf = (e: unknown) => (e instanceof ClientError ? e.code : undefined);

function priceNote(l: Locale, before: number, after: number) {
  if (after === before) return mv(l, 'same');
  return mv(l, after > before ? 'more' : 'less', { amount: money(l, Math.abs(after - before)) });
}

/** The customer's way to ask for another time: times, new total and the fee that stays. */
export function RescheduleAction({
  locale: l,
  booking: b,
  onUpdated,
  label = 'open',
  className = 'quality-button',
}: {
  locale: Locale;
  booking: Booking;
  onUpdated: () => void;
  label?: 'open' | 'another';
  className?: string;
}) {
  const [open, setOpen] = useState(false),
    [view, setView] = useState<RescheduleView>(),
    [day, setDay] = useState(''),
    [start, setStart] = useState(0),
    [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const loading = open && !view && !error;
  const load = useCallback(async () => {
    setView(undefined);
    setConsent(false);
    const next = await api<RescheduleView>(`bookings/${b.id}/reschedule`);
    setView(next);
    setStart((value) => (next.slots.some((x) => x.startAt === value) ? value : 0));
  }, [b.id]);
  if (!canAskReschedule(b)) return null;
  const chosen = view?.slots.find((x) => x.startAt === start);
  const reload = () => {
    setError('');
    load().catch((e) => setError(rescheduleError(l, codeOf(e))));
  };
  async function send() {
    if (!view || !chosen || !consent || busy) return;
    setBusy(true);
    setError('');
    try {
      await api(`bookings/${b.id}/reschedule`, {
        action: 'REQUEST',
        version: view.bookingVersion,
        startAt: chosen.startAt,
        expectedTotal: chosen.total,
        expectedFee: view.currentFee,
      });
      setOpen(false);
      onUpdated();
    } catch (e) {
      // Times and fees move on while the sheet is open; show the reason beside fresh ones.
      setError(rescheduleError(l, codeOf(e)));
      await load().catch(() => {});
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          setOpen(true);
          setStart(0);
          setDay('');
          reload();
        }}
      >
        {mv(l, label)}
      </button>
      <MobileSheet
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        title={mv(l, 'sheetTitle')}
        locale={l}
        className="completion-dialog reschedule-dialog"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <p className="reschedule-current">
            {mv(l, 'from')} <strong>{visitTimeRange(l, b.quote.startAt, b.quote.endAt)}</strong>
          </p>
          <p>{mv(l, 'intro')}</p>
          {loading && (
            <div className="availability-state" role="status">
              <LoaderCircle className="spin" size={20} />
              <p>{mv(l, 'loading')}</p>
            </div>
          )}
          {view?.blocked && <p role="status">{mv(l, view.blocked)}</p>}
          {view && !view.blocked && !view.slots.length && (
            <div className="availability-state">
              <p>{mv(l, 'none')}</p>
            </div>
          )}
          {view && view.slots.length > 0 && (
            <>
              <VisitTimePicker
                locale={l}
                slots={view.slots.map((x) => x.startAt)}
                day={day}
                start={start}
                onDay={(value) => {
                  setDay(value);
                  setStart(0);
                  setConsent(false);
                }}
                onStart={(value) => {
                  setStart(value);
                  setConsent(false);
                }}
              />
              {chosen && (
                <div className="completion-amount" role="status">
                  <span>
                    <b>{visitTimeRange(l, chosen.startAt, chosen.endAt)}</b>
                    {mv(l, 'total')} · {priceNote(l, b.quote.total, chosen.total)}
                  </span>
                  <strong>{money(l, chosen.total)}</strong>
                </div>
              )}
              <ul className="reschedule-terms">
                <li>{mv(l, 'free', { n: view.remaining })}</li>
                {view.currentFee > 0 && (
                  <li className="kept">{mv(l, 'keptFee', { fee: money(l, view.currentFee) })}</li>
                )}
                {view.nextFee && (
                  <li>
                    {mv(l, 'nextFee', {
                      time: `${dateTime(l, view.nextFee.at)} JST`,
                      fee: money(l, view.nextFee.amount),
                    })}
                  </li>
                )}
                <li>{mv(l, 'pendingHelp')}</li>
              </ul>
              <label className="completion-consent">
                <input
                  type="checkbox"
                  checked={consent}
                  disabled={!chosen}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>{mv(l, 'consent')}</span>
              </label>
            </>
          )}
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          <div className="completion-actions">
            {view && view.slots.length > 0 && (
              <button className="button" disabled={busy || !chosen || !consent}>
                {mv(l, 'send')}
              </button>
            )}
            {error && !view && (
              <button type="button" className="button" onClick={reload}>
                <RefreshCw size={15} />
                {mv(l, 'retry')}
              </button>
            )}
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              {mv(l, 'back')}
            </button>
          </div>
        </form>
      </MobileSheet>
    </>
  );
}

/** Where a request for another time stands, and the answer each side still owes. */
export function ReschedulePanel({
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
  const [declining, setDeclining] = useState(false),
    [note, setNote] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const noteId = useId();
  const pending = openReschedule(b),
    outcome = rescheduleOutcome(b),
    mine = rescheduleToAnswer(b, role);
  const latest = useRef({ version: b.version, onUpdated });
  latest.current = { version: b.version, onUpdated };
  const waiting = !!pending;
  useEffect(() => {
    if (!waiting) return;
    // The other side answers elsewhere; look for it while this page is on screen.
    const poll = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      api<Booking>(`bookings/${b.id}`)
        .then((value) => {
          if (value.version !== latest.current.version) latest.current.onUpdated();
        })
        .catch(() => {});
    }, 20_000);
    return () => clearInterval(poll);
  }, [waiting, b.id]);
  if (!pending && (!outcome || outcome.status === 'WITHDRAWN')) return null;
  // Finished visits keep the record of a real change, not of requests that led nowhere.
  if (!pending && outcome!.status !== 'ACCEPTED' && b.status !== 'CONFIRMED') return null;
  const move = (pending ?? outcome)!;
  async function send(body: Record<string, unknown>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api(`bookings/${b.id}/reschedule`, { version: b.version, ...body });
      setDeclining(false);
      setNote('');
    } catch (e) {
      setError(rescheduleError(l, codeOf(e)));
    } finally {
      setBusy(false);
      onUpdated();
    }
  }
  const answer = (who: 'shop' | 'therapist', at?: number) => (
    <span className={at ? 'agreed' : ''}>
      {mv(l, who)} · {mv(l, at ? 'agreed' : 'waiting')}
    </span>
  );
  const done = move.status === 'ACCEPTED';
  // One person running the shop alone answers for both; otherwise the second yes settles it.
  const lastAnswer =
    mine &&
    (b.acceptanceMode === 'SOLO' || !!(role === 'STAFF' ? move.shopAgreedAt : move.staffAgreedAt));
  return (
    <section
      className="completion-panel reschedule-panel"
      id={`reschedule-${b.id}`}
      aria-live="polite"
    >
      <div className="completion-heading">
        <span className="completion-icon">
          <CalendarClock size={22} aria-hidden="true" />
        </span>
        <h3>{mv(l, !pending ? 'title' : role === 'CUSTOMER' ? 'pendingTitle' : 'askedTitle')}</h3>
        {pending && (
          <span className="completion-status">
            {mv(l, 'respondBy')} {dateTime(l, pending.respondBy)} JST
          </span>
        )}
      </div>
      {!pending && (
        <p className="completion-intro" role="status">
          {mv(l, move.status)}
        </p>
      )}
      <MoveTimes locale={l} move={move} done={done} />
      {move.note && (
        <p className="reschedule-note">
          <small>{mv(l, move.declinedBy === 'STAFF' ? 'fromStaff' : 'fromShop')}</small>
          {move.note}
        </p>
      )}
      {pending && (
        <>
          <p className="reschedule-answers">
            {answer('shop', pending.shopAgreedAt)}
            {answer('therapist', pending.staffAgreedAt)}
          </p>
          <p className="completion-intro">
            {mv(
              l,
              role === 'CUSTOMER'
                ? 'pendingHelp'
                : lastAnswer
                  ? 'soloHelp'
                  : role === 'STAFF'
                    ? 'staffHelp'
                    : 'shopHelp',
            )}
            {role === 'STAFF' && mine && ` ${mv(l, 'staffFree')}`}
            {role === 'CUSTOMER' && ` ${mv(l, 'pendingFee')}`}
          </p>
        </>
      )}
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      {declining && mine ? (
        <form
          className="completion-note"
          onSubmit={(e) => {
            e.preventDefault();
            void send({ action: 'DECLINE', note });
          }}
        >
          <label htmlFor={noteId}>{mv(l, role === 'STAFF' ? 'noteStaff' : 'noteShop')}</label>
          <textarea
            id={noteId}
            rows={3}
            required
            minLength={3}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="completion-actions">
            <button className="button" disabled={busy || note.trim().length < 3}>
              {mv(l, 'sendDecline')}
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => setDeclining(false)}
            >
              {mv(l, 'back')}
            </button>
          </div>
        </form>
      ) : (
        <div className="completion-actions">
          {mine && (
            <>
              <button
                type="button"
                className="button"
                disabled={busy}
                onClick={() => void send({ action: 'ACCEPT' })}
              >
                {mv(l, 'accept')}
              </button>
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setDeclining(true)}
              >
                {mv(l, 'decline')}
              </button>
            </>
          )}
          {role === 'CUSTOMER' && pending && (
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => void send({ action: 'WITHDRAW' })}
            >
              {mv(l, 'withdraw')}
            </button>
          )}
          {role === 'CUSTOMER' && !pending && ['DECLINED', 'EXPIRED'].includes(move.status) && (
            <RescheduleAction
              locale={l}
              booking={b}
              onUpdated={onUpdated}
              label="another"
              className="button secondary"
            />
          )}
        </div>
      )}
    </section>
  );
}

function MoveTimes({
  locale: l,
  move,
  done,
}: {
  locale: Locale;
  move: VisitReschedule;
  done: boolean;
}) {
  return (
    <dl className="completion-times reschedule-times">
      <div>
        <dt>{mv(l, done ? 'before' : 'from')}</dt>
        <dd>{visitTimeRange(l, move.previousStartAt, move.previousEndAt)}</dd>
      </div>
      <div className="reschedule-new">
        <dt>
          <ArrowRight size={13} aria-hidden="true" />
          {mv(l, done ? 'after' : 'to')}
        </dt>
        <dd>{visitTimeRange(l, move.startAt, move.endAt)}</dd>
      </div>
      {/* A request that led nowhere changes no amount, so none is shown as the new total. */}
      {(done || move.status === 'PENDING') && (
        <div>
          <dt>{mv(l, 'total')}</dt>
          <dd>
            {money(l, move.total)}
            <small>{priceNote(l, move.previousTotal, move.total)}</small>
          </dd>
        </div>
      )}
    </dl>
  );
}
