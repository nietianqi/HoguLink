import { openReschedule, type Booking } from '@hogulink/contracts';
import { needsAttention } from './desktop-model';
/** Confirmed orders have no step deadline of their own; a request for another time does. */
const dueAt = (b: Booking) => openReschedule(b)?.respondBy ?? b.deadline;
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
      .filter((b) => {
        const move = openReschedule(b);
        return (
          (b.staffTaskStatus === 'OFFERED' && b.replacementConsent !== 'PENDING') ||
          (!!move?.shopAgreedAt && !move.staffAgreedAt)
        );
      })
      .sort((a, b) => dueAt(a) - dueAt(b)),
    waitingCustomer: live
      .filter(
        (b) =>
          (b.replacementConsent === 'PENDING' && !!b.proposedListingId) ||
          (b.status === 'AWAITING_COMPLETION' && b.completion?.status === 'PENDING'),
      )
      .sort(
        (a, b) => (a.replacementDeadline ?? a.deadline) - (b.replacementDeadline ?? b.deadline),
      ),
  };
}
