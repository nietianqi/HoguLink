import test from 'node:test';
import assert from 'node:assert/strict';
import { openingDays } from '@hogulink/contracts';
import { openingRanges, openingWeek } from '../hogulink-web/src/lib/openings-model';
import { op } from '../hogulink-web/src/lib/openings-i18n';

const at = (value: string) => Date.parse(`${value}:00+09:00`);
test('half-hour starts join into ranges and a booked gap splits them', () => {
  const slots = ['10:00', '10:30', '11:00', '14:00', '16:30', '17:00'].map((x) =>
    at(`2026-12-30T${x}`),
  );
  const expected = [
    ['10:00', '11:00'],
    ['14:00', '14:00'],
    ['16:30', '17:00'],
  ].map(([from, to]) => ({ from: at(`2026-12-30T${from}`), to: at(`2026-12-30T${to}`) }));
  assert.deepEqual(openingRanges(slots), expected);
  assert.deepEqual(openingRanges([...slots].reverse()), expected);
  assert.deepEqual(openingRanges([]), []);
});
test('the week is seven Japanese calendar days and starts after midnight belong to the next one', () => {
  // 23:40 in Japan, still the afternoon of the same date in UTC.
  const now = at('2026-12-30T23:40');
  assert.deepEqual(openingDays(now).slice(0, 3), ['2026-12-30', '2026-12-31', '2027-01-01']);
  const week = openingWeek(now, [at('2026-12-31T00:30'), at('2026-12-31T01:00')]);
  assert.equal(week.length, 7);
  assert.deepEqual(week[0].ranges, []);
  assert.deepEqual(week[1].ranges, [{ from: at('2026-12-31T00:30'), to: at('2026-12-31T01:00') }]);
});
test('a range never runs over midnight, so each day shows its own times', () => {
  const week = openingWeek(at('2026-12-30T12:00'), [
    at('2026-12-30T23:30'),
    at('2026-12-31T00:00'),
  ]);
  assert.equal(week[0].ranges.length, 1);
  assert.equal(week[1].ranges.length, 1);
});
test('the marks have words in every language', () => {
  for (const l of ['ja', 'en', 'zh-cn'] as const)
    assert.equal(new Set((['OPEN', 'FEW', 'NONE'] as const).map((x) => op(l, x))).size, 3);
});
