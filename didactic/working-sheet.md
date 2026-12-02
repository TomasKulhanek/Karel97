# Working sheet — Karel 97 (lectures 1–2)

Name: ____________________  Date: ____________  Class: ____

**Preparation:** open `index.html` and switch the interface to `en` in the
**(i)** corner icon. Load the lecture programs with **LOAD (F7)** from
[prikazy-lekce-2.txt](prikazy-lekce-2.txt), or type them yourself in LEARNING
(F3). Turn the sound on with **F9**.

---

## Task 1 — direct commands (lecture 1)

Karel stands bottom-left facing east. In the empty town:

1. Count and write how many steps he is from the east wall: ________
2. Walk there with direct commands (STEP and Enter). Did any step hit the wall?
   yes / no (tick one)

## Task 2 — prediction

Enter LEARNING and open the editor (EDIT), type:

```text
COMMAND GO-WALL-BLIND MEANS REPEAT 12 TIMES STEP END END
```

1. Before running, write what you predict (which step hits the wall): ________
2. Run `GO-WALL-BLIND`. Message you heard: ______________________
3. Run it twice more — are the messages the same? yes / no
   (the messages **rotate** — Karel complains about the same mistake his own way)

## Task 3 — two variants of GO-WALL

Complete the missing words and try both variants:

```text
COMMAND GO-WALL-BLIND MEANS ______ 12 ______ STEP END END
COMMAND GO-WALL-SAFE MEANS REPEAT 100 TIMES ______ END END
```

and the body of the protected step:

```text
COMMAND ONE-STEP MEANS ______ ISNT WALL ______ END END
```

1. Which variant runs **without an error** even when the given count does not
   match the distance? ______________________
2. Which command protects it? ______ (which question does it ask?)

## Task 4 — FILL-ROW (one row of markers)

Complete the body and run it from the bottom-left corner:

```text
COMMAND FILL-ROW MEANS ______ ______ WHILE ISNT WALL STEP ______ END END
```

1. How many markers did he put? ______ (the town has 10 columns)
2. Why does the program contain **two** PUTs? ______________________

## Task 5 — FILL-CELL (one full cell)

```text
COMMAND FILL-CELL MEANS IF IS FULL END ELSE PUT FILL-CELL END END
```

1. Run it on an empty cell. How many markers are under Karel now? ______
2. How many times did the program decide with `IF IS FULL`? ______
3. What does the IF do on a full cell (run it again)? ________________
4. This command calls **itself** — what is such a technique called? ______

## Task 6 — the checkerboard

Load `CHECKERBOARD` (in the file `prikazy-lekce-2.txt`) and run it from the
bottom-left corner.

1. How many cells carry a marker? ______   How many are empty? ______
2. Complete the row body:

```text
COMMAND CHESS-ROW MEANS PUT WHILE ISNT WALL STEP ______ ISNT WALL STEP ______ END END END
```

3. Why does Karel never walk into the wall at the end of a row? ______________________

## Task 8 (bonus) — randomness is not a pattern

```text
COMMAND BY-RANDOM MEANS WHILE ISNT WALL IF IS RANDOM PUT END STEP END END END
```

Run it in the **empty town**. Did Karel put the markers exactly like a
checkerboard? ________________ Draw the pattern you got:

```text
. . . . . . . . . .          (mark X where a marker lies
. . . . . . . . . .           after your run — the result is
. . . . . . . . . .           different every time!)
```

**Think further:** why does CHECKERBOARD work but BY-RANDOM not? ______________________

---

## Teacher's solutions

- **Task 1:** 9 steps; the 10th STEP bumps.
- **Task 2:** the messages rotate (*I bumped into a wall.* / *Ouch, that hurt.* /
  *Ow, there is a wall.* / *I ran into the wall.* / *I cannot step there.*);
  the run stops with an error.
- **Task 3:** `REPEAT…TIMES`; `ONE-STEP`; `IF` protects it: before every step it
  asks whether a wall stands in front.
- **Task 4:** `PUT WHILE ISNT WALL STEP PUT`; 10 markers; the first PUT for cell
  1, the second for all the following ones.
- **Task 5:** 9 markers; the IF decides 10× (9× "put", the 10th: "done"); on a
  full cell it does nothing; recursion.
- **Task 6:** 60 marked, 60 empty; fill in `IF` and `PUT`; at the end of the row
  the nested IF skips the second step when a wall stands in front of it.
- **Task 8:** no — it puts randomly on about half of the cells, differently every
  run; CHECKERBOARD works because the rows are even-wide and Karel alternates
  the heading, so the gaps alternate odd and even columns by themselves.
  (Bonus homework solutions, canonical words — see below.)
- Home program `ROUND-TRIP` (walks the whole boundary and returns to the start):

```text
PRIKAZ KOLECKO ZNAMENA DOKUD NENI ZED KROK KONEC VLEVOVBOK DOKUD NENI ZED KROK KONEC VLEVOVBOK DOKUD NENI ZED KROK KONEC VLEVOVBOK DOKUD NENI ZED KROK KONEC VLEVOVBOK KONEC
```

- The mirrored checkerboard:

```text
PRIKAZ SACH-OPAC ZNAMENA DOKUD NENI ZED KROK POLOZ KDYZ NENI ZED KROK KONEC KONEC KONEC
```

  (run it with the same skeleton as CHECKERBOARD; markers lie where
  "column + row" is even)
