import {
  openReschedule,
  rescheduleAwaits,
  rescheduleRemaining,
  rescheduleStage,
  type Booking,
  type CancellationPolicy,
  type Role,
} from '@hogulink/contracts';

/** The request this role still has to answer, if any. */
export function rescheduleToAnswer(b: Booking, role: Role) {
  if (!rescheduleStage(b)) return undefined;
  const open = openReschedule(b);
  return open && rescheduleAwaits(open).some((x) => x === role) ? open : undefined;
}
/** Whether this answer is the last one missing, so the visit moves with it. */
export function rescheduleSettles(b: Booking, role: Role) {
  const open = rescheduleToAnswer(b, role);
  if (!open) return false;
  // One person running the shop alone answers for the shop and the therapist at once.
  const own = b.acceptanceMode === 'SOLO' && role !== 'CUSTOMER' ? ['MERCHANT', 'STAFF'] : [role];
  return rescheduleAwaits(open).every((x) => own.includes(x));
}
/** Whether to offer the button; the server still explains anything that changed since. */
export const canAskReschedule = (b: Booking, by: 'CUSTOMER' | 'MERCHANT' = 'CUSTOMER') =>
  rescheduleStage(b) && !openReschedule(b) && rescheduleRemaining(b, by) > 0;
/** Until when a visit at this start can be cancelled free under the terms kept on the order. */
export const freeCancelUntil = (policy: CancellationPolicy, startAt: number) =>
  startAt -
  Math.max(
    0,
    ...(
      policy.scheduledTiers ?? [
        { withinMinutes: policy.freeBeforeMinutes, feeBps: policy.lateFeeBps },
      ]
    )
      .filter((tier) => tier.feeBps > 0)
      .map((tier) => tier.withinMinutes),
  ) *
    60_000;
/** The outcome worth showing on the order: the latest request, once it has ended. */
export function rescheduleOutcome(b: Booking) {
  const last = b.reschedules?.at(-1);
  return last && last.status !== 'PENDING' ? last : undefined;
}
