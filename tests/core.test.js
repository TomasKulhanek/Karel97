'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/core');
const exampleKar = fs.readFileSync(path.join(__dirname, '../VZOR.KAR'));
const exampleMes = fs.readFileSync(path.join(__dirname, '../KAREL.MES'));
const run = (world, commands, name, max = 100000) => {
  const iterator = C.execute(world, commands, name, { random: () => 0.7 });
  for (let n = 0; n < max; n++) if (iterator.next().done) return world;
  throw new Error('Execution did not finish within test budget');
};

test('original city is column-major and round-trips all 120 cells', () => {
  const world = C.createWorld(); world.cells = C.decodeMes(exampleMes);
  assert.equal(world.cells[C.index(0, 0)], 255);
  assert.equal(world.cells[C.index(0, 11)], 9);
  assert.deepEqual(Buffer.from(C.encodeMes(world)), exampleMes);
  assert.throws(() => C.decodeMes([0, 1]), /120/);
  assert.throws(() => C.decodeMes(new Uint8Array(120).fill(10)), /120/);
});
test('movement, counterclockwise orientation, walls, and marker limits', () => {
  const world = C.createWorld();
  C.primitive(world, 'KROK'); assert.equal(world.x, 1);
  C.primitive(world, 'VLEVOVBOK'); assert.equal(world.direction, 1);
  C.primitive(world, 'KROK'); assert.equal(world.y, 10);
  world.cells[C.index(1, 9)] = 255;
  assert.throws(() => C.primitive(world, 'KROK', { random: () => 0 }), /Narazil/);
  assert.equal(world.y, 10);
  for (let n = 0; n < 9; n++) C.primitive(world, 'POLOZ');
  assert.throws(() => C.primitive(world, 'POLOZ', { random: () => 0 }));
  for (let n = 0; n < 9; n++) C.primitive(world, 'ZVEDNI');
  assert.throws(() => C.primitive(world, 'ZVEDNI', { random: () => 0 }), /zvednout/);
});
test('runtime Karel errors rotate through every variant of their kind', () => {
  const seen = new Set();
  for (let n = 0; n < 500; n++) {
    const world = C.createWorld();
    world.cells[C.index(1, 11)] = C.WALL;
    try { C.primitive(world, 'KROK'); } catch (error) { seen.add(error.message); }
  }
  assert.deepEqual([...seen].sort(), [...C.KAREL_VARIANTS.wall].sort());
  assert.equal(C.variant('deep', { random: () => 0 }), 'Už mě to nebaví, příště to nedělej.');
});
test('conditions and negation, including Ctrl and randomness', () => {
  const world = C.createWorld();
  assert.equal(C.condition(world, 'VYCHOD'), true);
  assert.equal(C.condition(world, 'ZED'), false);
  assert.equal(C.condition(world, 'ZED', true), true);
  assert.equal(C.condition(world, 'STISKNUTO', false, { control: true }), true);
  assert.equal(C.condition(world, 'NAHODA', false, { random: () => 0.2 }), true);
  assert.equal(C.condition(world, 'NAHODA', true, { random: () => 0.2 }), false);
});
test('the supplied 9-command dictionary decodes calls, condition operands and recursion', () => {
  const commands = C.decodeKar(exampleKar);
  assert.deepEqual(commands.map(c => c.name), ['VZAD','CELEM-VZAD','VPRAVO-VBOK','VYBER','SBIREJ','VYPLN','PLN','VYROZTROUS','ROZTROUS']);
  assert.equal(commands[4].body[1].condition, 'ZED');
  assert.equal(commands[4].body[1].negated, true);
  assert.equal(commands[4].body[1].body[1].name, 'SBIREJ');
  assert.deepEqual(C.decodeKar(C.encodeKar(commands)), commands);
  assert.deepEqual(C.parseSource(C.formatSource(commands)), commands);
});
test('original recursive SBIREJ clears the supplied maze and restores pose', () => {
  const world = C.createWorld(); world.cells = C.decodeMes(exampleMes);
  const original = world.cells.slice();
  run(world, C.decodeKar(exampleKar), 'SBIREJ');
  assert.equal(world.cells.filter(n => n > 0 && n < 255).length, 0);
  assert.deepEqual(world.cells.map(n => n === 255), original.map(n => n === 255));
  assert.deepEqual([world.x, world.y, world.direction], [0,11,0]);
});
test('original recursive PLN fills all reachable maze cells to nine', () => {
  const world = C.createWorld(); world.cells = C.decodeMes(exampleMes).map(n => n === 255 ? 255 : 0);
  run(world, C.decodeKar(exampleKar), 'PLN');
  assert.equal(world.cells.filter(n => n === 0).length, 0);
  assert.deepEqual([world.x, world.y, world.direction], [0,11,0]);
});
test('nested repeat and while execute structured source and survive binary export', () => {
  const commands = C.parseSource(`PRIKAZ ROH ZNAMENA
    OPAKUJ 2 KRAT
      DOKUD NENI ZED
        KROK
      KONEC
      VLEVOVBOK
    KONEC
  KONEC`);
  const world = run(C.createWorld(), C.decodeKar(C.encodeKar(commands)), 'ROH');
  assert.deepEqual([world.x,world.y,world.direction], [9,0,2]);
});
test('if/else takes only one branch and supports both source spellings', () => {
  for (const separator of ['JINAK','KONEC JINAK']) {
    const commands = C.parseSource(`PRIKAZ ZKOUSKA KDYZ JE ZNACKA ZVEDNI ${separator} POLOZ KONEC KONEC`);
    const world = run(C.createWorld(), commands, 'ZKOUSKA');
    assert.equal(world.cells[11], 1); run(world, commands, 'ZKOUSKA'); assert.equal(world.cells[11], 0);
  }
});
test('infinite control-only loops yield so the browser can cancel them', () => {
  const commands = C.parseSource('PRIKAZ NAVZDY DOKUD JE VYCHOD KONEC KONEC');
  const iterator = C.execute(C.createWorld(), commands, 'NAVZDY');
  for (let n = 0; n < 1000; n++) assert.equal(iterator.next().done, false);
  assert.equal(iterator.return().done, true);
});
test('recursive calls are bounded without a JavaScript call-stack overflow', () => {
  const commands = C.parseSource('PRIKAZ REKURZE REKURZE KONEC');
  assert.throws(() => run(C.createWorld(), commands, 'REKURZE'), /(?:1280|nebaví|opakuje)/);
});
test('source validation rejects partial blocks, bad counts and unresolved calls', () => {
  assert.throws(() => C.parseSource('PRIKAZ TEST OPAKUJ 256 KROK KONEC KONEC'), /255/);
  assert.throws(() => C.parseSource('PRIKAZ TEST DOKUD JE ZED KROK'), /KONEC|dokon/);
  assert.throws(() => C.validateCommands(C.parseSource('PRIKAZ TEST NEZNAMY KONEC')), /Neznámý/);
  assert.equal(C.resolve('KR.', C.PRIMITIVES), 'KROK');
  assert.throws(() => C.resolve('V.', ['VZAD','VPRAVO']), /Nejednozna/);
});
test('truncated and malformed KAR files never produce a partial dictionary', () => {
  assert.throws(() => C.decodeKar(exampleKar.subarray(0, 20)));
  assert.throws(() => C.decodeKar(Buffer.from('BAD\0\x09\xff\x0c\0\0', 'binary')));
  assert.throws(() => C.decodeKar(Buffer.from('BAD\0\xff\0\x0c\0\0', 'binary')));
});

const trace = (commands, name, world = C.createWorld()) => {
  const out = [], it = C.execute(world, commands, name, { random: () => 0.7 });
  for (let r = it.next(); !r.done; r = it.next()) out.push(r.value);
  return out;
};
test('execution reports the current source line of nested blocks', () => {
  const commands = C.parseSource('PRIKAZ T OPAKUJ 2 KRAT KDYZ JE ZED VLEVOVBOK KONEC JINAK KROK KONEC KONEC KONEC');
  assert.deepEqual(trace(commands, 'T').map(v => [v.name, v.at.command, v.at.line, v.at.depth]), [
    ['T', 'T', 0, 1], ['OPAKUJ', 'T', 1, 1], ['KDYZ', 'T', 2, 1], ['KROK', 'T', 5, 1],
    ['OPAKUJ', 'T', 1, 1], ['KDYZ', 'T', 2, 1], ['KROK', 'T', 5, 1],
  ]);
  assert.equal(C.formatCommand(commands[0]).split('\n')[5].trim(), 'KROK');
});
test('execution reports recursion depth and a null position for bare primitives', () => {
  const commands = C.parseSource('PRIKAZ R DOKUD NENI ZED KROK R KONEC KONEC');
  const steps = trace(commands, 'R').filter(v => v.type === 'primitive');
  assert.deepEqual(steps.map(v => v.at.depth), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.ok(steps.every(v => v.at.command === 'R' && v.at.line === 2));
  assert.equal(trace([], 'KROK')[0].at, null);
});
test('execution errors carry the failing position', () => {
  const wall = C.parseSource('PRIKAZ Z OPAKUJ 10 KRAT KROK KONEC KONEC');
  assert.throws(() => trace(wall, 'Z'), error => {
    assert.deepEqual(error.at, { command: 'Z', line: 2, depth: 1 }); return true;
  });
  const deep = C.parseSource('PRIKAZ REKURZE REKURZE KONEC');
  assert.throws(() => trace(deep, 'REKURZE'), error => {
    assert.equal(error.at.command, 'REKURZE'); assert.equal(error.at.line, 1);
    assert.ok(error.at.depth > 1000 && error.at.depth < 1280); return true;
  });
});
test('LADENI is a reserved word', () => {
  assert.ok(C.RESERVED.includes('LADENI'));
  assert.throws(() => C.parseSource('PRIKAZ LADENI KROK KONEC'));
});
