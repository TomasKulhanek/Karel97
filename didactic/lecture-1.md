# Lecture 1 — First steps with Karel (direct commands)

**Goal:** the student opens the app, drives Karel with direct commands from the
keyboard, mouse and the command line, understands the 10×12 town and knows what
happens when Karel walks into a wall.

**Equipment:** a browser (Chrome, Edge, Firefox, Brave — the app runs without a
server), the project's `index.html` file, a projector.

---

## 1. Karel and his town

Karel is a robot in a town of **10 columns × 12 rows**. Every cell contains a
**wall** or **0–9 markers**. The town is surrounded by walls on all sides —
Karel cannot leave it.

- Karel starts bottom-left, facing **east** (to the right).
- Walls are drawn in **CITY (F4)** mode — with the mouse or the Z (wall) and
  X (erase) keys.
- Markers are placed with **PUT** and picked with **PICK**; a cell holds
  **at most 9** of them.

## 2. The four app modes

| Mode | Key | Purpose |
| --- | --- | --- |
| HELP | F1 | built-in manual (PgUp/PgDn to page) |
| **WORK** | **F2** | driving Karel with commands |
| LEARNING | F3 | composing new commands (lecture 2) |
| CITY | F4 | drawing walls and markers |

The small **(i)** icon in the bottom-right corner shows technical info, a voice
test and web tools — it hides on any click or key press.

## 3. The four direct commands

Switch the interface language in the **(i)** icon to `en` so typed commands and
messages come out in English.

| Command | Karel does | Click the icon | Type |
| --- | --- | --- | --- |
| **STEP** | one step forward (not into a wall) | yellow robot | `STEP` (shortcut `ST.`) |
| **TURNLEFT** | 90° turn to the left | yellow arrow | `TURNLEFT` |
| **PUT** | lays one marker | arrow down | `PUT` |
| **PICK** | lifts one marker | arrow up | `PICK` |

A command is **clicked on its screen icon**, or **typed into the input line**
bottom-right and confirmed with **Enter**. While running, Karel moves
animated; **Shift** speeds it up, **Esc** interrupts.

## 4. An error? Karel complains!

When Karel walks into a wall, the command fails and Karel **protests**. The
message rotates — the same situation produces different texts
(for the bump: *I bumped into a wall.* / *Ouch, that hurt.* / *Ow, there is a
wall.* …). With **sound enabled (F9)** Karel also **speaks** them.

> Class discussion: a computer is precise, but a programmer may still make the
> texts lively. Why is it good that the messages are not all identical?

## 5. Exercises — direct commands

1. **Count how many steps** Karel needs to the east wall, standing bottom-left
   facing right. Write the answer: ____ steps.
2. Perform exactly that many steps with the keyboard/mouse. Is Karel at the wall?
3. Add **one more step** — what happens? Write down the message you heard:
   ________________
4. Put **nine markers** on one cell. Which PUT failed and why?

## 6. Homework

- Learn the four direct commands and their typed forms.
- In CITY draw three wall barriers and walk around them.
- Think: if Karel had to cross a whole row from wall to wall, how many times
  would you press STEP? Would that be reliable in a different town?
