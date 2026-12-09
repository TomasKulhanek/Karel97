# Karel 97 — graphics recovery and static web reconstruction

**Open [`index.html`](index.html) in a modern browser.** It runs directly from disk,
without a build, server, npm dependencies, account, or network connection.
The interface keeps the original Czech labels and 640×480 logical canvas.
The screen scales to fit the window while preserving its 4:3 aspect ratio, keeps a
24 px margin from the window borders outside fullscreen, and the
first click or key press enters fullscreen (like F11) and sends every further key
to Karel. Every alphanumeric or symbol keystroke lands in the command input,
wherever the focus is, and focus returns to the input after each executed or
interrupted command; the city editor keeps its own digit and letter keys.
Browsers require one interaction before a page may enter fullscreen, so
fullscreen-at-load cannot be triggered by the page itself; for a true
launch-in-kiosk experience start the browser in its own kiosk mode, for example
`google-chrome --kiosk index.html` (or `--start-fullscreen` for a closable window).
The small **(i)** icon in the bottom-right corner shows technical
information and web-only tools — loading the original sample, a new work, the
archive download, the animation speed and a voice test with its diagnosis —
and any click or key press hides it again and returns focus to the app.

For HTTP hosting, upload this directory to any static host, or run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Recovered graphics

- [Bitmap gallery](assets/index.html): all **45 embedded images**, plus **52 canvas crops**.
- [Contact sheet](assets/contact_sheet.png): overview of the embedded image bank.
- `assets/icons/`: native-size indexed PNGs, including button labels.
- `assets/bmp/`: Windows BMP versions of the embedded images and canvas crops.
- `assets/raw/`: unchanged original BGI image blocks.
- `assets/sprites/`: transparent robot, direction, city-cursor, and mouse-pointer sprites.
- `assets/canvas/`: all **31 complete button widgets**, panels, tabs, logo,
  scroll controls, an example flowchart, and representative disabled/selected states.
- `assets/screenshots/`: **17 native DOSBox captures**, each 640×480.
- `assets/manifest.json`: dimensions, executable offsets, palette, and source hashes.
- `assets/canvas-manifest.json`: screenshot crop coordinates and verification counts.

Every one of the 31 embedded button images was matched **pixel-for-pixel** to an
enabled button in a native DOSBox screenshot before its surrounding frame was cropped.
The original executable and supplied example files are retained in the project root.

## Web functionality

| Mode | Implemented functionality |
| --- | --- |
| **PRÁCE / F2** | Move (with an animated walking pose over the midpoint of each step), turn left, put/pick markers, execute dictionary commands, turbo, sound — with spoken commands and read-out errors (F9), pause/resume, interrupt, **LADĚNÍ** debug view |
| **UČENÍ / F3** | Guided command construction, undo, recursive calls, nested IF/WHILE/REPEAT, text editing, dependency-aware deletion, structural flowcharts, archive export |
| **MĚSTO / F4** | 10×12 city, walls, 0–9 markers per cell, pointer/drag and keyboard editing, cursor positioning, clear/load/save |
| **POMOC / F1** | Help pages, navigated with PgUp/PgDown or the mouse wheel |
| **KVANT / F5** | Quantum city with qubits drawn as coins, four quantum commands, the `QUBIT` condition, a state panel and a choice of quantum computers (see below) |

Open the **(i)** corner icon and click **Načíst původní ukázku** to load the
supplied `KAREL.MES` and `VZOR.KAR`.
Then click **SBIREJ** in the dictionary: the original recursive program clears the
maze's markers and returns Karel to his starting position and orientation.
**PLN** fills the same maze with nine markers per accessible cell.

### Teaching a command

1. Press **F3**, type a new name, and press Enter.
2. Add commands using the original bitmap buttons or the input line.
3. **OPAKUJ** asks for 1–255 repetitions; **KDYŽ / DOKUD** ask for JE/NENÍ and a condition.
4. **KONEC** closes a block. In an IF block, the first KONEC begins JINAK, and the next closes the IF.
5. At the outer level, **KONEC** saves the definition. **CHYBA** undoes the last insertion.

The **Editor příkazů** button also accepts complete source, for example:

```text
PRIKAZ KE_ZDI ZNAMENA
  DOKUD NENI ZED
    KROK
  KONEC
KONEC
```

Commands may call themselves or other dictionary entries. Empty infinite loops
remain interruptible because the interpreter yields on control operations as well
as robot movements. A 1,280-frame bound protects recursive execution.

### Debugging (LADĚNÍ)

In the work mode the column under NAČTI holds TURBO (F8), the **ZVUK** toggle (F9),
the **LADĚNÍ** toggle (F10) and KONEC; pressed toggles show which are on.
LADĚNÍ (or typing `LADENI`, `DEBUG` in English) toggles a debug view. While a dictionary command runs, the message box grows
a little and shows the running command, its recursion depth (magenta number on the
right), and four lines of its source: one before, the current line on a yellow bar,
and two after. After an error the view stays on the failing line, so students can see
why the run stopped. The setting is saved with the work; when it is off, the screen
is unchanged.

### Files and persistence

- **ULOŽ / F6:** downloads a DOS-compatible `.MES` city or `.KAR` dictionary.
- **NAČTI / F7:** imports an original file. Ctrl+NAČTI or `PRIPOJ` merges a dictionary.
- The file picker also accepts UTF-8 source `.txt` files and command-array JSON.
- The editor can export readable source. ARCHIV records accepted definition changes;
  **Stáhnout archiv** downloads that history as `ARCHIV.TXT`.
- Work is automatically saved in browser local storage where available.
- **Nová práce** (in the **(i)** panel) resets the world and dictionary. Download any work you want to keep first.

### KVANT — the quantum mode

**F5** (or the fifth tab) switches to KVANT, the quantum counterpart of PRÁCE; it never
reloads the page, and **F2** returns to the classic city exactly as it was left. Karel
turns blue. The quantum city and the classic city are separate, each with its own
position of Karel; the dictionary is shared.

- **Qubits** are coins in numbered houses: an empty ring is 0, a full disc 1, a partly
  filled coin is undecided (its filling is the chance of 1); coins linked together
  share a coloured rim. The engine computes the true joint state, entanglement included.
- **The resonator** (`R` cells, the avenue of `VLQ`) is one more qubit, `R`: a bar along
  the strip, empty at 0, filled at 1, partly filled while undecided, with the rim of its
  group. Standing on any of its cells, Karel's commands act on `R`; `PROVAZ` works from a
  house onto the avenue and back. Two far houses A and B are linked through it: `PROVAZ`
  house A → R, R → house B, then house A → R again, which leaves `R` at 0.
- **Four commands** act on the qubit under Karel (a coin, or `R` on the avenue): `OTOC` (FLIP, X gate), `ROZTOC`
  (TOSS, Hadamard), `PROVAZ` (LINK, CNOT onto the coin ahead along a link) and `ZMER`
  (MEASURE). The condition `QUBIT` asks whether Karel stands on a qubit; `ZNACKA` on a
  coin measures it. A command that uses them stops in classic PRÁCE with
  *Tento příkaz umím jen v kvantovém městě.*
- **State panel** under the dictionary: amplitude bars for up to four undecided
  qubits, probability bars for more; **NULUJ** (RESET) returns every coin to 0.
- **Cities** (the machine button opens the chooser): twelve built-in architectures from the three-qubit `LABORATOR` to the 120-qubit `MRIZKA` grid, including `VLQ` (the Ostrava machine, 24 houses around the resonator qubit `R`; the default) and ion and atom machines (`IONTY`, `DRAHA`, `ATOMY`) where Karel carries coins; in `IONTY`, which links any two neighbouring cells, only the links of cells holding a coin are drawn. Their text lives in
  `js/architectures.js`.
- **UČENÍ and MĚSTO from KVANT** add the quantum buttons, and in MĚSTO the `QUBIT`
  tool (key **Q**) places and removes houses; resonator and gate-zone cells take no walls,
  houses or markers. ULOŽ/NAČTI there use the architecture
  text format (`MESTO-<name>.TXT`); NAČTI also takes a classic `.MES` as a layout
  without qubits. **F1** from KVANT opens the KVANT help page.
- **Saving a dictionary** without quantum commands is unchanged and byte-identical
  `.KAR`. With quantum commands the save dialog explains that the DOS program cannot
  read them and offers the whole dictionary as source text `PRIKAZY.TXT` (default),
  or a `.KAR` of only the commands that reach nothing quantum, naming what was left out.
- **Older dictionaries** that define a command named `OTOC`, `ROZTOC`, `PROVAZ`,
  `ZMER`, `QUBIT` or `KVANT` are renamed `NAME_K` (`_K2` … if taken), with every call,
  on KAR, TXT and JSON import and when stored work is restored; the status line lists
  the renames.
- The quantum city layout, Karel's pose in it and whether KVANT was the last mode are
  remembered with the rest of the work; the coins' state is not, they start at 0.

## Code and analysis

| File | Purpose |
| --- | --- |
| `js/core.js` | Pure world model, parser, formatter, interpreter, MES/KAR codecs |
| `js/quantum.js` | Qubit engine (stabilizer tableau), quantum city, architecture text format |
| `js/architectures.js` | Text of the twelve built-in quantum cities |
| `js/app.js` | Canvas rendering, accessible button overlays, teaching UI, browser integration, localization edge |
| `js/original-data.js` | Generated local copies of original example bytes and glyph data |
| `locales/cz.js`, `locales/en.js` | Locale data: words, sentences, help pages, and panel/dialog strings (Czech is the canonical template) |
| `scripts/extract_assets.py` | Lossless executable bitmap-bank decoder |
| `scripts/extract_canvas.py` | Verified screenshot matching and canvas cropping |
| `scripts/prepare_web_data.py` | Packages example bytes and original letter glyphs for offline use |
| `scripts/kar.js` | Command-line bytecode/source converter |
| [REVERSE_ENGINEERING.md](REVERSE_ENGINEERING.md) | Binary layout, routine addresses, behavior, and fidelity boundaries |

Decode the supplied dictionary into readable source:

```sh
node scripts/kar.js decode VZOR.KAR
node scripts/kar.js encode my-commands.txt MY.KAR
```

[`examples/VZOR.txt`](examples/VZOR.txt) contains all nine recovered example definitions.

## Localization

Open the **(i)** corner icon: the first row is the language list — **cz** (default) and
**en**. Switching it translates every visible sentence, the command vocabulary
(`KROK→STEP`, `VLEVOVBOK→TURNLEFT`, `POLOZ→PUT`, `ZVEDNI→PICK`, `KDYZ→IF`,
`OPAKUJ→REPEAT …`, `ULOŽ→SAVE` …), the help pages, and the panel/dialog texts; the
canvas button bitmaps from the original program keep their pixel look.

Translations live in JSON-shaped files `locales/cz.js` and `locales/en.js` because
the app intentionally cannot `fetch()` on `file://`. The data layer stays canonical
Czech — saved work, imported and exported files keep the canonical names, so a
dictionary taught in English still round-trips through the original DOS program.
One caveat: a taught command may not spell a keyword of the active language
(`STEP`, `END`, `WALL` … cannot be command names in English, `KROK`/`KONEC`… in Czech).

To add a language: copy `locales/cz.js`, translate the *values* (word keys and Czech
phrases stay canonical), register it on `window.KarelLocales`, and add one
`<script>` tag to `index.html` — the two-letter list in the (i) panel picks it up
automatically.

## Verification

```sh
npm test                       # 54 checks: 20 model/language/format, 12 qubit engine, 22 KVANT commands
python3 -m pip install playwright pillow
python3 tests/browser.py        # 14 Chrome end-to-end checks, opening file:// directly
python3 tests/browser_kvant.py  # 38 KVANT end-to-end checks
```

The browser check uses `/usr/bin/google-chrome`; override it with `CHROME_PATH`.
It verifies graphical loading, movement, city editing, genuine DOS file imports,
recursive example execution, guided teaching, undo, editing, flowcharts, stepping,
downloads, reload persistence, infinite-loop cancellation, the English localization,
the debug view, and a mobile viewport. `browser_kvant.py` covers the KVANT mode: F5
without reload, the commands and their animations, the state panel, the chooser,
UČENÍ and MĚSTO from KVANT, architecture files, quantum dictionary saving, the `_K`
renames on import and restore, the KVANT help page in both languages, classic dot
shortcuts, resonator protection in MĚSTO, the VLQ resonator qubit (twelve pairs through `R`
with their rim colours, two far houses, older stored VLQ), and carrying and links in IONTY.
Screenshots and results are in [`artifacts/`](artifacts/).

A newly encoded dictionary containing **WEBTEST** was also loaded and executed
inside the original DOS executable: its WHILE loop removed nine markers and its
REPEAT loop turned the robot twice. Evidence is in `analysis/`.

### Regenerating graphics

Requires Python and Pillow. Native DOSBox screenshots are already included:

```sh
python3 -m pip install Pillow
python3 scripts/extract_assets.py
python3 scripts/extract_canvas.py assets/screenshots
python3 scripts/prepare_web_data.py
```

The web application is a **functional reconstruction**, not execution of the DOS
binary and not recovered Pascal source. Bitmap contents are exact; browser text,
some drawn widgets, sound, and timing are reconstructed, while the kopenogram
layout follows the original program's flowchart conventions (see
`analysis/kopenograms.png`). See the
analysis notes for the explicit compatibility boundaries.
