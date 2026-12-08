# KVANT Mode, Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A fifth mode, KVANT, where a blue Karel walks a quantum city and runs `OTOC`, `ROZTOC`, `PROVAZ`, `ZMER` on exactly simulated qubits laid out by selectable architectures (default VLQ).

**Architecture:** A new browser-free engine `js/quantum.js` holds the stabilizer tableau, the architecture text format and the quantum-city rules; `js/architectures.js` holds the built-in cities as text. `core.js` gains the vocabulary and delegates quantum primitives and conditions to the engine when the world is a quantum city; `app.js` adds the mode, screens and drawing.

**Tech Stack:** Plain browser JS (no build, no modules), Node built-in test runner, Python Playwright browser tests run in WSL.

**Spec:** `docs/superpowers/specs/2026-12-08-kvant-phase1-design.md`, requirements in `QUANTUM_MODE.md` (the design rules where it is more specific).

## Global Constraints

- `index.html` runs from `file://`: no build, npm deps, ES modules or local `fetch()`. Script order becomes `js/core.js` → `js/quantum.js` → `js/architectures.js` → `js/original-data.js` → `locales/*.js` → `js/app.js`; update the order line in `AGENTS.md`.
- `js/core.js`, `js/quantum.js`, `js/architectures.js` stay browser-free: `window.KarelCore` / `window.KarelQuantum` / `window.KarelArchitectures` in the browser, CommonJS in Node. `core.js` reaches the engine lazily at call time: `root.KarelQuantum || require('./quantum')`.
- Classic modes, classic files and DOS compatibility unchanged. Existing checks keep passing; the only allowed edit to an existing check is the `.screen-control` count in `tests/browser.py` (the fifth tab adds one control).
- Stored work, AST vocabulary and exports stay canonical Czech. Labels without diacritics (`OTOC`, `ROZTOC`, `PROVAZ`, `ZMER`, `QUBIT`, `KVANT`); messages with diacritics; English labels `FLIP`, `TOSS`, `LINK`, `MEASURE`, `QUBIT`, `QUANTUM`, `RESET`, `MACHINE`.
- Messages (canonical Czech; each needs an English `phrases` entry): `Tady není qubit.` · `Přede mnou není qubit.` · `Tyto qubity nejsou propojeny.` · `Rezonátor je obsazen.` · `Sem qubit položit nemohu.` · `V tomto městě se qubity nepřesouvají.` · `Tento příkaz umím jen v kvantovém městě.` · `Už nesu qubit.` · `Na qubit značku položit nemohu.`
- Random source: `input.random`; a measurement gives 1 iff `random() >= 0.5` when the outcome is undecided.
- Commands: `npm test` (all unit tests); browser tests from PowerShell:
  `wsl.exe -e bash -lc 'cd /mnt/c/Users/Gebruiker/projects/Karel97 && CHROME_PATH=$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome ~/.venvs/karel97/bin/python tests/browser.py && CHROME_PATH=$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome ~/.venvs/karel97/bin/python tests/browser_kvant.py'`
- `package.json` test script becomes `node --test tests/core.test.js tests/quantum.test.js tests/kvant.test.js`.

## Review Focus

- Teacher files written in Windows Notepad: CRLF line endings, trailing spaces, tabs between map cells — expected to load like the canonical text (Task 2 test `tolerant of CRLF and spacing`).
- Switching F2/F3/F4/F5 while a quantum run is going or a coin is carried — the run stops like any mode switch, the carried coin stays carried in the quantum city (Task 5 browser check).
- Typing quantum words in English (`toss`, `FLIP`, `measure`) — they resolve to the canonical commands; the existing `SPIN` user command from `tests/browser.py` still works (Task 5 browser check).
- Stored work from before this change (no quantum fields) — classic state restores unchanged and KVANT opens the default VLQ city (Task 5 browser check).
- A turbo run in `MRIZKA` with all qubits entangled — every frame still renders (groups and state panel recomputed per redraw) without a visible stall (Task 6 browser timing check).

---

### Task 1: Stabilizer engine

**Files:**
- Create: `js/quantum.js` (UMD, browser-free; `fail` errors are `KarelError` from core)
- Test: `tests/quantum.test.js`
- Modify: `package.json` (test script), `index.html` (script tag after `js/core.js`)

**Interfaces:**
- Produces (all on `KarelQuantum`):
  - `createTableau(n: number) -> Tableau` (n ≤ 120; all qubits 0)
  - `applyX(t, q)`, `applyH(t, q)`, `applyCnot(t, control, target)` — mutate `t`
  - `measure(t, q, random: () => number) -> { value: 0|1, random: boolean }`
  - `undecided(t, q) -> boolean`, `probability(t, q) -> 0|0.5|1`
  - `groups(t) -> number[]` — per qubit, an entanglement group id shared by qubits entangled together, `-1` for definite or unentangled qubits
  - `amplitudes(t, qubits: number[]) -> number[]` — `qubits` must be exactly the undecided qubits (≤ 4, else throws); length `2 ** qubits.length`, index bit `qubits[0]` is the most significant; real values, normalised so the first non-zero amplitude is positive
  - `cloneTableau(t) -> Tableau`

- [ ] **Step 1: Write the failing tests** in `tests/quantum.test.js`

```js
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
```

- [ ] **Step 2: Run to verify they fail**

Run: `node --test tests/quantum.test.js`
Expected: FAIL, `Cannot find module '../js/quantum'`.

- [ ] **Step 3: Implement the engine in `js/quantum.js`**

Aaronson–Gottesman tableau with bit-packed `Uint32Array` rows (2n+1 rows: destabilizers, stabilizers, scratch). `groups`: copy the stabilizer rows, Gaussian-eliminate on X column by column, swapping a column's X/Z bits (local Hadamard) where no pivot exists; the remaining Z block is a graph-state adjacency, and its connected components (size ≥ 2, undecided qubits only) are the groups. `amplitudes`: every stabilizer element has only Z on definite qubits — replace those by their measured ±1 (deterministic measure on a clone), row-reduce to |U| generators supported on U, apply Π(I+g)/2 to basis states of the 2^|U| space until non-zero, normalise. The spike in the design (`chp-spike.js`) is a starting point.

- [ ] **Step 4: Run to verify they pass**

Run: `npm test`
Expected: all pass (existing 17 + 6 new).

- [ ] **Step 5: Commit**

```bash
git add js/quantum.js tests/quantum.test.js package.json index.html
git commit -m "ADD stabilizer engine for KVANT"
```

### Task 2: Architecture format and the first four cities

**Files:**
- Modify: `js/quantum.js`
- Create: `js/architectures.js` (`LABORATOR`, `RADA`, `VLQ`, `MRIZKA` text blocks; `ORDER` array of names in catalogue order)
- Test: `tests/quantum.test.js`; Modify: `index.html` (script tag)

**Interfaces:**
- Consumes: `createTableau` (Task 1); `C.index`, `C.normalize`, `C.KarelError`.
- Produces:
  - `parseArchitecture(text) -> Architecture` where `Architecture = { name, description, links: 'SOUSEDE'|'REZONATOR'|'ZONA'|'VSUDE'|'SEZNAM', moving: 'NE'|'JEDEN'|'VOLNE', cells: number[120] (255 wall, 0–9 markers), kinds: string[120] ('.', 'Q', 'P', 'R', 'Z'), homes: number[] (cell indices of Q/P in reading order: row by row from the north, west to east), pairs: [number, number][] (SEZNAM only), start: { x, y, direction } }`; all arrays indexed by `C.index(x, y)`.
  - `formatArchitecture(arch) -> string` (canonical text, `\n` line ends, trailing `\n`)
  - `linkList(arch) -> [number, number][]` (cell-index pairs, each once, smaller index first)
  - `linked(arch, a, b) -> boolean`
  - `createCity(arch) -> QuantumWorld` where `QuantumWorld = { quantum: true, arch, cells (copy), x, y, direction, coins: number[] (current cell of qubit i, -1 when carried), carried: number (-1 or qubit), state: Tableau }`
  - `resetCity(world)` — coins home, carried -1, new tableau
  - `value(world, q) -> 0|1|null` (null while undecided)
  - `KarelArchitectures = { ORDER, LABORATOR, RADA, VLQ, MRIZKA }`
- Text values: `LABORATOR` houses D6 E6 F6, `KAREL: D6 VYCHOD`, `SOUSEDE`, `NE`; `RADA` houses E1–E12, `KAREL: E1 JIH`, `SOUSEDE`, `NE`; `VLQ` exactly as in the design, `KAREL: E12 SEVER`; `MRIZKA` every cell `Q`, `KAREL: A12 SEVER`, `SOUSEDE`, `NE`. Each has a Czech `POPIS` saying what it models and simplifies.
- Error messages (canonical): `Řádek {0}: mapa musí mít 12 řádků po 10 políčkách.` · `Řádek {0}: neznámý znak {1}.` · `Řádek {0}: neznámé nastavení {1}.` · `Řádek {0}: neplatná hodnota {1}.` · `Řádek {0}: políčka {1} nejsou sousedé.` · `Řádek {0}: Karel nemůže stát ve zdi.` · `Chybí nastavení {0}.` (for `NAZEV`, `SPOJENI`, `PRESOUVANI`, `KAREL`, `MAPA`).

- [ ] **Step 1: Write the failing tests**

```js
const A = require('../js/architectures'), C = require('../js/core');
test('VLQ has 24 houses in reading order, house-avenue links and starts at E12 facing north', () => {
  const arch = Q.parseArchitecture(A.VLQ);
  assert.equal(arch.name, 'VLQ'); assert.equal(arch.homes.length, 24);
  assert.deepEqual(arch.homes.slice(0, 3), [C.index(3, 0), C.index(5, 0), C.index(3, 1)]);
  assert.equal(Q.linkList(arch).length, 24);
  assert.ok(Q.linked(arch, C.index(4, 5), C.index(3, 5)) && !Q.linked(arch, C.index(3, 5), C.index(3, 6)));
  assert.deepEqual(arch.start, { x: 4, y: 11, direction: 1 });
  assert.equal(arch.links, 'REZONATOR'); assert.equal(arch.moving, 'JEDEN'); assert.equal(arch.kinds[C.index(4, 0)], 'R');
});
test('MRIZKA has 120 houses and 218 links; LABORATOR and RADA as specified', () => {
  const grid = Q.parseArchitecture(A.MRIZKA);
  assert.equal(grid.homes.length, 120); assert.equal(Q.linkList(grid).length, 218);
  const lab = Q.parseArchitecture(A.LABORATOR);
  assert.deepEqual(lab.homes, [C.index(3, 5), C.index(4, 5), C.index(5, 5)]); assert.deepEqual(lab.start, { x: 3, y: 5, direction: 0 });
  const row = Q.parseArchitecture(A.RADA);
  assert.equal(row.homes.length, 12); assert.equal(Q.linkList(row).length, 11); assert.equal(row.moving, 'NE');
  assert.deepEqual(A.ORDER, ['LABORATOR', 'RADA', 'VLQ', 'MRIZKA']);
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
});
test('a new city starts with every coin home and 0', () => {
  const world = Q.createCity(Q.parseArchitecture(A.VLQ));
  assert.equal(world.coins.length, 24); assert.equal(world.carried, -1);
  assert.deepEqual([world.x, world.y, world.direction], [4, 11, 1]);
  assert.ok(world.coins.every((cell, q) => cell === world.arch.homes[q] && Q.value(world, q) === 0));
});
```

- [ ] **Step 2: Run to verify they fail** — `node --test tests/quantum.test.js` → FAIL (`Cannot find module '../js/architectures'`).
- [ ] **Step 3: Implement** the parser/formatter, link rules (`SOUSEDE` neighbouring Q/P; `REZONATOR` R next to Q/P; `ZONA` neighbouring Z; `VSUDE` any two neighbouring non-wall cells; `SEZNAM` only `SPOJ` pairs), `createCity`, `resetCity`, `value`, and the four text blocks. Cell names A–J = x 0–9, 1–12 = y 0–11.
- [ ] **Step 4: Run** — `npm test` → all pass.
- [ ] **Step 5: Commit** — `git add js/quantum.js js/architectures.js tests/quantum.test.js index.html && git commit -m "ADD KVANT architecture format and first four cities"`

### Task 3: Vocabulary, KAR guard and renaming clashes

**Files:**
- Modify: `js/core.js` (`RESERVED`, new `QUANTUM_PRIMITIVES`, `QUANTUM_CONDITIONS`, `validateCommands`, `parseSource`, `decodeKar`, `encodeKar`, exports)
- Test: `tests/core.test.js`

**Interfaces:**
- Produces on `KarelCore`:
  - `QUANTUM_PRIMITIVES = ['OTOC', 'ROZTOC', 'PROVAZ', 'ZMER']`, `QUANTUM_CONDITIONS = ['QUBIT']`; all of these plus `KVANT` in `RESERVED`. `CONDITIONS` (with its KAR codes) is unchanged; `validateCommands` and `parseSource` accept the quantum words alongside it.
  - `quantumCommands(commands) -> Set<string>` — names of commands that reach a quantum primitive or `QUBIT`, directly or through calls.
  - `encodeKar(commands)` throws `Slovník obsahuje kvantové příkazy, původní Karel ho nepřečte.` when `quantumCommands` is non-empty.
  - `parseSource(text, options = {})`, `decodeKar(bytes, options = {})`, `renameClashes(rawCommands, renames) -> commands`: when `options.renames` (an array) is given, a defined command whose name is a reserved quantum word is renamed `NAME_K` (`NAME_K2`, `NAME_K3` … if taken), every call to it in the same dictionary follows, and `[old, new]` pairs are pushed to `renames`. Without the option, reserved names are refused as today.

- [ ] **Step 1: Pin today's classic export** — run `node -e "const C=require('./js/core'),fs=require('fs'),h=b=>require('crypto').createHash('sha256').update(Buffer.from(b)).digest('hex');console.log(h(C.encodeKar(C.decodeKar(fs.readFileSync('VZOR.KAR')))),h(C.encodeMes({...C.createWorld(),cells:C.decodeMes(fs.readFileSync('KAREL.MES'))})))"` and paste both hashes into the test below as `KAR_SHA` / `MES_SHA`.
- [ ] **Step 2: Write the failing tests**

```js
test('quantum words are reserved and accepted with diacritics', () => {
  for (const word of ['OTOC', 'ROZTOC', 'PROVAZ', 'ZMER', 'QUBIT', 'KVANT']) assert.ok(C.RESERVED.includes(word));
  const [command] = C.parseSource('PRIKAZ A otoč ROZTOČ provaž ZMĚŘ ZMER KDYZ JE qubit KROK KONEC JINAK KONEC KONEC');
  assert.deepEqual(command.body.slice(0, 5).map(node => node.name), ['OTOC', 'ROZTOC', 'PROVAZ', 'ZMER', 'ZMER']);
  assert.equal(command.body[5].condition, 'QUBIT');
  assert.throws(() => C.parseSource('PRIKAZ OTOC KROK KONEC'), /vyhrazené/);
});
test('KAR export refuses quantum dictionaries; classic export is unchanged', () => {
  const commands = C.parseSource('PRIKAZ A OTOC KONEC PRIKAZ B A KONEC PRIKAZ D KROK KONEC');
  assert.deepEqual([...C.quantumCommands(commands)].sort(), ['A', 'B']);
  assert.throws(() => C.encodeKar(commands), /kvantové příkazy/);
  const sha = bytes => require('node:crypto').createHash('sha256').update(Buffer.from(bytes)).digest('hex');
  assert.equal(sha(C.encodeKar(C.decodeKar(exampleKar))), KAR_SHA);
  assert.equal(sha(C.encodeMes({ ...C.createWorld(), cells: C.decodeMes(exampleMes) })), MES_SHA);
});
test('loaded dictionaries rename clashing names with _K together with their calls', () => {
  const renames = [];
  const commands = C.parseSource('PRIKAZ OTOC KROK KONEC PRIKAZ OTOC_K VLEVOVBOK KONEC PRIKAZ B OTOC OTOC_K KONEC', { renames });
  assert.deepEqual(commands.map(c => c.name), ['OTOC_K2', 'OTOC_K', 'B']);
  assert.deepEqual(commands[2].body.map(n => n.name), ['OTOC_K2', 'OTOC_K']);
  assert.deepEqual(renames, [['OTOC', 'OTOC_K2']]);
  const bytes = C.encodeKar(C.parseSource('PRIKAZ KVANX KROK KONEC')); bytes[4] = 'T'.charCodeAt(0);
  const karRenames = []; assert.equal(C.decodeKar(bytes, { renames: karRenames })[0].name, 'KVANT_K');
  assert.deepEqual(karRenames, [['KVANT', 'KVANT_K']]);
  assert.throws(() => C.decodeKar(bytes), /vyhrazené/);
  const stored = [{ name: 'ZMER', body: [{ type: 'call', name: 'KROK' }] }], storedRenames = [];
  assert.equal(C.renameClashes(stored, storedRenames)[0].name, 'ZMER_K');
});
```

- [ ] **Step 3: Run to verify they fail** — `node --test --test-name-pattern="quantum words|KAR export refuses|rename clashing" tests/core.test.js` → 3 failures.
- [ ] **Step 4: Implement** in `js/core.js`. `formatBody` needs no change (calls print their name).
- [ ] **Step 5: Run** — `npm test` → all pass.
- [ ] **Step 6: Commit** — `git add js/core.js tests/core.test.js && git commit -m "ADD KVANT vocabulary, KAR guard and clash renaming"`

### Task 4: Quantum commands and conditions in execution

**Files:**
- Modify: `js/quantum.js` (`primitive`, `condition`), `js/core.js` (`execute`, `primitive`, `condition` delegation; up-front classic refusal)
- Create: `tests/kvant.test.js`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:
  - `KarelQuantum.primitive(world, name, input) -> boolean` — handles `OTOC`, `ROZTOC`, `PROVAZ`, `ZMER`, and `ZVEDNI` / `POLOZ` when coins are involved (picking up, carrying, putting down; returns `false` to let core run the classic marker behaviour); throws the Global Constraints messages.
  - `KarelQuantum.condition(world, name, input) -> boolean|undefined` — `QUBIT` (true when a coin lies under Karel, never measures), `ZNACKA` on a coin cell (measures like `ZMER`, true for 1), `PLNO` false on a coin cell; `undefined` means "classic rule applies".
  - `C.execute`, `C.primitive` and `C.condition` on a world with `quantum: true` delegate through the two functions; each quantum primitive yields `{ type: 'primitive', name, at }` like `KROK`. On a classic world, before the first yield, if the called name is a quantum primitive or in `quantumCommands(commands)` it throws `Tento příkaz umím jen v kvantovém městě.` and changes nothing.
  - Rules: `JEDEN` allows at most one coin away from its house (carried or lying elsewhere) — taking a second out throws `Rezonátor je obsazen.`; `NE` refuses `ZVEDNI` on a coin with `V tomto městě se qubity nepřesouvají.`; `ZVEDNI` while carrying throws `Už nesu qubit.`; `POLOZ` while carrying needs a cell without wall, coin or markers (`Sem qubit položit nemohu.`); `POLOZ` without a carried coin on a coin cell throws `Na qubit značku položit nemohu.`; `PROVAZ` needs a coin under (`Tady není qubit.`), a coin ahead (`Přede mnou není qubit.`) and `linked(arch, here, ahead)` (`Tyto qubity nejsou propojeny.`).

- [ ] **Step 1: Write the failing tests** in `tests/kvant.test.js`

```js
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
```

- [ ] **Step 2: Run to verify they fail** — `node --test tests/kvant.test.js` → failures (quantum primitives unknown).
- [ ] **Step 3: Implement** the two engine functions and the delegation in `core.js` (keep the explicit stack, yields and `at` positions unchanged; quantum primitives count as `PRIMITIVES` for the classic refusal only through `quantumCommands`).
- [ ] **Step 4: Run** — `npm test` → all pass.
- [ ] **Step 5: Commit** — `git add js/quantum.js js/core.js tests/kvant.test.js package.json && git commit -m "ADD KVANT commands and conditions in execution"`

### Task 5: KVANT screen

**Files:**
- Modify: `js/app.js`, `index.html`, `locales/cz.js`, `locales/en.js`, `tests/browser.py` (control count only)
- Create: `tests/browser_kvant.py` (same helpers as `tests/browser.py`)

**Interfaces:**
- Consumes: Tasks 1–4.
- Produces in `app.js`: mode id `'quantum'` (`MODE_NAMES.quantum = 'KVANT'`), tab control `mode-quantum`; `quantumContext` (true while in KVANT or in UČENÍ/MĚSTO/POMOC entered from it); `classicWorld`, `quantumWorld`, `world` pointing at the active one; stored fields `quantumCity` (architecture text of the current layout), `quantumPose` `{x, y, direction}`, `lastMode`. Test hooks on `#screen`: `data-mode`, `data-qubits` (one character per house in house order: `0`, `1`, or `?` while undecided; `c` appended while a coin is carried).
- Behaviour: fifth tab at x = 230 with the PRÁCE tab picture recoloured blue; F5 (`preventDefault`) enters KVANT; F2 returns to the unchanged classic world. Yellow (`#ffff52`) pixels of `robot_body`, `robot_animation_1..3` and `tab_work` are recoloured to one blue at image load (`images[name + '_blue']`); used whenever `quantumContext`. KVANT buttons `OTOC`, `ROZTOC`, `PROVAZ`, `ZMER` are 45×45 drawn buttons (ids = command names) at (358, 230), (421, 230), (358, 285), (421, 285) with drawn icons (flipped coin, spinning coin, two coins with a line, eye over a coin), absent in PRÁCE. City drawing in KVANT: resonator cells and gate-zone cells with their own backgrounds (resonator reads as one strip), links as short lines between linked cell centres, house numbers in every house cell, coins (empty ring 0, full disc 1, half-filled disc undecided with a slow shimmer, coloured rim per `groups` id), carried coin drawn with Karel. Running a quantum command in classic PRÁCE shows the refusal message. The quantum words join `locale.candidates` (dot shortcuts and completion), and `drawSource` / `drawFlowchart` colour them like the classic basic commands (red). Locale words `OTOC/FLIP`, `ROZTOC/TOSS`, `PROVAZ/LINK`, `ZMER/MEASURE`, `QUBIT/QUBIT`, `KVANT/QUANTUM` and the nine messages.

- [ ] **Step 1: Write the failing browser checks** in `tests/browser_kvant.py`:
  - set `window.__marker = 1`; press `F5` on `#screen` → `#screen[data-mode="quantum"]`, `window.__marker == 1` (no reload);
  - `[data-id="OTOC"]` … `[data-id="ZMER"]` visible, each the size of `[data-id="KROK"]`; `data-qubits == '0' * 24`;
  - the canvas pixel at Karel's body is blue (sample the cell area: some pixel with b > 200 and r < 150, none equal to `#ffff52`);
  - command `VLEVOVBOK`, `KROK`, `ROZTOC` → `data-qubits[22] == '?'`; command `toss` → `'0'` again (English words resolve after switching language with the `[data-lang="en"]` button, then switch back);
  - start `OPAKUJ 20 KRAT VLEVOVBOK KONEC` (taught via the editor) and press `F2` mid-run → `data-mode="work"`, classic stored world unchanged, Karel pixel yellow; `F5` → quantum pose kept;
  - in PRÁCE click a dictionary command that uses `OTOC` → status `Tento příkaz umím jen v kvantovém městě.`;
  - `localStorage` holding only pre-change fields (`{version: 1, world, commands}`) and reload → classic restored, F5 shows VLQ with 24 houses;
  - reload while in KVANT → `data-mode="quantum"` (lastMode remembered);
  - in `tests/browser.py`, update the initial control count to 17 and confirm the existing `SPIN` English command still runs (already covered).
- [ ] **Step 2: Run** the browser command (Global Constraints) → `browser_kvant.py` fails at the F5 check.
- [ ] **Step 3: Implement** the items under Behaviour.
- [ ] **Step 4: Run** `npm test` and the browser command → all PASS; inspect a KVANT screenshot (`artifacts/web-kvant.png`) for the VLQ strip, links, numbers and blue Karel.
- [ ] **Step 5: Commit** — `git add js/app.js index.html locales tests artifacts && git commit -m "ADD KVANT mode screen"`

### Task 6: Animations, state panel, NULUJ and the city chooser

**Files:**
- Modify: `js/app.js`, `index.html` (`<dialog id="architecture-dialog">`), `locales/*.js`, `tests/browser_kvant.py`

**Interfaces:**
- Consumes: `Q.groups`, `Q.amplitudes`, `Q.undecided`, `Q.probability`, `A.ORDER`.
- Produces: `#screen[data-amplitudes]` — with ≤ 4 undecided qubits the amplitudes in combination order rounded to 3 decimals and comma-joined (e.g. `0.707,-0.707`), with > 4 `p:` followed by per-qubit probabilities, empty when none; `#screen[data-groups]` — group ids per house joined by commas. Controls `quantum-reset` (label `NULUJ`/`RESET`) and `quantum-machine` (architecture name; opens the dialog); dialog buttons `[data-arch="<NAME>"]` with name and description.
- Behaviour: in KVANT the dictionary keeps rows from y = 34 to about 210 and scrolls; the state panel is a `panel(506, 220, 124, 242)` with header (machine name, NULUJ) and bars as in the assignment (house-number labels in ascending order; up for +, down for −; one probability bar per qubit when > 4, scrollable with the wheel). Animations: `OTOC` flip, `ROZTOC` quick spin then settle, `PROVAZ` line from coin under Karel to coin ahead with flip/rims, `ZMER` flash then ring/disc with partners updating; skipped in turbo/Shift, cleared by `stop()` (same rules as the walking sprite). NULUJ and choosing an architecture call `Q.resetCity` / `Q.createCity` and redraw.

- [ ] **Step 1: Write the failing browser checks**:
  - in KVANT on house 23 (D12): `ROZTOC` → `data-amplitudes == '0.707,0.707'`; `ROZTOC` → `''`; `OTOC`, `ROZTOC` → `'0.707,-0.707'`;
  - `click('quantum-machine')`, click `[data-arch="LABORATOR"]` → `data-qubits == '000'`; `ROZTOC`, `PROVAZ` → `data-amplitudes == '0.707,0,0,0.707'`, `data-groups` has equal ids for houses 1 and 2; `ZMER` → `data-qubits` first two characters equal and not `?`;
  - `click('quantum-reset')` → `data-qubits == '000'`;
  - choose `MRIZKA`; run a taught `OPAKUJ 11 KRAT ROZTOC PROVAZ KROK KONEC` with turbo → finishes within 5 s and `data-amplitudes` starts with `p:`; take `artifacts/web-kvant-state.png`.
- [ ] **Step 2: Run** → fails at `data-amplitudes`.
- [ ] **Step 3: Implement** the panel, hooks, dialog and animations.
- [ ] **Step 4: Run** `npm test` and the browser command → all PASS; look at the screenshot.
- [ ] **Step 5: Commit** — `git commit -am "ADD KVANT state panel, animations and city chooser"` (add new files explicitly).

### Task 7: UČENÍ and MĚSTO entered from KVANT, architecture files

**Files:**
- Modify: `js/app.js` (`drawButtons` draft and city branches, `acceptDraft`, `paintCell`, file import/export, `tr`), `locales/*.js`, `tests/browser_kvant.py`

**Interfaces:**
- Consumes: `Q.parseArchitecture`, `Q.formatArchitecture`, `Q.createCity`, `Q.resetCity`.
- Produces / behaviour:
  - UČENÍ draft with `quantumContext`: left column shifted to x = 324, right cluster shifted so OPAKUJ… start 15 px further right, middle column at x = 374 of plain text buttons (thin font, 45 wide) `OTOC`, `ROZTOC`, `PROVAZ`, `ZMER` and, after a gap, `QUBIT`; same enable rules as their neighbours (`QUBIT` only at the condition step). No control overlaps another.
  - MĚSTO with `quantumContext`: tool `qubit_tool` (label `QUBIT`, key `Q`) at (358, 230) places/removes a house (placing clears markers; walls remove houses); `quantum-machine` button (label `POCITAC`/`MACHINE`) at (421, 175); any edit resets the quantum state; ULOŽ downloads `MESTO-<NAZEV>.TXT` (architecture text); NAČTI accepts that text (refusing faulty files with the parser message, city unchanged) and classic `.MES` (layout without qubits).
  - `tr()` supports `{0}`…`{9}` placeholders.

- [ ] **Step 1: Write the failing browser checks**:
  - F5 then F3 and a new name → `[data-id="OTOC"]` … `[data-id="QUBIT"]` present; bounding boxes of all `.screen-control` elements pairwise disjoint; `KROK.x < OTOC.x < OPAKUJ.x`; build `KDYZ JE QUBIT OTOC KONEC KONEC KONEC` by clicks → stored command body condition `QUBIT`;
  - F4 from KVANT: press `q` on a free cell → `data-qubits` one longer; `n` (new) → no houses; save → downloaded text starts with `NAZEV:`; load it edited (`NAZEV: MOJE`) via `#file-input` → machine button label `MOJE`; load a copy with `X` in the map → status matches `Řádek \d+: neznámý znak X.` and the city is unchanged; load `KAREL.MES` → `data-qubits == ''` and walls as in the file;
  - same faulty-file message in English (`Line …`) after switching language.
- [ ] **Step 2: Run** → fails at the UČENÍ check.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test` and the browser command → all PASS; screenshot `artifacts/web-kvant-learn.png`.
- [ ] **Step 5: Commit** — `git commit -m "ADD KVANT teaching layout, quantum city editor and architecture files"` (stage files explicitly).

### Task 8: Saving quantum dictionaries, rename notices, help and docs

**Files:**
- Modify: `js/app.js` (save dialog, file import, `restore`), `index.html` (save dialog note and buttons), `locales/*.js` (sixth help page, messages), `README.md`, `AGENTS.md`, `tests/browser_kvant.py`

**Interfaces:**
- Consumes: `C.quantumCommands`, `C.encodeKar`, `C.formatSource`, `options.renames` of `parseSource`/`decodeKar`, `C.renameClashes`.
- Produces: save dialog with `#save-quantum-note` (shown only when `quantumCommands` is non-empty), `#save-text` (downloads `PRIKAZY.TXT` = `C.formatSource(commands)`), `#save-kar-classic` (downloads a KAR of the commands outside `quantumCommands` and lists the left-out names in the status). Imports (KAR, TXT, JSON) and `restore()` pass a `renames` array and, when non-empty, show `Přejmenoval jsem příkazy: {0}.` with `OLD → NEW` pairs. Help page 6 (KVANT, four commands, coin picture) in both locales; F1 from KVANT opens it.

- [ ] **Step 1: Write the failing browser checks**:
  - teach `PRIKAZ Q OTOC KONEC PRIKAZ D KROK KONEC`; ULOŽ → `#save-quantum-note` visible; `#save-text` download contains `PRIKAZ Q`; `#save-kar-classic` download decodes to `['D']` and status names `Q`;
  - load a KAR containing a command `KVANT` (bytes built in the page with `KarelCore.encodeKar` on `KVANX` and patched) → status contains `KVANT → KVANT_K`; stored commands include `KVANT_K`;
  - put stored work with a command `ZMER` in `localStorage`, reload → status contains `ZMER → ZMER_K`;
  - F5 then F1 → help page shows the KVANT title in Czech and in English.
- [ ] **Step 2: Run** → fails at `#save-quantum-note`.
- [ ] **Step 3: Implement**; update `README.md` (KVANT section, files, verification) and `AGENTS.md` (script order, engine and test notes, browser_kvant).
- [ ] **Step 4: Run** `npm test` and the browser command → all PASS.
- [ ] **Step 5: Commit** — `git commit -m "ADD KVANT dictionary saving, rename notices, help and docs"` (stage files explicitly).

### Task 9: The other eight architectures

**Files:**
- Modify: `js/architectures.js`, `tests/kvant.test.js`, `tests/quantum.test.js`, `tests/browser_kvant.py`

**Interfaces:**
- Produces: text blocks `PETKA`, `KRUH`, `OPRAVA`, `CTVEREC`, `PLAST`, `IONTY`, `DRAHA`, `ATOMY` with the maps from the design; `ORDER = ['LABORATOR', 'PETKA', 'RADA', 'KRUH', 'VLQ', 'OPRAVA', 'CTVEREC', 'PLAST', 'MRIZKA', 'IONTY', 'DRAHA', 'ATOMY']`.

- [ ] **Step 1: Write the failing tests**

```js
test('every built-in architecture parses with its qubit count and round-trips', () => {
  const counts = { LABORATOR: 3, PETKA: 5, RADA: 12, KRUH: 16, VLQ: 24, OPRAVA: 25, CTVEREC: 54, PLAST: 73, MRIZKA: 120, IONTY: 20, DRAHA: 16, ATOMY: 60 };
  assert.deepEqual(A.ORDER, Object.keys(counts));
  for (const [name, count] of Object.entries(counts)) {
    const arch = Q.parseArchitecture(A[name]);
    assert.equal(arch.homes.length, count, name); assert.equal(Q.formatArchitecture(arch), A[name]);
  }
  assert.ok(Q.linkList(Q.parseArchitecture(A.KRUH)).length === 16);
});
```

and in `tests/kvant.test.js`:

```js
test('IONTY entangles any two coins by carrying one next to the other', () => { /* carry house 1 into the free row beside house 20, ROZTOC, PROVAZ, carry back; measure both equal over 50 runs */ });
test('DRAHA links only inside the gate zone', () => { /* carry two coins onto E5 and F5: PROVAZ works; PROVAZ between two neighbouring track houses throws 'Tyto qubity nejsou propojeny.' */ });
test('MRIZKA and RADA refuse moving coins', () => {
  for (const name of ['MRIZKA', 'RADA']) assert.throws(() => run(city(name), 'PRIKAZ T ZVEDNI KONEC'), { message: 'V tomto městě se qubity nepřesouvají.' });
});
```

The IONTY and DRAHA bodies are written against the final maps (house positions and Karel's start from the text blocks); each asserts the outcome stated in its comment.

- [ ] **Step 2: Run** → fails (`PETKA` undefined).
- [ ] **Step 3: Implement** the eight text blocks with honest `POPIS` lines; extend the browser check to open the chooser and count 12 `[data-arch]` buttons.
- [ ] **Step 4: Run** `npm test` and the browser command → all PASS.
- [ ] **Step 5: Commit** — `git commit -m "ADD the remaining eight KVANT architectures"` (stage files explicitly).
