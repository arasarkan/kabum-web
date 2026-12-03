import test from 'node:test';
import assert from 'node:assert/strict';
import { isRound } from '../src/shapes.js';

const ring = (n, r, wobble = 0, turns = 1) => Array.from({ length: n }, (_, i) => {
  const a = (i / (n - 1)) * Math.PI * 2 * turns, k = r * (1 + wobble * Math.sin(a * 3));
  return { x: 150 + Math.cos(a) * k, y: 150 + Math.sin(a) * k };
});

test('a fair circle counts, scribbles and half circles do not', () => {
  assert.ok(isRound(ring(60, 100), 300));
  assert.ok(isRound(ring(60, 100, 0.12), 300));
  assert.ok(!isRound(ring(60, 100, 0.45), 300));
  assert.ok(!isRound(ring(60, 100, 0, 0.6), 300));
  assert.ok(!isRound(ring(60, 20), 300));
  assert.ok(!isRound(Array.from({ length: 40 }, (_, i) => ({ x: i * 5, y: 100 })), 300));
});
