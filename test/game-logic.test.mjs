import { test } from 'node:test';
import assert from 'node:assert/strict';
import { smooth, normalizeTrace, updateWindow, isCatch, scoreRound, selectedIndex } from '../src/game-logic.mjs';
test('smooth ignores non-finite samples', () => {
  assert.equal(smooth(1, NaN), 1);
  assert.equal(smooth(NaN, 2), 2);
  assert.ok(Math.abs(smooth(0, 1, 0.5) - 0.5) < 1e-9);
});
test('normalizeTrace centres until calibration has spread', () => {
  assert.equal(normalizeTrace(5, { min: 5, max: 5 }), 0.5);
  assert.equal(normalizeTrace(0, { min: 0, max: 10 }), 0);
  assert.equal(normalizeTrace(10, { min: 0, max: 10 }), 1);
  assert.equal(normalizeTrace(99, { min: 0, max: 10 }), 1);
});
test('updateWindow expands and decays', () => {
  let w = updateWindow(null, 0);
  w = updateWindow(w, 10);
  assert.equal(w.max, 10);
  assert.ok(Math.abs(w.min - 0.02) < 1e-9);
});
test('catch tolerance and scoring', () => {
  assert.equal(isCatch(0.5, 0.6), true);
  assert.equal(isCatch(0.5, 0.9), false);
  assert.equal(scoreRound(3, 1).accuracy, 75);
  assert.equal(selectedIndex(1, 3), 2);
});
