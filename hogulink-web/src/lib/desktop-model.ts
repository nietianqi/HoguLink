import { effectiveServicePrice, unsettledProposal } from '@hogulink/contracts';
import type { Booking, Listing, Offering, Role } from '@hogulink/contracts';
import { rescheduleToAnswer } from './reschedule-model';

export function japanDay(time: number): string {
  return new Date(time + 9 * 3600_000).toISOString().slice(0, 10);
}
export function matchingOffering(
  listing: Listing,
  offerings: Offering[],
  duration: number,
  /** Travel fee for the chosen area, so the cheapest menu is chosen at the price shown. */
  transportFee = (o: Offering) => o.transportFee,
) {
  return offerings
    .filter((o) => listing.offeringIds.includes(o.id) && o.durationMinutes === duration)
    .sort(
      (a, b) =>
        effectiveServicePrice(a, Date.now()).price +
        transportFee(a) -
        effectiveServicePrice(b, Date.now()).price -
        transportFee(b),
    )[0];
}
/** Nominated total at the price charged now (a live shop promotion is applied). */
export const nominatedTotal = (
  offering: Offering,
  fee = 500,
  now = Date.now(),
  transportFee = offering.transportFee,
) => effectiveServicePrice(offering, now).price + transportFee + fee;
export function needsAttention(b: Booking, role: Role): boolean {
  if (['COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'].includes(b.status)) return false;
  if (rescheduleToAnswer(b, role)) return true;
  if (role === 'CUSTOMER')
    return (
      b.status === 'AWAITING_COMPLETION' ||
      (b.replacementConsent === 'PENDING' && !!b.proposedListingId)
    );
  if (role === 'STAFF')
    return (
      ['ACCEPTED', 'CONFIRMED'].includes(b.status) &&
      b.staffTaskStatus === 'OFFERED' &&
      b.replacementConsent !== 'PENDING'
    );
  return (
    b.status === 'REQUESTED' ||
    !!unsettledProposal(b) ||
    (b.replacementConsent === 'PENDING' && !b.proposedListingId) ||
    (b.status === 'AWAITING_COMPLETION' && b.completion?.status !== 'PENDING') ||
    b.noShow?.status === 'REPORTED' ||
    (b.status === 'ACCEPTED' && !b.assignedStaffId) ||
    ['DECLINED', 'WITHDRAWN', 'EXPIRED'].includes(b.staffTaskStatus)
  );
}
export type BookingFilter = 'all' | 'attention' | 'active' | 'review' | 'completed' | 'closed';
export function filterBookings(
  bookings: Booking[],
  options: {
    role: Role;
    status: BookingFilter;
    search: string;
    period: string;
    now?: number;
    reviewBookingIds?: readonly string[];
    describe: (b: Booking) => string;
  },
) {
  const now = options.now ?? Date.now();
  const search = options.search.trim().toLocaleLowerCase();
  return bookings
    .filter((b) => {
      const closed = ['CANCELLED', 'EXPIRED', 'REJECTED'].includes(b.status);
      if (options.status === 'attention' && !needsAttention(b, options.role)) return false;
      if (options.status === 'active' && (closed || b.status === 'COMPLETED')) return false;
      if (
        options.role === 'MERCHANT' &&
        options.status === 'active' &&
        ['REQUESTED', 'ACCEPTED'].includes(b.status)
      )
        return false;
      if (options.status === 'completed' && b.status !== 'COMPLETED') return false;
      if (
        options.status === 'review' &&
        (options.role !== 'CUSTOMER' ||
          b.status !== 'COMPLETED' ||
          !options.reviewBookingIds?.includes(b.id))
      )
        return false;
      if (options.status === 'closed' && !closed) return false;
      if (options.period === 'today' && japanDay(b.quote.startAt) !== japanDay(now)) return false;
      if (
        options.period === 'upcoming' &&
        (b.quote.startAt < now || closed || b.status === 'COMPLETED')
      )
        return false;
      return !search || `${b.id} ${options.describe(b)}`.toLocaleLowerCase().includes(search);
    })
    .sort(
      (a, b) =>
        Number(needsAttention(b, options.role)) - Number(needsAttention(a, options.role)) ||
        b.createdAt - a.createdAt,
    );
}
// Protect spreadsheet consumers from formula injection in exported labels.
export function csvCell(value: string | number) {
  const text = String(value);
  return `"${(typeof value === 'string' && /^[\s]*[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""')}"`;
}
