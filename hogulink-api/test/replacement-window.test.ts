import test from 'node:test';
import assert from 'node:assert/strict';
import type { Store } from '@hogulink/contracts';
import { fixture, booking, customer, shop, staff } from './helpers/experience-fixture.js';
import type { Engine } from '../src/engine.js';

const minute = 60_000;
/** A nominated order the shop accepted by hand; the therapist has not answered yet. */
async function accepted(e: Engine, startAt?: number) {
  const store = (await e.repo.transaction((tx) => tx.get<Store>('stores', 'store-nagi')))!;
  await e.repo.transaction((tx) => tx.put('stores', { ...store, acceptanceMode: 'MANUAL' }));
  const b = await booking(e, { startAt });
  assert.equal(b.status, 'REQUESTED');
  return e.accept(shop, b.id, b.version);
}

for (const [name, startIn] of [
  ['same-day', 180 * minute],
  ['advance', 5 * 24 * 60 * minute],
] as const)
  test(`${name}: after a therapist declines, the customer keeps the whole reply time shown with the proposal`, () =>
    fixture(async (e, clock) => {
      let b = await accepted(e, clock.now + startIn);
      b = await e.decline(staff, b.id, b.version, 'Not available for this visit');
      // The shop uses most of its own time before it finds someone.
      clock.now = b.deadline - minute;
      b = await e.assign(shop, b.id, b.version, 'listing-mio', true);
      assert.ok(b.replacementDeadline! > b.updatedAt + 10 * minute);
      clock.now = b.replacementDeadline! - 1;
      b = await e.booking(customer, b.id);
      assert.equal(b.status, 'ACCEPTED');
      b = await e.consent(customer, b.id, b.version, true);
      assert.equal(b.replacementConsent, 'APPROVED');
      assert.equal(b.assignedStaffId, 'staff-mio');
      assert.equal(b.quote.nominationFee, 0);
    }));
test('a proposal made while the therapist has not answered also keeps its full reply time', () =>
  fixture(async (e, clock) => {
    let b = await accepted(e);
    clock.now = b.deadline - minute;
    b = await e.assign(shop, b.id, b.version, 'listing-mio', true);
    clock.now = b.replacementDeadline! - 1;
    assert.equal((await e.booking(customer, b.id)).status, 'ACCEPTED');
    clock.now = b.replacementDeadline!;
    b = await e.booking(customer, b.id);
    assert.equal(b.status, 'EXPIRED');
    assert.equal(b.replacementConsent, 'EXPIRED');
    assert.equal(b.paymentStatus, 'VOIDED');
    assert.equal(b.capturedAmount, 0);
  }));
test('withdrawing and proposing again never extends the first reply deadline of an accepted order', () =>
  fixture(async (e, clock) => {
    let b = await accepted(e);
    b = await e.decline(staff, b.id, b.version, 'Not available for this visit');
    clock.now += 5 * minute;
    b = await e.assign(shop, b.id, b.version, 'listing-mio', true);
    const deadline = b.replacementDeadline!;
    clock.now += 5 * minute;
    b = await e.withdrawProposal(shop, b.id, {
      version: b.version,
      reason: 'The proposed colleague reported a schedule conflict.',
    });
    b = await e.assign(shop, b.id, b.version, 'listing-ren', true);
    assert.equal(b.replacementDeadline, deadline);
    clock.now = deadline;
    assert.equal((await e.booking(customer, b.id)).status, 'EXPIRED');
  }));
test('the original therapist reporting unavailable keeps the proposal the customer is already reviewing', () =>
  fixture(async (e, clock) => {
    let b = await booking(e);
    b = await e.ack(staff, b.id, b.version);
    b = await e.assign(shop, b.id, b.version, 'listing-mio', true);
    const deadline = b.replacementDeadline!;
    clock.now += 5 * minute;
    b = await e.decline(staff, b.id, b.version, 'Suddenly unwell and cannot attend');
    assert.equal(b.staffTaskStatus, 'WITHDRAWN');
    assert.equal(b.replacementConsent, 'PENDING');
    assert.equal(b.proposedListingId, 'listing-mio');
    assert.equal(b.replacementDeadline, deadline);
    b = await e.consent(customer, b.id, b.version, true);
    assert.equal(b.assignedStaffId, 'staff-mio');
  }));
