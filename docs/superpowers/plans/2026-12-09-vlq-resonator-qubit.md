# VLQ Resonator Qubit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In the VLQ city the avenue becomes one shared resonator qubit `R`, so `PROVAZ` between a house and the avenue works immediately and far houses link through it.

**Architecture:** `js/quantum.js` turns every connected strip of `R` cells into one extra qubit after the houses and resolves "the qubit on this cell" through a new `qubitAt`; `js/architectures.js` sets VLQ to `PRESOUVANI: NE`. `js/app.js` draws the strip as that qubit, labels it `R` in the panel and hooks, and migrates yesterday's stored VLQ.

**Tech Stack:** Plain browser JS (no build, no modules), Node test runner, Python Playwright browser tests in WSL.

**Spec:** `docs/superpowers/specs/2026-12-09-vlq-resonator-qubit-design.md` (amends `docs/superpowers/specs/2026-12-08-kvant-phase1-design.md`; `QUANTUM_MODE.md` is the author's file — never edit it).

## Global Constraints

- Runs from `file://`; `js/core.js`, `js/quantum.js`, `js/architectures.js` stay browser-free UMD (see `AGENTS.md`).
- House numbers 1…N and their qubit indices 0…N-1 are unchanged; resonator qubits follow the houses (VLQ: index 24, label `R`; several strips: `R1`, `R2`… in reading order of their first cell).
- Messages (canonical Czech, existing English phrases): `Tyto qubity nejsou propojeny.` · `Sem qubit položit nemohu.` · `Na qubit značku položit nemohu.` · `V tomto městě se qubity nepřesouvají.` · `Rezonátor je obsazen.` · `Už nesu qubit.`
- Classic modes and all other cities behave exactly as today.
- Commands: `npm test`; browser tests from PowerShell:
  `wsl.exe -e bash -lc 'cd /mnt/c/Users/Gebruiker/projects/Karel97 && CHROME_PATH=$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome ~/.venvs/karel97/bin/python tests/browser.py && CHROME_PATH=$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome ~/.venvs/karel97/bin/python tests/browser_kvant.py'`

## Review Focus

- Work stored yesterday holds the old VLQ text (`PRESOUVANI: JEDEN`): a pupil reopening KVANT must get the new VLQ, not the old carrying rules (Task 2 migration check).
- A teacher's own city with `R` cells and moving `VOLNE`: coins must not be put down on the resonator (Task 1 test `a coin cannot be put down on a resonator`).
- MĚSTO edits that split or join resonator strips change the number of resonator qubits; the state resets and labels follow (Task 1 two-strip test; Task 2 relies on `createCity` rebuild).
- LADĚNÍ and the state panel while Karel stands on the avenue: the panel lists `R`, never a house number (Task 2 browser check).
- English UI: the new VLQ description and help text are translated (Task 1 phrase test, Task 2 help check).

---

### Task 1: Resonator qubits in the engine and the VLQ city

**Files:**
- Modify: `js/quantum.js` (`parseArchitecture`, `createCity`/`resetCity`, `coinAt` uses, `primitive`, `condition`), `js/architectures.js` (VLQ `PRESOUVANI: NE`, new `POPIS`), `locales/en.js` (English phrase for the new VLQ `POPIS`, key = the exact Czech text)
- Test: `tests/kvant.test.js`, `tests/quantum.test.js`

**Interfaces:**
- Produces on `KarelQuantum`:
  - `arch.resonators: number[][]` — one array of cell indices per orthogonally connected `R` strip, strips in reading order of their first cell (reading order = row by row from the north, west to east); `[]` when the map has no `R`.
  - `qubitCount(arch) -> number` = `arch.homes.length + arch.resonators.length`; `createCity`/`resetCity` size the tableau with it; `world.coins` stays one entry per house.
  - `qubitAt(world, cell) -> number` — the house coin lying on `cell`, else the resonator qubit whose strip contains `cell`, else `-1`.
  - `qubitLabel(arch, q) -> string` — house number as a string for houses (`'1'`…), `'R'` for the only resonator, `'R1'`, `'R2'`… when there are several.
  - `primitive` / `condition` use `qubitAt` for the qubit under Karel and ahead. `ZVEDNI` on a resonator cell throws `V tomto městě se qubity nepřesouvají.`; `POLOZ` while carrying onto an `R` cell throws `Sem qubit položit nemohu.`; `POLOZ` with nothing carried on an `R` cell throws `Na qubit značku položit nemohu.`
- New VLQ `POPIS` (with diacritics) says the avenue is the resonator, one shared qubit through which any two houses are linked, and what it simplifies.

- [ ] **Step 1: Write the failing tests** in `tests/kvant.test.js` (replace the VLQ carrying tests, keep everything else)

```js
const JEDEN = A.LABORATOR.replace('PRESOUVANI: NE', 'PRESOUVANI: JEDEN');
const jeden = () => Q.createCity(Q.parseArchitecture(JEDEN));
test('VLQ: the avenue is one resonator qubit R after the 24 houses', () => {
  const world = city('VLQ');
  assert.equal(world.arch.moving, 'NE');
  assert.equal(world.arch.resonators.length, 1); assert.equal(world.arch.resonators[0].length, 12);
  assert.equal(Q.qubitCount(world.arch), 25); assert.equal(world.state.n, 25);
  assert.equal(Q.qubitAt(world, C.index(4, 0)), 24); assert.equal(Q.qubitAt(world, C.index(4, 11)), 24);
  assert.equal(Q.qubitAt(world, C.index(3, 11)), 22); assert.equal(Q.qubitAt(world, C.index(0, 0)), -1);
  assert.equal(Q.qubitLabel(world.arch, 24), 'R'); assert.equal(Q.qubitLabel(world.arch, 0), '1');
  assert.equal(C.condition(world, 'QUBIT'), true);
});
test('VLQ: commands on the avenue act on R', () => {
  assert.equal(Q.value(run(city('VLQ'), 'PRIKAZ T OTOC ZMER KONEC'), 24), 1);
  let ones = 0; for (let n = 0; n < 400; n++) ones += Q.value(run(city('VLQ'), 'PRIKAZ T ROZTOC ZMER KONEC'), 24);
  assert.ok(ones > 140 && ones < 260, ones);
});
test('VLQ: PROVAZ between a house and the avenue works both ways', () => {
  const fromHouse = run(city('VLQ'), 'PRIKAZ T VLEVOVBOK KROK OTOC VLEVOVBOK VLEVOVBOK PROVAZ KONEC');
  assert.deepEqual([Q.value(fromHouse, 22), Q.value(fromHouse, 24)], [1, 1]);
  const fromAvenue = run(city('VLQ'), 'PRIKAZ T OTOC VLEVOVBOK VLEVOVBOK VLEVOVBOK PROVAZ KONEC');
  assert.deepEqual([Q.value(fromAvenue, 24), Q.value(fromAvenue, 23)], [1, 1]);
});
test('VLQ: far houses D1 and F12 entangle through R, and R ends at 0', () => {
  const far = `PRIKAZ T OPAKUJ 11 KRAT KROK KONEC VLEVOVBOK KROK ROZTOC VLEVOVBOK VLEVOVBOK PROVAZ
    KROK VLEVOVBOK VLEVOVBOK VLEVOVBOK OPAKUJ 11 KRAT KROK KONEC VLEVOVBOK PROVAZ
    KROK VLEVOVBOK VLEVOVBOK PROVAZ KONEC`;
  const seen = new Set();
  for (let n = 0; n < 50; n++) {
    const world = run(city('VLQ'), far);
    assert.equal(Q.value(world, 24), 0);
    const a = Q.measure(world.state, 0, Math.random).value;
    assert.equal(Q.measure(world.state, 23, Math.random).value, a); seen.add(a);
  }
  assert.deepEqual([...seen].sort(), [0, 1]);
});
test('a coin cannot be put down on a resonator; two strips are R1 and R2', () => {
  const free = Q.createCity(Q.parseArchitecture(A.VLQ.replace('PRESOUVANI: NE', 'PRESOUVANI: VOLNE')));
  assert.throws(() => run(free, 'PRIKAZ T VLEVOVBOK KROK ZVEDNI VLEVOVBOK VLEVOVBOK KROK POLOZ KONEC'), { message: 'Sem qubit položit nemohu.' });
  const lines = A.VLQ.split('\n'), row6 = lines.indexOf('MAPA:') + 6;
  const split = Q.parseArchitecture(lines.map((line, i) => (i === row6 ? '. . . Q # Q . . . .' : line)).join('\n'));
  assert.equal(split.resonators.length, 2); assert.equal(Q.qubitCount(split), 26);
  assert.deepEqual([Q.qubitLabel(split, 24), Q.qubitLabel(split, 25)], ['R1', 'R2']);
});
```

Replace the VLQ rows of `every error stops the run with its message` with:

```js
['VLQ', 'VLEVOVBOK KROK VLEVOVBOK VLEVOVBOK VLEVOVBOK PROVAZ', 'Tyto qubity nejsou propojeny.'],
['VLQ', 'VLEVOVBOK KROK ZVEDNI', 'V tomto městě se qubity nepřesouvají.'],
['VLQ', 'ZVEDNI', 'V tomto městě se qubity nepřesouvají.'],
['VLQ', 'POLOZ', 'Na qubit značku položit nemohu.'],
```

and move the carrying cases to the `jeden()` city (Karel D6 facing east, houses D6 E6 F6):

```js
test('carrying in a one-coin-out city', () => {
  assert.equal(Q.value(run(jeden(), 'PRIKAZ T ROZTOC ZVEDNI VLEVOVBOK KROK POLOZ ROZTOC KONEC'), 0), 0);
  const cases = [
    ['ZVEDNI KROK POLOZ', 'Sem qubit položit nemohu.'],
    ['ZVEDNI KROK ZVEDNI', 'Už nesu qubit.'],
    ['ZVEDNI VLEVOVBOK KROK POLOZ VLEVOVBOK VLEVOVBOK KROK VLEVOVBOK KROK ZVEDNI', 'Rezonátor je obsazen.'],
  ];
  for (const [body, message] of cases) assert.throws(() => run(jeden(), `PRIKAZ T ${body} KONEC`), { message });
});
```

Port the existing `ZVEDNI while carrying refuses on every cell and leaves markers alone` test to `jeden()` (carry the D6 coin; a marker on D5; same assertions). In `tests/quantum.test.js` change the VLQ test's `moving` expectation to `'NE'`, assert `arch.resonators.length === 1`, and `MRIZKA` has `resonators.length === 0`. Keep the POPIS/English-phrase test passing for the new VLQ text.

- [ ] **Step 2: Run to verify they fail** — `node --test tests/kvant.test.js tests/quantum.test.js` → failures (`resonators` undefined, `qubitAt` not a function).
- [ ] **Step 3: Implement** the interfaces above in `js/quantum.js`; update the VLQ text and the English phrase.
- [ ] **Step 4: Run** — `npm test` → all pass.
- [ ] **Step 5: Commit** — `git add js/quantum.js js/architectures.js locales/en.js tests/kvant.test.js tests/quantum.test.js && git commit -m "ADD VLQ resonator qubit in the engine"`

### Task 2: Drawing, panel, hooks, migration, help and docs

**Files:**
- Modify: `js/app.js`, `locales/cz.js`, `locales/en.js` (KVANT help page), `README.md`, `AGENTS.md` (only if it describes VLQ carrying or the `data-qubits` format), `tests/browser_kvant.py`, `artifacts/` (regenerated)

**Interfaces:**
- Consumes: `Q.qubitCount`, `Q.qubitAt`, `Q.qubitLabel`, `arch.resonators` (Task 1).
- Produces / behaviour:
  - `#screen[data-qubits]`: one character per qubit in index order (houses, then resonators), so VLQ has 25; `c` is still appended while a coin is carried.
  - The avenue strip shows its resonator qubit like a coin: outline at 0, filled at 1, partly filled with the shimmer while undecided, entanglement rim colour along its border; a small `R` label at its north end in the house-number style. Command animations for a resonator qubit play on the strip cell under or in front of Karel.
  - The state panel labels and the bar labels use `Q.qubitLabel` (houses by number, resonator `R`); `data-amplitudes`/`data-groups` cover all qubits in index order.
  - Migration: when the stored `quantumCity` text equals the previous built-in VLQ text exactly (the version with `PRESOUVANI: JEDEN` and the old description — take it from `git show 1ed2414:js/architectures.js`), restore loads the current `VLQ` instead.
  - Help page (cz + en) and README explain the resonator qubit and the pattern "house A → R, R → house B, house A → R again clears R"; remove VLQ carrying wording.

- [ ] **Step 1: Write the failing browser checks** in `tests/browser_kvant.py` (update every existing check that assumes 24 VLQ qubits or carries coins in VLQ; move carrying checks such as the carried-coin flash to IONTY):
  - fresh KVANT: `data-qubits == '0' * 25`; command `ROZTOC` → `data-qubits[24] == '?'` and `data-amplitudes == '0.707,0.707'`; the strip pixels at E6 differ between R = 0 and R = 1 (`OTOC` then sample);
  - from D12 facing the avenue (`VLEVOVBOK`, `KROK`, `OTOC`, `VLEVOVBOK`, `VLEVOVBOK`, `PROVAZ`) → `data-qubits[22] == '1'` and `data-qubits[24] == '1'`;
  - a taught far-pair command (same source as the Task 1 far test) → `data-groups` ids of houses 1 and 24 equal and not `-1`, `data-qubits[24] == '0'`;
  - twelve Bell pairs through R (D_y with F_y for every row) → twelve different rim colours (rewrite of the existing check);
  - `localStorage` holding yesterday's VLQ text as `quantumCity`, reload, F5 → `data-qubits` has 25 characters and `ZVEDNI` on house D12 shows `V tomto městě se qubity nepřesouvají.`;
  - F1 from KVANT shows the help page mentioning the resonator `R` in Czech and English.
- [ ] **Step 2: Run** the browser command → fails at the 25-qubit check.
- [ ] **Step 3: Implement** the behaviour above.
- [ ] **Step 4: Run** `npm test` and the browser command → all PASS; inspect `artifacts/web-kvant.png` (strip with `R` label) and a screenshot after the far-pair run.
- [ ] **Step 5: Commit** — stage the files explicitly; `git commit -m "ADD VLQ resonator qubit on screen, help and docs"`
