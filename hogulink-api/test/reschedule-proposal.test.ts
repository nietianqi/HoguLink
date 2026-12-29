import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Actor, Booking, Store } from '@hogulink/contracts';
import type { Engine } from '../src/engine.js';
import { staffBookingView } from '../src/staff-response.js';
import { finishVisit } from './helpers/visit-fixture.js';
import { admin, booking, customer, fixture, shop, staff } from './helpers/experience-fixture.js';

const code = (value: string) => (e: unknown) => (e as { code?: string }).code === value;
const minute = 60_000,
  hour = 60 * minute,
  day = 24 * hour;
const reason = 'Our training runs late that afternoon.';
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
const evening = (amount: number) => [{ startMinute: 19 * 60, endMinute: 22 * 60, amount }];
async function confirmed(e: Engine, startAt = at(e, 30), actor = customer) {
  const b = await booking(e, { startAt, actor });
  await e.ack(staff, b.id, b.version);
  return e.booking(actor, b.id);
}
const propose = (e: Engine, b: Booking, startAt: number, input: Record<string, unknown> = {}) =>
  e.rescheduleAction(shop, b.id, {
    version: b.version,
    action: 'PROPOSE',
    startAt,
    expectedTotal: b.quote.total,
    reason,
    ...input,
  });
const act = (e: Engine, actor: Actor, b: Booking, action: string, note?: string) =>
  e.rescheduleAction(actor, b.id, { version: b.version, action, ...(note ? { note } : {}) });
const get = <T>(e: Engine, kind: string, id: string) =>
  e.repo.read((tx) => tx.get<T>(kind, id)) as Promise<T>;
const taken = (e: Engine, from: number, to: number) =>
  e.repo.transaction((tx) => tx.conflicts('staff-aoi', from, to, 'none'));
const patch = (e: Engine, kind: string, id: string, change: Record<string, unknown>) =>
  e.repo.transaction(async (tx) => tx.put(kind, { ...(await tx.get<any>(kind, id)), ...change }));

test('a time the shop suggests needs both the customer and the therapist, in either order', async () =>
  fixture(async (e) => {
    for (const [first, second, start] of [
      [customer, staff, 30],
      [staff, customer, 54],
    ] as const) {
      const original = await confirmed(e, at(e, start)),
        target = at(e, start + 5);
      let b = await propose(e, original, target);
      const asked = b.reschedules![0];
      assert.equal(asked.requestedBy, 'MERCHANT');
      assert.equal(asked.reason, reason);
      assert.ok(asked.shopAgreedAt && !asked.customerAgreedAt && !asked.staffAgreedAt);
      assert.deepEqual(b.quote, original.quote);
      assert.ok(await taken(e, target, target + minute));
      // The shop already agreed by suggesting; it can only take the suggestion back.
      await assert.rejects(act(e, shop, b, 'ACCEPT'), code('FORBIDDEN'));
      b = await act(e, first, b, 'ACCEPT');
      assert.equal(b.reschedules![0].status, 'PENDING');
      assert.equal(b.quote.startAt, original.quote.startAt);
      await assert.rejects(act(e, first, b, 'ACCEPT'), code('INVALID_STATE'));
      await act(e, second, b, 'ACCEPT');
      b = await e.booking(customer, b.id);
      assert.equal(b.reschedules![0].status, 'ACCEPTED');
      assert.equal(b.quote.startAt, target);
      assert.equal(b.quote.total, original.quote.total);
      assert.equal(await taken(e, original.quote.startAt, original.quote.endAt), false);
      const actions = (await e.coordination.detail(customer, b.id)).timeline.map((x) => x.action);
      for (const action of ['RESCHEDULE_PROPOSED', 'RESCHEDULE_ACCEPTED'])
        assert.equal(actions.filter((x) => x === action).length, 1);
    }
  }));

test('in a SOLO shop only the customer is left to answer', async () =>
  fixture(async (e) => {
    const owner: Actor = { ...shop, id: 'solo-owner', storeId: 'store-sora' };
    let b = await booking(e, {
      listingId: 'listing-haru',
      offeringId: 'store-sora-60',
      startAt: at(e, 30),
    });
    await e.accept(owner, b.id, b.version);
    b = await e.booking(owner, b.id);
    b = await e.rescheduleAction(owner, b.id, {
      version: b.version,
      action: 'PROPOSE',
      startAt: at(e, 54),
      expectedTotal: b.quote.total,
      reason,
    });
    assert.ok(b.reschedules![0].staffAgreedAt);
    b = await act(e, customer, b, 'ACCEPT');
    assert.equal(b.reschedules![0].status, 'ACCEPTED');
    assert.equal(b.quote.startAt, at(e, 54));
  }));

test('the customer never pays more for a time the shop suggests', async () =>
  fixture(async (e) => {
    await rules(e, { timeSurcharges: evening(1000) });
    const daytime = await confirmed(e, at(e, 30));
    const view = await e.rescheduleView(shop, daytime.id);
    assert.equal(view.blocked, undefined);
    assert.equal(view.remaining, 3);
    assert.ok(view.slots.some((x) => x.startAt === at(e, 35)));
    // 20:00 costs others 1,000 more; this order keeps its total.
    assert.ok(view.slots.every((x) => x.total === daytime.quote.total && !x.timeSurcharge));
    const authorized = (await get<any>(e, 'payments', daytime.paymentId)).amount;
    await assert.rejects(
      propose(e, daytime, at(e, 35), { expectedTotal: daytime.quote.total + 1000 }),
      code('RESCHEDULE_PRICE_CHANGED'),
    );
    let b = await propose(e, daytime, at(e, 35));
    await act(e, staff, await act(e, customer, b, 'ACCEPT'), 'ACCEPT');
    b = await e.booking(customer, b.id);
    assert.equal(b.quote.total, daytime.quote.total);
    assert.equal(b.quote.timeSurcharge, undefined);
    const p = await get<any>(e, 'payments', b.paymentId);
    assert.equal(p.amount, authorized);
    assert.equal(p.additions, undefined);
    b = await finishVisit(e, b, staff, customer);
    assert.equal(b.capturedAmount, daytime.quote.total);

    // From a dear evening to a cheaper time the customer pays less.
    const dear = await confirmed(e, Math.ceil(e.now() / day) * day + day + 11 * hour);
    assert.equal(dear.quote.timeSurcharge, 1000);
    const cheaper = dear.quote.startAt - 5 * hour;
    b = await propose(e, dear, cheaper, { expectedTotal: dear.quote.total - 1000 });
    await act(e, customer, await act(e, staff, b, 'ACCEPT'), 'ACCEPT');
    b = await e.booking(customer, b.id);
    assert.equal(b.quote.total, dear.quote.total - 1000);
  }));

test('moving at the shop’s wish keeps no cancellation fee, and an earlier kept fee stays', async () =>
  fixture(async (e, clock) => {
    await rules(e);
    const b = await confirmed(e, at(e, 5));
    const due = (await e.cancellationPreview(customer, b.id)).fee;
    assert.ok(due > 0);
    const view = await e.rescheduleView(shop, b.id);
    assert.equal(view.currentFee, 0);
    assert.equal(view.nextFee, undefined);
    let moving = await propose(e, b, at(e, 7 * 24 + 5));
    assert.equal(moving.reschedules![0].retainedFee, undefined);
    // Cancelling before answering still follows the booked time.
    assert.equal((await e.cancellationPreview(customer, b.id)).fee, due);
    await act(e, staff, await act(e, customer, moving, 'ACCEPT'), 'ACCEPT');
    moving = await e.booking(customer, b.id);
    assert.equal(moving.retainedCancellationFee, undefined);
    assert.equal((await e.cancellationPreview(customer, b.id)).fee, 0);

    // The customer's own late change keeps its fee through a later suggestion.
    clock.now = moving.quote.startAt - 5 * hour;
    moving = await e.booking(customer, b.id);
    const own = await e.rescheduleView(customer, b.id);
    const slot = own.slots.find((x) => x.startAt > moving.quote.startAt + 4 * day)!;
    moving = await e.rescheduleAction(customer, b.id, {
      version: moving.version,
      action: 'REQUEST',
      startAt: slot.startAt,
      expectedTotal: slot.total,
      expectedFee: own.currentFee,
    });
    await act(e, staff, await act(e, shop, moving, 'ACCEPT'), 'ACCEPT');
    moving = await e.booking(customer, b.id);
    assert.equal(moving.retainedCancellationFee, own.currentFee);
    moving = await propose(e, moving, slot.startAt + day);
    await act(e, staff, await act(e, customer, moving, 'ACCEPT'), 'ACCEPT');
    assert.equal((await e.booking(customer, b.id)).retainedCancellationFee, own.currentFee);
  }));

test('a refused, withdrawn or unanswered suggestion leaves the booking as it was', async () =>
  fixture(async (e, clock) => {
    let b = await confirmed(e, at(e, 54));
    const before = b.quote,
      target = at(e, 59);
    const unchanged = async () => {
      const now = await e.booking(customer, b.id);
      assert.deepEqual(now.quote, before);
      assert.equal(await taken(e, target - 30 * minute, target + 90 * minute), false);
      assert.ok(await taken(e, before.startAt, before.endAt));
      return now;
    };
    // The customer may refuse without a reason; the shop and the therapist owe one.
    b = await propose(e, b, target);
    await assert.rejects(act(e, staff, b, 'DECLINE'), code('REASON_REQUIRED'));
    b = await act(e, customer, b, 'DECLINE');
    assert.equal(b.reschedules![0].declinedBy, 'CUSTOMER');
    b = await unchanged();
    b = await act(e, staff, await propose(e, b, target), 'DECLINE', 'Private family matter');
    assert.equal((await e.booking(shop, b.id)).reschedules![1].note, 'Private family matter');
    for (const viewer of [customer, admin]) {
      const seen = (await e.booking(viewer, b.id)).reschedules![1];
      assert.equal(seen.note, undefined);
      assert.equal(seen.declinedBy, undefined);
      assert.equal(seen.reason, reason);
    }
    b = await unchanged();
    b = await propose(e, b, target);
    await act(e, customer, b, 'ACCEPT');
    clock.now = b.reschedules![2].respondBy;
    b = await unchanged();
    assert.equal(b.reschedules![2].status, 'EXPIRED');
    // Three suggestions are the most, but the customer's own changes are not used up.
    assert.equal((await e.rescheduleView(shop, b.id)).blocked, 'LIMIT');
    await assert.rejects(propose(e, b, target), code('RESCHEDULE_UNAVAILABLE'));
    const own = await e.rescheduleView(customer, b.id);
    assert.equal(own.blocked, undefined);
    assert.equal(own.remaining, 2);

    const later = target + 2 * day;
    let other = await confirmed(e, later - 4 * hour);
    other = await propose(e, other, later);
    other = await act(e, shop, other, 'WITHDRAW');
    assert.equal(other.reschedules![0].status, 'WITHDRAWN');
    assert.equal(await taken(e, later, later + hour), false);
    const actions = (await e.coordination.detail(customer, other.id)).timeline.map((x) => x.action);
    assert.ok(actions.includes('RESCHEDULE_PROPOSAL_WITHDRAWN'));
  }));

test('only the right people suggest, answer and withdraw, and one request is open at a time', async () =>
  fixture(async (e, clock) => {
    let b = await confirmed(e);
    const body = {
      version: b.version,
      action: 'PROPOSE',
      startAt: at(e, 50),
      expectedTotal: b.quote.total,
      reason,
    };
    for (const actor of [customer, staff, admin])
      await assert.rejects(e.rescheduleAction(actor, b.id, body), code('FORBIDDEN'));
    const rival: Actor = { ...shop, storeId: 'store-mori' };
    await assert.rejects(e.rescheduleAction(rival, b.id, body), code('NOT_FOUND'));
    await assert.rejects(e.rescheduleView(rival, b.id), code('NOT_FOUND'));
    for (const actor of [staff, admin])
      await assert.rejects(e.rescheduleView(actor, b.id), code('FORBIDDEN'));
    await assert.rejects(propose(e, b, at(e, 50), { reason: '' }));
    await assert.rejects(
      propose(e, b, at(e, 50), { reason: 'Come for erotic service instead' }),
      code('CONTENT_BLOCKED'),
    );
    b = await propose(e, b, at(e, 50));
    await assert.rejects(propose(e, b, at(e, 51)), code('INVALID_STATE'));
    assert.equal((await e.rescheduleView(customer, b.id)).blocked, 'PENDING');
    await assert.rejects(act(e, customer, b, 'WITHDRAW'), code('FORBIDDEN'));
    await assert.rejects(act(e, shop, b, 'DECLINE', 'Changed our mind'), code('FORBIDDEN'));
    await assert.rejects(act(e, staff, b, 'WITHDRAW'), code('FORBIDDEN'));
    await assert.rejects(act(e, { ...customer, id: 'stranger' }, b, 'ACCEPT'), code('NOT_FOUND'));
    const view = staffBookingView(await e.booking(staff, b.id)).reschedules![0];
    assert.equal(view.reason, reason);
    b = await act(e, shop, b, 'WITHDRAW');
    // A request by the customer is not the shop's to withdraw.
    b = await e.rescheduleAction(customer, b.id, {
      version: b.version,
      action: 'REQUEST',
      startAt: at(e, 50),
      expectedTotal: b.quote.total,
      expectedFee: (await e.rescheduleView(customer, b.id)).currentFee,
    });
    await assert.rejects(act(e, shop, b, 'WITHDRAW'), code('FORBIDDEN'));
    b = await act(e, customer, b, 'WITHDRAW');
    clock.now = b.quote.startAt - 2 * hour + minute;
    b = await e.booking(shop, b.id);
    assert.equal((await e.rescheduleView(shop, b.id)).blocked, 'TOO_LATE');
    await assert.rejects(propose(e, b, at(e, 50)), code('RESCHEDULE_UNAVAILABLE'));
  }));

test('a suggestion stays within what the customer may book, without revealing their account', async () =>
  fixture(async (e) => {
    await rules(e, { businessHours: { startMinute: 0, endMinute: 1440 } });
    let b = await confirmed(e);
    const night = at(e, 38); // 23:00 JST
    await patch(e, 'bookings', b.id, { address: { ...b.address, type: 'HOME' } });
    // A first late-night home visit needs an identity check the shop cannot see.
    await assert.rejects(propose(e, b, night), code('L3_REQUIRED'));
    const hours = (await e.rescheduleView(shop, b.id)).slots.map((x) =>
      new Date(x.startAt + 9 * hour).getUTCHours(),
    );
    assert.ok(hours.length > 0 && hours.every((h) => h >= 6 && h < 22));
    b = await propose(e, b, at(e, 50));
    await e.repo.transaction(async (tx) => {
      await tx.put('restrictions', {
        id: customer.id,
        active: true,
        reason: 'Test restriction',
        expiresAt: e.now() + 30 * day,
        version: 1,
        createdAt: e.now(),
        updatedAt: e.now(),
      });
    });
    await assert.rejects(act(e, customer, b, 'ACCEPT'), code('CUSTOMER_RESTRICTED'));
    b = await act(e, shop, b, 'WITHDRAW');
    assert.equal((await e.rescheduleView(shop, b.id)).blocked, 'STATE');
    await assert.rejects(propose(e, b, at(e, 50)), code('RESCHEDULE_UNAVAILABLE'));
  }));

test('the inbox tells the customer that the shop is asking', async () =>
  fixture(async (e) => {
    let b = await confirmed(e);
    const news = async () =>
      (await e.engagement.inbox(customer)).items.find((x) => x.targetId === b.id)!;
    b = await propose(e, b, at(e, 50));
    assert.deepEqual([(await news()).move, (await news()).moveByShop], ['PENDING', true]);
    b = await act(e, customer, b, 'DECLINE', 'That day does not suit me');
    assert.deepEqual([(await news()).move, (await news()).moveByShop], ['DECLINED', true]);
    assert.equal((await e.booking(shop, b.id)).reschedules![0].note, 'That day does not suit me');
  }));

test('a suggestion that led nowhere stays open for the shop until it confirms the original time', async () =>
  fixture(async (e, clock) => {
    const inbox = async () => (await e.engagement.inbox(customer)).items[0];
    for (const [end, start] of [
      ['decline', 30],
      ['expire', 78],
    ] as const) {
      const original = await confirmed(e, at(e, start));
      await assert.rejects(act(e, shop, original, 'KEEP'), code('INVALID_STATE'));
      let b = await propose(e, original, at(e, start + 5));
      // Nothing to settle while the suggestion is still waiting.
      await assert.rejects(act(e, shop, b, 'KEEP'), code('INVALID_STATE'));
      if (end === 'decline') await act(e, customer, b, 'DECLINE');
      else {
        clock.now = b.reschedules![0].respondBy + minute;
        await e.repo.transaction((tx) => e.sweep(tx));
      }
      b = await e.booking(shop, b.id);
      assert.equal(b.reschedules![0].status, end === 'decline' ? 'DECLINED' : 'EXPIRED');
      for (const other of [customer, staff])
        await assert.rejects(act(e, other, b, 'KEEP'), code('FORBIDDEN'));
      b = await act(e, shop, b, 'KEEP');
      assert.ok(b.reschedules![0].keptAt);
      assert.deepEqual(b.quote, original.quote);
      await assert.rejects(act(e, shop, b, 'KEEP'), code('INVALID_STATE'));
      const news = await inbox();
      assert.equal(news.targetId, b.id);
      assert.equal(news.moveKept, true);
      const { timeline } = await e.coordination.detail(customer, b.id);
      assert.equal(timeline.filter((x) => x.action === 'RESCHEDULE_TIME_KEPT').length, 1);
      const task = staffBookingView(await e.booking(staff, b.id));
      assert.ok(task.reschedules![0].keptAt);
    }
  }));

test('the shop has nothing to settle after taking its suggestion back or asking again', async () =>
  fixture(async (e) => {
    let b = await confirmed(e);
    b = await act(e, shop, await propose(e, b, at(e, 35)), 'WITHDRAW');
    await assert.rejects(act(e, shop, b, 'KEEP'), code('INVALID_STATE'));
    b = await act(e, customer, await propose(e, b, at(e, 35)), 'DECLINE');
    b = await propose(e, await e.booking(shop, b.id), at(e, 36));
    await assert.rejects(act(e, shop, b, 'KEEP'), code('INVALID_STATE'));
  }));

test('another therapist who takes the original time settles the suggestion', async () =>
  fixture(async (e) => {
    let b = await confirmed(e);
    b = await act(e, staff, await propose(e, b, at(e, 35)), 'DECLINE', 'I am away that evening.');
    await e.decline(staff, b.id, b.version, 'I cannot make it that day.');
    b = await e.booking(shop, b.id);
    await e.assign(shop, b.id, b.version, 'listing-ren', true);
    b = await e.booking(customer, b.id);
    if (b.replacementConsent === 'PENDING') await e.consent(customer, b.id, b.version, true);
    b = await e.booking(shop, b.id);
    const ren: Actor = { ...staff, id: 'quality-ren', staffId: 'staff-ren' };
    await e.ack(ren, b.id, b.version);
    assert.ok((await e.booking(shop, b.id)).reschedules![0].keptAt);
  }));
