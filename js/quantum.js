/* KVANT qubit engine: Aaronson-Gottesman stabilizer tableau for X, H, CNOT and
   Z measurement, plus entanglement groups and small amplitude vectors. No browser APIs. */
(function (root) {
  'use strict';
  const MAX_QUBITS = 120, MAX_AMPLITUDE_QUBITS = 4;
  const node = typeof module !== 'undefined' && module.exports;
  // Errors are KarelError from core; resolved lazily so either file can load first.
  const fail = message => { const { KarelError } = node ? require('./core') : root.KarelCore; throw new KarelError(message); };

  /* A tableau of n qubits has 2n+1 bit-packed rows of W words: destabilizers 0..n-1,
     stabilizers n..2n-1 and one scratch row 2n. Row i stands for (-1)^r[i] times the
     Pauli product with X where only x is set, Z where only z is set, Y where both are. */
  function createTableau(n) {
    if (!Number.isInteger(n) || n < 0 || n > MAX_QUBITS) fail(`Invalid qubit count ${n}.`);
    const W = Math.ceil(n / 32), rows = 2 * n + 1;
    const x = new Uint32Array(rows * W), z = new Uint32Array(rows * W), r = new Uint8Array(rows);
    for (let i = 0; i < n; i++) { x[i * W + (i >> 5)] |= 1 << (i & 31); z[(n + i) * W + (i >> 5)] |= 1 << (i & 31); }
    return { n, W, x, z, r };
  }
  function cloneTableau(t) { return { n: t.n, W: t.W, x: t.x.slice(), z: t.z.slice(), r: t.r.slice() }; }
  function checkQubit(t, q) { if (!Number.isInteger(q) || q < 0 || q >= t.n) fail(`Invalid qubit ${q}.`); }
  const bit = (a, row, W, q) => (a[row * W + (q >> 5)] >>> (q & 31)) & 1;
  function popcount(v) {
    v -= (v >>> 1) & 0x55555555;
    v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
    return Math.imul((v + (v >>> 4)) & 0x0F0F0F0F, 0x01010101) >>> 24;
  }

  function applyX(t, q) {
    checkQubit(t, q);
    for (let i = 0; i < 2 * t.n; i++) if (bit(t.z, i, t.W, q)) t.r[i] ^= 1;
  }
  function applyH(t, q) {
    checkQubit(t, q);
    const { W } = t, w = q >> 5, m = 1 << (q & 31);
    for (let i = 0; i < 2 * t.n; i++) {
      const k = i * W + w, xi = t.x[k] & m, zi = t.z[k] & m;
      if (xi && zi) t.r[i] ^= 1;
      t.x[k] = (t.x[k] & ~m) | zi; t.z[k] = (t.z[k] & ~m) | xi;
    }
  }
  function applyCnot(t, control, target) {
    checkQubit(t, control); checkQubit(t, target);
    if (control === target) fail('CNOT needs two different qubits.');
    const { W } = t, a = control, b = target;
    for (let i = 0; i < 2 * t.n; i++) {
      const xa = bit(t.x, i, W, a), za = bit(t.z, i, W, a), xb = bit(t.x, i, W, b), zb = bit(t.z, i, W, b);
      if (xa && zb && (xb ^ za ^ 1)) t.r[i] ^= 1;
      if (xa) t.x[i * W + (b >> 5)] ^= 1 << (b & 31);
      if (zb) t.z[i * W + (a >> 5)] ^= 1 << (a & 31);
    }
  }

  // Row h := row i * row h, with the phase exponent summed word by word.
  function rowsum(t, h, i) {
    const { W, x, z } = t;
    let e = 2 * (t.r[h] + t.r[i]);
    for (let k = 0; k < W; k++) {
      const x1 = x[i * W + k], z1 = z[i * W + k], x2 = x[h * W + k], z2 = z[h * W + k];
      const plus = (x1 & z1 & ~x2 & z2) | (x1 & ~z1 & x2 & z2) | (~x1 & z1 & x2 & ~z2);
      const minus = (x1 & z1 & x2 & ~z2) | (x1 & ~z1 & ~x2 & z2) | (~x1 & z1 & x2 & z2);
      e += popcount(plus) - popcount(minus);
      x[h * W + k] = x2 ^ x1; z[h * W + k] = z2 ^ z1;
    }
    t.r[h] = ((e % 4) + 4) % 4 === 0 ? 0 : 1;
  }
  function undecided(t, q) {
    checkQubit(t, q);
    for (let i = t.n; i < 2 * t.n; i++) if (bit(t.x, i, t.W, q)) return true;
    return false;
  }
  // Value of a decided qubit, computed in the scratch row; the state is unchanged.
  function decidedValue(t, q) {
    const { n, W } = t, s = 2 * n;
    t.x.fill(0, s * W, s * W + W); t.z.fill(0, s * W, s * W + W); t.r[s] = 0;
    for (let i = 0; i < n; i++) if (bit(t.x, i, W, q)) rowsum(t, s, i + n);
    return t.r[s];
  }
  function measure(t, q, random) {
    checkQubit(t, q);
    const { n, W } = t;
    let p = -1;
    for (let i = n; i < 2 * n; i++) if (bit(t.x, i, W, q)) { p = i; break; }
    if (p < 0) return { value: decidedValue(t, q), random: false };
    for (let i = 0; i < 2 * n; i++) if (i !== p && bit(t.x, i, W, q)) rowsum(t, i, p);
    t.x.copyWithin((p - n) * W, p * W, p * W + W); t.z.copyWithin((p - n) * W, p * W, p * W + W); t.r[p - n] = t.r[p];
    t.x.fill(0, p * W, p * W + W); t.z.fill(0, p * W, p * W + W);
    t.z[p * W + (q >> 5)] |= 1 << (q & 31);
    t.r[p] = random() >= 0.5 ? 1 : 0;
    return { value: t.r[p], random: true };
  }
  // Probability of reading 1.
  function probability(t, q) { return undecided(t, q) ? 0.5 : decidedValue(t, q); }

  /* Entanglement groups. Gauss-Jordan on the X part of a copy of the stabilizer rows,
     applying a local Hadamard (swap of x/z bits) to a column that has no pivot. The X
     block ends as the identity and the Z block is the adjacency of an equivalent graph
     state; its connected components are the tensor factors of the state. Components of
     one qubit (definite or unentangled) get -1, others the smallest qubit in them. */
  function groups(t) {
    const { n, W } = t;
    const x = t.x.slice(n * W, 2 * n * W), z = t.z.slice(n * W, 2 * n * W);
    const findPivot = (from, w, m) => { for (let i = from; i < n; i++) if (x[i * W + w] & m) return i; return -1; };
    const pivots = [];
    for (let q = 0; q < n; q++) {
      const w = q >> 5, m = 1 << (q & 31), rank = pivots.length;
      let pick = findPivot(rank, w, m);
      if (pick < 0) {
        for (let i = 0; i < n; i++) {
          const k = i * W + w, xi = x[k] & m, zi = z[k] & m;
          x[k] = (x[k] & ~m) | zi; z[k] = (z[k] & ~m) | xi;
        }
        pick = findPivot(rank, w, m);
      }
      if (pick < 0) continue;
      for (let k = 0; k < W; k++) {
        const a = rank * W + k, b = pick * W + k;
        [x[a], x[b]] = [x[b], x[a]]; [z[a], z[b]] = [z[b], z[a]];
      }
      for (let i = 0; i < n; i++) {
        if (i === rank || !(x[i * W + w] & m)) continue;
        for (let k = 0; k < W; k++) { x[i * W + k] ^= x[rank * W + k]; z[i * W + k] ^= z[rank * W + k]; }
      }
      pivots.push(q);
    }
    const parent = [...Array(n).keys()], find = a => (parent[a] === a ? a : (parent[a] = find(parent[a])));
    pivots.forEach((q, row) => {
      for (let p = 0; p < n; p++) if (p !== q && bit(z, row, W, p)) parent[find(p)] = find(q);
    });
    const size = Array(n).fill(0), least = Array(n).fill(n);
    for (let q = 0; q < n; q++) { const c = find(q); size[c]++; least[c] = Math.min(least[c], q); }
    return parent.map((_, q) => (size[find(q)] > 1 ? least[find(q)] : -1));
  }

  /* Real amplitudes of the undecided qubits (stabilizer states from X, H and CNOT are real).
     Every stabilizer has only Z on decided qubits, so each is replaced by its measured
     sign. The product of (I + g) / 2 over the restricted stabilizers projects onto the
     state; dependent or identity generators leave the projection unchanged, so it is
     applied to basis states until one gives a non-zero vector. */
  function amplitudes(t, qubits) {
    const { n, W } = t;
    const open = [];
    for (let q = 0; q < n; q++) if (undecided(t, q)) open.push(q);
    if (!Array.isArray(qubits) || qubits.length > MAX_AMPLITUDE_QUBITS || qubits.length !== open.length || !open.every(q => qubits.includes(q)))
      fail(`Amplitudes need exactly the undecided qubits (at most ${MAX_AMPLITUDE_QUBITS}).`);
    const ones = new Uint32Array(W);
    for (let q = 0; q < n; q++) if (!open.includes(q) && decidedValue(t, q)) ones[q >> 5] |= 1 << (q & 31);
    const count = qubits.length, size = 1 << count, generators = [];
    for (let i = n; i < 2 * n; i++) {
      let negative = t.r[i], xMask = 0, zMask = 0, ys = 0;
      for (let k = 0; k < W; k++) negative ^= popcount(t.z[i * W + k] & ones[k]) & 1;
      qubits.forEach((q, j) => {
        const b = 1 << (count - 1 - j), xb = bit(t.x, i, W, q), zb = bit(t.z, i, W, q);
        if (xb) xMask |= b;
        if (zb) zMask |= b;
        if (xb && zb) ys++;
      });
      // Y = iXZ; a real state's stabilizers carry an even number of Y.
      if (xMask || zMask) generators.push({ xMask, zMask, factor: (negative ? -1 : 1) * (ys % 4 === 2 ? -1 : 1) });
    }
    for (let start = 0; start < size; start++) {
      let v = new Float64Array(size); v[start] = 1;
      for (const g of generators) {
        const next = new Float64Array(size);
        for (let s = 0; s < size; s++) {
          if (!v[s]) continue;
          next[s] += v[s] / 2;
          next[s ^ g.xMask] += (popcount(s & g.zMask) & 1 ? -g.factor : g.factor) * v[s] / 2;
        }
        v = next;
      }
      const norm = Math.hypot(...v);
      if (norm < 1e-9) continue;
      const first = v.find(a => Math.abs(a) > 1e-9);
      return Array.from(v, a => (Math.abs(a) > 1e-9 ? a * Math.sign(first) / norm : 0));
    }
    return fail('No amplitudes found.');
  }

  const api = { MAX_QUBITS, createTableau, cloneTableau, applyX, applyH, applyCnot, measure, undecided, probability, groups, amplitudes };
  if (node) module.exports = api;
  else root.KarelQuantum = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
