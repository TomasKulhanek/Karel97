# VLQ: the resonator as a qubit — design

Amends `docs/superpowers/specs/2026-12-08-kvant-phase1-design.md` and the "VLQ city" section of
`QUANTUM_MODE.md` (author decision, 2026-12-09). Where they disagree, this document rules.

## Intent

In the VLQ city every `PROVAZ` a pupil tries fails: houses are linked only to the avenue, and
the avenue starts empty, so the only working route is a hidden ten-step walk that carries a coin
onto the avenue. Pupils also cannot tell what the middle column is. Making the resonator itself a
qubit turns the avenue into the shared quantum bus of the real VLQ machine ("every two-qubit
operation goes through the resonator"), so `PROVAZ` works from the first step and the picture
explains itself.

## Approaches

- **B. Resonator qubit (chosen by the author).** All avenue cells together are one extra qubit,
  the bus. A house links to it from either side; two far houses link through it. Coins no longer
  move in VLQ.
- A. Keep carrying coins and make it discoverable (label, links lit only when a coin lies on the
  avenue, action-oriented messages) — rejected: still a long walk before any `PROVAZ`, and the
  resonator is still not a quantum object.

## Goals / non-goals

- Goals: `PROVAZ` between a house and the avenue works immediately in both directions; two far
  houses can be entangled through the bus; the avenue visibly is one qubit; the state panel shows
  it; tests and docs follow.
- Non-goals: changing other cities, the four commands, or the carrying rules (IONTY, DRAHA and
  ATOMY keep carrying).

## Design

**Resonator qubits (engine, `js/quantum.js`).**
- Every orthogonally connected group of `R` cells is one resonator qubit. Qubit indices: houses
  first (reading order, house numbers 1…N unchanged), then resonator qubits in reading order of
  their first cell. A city still has at most 120 qubits.
- A resonator qubit starts as 0, lives on all its cells at once and never moves. Karel standing on
  any of its cells stands on that qubit: `OTOC`, `ROZTOC`, `ZMER`, `ZNACKA` (measures) and `QUBIT`
  (true) act on it there.
- Links are unchanged (`REZONATOR`: an `R` cell and a neighbouring house). So `PROVAZ` works with
  Karel on the avenue facing a house (bus = control, house = target) and with Karel in a house
  facing the avenue (house = control, bus = target). Neighbouring houses stay unlinked
  (`Tyto qubity nejsou propojeny.`).
- No coin can be put down on an `R` cell (`Sem qubit položit nemohu.`), and no marker
  (`Na qubit značku položit nemohu.`). `ZVEDNI` never picks up a resonator qubit
  (`V tomto městě se qubity nepřesouvají.` in a city with moving `NE`; otherwise the same message
  as for a qubit that cannot be moved — builder's call, Czech + English).
- The `JEDEN` moving rule and its message `Rezonátor je obsazen.` stay in the format but no
  built-in city uses them any more; they keep a test on a small custom city.

**VLQ city (`js/architectures.js`).** Same map; `PRESOUVANI: NE`; `POPIS` says the avenue is the
resonator, one shared qubit through which any two houses are linked, and what it simplifies.

**Drawing (`js/app.js`).**
- The avenue strip shows the resonator qubit the way a coin shows a house qubit: outline when 0,
  filled when 1, partly filled with the shimmer when undecided, and the entanglement rim colour
  along its border. A small `R` label sits at its north end, in the house-number style.
- Animations for commands on the bus play on the strip cell under or in front of Karel.
- The state panel and the hooks label the resonator qubit `R` (`R1`, `R2`… only if a city has
  several strips). `#screen[data-qubits]` appends one character per resonator qubit after the
  houses (VLQ: 25 characters).

**Help and docs.** The KVANT help page and README explain the resonator qubit and the VLQ
pattern: "house A → R, R → house B, house A → R again clears R". `QUANTUM_MODE.md` is the
author's file and is not edited; this document supersedes its VLQ carrying rules.

## Acceptance checks (replace the VLQ ones in `QUANTUM_MODE.md`)

- VLQ shows 24 numbered houses and the avenue as one qubit labelled `R`; Karel starts on E12
  facing north; the state panel lists `R` when it is undecided or was just used.
- On the avenue: `ROZTOC ZMER` gives 0 and 1 about equally often; `OTOC ZMER` always 1.
- In house D12 facing the avenue: `OTOC PROVAZ` makes `R` 1; on the avenue facing F12,
  `OTOC PROVAZ` (bus = 1) flips F12.
- Two far houses, e.g. D1 and F12, become an entangled pair through the bus
  (`ROZTOC` D1, `PROVAZ` D1→R, `PROVAZ` R→F12, `PROVAZ` F12→R clears R): measuring both always
  gives equal results and `R` ends definite 0.
- `PROVAZ` between neighbouring houses is refused; `ZVEDNI` on a house and on the avenue is
  refused; `POLOZ` on the avenue is refused.
- Speed: unchanged requirement.

## Tests to migrate

The current VLQ carrying tests (`tests/kvant.test.js` VLQ entangle/carry/error cases and the
"ZVEDNI while carrying" test; `tests/browser_kvant.py` twelve-Bell-pairs and carried-coin flash
checks; checks that expect 24 `data-qubits` characters in VLQ) move to IONTY or a small custom
`JEDEN` city where they test carrying, and new VLQ tests cover the checks above.

## Left to the builder

Exact strip drawing and label placement, the resonator's place in the state-panel order (after
the houses), engine data layout for resonator qubits, and wording of any new message.
