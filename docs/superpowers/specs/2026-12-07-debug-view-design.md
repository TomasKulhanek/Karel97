# Debug view (LADĚNÍ / DEBUG) — design

## Intent

Students following their program step by step in PRÁCE mode should see *where* in
their source Karel is, so they understand why a run fails or does something
unexpected. Toggled by a new LADĚNÍ / DEBUG button.

## Goals

- While a dictionary command runs, the message box shows the "Provádím X" line,
  the name of the command currently executing, and its source around the current
  line: 1 line before, the current line highlighted, 2 lines after, with original
  indentation.
- In recursion, the recursion depth is shown as a bare number on the right, in a
  different color.
- When a run fails, the view freezes on the failing line (highlighted) and the
  error text stays visible — the moment students need it most.
- Off by default; when off, the screen is exactly as today.

## Non-goals

- No breakpoints, variable inspection, or stepping beyond what play/pause already does.
- No debug view in UČENÍ / MĚSTO / POMOC modes.

## Anti-goals

- Hiding the city while debugging (students must see Karel and the code together).
- Changing stored work, export formats, or KAR/MES compatibility.

## Approaches

- **A. Taller message box while debugging (chosen).** In PRÁCE mode the button
  columns end near y=225; the box grows upward into the free space below them.
  Room for indentation and the error; no change when debug is off. Trade-off:
  diverges from the DOS layout while on.
- B. Same box, squeezed lines without indentation — rejected: unreadable, loses
  the block structure students are trying to follow.
- C. Overlay on the city panel — rejected: covers Karel.

## Design

- **Interpreter (`js/core.js`).** `C.execute()` additionally reports a position on
  every yield and on failure: the executing user command's name, the index of the
  current line in `C.formatCommand(command)` output, and the depth (number of user
  command frames on the stack; top-level call = 1). Existing `{type, name}` fields
  stay; DOKUD/OPAKUJ re-checks point at their header line, the JINAK branch at its
  lines. Errors carry the last position so the UI can freeze on it. Covered by a
  new `tests/core.test.js` test (line indices for nested blocks, depth in SBIREJ,
  position on a wall-bump error).
- **Box (`js/app.js`).** With debug on and a run active or just failed, the panel
  at (335, 372) grows upward to roughly y≈290 (bottom edge and input line
  unchanged). Rows, top to bottom: status message (red background on error, as
  today), command name, four source lines (1 before, current, 2 after) with a
  highlight bar on the current one.
  Lines are clipped to the box width; colors follow `drawSource`. Depth is drawn
  right-aligned on the command-name row in a distinct palette color, number only.
  Running a bare primitive (no source) shows the normal box.
- **Button.** Drawn text button (no original bitmap exists) at (421, 230), below
  KONEC in PRÁCE mode, toggle state like TURBO, enabled during runs so it can be
  flipped mid-run. Typing `LADENI` in the command line toggles it too.
- **Localization.** New canonical word `LADENI` (display `LADĚNÍ`), English
  `DEBUG`, added to `RESERVED`; status phrases "Ladění zapnuto." / "Ladění
  vypnuto." with English entries. Help page for PRÁCE mode mentions it.
- **Persistence.** `debug` boolean stored alongside `turbo` in `karel97.web.v1`.

## Left to the builder

Exact pixel geometry, highlight and depth colors from the 16-color palette, and
how the position is threaded through the generator, within the constraints above.
Browser test (`tests/browser.py`) gains a check that the debug box renders and
freezes on an error.
