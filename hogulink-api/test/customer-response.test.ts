import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, complete, customer, shop } from './helpers/experience-fixture.js';
import { customerResponse } from '../src/customer-response.js';

test('customer transport keeps the order accounts but omits the shop commission', () =>
  fixture(async (e, clock) => {
    let b = await complete(e, clock);
    b = await e.refund(shop, b.id, b.version, 500);
    const own = await e.booking(customer, b.id);
    const payload = { booking: own, rows: [own], serverNow: clock.now };
    const wire = customerResponse(payload) as { booking: typeof own; rows: (typeof own)[] };
    assert.equal(JSON.stringify(wire).includes('"platformFee"'), false);
    assert.equal(JSON.stringify(wire).includes('"captureFeeRateBps"'), false);
    const { platformFee, captureFeeRateBps, ...rest } = own;
    assert.deepEqual(wire.booking, rest);
    assert.deepEqual(wire.rows, [rest]);
    assert.equal(wire.booking.capturedAmount, 8700);
    assert.equal(wire.booking.refundedAmount, 500);
    // Stored facts and the shop's own view are unchanged.
    assert.ok(platformFee > 0 && captureFeeRateBps);
    assert.equal((await e.booking(shop, b.id)).platformFee, platformFee);
    assert.deepEqual(customerResponse({ error: { code: 'INVALID_STATE' } }), {
      error: { code: 'INVALID_STATE' },
    });
  }));
