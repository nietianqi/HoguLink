import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { advanceVisit, advanceTo, bookable, fixtureCall } from './qa-clock.mjs';
const base = process.env.SMOKE_API_ORIGIN,
  origin = process.env.SMOKE_ORIGIN || 'http://127.0.0.1:3000';
let checks = 0;
const check = (value, note) => {
  assert.ok(value, note);
  checks++;
};
const call = async (cookie, path, body, status = 200, key = randomUUID()) => {
  const r = await fixtureCall(cookie, path, body, status, key);
  checks++;
  return r;
};
async function login(role, extra = {}) {
  const r = await fetch(`${base}/v1/auth/demo`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ role, ...extra }),
  });
  assert.equal(r.status, 200);
  checks++;
  return r.headers.get('set-cookie').split(';')[0];
}
const c = await login('CUSTOMER'),
  s = await login('STAFF', { staffId: 'staff-aoi' }),
  otherStaff = await login('STAFF', { staffId: 'staff-mio' }),
  m = await login('MERCHANT'),
  otherShop = await login('MERCHANT', { storeId: 'store-mori' }),
  a = await login('ADMIN');
const note = 'Reviewed service times and the customer report with original order facts.';
async function book(depart = true) {
  const q = await call(
      c,
      'quotes',
      {
        listingId: 'listing-aoi',
        offeringId: 'store-nagi-60',
        bookingMode: 'SCHEDULED',
        nominationType: 'NOMINATED',
        startAt: bookable(Date.now() + 180 * 60000),
        area: 'shinjuku',
      },
      201,
    ),
    h = await call(c, 'booking-holds', { quoteId: q.id }, 201),
    p = await call(c, 'payments/demo-authorizations', { holdId: h.id, challengePassed: true });
  let b = await call(
    c,
    'bookings',
    {
      quoteId: q.id,
      holdId: h.id,
      paymentId: p.id,
      termsAccepted: true,
      policyVersion: q.cancellationPolicy.version,
      address: {
        name: 'Isolated completion QA',
        area: 'shinjuku',
        type: 'HOTEL',
        detail: 'Private completion fixture',
        hotelName: 'QA Hotel',
        room: 'QA-01',
        hotelPermission: true,
      },
    },
    201,
  );
  // Completion checks can advance across the shop's JST automatic-acceptance window.
  // Follow the actual manual decision when required, before asking the therapist to confirm.
  if (b.status === 'REQUESTED')
    b = await call(m, `merchant/bookings/${b.id}/accept`, { version: b.version });
  b = await call(s, `staff/tasks/${b.id}/ack`, { version: b.version });
  if (!depart) return b;
  for (const event of ['EN_ROUTE', 'ARRIVED']) {
    await advanceVisit(b, event);
    // Moving the clock can run the booking's scheduled pre-authorization; use its new version.
    b = await call(s, `bookings/${b.id}`);
    b = await call(s, `staff/tasks/${b.id}/events`, { version: b.version, event });
  }
  return b;
}
const action = (actor, b, action, extra = {}, status = 200, key = randomUUID()) =>
  call(actor, `bookings/${b.id}/completion`, { version: b.version, action, ...extra }, status, key);
async function start(b) {
  await advanceVisit(b, 'START');
  // Moving the clock can run the booking's scheduled pre-authorization; use its new version.
  b = await call(s, `bookings/${b.id}`);
  return call(s, `staff/tasks/${b.id}/events`, { version: b.version, event: 'START' });
}
async function request(b) {
  await advanceVisit(b, 'COMPLETE');
  // Moving the clock can run the booking's scheduled pre-authorization; use its new version.
  b = await call(s, `bookings/${b.id}`);
  return call(s, `staff/tasks/${b.id}/events`, { version: b.version, event: 'COMPLETE' });
}
let b = await book();
await call('', `bookings/${b.id}/completion`, undefined, 401);
for (const cookie of [otherStaff, otherShop])
  await call(cookie, `bookings/${b.id}/completion`, undefined, 404);
await call(s, `staff/tasks/${b.id}/events`, { version: b.version, event: 'START' }, 409);
b = await start(b);
await call(
  s,
  `staff/tasks/${b.id}/events`,
  { version: b.version, event: 'COMPLETE', completedAt: b.quote.endAt },
  409,
);
await action(c, b, 'CONFIRM', { expectedAmount: b.quote.total }, 409);
for (const actor of [c, m])
  await call(
    actor,
    `${actor === c ? 'customer' : 'merchant'}/bookings/${b.id}/cancel`,
    { version: b.version },
    409,
  );
check((await call(c, `bookings/${b.id}`)).capturedAmount === 0, 'No early capture');
b = await request(b);
check(
  b.status === 'AWAITING_COMPLETION' &&
    !('capturedAmount' in b) &&
    !b.address &&
    (await call(c, `bookings/${b.id}`)).capturedAmount === 0,
  'Staff request is not completion or capture, and hides address',
);
for (const actor of [s, m, a])
  await action(actor, b, 'CONFIRM', { expectedAmount: b.quote.total }, 403);
await action(c, b, 'CONFIRM', { expectedAmount: b.quote.total - 1 }, 409);
await call(
  c,
  `bookings/${b.id}/completion`,
  { version: b.version, action: 'CONFIRM', expectedAmount: b.quote.total, completedAt: Date.now() },
  422,
);
const privateCustomerNote =
  'PRIVATE_CUSTOMER_COMPLETION_NOTE Please review the original service before capture.';
b = await action(c, b, 'DISPUTE', { note: privateCustomerNote });
for (const actor of [s, a])
  check(
    !JSON.stringify(await call(actor, `bookings/${b.id}/completion`)).includes(privateCustomerNote),
    'Completion metadata hides customer report text from staff and order readers',
  );
for (const actor of [c, m])
  check(
    JSON.stringify(await call(actor, `bookings/${b.id}/completion`)).includes(privateCustomerNote),
    'Customer and original shop can review their shared service issue',
  );
check(
  b.completion.status === 'DISPUTED' && b.capturedAmount === 0 && !!b.completion.ticketId,
  'Dispute holds payment and creates case',
);
check(
  (await call(a, 'admin/order-monitor')).alerts.some(
    (x) => x.kind === 'COMPLETION_REVIEW' && x.bookingId === b.id,
  ),
  'Platform monitor sees completion exception',
);
await action(c, b, 'CONFIRM', { expectedAmount: b.quote.total }, 409);
b = await action(m, b, 'REVIEW', { note });
check(b.capturedAmount === 0, 'Shop review cannot capture');
const payload = { version: b.version, action: 'CONFIRM', expectedAmount: b.quote.total },
  retry = randomUUID();
const copies = await Promise.all([
  call(c, `bookings/${b.id}/completion`, payload, 200, retry),
  call(c, `bookings/${b.id}/completion`, payload, 200, retry),
]);
b = copies[0];
check(
  copies.every((x) => x.status === 'COMPLETED') && b.capturedAmount === b.quote.total,
  'Customer confirmation is atomic and idempotent',
);
await call(
  c,
  `bookings/${b.id}/completion`,
  { ...payload, expectedAmount: b.quote.total - 1 },
  409,
  retry,
);
const billing = await call(m, 'merchant/billing');
check(
  billing.rows.filter((x) => x.bookingId === b.id && x.kind === 'CAPTURE').length === 1,
  'One captured ledger row',
);
let short = await start(await book());
short = await action(s, short, 'EXCEPTION', {
  note: 'The customer requested early termination after service started.',
});
await advanceTo(short.completion.eligibleAt + 1000);
await action(m, short, 'REVIEW', { note }, 409);
await action(c, short, 'CONFIRM', { expectedAmount: short.quote.total }, 409);
short = await action(m, short, 'VOID', { note });
check(
  short.status === 'CANCELLED' && short.paymentStatus === 'VOIDED' && short.capturedAmount === 0,
  'Early-ended visit closes without charge',
);
let silent = await request(await start(await book()));
await advanceTo(silent.completion.confirmBy - 60000);
silent = await call(c, `bookings/${silent.id}`);
check(
  silent.completion.status === 'PENDING' && silent.capturedAmount === 0,
  'Nothing is captured inside the confirmation window',
);
await advanceTo(silent.completion.confirmBy + 1000);
silent = await call(c, `bookings/${silent.id}`);
check(
  silent.status === 'COMPLETED' &&
    silent.completion.autoConfirmed === true &&
    silent.capturedAmount === silent.quote.total,
  'Silence for 72 hours confirms an undisputed visit and captures once',
);
await action(c, silent, 'CONFIRM', { expectedAmount: silent.quote.total }, 409);
let overdue = await request(await start(await book()));
overdue = await action(c, overdue, 'DISPUTE', { note });
overdue = await action(m, overdue, 'REVIEW', { note });
await advanceTo(overdue.completion.confirmBy + 1000);
overdue = await call(c, `bookings/${overdue.id}`);
check(
  overdue.completion.status === 'TIMED_OUT' && overdue.capturedAmount === 0,
  'A reviewed dispute is never captured by silence',
);
await action(c, overdue, 'CONFIRM', { expectedAmount: overdue.quote.total }, 409);
overdue = await action(m, overdue, 'REVIEW', { note });
overdue = await action(c, overdue, 'CONFIRM', { expectedAmount: overdue.quote.total });
check(overdue.status === 'COMPLETED', 'Reviewed timeout can be explicitly confirmed');
let expired = await request(await start(await book()));
await advanceTo(Date.now() + 8 * 86400000);
expired = await call(c, `bookings/${expired.id}`);
check(
  expired.completion.status === 'PAYMENT_REVIEW' &&
    expired.paymentStatus === 'AUTH_EXPIRED' &&
    expired.capturedAmount === 0,
  'Expired guarantee cannot be charged',
);
expired = await action(c, expired, 'REAUTHORIZE', { expectedAmount: expired.quote.total });
check(
  expired.capturedAmount === 0 && expired.completion.status === 'TIMED_OUT',
  'Renewal captures nothing and preserves overdue review',
);
await action(c, expired, 'CONFIRM', { expectedAmount: expired.quote.total }, 409);
expired = await action(m, expired, 'REVIEW', { note });
expired = await action(c, expired, 'CONFIRM', { expectedAmount: expired.quote.total });
check(
  expired.status === 'COMPLETED',
  'Renewed and reviewed visit can complete with customer confirmation',
);
// Adding time: the shop prices it, the customer agrees, the therapist answers, one charge follows.
const priced = await fetch(`${base}/v1/merchant/booking-rules`, {
  method: 'PUT',
  headers: { Origin: origin, Cookie: m, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    version: 0,
    nominationFee: 500,
    templateId: 'FLEXIBLE_2H',
    extensionRate: 3600,
  }),
});
check(priced.status === 200, 'The shop offers extra time at its own price');
const extend = (actor, b, body, status = 200) =>
  call(actor, `bookings/${b.id}/extension`, { version: b.version, ...body }, status);
let longer = await start(await book());
const before = longer.quote;
for (const cookie of [otherStaff, otherShop])
  await call(cookie, `bookings/${longer.id}/extension`, undefined, 404);
const offered = await call(c, `bookings/${longer.id}/extension`);
check(
  offered.options.map((x) => `${x.minutes}:${x.fee}:${x.available}`).join() ===
    '30:3600:true,60:7200:true',
  'Lengths and amounts are shown before asking',
);
const ask = { action: 'REQUEST', minutes: 30, expectedFee: 3600 };
await extend(s, longer, ask, 403);
await extend(c, longer, { ...ask, expectedFee: 100 }, 409);
longer = await extend(c, longer, ask);
check(longer.quote.total === before.total, 'Asking alone adds nothing');
await extend(c, longer, { action: 'ACCEPT' }, 403);
longer = await extend(s, longer, { action: 'ACCEPT' });
check(
  longer.quote.total === before.total + 3600 && longer.quote.endAt === before.endAt + 30 * 60000,
  'Acceptance changes the amount and end time together',
);
await extend(s, longer, { action: 'ACCEPT' }, 409);
longer = await request(longer);
longer = await call(c, `bookings/${longer.id}`);
longer = await action(c, longer, 'CONFIRM', { expectedAmount: before.total + 3600 });
check(longer.capturedAmount === before.total + 3600, 'Added time is captured once with the order');
// Another time: the customer asks, both sides agree, and nothing changes before that.
let moved = await call(c, `bookings/${(await book(false)).id}`);
const original = moved.quote;
const reschedule = (actor, b, body, status = 200) =>
  call(actor, `bookings/${b.id}/reschedule`, { version: b.version, ...body }, status);
for (const [cookie, status] of [
  [otherStaff, 403],
  [otherShop, 404],
  [s, 403],
])
  await call(cookie, `bookings/${moved.id}/reschedule`, undefined, status);
const times = await call(c, `bookings/${moved.id}/reschedule`);
const slot = times.slots.find((x) => x.startAt >= original.startAt + 24 * 3600000);
check(
  !times.blocked && !!slot && times.slots.every((x) => x.startAt !== original.startAt),
  'Open times are listed without the current one',
);
const wish = {
  action: 'REQUEST',
  startAt: slot.startAt,
  expectedTotal: slot.total,
  expectedFee: times.currentFee,
};
await reschedule(m, moved, wish, 403);
await reschedule(c, moved, { ...wish, expectedTotal: slot.total - 1 }, 409);
const asked = await reschedule(c, moved, wish);
await reschedule(c, moved, wish, 409);
check(
  (await call(c, `bookings/${moved.id}`)).reschedules.length === 1,
  'Sending the same request twice counts once',
);
for (const cookie of [otherStaff, otherShop])
  await reschedule(cookie, asked, { action: 'ACCEPT' }, 404);
check(asked.quote.startAt === original.startAt, 'Asking alone moves nothing');
const news = (await call(c, 'customer/inbox')).items.find((x) => x.targetId === moved.id);
check(news?.move === 'PENDING', 'The inbox names the pending request');
moved = await reschedule(m, asked, { action: 'ACCEPT' });
check(moved.quote.startAt === original.startAt, 'One answer is not enough');
await reschedule(s, asked, { action: 'ACCEPT' }, 409);
moved = await reschedule(s, await call(s, `bookings/${moved.id}`), { action: 'ACCEPT' });
check(
  !JSON.stringify(moved).includes('retainedFee') && !('retainedCancellationFee' in moved),
  'The therapist does not see the customer’s cancellation terms',
);
moved = await call(c, `bookings/${moved.id}`);
check(
  moved.quote.startAt === slot.startAt &&
    moved.quote.endAt === slot.endAt &&
    moved.quote.total === slot.total &&
    moved.status === 'CONFIRMED',
  'Both answers change time and amount together',
);
check(
  (await call(c, 'customer/inbox')).items.find((x) => x.targetId === moved.id)?.move === 'ACCEPTED',
  'The inbox names the outcome',
);
const cost = await call(c, `bookings/${moved.id}/cancellation-preview`);
check(cost.fee >= times.currentFee, 'A fee already due is kept after the move');
// The shop may suggest a time too; then the customer decides and never pays more.
const offers = await call(m, `bookings/${moved.id}/reschedule`);
const offer = offers.slots.find((x) => x.startAt >= moved.quote.startAt + 24 * 3600000);
check(
  !offers.blocked && !!offer && offers.slots.every((x) => x.total <= moved.quote.total),
  'No time the shop can suggest costs the customer more',
);
const suggestion = {
  action: 'PROPOSE',
  startAt: offer.startAt,
  expectedTotal: offer.total,
  reason: 'The therapist has training that afternoon.',
};
await reschedule(c, moved, suggestion, 403);
await reschedule(m, moved, { ...suggestion, reason: '' }, 422);
let suggested = await reschedule(m, moved, suggestion);
check(suggested.quote.startAt === moved.quote.startAt, 'A suggestion alone moves nothing');
const hint = (await call(c, 'customer/inbox')).items.find((x) => x.targetId === moved.id);
check(hint?.move === 'PENDING' && hint.moveByShop, 'The inbox says that the shop is asking');
await reschedule(m, suggested, { action: 'ACCEPT' }, 403);
suggested = await reschedule(c, suggested, { action: 'DECLINE' });
check(suggested.quote.startAt === moved.quote.startAt, 'Declining keeps the booked time');
await reschedule(c, suggested, { action: 'KEEP' }, 403);
suggested = await reschedule(m, suggested, { action: 'KEEP' });
check(suggested.reschedules.at(-1).keptAt, 'The shop confirms the original time');
check(
  (await call(c, 'customer/inbox')).items.find((x) => x.targetId === moved.id)?.moveKept,
  'The customer hears that the original time stands',
);
await reschedule(m, suggested, { action: 'KEEP' }, 409);
suggested = await reschedule(m, suggested, suggestion);
suggested = await reschedule(s, await call(s, `bookings/${moved.id}`), { action: 'ACCEPT' });
suggested = await reschedule(c, await call(c, `bookings/${moved.id}`), { action: 'ACCEPT' });
check(
  suggested.quote.startAt === offer.startAt && suggested.quote.total === offer.total,
  'The visit moves once the customer and the therapist agree',
);
check(
  (suggested.retainedCancellationFee ?? 0) === (moved.retainedCancellationFee ?? 0),
  'A change the shop asked for keeps no new fee',
);
console.log(
  `Completion HTTP smoke passed: ${checks} checks. Timing, consent, disputes, 72-hour acceptance, timeout, reauthorization, added time, a changed start and single capture verified in memory.`,
);
