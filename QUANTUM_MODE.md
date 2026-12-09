# Karel 97 – Quantum Mode, Phase 1 Assignment

Dec 8, 2026 · @Tomas Kulhanek

## Goal and scope

Phase 1 adds a quantum mode to Karel 97 in which Karel, still an ordinary classical robot, walks among qubits lying in the city and operates on them with four new basic commands.

This document says what the result must do and look like. How it is built is left to the implementing agent, who has the source code and its project notes.

Phase 1 delivers:

- a fifth mode, KVANT, reached by a new tab and the F5 key
- a blue-and-white Karel in that mode, drawn from the existing bitmaps
- qubits as a new kind of city content, at most 120 per city (one per cell), arranged by a selectable architecture; the default one models the 24-qubit VLQ quantum computer in Ostrava
- four new basic commands: `OTOC`, `ROZTOC`, `PROVAZ`, `ZMER`
- one new condition, `QUBIT`, and a quantum meaning for the existing `ZNACKA`
- four new buttons under `KROK`, `VLEVOVBOK`, `POLOZ`, `ZVEDNI`
- a first visualization of qubits, of each command, and of the overall quantum state

The didactic principle stays the same as in classic Karel: a very small set of basic commands, and everything else is taught to Karel by the pupil. Phase 1 must be enough for a pupil to build and run an entangled pair, quantum teleportation over three qubits, and a two-qubit search.

**Language convention.** This assignment is in English. Command, condition and mode labels stay in Czech and are written without diacritics. User-facing messages stay in Czech, as in the rest of the program.

## Ground rules

Classic Karel must behave exactly as it does today; the quantum mode is an addition, never a change.

- **Classic modes untouched.** POMOC, PRACE, UCENI and MESTO look and behave as before when the quantum mode is not in use.
- **Existing files untouched.** Classic city files and dictionary files keep their format and stay loadable by the original DOS program.
- **Same way of running.** The program still starts by opening the page directly from disk, with no installation, build step or network access.
- **Same city size.** The city stays 10 x 12. The number of cells is not the number of qubits.
- **Same control over a run.** Stepping, pausing, stopping, turbo and the recursion limit apply to the new commands exactly as to the old ones.
- **Existing checks keep passing.** All current automated checks pass unchanged, and new behaviour gets its own checks.
- **Both interface languages.** Every new label and message is available in Czech and in English, the same way existing ones are.

## The KVANT mode and its F5 tab

KVANT is the quantum counterpart of PRACE: the screen where Karel carries out commands, but in a quantum city.

- **Tab.** A fifth tab labelled `KVANT` with the key hint F5 sits next to the existing four and is styled like them. Clicking it or pressing F5 enters the mode.
- **F5 in a browser.** F5 normally reloads the page. Inside the program it must switch to KVANT instead and must not reload. The tab stays clickable so the mode never depends on the key alone.
- **Leaving.** F2 returns to classic PRACE. The classic city, the classic position of Karel and his yellow colour come back exactly as they were left.
- **Two separate cities.** The quantum city and the classic city are independent. Each mode remembers its own city and its own position of Karel.
- **One shared dictionary.** Commands taught to Karel are available in both modes. A taught command may contain the new basic commands.
- **UCENI from KVANT.** Entering UCENI (F3) from KVANT offers the new commands and the new condition for building definitions. Leaving it returns to KVANT.
- **MESTO from KVANT.** Entering MESTO (F4) from KVANT edits the quantum city and offers a tool for placing and removing qubits. Leaving it returns to KVANT.
- **Quantum commands outside KVANT.** If a command that uses a new basic command is run in classic PRACE, the run stops with the message `Tento prikaz umim jen v kvantovem meste.` (shown with proper Czech diacritics).
- **Help.** POMOC gains one page that explains the KVANT mode, the four commands and the picture of a qubit.

## Karel's appearance

In KVANT, Karel is blue and white instead of yellow and white, so the pupil sees at a glance which mode is active.

- **Same bitmaps.** The existing standing and walking pictures are reused for all four directions. Only the yellow parts change to blue; white and outline parts stay.
- **Same movement.** The walking animation, its timing and its behaviour in turbo are identical to the classic mode.
- **Everywhere in the mode.** Karel is blue on every screen reached from KVANT, including the quantum city editor.
- **Shade of blue.** Pick a blue that stays clearly visible on the city background and next to the qubit pictures described below.

## Qubits in the city

A qubit is a new kind of thing that can lie on a city cell, next to walls and markers. For pupils it is a coin: lying tails up (0), heads up (1), or spinning (both at once).

- **Where.** Any free cell may hold one qubit. A wall cell cannot. A cell holds either a qubit or classical markers, never both.
- **How many.** There is no separate limit: every one of the 120 cells may hold a qubit. How many a city actually has, and where, is given by its architecture (see Architectures).
- **Starting value.** Every qubit starts as 0.
- **Walking.** Karel steps onto and over qubit cells freely. A qubit is not an obstacle.
- **Carrying.** Where the architecture allows it, `ZVEDNI` on a qubit cell picks the coin up, with its state untouched; Karel then carries it, visibly. `POLOZ` puts the carried coin down on the cell under him. On cells with classical markers and while carrying nothing, both commands work as in classic Karel.
- **Where a coin may be put down.** Only on a free cell with no markers. Otherwise the run stops with `Sem qubit polozit nemohu.` In an architecture where coins cannot be moved, `ZVEDNI` on a qubit stops with `V tomto meste se qubity nepresouvaji.`
- **Lifetime of the state.** The state of the qubits persists between commands, just as markers do. It is reset to all zeros, with every coin back on its home cell, when the city is edited or loaded, and by an explicit reset control on the KVANT screen.
- **Editing.** In the quantum city editor a qubit is placed and removed the same way walls and markers are.
- **Default city.** On first entry the quantum city is the VLQ city described in the next section.
- **Speed.** Even with all 120 qubits in use and entangled, every basic step must finish without a noticeable pause on an ordinary school computer, and turbo must stay usable. See Architectures for why this is achievable with the four commands of phase 1 and what it means for later phases.

The program must compute the true joint state of all qubits, including entanglement between them. Treating each qubit as an independent random coin is not acceptable, because the key experiments below would then give wrong results.

## The VLQ city

The default quantum city is a model of the VLQ quantum computer at IT4Innovations in Ostrava: 24 qubits that are not linked to each other, only to one shared central resonator.

**What the real machine is.** VLQ has 24 superconducting qubits in a star-shaped layout around a central resonator. Two qubits never interact directly; every two-qubit operation goes through the resonator. This is why the layout needs far fewer swap operations than a chip where only neighbours are linked. VLQ is attached to the classical supercomputer Karolina, which runs the classical part of hybrid programs.

**How the city shows it.** The city is 12 cells tall, so one vertical avenue with 12 houses on each side gives exactly 24 qubits.

```
. . . Q R Q . . . .     north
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
. . . Q K Q . . . .     south

Q = house with one qubit   R = resonator avenue
K = Karel at the start     . = ordinary free cell
```

| In the city | In the VLQ computer |
| --- | --- |
| 24 houses, each the home cell of one coin, numbered 1 to 24 | The 24 qubits |
| The avenue between them, drawn as one continuous strip | The central resonator |
| A short link drawn from every house to the avenue cell beside it; no links between houses | Each qubit is coupled to the resonator and to nothing else |
| Karel carries a coin from its house onto the avenue and later back | A qubit's state is moved into the resonator and back |
| `PROVAZ` between the coin on the avenue and a coin in a house | A two-qubit operation between the resonator and a qubit |
| Any house can meet any other house through the avenue, with no chain of swaps | The advantage of the star layout |
| The rest of the city, with classical markers, and Karel himself | The classical computer that controls the quantum one and stores results |

**Rules of the VLQ city**

- **Links.** `PROVAZ` works only between two cells joined by a drawn link. In the VLQ city that means one coin on the avenue and the other in the house beside it. With two coins present but no link between them, the run stops with `Tyto qubity nejsou propojeny.`
- **One resonator.** The avenue is a single resonator, so at most one coin may be outside the houses at any time, whether carried by Karel or lying on the avenue. Taking a second one out stops the run with `Rezonator je obsazen.`
- **Starting position.** In the VLQ city Karel starts at the south end of the avenue, facing north.
- **Typical move.** To link house A with house B, Karel fetches the coin from A, puts it on the avenue beside B, uses `ROZTOC` and `PROVAZ` there, and carries the coin home. Pupils teach Karel this as one new command.

**Other quantum cities.** VLQ is one entry in the list of architectures described in the next section.

**Known simplifications.** On the real machine the resonator only takes part in moving a state and in two-qubit operations; in the city, `OTOC`, `ROZTOC` and `ZMER` also work on a coin lying on the avenue. A house whose coin is away is simply empty. The details of the real resonator operations should be confirmed with IT4Innovations before lessons claim more than the layout.

Sources: [VLQ introduction, IT4Innovations documentation](https://docs.it4i.cz/en/docs/clusters/vlq/introduction) and [VLQ quantum computer, IT4Innovations](https://www.it4i.cz/en/infrastructure/vlq-quantum-computer).

## Architectures

A quantum city is built from an architecture: a description of where the qubits sit, which of them are linked, and whether they can be moved. Changing the architecture changes which quantum computer the city stands for, without changing Karel or his commands.

**What an architecture describes**

- **Name and short description**, shown to the pupil when the city is chosen.
- **Map** of the 10 x 12 city: free cells, walls, home cells of qubits, resonator cells, gate-zone cells.
- **Links**: which pairs of neighbouring cells are joined. Either by a simple rule (all neighbouring qubits; only resonator to house; only inside the gate zone) or cell by cell.
- **Moving coins**: not at all, one at a time, or freely.
- **Karel's starting cell and direction.**

**Built-in list.** The program carries a small catalogue that the pupil or teacher picks from on the KVANT screen or in the quantum city editor.

| Name | Qubits | Layout and rules in the city | Stands for |
| --- | --- | --- | --- |
| `LABORATOR` | 3 | Three qubits in a row, neighbours linked, no moving. | The smallest set-up for first lessons and teleportation |
| `PETKA` | 5 | One qubit in the middle with four neighbours, in the shape of a plus. | The small five-qubit chips of the first quantum computers offered to the public online |
| `RADA` | 12 | One line of qubits, each linked to the next, no moving. | A linear chain; shows why distant qubits need swaps |
| `KRUH` | 16 | A closed loop of qubits, each linked to its two neighbours. | Ring layouts; shows that there are two ways round and the shorter one saves swaps |
| `VLQ` (default) | 24 | Resonator avenue with 12 houses on each side; one coin at a time may be out. | A star layout with a central resonator: VLQ in Ostrava |
| `OPRAVA` | 25 | A 5 x 5 chessboard in which data qubits and helper qubits alternate, all neighbours linked. | One patch of an error-correcting code, the reason large grids are built; prepared for later lessons |
| `CTVEREC` | 54 | A 6 x 9 block of qubits, all neighbours linked, no moving. | Square-lattice chips of this size, such as the 54-qubit Euro-Q-Exa in Munich |
| `PLAST` | about 70 | A sparse grid in which most qubits have only two or three links; the row ends have one. | Heavy-hexagon chips, which trade links for lower error |
| `MRIZKA` | 120 | Every cell holds a qubit, all neighbours linked, no moving. | The largest square-lattice chips. A full 10 x 12 grid has exactly 218 neighbour links, the same counts as a current 120-qubit processor with 218 couplers |
| `IONTY` | 20 | Two rows of ten qubits in one trap; any coin may be carried next to any other. | Trapped-ion machines, where every qubit can interact with every other, such as the 20-qubit PIAST-Q in Poznan |
| `DRAHA` | 16 | Qubits parked along a closed track with one small gate zone; `PROVAZ` works only inside the zone, coins are carried there and back. | Trapped-ion machines that shuttle ions to dedicated gate zones |
| `ATOMY` | 60 | A storage field of qubits beside a gate zone; coins are carried between them. | Neutral-atom machines, which rearrange their atoms during the computation |

The exact maps of `KRUH`, `PLAST`, `DRAHA` and `ATOMY` are proposed by the agent and confirmed before building. Each entry's description says honestly what it models and what it simplifies; in particular, Karel carries one coin at a time, while real ion and atom machines move many at once.

**What the city cannot show.** Photonic quantum computers, where the qubits are travelling particles of light, and analogue machines that are not programmed gate by gate have no fixed qubits with links, so they are left out of the list.

Sources for the machines named above: [EuroHPC quantum computers](https://eurohpc-ju.europa.eu/eurohpc-quantum-computers/our-quantum-computers_en), [EuroQHPC-Integration project](https://www.eurohpc-ju.europa.eu/research-innovation/our-projects/euroqhpc-i_en), [IBM announcement of the 120-qubit square-lattice processor](https://newsroom.ibm.com/2025-11-12-ibm-delivers-new-quantum-processors,-software,-and-algorithm-breakthroughs-on-path-to-advantage-and-fault-tolerance).

**External file.** A teacher can write an architecture as a plain text file and load it, and can save the current quantum city as such a file.

- **Readable and hand-editable.** The map is drawn with characters, one per cell, in the spirit of the VLQ map above, followed by a few named settings (name, description, link rule, moving rule).
- **One format for everything.** The built-in list uses the same format, so each built-in entry doubles as an example to copy.
- **Checked on loading.** A file with the wrong size, unknown characters, no starting cell or links between cells that are not neighbours is refused with a message that names the line and the problem. Nothing is loaded partially.
- **Tolerant.** Names and settings follow the same case and diacritics tolerance as commands.

**120 qubits and what it costs.** No computer can track 120 qubits in general; the number of value combinations has 37 digits. It is possible here only because the four commands of phase 1 belong to a family of operations whose effect can be tracked exactly with little effort, however many qubits there are. This has three consequences:

- **Phase 1** supports all 120 qubits with exact results, and the speed requirement applies to the full `MRIZKA` city.
- **Later phases** that add the T-gate command leave that family. That command will be available only in cities up to a size the program can still handle, expected to be around 20 qubits; larger cities will refuse it with an explanation.
- **For teaching** this is a point worth making, not hiding: the commands that make a quantum computer hard to imitate on an ordinary one are exactly the ones that make it powerful.

## The four new basic commands

Each new command is a standard quantum operation, applied to the qubit on the cell where Karel stands.

| Command | Quantum operation | What the pupil is told | Needs |
| --- | --- | --- | --- |
| `OTOC` | X gate (NOT) | Flip the coin: 0 becomes 1 and 1 becomes 0. | A qubit under Karel |
| `ROZTOC` | Hadamard gate | Spin the coin so it is 0 and 1 at once. Spinning it a second time brings it back. | A qubit under Karel |
| `PROVAZ` | CNOT gate | Flip the coin in front of Karel if the coin under Karel is 1. | A qubit under Karel (control) and a qubit on the cell in front of him (target), joined by a link |
| `ZMER` | Measurement in the standard basis | Look at the coin: it falls to 0 or 1 by chance and stays that way. | A qubit under Karel |

Rules common to all four:

- **Exact behaviour.** The operations follow their textbook definitions. `ROZTOC` twice in a row returns the original state exactly. `PROVAZ` after `ROZTOC` on the control produces an entangled pair.
- **Karel does not move.** None of the four commands changes Karel's position or direction.
- **One step each.** Each command counts as one basic step for stepping, pausing, animation and turbo, like `KROK`.
- **Missing qubit.** With no qubit under Karel the run stops with `Tady neni qubit.` For `PROVAZ` with no qubit ahead (free cell, wall or city edge) it stops with `Prede mnou neni qubit.` Stopping works like walking into a wall today.
- **Measurement.** `ZMER` gives 1 with the probability the current state dictates, otherwise 0. Afterwards that qubit is definitely 0 or 1, and any qubits entangled with it change accordingly. Measuring an already definite qubit changes nothing.
- **Repeatable checks.** The source of chance must be replaceable in automated checks, the same way it already is for the existing `NAHODA` condition, so results can be verified exactly.
- **Usable everywhere a basic command is.** The four commands can be run directly, used inside taught commands, and placed inside `OPAKUJ`, `KDYZ`, `DOKUD` and recursive definitions.

These four are deliberately not everything. Further operations are taught by the pupil, for example a phase flip as `ROZTOC OTOC ROZTOC`, or a reset as `KDYZ JE ZNACKA OTOC KONEC`.

## Conditions and measurement

Asking whether a marker lies on a qubit cell is itself a measurement: whoever looks, measures.

- **`ZNACKA` on a qubit cell.** The qubit is measured exactly as by `ZMER`, with the same visual effect. The condition is true if the result is 1 and false if it is 0.
- **`ZNACKA` elsewhere.** Unchanged.
- **New condition `QUBIT`.** True if a qubit lies on the cell where Karel stands. It never measures and never changes anything.
- **Use.** Both work with `JE` and `NENI` and inside `KDYZ` and `DOKUD`, like every existing condition.
- **Other conditions.** `ZED`, the four directions, `STISKNUTO`, `PLNO` and `NAHODA` are unchanged. `PLNO` is false on a qubit cell.

This gives pupils the pattern real quantum programs use: measure, then let the classical program decide what to do next. Karel carrying a measured result on foot to another qubit is the classical channel of teleportation.

## Buttons, vocabulary and diacritics

The four new commands get four buttons in a second row directly under `KROK`, `VLEVOVBOK`, `POLOZ`, `ZVEDNI`, in the order `OTOC`, `ROZTOC`, `PROVAZ`, `ZMER`.

- **Look and behaviour.** The new buttons match the existing four in size, style and behaviour, including their role when a command is being built in UCENI.
- **Visibility.** They appear only in KVANT and on the screens entered from it. Classic screens look as they do today.
- **Icons.** Each button carries a small picture that matches the command's animation: a flipped coin, a spinning coin, two coins joined by a line, an eye over a coin.
- **Condition choice.** Wherever a condition is chosen, `QUBIT` is offered next to the existing conditions when in KVANT.
- **Typing.** Each command and the new condition can also be typed, with the same shortcuts and completion as existing words.
- **Listing and diagram.** In the source listing and in the kopenogram the new commands are shown the same way as the existing basic commands.
- **Reserved words.** `OTOC`, `ROZTOC`, `PROVAZ`, `ZMER`, `QUBIT` and `KVANT` cannot be used as names of taught commands. If a loaded dictionary already defines one of them, the pupil is told which name clashes and nothing is silently overwritten.

**Diacritics and letter case.** Labels are displayed without diacritics, but input is tolerant. Any spelling that differs only in diacritics or letter case is the same word:

| Displayed | Also accepted, for example |
| --- | --- |
| `OTOC` | `OTOČ`, `otoč` |
| `ROZTOC` | `ROZTOČ`, `roztoč` |
| `PROVAZ` | `PROVAŽ`, `provaž` |
| `ZMER` | `ZMĚŘ`, `změř`, `ZMER` with only one of the two marks |
| `QUBIT` | `qubit` |
| `KVANT` | `kvant` |

The same tolerance applies to typed input, to text in the editor, and to dictionaries loaded from a file.

**English interface.** Proposed English labels are `FLIP`, `SPIN`, `LINK`, `MEASURE`, `QUBIT` and `QUANTUM` for the tab.

**Messages.** Czech messages quoted in this document without diacritics are shown to the pupil with correct Czech diacritics.

## Visualization: first proposal

A qubit is drawn as a coin whose filling shows how likely it is to be 1. This is a first proposal to be tried with pupils; the drawings may change, the information they carry may not.

**The qubit on its cell**

| State | Picture |
| --- | --- |
| Definitely 0 | An empty ring. |
| Definitely 1 | A fully filled disc, close in look to a classical marker but clearly a coin. |
| Superposition | A partly filled disc; the filled share equals the probability of measuring 1. A slow shimmer or rotation shows it is undecided. |
| Entangled with other qubits | The same as above, plus a coloured rim. All qubits entangled together share one colour; separate groups get different colours. |
| Karel standing on it | The coin stays recognisable under or beside Karel. |

**The commands**

| Command | Animation |
| --- | --- |
| `OTOC` | The coin flips over once. |
| `ROZTOC` | The coin spins quickly, then settles into its new picture. |
| `PROVAZ` | A short line or rope is drawn from the coin under Karel to the coin in front of him; the front coin flips if appropriate, and coloured rims appear if the two became entangled. |
| `ZMER` | A brief flash; the coin drops to an empty ring or a full disc. Coins entangled with it update at the same moment, and rims disappear where entanglement ended. |

Animations follow the existing pacing rules: they are skipped in turbo and cancelled when a run is stopped.

**The state panel**

A panel on the KVANT screen shows the joint state of all qubits, so interference can be seen and not only believed.

- **Only undecided qubits count.** Qubits that are definitely 0 or 1 are left out of the panel, so a city with 24 qubits still gives a small picture when only a few are in play.
- **Up to 4 undecided qubits.** One bar per combination of their values (00, 01, 10, 11 and so on), labelled with the house numbers in a fixed, documented order. A bar's height is the size of the amplitude. Bars for positive amplitudes point up in one colour, negative ones point down in another.
- **More than 4 undecided qubits.** The panel shows one probability bar per undecided qubit instead.
- **Nothing undecided.** The panel is empty or hidden.
- **Live.** The panel updates after every basic step.
- **Placement.** It must not cover the city or the command buttons. If the screen has no free room, it may share space with an existing area or be toggled by a button.

**Links, resonator and carried coin**

- **Links.** Every link is drawn as a short line between the two cells it joins, so pupils see where `PROVAZ` is possible before they try it.
- **Resonator.** Resonator cells have their own background and read as one continuous strip.
- **House numbers.** Each house shows its number, and the number stays visible while its coin is away.
- **Carried coin.** While Karel carries a coin, it is drawn with him and keeps its filling and rim.

With only the four commands of phase 1, amplitudes are always plain positive or negative numbers, so the up and down bars show the complete state.

**The key classroom experiment** must be visible in both places: after one `ROZTOC` two bars of equal height stand up; after a second `ROZTOC` one of them disappears. After `OTOC ROZTOC` one bar points up and one down.

## Saving, loading and compatibility

Quantum content is stored separately from classic content, so nothing the original DOS program reads can be broken.

- **Quantum city.** It is saved and loaded in the architecture text format, distinct from the classic city file. What is stored is the layout: walls, markers, resonator cells, where the qubits lie, the links and the moving rule. The quantum state is not stored; qubits start at 0 after loading.
- **Classic city files.** They can be loaded into the quantum city as a starting layout with no qubits. A quantum city is never written into the classic format.
- **Dictionaries without quantum commands.** They are exported exactly as today and stay loadable by the DOS program.
- **Dictionaries with quantum commands.** They can be saved and loaded by this program without loss. Before export in the DOS-compatible format the pupil is warned that the original program cannot read such a dictionary; the agent proposes the least surprising way to handle it.
- **Remembering between visits.** The quantum city, Karel's position in it and the fact that KVANT was the last active mode are remembered the same way the classic state is.

## Acceptance checks

Phase 1 is done when all of the following hold. Those about command behaviour are covered by automated checks; those about appearance are confirmed on screen.

**Mode and appearance**

- F5 and the `KVANT` tab enter the mode without reloading the page; F2 returns to an unchanged classic city with a yellow Karel.
- Karel is blue and white in KVANT, in all four directions and while walking.
- The four new buttons appear under the existing four in KVANT and are absent in classic PRACE.
- All existing automated checks still pass.

**Commands** (in the LABORATOR city: Karel on a qubit, another qubit in front of him, all qubits 0 unless stated)

- `OTOC ZMER` always gives 1. `OTOC OTOC ZMER` always gives 0.
- `ROZTOC ZMER` gives 0 and 1 about equally often over many runs.
- `ROZTOC ROZTOC ZMER` always gives 0.
- `PROVAZ` with the control at 0 leaves the target unchanged; with the control at 1 it flips the target.
- `ROZTOC PROVAZ`, then measuring both qubits: the two results are always equal, and each value appears about half the time.
- After that pair is made, measuring one qubit immediately makes the other one definite on screen.
- A taught swap (`PROVAZ`, step forward and turn round, `PROVAZ`, step back and turn round, `PROVAZ`) exchanges a 1 and a 0 between two neighbouring qubits.
- Teleportation over the row of three qubits works: a first qubit prepared as 1 always arrives as 1 on the third; prepared by `ROZTOC`, the third qubit returns to 0 after one more `ROZTOC`, every time.
- A two-qubit search built only from the four commands finds each of the four possible hidden answers with certainty.

**VLQ city**

- The default quantum city shows 24 numbered houses, the resonator avenue between them and a link from every house to the avenue; Karel starts at the south end of the avenue facing north.
- Karel can pick a coin up, carry it and put it down, and the coin's state is the same before and after.
- Two chosen houses, on the same side or on opposite sides and any distance apart, can be made into an entangled pair by carrying one coin onto the avenue; after the coin is carried home, measuring both houses always gives equal results.
- `PROVAZ` between two houses that are direct neighbours stops the run, because no link joins them.
- A second coin cannot be taken out of its house while one is carried or lies on the avenue.
- With all 24 qubits spun by `ROZTOC` and several pairs linked, each further step still runs without a noticeable pause, and turbo runs stay usable.

**Architectures**

- Every entry of the built-in list can be chosen, shows its name and description, and draws its qubits, links, resonator cells and gate zones as described.
- In `RADA`, `PROVAZ` works between neighbours and fails between qubits two cells apart; a taught swap moves a value along the line.
- In `MRIZKA`, all 120 cells hold qubits and 218 links are drawn. After every qubit is spun by `ROZTOC` and long chains of them are linked by `PROVAZ`, each further step and each measurement still runs without a noticeable pause, and results stay exact.
- In `IONTY`, any two qubits can be made into an entangled pair by carrying one next to the other; in `RADA` and `MRIZKA`, `ZVEDNI` on a qubit is refused.
- In `DRAHA`, `PROVAZ` works between two coins inside the gate zone and is refused between two neighbouring coins outside it.
- An architecture saved to a file and loaded again gives the same city. A built-in entry saved to a file, edited by hand in a text editor and loaded shows the edit.
- A faulty architecture file is refused with a message naming the line and the problem, and the current city stays as it was.

**Conditions and errors**

- `KDYZ JE ZNACKA` on a spinning qubit measures it and takes the matching branch.
- `QUBIT` reports correctly on qubit cells, free cells and marker cells and never changes the state.
- Each error case stops the run with its message: a command with no qubit under Karel, `PROVAZ` with no qubit ahead, `PROVAZ` across a missing link, putting a coin down on an occupied cell, taking a second coin out in the VLQ city, picking a coin up where moving is not allowed, a quantum command in classic PRACE.

**Vocabulary**

- `ROZTOC`, `ROZTOČ` and `roztoč` are accepted as the same command, and likewise for the other new words, when typed, in the editor and in loaded files.
- None of the new words can be used as the name of a taught command.
- All new labels and messages appear correctly in both Czech and English.

**Compatibility**

- A classic city and a dictionary without quantum commands, saved after this change, are identical to what the program saved before it.
- A quantum city and a dictionary with quantum commands survive saving and loading without loss.

## Out of scope and open questions

Phase 1 stops at the mode, the four commands and their first visualization.

**Left for later phases**

- A fifth command for the T gate, which makes the command set universal and brings amplitudes that are no longer plain positive or negative numbers.
- Hidden commands prepared by a teacher (an oracle, `VESTKYNE`) for the secret-code and treasure-search exercises.
- A statistics run that repeats a command many times and shows how often each result came up.
- A circuit diagram drawn from the run, next to the kopenogram.
- Ready-made lessons and example cities, noise and error correction, and the game mode.

**Decisions made here that the author may want to change**

- The mode is labelled `KVANT`.
- A city may hold up to 120 qubits, one per cell; the architecture decides how many it has.
- Architectures come from a built-in list of twelve and from hand-editable text files in one shared format.
- The default architecture is `VLQ`: a vertical resonator avenue with 12 houses on each side.
- Where moving is allowed, Karel moves qubits with the existing `ZVEDNI` and `POLOZ`.
- `PROVAZ` needs a drawn link between the two cells.
- The later T-gate command will be limited to small cities.
- A cell holds either a qubit or markers, never both.
- `ZNACKA` on a qubit measures it automatically.
- English labels are `FLIP`, `SPIN`, `LINK`, `MEASURE`.

**Questions for the agent to answer before building**

- How will the state of up to 120 qubits be kept and updated so that results are exact and every step stays fast on a school computer, and what is the measured worst case in `MRIZKA`?
- How does the state panel get the up and down bars for a few undecided qubits under that method?
- What exactly does the architecture text format look like? Propose it with the `VLQ` entry written out as the example.
- What are the maps of `KRUH`, `PLAST`, `DRAHA` and `ATOMY`?
- Which built-in architectures are delivered first if twelve is too many for one phase? The suggested minimum is `LABORATOR`, `RADA`, `VLQ` and `MRIZKA`.
- Where on the fixed-size screen do the second button row, the state panel and the architecture choice fit without crowding the existing layout?
- How should a dictionary containing quantum commands be exported so that pupils are not surprised when the DOS program cannot read it?
- What is the reset control on the KVANT screen called, and where does it sit?

The agent reports its answers and a short plan first, and starts building once they are confirmed.
