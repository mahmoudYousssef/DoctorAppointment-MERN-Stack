import test from 'node:test';
import assert from 'node:assert/strict';
import { clinicDay, slotsForDay } from '../services/slots.js';

test('generates twelve half-hour Cairo slots and respects summer time', () => {
  const winter = slotsForDay('2026-12-20', new Date('2026-12-19T12:00Z'));
  const summer = slotsForDay('2026-07-19', new Date('2026-07-18T12:00Z'));
  assert.equal(winter.length, 12);
  assert.equal(winter[0].toISOString(), '2026-12-20T07:00:00.000Z');
  assert.equal(winter.at(-1).toISOString(), '2026-12-20T12:30:00.000Z');
  assert.equal(summer[0].toISOString(), '2026-07-19T06:00:00.000Z');
});

test('rejects impossible dates and dates outside the window, closes on Friday and Saturday, and skips past times', () => {
  const now = new Date('2026-12-20T07:30Z');
  for (const invalid of ['2026-02-30', '2026-12-19', '2027-01-20']) assert.equal(slotsForDay(invalid, now), null);
  assert.deepEqual(slotsForDay('2026-12-25', now), []);
  assert.deepEqual(slotsForDay('2026-12-26', now), []);
  assert.equal(slotsForDay('2026-12-20', now)[0].toISOString(), '2026-12-20T08:00:00.000Z');
  assert.equal(clinicDay(new Date('2026-12-19T22:00Z')), '2026-12-20');
});
