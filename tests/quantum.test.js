'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Q = require('../js/quantum');
const S = Math.SQRT1_2, close = (a, b) => assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9), `${a} != ${b}`);
const alternate = () => { let n = 0; return () => (n++ % 2 ? 0.9 : 0.1); };
test('X flips a qubit and H twice is the identity', () => {
  const t = Q.createTableau(1); Q.applyX(t, 0); assert.equal(Q.measure(t, 0, Math.random).value, 1);
  const u = Q.createTableau(1); Q.applyH(u, 0); Q.applyH(u, 0);
  assert.equal(Q.undecided(u, 0), false); assert.deepEqual(Q.measure(u, 0, Math.random), { value: 0, random: false });
});
test('H makes a qubit undecided and measurement settles it', () => {
  const t = Q.createTableau(1); Q.applyH(t, 0);
  assert.equal(Q.probability(t, 0), 0.5);
  assert.deepEqual(Q.measure(t, 0, () => 0.9), { value: 1, random: true });
  assert.equal(Q.probability(t, 0), 1);
});
test('a Bell pair always measures equal and both values occur', () => {
  const random = alternate(), seen = new Set();
  for (let n = 0; n < 200; n++) {
    const t = Q.createTableau(2); Q.applyH(t, 0); Q.applyCnot(t, 0, 1);
    const a = Q.measure(t, 0, random).value;
    assert.equal(Q.undecided(t, 1), false); assert.equal(Q.measure(t, 1, random).value, a); seen.add(a);
  }
  assert.deepEqual([...seen].sort(), [0, 1]);
});
test('entanglement groups separate pairs from product qubits', () => {
  const t = Q.createTableau(5); Q.applyH(t, 0); Q.applyCnot(t, 0, 1); Q.applyH(t, 2); Q.applyH(t, 3); Q.applyCnot(t, 3, 4);
  const g = Q.groups(t);
  assert.equal(g[0], g[1]); assert.equal(g[3], g[4]); assert.notEqual(g[0], g[3]); assert.equal(g[2], -1); assert.notEqual(g[0], -1);
  Q.measure(t, 0, () => 0.1);
  assert.deepEqual(Q.groups(t).slice(0, 2), [-1, -1]);
});
test('amplitudes show interference signs and factor out definite qubits', () => {
  const a = Q.createTableau(1); Q.applyH(a, 0); close(Q.amplitudes(a, [0]), [S, S]);
  const b = Q.createTableau(1); Q.applyX(b, 0); Q.applyH(b, 0); close(Q.amplitudes(b, [0]), [S, -S]);
  const c = Q.createTableau(3); Q.applyX(c, 2); Q.applyH(c, 0); Q.applyCnot(c, 0, 1); close(Q.amplitudes(c, [0, 1]), [S, 0, 0, S]);
  assert.throws(() => Q.amplitudes(c, [0]));
});
test('120 entangled qubits stay fast', () => {
  const t = Q.createTableau(120);
  for (let q = 0; q < 120; q++) Q.applyH(t, q);
  for (let q = 0; q < 119; q++) Q.applyCnot(t, q, q + 1);
  for (let q = 119; q > 0; q--) Q.applyCnot(t, q, q - 1);
  let start = performance.now(); Q.groups(t); assert.ok(performance.now() - start < 50);
  start = performance.now(); for (let q = 0; q < 120; q++) Q.measure(t, q, Math.random);
  assert.ok((performance.now() - start) / 120 < 5);
});
