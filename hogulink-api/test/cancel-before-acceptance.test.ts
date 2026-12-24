import test from 'node:test';
import assert from 'node:assert/strict';
import type { Store } from '@hogulink/contracts';
import { fixture, booking, customer, shop, staff } from './helpers/experience-fixture.js';
import { DomainError } from '../src/errors.js';
import type { Engine } from '../src/engine.js';

const minute = 60_000;
const code = (c: string) => (e: unknown) => e instanceof DomainError && e.code === c;
async function requested(e: Engine, startIn: number) {
  await e.repo.transaction(async (tx) => {
    const store = (await tx.get<Store>('stores', 'store-nagi'))!;
    await tx.put('stores', { ...store, acceptanceMode: 'MANUAL' });
  });
  const b = await booking(e, { startAt: e.now() + startIn });
  assert.equal(b.status, 'REQUESTED');
  return b;
}

test('cancelling before the shop accepts is free even inside the fee window', () =>
  fixture(async (e) => {
    const b = await requested(e, 90 * minute);
    const preview = await e.cancellationPreview(customer, b.id);
    assert.equal(preview.fee, 0);
    assert.equal(preview.reason, 'BEFORE_ACCEPTANCE');
    const done = await e.cancel(customer, b.id, b.version, false, 0);
    assert.equal(done.status, 'CANCELLED');
    assert.equal(done.cancelReason, 'BEFORE_ACCEPTANCE');
    assert.equal(done.paymentStatus, 'VOIDED');
    assert.equal(done.capturedAmount, 0);
    assert.equal(done.platformFee, 0);
  }));
test('the confirmed terms apply as soon as the shop has accepted, before the therapist answers', () =>
  fixture(async (e) => {
    let b = await requested(e, 90 * minute);
    b = await e.accept(shop, b.id, b.version);
    assert.equal(b.staffTaskStatus, 'OFFERED');
    const preview = await e.cancellationPreview(customer, b.id);
    assert.equal(preview.fee, 2310);
    assert.equal(preview.reason, 'CUSTOMER_REQUEST');
    assert.equal((await e.cancel(customer, b.id, b.version, false, 2310)).capturedAmount, 2310);
  }));
test('a free cancellation reviewed just before acceptance is never charged without a new review', () =>
  fixture(async (e) => {
    const b = await requested(e, 90 * minute);
    const preview = await e.cancellationPreview(customer, b.id);
    assert.equal(preview.fee, 0);
    const accepted = await e.accept(shop, b.id, b.version);
    await assert.rejects(
      e.cancel(customer, b.id, preview.bookingVersion, false, preview.fee),
      code('VERSION_CONFLICT'),
    );
    await assert.rejects(
      e.cancel(customer, b.id, accepted.version, false, preview.fee),
      code('CANCELLATION_PRICE_CHANGED'),
    );
    const unchanged = await e.booking(customer, b.id);
    assert.equal(unchanged.status, 'ACCEPTED');
    assert.equal(unchanged.capturedAmount, 0);
  }));
test('automatic acceptance counts as accepted, and provider reasons stay free', () =>
  fixture(async (e) => {
    let b = await booking(e, { startAt: e.now() + 90 * minute });
    assert.equal(b.status, 'ACCEPTED');
    assert.equal((await e.cancellationPreview(customer, b.id)).fee, 2310);
    b = await e.decline(staff, b.id, b.version, 'Not available for this visit');
    const preview = await e.cancellationPreview(customer, b.id);
    assert.equal(preview.fee, 0);
    assert.equal(preview.reason, 'MERCHANT_UNABLE');
  }));
