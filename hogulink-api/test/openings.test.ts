import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FEW_OPENINGS,
  OPENING_DAYS,
  japanDate,
  type Listing,
  type ShiftWindow,
  type Store,
} from '@hogulink/contracts';
import type { Engine } from '../src/engine.js';
import { demoShifts, listings, seedDemoDetails, seedDemoShifts } from '../src/seed.js';
import { booking, customer, fixture, shop, staff } from './helpers/experience-fixture.js';

const code = (value: string) => (e: unknown) => (e as { code?: string }).code === value;
const hour = 3_600_000;
/** The fixture clock starts on Sunday 18 October 2026, 09:00 JST. */
const week = (days: Record<number, ShiftWindow[]>) =>
  Array.from({ length: 7 }, (_, day) => days[day] ?? []);
const windowOf = (from: number, to: number) => ({ startMinute: from * 60, endMinute: to * 60 });
const patch = (e: Engine, kind: string, id: string, change: Record<string, unknown>) =>
  e.repo.transaction(async (tx) => tx.put(kind, { ...(await tx.get<any>(kind, id)), ...change }));
const shopSlug = async (e: Engine, id = 'store-nagi') =>
  (await e.repo.read((tx) => tx.get<Store>('stores', id)))!.slug;
const statesOf = async (e: Engine, listingId = 'listing-aoi', viewer?: string) =>
  (await e.openings(await shopSlug(e), viewer)).members.find((x) => x.listingId === listingId)!
    .states;

test('each day follows the therapist’s shifts and appointments', () =>
  fixture(async (e) => {
    await e.staff.saveShifts(staff, {
      version: 0,
      // Monday has three starts for a 60-minute visit, Tuesday two.
      weekly: week({ 1: [windowOf(10, 12)], 2: [windowOf(10, 11.5)] }),
      exceptions: [],
    });
    const result = await e.openings(await shopSlug(e));
    assert.equal(result.days.length, OPENING_DAYS);
    assert.equal(result.days[0], '2026-10-18');
    assert.equal(result.days[6], '2026-10-24');
    const none = ['NONE', 'NONE', 'NONE', 'NONE'];
    assert.deepEqual(await statesOf(e), ['NONE', 'OPEN', 'FEW', ...none]);
    // A visit at 10:00 plus travel time leaves no other start that Monday.
    await booking(e, { startAt: e.now() + 25 * hour });
    assert.deepEqual(await statesOf(e), ['NONE', 'NONE', 'FEW', ...none]);
  }));

test('the summary agrees with the start times on the booking page and reveals nothing else', () =>
  fixture(async (e) => {
    await booking(e, { startAt: e.now() + 30 * hour });
    const { days, members } = await e.openings(await shopSlug(e));
    assert.ok(members.length > 1);
    for (const member of members) {
      assert.deepEqual(Object.keys(member).sort(), ['listingId', 'states']);
      const { slots } = await e.availability(
        member.listingId,
        undefined,
        false,
        '',
        'SCHEDULED',
        '',
        'HOME_VISIT',
        OPENING_DAYS,
      );
      days.forEach((day, i) => {
        const count = slots.filter((x) => japanDate(x) === day).length;
        assert.equal(
          member.states[i],
          count > FEW_OPENINGS ? 'OPEN' : count ? 'FEW' : 'NONE',
          `${member.listingId} ${day}`,
        );
      });
    }
  }));

test('late-night times kept for returning customers are not shown to others', () =>
  fixture(async (e) => {
    const store = (await e.repo.read((tx) => tx.get<Store>('stores', 'store-nagi')))!;
    await e.merchant.bookingRules(shop, {
      version: store.bookingRules?.version ?? 0,
      nominationFee: 500,
      templateId: 'FLEXIBLE_2H',
      businessHours: { startMinute: 10 * 60, endMinute: 2 * 60 },
    });
    await e.staff.saveShifts(staff, {
      version: 0,
      weekly: week({ 1: [{ startMinute: 22 * 60, endMinute: 23 * 60 + 30 }] }),
      exceptions: [],
    });
    await patch(e, 'listings', 'listing-aoi', {
      safetyConditions: { noFirstLateNight: true, approvedAt: 1, approvedBy: 'shop' },
    });
    assert.equal((await statesOf(e))[1], 'NONE');
    assert.equal((await statesOf(e, 'listing-aoi', customer.id))[1], 'NONE');
    await e.repo.transaction((tx) =>
      tx.put('bookings', {
        id: 'earlier',
        customerId: customer.id,
        storeId: 'store-nagi',
        status: 'COMPLETED',
      } as never),
    );
    assert.equal((await statesOf(e, 'listing-aoi', customer.id))[1], 'FEW');
  }));

test('only published therapists of a shop that takes bookings are listed', () =>
  fixture(async (e) => {
    const name = await shopSlug(e);
    await patch(e, 'listings', 'listing-ren', { portraitConsent: false });
    const ids = (await e.openings(name)).members.map((x) => x.listingId);
    assert.ok(ids.includes('listing-aoi') && !ids.includes('listing-ren'));
    await patch(e, 'stores', 'store-nagi', { intakePaused: true });
    await assert.rejects(e.openings(name), code('NOT_FOUND'));
    await assert.rejects(e.openings('no-such-shop'), code('NOT_FOUND'));
  }));

test('demo therapists get different working days once, and every shop stays bookable daily', () =>
  fixture(async (e) => {
    await seedDemoDetails(e);
    // One therapist set their own shifts, another has a visit outside the sample shifts.
    const own = { weekly: week({ 3: [windowOf(12, 20)] }), exceptions: [] };
    await e.staff.saveShifts(staff, { version: 0, ...own });
    const monday = e.now() + 25 * hour;
    await booking(e, { listingId: 'listing-saki', offeringId: 'store-mori-60', startAt: monday });
    await seedDemoShifts(e);
    const read = () => e.repo.read((tx) => tx.list<Listing>('listings'));
    const saved = Object.fromEntries((await read()).map((x) => [x.id, x.shifts]));
    assert.deepEqual(saved['listing-aoi']!.weekly, own.weekly);
    assert.equal(saved['listing-saki'], undefined);
    for (const id of ['listing-ren', 'listing-mio', 'listing-haru', 'listing-yuki'])
      assert.deepEqual(saved[id]!.weekly, demoShifts[id], id);
    // Removing or changing them later is the shop’s choice; the sample is not applied again.
    await patch(e, 'listings', 'listing-yuki', { shifts: undefined });
    await seedDemoShifts(e);
    assert.equal((await read()).find((x) => x.id === 'listing-yuki')!.shifts, undefined);
  }));

test('the sample shifts leave no shop with a team closed on any day', () => {
  assert.deepEqual(Object.keys(demoShifts).sort(), listings.map((x) => x.id).sort());
  for (const storeId of new Set(listings.map((x) => x.storeId))) {
    const team = listings.filter((x) => x.storeId === storeId);
    for (let day = 0; day < 7; day++)
      if (team.length > 1)
        assert.ok(
          team.some((x) => demoShifts[x.id][day].length),
          `${storeId} ${day}`,
        );
  }
  for (const [id, weekly] of Object.entries(demoShifts)) {
    assert.equal(weekly.length, 7, id);
    assert.ok(weekly.filter((x) => !x.length).length >= 1, `${id} has a day off`);
  }
});
