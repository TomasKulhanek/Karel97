# Lecture 2 — New commands, IF (KDYZ), WHILE (DOKUD) and REPEAT (OPAKUJ)

**Goal:** the student creates own commands, understands the difference between a
**single-shot condition (IF / KDYZ)** and a **repeated condition (WHILE /
DOKUD)**, and can use the counted loop **REPEAT / OPAKUJ**. Verified on four
tasks: reach the wall, fill a cell, fill a row, fill the whole town, and draw a
checkerboard.

**Equipment:** `index.html`, the programs from
[prikazy-lekce-2.txt](prikazy-lekce-2.txt) (loadable with LOAD / F7).

---

## 1. LEARNING mode (F3) — a new command

In LEARNING mode new commands are **composed from commands Karel already
knows** (English keywords shown; the app accepts them when the language is
`en`):

```text
COMMAND NAME MEANS
  ...body...
END
```

- The name: letters, digits, `-` or `_` (must not clash with the keywords).
- The body: direct commands from lecture 1 and **previously taught** commands.
- Clicking a command in the dictionary runs its whole body.

The text form is edited through the **EDIT** button → text editor → *Apply the
commands*. Fastest path for the lesson: load
[prikazy-lekce-2.txt](prikazy-lekce-2.txt).

## 2. Three control structures

| | IF / KDYZ | WHILE / DOKUD | REPEAT / OPAKUJ |
| --- | --- | --- | --- |
| what it does | asks once and acts | repeats **as long as** the condition holds | runs a **fixed count** |
| condition | IS / ISNT + condition | IS / ISNT + condition | a number 1–255 |
| when it ends | immediately | when the condition stops holding | after all repeats are used |
| danger | missing END | endless loop | walks into a wall when the count is wrong |

Conditions: **WALL** (wall ahead), **MARKER** (marker under me),
**FULL** (9 markers under me), **NORTH / EAST / WEST / SOUTH** (heading),
**RANDOM** (random yes/no), **PRESSED** (you hold Ctrl).

## 3. Task 1 — GO-WALL, three variants (the KEZDI example)

### a) the blind variant — counting steps

```text
COMMAND GO-WALL-BLIND MEANS REPEAT 12 TIMES STEP END END
```

In the empty town there are **9 steps** from the corner to the wall. The 12th
step walks into it and the whole run stops with an error. Try
`REPEAT 9 TIMES STEP END` — exactly right.

### b) the protected variant — IF inside REPEAT

```text
COMMAND ONE-STEP MEANS IF ISNT WALL STEP END END
COMMAND GO-WALL-SAFE MEANS REPEAT 100 TIMES ONE-STEP END END
```

Here the **IF asks before every step** — in 100 iterations Karel walks 9 steps
and asks 91 more times. **No error.**

### c) the clean variant — WHILE

```text
COMMAND GO-WALL MEANS WHILE ISNT WALL STEP END END
```

**WHILE** = the same idea as b), but written properly: repeat while the
condition holds.
> IF + counted repeating ≈ WHILE. WHILE is exactly the shortcut for that.

## 4. Task 2 — FILL-CELL (markers on one cell)

A cell holds **9 markers**:

```text
COMMAND FILL-CELL-REPEAT MEANS REPEAT 9 TIMES PUT END END
```

and the elegant recursive variant (IF → ELSE → calls itself):

```text
COMMAND FILL-CELL MEANS IF IS FULL END ELSE PUT FILL-CELL END END
```

- `IF IS FULL` — if there are already nine under me, **do nothing**.
- Otherwise **PUT** one and **call myself** → recursion (the engine bounds it
  at 1,280 frames).

> Question for students: how many times does `IF IS FULL` run?
> (9× putting, the 10th IF decides "done".)

## 5. Task 3 — FILL-ROW (fill a row)

```text
COMMAND FILL-ROW MEANS PUT WHILE ISNT WALL STEP PUT END END
```

From the bottom-left corner it fills **all 10 cells** (one marker each) and
**without an error** stops at the wall. Notice: `PUT` stands **before the loop**
(the first cell) and **inside the body** (every next one). Why are both needed?

## 6. Task 4 — FILL-TOWN (fill the empty town)

A snake that fills the whole town row by row (12 rows, alternating right and
left heading):

```text
COMMAND UP-EAST MEANS TURNLEFT STEP TURNLEFT END
COMMAND UP-WEST MEANS TURNLEFT TURNLEFT TURNLEFT STEP TURNLEFT TURNLEFT TURNLEFT END
COMMAND FILL-TOWN MEANS REPEAT 5 TIMES FILL-ROW UP-EAST FILL-ROW UP-WEST END FILL-ROW UP-EAST FILL-ROW END END
```

- `UP-EAST` — at the east wall: turn north, step up, turn west (left).
- `UP-WEST` — at the west wall: left would face south, so **three** TURNLEFTs →
  north, step up → and three TURNLEFTs → east.
- `FILL-ROW` does not care about the heading — step and put work in any direction.
- Verified: 120 cells × 1 marker, no error.

> Question: why the alternating `UP-EAST` / `UP-WEST`? (After an odd row Karel
> stands at the east wall, after an even row at the west wall — the right turn
> is made of three TURNLEFTs.)

## 7. Task 5 — CHECKERBOARD

```text
COMMAND CHESS-ROW MEANS PUT WHILE ISNT WALL STEP IF ISNT WALL STEP PUT END END END
COMMAND CHECKERBOARD MEANS REPEAT 5 TIMES CHESS-ROW UP-EAST CHESS-ROW UP-WEST END CHESS-ROW UP-EAST CHESS-ROW END END
```

`CHESS-ROW` puts a marker on **every other cell** using a nested IF — at the end
of the row the second step is skipped and never steps into the wall. The result
is a **checkerboard**: 60 marked and 60 empty cells — markers lie where
"column + row" is odd.

- **Why it works?** The row is **even-wide** (10) and the headings alternate —
  the starting column of every row switches between odd and even by itself.
  For Karel "step, step, put" is enough.
- **Experiment:** `COMMAND BY-RANDOM MEANS WHILE ISNT WALL IF IS RANDOM PUT END STEP END END END`
  — Karel puts markers **randomly** (~half). The result looks chaotic —
  randomness is **not** a checkerboard.
- **Think further:** what if the rows were odd-wide? (Try a town with a suitable
  inner wall.) The checkerboard collapses — the headings no longer alternate
  odd and even columns. That is why the width 10 matters in the program.

## 8. Summary

- A new command = a named body of already known commands.
- **IF** = one question; **WHILE** = a question per round; **REPEAT** = a fixed count of rounds.
- Counting steps works only when the distance is known — **WHILE** is reliable.
- Karel's errors are witty and rotate: *I bumped into a wall.*, *Ouch, that hurt.*,
  *You bored me with that…* — try to meet them all!

## 9. Homework

1. Write `COMMAND ROUND-TRIP MEANS ...` — Karel walks the whole town along the
   walls (hint: four straight runs, TURNLEFT between them; finish each run with
   WHILE).
2. Modify `CHESS-ROW` so the markers fall on the opposite half of the cells
   (a mirrored checkerboard). Hint: no PUT before the loop; inside the body
   first come STEP with PUT and only then the skipping advance. Verify it.

---

### Teacher's solutions (checked against the engine)

Canonical-command equivalents (typed anywhere, also loadable from the file):

```text
PRIKAZ KOLECKO ZNAMENA DOKUD NENI ZED KROK KONEC VLEVOVBOK DOKUD NENI ZED KROK KONEC VLEVOVBOK DOKUD NENI ZED KROK KONEC VLEVOVBOK DOKUD NENI ZED KROK KONEC VLEVOVBOK KONEC
PRIKAZ SACH-OPAC ZNAMENA DOKUD NENI ZED KROK POLOZ KDYZ NENI ZED KROK KONEC KONEC KONEC
```

`KOLECKO` walks all four boundary runs and returns to the start facing east.
`SACH-OPAC` + the `CHECKERBOARD` skeleton draw the mirrored checkerboard
(markers on "column + row" even); run it the same way as `CHECKERBOARD`.
