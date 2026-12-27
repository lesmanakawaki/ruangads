import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VOUCHER_DURATION_MS,
  computeRemainingSeconds,
  formatTimerParts,
  resolveRollingDeadline,
} from './voucherTimerLogic';

test('resolveRollingDeadline initializes 15 minutes when storage is empty or invalid', () => {
  const now = 1_700_000_000_000;
  const empty = resolveRollingDeadline(null, now);
  assert.equal(empty.didReset, true);
  assert.equal(empty.deadline, now + VOUCHER_DURATION_MS);

  const nan = resolveRollingDeadline(Number.NaN, now);
  assert.equal(nan.didReset, true);
  assert.equal(nan.deadline, now + VOUCHER_DURATION_MS);
});

test('resolveRollingDeadline preserves active deadline within 15 minutes', () => {
  const now = 1_700_000_000_000;
  const active = now + 5 * 60 * 1000;
  const result = resolveRollingDeadline(active, now);
  assert.equal(result.didReset, false);
  assert.equal(result.deadline, active);
});

test('resolveRollingDeadline auto-resets expired or oversized (>15m) deadlines', () => {
  const now = 1_700_000_000_000;
  const expired = resolveRollingDeadline(now, now);
  assert.equal(expired.didReset, true);
  assert.equal(expired.deadline, now + VOUCHER_DURATION_MS);

  const past = resolveRollingDeadline(now - 5000, now);
  assert.equal(past.didReset, true);
  assert.equal(past.deadline, now + VOUCHER_DURATION_MS);

  const legacy30m = resolveRollingDeadline(now + 28 * 60 * 1000, now);
  assert.equal(legacy30m.didReset, true);
  assert.equal(legacy30m.deadline, now + VOUCHER_DURATION_MS);
});

test('computeRemainingSeconds and formatTimerParts format 15-minute countdown accurately', () => {
  const now = 1_700_000_000_000;
  assert.equal(computeRemainingSeconds(now + VOUCHER_DURATION_MS, now), 900);
  assert.deepEqual(formatTimerParts(900), {
    minutes: '15',
    seconds: '00',
    formatted: '15:00',
  });
  assert.deepEqual(formatTimerParts(599), {
    minutes: '09',
    seconds: '59',
    formatted: '09:59',
  });
  assert.deepEqual(formatTimerParts(0), {
    minutes: '00',
    seconds: '00',
    formatted: '00:00',
  });
});
