import type { Booking } from '@hogulink/contracts';

/** A shop's commission is agreed with the platform; it is not part of the customer's order. */
export type CustomerBookingView = Omit<Booking, 'platformFee' | 'captureFeeRateBps'>;
export function customerBookingView(booking: Booking): CustomerBookingView {
  const { platformFee: _fee, captureFeeRateBps: _rate, ...view } = booking;
  return view;
}

/** Covers list, detail, mutations and booking envelopes without changing other roles. */
export function customerResponse(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(customerResponse);
  if (!value || typeof value !== 'object') return value;
  if ('quote' in value && 'staffTaskStatus' in value && 'merchantAcceptance' in value)
    return customerBookingView(value as Booking);
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, customerResponse(item)]),
  );
}
