# KAREL.EXE: recovered graphics and behavior

## Executable identification

- MS-DOS MZ executable, **116,528 bytes**.
- SHA-256: `199d19292d5fbc6b9c43a885bb490b4bdc264777b68476b60164793310ad317e`.
- MZ header: **0x1890 bytes**; 1,564 relocation entries.
- Borland Pascal-style runtime/object dispatch, with a linked **EGAVGA BGI 3.00**
  driver dated July 15, 1992.
- Observed graphics mode: **640×480, 16 indexed colors**, with a customized palette.
- The accompanying text identifies Karel 97 / Tomáš Kulhánek / 1997. Some embedded
  help text still refers to Karel 96 and a fifth typing-game sheet.

The actual visible mode tabs are help, work, learning, and city. F5 did not open
a typing-game screen in the observed executable. A typing game is not implemented
in the web reconstruction.

## Image-bank format

The complete contiguous bank occupies executable file offsets **0x09CA0–0x0FCFD**,
or **24,670 bytes**. Its logical segment is `0841`; the MZ load-image conversion is:

```text
file_offset = 0x1890 + segment * 16 + offset
```

Each stored block has:

1. Little-endian 16-bit `width - 1`.
2. Little-endian 16-bit `height - 1`.
3. Pixel rows, each containing four bitplanes in **intensity, red, green, blue** order.
   Each plane uses `ceil(width / 8)` bytes, most-significant bit first.
4. Two trailing bytes outside the pixel payload, retained in the raw extraction.

Thus block size is `6 + height * 4 * ceil(width / 8)`. Pixel indices are reconstructed
by combining the plane bits with weights 8, 4, 2, and 1.

| Dimensions | Count | Typical use |
| --- | ---: | --- |
| 40×40 | 17 | Main command/tool buttons |
| 40×30 | 7 | Four mode-tab images and three control-flow buttons |
| 28×20 | 11 | Polarity and condition buttons |
| 29×33 | 5 | Robot body, three additional robot poses, wall tile |
| 11×10 | 4 | Direction overlays |
| 15×15 | 1 | City cursor |

Total: **31 button images, four tab images, and ten sprites**.

The main button pointer table is at data-segment offset `0x033A` (file offset
`0x1AB7A`). It maps the 31 command/tool entries to far pointers into this bank.
The initial data segment is `18FB` (file base `0x1A840`).

The exported palette reproduces native DOSBox PNG colors under the RGB565 output
configuration used for verification. All **11 color indices used by the image
bank** were checked through screenshot matches. Five unused entries retain standard
EGA equivalents. These RGB values describe the captured rendering, not an assertion
about the original VGA DAC's raw six-bit register values.

Robot/cursor black-key transparency corresponds to their observed OR compositing.
Direction overlays are copied over the body, not rotated from a single sprite.

## Canvas structure

Coordinates below are native logical pixels, with right/bottom exclusive:

| Region | Bounds |
| --- | --- |
| Main city/code/help panel | `(10,10)–(319,427)` |
| City grid | origin `(14,14)`, 10 columns × 12 rows |
| Grid pitch / interior tile | 30×34 / 29×33 |
| Main command columns | x=358 and x=421; y=10,65,120,175 |
| Status panel | `(335,372)–(489,443)` |
| Input field | `(335,441)–(489,463)` |
| Dictionary panel | `(506,10)–(630,462)` |
| Mode tabs | approximately `(10,426)–(255,463)` |

Borders, tabs, marker stacks, status text, selection arrows, stippling, and flowchart
lines are drawn by code. They are not additional standalone images in the bank.
`assets/canvas/` contains observed raster versions of these artifacts, with exact
crop provenance in `assets/canvas-manifest.json`. Dynamic text and arbitrary
generated flowcharts cannot be exhaustively enumerated as a finite icon set.

## World and interpreter

- City dimensions: 10×12.
- Cell value: 0–9 markers, or `0xFF` for a wall.
- Starting pose: zero-based `(0,11)`, facing east.
- Directions: 0=east, 1=north, 2=west, 3=south. Turning left increments modulo four.
- A step tests the cell ahead; boundaries behave like walls.
- POLOZ increments the current cell to a maximum of nine; ZVEDNI decrements to zero.
- User-defined calls may recurse. Control flow includes IF/ELSE, WHILE, and a counted
  REPEAT, with counts up to 255.
- The original execution routine bounds its control stack at `0x500` entries.

### Relevant logical code addresses

| Address | Observed role |
| --- | --- |
| `05EF:0262` | Condition evaluation, including negation and directional tests |
| `05EF:042A` | KROK: test wall, update position, redraw |
| `05EF:051B` | VLEVOVBOK: increment orientation modulo four |
| `05EF:05AD` | POLOZ: marker increment and limit check |
| `05EF:068A` | ZVEDNI: marker decrement and empty-cell check |
| `05EF:0767` | Draw city cell, wall bitmap, and procedural marker stack |
| `06CF:01AD` | Read dictionary bytes into a 0x4001-byte buffer |
| `06CF:0244` | Write dictionary buffer |
| `06CF:05A2` | Execute primitive/user commands and control-flow bytecode |
| `06CF:100E` | Resolve a numbered user command to its bytecode location |
| `0FEF:00D0` | Draw an enabled bitmap button |
| `0FEF:0119` | Draw a disabled/stippled bitmap button |
| `139F:1589` | BGI image-blit entry used by the UI |

## Original file formats

### MES

Exactly **120 bytes**, with no header or palette. Cells are **column-major**:

```text
index = x * 12 + y
```

The file stores the city only, not the robot pose. The original example round-trips
byte-for-byte through the JavaScript codec.

### KAR

Each record contains an ASCII name terminated by zero, followed by two-byte
instructions, followed by a single zero at an opcode position to terminate the record.
The second byte can be zero inside an instruction; splitting on arbitrary zero bytes
would corrupt the format.

| Opcode | Meaning | Operand |
| --- | --- | --- |
| 5 | KROK | Unused |
| 6 | VLEVOVBOK | Unused |
| 7 | POLOZ | Unused |
| 8 | ZVEDNI | Unused |
| 9 | KDYZ | Encoded condition |
| 10 | DOKUD | Encoded condition |
| 11 | OPAKUJ | Repetition count |
| 12 | KONEC | 0=end; 1=then/else separator |
| 13–255 | User-defined call | Unused; target is record index `opcode - 13` |

Condition codes: 0=ZED, 1=ZNACKA, 2=VYCHOD, 3=SEVER, 4=ZAPAD,
5=JIH, 6=STISKNUTO, 7=PLNO, 42=NAHODA. Add **80 / 0x50** for NENI.

The supplied file contains arbitrary values in unused operand bytes. Export writes
those bytes as zero and recomputes user-call numbers from record order. Consequently
KAR round trips preserve decoded behavior rather than the original unused bytes.

All nine supplied definitions were recovered; see `examples/VZOR.txt`.
The original recursive SBIREJ clears every accessible marker in the example maze;
PLN fills every accessible cell to nine. Both return to the initial pose in tests.

## Verification and fidelity boundaries

- Every bank byte is accounted for by the 45 decoded blocks; original blocks are retained.
- All 31 enabled button images match native DOSBox crops exactly.
- Model tests exercise boundaries, conditions, nested control flow, recursive examples,
  malformed files, codec/source round trips, and interruptible infinite execution.
- Chrome end-to-end checks run against the local `file://` entry point without a server.
- `analysis/WEBTEST.KAR` was produced by the JavaScript encoder and executed by the
  original executable. Its program cleared the robot's nine markers with DOKUD and
  turned west with OPAKUJ. Screenshots document the load and resulting city/pose.

This is not a decompilation back to original Pascal. The world rules, bytecode, and
bitmap bank are directly supported by disassembly and runtime observations. The web
UI's frame rendering, diagram layout, browser file dialogs, sound, and animation timing
are new implementations. Browser text uses recovered A–Z/a–z BGI glyphs, with fallback
numerals and punctuation. The original help is retained as screenshots; in-app help
describes the reconstructed browser controls.

Compatibility boundaries: dictionary names currently use ASCII identifiers up to
64 characters; legacy extended-codepage names are rejected. Shift accelerates execution;
STISKNUTO follows the help's documented Ctrl test, whereas the original low-level
routine masks BIOS modifier bits that can also include Shift. Timing, pseudorandom
sequences, and incidental historical bugs are not emulated cycle-for-cycle.
