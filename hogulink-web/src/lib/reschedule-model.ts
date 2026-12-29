import {
  openReschedule,
  rescheduleRemaining,
  rescheduleStage,
  type Booking,
  type Role,
} from '@hogulink/contracts';

/** The request this role still has to answer, if any. */
export function rescheduleToAnswer(b: Booking, role: Role) {
  if (!rescheduleStage(b)) return undefined;
  const open = openReschedule(b);
  if (role === 'MERCHANT') return open && !open.shopAgreedAt ? open : undefined;
  if (role === 'STAFF') return open && !open.staffAgreedAt ? open : undefined;
  return undefined;
}
/** Whether to offer the button; the server still explains anything that changed since. */
export const canAskReschedule = (b: Booking) =>
  rescheduleStage(b) && !openReschedule(b) && rescheduleRemaining(b) > 0;
/** The outcome worth showing on the order: the latest request, once it has ended. */
export function rescheduleOutcome(b: Booking) {
  const last = b.reschedules?.at(-1);
  return last && last.status !== 'PENDING' ? last : undefined;
}
