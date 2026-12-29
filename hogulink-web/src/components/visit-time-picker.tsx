'use client';
import { useState } from 'react';
import type { Locale } from '@hogulink/contracts';
import { japanDay } from '@/lib/desktop-model';
import { visibleVisitTimes } from '@/lib/booking-presentation';
import { vt } from '@/lib/visit-i18n';

/** The day strip and its start times, shared by a new booking and a change of time. */
export function VisitTimePicker({
  locale: l,
  slots,
  day: wanted,
  start,
  onDay,
  onStart,
  compact = false,
}: {
  locale: Locale;
  slots: number[];
  day: string;
  start: number;
  onDay: (day: string) => void;
  onStart: (start: number) => void;
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const days = [...new Set(slots.map(japanDay))];
  const day = days.includes(wanted) ? wanted : days[0];
  const times = slots.filter((slot) => japanDay(slot) === day);
  const limit = compact ? 8 : 12;
  const format = (at: number, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(l, { timeZone: 'Asia/Tokyo', ...options }).format(at);
  const noon = (d: string) => Date.parse(d + 'T12:00:00+09:00');
  return (
    <>
      <div
        className="visit-day-picker"
        style={{ gridTemplateColumns: `repeat(${days.length},minmax(64px,1fr))` }}
        role="group"
        aria-label={vt(l, 'selectTime')}
      >
        {days.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={day === d}
            onClick={() => {
              if (day === d) return;
              onDay(d);
              setExpanded(false);
            }}
          >
            <span>{format(noon(d), { weekday: 'short' })}</span>
            <strong>{format(noon(d), { month: 'numeric', day: 'numeric' })}</strong>
            <small>
              {slots.filter((x) => japanDay(x) === d).length}{' '}
              {l === 'en' ? 'times' : l === 'ja' ? '枠' : '个时段'}
            </small>
          </button>
        ))}
      </div>
      <div
        className={`visit-time-picker ${compact ? 'compact' : ''}`}
        role="group"
        aria-label={vt(l, 'selectTime')}
      >
        {visibleVisitTimes(times, start, expanded, limit).map((slot) => (
          <button
            type="button"
            key={slot}
            aria-pressed={start === slot}
            onClick={() => onStart(slot)}
          >
            {format(slot, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
          </button>
        ))}
      </div>
      {times.length > limit && (
        <button type="button" className="show-times" onClick={() => setExpanded((n) => !n)}>
          {vt(l, expanded ? 'fewerTimes' : 'moreTimes')}
        </button>
      )}
    </>
  );
}
