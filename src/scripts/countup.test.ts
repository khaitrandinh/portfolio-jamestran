import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatCount } from './countup.ts';

test('t=0 returns from', () => {
  assert.equal(formatCount(6.5, 0.4, 0, 1), '6.5');
});
test('t=1 returns exactly to', () => {
  assert.equal(formatCount(6.5, 0.4, 1, 1), '0.4');
  assert.equal(formatCount(0, 45, 1, 0), '45');
});
test('t=0.5 is strictly between from and to', () => {
  const v = Number(formatCount(0, 100, 0.5, 2));
  assert.ok(v > 0 && v < 100);
  const d = Number(formatCount(6.5, 0.4, 0.5, 2));
  assert.ok(d < 6.5 && d > 0.4);
});
test('t is clamped', () => {
  assert.equal(formatCount(0, 100, 2, 0), '100');
  assert.equal(formatCount(0, 100, -1, 0), '0');
});
