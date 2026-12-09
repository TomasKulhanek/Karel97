# AGENTS.md

Static browser reconstruction of the 1997 DOS teaching program Karel 97 (`KAREL.EXE`, kept in the repo root with `KAREL.MES` and `VZOR.KAR`), plus the Python/Node tooling that recovered its bitmaps and file formats. It is a functional reimplementation, not emulation or decompilation.

## Architecture

- `js/core.js`: pure model: 10×12 world (`255` = wall, 0–9 markers, start `(0,11)` facing east), source parser/formatter, MES/KAR codecs, and the `C.execute()` generator interpreter. Commands are `{name, body}` ASTs with `call`, `repeat` (1–255), `if` (`condition`, `negated`, `body`, `elseBody`), and `while` nodes; names go through `C.normalize` and must avoid `RESERVED`.
- `js/quantum.js` (`window.KarelQuantum`): KVANT qubit engine (stabilizer tableau, groups, small amplitude vectors), quantum city, and the architecture text format. `js/architectures.js` (`window.KarelArchitectures`): the built-in city texts. Both browser-free; `core.js` reaches the engine lazily (`root.KarelQuantum || require('./quantum')`).
- `js/app.js`: all UI: canvas rendering from `assets/icons/` and `assets/sprites/`, the five modes (POMOC/F1, PRÁCE/F2, UČENÍ/F3, MĚSTO/F4, KVANT/F5), guided teaching, import/export, persistence, speech, and the localization edge.
- `locales/*.js`: JSON-shaped JS (`words`, `phrases`, `help`, `gui`) registered on `window.KarelLocales`, since `.json` cannot be fetched on `file://`.

## Run and verify

- `index.html` must run offline from `file://`: no build step, npm dependencies, ES modules, or local `fetch()`. HTTP hosting (`npm run serve`) is optional and does not verify this constraint.
- The deferred script order is `js/core.js` → `js/quantum.js` → `js/architectures.js` → generated `js/original-data.js` → `locales/*.js` (explicit tags) → `js/app.js`. Keep `core.js` browser-free: it exports `window.KarelCore` in the browser and CommonJS for the tests and KAR CLI.

```sh
npm test                                                    # core, quantum and kvant tests; no install
node --test --test-name-pattern="SBIREJ" tests/core.test.js   # focused test
python3 -m pip install playwright pillow
python3 tests/browser.py                                    # file:// end-to-end; no server
python3 tests/browser_kvant.py                              # KVANT end-to-end, same CHROME_PATH
```

- `tests/quantum.test.js` covers the engine and architecture format, `tests/kvant.test.js` the quantum commands and conditions run through `C.execute()`.

- Browser tests default to `/usr/bin/google-chrome`; set `CHROME_PATH` to the Chrome executable on other systems. They overwrite tracked screenshots and `artifacts/browser-verification.json`; generated `artifacts/browser-export.*` files are ignored.
- For codec checks, use `node scripts/kar.js decode VZOR.KAR` or `node scripts/kar.js encode examples/VZOR.txt OUT.KAR`. Model tests read the original root `KAREL.MES` and `VZOR.KAR`, not the generated browser data.

## Generated assets

For a full refresh, install Pillow and run from the repo root in this order. The crop script uses the first script's bitmaps and the checked-in 640×480 DOSBox screenshots; the last script reads `assets/manifest.json`. Do not hand-edit `js/original-data.js` (inlined examples, glyphs, and image names).

```sh
python3 scripts/extract_assets.py
python3 scripts/extract_canvas.py assets/screenshots
python3 scripts/prepare_web_data.py
```

## DOS and runtime invariants

- Read [REVERSE_ENGINEERING.md](REVERSE_ENGINEERING.md) before changing codecs or semantics. Keep exports loadable by `KAREL.EXE`; `analysis/` has DOSBox verification evidence.
- MES is city-only (no robot pose), exactly 120 bytes in column-major order (`x * 12 + y`), and must round-trip byte-for-byte. KAR round-trips behavior, not unused operand bytes: zero is a record terminator only in an opcode position, and user-call opcodes are rebuilt from record order. Limits are 243 commands and 16,385 bytes.
- `C.execute()` uses an explicit stack capped at 1,280 frames. Every yield carries `at = { command, line, depth }` (`line` indexes `C.formatCommand(command).split('\n')`; `null` for a bare primitive), and a thrown `KarelError` carries the same as `error.at`; the depth-bound error points at the recursive call line. Keep the line map in step with `formatBody`. Keep yielding on control operations as well as primitives so the UI can interrupt even an empty infinite loop. Inject `input.random` for deterministic `NAHODA` and `KAREL_VARIANTS` tests.

## Browser and localization invariants

- `js/app.js` pairs the 640×480 canvas with DOM control overlays (`.screen-control`, `[data-id]`, `#accessible-status`). IDs, AST vocabulary, stored work (`karel97.web.v1`), and export data stay canonical Czech; `karel97.lang` is a separate preference.
- Translate at the UI edge: `tc()` canonicalizes localized input/editor source, `tw()` handles vocabulary, `tr()` handles Czech messages, and `applyDom()` fills `data-i18n` / `data-i18n-aria`. Don't translate user command names; active-language keywords are unavailable as names. Copy `locales/cz.js`, translate values, and load the registered locale before `app.js`; the language picker discovers it automatically. Every `KAREL_VARIANTS` string needs an English `phrases` entry; tests match some Czech messages.
- For `drawFlowchart` and `drawSource`, compare against `analysis/kopenograms.png`. The DOS flowchart shows bare condition names with `¬` for negation, blue IF frames with a down arrow over ELSE, and green loop frames with a return arrow through the bottom border. Adjacent frames share a border; call rows have no dividers.
- `tryFullscreen()` requires a gesture and does not re-enter after a successful entry; `askFinish()` exits and suppresses later entry. Turbo/Shift skip the midpoint walking sprite; `stop()` clears it. `LADENI` (persisted `debug`) swaps the PRÁCE message box for `drawDebug()` while `debugAt` is set; it is cleared on run start, success, and `switchMode`, and `#screen[data-debug]` exposes `command:line:depth` to the browser test. The ZVUK beeper is the no-voice fallback; the (i)-panel voice test works independently of ZVUK.

## KVANT invariants

- `quantumContext` selects the city: true in KVANT and in UČENÍ/MĚSTO/POMOC entered from it. Stored work adds `quantumCity` (architecture text), `quantumCells`, `quantumPose` and `lastMode`; coin states are never stored. Work without them restores with the VLQ city.
- Quantum dictionaries are never KAR: `encodeKar` refuses them, and the save dialog offers `PRIKAZY.TXT` or a KAR of the commands outside `C.quantumCommands`. Classic dictionaries keep the unchanged dialog and byte-identical KAR.
- KAR, TXT and JSON imports and `restore()` pass `renames`, so a command named like a quantum keyword becomes `NAME_K` with a status notice. JSON and stored commands are untrusted: run them through `storedCommands()`, and restore the city even when the commands fail.
- Test hooks on `#screen`: `data-mode`, `data-qubits` (0/1/`?` per qubit: houses, then resonator qubits; `c` while carrying), `data-amplitudes`, `data-groups`, `data-anim`, and `data-help` (shown help page title).
