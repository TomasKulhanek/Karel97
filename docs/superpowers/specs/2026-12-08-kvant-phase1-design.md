# KVANT mode, phase 1 — design

Requirements: `QUANTUM_MODE.md` (the assignment). This document records the answers
to its "questions for the agent", the decisions made with the author on 2026-12-08,
and the calls left to the builder. Where this document is silent, the assignment rules.

## Intent

Pupils learn the first ideas of quantum computing the way they learn programming in
Karel: a tiny set of basic commands, everything else taught by the pupil. Phase 1 must
let a pupil build an entangled pair, teleportation over three qubits and a two-qubit
search, on a city that models real machines (VLQ in Ostrava by default).

## Goals, non-goals, anti-goals

- Goals: everything listed under "Phase 1 delivers" and "Acceptance checks" in the assignment.
- Non-goals: the T gate, teacher oracles, statistics runs, circuit diagrams, lessons, noise
  (assignment, "Left for later phases").
- Anti-goals: any change to classic modes, classic files or DOS compatibility; independent
  random coins instead of a true joint state; a step that visibly stalls in `MRIZKA`.

## Constraints (from the project)

- Runs from `file://`, no build, no modules, no `fetch()`; new scripts are plain
  `<script defer>` files that also export CommonJS for Node tests.
- `js/core.js` and the new quantum engine stay browser-free.
- Stored work, AST vocabulary and exports stay canonical Czech; translation at the UI edge.
- Existing automated checks keep passing (one test-data rename, see Decisions 2).

## Approaches considered

**Quantum state**

- **Stabilizer tableau (chosen).** `OTOC` (X), `ROZTOC` (H), `PROVAZ` (CNOT) and `ZMER`
  (Z measurement) are Clifford operations; the Aaronson–Gottesman tableau tracks them exactly
  for any number of qubits. Measured on the development machine with 120 qubits all spun and
  chained both ways: X 0.9 µs, H 1.3 µs, CNOT 1.9 µs, random measurement ≈ 50 µs,
  entanglement grouping (once per redraw) 0.65 ms. A school computer ten times slower stays
  under 10 ms per step. Cost: the later T gate cannot use it (the assignment expects that).
- State vector — exact and supports the T gate, but limited to ~20 qubits; fails the
  120-qubit requirement. Kept in mind for phase 2 small cities.
- Independent coins — rejected by the assignment.

**UČENÍ layout when entered from KVANT**

- **Three columns (chosen by the author).** The left column (KROK … KONEC) shifts left, the
  right cluster (OPAKUJ, DOKUD, KDYZ, JE/NENI, conditions) shifts right, and a new middle
  column holds plain text buttons for `OTOC`, `ROZTOC`, `PROVAZ`, `ZMER` and the condition
  `QUBIT`.
- A compact row of small buttons above the message box — rejected by the author.

## Design

### Quantum engine (`js/quantum.js`, new)

- Tableau over n ≤ 120 qubits, bit-packed rows (2n+1 rows), operations X, H, CNOT,
  measure(q, random) returning `{ value, random }`. The random source is the injected
  `input.random`, as for `NAHODA`.
- `undecided(q)`: the measurement of q would be random (some stabilizer row has X/Y on q).
- `groups()`: entanglement groups of the undecided qubits — convert the stabilizer rows to
  graph-state form (Gaussian elimination on X with per-qubit Hadamard where no pivot exists)
  and take connected components of the adjacency; components of size ≥ 2 get a rim colour.
- `amplitudes(U)` for |U| ≤ 4 undecided qubits: the definite qubits factor out, so every
  stabilizer element has only Z on them; replace those Z by their known ±1 values, pick |U|
  independent generators supported on U, and project a basis state of the 2^|U| space with
  Π(I+g)/2. Amplitudes are real (±) because no phase gate exists in phase 1.
- `probability(q)` = 0, 1 or ½ (stabilizer states give nothing else).

### Quantum city

- Separate world object for KVANT: walls, markers, cell kinds (house `Q`, helper house `P`,
  resonator `R`, gate zone `Z`, free), links, moving rule, Karel's pose, coins (position of
  each qubit, carried coin), and the tableau. Qubit numbers are house numbers in reading order.
- Classic world, its pose and colour are untouched while in KVANT and come back on F2.
- Persistence (`karel97.web.v1`, new optional fields): the quantum city as architecture text,
  Karel's quantum pose, and `lastMode`. The qubit state is not stored: after reload every coin
  is home and 0 (builder's call, consistent with "state is not stored" for files).
- The state resets to all zeros with every coin home on: city edit, load, architecture
  change, and `NULUJ`.

### Architecture text format

Plain text, keywords tolerant of case and diacritics like command names. Lines starting with
`;` are comments and empty lines are ignored. Settings, then a 12-row map with 10 cells per
row separated by single spaces.

```
NAZEV: VLQ
POPIS: Kvantovy pocitac VLQ v Ostrave: 24 qubitu kolem jednoho rezonatoru.
SPOJENI: REZONATOR
PRESOUVANI: JEDEN
KAREL: E12 SEVER
MAPA:
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
. . . Q R Q . . . .
```

- Map characters: `.` free, `#` wall, `1`–`9` markers, `Q` house, `P` helper house,
  `R` resonator, `Z` gate zone. Cells are named A1 (north-west) … J12 (south-east).
- `SPOJENI` (links): `SOUSEDE` neighbouring houses (Q/P); `REZONATOR` R next to Q;
  `ZONA` neighbouring Z cells; `VSUDE` any two neighbouring non-wall cells; `SEZNAM` only
  the pairs on `SPOJ: D4-E4` lines (neighbours only).
- `PRESOUVANI` (moving): `NE`, `JEDEN` (at most one coin away from its house, carried or
  lying), `VOLNE` (any number away; Karel still carries one at a time).
- `KAREL: <cell> <SEVER|JIH|VYCHOD|ZAPAD>`; the cell must not be a wall.
- Checks on loading, each refused with the line number and the problem, nothing loaded
  partially: wrong row count or row width, unknown character, missing or invalid `KAREL`,
  unknown setting value, `SPOJ` between non-neighbours, more than 120 qubits.
- Saving writes the same format; the built-in catalogue (`js/architectures.js`, new) is a list
  of these text blocks, so every entry is also an example file.

### Built-in maps (agent proposals for the four the assignment leaves open)

- `KRUH` (16): the outline of a 5×5 square (C4–G8), `SOUSEDE`, `NE`.
- `PLAST` (73): six full rows of ten (rows 1, 3, …, 11) joined by single bridge houses
  alternating at columns A/E/I and C/G, `SOUSEDE`, `NE`; mostly two or three links, row ends
  one. The description says it simplifies a heavy-hexagon chip.
- `DRAHA` (16): a loop of houses on the outline of C4–H7 around a two-cell gate zone
  (E5, F5), `ZONA`, `VOLNE`.
- `ATOMY` (60): houses in A2–F11 (6×10) and a 2×2 gate zone at H6–I7, `ZONA`, `VOLNE`.
- Others as in the assignment table; `RADA` is a vertical line of 12, `IONTY` two rows of ten
  with a free row between them, `VSUDE`, `VOLNE`; `OPRAVA` alternates `Q` and `P` on 5×5.
- Delivery order: `LABORATOR`, `RADA`, `VLQ`, `MRIZKA` first; the other eight as a later task.

### Commands and conditions (in `core.js` execution)

- `OTOC`, `ROZTOC`, `ZMER` act on the coin under Karel; `PROVAZ` on the coin under Karel
  (control) and the coin in front (target) when their two cells are linked. Each yields one
  primitive step (pacing, animation, turbo, LADENI position all as for `KROK`).
- `ZVEDNI` / `POLOZ` on coins follow the assignment; Karel carries at most one coin.
- `ZNACKA` on a coin cell measures it (true = 1); `QUBIT` never measures; `PLNO` is false on
  a coin cell.
- Messages (shown with diacritics, English in `phrases`): the seven in the assignment plus two
  builder's calls: `Už nesu qubit.` (ZVEDNI while carrying) and `Na qubit značku položit
  nemohu.` (POLOZ without a carried coin on a coin cell).
- Classic PRÁCE: before a run starts, if the called command reaches any of the four commands or
  `QUBIT`, the run is refused with `Tento příkaz umím jen v kvantovém městě.` (builder's call:
  checked up front, so Karel does not half-run).

### Screens

- **Tabs:** fifth tab `KVANT` (F5) at x = 230; its picture is the PRÁCE tab with yellow
  recoloured blue. F5 is captured (`preventDefault`) and never reloads.
- **Karel:** yellow parts of the robot, walking and tab bitmaps recoloured to a blue that stays
  visible on the black city and next to coins (builder tunes it); same animation rules.
- **KVANT buttons:** `OTOC`, `ROZTOC`, `PROVAZ`, `ZMER` as a 2×2 block of full-size buttons
  under ZVEDNI/KONEC (x 358/421, y 230/285); drawn icons: flipped coin, spinning coin, two
  coins with a line, eye over a coin. They end above the LADENI box (y 340).
- **City drawing:** resonator and gate-zone backgrounds, links as short lines between cell
  centres, house numbers that stay when the coin is away, coins per the assignment's picture
  table, carried coin drawn with Karel; animations per command, skipped in turbo, cancelled by
  `stop()`.
- **State panel:** lower part of the dictionary panel in KVANT (dictionary keeps the upper part
  and scrolls). Header: architecture name (opens the chooser dialog) and `NULUJ` (EN `RESET`).
  ≤ 4 undecided: one bar per value combination, labelled by house numbers in ascending order,
  up for +, down for −, height = |amplitude|. > 4: one probability bar per undecided qubit,
  scrollable. None: empty.
- **UČENÍ from KVANT:** three columns as chosen above; the middle text buttons follow the same
  enable rules as their neighbours (commands while building, `QUBIT` only at the condition step).
  It fits: between the source panel (ends x = 319) and the dictionary (starts x = 506) there are
  about 181 px; the left column is 45, the middle column 45 (the longest label, `MEASURE`, is
  41 px in the thin button font) and the right cluster measures 70 (x 410–480 today), leaving
  gaps of about 5 px, e.g. left 324, middle 374, right cluster from 425.
- **MĚSTO from KVANT:** a fifth tool `QUBIT` (key Q) places and removes a house; an
  `ARCHITEKTURA` button opens the chooser; ULOŽ / NAČTI use the architecture text format;
  NAČTI also accepts a classic `.MES` as a starting layout without qubits.
- **POMOC:** one more help page about KVANT, the four commands and the coin picture.

### Vocabulary

- Reserved: `OTOC`, `ROZTOC`, `PROVAZ`, `ZMER`, `QUBIT`, `KVANT` (diacritics-tolerant through
  `normalize`).
- English: `FLIP`, `TOSS` (see Decisions 2), `LINK`, `MEASURE`, `QUBIT`, `QUANTUM`, `RESET`.

### Saving dictionaries

- Without quantum commands: unchanged KAR export, byte-identical to today.
- With quantum commands: the save dialog warns that the original program cannot read them and
  offers (a) the whole dictionary as source text `PRIKAZY.TXT` (default) and (b) a `.KAR` of
  only the commands that do not reach quantum commands, listing by name what was left out.

## Decisions made with the author (2026-12-08)

1. UČENÍ from KVANT uses three columns with a middle column of plain text quantum buttons.
2. `ROZTOC` needs an English label that does not clash with the existing browser test, which
   teaches a user command `SPIN`. Candidates: **`TOSS`** (recommended: the coin metaphor — a
   tossed coin is undecided until it lands), `TWIRL`, `WHIRL`, `MIX`. None clashes with the
   current vocabulary or tests. Pending the author's pick; `TOSS` assumed.
3. Clashing names in loaded or restored dictionaries (a taught command named like a new
   keyword) are renamed by appending `_K` (for KVANT), with `_K2`, `_K3` … if that name is
   taken too; every call is renamed with it, and one message lists the renames. Applies to KAR,
   TXT and JSON imports and to stored work restored from the browser.

## Left to the builder

Exact pixel geometry, colours, coin and icon drawings, animation timing within the pacing
rules, tableau bit layout, and how `core.js` reaches the quantum engine (it must stay
browser-free and CommonJS-testable).
