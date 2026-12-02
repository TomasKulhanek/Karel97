# AGENTS.md

`CLAUDE.md` duplicates this guidance — keep the two files in sync. `REVERSE_ENGINEERING.md` is the authoritative spec for binary layout, opcodes, condition codes, and fidelity boundaries. Read it before changing codecs or interpreter semantics.

## What this is

A static browser reconstruction of the 1997 DOS teaching program Karel 97 (`KAREL.EXE`), plus Python/Node tooling that recovered its bitmaps and file formats. Functional reimplementation, not emulation or decompilation. UI keeps original Czech labels and a 640×480 logical canvas.

**No build step, no npm dependencies, no ES modules, no `fetch()` of local files, no network.** The app must keep running by opening `index.html` directly from disk (`file://`). That is why example bytes and glyphs are inlined into `js/original-data.js` and images load via `new Image()`.

## Commands

```sh
npm test                                        # node --test tests/core.test.js (12 tests, no deps)
node --test --test-name-pattern="SBIREJ" tests/core.test.js   # single test by name
python3 tests/browser.py                        # Playwright E2E on file://index.html; needs `pip install playwright`
CHROME_PATH=/path/to/chrome python3 tests/browser.py          # default: /usr/bin/google-chrome
npm run serve                                   # optional http.server for hosting; not needed for dev
node scripts/kar.js decode VZOR.KAR             # .KAR bytecode -> readable source
node scripts/kar.js encode in.txt OUT.KAR       # source -> DOS-compatible .KAR
```

`tests/browser.py` writes screenshots and `browser-verification.json` to `artifacts/`.
`examples/VZOR.txt` holds all nine recovered example definitions — sample input for `encode`.

Regenerating graphics (needs Pillow) — run in this order:

```sh
python3 scripts/extract_assets.py                     # KAREL.EXE image bank -> assets/{raw,icons,bmp,sprites}, manifest.json
python3 scripts/extract_canvas.py assets/screenshots  # pixel-match buttons -> assets/canvas, canvas-manifest.json
python3 scripts/prepare_web_data.py                   # regenerate js/original-data.js
```

Never hand-edit `js/original-data.js` — it is generated.

## Architecture

Three scripts plus the locale files, loaded with `defer` in `index.html`, in this order — `js/core.js`, `js/original-data.js`, `locales/cz.js`, `locales/en.js`, `js/app.js`:

- `js/core.js` — pure model, **no browser APIs**. UMD-style: `module.exports` under Node (tests, `scripts/kar.js`), `window.KarelCore` in the browser. World model (10×12 cells, `index = x*12 + y` column-major, `255` = wall, 0–9 markers), parser, formatter, MES/KAR codecs, interpreter.
- `js/original-data.js` — generated, sets `window.KarelOriginal`.
- `js/app.js` — all UI: canvas rendering from `assets/icons/` + `assets/sprites/`, DOM button overlays, the four modes (POMOC/F1, PRÁCE/F2, UČENÍ/F3, MĚSTO/F4), guided teaching, file import/export, and localStorage under key `karel97.web.v1` (chosen language under `karel97.lang`).

### Localization

`core.js` is the **canonical, Czech data layer** — vocabulary (`PRIMITIVES`/`CONDITIONS`/`RESERVED`), AST names, thrown errors, and persisted state are never translated. `app.js` translates only at the edges: `tw()` maps words for labels/aria, `tr()` maps sentences (locales use `{0}` templates for interpolated names), `tc()` maps typed input and editor source back to canonical and expands dot-shortcuts against the current language, `applyDom()` fills `[data-i18n]`/`[data-i18n-aria]`. Locale files are JSON-shaped JS (true `.json` cannot be `fetch()`-ed on `file://`): `words` (canonical→display), `phrases`, `help` (five pages), `gui`. The (i)-panel language row is built from `Object.keys(KarelLocales)`; adding a language = copy `cz.js`, translate values, add one `<script>` tag. Never translate user command names; documented caveat: a command name must not spell a keyword of the active language.

### Kopenogram (flowchart view)

`drawFlowchart` mirrors the DOS rendering (user-captured evidence: `analysis/kopenograms.png`): header box with a double separator; condition rows hold **only the condition name** (never KDYZ/DOKUD/JE/NENI words); negation is a `¬` glyph; KDYZ frames are **blue** with a solid ▼ in the top-right cell above the JINAK half; DOKUD/OPAKUJ frames are **green** with a loop-back up-arrow breaking the bottom border; call rows are plain text stacked **without divider lines**, and consecutive framed nodes share a single border line — primitive calls red, user command calls black. `drawSource` listing colors follow the same DOS evidence (PRIKAZ/DOKUD/OPAKUJ green, KDYZ/KONEC blue, primitives red).

### Interpreter

`C.execute(world, commands, name, input)` is a **generator with an explicit stack** — no JS recursion, so recursive user commands cannot overflow the call stack. It yields `{type: 'primitive'|'control', name}` on every primitive **and every control operation** (WHILE/REPEAT/IF/call); this is what lets `app.js` cancel empty infinite loops. Preserve this when changing control flow. Tests drive the generator manually and inject `random` for NAHODA determinism.

Commands are `{name, body}` ASTs; nodes are `call`, `repeat` (count 1–255), `if` (`condition`, `negated`, `body`, `elseBody`), `while`. Names normalize via `C.normalize` (strips diacritics, uppercases) and must not collide with keywords listed in `C.RESERVED`. Recursion is bounded at 1,280 frames, not just by stack safety — tests inject fixed `random` and match the variant texts exported as `KAREL_VARIANTS` (e.g. `/Narazil/`, `/(?:1280|nebaví|opakuje)/`).

### File-format constraints

Exports from the web app must remain loadable by the original DOS executable (verified in DOSBox; evidence in `analysis/`).

Fullscreen is entered on the first user gesture (`tryFullscreen`) and never re-forced once left; `askFinish` (the KONEC button/command) exits it and permanently suppresses re-entry for the session.

Speech (Web Speech API, no network needed on `file://`): when the ZVUK flag is on, `speak()` announces the executed command (translated display name) and work-mode error messages; the voice is picked per active locale (`cs-CZ`/`en-US`) and everything silently no-ops when `speechSynthesis` or voices are unavailable. The (i) panel carries a voice test (`#speech-test` + `#speech-state`): it reports voice availability — the *no voices* report is the diagnosis for browsers like Brave that ship none — and speaks a sample regardless of the sound flag. Where voices exist, the classic per-step beeper is silenced in favor of the voice; where none exist, it stays the audible fallback.

- **MES** is exactly 120 bytes, column-major, city only (no robot pose). Must round-trip byte-for-byte.
- **KAR** records are `name\0` + 2-byte instructions, ending in a single `0` at an opcode position. The operand byte may be `0` — **never split on zero bytes**. User calls are opcode `13 + record index`, recomputed from record order on export. NENI adds `0x50` to the condition code.
- Starting pose is `(0,11)` facing east. Directions are 0=E, 1=N, 2=W, 3=S; VLEVOVBOK increments direction. Boundaries act as walls.
- Dictionary limits: at most **243 commands**, and encoded KAR must fit in 16 KiB (`encodeKar`/`decodeKar` fail past 16385 bytes).
- `app.js` animates each executed `KROK`: for roughly a third of the step pacing it renders a recovered walking sprite at the half-cell midpoint (`dx*15, dy*17`) — `robot_animation_1` sideways, `_2` north (`dy<0`), `_3` south (`dy>0`) — then settles the standing pose on the destination cell. Turbo and Shift skip it; `stop()` cancels it.

User-facing error and status messages are **Czech** (e.g. `KarelError('Neplatné město.')`); tests match some by regex — keep wording when editing. Runtime failures that belong to Karel's personality (wall bump, walled-in, nothing to pick, marker full, recursion bound) **rotate randomly** through `KAREL_VARIANTS` in `core.js` (pick via the injected `input.random`, first variant canonical); every variant needs its English `phrases` entry. Locales translate them only at display time (`tr()` in `app.js`) — keep the canonical wording in code.
