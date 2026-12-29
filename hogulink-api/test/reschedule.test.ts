import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Actor, Booking, Hold, Listing, Quote, Store } from '@hogulink/contracts';
import type { Engine } from '../src/engine.js';
import { staffBookingView } from '../src/staff-response.js';
import { rescheduleRespondBy, rescheduleStretch } from '../src/reschedule.js';
import { finishVisit } from './helpers/visit-fixture.js';
import { admin, booking, customer, fixture, shop, staff } from './helpers/experience-fixture.js';

const code = (value: string) => (e: unknown) => (e as { code?: string }).code === value;
const minute = 60_000,
  hour = 60 * minute,
  day = 24 * hour;
/** The fixture clock starts at 09:00 JST; times below are hours after that. */
const at = (e: Engine, hours: number) => e.now() + hours * hour;
async function rules(e: Engine, input: Record<string, unknown> = {}) {
  const store = (await e.repo.read((tx) => tx.get<Store>('stores', 'store-nagi')))!;
  return e.merchant.bookingRules(shop, {
    version: store.bookingRules?.version ?? 0,
    nominationFee: 500,
    templateId: 'STANDARD_24H',
    ...input,
  });
}
/** Evening visits (19:00-22:00 JST) cost more in these tests. */
const evening = (amount: number) => [{ startMinute: 19 * 60, endMinute: 22 * 60, amount }];
async function confirmed(e: Engine, startAt = at(e, 30), actor = customer) {
  const b = await booking(e, { startAt, actor });
  await e.ack(staff, b.id, b.version);
  return e.booking(actor, b.id);
}
async function ask(e: Engine, b: Booking, startAt: number, input: Record<string, unknown> = {}) {
  const view = await e.rescheduleView(customer, b.id);
  const store = (await e.repo.read((tx) => tx.get<Store>('stores', 'store-nagi')))!;
  const jst = new Date(startAt + 9 * hour).getUTCHours() * 60;
  const band = store.bookingRules?.timeSurcharges?.find(
    (x) => jst >= x.startMinute && jst < x.endMinute,
  );
  return e.rescheduleAction(customer, b.id, {
    version: b.version,
    action: 'REQUEST',
    startAt,
    expectedTotal: b.quote.total - (b.quote.timeSurcharge ?? 0) + (band?.amount ?? 0),
    expectedFee: view.currentFee,
    ...input,
  });
}
const act = (e: Engine, actor: Actor, b: Booking, action: string, note?: string) =>
  e.rescheduleAction(actor, b.id, { version: b.version, action, ...(note ? { note } : {}) });
/** Both sides agree, and the customer's view of the result is returned. */
async function move(e: Engine, b: Booking, startAt: number) {
  await act(e, staff, await act(e, shop, await ask(e, b, startAt), 'ACCEPT'), 'ACCEPT');
  return e.booking(customer, b.id);
}
const get = <T>(e: Engine, kind: string, id: string) =>
  e.repo.read((tx) => tx.get<T>(kind, id)) as Promise<T>;
const taken = (e: Engine, from: number, to: number, staffId = 'staff-aoi') =>
  e.repo.transaction((tx) => tx.conflicts(staffId, from, to, 'none'));
const patch = (e: Engine, kind: string, id: string, change: Record<string, unknown>) =>
  e.repo.transaction(async (tx) => tx.put(kind, { ...(await tx.get<any>(kind, id)), ...change }));

test('a visit moves only after the shop and the therapist agree; time, total and calendar change together', async () =>
  fixture(async (e) => {
    await rules(e, { timeSurcharges: evening(1000) });
    const original = await confirmed(e),
      from = original.quote,
      target = at(e, 35); // 20:00 JST the next day
    const authorized = (await get<any>(e, 'payments', original.paymentId)).amount;
    let b = await ask(e, original, target);
    const request = b.reschedules![0];
    assert.equal(request.status, 'PENDING');
    assert.equal(request.total, from.total + 1000);
    assert.equal(b.quote.startAt, from.startAt);
    assert.equal(b.quote.total, from.total);
    assert.equal(b.paymentStatus, 'AUTHORIZED');
    // Neither time can be sold to somebody else while the answer is open.
    for (const start of [from.startAt, target])
      await assert.rejects(
        booking(e, { startAt: start, actor: { ...customer, id: 'someone-else' } }),
        code('SLOT_CONFLICT'),
      );
    b = await act(e, shop, b, 'ACCEPT');
    assert.equal(b.quote.startAt, from.startAt);
    assert.equal(b.reschedules![0].status, 'PENDING');
    assert.ok(b.reschedules![0].shopAgreedAt);
    await assert.rejects(act(e, shop, b, 'ACCEPT'), code('INVALID_STATE'));
    assert.ok(await taken(e, target, target + minute));
    await act(e, staff, b, 'ACCEPT');
    b = await e.booking(customer, b.id);
    assert.equal(b.status, 'CONFIRMED');
    assert.equal(b.quote.startAt, target);
    assert.equal(b.quote.endAt - b.quote.startAt, from.endAt - from.startAt);
    assert.equal(b.quote.timeSurcharge, 1000);
    assert.equal(b.quote.total, from.total + 1000);
    assert.equal(b.retainedCancellationFee, undefined);
    assert.equal((await get<Quote>(e, 'quotes', from.id)).startAt, target);
    assert.equal((await get<Hold>(e, 'holds', b.holdId)).expiresAt, b.quote.endAt + 30 * minute);
    const p = await get<any>(e, 'payments', b.paymentId);
    assert.equal(p.amount, authorized + 1000);
    assert.deepEqual(
      p.additions.map((x: any) => [x.amount, x.status]),
      [[1000, 'INCLUDED']],
    );
    assert.equal(await taken(e, from.startAt - 30 * minute, from.endAt + 30 * minute), false);
    assert.ok(await taken(e, target - 30 * minute, target - 29 * minute));
    // The order's old time can be booked again.
    await booking(e, { startAt: from.startAt, actor: { ...customer, id: 'someone-else' } });
    b = await finishVisit(e, b, staff, customer);
    assert.equal(b.capturedAmount, from.total + 1000);
  }));

test('the therapist may answer first, and one answer is enough in a SOLO shop', async () =>
  fixture(async (e) => {
    let b = await ask(e, await confirmed(e), at(e, 50));
    b = await act(e, staff, b, 'ACCEPT');
    assert.equal(b.reschedules![0].status, 'PENDING');
    b = await act(e, shop, b, 'ACCEPT');
    assert.equal(b.reschedules![0].status, 'ACCEPTED');
    assert.equal(b.quote.startAt, at(e, 50));

    const owner: Actor = { ...shop, id: 'solo-owner', storeId: 'store-sora' };
    let solo = await booking(e, {
      listingId: 'listing-haru',
      offeringId: 'store-sora-60',
      startAt: at(e, 30),
    });
    await e.accept(owner, solo.id, solo.version);
    solo = await e.booking(customer, solo.id);
    solo = await e.rescheduleAction(customer, solo.id, {
      version: solo.version,
      action: 'REQUEST',
      startAt: at(e, 54),
      expectedTotal: solo.quote.total,
      expectedFee: 0,
    });
    solo = await act(e, owner, solo, 'ACCEPT');
    assert.equal(solo.reschedules![0].status, 'ACCEPTED');
    assert.ok(solo.reschedules![0].staffAgreedAt && solo.reschedules![0].shopAgreedAt);
    assert.equal(solo.quote.startAt, at(e, 54));
  }));

test('a declined, withdrawn, unanswered or overtaken request leaves the booking as it was', async () =>
  fixture(async (e, clock) => {
    await rules(e, { timeSurcharges: evening(1000) });
    let b = await confirmed(e, at(e, 54));
    const before = b.quote,
      target = at(e, 59),
      authorized = (await get<any>(e, 'payments', b.paymentId)).amount;
    const unchanged = async () => {
      const now = await e.booking(customer, b.id);
      assert.deepEqual(now.quote, before);
      assert.equal(await taken(e, target - 30 * minute, target + 90 * minute), false);
      assert.ok(await taken(e, before.startAt, before.endAt));
      const p = await get<any>(e, 'payments', b.paymentId);
      assert.equal(p.amount, authorized);
      assert.ok(p.additions.every((x: any) => x.status === 'VOIDED'));
      return now;
    };
    // The therapist's reason reaches the shop, never the customer or the platform view.
    b = await ask(e, b, target);
    await assert.rejects(act(e, staff, b, 'DECLINE'));
    b = await act(e, staff, b, 'DECLINE', 'Private family matter');
    assert.equal((await e.booking(shop, b.id)).reschedules![0].note, 'Private family matter');
    for (const viewer of [customer, admin]) {
      const seen = (await e.booking(viewer, b.id)).reschedules![0];
      assert.equal(seen.status, 'DECLINED');
      assert.equal(seen.note, undefined);
      assert.equal(seen.declinedBy, undefined);
    }
    b = await unchanged();
    b = await act(e, shop, await ask(e, b, target), 'DECLINE', 'We close early that evening');
    b = await unchanged();
    assert.equal(b.reschedules![1].note, 'We close early that evening');
    b = await act(e, customer, await ask(e, b, target), 'WITHDRAW');
    b = await unchanged();
    b = await ask(e, b, target);
    await act(e, shop, b, 'ACCEPT');
    clock.now = b.reschedules![3].respondBy;
    b = await unchanged();
    assert.deepEqual(
      b.reschedules!.map((x) => x.status),
      ['DECLINED', 'DECLINED', 'WITHDRAWN', 'EXPIRED'],
    );
    await assert.rejects(act(e, staff, b, 'ACCEPT'), code('INVALID_STATE'));
    // The therapist can no longer come: the request closes with the change of plan.
    b = await ask(e, b, target);
    b = await e.decline(staff, b.id, b.version, 'Unwell today');
    b = await unchanged();
    assert.equal(b.reschedules!.at(-1)!.status, 'CLOSED');
    assert.equal(b.replacementConsent, 'PENDING');
  }));

test('starting a replacement or cancelling closes the request and frees both times', async () =>
  fixture(async (e) => {
    let b = await ask(e, await confirmed(e), at(e, 50));
    b = await e.assign(shop, b.id, b.version, 'listing-ren', true);
    assert.equal(b.reschedules![0].status, 'CLOSED');
    assert.equal(await taken(e, at(e, 50), at(e, 51)), false);
    let other = await ask(e, await confirmed(e, at(e, 80)), at(e, 100));
    other = await e.cancel(customer, other.id, other.version);
    assert.equal(other.status, 'CANCELLED');
    assert.equal(other.reschedules![0].status, 'CLOSED');
    for (const start of [80, 100])
      assert.equal(await taken(e, at(e, start), at(e, start + 1)), false);
  }));

test('a new time that overlaps the booked one holds only the added part', async () =>
  fixture(async (e) => {
    const held = { startAt: 100, endAt: 220 };
    assert.deepEqual(rescheduleStretch(held, { startAt: 130, endAt: 250 }), {
      startAt: 220,
      endAt: 250,
    });
    assert.deepEqual(rescheduleStretch(held, { startAt: 70, endAt: 190 }), {
      startAt: 70,
      endAt: 100,
    });
    for (const next of [
      { startAt: 220, endAt: 340 },
      { startAt: 0, endAt: 100 },
    ])
      assert.deepEqual(rescheduleStretch(held, next), next);
    const b = await confirmed(e);
    const later = await move(e, b, b.quote.startAt + 30 * minute);
    assert.equal(later.quote.startAt, b.quote.startAt + 30 * minute);
    assert.equal(await taken(e, b.quote.startAt - 30 * minute, b.quote.startAt), false);
    const earlier = await move(e, later, b.quote.startAt - 30 * minute);
    assert.equal(earlier.quote.startAt, b.quote.startAt - 30 * minute);
    assert.equal(await taken(e, b.quote.endAt, b.quote.endAt + 60 * minute), false);
    // Someone right after the visit leaves no room to move it by half an hour.
    await booking(e, {
      startAt: earlier.quote.endAt + 60 * minute,
      actor: { ...customer, id: 'neighbour' },
    });
    const fresh = await confirmed(e, at(e, 100));
    await booking(e, {
      startAt: fresh.quote.endAt + 60 * minute,
      actor: { ...customer, id: 'neighbour-2' },
    });
    await assert.rejects(ask(e, fresh, fresh.quote.startAt + 30 * minute), code('SLOT_CONFLICT'));
    await ask(e, fresh, fresh.quote.startAt - 30 * minute);
  }));

test('times outside the rules, shifts and hours are refused, and conditions are checked again at the end', async () =>
  fixture(async (e) => {
    const b = await confirmed(e);
    for (const [start, reason] of [
      [b.quote.startAt, 'INVALID_TIME'],
      [at(e, 2) - minute, 'INVALID_TIME'],
      [at(e, 30 * 24), 'INVALID_TIME'],
      [at(e, 41), 'OUTSIDE_BOOKING_HOURS'], // 02:00 JST
    ] as const)
      await assert.rejects(ask(e, b, start), code(reason));
    await booking(e, { startAt: at(e, 53), actor: { ...customer, id: 'earlier-customer' } });
    await assert.rejects(ask(e, b, at(e, 53)), code('SLOT_CONFLICT'));
    let listing = await get<Listing>(e, 'listings', 'listing-aoi');
    const window = [{ startMinute: 540, endMinute: 1080 }];
    await patch(e, 'listings', 'listing-aoi', {
      shifts: {
        version: 1,
        weekly: Array(7).fill(window),
        exceptions: [],
        updatedAt: 0,
        updatedBy: '',
      },
    });
    await assert.rejects(ask(e, b, at(e, 58)), code('SLOT_CONFLICT')); // 19:00 JST
    let moving = await ask(e, b, at(e, 50));
    moving = await act(e, shop, moving, 'ACCEPT');
    // The therapist's shifts changed meanwhile: agreeing no longer moves the visit.
    await patch(e, 'listings', 'listing-aoi', {
      shifts: {
        version: 2,
        weekly: Array(7).fill([]),
        exceptions: [],
        updatedAt: 0,
        updatedBy: '',
      },
    });
    await assert.rejects(act(e, staff, moving, 'ACCEPT'), code('SLOT_CONFLICT'));
    let now = await e.booking(customer, b.id);
    assert.equal(now.version, moving.version);
    assert.equal(now.quote.startAt, b.quote.startAt);
    assert.ok(await taken(e, at(e, 50), at(e, 51)));
    // A therapist who may no longer work cannot take on the new time either.
    await patch(e, 'listings', 'listing-aoi', { shifts: undefined, identityVerified: false });
    await assert.rejects(act(e, staff, moving, 'ACCEPT'), code('SLOT_CONFLICT'));
    listing = { ...listing, identityVerified: true };
    await patch(e, 'listings', 'listing-aoi', listing);
    now = await act(e, staff, moving, 'ACCEPT');
    assert.equal(now.quote.startAt, at(e, 50));
  }));

test('the customer agrees to exact amounts, which later shop price changes do not touch', async () =>
  fixture(async (e, clock) => {
    await rules(e, { timeSurcharges: evening(1000) });
    const evenings = await confirmed(e, at(e, 35));
    assert.equal(evenings.quote.timeSurcharge, 1000);
    const authorized = (await get<any>(e, 'payments', evenings.paymentId)).amount;
    // A cheaper start: the lower total is charged and nothing extra is authorized.
    let b = await move(e, evenings, at(e, 53));
    assert.equal(b.quote.timeSurcharge, undefined);
    assert.equal(b.quote.total, evenings.quote.total - 1000);
    let p = await get<any>(e, 'payments', b.paymentId);
    assert.equal(p.amount, authorized);
    assert.equal(p.additions, undefined);
    // Back to the evening: the first authorization already covers it.
    const back = await ask(e, b, at(e, 59));
    assert.equal(back.reschedules!.at(-1)!.total, evenings.quote.total);
    assert.equal((await get<any>(e, 'payments', b.paymentId)).additions, undefined);
    // The shop doubles its evening price while the request is open; the agreed total stays.
    await rules(e, { timeSurcharges: evening(5000) });
    await act(e, staff, await act(e, shop, back, 'ACCEPT'), 'ACCEPT');
    b = await e.booking(customer, b.id);
    assert.equal(b.quote.total, evenings.quote.total);
    assert.equal(b.quote.serviceFee, evenings.quote.serviceFee);
    b = await finishVisit(e, b, staff, customer);
    assert.equal(b.capturedAmount, evenings.quote.total);

    clock.now = Math.ceil(clock.now / day) * day + day; // 09:00 JST again
    const next = await confirmed(e, at(e, 25));
    await assert.rejects(
      ask(e, next, at(e, 72), { expectedTotal: next.quote.total - 1 }),
      code('RESCHEDULE_PRICE_CHANGED'),
    );
    // The page was opened before the fee began; the customer must see the fee first.
    clock.now += 2 * hour;
    await assert.rejects(
      ask(e, next, at(e, 72), { expectedFee: 0 }),
      code('RESCHEDULE_PRICE_CHANGED'),
    );
  }));

test('the page warns of a coming fee only while asking would still be possible', async () =>
  fixture(async (e) => {
    // Free until two hours before the start, which is also the last moment to ask.
    await rules(e, { templateId: 'FLEXIBLE_2H' });
    const b = await confirmed(e);
    const view = await e.rescheduleView(customer, b.id);
    assert.equal(view.blocked, undefined);
    assert.equal(view.currentFee, 0);
    assert.equal(view.nextFee, undefined);
  }));

test('moving a visit does not avoid a cancellation fee that was already due', async () =>
  fixture(async (e, clock) => {
    await rules(e);
    const bps = (b: Booking, rate: number) =>
      Math.floor(((b.quote.total - b.quote.transportFee) * rate) / 10000);
    const preview = (b: Booking) => e.cancellationPreview(customer, b.id);
    let b = await confirmed(e, at(e, 5));
    const due = bps(b, 3000);
    const view = await e.rescheduleView(customer, b.id);
    assert.equal(view.currentFee, due);
    assert.deepEqual(view.nextFee, { at: b.quote.startAt - 180 * minute, amount: bps(b, 5000) });
    // Asking does not extend the free period or freeze the fee of the booked time.
    let asked = await ask(e, b, at(e, 7 * 24 + 5));
    assert.equal(asked.reschedules![0].retainedFee, due);
    assert.equal(
      staffBookingView(await e.booking(staff, b.id)).reschedules![0].hasOwnProperty('retainedFee'),
      false,
    );
    assert.equal((await preview(asked)).fee, due);
    await act(e, staff, await act(e, shop, asked, 'ACCEPT'), 'ACCEPT');
    b = await e.booking(customer, b.id);
    assert.equal(b.retainedCancellationFee, due);
    assert.ok(!('retainedCancellationFee' in staffBookingView(await e.booking(staff, b.id))));
    clock.now = b.quote.startAt - 3 * day;
    assert.deepEqual([(await preview(b)).fee, (await preview(b)).retainedFee], [due, due]);
    // The higher of the two applies, never the sum.
    clock.now = b.quote.startAt - 2 * hour;
    assert.equal((await preview(b)).fee, bps(b, 5000));
    // The shop's own cancellation stays free for the customer.
    assert.equal((await e.cancellationPreview(shop, b.id)).fee, 0);
    clock.now = b.quote.startAt - 2 * day;
    b = await e.booking(customer, b.id);
    // A second move keeps the first fee even though nothing is due under the current time.
    b = await move(e, b, b.quote.startAt + 2 * day);
    assert.equal(b.retainedCancellationFee, due);
    assert.equal((await e.rescheduleView(customer, b.id)).blocked, 'LIMIT');
    await assert.rejects(ask(e, b, b.quote.startAt + day), code('RESCHEDULE_UNAVAILABLE'));
    const cancelled = await e.cancel(customer, b.id, b.version, false, due);
    assert.equal(cancelled.capturedAmount, due);
    const p = await get<any>(e, 'payments', b.paymentId);
    assert.equal(p.capturedAmount + p.voidedAmount, p.amount);
  }));

test('a no-show costs at least the fee kept from before the move', async () =>
  fixture(async (e, clock) => {
    // From a dear evening start to a cheaper one, so the kept fee exceeds the new no-show fee.
    await rules(e, { timeSurcharges: evening(20000) });
    let b = await confirmed(e, at(e, 10));
    const due = Math.floor(((b.quote.total - b.quote.transportFee) * 3000) / 10000);
    b = await move(e, b, at(e, 29));
    assert.equal(b.retainedCancellationFee, due);
    assert.ok(due > ((b.quote.total - b.quote.transportFee) * 5000) / 10000);
    clock.now = b.quote.startAt;
    b = await e.event(staff, b.id, b.version, 'EN_ROUTE');
    b = await e.event(staff, b.id, b.version, 'ARRIVED');
    const report = (actor: Actor, action: string) =>
      e.noShowAction(
        actor,
        b.id,
        { version: b.version, action, text: 'No answer at the door or by phone.' },
        randomUUID(),
      );
    b = await report(staff, 'CONTACT');
    clock.now += 5 * minute;
    b = await report(staff, 'CONTACT');
    clock.now += 20 * minute;
    b = await report(staff, 'REPORT');
    b = await report(shop, 'CONFIRM');
    assert.equal(b.cancelReason, 'CUSTOMER_NO_SHOW');
    assert.equal(b.capturedAmount, due);
  }));

test('a new time beyond the authorization keeps the method and is authorized before the visit', async () =>
  fixture(async (e, clock) => {
    let b = await confirmed(e, at(e, 30));
    b = await move(e, b, at(e, 6 * 24));
    assert.equal(b.paymentStatus, 'METHOD_SAVED');
    assert.equal((await get<any>(e, 'payments', b.paymentId)).status, 'METHOD_SAVED');
    clock.now = b.quote.startAt - 48 * hour;
    b = await e.booking(customer, b.id);
    assert.equal(b.paymentStatus, 'AUTHORIZED');
    b = await finishVisit(e, b, staff, customer);
    assert.equal(b.capturedAmount, b.quote.total);

    // A guarantee that failed must be renewed before asking.
    let failed = await confirmed(e, at(e, 8 * 24));
    await patch(e, 'payments', failed.paymentId, { demoDecline: true });
    clock.now = failed.quote.startAt - 47 * hour;
    failed = await e.booking(customer, failed.id);
    assert.equal(failed.paymentStatus, 'FAILED');
    assert.equal((await e.rescheduleView(customer, failed.id)).blocked, 'PAYMENT');
    await assert.rejects(ask(e, failed, failed.quote.startAt + day), code('PAYMENT_REQUIRED'));
    failed = await e.renewPaymentGuarantee(customer, failed.id, { version: failed.version });
    await ask(e, failed, failed.quote.startAt + day);
  }));

test('simultaneous and repeated answers count once', async () =>
  fixture(async (e) => {
    const b = await confirmed(e),
      { currentFee } = await e.rescheduleView(customer, b.id);
    const request = (startAt: number) =>
      e.rescheduleAction(customer, b.id, {
        version: b.version,
        action: 'REQUEST',
        startAt,
        expectedTotal: b.quote.total,
        expectedFee: currentFee,
      });
    const asked = await Promise.allSettled([request(at(e, 50)), request(at(e, 51))]);
    assert.deepEqual(asked.map((x) => x.status).sort(), ['fulfilled', 'rejected']);
    let now = await e.booking(customer, b.id);
    assert.equal(now.reschedules!.length, 1);
    await assert.rejects(ask(e, now, at(e, 52)), code('INVALID_STATE'));
    const answers = await Promise.allSettled([
      act(e, shop, now, 'ACCEPT'),
      act(e, shop, now, 'ACCEPT'),
      act(e, staff, now, 'ACCEPT'),
    ]);
    assert.equal(answers.filter((x) => x.status === 'fulfilled').length, 1);
    now = await e.booking(shop, b.id);
    assert.equal(now.reschedules![0].status, 'PENDING');
    now = await act(e, now.reschedules![0].shopAgreedAt ? staff : shop, now, 'ACCEPT');
    assert.equal(now.reschedules![0].status, 'ACCEPTED');
    await assert.rejects(act(e, shop, now, 'ACCEPT'), code('INVALID_STATE'));
    const actions = (await e.coordination.detail(customer, b.id)).timeline.map((x) => x.action);
    for (const action of ['RESCHEDULE_REQUESTED', 'RESCHEDULE_ACCEPTED'])
      assert.equal(actions.filter((x) => x === action).length, 1);
  }));

test('only confirmed scheduled visits at least two hours away can be asked about, by the people involved', async () =>
  fixture(async (e, clock) => {
    const instantCustomer: Actor = { ...customer, id: 'instant-customer' };
    const instant = await booking(e, {
      mode: 'INSTANT',
      listingId: 'listing-ren',
      actor: instantCustomer,
    });
    await e.ack({ ...staff, staffId: 'staff-ren' }, instant.id, instant.version, 45);
    assert.equal((await e.rescheduleView(instantCustomer, instant.id)).blocked, 'STATE');
    const offered = await booking(e, { startAt: at(e, 30) });
    assert.equal((await e.rescheduleView(customer, offered.id)).blocked, 'STATE');
    await assert.rejects(ask(e, offered, at(e, 50)), code('RESCHEDULE_UNAVAILABLE'));
    await e.ack(staff, offered.id, offered.version);
    const b = await e.booking(customer, offered.id);
    const stranger: Actor = { ...customer, id: 'stranger' };
    await assert.rejects(e.rescheduleView(stranger, b.id), code('NOT_FOUND'));
    for (const actor of [shop, staff, admin])
      await assert.rejects(
        e.rescheduleAction(actor, b.id, {
          version: b.version,
          action: 'REQUEST',
          startAt: at(e, 50),
          expectedTotal: b.quote.total,
          expectedFee: 0,
        }),
        code('FORBIDDEN'),
      );
    const asked = await ask(e, b, at(e, 50));
    for (const [actor, reason] of [
      [customer, 'FORBIDDEN'],
      [admin, 'FORBIDDEN'],
      [{ ...shop, storeId: 'store-mori' }, 'NOT_FOUND'],
      [{ ...staff, staffId: 'staff-ren' }, 'NOT_FOUND'],
    ] as const)
      await assert.rejects(act(e, actor, asked, 'ACCEPT'), code(reason));
    await act(e, customer, asked, 'WITHDRAW');
    clock.now = b.quote.startAt - 2 * hour + minute;
    const late = await e.booking(customer, b.id);
    assert.equal((await e.rescheduleView(customer, b.id)).blocked, 'TOO_LATE');
    await assert.rejects(ask(e, late, at(e, 50)), code('RESCHEDULE_UNAVAILABLE'));
  }));

test('five requests are the most one order takes, and answers are due before anyone departs', async () =>
  fixture(async (e) => {
    const now = e.now();
    assert.equal(rescheduleRespondBy(now + 30 * hour, now + 50 * hour, now), now + 4 * hour);
    assert.equal(rescheduleRespondBy(now + 24 * hour, now + 50 * hour, now), now + 30 * minute);
    // The earlier of the two starts decides, whichever it is.
    assert.equal(rescheduleRespondBy(now + 50 * hour, now + 2 * hour, now), now + 30 * minute);
    assert.equal(
      rescheduleRespondBy(now + 24 * hour + 1, now + 50 * hour, now),
      Math.min(now + 4 * hour, now + 24 * hour + 1 - 90 * minute),
    );
    let b = await confirmed(e, at(e, 72));
    for (let i = 0; i < 5; i++) b = await act(e, customer, await ask(e, b, at(e, 78)), 'WITHDRAW');
    assert.equal((await e.rescheduleView(customer, b.id)).blocked, 'LIMIT');
    await assert.rejects(ask(e, b, at(e, 78)), code('RESCHEDULE_UNAVAILABLE'));
  }));

test('a late-night move keeps the identity check and the therapist’s own condition', async () =>
  fixture(async (e) => {
    await rules(e, { businessHours: { startMinute: 0, endMinute: 1440 } });
    const b = await confirmed(e),
      night = at(e, 38); // 23:00 JST
    await patch(e, 'bookings', b.id, { address: { ...b.address, type: 'HOME' } });
    await assert.rejects(ask(e, b, night), code('L3_REQUIRED'));
    const hours = (view: { slots: { startAt: number }[] }) =>
      view.slots.map((x) => new Date(x.startAt + 9 * hour).getUTCHours());
    assert.ok(hours(await e.rescheduleView(customer, b.id)).every((h) => h >= 6 && h < 22));
    const verified: Actor = { ...customer, verificationLevel: 3 };
    assert.ok(hours(await e.rescheduleView(verified, b.id)).includes(23));
    await e.staff.requestSafetyConditions(staff, { noFirstLateNight: true });
    await assert.rejects(
      e.rescheduleAction(verified, b.id, {
        version: b.version,
        action: 'REQUEST',
        startAt: night,
        expectedTotal: b.quote.total,
        expectedFee: 0,
      }),
      code('STAFF_CONDITIONS'),
    );
    // A hotel needs no identity check, but the therapist's condition still applies.
    await patch(e, 'bookings', b.id, { address: { ...b.address, type: 'HOTEL' } });
    await assert.rejects(ask(e, b, night), code('STAFF_CONDITIONS'));
  }));

test('the list offers only times that can really be requested, at their real price', async () =>
  fixture(async (e) => {
    await rules(e, { timeSurcharges: evening(1200) });
    const b = await confirmed(e);
    await booking(e, { startAt: at(e, 53), actor: { ...customer, id: 'earlier-customer' } });
    const view = await e.rescheduleView(customer, b.id),
      times = view.slots.map((x) => x.startAt);
    assert.equal(view.blocked, undefined);
    assert.equal(view.remaining, 2);
    assert.ok(times.length > 100);
    assert.ok(Math.min(...times) >= at(e, 2) && Math.max(...times) < at(e, 14 * 24));
    assert.ok(!times.includes(b.quote.startAt));
    assert.ok(times.includes(b.quote.startAt + 30 * minute));
    assert.ok(!times.includes(at(e, 53)));
    for (const slot of view.slots) {
      const evenings = new Date(slot.startAt + 9 * hour).getUTCHours() >= 19;
      assert.equal(slot.total, b.quote.total + (evenings ? 1200 : 0));
    }
    const dear = view.slots.find((x) => x.timeSurcharge)!;
    const asked = await e.rescheduleAction(customer, b.id, {
      version: view.bookingVersion,
      action: 'REQUEST',
      startAt: dear.startAt,
      expectedTotal: dear.total,
      expectedFee: view.currentFee,
    });
    assert.equal(asked.reschedules![0].total, dear.total);
    const pending = await e.rescheduleView(customer, b.id);
    assert.equal(pending.blocked, 'PENDING');
    assert.deepEqual(pending.slots, []);
  }));

const venue = {
  version: 0,
  enabled: true,
  address: 'Tokyo Shinjuku private test venue',
  area: 'shinjuku',
  latitude: 35.69,
  longitude: 139.7,
  contact: '03-0000-0000',
  directions: 'Near the station',
  photos: ['/images/shop.jpg'],
  businessHours: { startMinute: 540, endMinute: 1320 },
  turnoverMinutes: 15,
  nominationFee: 300,
  cancellationTemplateId: 'FLEXIBLE_2H',
  resources: [
    { id: 'bed-1', name: 'Bed 1', active: true },
    { id: 'bed-2', name: 'Bed 2', active: true },
  ],
};
async function inStore(e: Engine, startAt: number, actor = customer, listingId = 'listing-aoi') {
  const q = await e.quote(actor, {
      listingId,
      offeringId: 'store-nagi-60-in-store',
      fulfillmentMode: 'IN_STORE',
      bookingMode: 'SCHEDULED',
      nominationType: 'NOMINATED',
      startAt,
      requiredLanguage: '',
    }),
    h = await e.hold(actor, q.id),
    p = await e.authorizeDemo(actor, h.id, true);
  let b = await e.createBooking(
    actor,
    {
      quoteId: q.id,
      holdId: h.id,
      paymentId: p.id,
      contact: { name: 'QA Guest', phone: '090-0000-0000' },
      termsAccepted: true,
      policyVersion: q.cancellationPolicy.version,
    },
    randomUUID(),
  );
  b = await e.accept(shop, b.id, b.version);
  await e.ack({ ...staff, staffId: listingId.replace('listing', 'staff') }, b.id, b.version);
  return e.booking(actor, b.id);
}
test('an in-store visit moves to a free bed on an open day and keeps its check-in code', async () =>
  fixture(async (e, clock) => {
    const saved = await e.venues.save(shop, {
      ...venue,
      closedDates: [new Date(at(e, 72) + 9 * hour).toISOString().slice(0, 10)],
    });
    await e.venues.review(admin, shop.storeId!, {
      version: saved.version,
      decision: 'APPROVED',
      note: 'Checked the real reception location and capacity.',
    });
    for (const id of ['listing-aoi', 'listing-mio'])
      await e.venues.staffModes(shop, id, { modes: ['HOME_VISIT', 'IN_STORE'] });
    await e.venues.createOffering(shop, 'store-nagi-60', { version: 1, price: 6000 });
    let b = await inStore(e, at(e, 26));
    assert.equal(b.resourceId, 'bed-1');
    // A colleague's guest uses the same bed at the time this customer wants.
    const other: Actor = { ...customer, id: 'colleague-guest' };
    const neighbour = await inStore(e, at(e, 50), other, 'listing-mio');
    assert.equal(neighbour.resourceId, 'bed-1');
    const request = (startAt: number) =>
      e.rescheduleAction(customer, b.id, {
        version: b.version,
        action: 'REQUEST',
        startAt,
        expectedTotal: b.quote.total,
        expectedFee: 0,
      });
    await assert.rejects(request(at(e, 74)), code('OUTSIDE_BOOKING_HOURS'));
    assert.ok(
      !(await e.rescheduleView(customer, b.id)).slots.some(
        (x) => x.startAt >= at(e, 63) && x.startAt < at(e, 87),
      ),
    );
    clock.now = b.quote.startAt - 23 * hour;
    b = await e.booking(customer, b.id);
    assert.ok(b.visitReminderAt);
    let moving = await request(neighbour.quote.startAt);
    const key = 'venue:store-nagi:bed-2';
    assert.ok(await taken(e, neighbour.quote.startAt, neighbour.quote.endAt, key));
    moving = await act(e, staff, await act(e, shop, moving, 'ACCEPT'), 'ACCEPT');
    const now = await e.booking(customer, b.id);
    assert.equal(now.quote.startAt, neighbour.quote.startAt);
    assert.equal(now.resourceId, 'bed-2');
    assert.equal(now.resourceName, 'Bed 2');
    assert.equal(now.checkInCode, b.checkInCode);
    assert.equal(now.visitReminderAt, undefined);
    assert.equal(await taken(e, b.quote.startAt, b.quote.endAt, 'venue:store-nagi:bed-1'), false);
    // The new time gets its own reminder, and a checked-in customer can no longer move.
    clock.now = now.quote.startAt - 20 * minute;
    const reminded = await e.booking(customer, b.id);
    assert.ok(reminded.visitReminderAt! > now.updatedAt);
    await e.checkIn(shop, b.id, { version: reminded.version, code: now.checkInCode });
    assert.equal((await e.rescheduleView(customer, b.id)).blocked, 'STATE');
    clock.now = now.quote.startAt;
    let visit = await e.booking(staff, b.id);
    visit = await e.event(staff, b.id, visit.version, 'START');
    assert.equal(visit.status, 'IN_SERVICE');
  }));
