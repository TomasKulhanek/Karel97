# Debug View (LADĚNÍ / DEBUG) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In PRÁCE mode, a LADĚNÍ / DEBUG toggle makes the message box show the running command's source around the current line, the recursion depth, and freezes on the failing line after an error.

**Architecture:** `C.execute()` in `js/core.js` attaches a position `at = { command, line, depth }` to every yield and to thrown `KarelError`s; `line` indexes `C.formatCommand(command).split('\n')`. `js/app.js` keeps the last position and, when debug is on, draws an enlarged message box from it.

**Tech Stack:** Plain browser JS (no build, no modules), Node built-in test runner, Python Playwright browser test.

**Spec:** `docs/superpowers/specs/2026-12-07-debug-view-design.md`

## Global Constraints

- `index.html` must keep running from `file://`; no build step, npm deps, ES modules, or local `fetch()`.
- `js/core.js` stays browser-free (UMD export).
- Stored work (`karel97.web.v1`), AST vocabulary and exports stay canonical Czech; KAR/MES formats unchanged.
- Debug is off by default; with debug off the screen renders exactly as before.
- Source rows: 1 line before, the current line highlighted, 2 lines after (fewer at the edges of the command), original indentation, same coloring as `drawSource`.
- Recursion depth is a bare number, right-aligned, in a distinct color.
- Every new Czech phrase needs an English `phrases` entry in `locales/en.js`.

## Review Focus

- Stale position: after an error, the user edits the command in UČENÍ and returns — the box must not show old line numbers against new source. Clear the stored position on `switchMode` and on starting a run (Task 2, browser step).
- Long lines / deep indentation exceeding 18 characters must be truncated inside the box, never drawn over the dictionary panel (Task 2, code step: clip to the panel).
- Running a bare primitive (`KROK`) or an unknown command with debug on: `at` is `null`, the normal box shows (Task 1 test, Task 2 code step).
- Toggling debug mid-run must work (button not disabled while executing) and Esc-interrupt should keep showing the interrupted line (Task 2 code step).
- Very deep recursion (up to ~1279) must still fit the depth number (4 digits) on the name row (Task 1 deep-recursion test pins the value range).

---

### Task 1: Interpreter reports its position

**Files:**
- Modify: `js/core.js` (`execute`, around lines 277–313; `RESERVED`, line 8)
- Test: `tests/core.test.js`

**Interfaces:**
- Produces: each value yielded by `C.execute()` is `{ type, name, at }` where `at` is `{ command: string, line: number, depth: number }` or `null` when no user command is on the stack (top-level primitive). A `KarelError` thrown during execution carries `error.at` of the same shape (the position being executed when it failed). `C.RESERVED` includes `'LADENI'`.

- [ ] **Step 1: Write the failing tests** in `tests/core.test.js`

```js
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
```

- [ ] **Step 2: Run to verify they fail**

Run: `node --test --test-name-pattern="position|depth|LADENI|source line" tests/core.test.js`
Expected: 4 failures (`at` undefined / `LADENI` accepted).

- [ ] **Step 3: Implement in `js/core.js`**

- Add `'LADENI'` to `RESERVED`.
- Build, per command name and lazily, a `Map<node, { line, elseLine }>` by walking the body in the same order as `formatBody` (header line counter starts at 1; an `if` contributes header, body, `KONEC JINAK`, else body, `KONEC`; `repeat`/`while` contribute header, body, `KONEC`). Keep it in sync with `formatBody`; the first test pins the agreement.
- Sequence and while frames carry `command`, `depth` and their header `line`; a frame pushed for a user command gets `depth = parent depth + 1` (root synthetic frame: `command: null, depth: 0`) and `line: 0`; nested block frames inherit `command`/`depth`.
- Keep a local `at` updated *before* each primitive or condition evaluation and attach it to every yield. Wrap the loop body so a `KarelError` without `error.at` gets `error.at = at` before rethrow. For the 1,280-frame bound, `at` is the last position reached.
- Existing `{ type, name }` values and yield points stay unchanged.

- [ ] **Step 4: Run all core tests**

Run: `npm test`
Expected: all tests pass (13 existing + 4 new).

- [ ] **Step 5: Commit**

```bash
git add js/core.js tests/core.test.js
git commit -m "ADD interpreter source position for debug view"
```

### Task 2: LADĚNÍ button and debug box

**Files:**
- Modify: `js/app.js` (state ~line 81, `persist`/`restore` ~92–110, `locale.candidates` line 32, `drawButtons` work branch ~line 361, `render` ~line 404, `stop`, `startExecution`/`animate`/`run` ~510–548, `switchMode`, `submitCommand` ~line 632)
- Modify: `locales/cz.js`, `locales/en.js` (words, phrases, PRÁCE help page)
- Test: `tests/browser.py`

**Interfaces:**
- Consumes: `result.value.at` and `error.at` from Task 1; `C.formatCommand(command)`.
- Produces: `screen.dataset.debug` = `` `${command}:${line}:${depth}` `` while the debug box is drawn, removed otherwise (test hook; `screen` is the canvas container app.js already focuses).

- [ ] **Step 1: Write the failing browser check** in `tests/browser.py`, after the SBIREJ block

Define `PRIKAZ ZED10 OPAKUJ 10 KRAT KROK KONEC KONEC` through the same editor path the test already uses, switch to PRÁCE, reset the city/robot to the fresh start, `click('debug')`, assert `[data-id="debug"]` has `aria-pressed="true"` and `stored('s.debug') is True`, run `ZED10` with turbo, then:
- `expect(page.locator('#screen'))`-equivalent on the container: `data-debug` equals `ZED10:2:1` after the wall error;
- `#accessible-status` text is one of `KAREL_VARIANTS.wall`;
- screenshot `artifacts/web-debug.png`;
- `click('mode-learn')`, `click('mode-work')` → `data-debug` attribute absent (stale position cleared);
- `click('debug')` → `aria-pressed="false"`.
Print `PASS debug view shows the failing line and depth`.

- [ ] **Step 2: Run to verify it fails**

Run: `python3 tests/browser.py` (set `CHROME_PATH`; on this Windows machine Python may be absent — then perform the same checks with the Playwright MCP browser against `file:///…/index.html` and note it in the report)
Expected: FAIL — no `debug` control.

- [ ] **Step 3: Implement**

- State: `debug = false` (persisted next to `turbo` in `persist`/`restore`), `debugAt = null`.
- `toggleDebug()`: flip, persist, `status(debug ? 'Ladění zapnuto.' : 'Ladění vypnuto.')`. Typing `LADENI` (or the localized word) in `submitCommand` calls it, like `TURBO`; add `'LADENI'` to `locale.candidates`.
- Button in the PRÁCE branch of `drawButtons`: `main('debug', tw('LADENI'), null, 421, 230, toggleDebug, { disabled: false, active: debug, toggle: true, width: 62, height: 45 })`, plus the label drawn centered with `text()`.
- Position bookkeeping: `startExecution` and `switchMode` set `debugAt = null`; `animate` stores `result.value.at` on every result; the catch stores `error.at ?? null`; successful completion sets `debugAt = null`; `stop()` (Esc) keeps it.
- In `render`, when `mode === 'work' && debug && debugAt`: draw `panel(335, 286, 154, 158, 7)` instead of the 72-px message panel (bottom edge 444 unchanged, input panel untouched). Rows top to bottom: up to 2 wrapped message rows (red 12 background with white text on error, as today); command name row with depth right-aligned in color 13; then up to 4 source rows from `C.formatCommand` — `line - 1` through `line + 2`, clamped to the command — 11 px apart, current row on a color-14 highlight bar, colors per `drawSource`. Clip to the panel interior and cut rows to 18 characters. Set `screen.dataset.debug`; otherwise delete it and draw the box as today.
- Locales: `words.LADENI` = `'LADĚNÍ'` (cz) / `'DEBUG'` (en); en phrases `'Ladění zapnuto.': 'Debug on.'`, `'Ladění vypnuto.': 'Debug off.'`; one help line on the PRÁCE page in both locales (`LADENI   ukaze radky programu` / `DEBUG    shows program lines`).

- [ ] **Step 4: Verify**

Run: `npm test` → all pass; `python3 tests/browser.py` (or the MCP equivalent) → all PASS lines including the new one, no console errors. Inspect `artifacts/web-debug.png`: box readable, highlight on `KROK`, depth `1` on the right, nothing overlapping the dictionary.

- [ ] **Step 5: Commit**

```bash
git add js/app.js locales/cz.js locales/en.js tests/browser.py artifacts/
git commit -m "ADD LADENI debug view in work mode"
```
