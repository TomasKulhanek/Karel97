# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static browser reconstruction of the 1997 MS-DOS teaching program Karel 97 (`KAREL.EXE`), plus tooling that recovered its bitmap assets and file formats. It is a functional reimplementation, not an emulation or decompilation. The UI keeps the original Czech labels and a 640×480 logical canvas.

The app must keep running by opening `index.html` directly from disk (`file://`). Do not add a build step, npm dependencies, ES modules, `fetch()` of local files, or network access. This is why original example bytes and glyphs are inlined into the generated `js/original-data.js`, and why images load via `new Image()`.

## Commands

```sh
npm test                                   # node --test tests/core.test.js (no deps)
node --test --test-name-pattern="SBIREJ" tests/core.test.js   # run a single test
python3 tests/browser.py                   # Playwright E2E against file://index.html; needs `pip install playwright`
CHROME_PATH=/path/to/chrome python3 tests/browser.py          # default is /usr/bin/google-chrome
npm run serve                              # optional: python3 -m http.server 8000

node scripts/kar.js decode VZOR.KAR [out.txt]   # .KAR bytecode -> readable source
node scripts/kar.js encode in.txt OUT.KAR       # source -> DOS-compatible .KAR
```

`tests/browser.py` writes screenshots and `browser-verification.json` into `artifacts/`.
`examples/VZOR.txt` holds all nine recovered example definitions — sample input for `encode`.

Regenerating assets requires Pillow. Run the scripts in this order:

```sh
python3 scripts/extract_assets.py                     # decode KAREL.EXE image bank -> assets/{raw,icons,bmp,sprites}, manifest.json
python3 scripts/extract_canvas.py assets/screenshots  # pixel-match buttons in DOSBox captures -> assets/canvas, canvas-manifest.json
python3 scripts/prepare_web_data.py                   # regenerate js/original-data.js (never hand-edit it)
```

## Architecture

There are three browser scripts plus the locale files, loaded with `defer` in `index.html`, in this order: `js/core.js`, `js/original-data.js`, `locales/cz.js`, `locales/en.js`, `js/app.js`:

- `js/core.js` contains the pure model and has no browser APIs. It is a UMD-style IIFE: it exports via `module.exports` under Node (tests, `scripts/kar.js`) and via `window.KarelCore` in the browser. It holds the world model (10×12 cells, `index = x*12 + y` column-major, `255` = wall, 0–9 markers), the source parser and formatter, the MES/KAR codecs, and the interpreter.
- `js/original-data.js` is generated. It sets `window.KarelOriginal` with BGI letter glyphs read from `KAREL.EXE`, fallback digit and punctuation glyphs, the `KAREL.MES`/`VZOR.KAR` bytes, and image names from `assets/manifest.json`.
- `js/app.js` holds all UI. It does canvas rendering with original bitmaps from `assets/icons/` and `assets/sprites/`, plus accessible DOM button overlays (`.screen-control`, `[data-id]`, `#accessible-status`). It also handles the four modes (POMOC/F1, PRÁCE/F2, UČENÍ/F3, MĚSTO/F4), the guided teaching flow, file import/export, and `localStorage` persistence under key `karel97.web.v1` (chosen language under `karel97.lang`).

### Localization

`core.js` is the **canonical, Czech data layer** — vocabulary (`PRIMITIVES`/`CONDITIONS`/`RESERVED`), AST names, thrown errors, and persisted state are never translated. `app.js` translates only at the edges: `tw()` maps words for labels/aria, `tr()` maps sentences (locales use `{0}` templates for interpolated names), `tc()` maps typed input and editor source back to canonical and expands dot-shortcuts against the current language, `applyDom()` fills `[data-i18n]`/`[data-i18n-aria]`. Locale files are JSON-shaped JS (true `.json` cannot be `fetch()`-ed on `file://`): `words` (canonical→display), `phrases`, `help` (five pages), `gui`. The (i)-panel language row is built from `Object.keys(KarelLocales)`; adding a language = copy `cz.js`, translate values, add one `<script>` tag. Never translate user command names; documented caveat: a command name must not spell a keyword of the active language.

### Kopenogram (flowchart view)

`drawFlowchart` mirrors the DOS rendering (user-captured evidence: `analysis/kopenograms.png`): header box with a double separator; condition rows hold **only the condition name** (never KDYZ/DOKUD/JE/NENI words); negation is a `¬` glyph; KDYZ frames are **blue** with a solid ▼ in the top-right cell above the JINAK half; DOKUD/OPAKUJ frames are **green** with a loop-back up-arrow breaking the bottom border; call rows are plain text stacked **without divider lines**, and consecutive framed nodes share a single border line — primitive calls red, user command calls black. `drawSource` listing colors follow the same DOS evidence (PRIKAZ/DOKUD/OPAKUJ green, KDYZ/KONEC blue, primitives red).

### Interpreter design

`C.execute(world, commands, name, input)` is a **generator** with an explicit stack. It does not use JS recursion, so recursive user commands are bounded and cannot overflow the call stack. It yields `{type: 'primitive'|'control', name}` on every primitive and on every control operation (WHILE/REPEAT/IF/call). This lets `app.js` step, animate, pause, and cancel even empty infinite loops. Keep this property when changing control flow. Tests drive the generator manually and inject `random` for NAHODA determinism.

Commands are an array of `{name, body}` ASTs. Nodes are `call`, `repeat` (count 1–255), `if` (`condition`, `negated`, `body`, `elseBody`), and `while`. Names are normalized via `C.normalize`, which strips diacritics and uppercases. `C.RESERVED` lists keywords that cannot be command names. Recursion is bounded at 1,280 frames — tests inject fixed `random` and match the variant texts exported as `KAREL_VARIANTS` (e.g. `/Narazil/`, `/(?:1280|nebaví|opakuje)/`).

### Fidelity constraints

`REVERSE_ENGINEERING.md` is the authoritative spec for the binary layout, opcodes, condition codes, world rules, and known compatibility boundaries. Read it before changing codecs or semantics. Key points:

- **MES** is exactly 120 bytes, column-major, city only (no robot pose). It must round-trip byte-for-byte.
- **KAR** records are `name\0` followed by 2-byte instructions, ending in a single `0` at an opcode position. The operand byte may be `0`, so never split on zero bytes. User calls are opcode `13 + record index`, recomputed from record order on export. NENI adds `0x50` to the condition code.
- Starting pose is `(0,11)` facing east. Directions are 0=E, 1=N, 2=W, 3=S, and VLEVOVBOK increments the direction. Boundaries act as walls.
- Dictionary limits: at most **243 commands**, and encoded KAR must fit in 16 KiB (`encodeKar`/`decodeKar` fail past 16385 bytes).
- `app.js` animates each executed `KROK`: for roughly a third of the step pacing it renders a recovered walking sprite at the half-cell midpoint (`dx*15, dy*17`) — `robot_animation_1` sideways, `_2` north (`dy<0`), `_3` south (`dy>0`) — then settles the standing pose on the destination cell. Turbo and Shift skip it; `stop()` cancels it.
- Files exported from the web app must stay loadable by the original DOS executable. `analysis/` holds the evidence that this was verified in DOSBox.
- Fullscreen is entered on the first user gesture (`tryFullscreen`) and never re-forced once left; `askFinish` (the KONEC button/command) exits it and permanently suppresses re-entry for the session.

Speech (Web Speech API, no network needed on `file://`): when the ZVUK flag is on, `speak()` announces the executed command (translated display name) and work-mode error messages; the voice is picked per active locale (`cs-CZ`/`en-US`) and everything silently no-ops when `speechSynthesis` or voices are unavailable. The (i) panel carries a voice test (`#speech-test` + `#speech-state`): it reports voice availability — the *no voices* report is the diagnosis for browsers like Brave that ship none — and speaks a sample regardless of the sound flag. Where voices exist, the classic per-step beeper is silenced in favor of the voice; where none exist, it stays the audible fallback.

Error and status messages shown to users are in Czech, for example `KarelError('Neplatné město.')`. Tests match some of them by regex. Runtime failures that belong to Karel's personality (wall bump, walled-in, nothing to pick, marker full, recursion bound) **rotate randomly** through `KAREL_VARIANTS` in `core.js` (pick via the injected `input.random`, first variant canonical); every variant needs its English `phrases` entry. Locales translate them only at display time (`tr()` in `app.js`) — keep the canonical wording in code. Locales translate them only at display time (`tr()` in `app.js`) — keep the canonical wording in code.
