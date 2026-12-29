'use client';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, CalendarClock, LoaderCircle, RefreshCw } from 'lucide-react';
import {
  openReschedule,
  unsettledProposal,
  type Booking,
  type Locale,
  type RescheduleView,
  type Role,
  type VisitReschedule,
} from '@hogulink/contracts';
import { api, ClientError } from '@/lib/api';
import { dateTime, money } from '@/lib/i18n';
import { visitTimeRange } from '@/lib/booking-presentation';
import { moveStatus, mv, rescheduleError, type RescheduleText } from '@/lib/reschedule-i18n';
import {
  canAskReschedule,
  freeCancelUntil,
  rescheduleOutcome,
  rescheduleSettles,
  rescheduleToAnswer,
} from '@/lib/reschedule-model';
import { MobileSheet } from './mobile-ui';
import { VisitTimePicker } from './visit-time-picker';

const codeOf = (e: unknown) => (e instanceof ClientError ? e.code : undefined);

function priceNote(l: Locale, before: number, after: number) {
  if (after === before) return mv(l, 'same');
  return mv(l, after > before ? 'more' : 'less', { amount: money(l, Math.abs(after - before)) });
}

/**
 * Asking for another time. The customer sees the new total and the fee that stays; the shop
 * suggests a time with its reason, at no extra cost to the customer.
 */
export function RescheduleAction({
  locale: l,
  booking: b,
  onUpdated,
  role = 'CUSTOMER',
  label = 'open',
  className = 'quality-button',
}: {
  locale: Locale;
  booking: Booking;
  onUpdated: () => void;
  role?: 'CUSTOMER' | 'MERCHANT';
  label?: 'open' | 'another' | 'propose' | 'proposeAnother';
  className?: string;
}) {
  const shop = role === 'MERCHANT';
  const [open, setOpen] = useState(false),
    [view, setView] = useState<RescheduleView>(),
    [day, setDay] = useState(''),
    [start, setStart] = useState(0),
    [consent, setConsent] = useState(false),
    [reason, setReason] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const reasonId = useId();
  const loading = open && !view && !error;
  const load = useCallback(async () => {
    setView(undefined);
    setConsent(false);
    const next = await api<RescheduleView>(`bookings/${b.id}/reschedule`);
    setView(next);
    setStart((value) => (next.slots.some((x) => x.startAt === value) ? value : 0));
  }, [b.id]);
  if (!canAskReschedule(b, role)) return null;
  const chosen = view?.slots.find((x) => x.startAt === start);
  const ready = !!chosen && (shop ? reason.trim().length >= 3 : consent);
  const reload = () => {
    setError('');
    load().catch((e) => setError(rescheduleError(l, codeOf(e))));
  };
  async function send() {
    if (!view || !chosen || !ready || busy) return;
    setBusy(true);
    setError('');
    try {
      await api(`bookings/${b.id}/reschedule`, {
        action: shop ? 'PROPOSE' : 'REQUEST',
        version: view.bookingVersion,
        startAt: chosen.startAt,
        expectedTotal: chosen.total,
        ...(shop ? { reason } : { expectedFee: view.currentFee }),
      });
      setOpen(false);
      setReason('');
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
        title={mv(l, shop ? 'proposeTitle' : 'sheetTitle')}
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
          <p>
            {mv(
              l,
              !shop ? 'intro' : b.acceptanceMode === 'SOLO' ? 'proposeSoloIntro' : 'proposeIntro',
            )}
          </p>
          {loading && (
            <div className="availability-state" role="status">
              <LoaderCircle className="spin" size={20} />
              <p>{mv(l, 'loading')}</p>
            </div>
          )}
          {view?.blocked && (
            <p role="status">
              {mv(
                l,
                shop && ['TOO_LATE', 'LIMIT', 'PAYMENT'].includes(view.blocked)
                  ? (`shop${view.blocked}` as 'shopLIMIT')
                  : view.blocked,
              )}
            </p>
          )}
          {view && !view.blocked && !view.slots.length && (
            <div className="availability-state">
              <p>{mv(l, shop ? 'shopNone' : 'none')}</p>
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
              {shop ? (
                <>
                  <ul className="reschedule-terms">
                    <li>{mv(l, 'proposePrice')}</li>
                    <li>{mv(l, 'proposeFee')}</li>
                    <li>{mv(l, 'proposeLeft', { n: view.remaining })}</li>
                  </ul>
                  <div className="completion-note">
                    <label htmlFor={reasonId}>{mv(l, 'reasonLabel')}</label>
                    <textarea
                      id={reasonId}
                      rows={3}
                      required
                      minLength={3}
                      maxLength={300}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <>
                  <ul className="reschedule-terms">
                    <li>{mv(l, 'free', { n: view.remaining })}</li>
                    {view.currentFee > 0 && (
                      <li className="kept">
                        {mv(l, 'keptFee', { fee: money(l, view.currentFee) })}
                      </li>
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
            </>
          )}
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          <div className="completion-actions">
            {view && view.slots.length > 0 && (
              <button className="button" disabled={busy || !ready}>
                {mv(l, shop ? 'sendProposal' : 'send')}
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

/** What happens next, in the words of whoever reads it. */
function moveHelp(
  role: Role,
  suggested: boolean,
  mine: boolean,
  settles: boolean,
): RescheduleText[] {
  if (role === 'CUSTOMER') {
    if (!suggested) return ['pendingHelp', 'pendingFee'];
    return mine ? [settles ? 'customerLast' : 'customerNext', 'customerHelp'] : ['agreedHelp'];
  }
  const free: RescheduleText[] = role === 'STAFF' && mine ? ['staffFree'] : [];
  if (settles) return ['soloHelp', ...free];
  if (suggested) return [mine ? 'staffSuggestedHelp' : 'agreedHelp', ...free];
  return [role === 'STAFF' ? 'staffHelp' : 'shopHelp', ...free];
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
  // Whoever took a request back knows; only a suggestion the shop withdrew is news to the others.
  if (
    !pending &&
    (!outcome || (outcome.status === 'WITHDRAWN' && (!outcome.requestedBy || role === 'MERCHANT')))
  )
    return null;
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
  const answer = (who: 'customer' | 'shop' | 'therapist', at?: number) => (
    <span className={at ? 'agreed' : ''}>
      {mv(l, who)} · {mv(l, at ? 'agreed' : 'waiting')}
    </span>
  );
  const done = move.status === 'ACCEPTED',
    suggested = move.requestedBy === 'MERCHANT',
    asked = role === 'MERCHANT' ? suggested : role === 'CUSTOMER' && !suggested,
    settles = rescheduleSettles(b, role);
  const title = !pending
    ? 'title'
    : suggested
      ? asked
        ? 'proposedTitle'
        : 'suggestedTitle'
      : asked
        ? 'pendingTitle'
        : 'askedTitle';
  const help = moveHelp(role, suggested, !!mine, settles);
  const freeUntil = freeCancelUntil(b.quote.cancellationPolicy, move.startAt);
  const unsettled = !!unsettledProposal(b);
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
        <h3>{mv(l, title)}</h3>
        {pending && (
          <span className="completion-status">
            {mv(l, 'respondBy')} {dateTime(l, pending.respondBy)} JST
          </span>
        )}
      </div>
      {!pending && (
        <p className="completion-intro" role="status">
          {moveStatus(l, move.status, suggested)}
          {move.keptAt && ` ${mv(l, 'kept')}`}
        </p>
      )}
      {unsettled && role !== 'STAFF' && (
        <p className="completion-intro">{mv(l, role === 'MERCHANT' ? 'settle' : 'settling')}</p>
      )}
      <MoveTimes locale={l} move={move} done={done} />
      {move.reason && (
        <p className="reschedule-note">
          <small>{mv(l, 'suggestedReason')}</small>
          {move.reason}
        </p>
      )}
      {move.note && (
        <p className="reschedule-note">
          <small>
            {mv(
              l,
              move.declinedBy === 'STAFF'
                ? 'fromStaff'
                : move.declinedBy === 'CUSTOMER'
                  ? 'fromCustomer'
                  : 'fromShop',
            )}
          </small>
          {move.note}
        </p>
      )}
      {pending && (
        <>
          <p className="reschedule-answers">
            {suggested
              ? answer('customer', pending.customerAgreedAt)
              : answer('shop', pending.shopAgreedAt)}
            {answer('therapist', pending.staffAgreedAt)}
          </p>
          <p className="completion-intro">{help.map((key) => mv(l, key)).join(' ')}</p>
          {role === 'CUSTOMER' && suggested && (
            <ul className="reschedule-terms">
              <li>
                {b.retainedCancellationFee
                  ? mv(l, 'newKept', { fee: money(l, b.retainedCancellationFee) })
                  : freeUntil > pending.respondBy
                    ? mv(l, 'newFreeUntil', { time: `${dateTime(l, freeUntil)} JST` })
                    : mv(l, 'newFreePassed')}
              </li>
            </ul>
          )}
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
            void send({ action: 'DECLINE', ...(note.trim() ? { note } : {}) });
          }}
        >
          <label htmlFor={noteId}>
            {mv(
              l,
              role === 'STAFF' ? 'noteStaff' : role === 'CUSTOMER' ? 'noteCustomer' : 'noteShop',
            )}
          </label>
          <textarea
            id={noteId}
            rows={3}
            required={role !== 'CUSTOMER'}
            minLength={3}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="completion-actions">
            <button
              className="button"
              disabled={
                busy ||
                (note.trim().length < 3 && !(role === 'CUSTOMER' && note.trim().length === 0))
              }
            >
              {mv(l, role === 'CUSTOMER' ? 'keep' : 'sendDecline')}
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
                {mv(l, role === 'CUSTOMER' ? 'keep' : 'decline')}
              </button>
            </>
          )}
          {asked && pending && (
            <button
              type="button"
              className="button secondary"
              disabled={busy}
              onClick={() => void send({ action: 'WITHDRAW' })}
            >
              {mv(l, suggested ? 'withdrawProposal' : 'withdraw')}
            </button>
          )}
          {unsettled && role === 'MERCHANT' && (
            <button
              type="button"
              className="button"
              disabled={busy}
              onClick={() => void send({ action: 'KEEP' })}
            >
              {mv(l, 'keepOriginal')}
            </button>
          )}
          {(role === 'CUSTOMER' || role === 'MERCHANT') &&
            !pending &&
            ['DECLINED', 'EXPIRED'].includes(move.status) && (
              <RescheduleAction
                locale={l}
                booking={b}
                onUpdated={onUpdated}
                role={role}
                label={role === 'MERCHANT' ? 'proposeAnother' : 'another'}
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
          {mv(l, done ? 'after' : move.requestedBy ? 'suggestedTo' : 'to')}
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
