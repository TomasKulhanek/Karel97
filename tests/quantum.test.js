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

const A = require('../js/architectures'), C = require('../js/core');
test('VLQ has 24 houses in reading order, house-avenue links and starts at E12 facing north', () => {
  const arch = Q.parseArchitecture(A.VLQ);
  assert.equal(arch.name, 'VLQ'); assert.equal(arch.homes.length, 24);
  assert.deepEqual(arch.homes.slice(0, 3), [C.index(3, 0), C.index(5, 0), C.index(3, 1)]);
  assert.equal(Q.linkList(arch).length, 24);
  assert.ok(Q.linked(arch, C.index(4, 5), C.index(3, 5)) && !Q.linked(arch, C.index(3, 5), C.index(3, 6)));
  assert.deepEqual(arch.start, { x: 4, y: 11, direction: 1 });
  assert.equal(arch.links, 'REZONATOR'); assert.equal(arch.moving, 'NE'); assert.equal(arch.kinds[C.index(4, 0)], 'R');
  assert.equal(arch.resonators.length, 1);
});
test('MRIZKA has 120 houses and 218 links; LABORATOR and RADA as specified', () => {
  const grid = Q.parseArchitecture(A.MRIZKA);
  assert.equal(grid.homes.length, 120); assert.equal(Q.linkList(grid).length, 218); assert.equal(grid.resonators.length, 0);
  const lab = Q.parseArchitecture(A.LABORATOR);
  assert.deepEqual(lab.homes, [C.index(3, 5), C.index(4, 5), C.index(5, 5)]); assert.deepEqual(lab.start, { x: 3, y: 5, direction: 0 });
  const row = Q.parseArchitecture(A.RADA);
  assert.equal(row.homes.length, 12); assert.equal(Q.linkList(row).length, 11); assert.equal(row.moving, 'NE');
  assert.deepEqual(A.ORDER, ['LABORATOR', 'PETKA', 'RADA', 'KRUH', 'VLQ', 'OPRAVA', 'CTVEREC', 'PLAST', 'MRIZKA', 'IONTY', 'DRAHA', 'ATOMY']);
});
test('architecture text round-trips and settings are tolerant of case and diacritics', () => {
  for (const name of ['LABORATOR', 'RADA', 'VLQ', 'MRIZKA']) assert.equal(Q.formatArchitecture(Q.parseArchitecture(A[name])), A[name]);
  const loose = A.LABORATOR.replace('SPOJENI: SOUSEDE', 'spojení: sousedé').replace('PRESOUVANI: NE', 'Přesouvání: ne');
  assert.deepEqual(Q.parseArchitecture(loose), Q.parseArchitecture(A.LABORATOR));
});
test('tolerant of CRLF and spacing', () => {
  const windows = A.VLQ.replace(/\n/g, '  \r\n').replace(/\. \. \./g, '.\t.\t.');
  assert.deepEqual(Q.parseArchitecture(windows), Q.parseArchitecture(A.VLQ));
});
test('faulty architecture files name the line and the problem', () => {
  const lines = A.LABORATOR.split('\n'), mapAt = lines.indexOf('MAPA:');
  const withLine = (n, value) => lines.map((line, i) => (i === n ? value : line)).join('\n');
  assert.throws(() => Q.parseArchitecture(withLine(mapAt + 3, '. . . X . . . . . .')), new RegExp(`Řádek ${mapAt + 4}: neznámý znak X`));
  assert.throws(() => Q.parseArchitecture(withLine(mapAt + 3, '. . .')), new RegExp(`Řádek ${mapAt + 4}: mapa musí mít`));
  assert.throws(() => Q.parseArchitecture(lines.filter(line => !line.startsWith('KAREL')).join('\n')), /Chybí nastavení KAREL/);
  assert.throws(() => Q.parseArchitecture(A.LABORATOR.replace('SPOJENI: SOUSEDE', 'SPOJENI: SEZNAM\nSPOJ: D6-F6')), /Řádek \d+: políčka D6-F6 nejsou sousedé/);
  assert.throws(() => Q.parseArchitecture(A.LABORATOR.replace('KAREL: D6', 'KAREL: K6')), /Řádek \d+: neplatná hodnota K6/);
  // Map rows without the MAPA: line above them: the missing setting is named, not the first row.
  assert.throws(() => Q.parseArchitecture(A.LABORATOR.replace('MAPA:\n', '')), error => error.message === 'Chybí nastavení MAPA.');
});
test('a new city starts with every coin home and 0', () => {
  const world = Q.createCity(Q.parseArchitecture(A.VLQ));
  assert.equal(world.coins.length, 24); assert.equal(world.carried, -1);
  assert.deepEqual([world.x, world.y, world.direction], [4, 11, 1]);
  assert.ok(world.coins.every((cell, q) => cell === world.arch.homes[q] && Q.value(world, q) === 0));
});
