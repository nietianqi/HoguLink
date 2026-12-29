import { z } from 'zod';
import {
  RESCHEDULE_RULES,
  openReschedule,
  rescheduleRemaining,
  rescheduleStage,
  type Actor,
  type Booking,
  type Quote,
  type VisitReschedule,
} from '@hogulink/contracts';
import type { Records } from './repository.js';
import { voidAddition } from './extension.js';

const minute = 60_000;
const version = z.number().int().positive();
/** What one side writes to the other about a time. */
const words = z.string().trim().min(3).max(300);
export const rescheduleInput = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('REQUEST'),
      version,
      startAt: z.number().int().positive(),
      /** The new total the customer saw and agreed to. */
      expectedTotal: z.number().int().nonnegative(),
      /** The cancellation fee the customer was told stays on the order. */
      expectedFee: z.number().int().nonnegative(),
    })
    .strict(),
  z
    .object({
      action: z.literal('PROPOSE'),
      version,
      startAt: z.number().int().positive(),
      /** The total the shop saw; it is never above what the customer already agreed to pay. */
      expectedTotal: z.number().int().nonnegative(),
      reason: words,
    })
    .strict(),
  z.object({ action: z.literal('WITHDRAW'), version }).strict(),
  z.object({ action: z.literal('ACCEPT'), version }).strict(),
  /** The shop's suggestion led nowhere and it can serve at the original time after all. */
  z.object({ action: z.literal('KEEP'), version }).strict(),
  /** Only a customer may turn a suggestion down without saying why. */
  z.object({ action: z.literal('DECLINE'), version, note: words.optional() }).strict(),
]);

/** Why this order cannot take a new request, before looking at any particular time. */
export function rescheduleBlock(b: Booking, now: number, by: 'CUSTOMER' | 'MERCHANT' = 'CUSTOMER') {
  if (!rescheduleStage(b)) return 'STATE' as const;
  if (openReschedule(b)) return 'PENDING' as const;
  if (b.quote.startAt - now < RESCHEDULE_RULES.leadMinutes * minute) return 'TOO_LATE' as const;
  if (rescheduleRemaining(b, by) < 1) return 'LIMIT' as const;
  return undefined;
}
/** Everyone answers before the therapist could leave for whichever start comes first. */
export function rescheduleRespondBy(startAt: number, nextStartAt: number, now: number) {
  const earlier = Math.min(startAt, nextStartAt);
  const window =
    earlier - now > 24 * 60 * minute
      ? RESCHEDULE_RULES.respondMinutes
      : RESCHEDULE_RULES.sameDayRespondMinutes;
  return Math.min(
    now + window * minute,
    earlier - RESCHEDULE_RULES.respondBeforeStartMinutes * minute,
  );
}

type Range = { startAt: number; endAt: number };
/**
 * The part of the new time the order does not hold yet. Both ranges have the same length, so
 * one piece is left; registering only that keeps the shared calendar free of overlaps.
 */
export function rescheduleStretch(held: Range, next: Range): Range {
  if (next.startAt >= held.endAt || next.endAt <= held.startAt) return next;
  return next.startAt > held.startAt
    ? { startAt: held.endAt, endAt: next.endAt }
    : { startAt: next.startAt, endAt: held.startAt };
}

/** When the cancellation fee next rises under the policy frozen on the order. */
export function nextCancellationFee(quote: Quote, currentFee: number, now: number) {
  const policy = quote.cancellationPolicy;
  const tiers = policy.scheduledTiers ?? [
    { withinMinutes: policy.freeBeforeMinutes, feeBps: policy.lateFeeBps },
  ];
  return (
    tiers
      .map((tier) => ({
        at: quote.startAt - tier.withinMinutes * minute,
        amount: Math.floor(((quote.total - quote.transportFee) * tier.feeBps) / 10000),
      }))
      // A fee that starts once asking is no longer possible would only mislead.
      .filter(
        (next) =>
          next.at > now &&
          next.at < quote.startAt - RESCHEDULE_RULES.leadMinutes * minute &&
          next.amount > currentFee,
      )
      .sort((a, b) => a.at - b.at)[0]
  );
}

export async function releaseReschedule(tx: Records, b: Booking) {
  await tx.releaseInterval(`reschedule:${b.id}`);
  await tx.releaseInterval(`resource:reschedule:${b.id}`);
}
/** Ends an open request without moving the visit; its time and extra authorization are released. */
export async function closeReschedule(
  tx: Records,
  b: Booking,
  status: Exclude<VisitReschedule['status'], 'PENDING' | 'ACCEPTED'>,
  now: number,
) {
  const open = openReschedule(b);
  if (!open) return;
  open.status = status;
  open.respondedAt = now;
  await releaseReschedule(tx, b);
  await voidAddition(tx, b, open.id);
}

/** A therapist's reason stays with the shop; the customer only learns the time did not suit. */
export function rescheduleHistory(b: Booking, actor: Actor) {
  if (!['CUSTOMER', 'ADMIN'].includes(actor.role)) return b.reschedules;
  return b.reschedules?.map((x) =>
    x.declinedBy === 'STAFF' ? { ...x, declinedBy: undefined, note: undefined } : x,
  );
}
