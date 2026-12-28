import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  storeBookingRulesInput,
  type Actor,
  type Booking,
  type Listing,
  type Store,
} from '@hogulink/contracts';
import type { Engine } from '../src/engine.js';
import { toPublicStore } from '../src/public-catalog.js';
import { staffBookingView } from '../src/staff-response.js';
import { finishVisit } from './helpers/visit-fixture.js';
import { booking, customer, fixture, shop, staff, start } from './helpers/experience-fixture.js';

const code = (value: string) => (e: unknown) => (e as { code?: string }).code === value;
const minute = 60_000;
const rate = 3000;
async function setRate(e: Engine, extensionRate?: number) {
  const store = (await e.repo.read((tx) => tx.get<Store>('stores', 'store-nagi')))!;
  return e.merchant.bookingRules(shop, {
    version: store.bookingRules?.version ?? 0,
    nominationFee: 500,
    templateId: 'FLEXIBLE_2H',
    ...(extensionRate === undefined ? {} : { extensionRate }),
  });
}
const ask = (e: Engine, b: Booking, minutes = 30, expectedFee = (rate * minutes) / 30) =>
  e.extensionAction(customer, b.id, {
    version: b.version,
    action: 'REQUEST',
    minutes,
    expectedFee,
  });
const act = (e: Engine, actor: Actor, b: Booking, action: string) =>
  e.extensionAction(actor, b.id, { version: b.version, action });
const payment = (e: Engine, b: Booking) =>
  e.repo.read((tx) => tx.get<any>('payments', b.paymentId));
const endOf = (b: Booking) => b.startedAt! + b.quote.endAt - b.quote.startAt;

test('the shop sets the price; omitted keeps it, zero stops offering, orders keep their own', async () =>
  fixture(async (e) => {
    const before = await booking(e);
    assert.equal(before.quote.extensionRate, undefined);
    assert.equal((await setRate(e, rate)).extensionRate, rate);
    const unchanged = await setRate(e);
    assert.equal(unchanged.extensionRate, rate);
    const store = (await e.repo.read((tx) => tx.get<Store>('stores', 'store-nagi')))!;
    assert.equal(toPublicStore(store).bookingRules.extensionRate, rate);
    const after = await booking(e, { startAt: before.quote.startAt + 4 * 60 * minute });
    assert.equal(after.quote.extensionRate, rate);
    // Offering extra time is not itself a charge.
    assert.equal(after.quote.total, before.quote.total);
    const stopped = await setRate(e, 0);
    assert.equal(stopped.extensionRate, undefined);
    assert.equal(stopped.version, unchanged.version + 1);
    for (const extensionRate of [-1, 1, 499, 30001, 500.5])
      assert.equal(
        storeBookingRulesInput.safeParse({
          version: 0,
          nominationFee: 0,
          templateId: 'FLEXIBLE_2H',
          extensionRate,
        }).success,
        false,
      );
  }));

test('accepted time changes the end, the total and the authorization together, then is charged once', async () =>
  fixture(async (e, clock) => {
    await setRate(e, rate);
    let b = await start(e, clock);
    const { total, endAt } = b.quote,
      paidEnd = endOf(b),
      authorized = (await payment(e, b)).amount;
    const view = await e.extensionView(customer, b.id);
    assert.equal(view.endsAt, paidEnd);
    assert.deepEqual(
      view.options.map((x) => [x.minutes, x.fee, x.endsAt - paidEnd, x.available]),
      [
        [30, rate, 30 * minute, true],
        [60, 2 * rate, 60 * minute, true],
      ],
    );
    b = await ask(e, b);
    // The customer's request alone changes neither the price nor the end time.
    assert.equal(b.quote.total, total);
    assert.equal(endOf(b), paidEnd);
    assert.equal((await payment(e, b)).amount, authorized);
    assert.equal((await e.extensionView(staff, b.id)).latest!.status, 'PENDING');
    assert.equal(staffBookingView(b).extensions![0].fee, rate);
    clock.now += 2 * minute;
    b = await act(e, staff, b, 'ACCEPT');
    assert.equal(b.quote.total, total + rate);
    assert.equal(b.quote.endAt, endAt + 30 * minute);
    assert.equal(b.quote.extensionFee, rate);
    assert.equal(b.quote.extensionMinutes, 30);
    assert.equal(endOf(b), paidEnd + 30 * minute);
    const p = await payment(e, b);
    assert.equal(p.amount, authorized + rate);
    assert.deepEqual(
      p.additions.map((x: any) => x.status),
      ['INCLUDED'],
    );
    // The therapist stays reserved until the new end plus travel time.
    await e.repo.transaction(async (tx) => {
      assert.ok(
        await tx.conflicts('staff-aoi', paidEnd + 30 * minute, paidEnd + 59 * minute, 'none'),
      );
      assert.ok(
        !(await tx.conflicts('staff-aoi', paidEnd + 60 * minute, paidEnd + 90 * minute, 'none')),
      );
    });
    clock.now = paidEnd;
    await assert.rejects(e.event(staff, b.id, b.version, 'COMPLETE'), code('SERVICE_TOO_SHORT'));
    b = await finishVisit(e, b, staff, customer);
    assert.equal(b.status, 'COMPLETED');
    assert.equal(b.capturedAmount, total + rate);
    assert.equal(
      b.platformFee,
      Math.floor(((b.quote.total - b.quote.transportFee) * b.captureFeeRateBps!) / 10000),
    );
  }));

test('declined, withdrawn, unanswered and overtaken requests add nothing', async () =>
  fixture(async (e, clock) => {
    await setRate(e, rate);
    let b = await start(e, clock);
    const { total, endAt } = b.quote,
      authorized = (await payment(e, b)).amount;
    b = await act(e, staff, await ask(e, b), 'DECLINE');
    b = await act(e, customer, await ask(e, b), 'WITHDRAW');
    const waiting = await ask(e, b, 60);
    clock.now = waiting.extensions!.at(-1)!.respondBy;
    // The late answer meets an order that has already moved on.
    await assert.rejects(act(e, staff, waiting, 'ACCEPT'), code('VERSION_CONFLICT'));
    // A request made just before the end is still open when the therapist finishes on time.
    clock.now = endOf(b) - minute;
    b = await ask(e, await e.booking(customer, b.id));
    clock.now = endOf(b);
    b = await e.event(staff, b.id, b.version, 'COMPLETE');
    assert.deepEqual(
      b.extensions!.map((x) => x.status),
      ['DECLINED', 'WITHDRAWN', 'EXPIRED', 'CLOSED'],
    );
    assert.equal(b.quote.total, total);
    assert.equal(b.quote.endAt, endAt);
    const p = await payment(e, b);
    assert.equal(p.amount, authorized);
    assert.ok(p.additions.every((x: any) => x.status === 'VOIDED'));
  }));

test('time already promised to someone else cannot be sold, before or after the request', async () =>
  fixture(async (e, clock) => {
    await setRate(e, rate);
    const first = await booking(e);
    // The next visit's travel time begins 75 minutes after this one ends.
    const next = await booking(e, {
      actor: { ...customer, id: 'extension-next' },
      startAt: first.quote.endAt + 105 * minute,
    });
    await e.ack(staff, next.id, next.version);
    let b = await start(e, clock, first);
    assert.deepEqual(
      (await e.extensionView(customer, b.id)).options.map((x) => x.available),
      [true, false],
    );
    await assert.rejects(ask(e, b, 60), code('SLOT_CONFLICT'));
    b = await ask(e, b, 30);
    await e.repo.transaction((tx) =>
      tx.interval({
        id: 'block:extension',
        staffId: 'staff-aoi',
        startAt: endOf(b) + 45 * minute,
        endAt: endOf(b) + 60 * minute,
        expiresAt: endOf(b) + 60 * minute,
      }),
    );
    await assert.rejects(act(e, staff, b, 'ACCEPT'), code('SLOT_CONFLICT'));
    assert.equal((await e.booking(customer, b.id)).quote.total, b.quote.total);
  }));

test('only the right people, the agreed amount and a visit under way can add time, up to two hours', async () =>
  fixture(async (e, clock) => {
    await setRate(e, rate);
    let b = await booking(e);
    await assert.rejects(ask(e, b), code('EXTENSION_UNAVAILABLE'));
    b = await start(e, clock, b);
    await assert.rejects(ask(e, b, 30, rate - 1), code('EXTENSION_PRICE_CHANGED'));
    await assert.rejects(ask(e, b, 45, 4500), code('EXTENSION_UNAVAILABLE'));
    await assert.rejects(act(e, staff, b, 'ACCEPT'), code('INVALID_STATE'));
    for (const actor of [shop, staff])
      await assert.rejects(
        e.extensionAction(actor, b.id, {
          version: b.version,
          action: 'REQUEST',
          minutes: 30,
          expectedFee: rate,
        }),
        code('FORBIDDEN'),
      );
    await assert.rejects(
      e.extensionView({ ...customer, id: 'someone-else' }, b.id),
      code('NOT_FOUND'),
    );
    b = await ask(e, b, 60);
    await assert.rejects(ask(e, b), code('INVALID_STATE'));
    for (const actor of [customer, shop])
      await assert.rejects(act(e, actor, b, 'ACCEPT'), code('FORBIDDEN'));
    b = await act(e, staff, b, 'ACCEPT');
    b = await act(e, staff, await ask(e, b, 60), 'ACCEPT');
    assert.equal(b.quote.extensionMinutes, 120);
    assert.deepEqual((await e.extensionView(customer, b.id)).options, []);
    await assert.rejects(ask(e, b), code('EXTENSION_UNAVAILABLE'));
  }));

test('a therapist is not kept past the end of the shift; orders without a price offer nothing', async () =>
  fixture(async (e, clock) => {
    const plain = await booking(e);
    let b = await start(e, clock, plain);
    assert.deepEqual((await e.extensionView(customer, b.id)).options, []);
    await assert.rejects(ask(e, b), code('EXTENSION_UNAVAILABLE'));
    b = await finishVisit(e, b, staff, customer);
    await setRate(e, rate);
    b = await start(e, clock, await booking(e));
    const day = new Date(b.quote.startAt + 9 * 60 * minute),
      endMinute = day.getUTCHours() * 60 + day.getUTCMinutes() + 90;
    await e.repo.transaction(async (tx) => {
      const listing = (await tx.get<Listing>('listings', 'listing-aoi'))!;
      await tx.put('listings', {
        ...listing,
        shifts: {
          version: 1,
          weekly: Array.from({ length: 7 }, () => [{ startMinute: 0, endMinute }]),
          exceptions: [],
        },
      });
    });
    assert.deepEqual(
      (await e.extensionView(customer, b.id)).options.map((x) => x.available),
      [true, false],
    );
  }));
