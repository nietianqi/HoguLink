import { z } from 'zod';
import {
  EXTENSION_RULES,
  fulfillmentMode,
  type Booking,
  type VisitExtension,
} from '@hogulink/contracts';
import type { Records } from './repository.js';
import { serviceEligibleAt } from './completion.js';

const version = z.number().int().positive();
export const extensionInput = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('REQUEST'),
      version,
      minutes: z.number().int().positive(),
      /** The added amount the customer saw and agreed to. */
      expectedFee: z.number().int().positive(),
    })
    .strict(),
  z.object({ action: z.literal('WITHDRAW'), version }).strict(),
  z.object({ action: z.literal('ACCEPT'), version }).strict(),
  z.object({ action: z.literal('DECLINE'), version }).strict(),
]);

/** Extra amounts authorized for one order (added time, a dearer start), beside the first one. */
export type PaymentAddition = {
  id: string;
  amount: number;
  at: number;
  status: 'AUTHORIZED' | 'INCLUDED' | 'VOIDED';
};

export const openExtension = (b: Booking): VisitExtension | undefined =>
  b.extensions?.find((x) => x.status === 'PENDING');

/** Lengths this order may still add, at the price frozen when it was booked. */
export function extensionOptions(b: Booking) {
  const rate = b.quote.extensionRate,
    endsAt = serviceEligibleAt(b);
  if (!rate || endsAt === undefined || fulfillmentMode(b.quote) !== 'HOME_VISIT') return [];
  const left = EXTENSION_RULES.maxMinutes - (b.quote.extensionMinutes ?? 0);
  return EXTENSION_RULES.options
    .filter((minutes) => minutes <= left)
    .map((minutes) => ({
      minutes,
      fee: (rate * minutes) / EXTENSION_RULES.stepMinutes,
      endsAt: endsAt + minutes * 60_000,
    }));
}

/** Ends an unanswered request; its extra authorization is released and nothing is added. */
export async function closeExtension(
  tx: Records,
  b: Booking,
  status: Exclude<VisitExtension['status'], 'PENDING' | 'ACCEPTED'>,
  now: number,
) {
  const open = openExtension(b);
  if (!open) return;
  open.status = status;
  open.respondedAt = now;
  await voidAddition(tx, b, open.id);
}
/** Releases the extra authorization of a request that was not agreed. */
export async function voidAddition(tx: Records, b: Booking, additionId: string) {
  const p = await tx.get<{ id: string; additions?: PaymentAddition[] }>('payments', b.paymentId);
  const added = p?.additions?.find((x) => x.id === additionId);
  if (p && added) {
    added.status = 'VOIDED';
    await tx.put('payments', p);
  }
}
