'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/core'), Q = require('../js/quantum'), A = require('../js/architectures');
const city = name => Q.createCity(Q.parseArchitecture(A[name]));
const run = (world, source, name = 'T', random = Math.random) => {
  const it = C.execute(world, C.parseSource(source), name, { random });
  while (!it.next().done); return world;
};
const LIB = `PRIKAZ CELEMVZAD VLEVOVBOK VLEVOVBOK KONEC
PRIKAZ ZPET CELEMVZAD KROK CELEMVZAD KONEC
PRIKAZ SWAP PROVAZ KROK CELEMVZAD PROVAZ KROK CELEMVZAD PROVAZ KONEC
PRIKAZ CZ KROK ROZTOC ZPET PROVAZ KROK ROZTOC ZPET KONEC
PRIKAZ OBA ROZTOC KROK ROZTOC ZPET KONEC
PRIKAZ OTOCOBA OTOC KROK OTOC ZPET KONEC
PRIKAZ DIFUZE OBA OTOCOBA CZ OTOCOBA OBA KONEC
PRIKAZ TELEPORT KROK ROZTOC PROVAZ ZPET PROVAZ ROZTOC
  KDYZ JE ZNACKA KROK KDYZ JE ZNACKA KROK OTOC KONEC JINAK KROK KONEC ROZTOC OTOC ROZTOC
  KONEC JINAK KROK KDYZ JE ZNACKA KROK OTOC KONEC JINAK KROK KONEC KONEC KONEC
`;
test('OTOC and ROZTOC behave as X and H', () => {
  for (let n = 0; n < 20; n++) {
    assert.equal(Q.value(run(city('LABORATOR'), 'PRIKAZ T OTOC ZMER KONEC'), 0), 1);
    assert.equal(Q.value(run(city('LABORATOR'), 'PRIKAZ T OTOC OTOC ZMER KONEC'), 0), 0);
    assert.equal(Q.value(run(city('LABORATOR'), 'PRIKAZ T ROZTOC ROZTOC ZMER KONEC'), 0), 0);
  }
  let ones = 0; for (let n = 0; n < 400; n++) ones += Q.value(run(city('LABORATOR'), 'PRIKAZ T ROZTOC ZMER KONEC'), 0);
  assert.ok(ones > 140 && ones < 260, ones);
});
test('PROVAZ flips the target only when the control is 1, and makes an entangled pair', () => {
  assert.equal(Q.value(run(city('LABORATOR'), 'PRIKAZ T PROVAZ KONEC'), 1), 0);
  assert.equal(Q.value(run(city('LABORATOR'), 'PRIKAZ T OTOC PROVAZ KONEC'), 1), 1);
  const seen = new Set();
  for (let n = 0; n < 200; n++) {
    const world = run(city('LABORATOR'), 'PRIKAZ T ROZTOC PROVAZ ZMER KONEC');
    assert.notEqual(Q.value(world, 1), null);              // the partner became definite at once
    assert.equal(Q.value(world, 1), Q.value(world, 0)); seen.add(Q.value(world, 0));
  }
  assert.deepEqual([...seen].sort(), [0, 1]);
});
test('a taught swap exchanges 1 and 0', () => {
  const world = run(city('LABORATOR'), LIB + 'PRIKAZ T OTOC SWAP KONEC');
  assert.deepEqual([Q.value(world, 0), Q.value(world, 1)], [0, 1]);
});
test('teleportation over three qubits', () => {
  for (let n = 0; n < 50; n++) {
    assert.equal(Q.value(run(city('LABORATOR'), LIB + 'PRIKAZ T OTOC TELEPORT KONEC'), 2), 1);
    assert.equal(Q.value(run(city('LABORATOR'), LIB + 'PRIKAZ T ROZTOC TELEPORT ROZTOC KONEC'), 2), 0);
  }
});
test('two-qubit search finds every hidden answer with certainty', () => {
  const oracles = { '11': 'CZ', '00': 'OTOCOBA CZ OTOCOBA', '01': 'OTOC CZ OTOC', '10': 'KROK OTOC ZPET CZ KROK OTOC ZPET' };
  for (const [answer, oracle] of Object.entries(oracles)) for (let n = 0; n < 20; n++) {
    const world = run(city('LABORATOR'), LIB + `PRIKAZ T OBA ${oracle} DIFUZE ZMER KROK ZMER KONEC`);
    assert.equal(`${Q.value(world, 0)}${Q.value(world, 1)}`, answer);
  }
});
test('ZNACKA measures a spinning coin and QUBIT never changes anything', () => {
  for (let n = 0; n < 50; n++) {
    const world = run(city('LABORATOR'), 'PRIKAZ T ROZTOC KDYZ JE ZNACKA KROK KONEC JINAK KONEC KONEC');
    assert.equal(world.x, Q.value(world, 0) === 1 ? 4 : 3);
  }
  const world = run(city('LABORATOR'), 'PRIKAZ T ROZTOC KONEC'), before = JSON.stringify(Q.cloneTableau(world.state));
  assert.equal(C.condition(world, 'QUBIT'), true); assert.equal(C.condition(world, 'PLNO'), false);
  assert.equal(JSON.stringify(Q.cloneTableau(world.state)), before);
  world.direction = 1; C.primitive(world, 'KROK'); assert.equal(C.condition(world, 'QUBIT'), false);
  C.primitive(world, 'POLOZ'); assert.equal(C.condition(world, 'QUBIT'), false);
});

test('KDYZ and DOKUD yields name the condition they tested', () => {
  const steps = [...C.execute(city('LABORATOR'), C.parseSource('PRIKAZ T KDYZ JE ZNACKA KROK KONEC DOKUD NENI QUBIT KROK KONEC KONEC'), 'T')];
  assert.deepEqual(steps.filter(step => step.type === 'control' && step.name !== 'T').map(step => [step.name, step.condition]),
    [['KDYZ', 'ZNACKA'], ['DOKUD', 'QUBIT']]);
});
test('VLQ: carrying keeps the state and far houses entangle through the avenue', () => {
  const keep = run(city('VLQ'), 'PRIKAZ T VLEVOVBOK KROK ROZTOC ZVEDNI VLEVOVBOK VLEVOVBOK KROK POLOZ ROZTOC KONEC');
  assert.equal(Q.value(keep, 22), 0);
  const far = `PRIKAZ T OPAKUJ 11 KRAT KROK KONEC VLEVOVBOK KROK ZVEDNI VLEVOVBOK VLEVOVBOK KROK VLEVOVBOK VLEVOVBOK VLEVOVBOK
    OPAKUJ 11 KRAT KROK KONEC POLOZ ROZTOC VLEVOVBOK PROVAZ ZVEDNI VLEVOVBOK OPAKUJ 11 KRAT KROK KONEC VLEVOVBOK KROK POLOZ KONEC`;
  for (let n = 0; n < 50; n++) {
    const world = run(city('VLQ'), far);
    assert.equal(world.coins[0], world.arch.homes[0]);
    const a = Q.measure(world.state, 0, Math.random).value; assert.equal(Q.measure(world.state, 23, Math.random).value, a);
  }
});
test('every error stops the run with its message', () => {
  const cases = [
    ['LABORATOR', 'VLEVOVBOK KROK OTOC', 'Tady není qubit.'],
    ['LABORATOR', 'VLEVOVBOK PROVAZ', 'Přede mnou není qubit.'],
    ['VLQ', 'VLEVOVBOK KROK VLEVOVBOK VLEVOVBOK VLEVOVBOK PROVAZ', 'Tyto qubity nejsou propojeny.'],
    ['VLQ', 'VLEVOVBOK KROK ZVEDNI VLEVOVBOK VLEVOVBOK VLEVOVBOK KROK POLOZ', 'Sem qubit položit nemohu.'],
    ['VLQ', 'VLEVOVBOK KROK ZVEDNI VLEVOVBOK VLEVOVBOK VLEVOVBOK KROK ZVEDNI', 'Už nesu qubit.'],
    ['VLQ', 'VLEVOVBOK KROK ZVEDNI VLEVOVBOK VLEVOVBOK KROK POLOZ KROK ZVEDNI', 'Rezonátor je obsazen.'],
    ['LABORATOR', 'ZVEDNI', 'V tomto městě se qubity nepřesouvají.'],
    ['LABORATOR', 'POLOZ', 'Na qubit značku položit nemohu.'],
  ];
  for (const [name, body, message] of cases) assert.throws(() => run(city(name), `PRIKAZ T ${body} KONEC`), { message });
  const classic = C.createWorld(), before = JSON.stringify(classic);
  assert.throws(() => run(classic, 'PRIKAZ T KROK OTOC KONEC'), { message: 'Tento příkaz umím jen v kvantovém městě.' });
  assert.equal(JSON.stringify(classic), before);
});
test('ZVEDNI while carrying refuses on every cell and leaves markers alone', () => {
  const carry = 'PRIKAZ T VLEVOVBOK KROK ZVEDNI KROK ZVEDNI KONEC';
  assert.throws(() => run(city('VLQ'), carry), { message: 'Už nesu qubit.' });
  const world = city('VLQ'); world.cells[C.index(2, 11)] = 1;
  assert.throws(() => run(world, carry), { message: 'Už nesu qubit.' });
  assert.equal(world.cells[C.index(2, 11)], 1); assert.equal(world.carried, 22);
});
test('RADA moves a value along the line with taught swaps', () => {
  const world = run(city('RADA'), LIB + 'PRIKAZ T OTOC SWAP KROK SWAP KONEC');
  assert.deepEqual([0, 1, 2].map(q => Q.value(world, q)), [0, 0, 1]);
});
test('MRIZKA steps stay fast with every qubit entangled', () => {
  const world = city('MRIZKA');
  for (let q = 0; q < 120; q++) Q.applyH(world.state, q);
  for (let q = 0; q < 119; q++) Q.applyCnot(world.state, q, q + 1);
  const start = performance.now();
  run(world, 'PRIKAZ T OPAKUJ 11 KRAT ROZTOC PROVAZ ZMER KROK KONEC KONEC');
  assert.ok(performance.now() - start < 200);
});
test('every built-in architecture parses with its qubit count and round-trips', () => {
  const counts = { LABORATOR: 3, PETKA: 5, RADA: 12, KRUH: 16, VLQ: 24, OPRAVA: 25, CTVEREC: 54, PLAST: 73, MRIZKA: 120, IONTY: 20, DRAHA: 16, ATOMY: 60 };
  assert.deepEqual(A.ORDER, Object.keys(counts));
  for (const [name, count] of Object.entries(counts)) {
    const arch = Q.parseArchitecture(A[name]);
    assert.equal(arch.homes.length, count, name); assert.equal(Q.formatArchitecture(arch), A[name]);
  }
  assert.ok(Q.linkList(Q.parseArchitecture(A.KRUH)).length === 16);
});
test('IONTY entangles any two coins by carrying one next to the other', () => {
  // Karel starts in the free row A6: fetch house 1 (A5), set it down on J6 above house 20 (J7), ROZTOC, PROVAZ, carry it back.
  const program = `PRIKAZ T VLEVOVBOK KROK ZVEDNI VLEVOVBOK VLEVOVBOK KROK VLEVOVBOK OPAKUJ 9 KRAT KROK KONEC POLOZ ROZTOC
    VLEVOVBOK VLEVOVBOK VLEVOVBOK PROVAZ VLEVOVBOK ZVEDNI VLEVOVBOK VLEVOVBOK OPAKUJ 9 KRAT KROK KONEC VLEVOVBOK VLEVOVBOK VLEVOVBOK KROK POLOZ KONEC`;
  const seen = new Set();
  for (let n = 0; n < 50; n++) {
    const world = run(city('IONTY'), program);
    assert.equal(world.coins[0], world.arch.homes[0]); assert.equal(world.carried, -1);
    const a = Q.measure(world.state, 0, Math.random).value;
    assert.equal(Q.measure(world.state, 19, Math.random).value, a); seen.add(a);
  }
  assert.deepEqual([...seen].sort(), [0, 1]);
});
test('DRAHA links only inside the gate zone', () => {
  // Karel starts inside the loop at D5. Carry D4 to E5 and E4 to F5: the two coins in the gate zone link.
  const program = `PRIKAZ T KROK ZVEDNI VLEVOVBOK VLEVOVBOK KROK VLEVOVBOK KROK POLOZ
    VLEVOVBOK KROK ZVEDNI VLEVOVBOK VLEVOVBOK KROK VLEVOVBOK KROK POLOZ ROZTOC VLEVOVBOK VLEVOVBOK PROVAZ KONEC`;
  for (let n = 0; n < 50; n++) {
    const world = run(city('DRAHA'), program);
    assert.deepEqual([world.coins[1], world.coins[2]], [C.index(4, 4), C.index(5, 4)]);
    const a = Q.measure(world.state, 1, Math.random).value;
    assert.equal(Q.measure(world.state, 2, Math.random).value, a);
  }
  // Two neighbouring track houses (D4 and C4) are not in the zone.
  assert.throws(() => run(city('DRAHA'), 'PRIKAZ T KROK VLEVOVBOK PROVAZ KONEC'), { message: 'Tyto qubity nejsou propojeny.' });
});
test('MRIZKA and RADA refuse moving coins', () => {
  for (const name of ['MRIZKA', 'RADA']) assert.throws(() => run(city(name), 'PRIKAZ T ZVEDNI KONEC'), { message: 'V tomto městě se qubity nepřesouvají.' });
});
test('every built-in city description is Czech with diacritics, round-trips and has an English phrase', () => {
  const sandbox = { window: {} };
  require('node:vm').runInNewContext(require('node:fs').readFileSync(require('node:path').join(__dirname, '../locales/en.js'), 'utf8'), sandbox);
  const { phrases } = sandbox.window.KarelLocales.en;
  for (const name of A.ORDER) {
    const arch = Q.parseArchitecture(A[name]);
    assert.match(arch.description, /[áčďéěíňóřšťúůýž]/, name);
    assert.equal(Q.formatArchitecture(arch), A[name], name);
    assert.equal(typeof phrases[arch.description], 'string', name);
  }
});
