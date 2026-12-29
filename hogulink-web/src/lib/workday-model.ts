import {
  openReschedule,
  rescheduleAwaits,
  unsettledProposal,
  type Booking,
} from '@hogulink/contracts';
import { needsAttention } from './desktop-model';
/** Confirmed orders have no step deadline of their own; a request for another time does. */
const dueAt = (b: Booking) =>
  openReschedule(b)?.respondBy ?? (unsettledProposal(b) ? b.quote.startAt : b.deadline);
/** An answer to a new time that is still missing from someone other than the shop. */
const awaits = (b: Booking, who: 'CUSTOMER' | 'STAFF') => {
  const move = openReschedule(b);
  return !!move?.shopAgreedAt && rescheduleAwaits(move).includes(who);
};
export function merchantWorkday(bookings: Booking[], now = Date.now()) {
  const live = bookings.filter(
    (b) => !['COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'].includes(b.status),
  );
  return {
    attention: live
      .filter(
        (b) =>
          (needsAttention(b, 'MERCHANT') ||
            (['EN_ROUTE', 'ARRIVED', 'IN_SERVICE'].includes(b.status) && b.quote.endAt <= now)) &&
          !(b.replacementConsent === 'PENDING' && b.proposedListingId),
      )
      .sort((a, b) => dueAt(a) - dueAt(b) || a.quote.startAt - b.quote.startAt),
    waitingStaff: live
      .filter(
        (b) =>
          (b.staffTaskStatus === 'OFFERED' && b.replacementConsent !== 'PENDING') ||
          awaits(b, 'STAFF'),
      )
      .sort((a, b) => dueAt(a) - dueAt(b)),
    waitingCustomer: live
      .filter(
        (b) =>
          (b.replacementConsent === 'PENDING' && !!b.proposedListingId) ||
          (b.status === 'AWAITING_COMPLETION' && b.completion?.status === 'PENDING') ||
          awaits(b, 'CUSTOMER'),
      )
      .sort((a, b) => (a.replacementDeadline ?? dueAt(a)) - (b.replacementDeadline ?? dueAt(b))),
  };
}
