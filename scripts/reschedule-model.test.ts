import test from 'node:test';
import assert from 'node:assert/strict';
import { RESCHEDULE_RULES, type Booking, type VisitReschedule } from '@hogulink/contracts';
import {
  canAskReschedule,
  rescheduleOutcome,
  rescheduleToAnswer,
} from '../hogulink-web/src/lib/reschedule-model';
import { mv, rescheduleError } from '../hogulink-web/src/lib/reschedule-i18n';
import { nextWork, workDeadline } from '../hogulink-web/src/lib/coordination-model';
import { customerNextStep } from '../hogulink-web/src/lib/customer-order-model';
import { needsAttention } from '../hogulink-web/src/lib/desktop-model';
import {
  merchantAttentionKeys,
  merchantBookingStatus,
  merchantNewAttention,
} from '../hogulink-web/src/lib/merchant-model';
import { merchantWorkday } from '../hogulink-web/src/lib/workday-model';
import {
  reschedulesToAnswer,
  staffAttentionKeys,
  staffNewAttention,
} from '../hogulink-web/src/lib/staff-model';

const now = Date.parse('2026-12-29T12:00:00+09:00');
const move = (changes: Partial<VisitReschedule> = {}) =>
  ({
    id: 'move-1',
    status: 'PENDING',
    respondBy: now + 3600000,
    ...changes,
  }) as VisitReschedule;
const booking = (changes: Partial<Booking> = {}) =>
  ({
    id: 'visit',
    status: 'CONFIRMED',
    staffTaskStatus: 'ACKNOWLEDGED',
    replacementConsent: 'NOT_REQUIRED',
    paymentStatus: 'METHOD_SAVED',
    deadline: now - 3600000,
    quote: {
      bookingMode: 'SCHEDULED',
      fulfillmentMode: 'HOME_VISIT',
      startAt: now + 6 * 3600000,
      endAt: now + 7 * 3600000,
    },
    ...changes,
  }) as Booking;

test('only a confirmed, scheduled visit that has not begun can ask for another time', () => {
  assert.equal(canAskReschedule(booking()), true);
  for (const status of ['REQUESTED', 'ACCEPTED', 'EN_ROUTE', 'IN_SERVICE', 'CANCELLED'] as const)
    assert.equal(canAskReschedule(booking({ status })), false, status);
  assert.equal(canAskReschedule(booking({ staffTaskStatus: 'OFFERED' })), false);
  assert.equal(canAskReschedule(booking({ replacementConsent: 'PENDING' })), false);
  assert.equal(canAskReschedule(booking({ checkIn: { at: now } as Booking['checkIn'] })), false);
  const instant = booking();
  instant.quote = { ...instant.quote, bookingMode: 'INSTANT' };
  assert.equal(canAskReschedule(instant), false);
});

test('an open request and used-up limits both remove the button', () => {
  assert.equal(canAskReschedule(booking({ reschedules: [move()] })), false);
  const accepted = Array.from({ length: RESCHEDULE_RULES.maxAccepted }, () =>
    move({ status: 'ACCEPTED' }),
  );
  assert.equal(canAskReschedule(booking({ reschedules: accepted })), false);
  const declined = (n: number) =>
    Array.from({ length: n }, () => move({ status: 'DECLINED' as const }));
  assert.equal(
    canAskReschedule(booking({ reschedules: declined(RESCHEDULE_RULES.maxRequests - 1) })),
    true,
  );
  assert.equal(
    canAskReschedule(booking({ reschedules: declined(RESCHEDULE_RULES.maxRequests) })),
    false,
  );
});

test('each side answers once, and only the side still asked is alerted', () => {
  const asked = booking({ reschedules: [move()] });
  const shopAgreed = booking({ reschedules: [move({ shopAgreedAt: now })] });
  const staffAgreed = booking({ reschedules: [move({ staffAgreedAt: now })] });
  assert.equal(rescheduleToAnswer(asked, 'MERCHANT')?.id, 'move-1');
  assert.equal(rescheduleToAnswer(asked, 'STAFF')?.id, 'move-1');
  assert.equal(rescheduleToAnswer(asked, 'CUSTOMER'), undefined);
  assert.equal(rescheduleToAnswer(asked, 'ADMIN'), undefined);
  assert.equal(needsAttention(shopAgreed, 'MERCHANT'), false);
  assert.equal(needsAttention(shopAgreed, 'STAFF'), true);
  assert.equal(needsAttention(staffAgreed, 'MERCHANT'), true);
  assert.equal(needsAttention(staffAgreed, 'STAFF'), false);
  // The departure or a cancellation closes it, whatever the record still says.
  assert.equal(
    rescheduleToAnswer(booking({ status: 'EN_ROUTE', reschedules: [move()] }), 'STAFF'),
    undefined,
  );
});

test('a new request raises exactly one alert for the shop and the therapist', () => {
  const quiet = booking(),
    asked = booking({ reschedules: [move()] });
  const shop = merchantAttentionKeys([quiet], now);
  assert.equal(merchantNewAttention(shop, merchantAttentionKeys([asked], now)), 1);
  assert.equal(
    merchantNewAttention(
      merchantAttentionKeys([asked], now),
      merchantAttentionKeys([asked], now + 60000),
    ),
    0,
  );
  const staff = staffAttentionKeys([quiet], now);
  assert.equal(staffNewAttention(staff, staffAttentionKeys([asked], now)), 1);
  assert.equal(
    staffNewAttention(staffAttentionKeys([asked], now), staffAttentionKeys([asked], now + 60000)),
    0,
  );
});

test('work lists sort by the answer deadline and say who is waiting', () => {
  const later = booking({ id: 'later', reschedules: [move({ respondBy: now + 7200000 })] });
  const sooner = booking({ id: 'sooner', reschedules: [move({ respondBy: now + 1800000 })] });
  const staffTurn = booking({ id: 'staff-turn', reschedules: [move({ shopAgreedAt: now })] });
  const work = merchantWorkday([later, sooner, staffTurn, booking({ id: 'calm' })]);
  assert.deepEqual(
    work.attention.map((b) => b.id),
    ['sooner', 'later'],
  );
  assert.deepEqual(
    work.waitingStaff.map((b) => b.id),
    ['staff-turn'],
  );
  assert.deepEqual(
    reschedulesToAnswer([later, sooner, staffTurn]).map((b) => b.id),
    ['sooner', 'staff-turn', 'later'],
  );
  assert.equal(nextWork(sooner), 'moveAsked');
  assert.equal(nextWork(staffTurn), 'moveWaiting');
  // The acceptance deadline of a confirmed order is long past; it must not be shown instead.
  assert.equal(workDeadline(sooner), now + 1800000);
  assert.equal(workDeadline(booking()), undefined);
  assert.equal(merchantBookingStatus('zh-cn', sooner), '改期待回应');
  assert.notEqual(merchantBookingStatus('zh-cn', staffTurn), '改期待回应');
});

test('the customer sees the pending request first, then its outcome', () => {
  const pending = booking({ reschedules: [move()] });
  assert.deepEqual(customerNextStep(pending), {
    key: 'rescheduling',
    deadline: now + 3600000,
    target: '#reschedule-visit',
    action: 'viewReschedule',
  });
  assert.equal(rescheduleOutcome(pending), undefined);
  const settled = booking({
    reschedules: [move({ status: 'DECLINED' }), move({ status: 'ACCEPTED' })],
  });
  assert.equal(rescheduleOutcome(settled)?.status, 'ACCEPTED');
  assert.equal(customerNextStep(settled).key, 'homeReady');
  // A failed payment still comes first: the visit is lost without it.
  assert.equal(
    customerNextStep({ ...pending, paymentStatus: 'FAILED', paymentActionBy: now + 60000 }).key,
    'paymentAction',
  );
});

test('copy fills in every value and unknown errors stay understandable', () => {
  for (const l of ['ja', 'en', 'zh-cn'] as const) {
    assert.ok(mv(l, 'keptFee', { fee: '¥3,300' }).includes('¥3,300'));
    assert.ok(!mv(l, 'nextFee', { time: '12:00', fee: '¥1' }).includes('{'));
    assert.ok(!mv(l, 'free', { n: 2 }).includes('{'));
    assert.equal(rescheduleError(l, 'SOMETHING_NEW'), mv(l, 'error'));
    assert.equal(rescheduleError(l), mv(l, 'error'));
    assert.notEqual(rescheduleError(l, 'SLOT_CONFLICT'), mv(l, 'error'));
  }
});
