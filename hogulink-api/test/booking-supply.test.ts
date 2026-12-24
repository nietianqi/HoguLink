import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Booking, Listing, Store } from '@hogulink/contracts';
import { fixture, complete, customer, shop } from './helpers/experience-fixture.js';
import { seedDemoCommunity } from '../src/community.js';
import { DomainError } from '../src/errors.js';
import type { Engine } from '../src/engine.js';

const minute = 60_000;
const code = (c: string) => (e: unknown) => e instanceof DomainError && e.code === c;
const homeAddress = {
  name: 'QA Guest',
  area: 'shinjuku',
  type: 'HOME',
  detail: 'Private QA address',
  hotelPermission: false,
};
async function busy(e: Engine, listingId: string, startAt: number) {
  await e.merchant.block(
    shop,
    { listingId, startAt: startAt - 60 * minute, endAt: startAt + 180 * minute, reason: 'BREAK' },
    randomUUID(),
  );
}
async function free(e: Engine, startAt: number) {
  const q = await e.quote(customer, {
    listingId: 'listing-aoi',
    offeringId: 'store-nagi-60',
    bookingMode: 'SCHEDULED',
    nominationType: 'FREE',
    startAt,
    area: 'shinjuku',
    requiredLanguage: '',
  });
  const h = await e.hold(customer, q.id);
  const p = await e.authorizeDemo(customer, h.id, true);
  return {
    h,
    submit: () =>
      e.createBooking(
        customer,
        {
          quoteId: q.id,
          holdId: h.id,
          paymentId: p.id,
          termsAccepted: true,
          policyVersion: q.cancellationPolicy.version,
          address: homeAddress,
        },
        randomUUID(),
      ),
  };
}
test('a shop-arranged home visit is not refused while a colleague who visits homes is free', () =>
  fixture(async (e, clock) => {
    const startAt = clock.now + 300 * minute;
    await busy(e, 'listing-aoi', startAt);
    // The colleague found first visits hotels only; the result must not depend on that order.
    await e.repo.transaction(async (tx) => {
      const ren = (await tx.get<Listing>('listings', 'listing-ren'))!;
      const mio = (await tx.get<Listing>('listings', 'listing-mio'))!;
      await tx.put('listings', { ...ren, hotelOnly: true });
      await tx.put('listings', { ...mio, hotelOnly: false });
    });
    const { h, submit } = await free(e, startAt);
    assert.equal(h.listingId, 'listing-mio');
    assert.equal((await e.checkout(customer, h.id)).visit.hotelOnly, false);
    assert.equal((await submit()).address?.type, 'HOME');
  }));
test('when only a hotel-visit therapist is free the checkout still says so', () =>
  fixture(async (e, clock) => {
    const startAt = clock.now + 300 * minute;
    await busy(e, 'listing-aoi', startAt);
    await busy(e, 'listing-ren', startAt);
    const { h, submit } = await free(e, startAt);
    assert.equal(h.listingId, 'listing-mio');
    assert.equal((await e.checkout(customer, h.id)).visit.hotelOnly, true);
    await assert.rejects(submit(), code('HOTEL_ONLY'));
  }));

test('favorites and rebooking say a shop that paused new bookings is unavailable, and recover after resuming', () =>
  fixture(async (e, clock) => {
    const b: Booking = await complete(e, clock);
    await e.experience.favorite(customer, 'listing-aoi', { version: 0, active: true });
    await e.engagement.favorite(customer, 'store-nagi', { version: 0, active: true });
    const saved = async () => ({
      therapist: (await e.experience.favorites(customer))[0],
      shop: (await e.engagement.favorites(customer))[0],
    });
    const state = async () => {
      const { therapist, shop } = await saved();
      return { therapist: therapist.available, shop: shop.available };
    };
    assert.deepEqual(await state(), { therapist: true, shop: true });
    assert.equal((await saved()).shop.pausedName, undefined);
    const paused = await e.merchant.intake(shop, { version: 0, paused: true });
    assert.deepEqual(await state(), { therapist: false, shop: false });
    // The customer can still tell which favorite is paused, without the hidden profile.
    const during = await saved();
    assert.equal(during.therapist.pausedName?.en, 'Aoi');
    assert.ok(during.shop.pausedName?.en);
    assert.equal(during.therapist.listing, null);
    assert.equal(during.shop.store, null);
    await assert.rejects(e.experience.rebook(customer, b.id), code('REBOOK_UNAVAILABLE'));
    await e.merchant.intake(shop, { version: paused.version, paused: false });
    assert.deepEqual(await state(), { therapist: true, shop: true });
    assert.equal((await e.experience.rebook(customer, b.id)).listingSlug, 'aoi-tokyo');
    // A delisted shop stays anonymous, paused or not.
    await e.repo.transaction(async (tx) => {
      const store = (await tx.get<Store>('stores', 'store-nagi'))!;
      await tx.put('stores', { ...store, active: false, intakePaused: true });
    });
    assert.deepEqual(await state(), { therapist: false, shop: false });
    assert.equal((await saved()).therapist.pausedName, undefined);
    assert.equal((await saved()).shop.pausedName, undefined);
  }));
test('community posts of a paused shop stay readable without links to pages that are hidden', () =>
  fixture(async (e) => {
    await seedDemoCommunity(e);
    const own = async () =>
      (await e.community.published()).filter((p) => p.storeId === 'store-nagi');
    const before = await own();
    assert.ok(before.length);
    assert.ok(before.every((p) => p.author.slug));
    await e.merchant.intake(shop, { version: 0, paused: true });
    const after = await own();
    assert.deepEqual(
      after.map((p) => p.id),
      before.map((p) => p.id),
    );
    assert.ok(after.every((p) => !p.author.slug && !p.community?.offering));
  }));
