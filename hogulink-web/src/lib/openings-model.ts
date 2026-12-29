import { japanDate, openingDays, type OpeningState } from '@hogulink/contracts';

const step = 30 * 60_000;
/** Start times half an hour apart form one range; `from` equals `to` for a single start. */
export type OpeningRange = { from: number; to: number };
export function openingRanges(slots: readonly number[]): OpeningRange[] {
  const ranges: OpeningRange[] = [];
  for (const slot of [...slots].sort((a, b) => a - b)) {
    const last = ranges.at(-1);
    if (last && slot - last.to <= step) last.to = slot;
    else ranges.push({ from: slot, to: slot });
  }
  return ranges;
}
/** Seven calendar days in Japan, each with its ranges; a range never crosses midnight. */
export const openingWeek = (now: number, slots: readonly number[]) =>
  openingDays(now).map((date) => ({
    date,
    ranges: openingRanges(slots.filter((slot) => japanDate(slot) === date)),
  }));
/** The marks used on Japanese booking pages; the words are read out instead of the symbols. */
export const openingMark: Record<OpeningState, string> = { OPEN: '○', FEW: '△', NONE: '–' };

const event = 'hogulink-visit-day';
/** The booking panel on the same page opens on this day once a service and an area are chosen. */
export const chooseVisitDay = (date: string) =>
  window.dispatchEvent(new CustomEvent<string>(event, { detail: date }));
export function onVisitDay(take: (date: string) => void) {
  const listen = (e: Event) => take((e as CustomEvent<string>).detail);
  window.addEventListener(event, listen);
  return () => window.removeEventListener(event, listen);
}
