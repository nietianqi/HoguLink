'use client';
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { LoaderCircle, RefreshCw } from 'lucide-react';
import {
  OPENING_DAYS,
  japanDate,
  type FulfillmentMode,
  type Listing,
  type Locale,
  type ShopOpenings,
} from '@hogulink/contracts';
import { api } from '@/lib/api';
import { op } from '@/lib/openings-i18n';
import { sv } from '@/lib/service-mode-i18n';
import { chooseVisitDay, openingMark, openingWeek, type OpeningRange } from '@/lib/openings-model';

const noon = (date: string) => Date.parse(`${date}T12:00:00+09:00`);
const format = (l: Locale, at: number, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(l, { timeZone: 'Asia/Tokyo', ...options }).format(at);
const clock = (l: Locale, at: number) =>
  format(l, at, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const rangeText = (l: Locale, { from, to }: OpeningRange) =>
  from === to ? clock(l, from) : `${clock(l, from)}–${clock(l, to)}`;

/** Loads after the page: the times change by the minute and may depend on who is signed in. */
function useOpenings<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ key: string; data?: T; failed?: boolean }>({ key: '' });
  const [attempt, setAttempt] = useState(0);
  const current = `${key}#${attempt}`;
  useEffect(() => {
    let live = true;
    load()
      .then((data) => live && setState({ key: current, data }))
      .catch(() => live && setState({ key: current, failed: true }));
    return () => {
      live = false;
    };
    // `key` names everything the request depends on.
  }, [current]);
  const ready = state.key === current;
  return {
    data: ready ? state.data : undefined,
    failed: ready && !!state.failed,
    retry: () => setAttempt((n) => n + 1),
  };
}
function Pending({
  locale: l,
  failed,
  retry,
}: {
  locale: Locale;
  failed: boolean;
  retry: () => void;
}): ReactNode {
  return failed ? (
    <p className="openings-state" role="alert">
      {op(l, 'error')}
      <button type="button" className="text-button" onClick={retry}>
        <RefreshCw size={14} aria-hidden="true" />
        {op(l, 'retry')}
      </button>
    </p>
  ) : (
    <p className="openings-state" role="status">
      <LoaderCircle className="spin" size={16} aria-hidden="true" />
      {op(l, 'loading')}
    </p>
  );
}

/** When this therapist can still be booked; choosing a day carries it to the booking panel. */
export function OpeningDays({
  locale: l,
  listingId,
  modes,
}: {
  locale: Locale;
  listingId: string;
  modes: FulfillmentMode[];
}) {
  const { data, failed, retry } = useOpenings(
    async () => {
      const results = await Promise.allSettled(
        modes.map(async (mode) => {
          const params = new URLSearchParams({
            fulfillmentMode: mode,
            days: String(OPENING_DAYS),
          });
          const { slots, serverNow } = await api<{ slots: number[]; serverNow: number }>(
            `public/staff-listings/${encodeURIComponent(listingId)}/availability?${params}`,
          );
          return { mode, now: serverNow, week: openingWeek(serverNow, slots) };
        }),
      );
      // One way of visiting may be paused by the shop while the other still takes bookings.
      const loaded = results.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []));
      if (!loaded.length) throw new Error('OPENINGS_UNAVAILABLE');
      return loaded;
    },
    [listingId, ...modes].join('|'),
  );
  if (!modes.length) return null;
  const empty = data?.every((x) => x.week.every((day) => !day.ranges.length));
  return (
    <section className="detail-section opening-days" id="openings">
      <h2>{op(l, 'title')}</h2>
      {!data ? (
        <Pending locale={l} failed={failed} retry={retry} />
      ) : empty ? (
        <p className="detail-muted">{op(l, 'emptyWeek')}</p>
      ) : (
        <>
          <p className="detail-muted">{op(l, 'help')}</p>
          <ul>
            {data[0].week.map(({ date }, i) => {
              const open = data.filter((x) => x.week[i].ranges.length);
              return (
                <li key={date} data-empty={!open.length}>
                  <span className="opening-date">
                    <strong>{format(l, noon(date), { month: 'numeric', day: 'numeric' })}</strong>
                    <small>
                      {format(l, noon(date), { weekday: 'short' })}
                      {date === japanDate(data[0].now) && ` · ${op(l, 'today')}`}
                    </small>
                  </span>
                  <span className="opening-times">
                    {open.length
                      ? open.map(({ mode, week }) => (
                          <span key={mode}>
                            {modes.length > 1 && <small>{sv(l, mode)}</small>}
                            {week[i].ranges.map((range) => (
                              <time key={range.from}>{rangeText(l, range)}</time>
                            ))}
                          </span>
                        ))
                      : op(l, 'NONE')}
                  </span>
                  {open.length > 0 && (
                    <a
                      href="#reserve"
                      onClick={() => chooseVisitDay(date)}
                      aria-label={`${format(l, noon(date), { month: 'long', day: 'numeric' })} ${op(l, 'choose')}`}
                    >
                      {op(l, 'choose')}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

/** Who in the team can still be booked on which day. */
export function ShopRoster({
  locale: l,
  storeSlug,
  team,
}: {
  locale: Locale;
  storeSlug: string;
  team: Pick<Listing, 'id' | 'slug' | 'name'>[];
}) {
  const { data, failed, retry } = useOpenings(
    () => api<ShopOpenings>(`public/stores/${encodeURIComponent(storeSlug)}/openings`),
    storeSlug,
  );
  if (!team.length) return null;
  // The shop's own order of its team, as on the cards above.
  const rows = team.flatMap((member) => {
    const found = data?.members.find((x) => x.listingId === member.id);
    return found ? [{ member, states: found.states }] : [];
  });
  return (
    <div className="shop-roster">
      <h3>{op(l, 'rosterTitle')}</h3>
      {!data ? (
        <Pending locale={l} failed={failed} retry={retry} />
      ) : (
        <>
          <p className="shop-roster-legend">
            {(['OPEN', 'FEW', 'NONE'] as const).map((state) => (
              <span key={state}>
                <span aria-hidden="true">{openingMark[state]}</span> {op(l, state)}
              </span>
            ))}
          </p>
          <table>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">{op(l, 'member')}</span>
                </th>
                {data.days.map((date, i) => (
                  <th scope="col" key={date}>
                    <small>
                      {i === 0 ? op(l, 'today') : format(l, noon(date), { weekday: 'short' })}
                    </small>
                    {/* The month only where it starts, so seven columns fit a narrow phone. */}
                    {i === 0 || date.endsWith('-01')
                      ? format(l, noon(date), { month: 'numeric', day: 'numeric' })
                      : Number(date.slice(8))}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ member, states }) => (
                <tr key={member.id}>
                  <th scope="row">
                    <Link href={`/${l}/therapists/${member.slug}#openings`}>{member.name[l]}</Link>
                  </th>
                  {states.map((state, i) => (
                    <td key={data.days[i]} data-state={state}>
                      <span aria-hidden="true">{openingMark[state]}</span>
                      <span className="sr-only">{op(l, state)}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
