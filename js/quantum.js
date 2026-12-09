/* KVANT qubit engine: Aaronson-Gottesman stabilizer tableau for X, H, CNOT and
   Z measurement, plus entanglement groups and small amplitude vectors. No browser APIs. */
(function (root) {
  'use strict';
  const MAX_QUBITS = 120, MAX_AMPLITUDE_QUBITS = 4;
  const node = typeof module !== 'undefined' && module.exports;
  // Errors are KarelError from core; resolved lazily so either file can load first.
  const core = () => (node ? require('./core') : root.KarelCore);
  const fail = message => { const { KarelError } = core(); throw new KarelError(message); };

  /* A tableau of n qubits has 2n+1 bit-packed rows of W words: destabilizers 0..n-1,
     stabilizers n..2n-1 and one scratch row 2n. Row i stands for (-1)^r[i] times the
     Pauli product with X where only x is set, Z where only z is set, Y where both are. */
  function createTableau(n) {
    if (!Number.isInteger(n) || n < 0 || n > MAX_QUBITS) fail(`Invalid qubit count ${n}.`);
    const W = Math.ceil(n / 32), rows = 2 * n + 1;
    const x = new Uint32Array(rows * W), z = new Uint32Array(rows * W), r = new Uint8Array(rows);
    for (let i = 0; i < n; i++) { x[i * W + (i >> 5)] |= 1 << (i & 31); z[(n + i) * W + (i >> 5)] |= 1 << (i & 31); }
    return { n, W, x, z, r };
  }
  function cloneTableau(t) { return { n: t.n, W: t.W, x: t.x.slice(), z: t.z.slice(), r: t.r.slice() }; }
  function checkQubit(t, q) { if (!Number.isInteger(q) || q < 0 || q >= t.n) fail(`Invalid qubit ${q}.`); }
  const bit = (a, row, W, q) => (a[row * W + (q >> 5)] >>> (q & 31)) & 1;
  function popcount(v) {
    v -= (v >>> 1) & 0x55555555;
    v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
    return Math.imul((v + (v >>> 4)) & 0x0F0F0F0F, 0x01010101) >>> 24;
  }

  function applyX(t, q) {
    checkQubit(t, q);
    for (let i = 0; i < 2 * t.n; i++) if (bit(t.z, i, t.W, q)) t.r[i] ^= 1;
  }
  function applyH(t, q) {
    checkQubit(t, q);
    const { W } = t, w = q >> 5, m = 1 << (q & 31);
    for (let i = 0; i < 2 * t.n; i++) {
      const k = i * W + w, xi = t.x[k] & m, zi = t.z[k] & m;
      if (xi && zi) t.r[i] ^= 1;
      t.x[k] = (t.x[k] & ~m) | zi; t.z[k] = (t.z[k] & ~m) | xi;
    }
  }
  function applyCnot(t, control, target) {
    checkQubit(t, control); checkQubit(t, target);
    if (control === target) fail('CNOT needs two different qubits.');
    const { W } = t, a = control, b = target;
    for (let i = 0; i < 2 * t.n; i++) {
      const xa = bit(t.x, i, W, a), za = bit(t.z, i, W, a), xb = bit(t.x, i, W, b), zb = bit(t.z, i, W, b);
      if (xa && zb && (xb ^ za ^ 1)) t.r[i] ^= 1;
      if (xa) t.x[i * W + (b >> 5)] ^= 1 << (b & 31);
      if (zb) t.z[i * W + (a >> 5)] ^= 1 << (a & 31);
    }
  }

  // Row h := row i * row h, with the phase exponent summed word by word.
  function rowsum(t, h, i) {
    const { W, x, z } = t;
    let e = 2 * (t.r[h] + t.r[i]);
    for (let k = 0; k < W; k++) {
      const x1 = x[i * W + k], z1 = z[i * W + k], x2 = x[h * W + k], z2 = z[h * W + k];
      const plus = (x1 & z1 & ~x2 & z2) | (x1 & ~z1 & x2 & z2) | (~x1 & z1 & x2 & ~z2);
      const minus = (x1 & z1 & x2 & ~z2) | (x1 & ~z1 & ~x2 & z2) | (~x1 & z1 & x2 & z2);
      e += popcount(plus) - popcount(minus);
      x[h * W + k] = x2 ^ x1; z[h * W + k] = z2 ^ z1;
    }
    t.r[h] = ((e % 4) + 4) % 4 === 0 ? 0 : 1;
  }
  function undecided(t, q) {
    checkQubit(t, q);
    for (let i = t.n; i < 2 * t.n; i++) if (bit(t.x, i, t.W, q)) return true;
    return false;
  }
  // Value of a decided qubit, computed in the scratch row; the state is unchanged.
  function decidedValue(t, q) {
    const { n, W } = t, s = 2 * n;
    t.x.fill(0, s * W, s * W + W); t.z.fill(0, s * W, s * W + W); t.r[s] = 0;
    for (let i = 0; i < n; i++) if (bit(t.x, i, W, q)) rowsum(t, s, i + n);
    return t.r[s];
  }
  function measure(t, q, random) {
    checkQubit(t, q);
    const { n, W } = t;
    let p = -1;
    for (let i = n; i < 2 * n; i++) if (bit(t.x, i, W, q)) { p = i; break; }
    if (p < 0) return { value: decidedValue(t, q), random: false };
    for (let i = 0; i < 2 * n; i++) if (i !== p && bit(t.x, i, W, q)) rowsum(t, i, p);
    t.x.copyWithin((p - n) * W, p * W, p * W + W); t.z.copyWithin((p - n) * W, p * W, p * W + W); t.r[p - n] = t.r[p];
    t.x.fill(0, p * W, p * W + W); t.z.fill(0, p * W, p * W + W);
    t.z[p * W + (q >> 5)] |= 1 << (q & 31);
    t.r[p] = random() >= 0.5 ? 1 : 0;
    return { value: t.r[p], random: true };
  }
  // Probability of reading 1.
  function probability(t, q) { return undecided(t, q) ? 0.5 : decidedValue(t, q); }

  /* Entanglement groups. Gauss-Jordan on the X part of a copy of the stabilizer rows,
     applying a local Hadamard (swap of x/z bits) to a column that has no pivot. The X
     block ends as the identity and the Z block is the adjacency of an equivalent graph
     state; its connected components are the tensor factors of the state. Components of
     one qubit (definite or unentangled) get -1, others the smallest qubit in them. */
  function groups(t) {
    const { n, W } = t;
    const x = t.x.slice(n * W, 2 * n * W), z = t.z.slice(n * W, 2 * n * W);
    const findPivot = (from, w, m) => { for (let i = from; i < n; i++) if (x[i * W + w] & m) return i; return -1; };
    const pivots = [];
    for (let q = 0; q < n; q++) {
      const w = q >> 5, m = 1 << (q & 31), rank = pivots.length;
      let pick = findPivot(rank, w, m);
      if (pick < 0) {
        for (let i = 0; i < n; i++) {
          const k = i * W + w, xi = x[k] & m, zi = z[k] & m;
          x[k] = (x[k] & ~m) | zi; z[k] = (z[k] & ~m) | xi;
        }
        pick = findPivot(rank, w, m);
      }
      if (pick < 0) continue;
      for (let k = 0; k < W; k++) {
        const a = rank * W + k, b = pick * W + k;
        [x[a], x[b]] = [x[b], x[a]]; [z[a], z[b]] = [z[b], z[a]];
      }
      for (let i = 0; i < n; i++) {
        if (i === rank || !(x[i * W + w] & m)) continue;
        for (let k = 0; k < W; k++) { x[i * W + k] ^= x[rank * W + k]; z[i * W + k] ^= z[rank * W + k]; }
      }
      pivots.push(q);
    }
    const parent = [...Array(n).keys()], find = a => (parent[a] === a ? a : (parent[a] = find(parent[a])));
    pivots.forEach((q, row) => {
      for (let p = 0; p < n; p++) if (p !== q && bit(z, row, W, p)) parent[find(p)] = find(q);
    });
    const size = Array(n).fill(0), least = Array(n).fill(n);
    for (let q = 0; q < n; q++) { const c = find(q); size[c]++; least[c] = Math.min(least[c], q); }
    return parent.map((_, q) => (size[find(q)] > 1 ? least[find(q)] : -1));
  }

  /* Real amplitudes of the undecided qubits (stabilizer states from X, H and CNOT are real).
     Every stabilizer has only Z on decided qubits, so each is replaced by its measured
     sign. The product of (I + g) / 2 over the restricted stabilizers projects onto the
     state; dependent or identity generators leave the projection unchanged, so it is
     applied to basis states until one gives a non-zero vector. */
  function amplitudes(t, qubits) {
    const { n, W } = t;
    const open = [];
    for (let q = 0; q < n; q++) if (undecided(t, q)) open.push(q);
    if (!Array.isArray(qubits) || qubits.length > MAX_AMPLITUDE_QUBITS || qubits.length !== open.length || !open.every(q => qubits.includes(q)))
      fail(`Amplitudes need exactly the undecided qubits (at most ${MAX_AMPLITUDE_QUBITS}).`);
    const ones = new Uint32Array(W);
    for (let q = 0; q < n; q++) if (!open.includes(q) && decidedValue(t, q)) ones[q >> 5] |= 1 << (q & 31);
    const count = qubits.length, size = 1 << count, generators = [];
    for (let i = n; i < 2 * n; i++) {
      let negative = t.r[i], xMask = 0, zMask = 0, ys = 0;
      for (let k = 0; k < W; k++) negative ^= popcount(t.z[i * W + k] & ones[k]) & 1;
      qubits.forEach((q, j) => {
        const b = 1 << (count - 1 - j), xb = bit(t.x, i, W, q), zb = bit(t.z, i, W, q);
        if (xb) xMask |= b;
        if (zb) zMask |= b;
        if (xb && zb) ys++;
      });
      // Y = iXZ; a real state's stabilizers carry an even number of Y.
      if (xMask || zMask) generators.push({ xMask, zMask, factor: (negative ? -1 : 1) * (ys % 4 === 2 ? -1 : 1) });
    }
    for (let start = 0; start < size; start++) {
      let v = new Float64Array(size); v[start] = 1;
      for (const g of generators) {
        const next = new Float64Array(size);
        for (let s = 0; s < size; s++) {
          if (!v[s]) continue;
          next[s] += v[s] / 2;
          next[s ^ g.xMask] += (popcount(s & g.zMask) & 1 ? -g.factor : g.factor) * v[s] / 2;
        }
        v = next;
      }
      const norm = Math.hypot(...v);
      if (norm < 1e-9) continue;
      const first = v.find(a => Math.abs(a) > 1e-9);
      return Array.from(v, a => (Math.abs(a) > 1e-9 ? a * Math.sign(first) / norm : 0));
    }
    return fail('No amplitudes found.');
  }

  /* Quantum cities. An architecture is parsed from text (format in the KVANT design) into
     plain data indexed by core's index(x, y); a QuantumWorld adds Karel, the coins and a tableau. */
  const WIDTH = 10, HEIGHT = 12, WALL = 255;
  const DIRECTION_NAMES = ['VYCHOD', 'SEVER', 'ZAPAD', 'JIH'];
  const LINK_RULES = ['SOUSEDE', 'REZONATOR', 'ZONA', 'VSUDE', 'SEZNAM'], MOVING_RULES = ['NE', 'JEDEN', 'VOLNE'];
  const SETTINGS = ['NAZEV', 'POPIS', 'SPOJENI', 'PRESOUVANI', 'KAREL', 'SPOJ', 'MAPA'], REQUIRED = ['NAZEV', 'SPOJENI', 'PRESOUVANI', 'KAREL', 'MAPA'];
  const idx = (x, y) => x * HEIGHT + y;
  const cellName = i => `${String.fromCharCode(65 + Math.floor(i / HEIGHT))}${(i % HEIGHT) + 1}`;
  const parseCell = text => {
    const m = /^([A-J])(\d{1,2})$/.exec(text);
    return m && +m[2] >= 1 && +m[2] <= HEIGHT ? idx(m[1].charCodeAt(0) - 65, +m[2] - 1) : -1;
  };
  const adjacent = (a, b) => (b - a === 1 && b % HEIGHT !== 0) || b - a === HEIGHT;

  function parseArchitecture(text) {
    const { normalize } = core();
    const lines = String(text).split('\n').map(line => line.replace(/\r/g, '').trim());
    const arch = { name: '', description: '', links: '', moving: '', cells: Array(WIDTH * HEIGHT).fill(0), kinds: Array(WIDTH * HEIGHT).fill('.'),
      homes: [], resonators: [], pairs: [], start: null };
    const seen = new Set(), pairLines = [];
    let karel = null, rows = 0, mapLine = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i], no = i + 1;
      if (!line || line.startsWith(';')) continue;
      if (seen.has('MAPA')) {
        const tokens = line.split(/\s+/);
        if (rows >= HEIGHT || tokens.length !== WIDTH || tokens.some(t => t.length !== 1)) fail(`Řádek ${no}: mapa musí mít 12 řádků po 10 políčkách.`);
        tokens.forEach((token, x) => {
          const ch = token.toUpperCase(), cell = idx(x, rows);
          if (ch === '#') arch.cells[cell] = WALL;
          else if (/[1-9]/.test(ch)) arch.cells[cell] = +ch;
          else if ('QPRZ'.includes(ch)) arch.kinds[cell] = ch;
          else if (ch !== '.') fail(`Řádek ${no}: neznámý znak ${token}.`);
        });
        rows++;
        continue;
      }
      const colon = line.indexOf(':');
      // A map row before any MAPA: line means the line is missing, not that the row is a setting.
      if (colon < 0 && line.split(/\s+/).length === WIDTH) fail('Chybí nastavení MAPA.');
      const key = normalize(colon < 0 ? line : line.slice(0, colon)), value = colon < 0 ? '' : line.slice(colon + 1).trim(), norm = normalize(value);
      if (!SETTINGS.includes(key)) fail(`Řádek ${no}: neznámé nastavení ${line}.`);
      const invalid = () => fail(`Řádek ${no}: neplatná hodnota ${value}.`);
      if (key === 'SPOJ') { pairLines.push({ no, value, norm }); continue; }
      seen.add(key);
      if (key === 'MAPA') mapLine = no;
      else if (key === 'NAZEV') { if (!value) invalid(); arch.name = value; }
      else if (key === 'POPIS') arch.description = value;
      else if (key === 'SPOJENI') { if (!LINK_RULES.includes(norm)) invalid(); arch.links = norm; }
      else if (key === 'PRESOUVANI') { if (!MOVING_RULES.includes(norm)) invalid(); arch.moving = norm; }
      else {
        const [cell, dir, extra] = norm.split(/\s+/), at = parseCell(cell);
        if (at < 0 || !DIRECTION_NAMES.includes(dir) || extra !== undefined) invalid();
        karel = { no, at, direction: DIRECTION_NAMES.indexOf(dir) };
      }
    }
    for (const key of REQUIRED) if (!seen.has(key)) fail(`Chybí nastavení ${key}.`);
    if (rows < HEIGHT) fail(`Řádek ${mapLine}: mapa musí mít 12 řádků po 10 políčkách.`);
    for (const { no, value, norm } of pairLines) {
      const m = /^([A-J]\d{1,2})\s*-\s*([A-J]\d{1,2})$/.exec(norm);
      const a = m ? parseCell(m[1]) : -1, b = m ? parseCell(m[2]) : -1;
      if (a < 0 || b < 0) fail(`Řádek ${no}: neplatná hodnota ${value}.`);
      const lo = Math.min(a, b), hi = Math.max(a, b);
      if (!adjacent(lo, hi)) fail(`Řádek ${no}: políčka ${value} nejsou sousedé.`);
      if (!arch.pairs.some(([p, q]) => p === lo && q === hi)) arch.pairs.push([lo, hi]);
    }
    arch.pairs.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    if (arch.cells[karel.at] === WALL) fail(`Řádek ${karel.no}: Karel nemůže stát ve zdi.`);
    arch.start = { x: Math.floor(karel.at / HEIGHT), y: karel.at % HEIGHT, direction: karel.direction };
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) if ('QP'.includes(arch.kinds[idx(x, y)])) arch.homes.push(idx(x, y));
    arch.resonators = resonatorStrips(arch.kinds);
    if (qubitCount(arch) > MAX_QUBITS) fail(`Mapa má víc než ${MAX_QUBITS} qubitů.`);
    return arch;
  }
  /* Each orthogonally connected group of R cells is one resonator qubit. Strips come in
     reading order of their first cell (row by row from the north, west to east), and the
     cells of a strip in reading order too. */
  function resonatorStrips(kinds) {
    const strips = [], taken = new Set(), order = (a, b) => (a % HEIGHT) - (b % HEIGHT) || a - b;
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const first = idx(x, y);
      if (kinds[first] !== 'R' || taken.has(first)) continue;
      const strip = [first], open = [first];
      taken.add(first);
      while (open.length) {
        const c = open.pop(), cx = Math.floor(c / HEIGHT), cy = c % HEIGHT;
        for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
          const n = idx(nx, ny);
          if (nx < 0 || nx >= WIDTH || ny < 0 || ny >= HEIGHT || kinds[n] !== 'R' || taken.has(n)) continue;
          taken.add(n); strip.push(n); open.push(n);
        }
      }
      strips.push(strip.sort(order));
    }
    return strips;
  }
  // Houses first (house number = index + 1), then one qubit per resonator strip.
  const qubitCount = arch => arch.homes.length + arch.resonators.length;
  function qubitLabel(arch, q) {
    const r = q - arch.homes.length;
    if (r < 0) return String(q + 1);
    return arch.resonators.length === 1 ? 'R' : `R${r + 1}`;
  }

  function formatArchitecture(arch) {
    const out = [`NAZEV: ${arch.name}`];
    if (arch.description) out.push(`POPIS: ${arch.description}`);
    out.push(`SPOJENI: ${arch.links}`);
    for (const [a, b] of arch.links === 'SEZNAM' ? arch.pairs : []) out.push(`SPOJ: ${cellName(a)}-${cellName(b)}`);
    out.push(`PRESOUVANI: ${arch.moving}`, `KAREL: ${cellName(idx(arch.start.x, arch.start.y))} ${DIRECTION_NAMES[arch.start.direction]}`, 'MAPA:');
    for (let y = 0; y < HEIGHT; y++) {
      const row = [];
      for (let x = 0; x < WIDTH; x++) {
        const i = idx(x, y);
        row.push(arch.cells[i] === WALL ? '#' : arch.cells[i] > 0 ? String(arch.cells[i]) : arch.kinds[i]);
      }
      out.push(row.join(' '));
    }
    return `${out.join('\n')}\n`;
  }

  // Two cells are linked when they are neighbours and the architecture's link rule accepts them.
  function linked(arch, a, b) {
    if (a > b) [a, b] = [b, a];
    if (!adjacent(a, b)) return false;
    const ka = arch.kinds[a], kb = arch.kinds[b], house = k => k === 'Q' || k === 'P';
    switch (arch.links) {
      case 'SOUSEDE': return house(ka) && house(kb);
      case 'REZONATOR': return (ka === 'R' && house(kb)) || (kb === 'R' && house(ka));
      case 'ZONA': return ka === 'Z' && kb === 'Z';
      case 'VSUDE': return arch.cells[a] !== WALL && arch.cells[b] !== WALL;
      default: return arch.pairs.some(([p, q]) => p === a && q === b);
    }
  }
  function linkList(arch) {
    const list = [];
    for (let a = 0; a < WIDTH * HEIGHT; a++) {
      if (a % HEIGHT < HEIGHT - 1 && linked(arch, a, a + 1)) list.push([a, a + 1]);
      if (a + HEIGHT < WIDTH * HEIGHT && linked(arch, a, a + HEIGHT)) list.push([a, a + HEIGHT]);
    }
    return list;
  }

  function resetCity(world) {
    world.coins = world.arch.homes.slice(); world.carried = -1; world.state = createTableau(qubitCount(world.arch));
  }
  function createCity(arch) {
    const { x, y, direction } = arch.start;
    const world = { quantum: true, arch, cells: arch.cells.slice(), x, y, direction, coins: [], carried: -1, state: null };
    resetCity(world);
    return world;
  }
  // 0 or 1 for a decided qubit, null while it is in superposition.
  function value(world, q) {
    const p = probability(world.state, q);
    return p === 0.5 ? null : p;
  }

  /* Commands and conditions in a quantum city, called by core's primitive and condition.
     Every rule a pupil can break is checked here with a Czech message, so the tableau's
     own guards stay unreachable. A carried coin is at cell -1 and never under Karel.
     Resonator qubits never move: they are on every cell of their strip and never away. */
  const coinAt = (world, cell) => world.coins.indexOf(cell);
  // The house coin lying on the cell, else the resonator qubit whose strip holds it, else -1.
  function qubitAt(world, cell) {
    const coin = coinAt(world, cell);
    if (coin >= 0) return coin;
    const strip = world.arch.resonators.findIndex(cells => cells.includes(cell));
    return strip < 0 ? -1 : world.arch.homes.length + strip;
  }
  const away = (world, q) => world.coins[q] !== world.arch.homes[q];
  const randomOf = input => (input && input.random) || Math.random;

  // true when handled; false leaves the classic marker behaviour (ZVEDNI / POLOZ off qubits with nothing carried, KROK, VLEVOVBOK).
  function primitive(world, name, input = {}) {
    const { index, front, isWall } = core(), here = index(world.x, world.y), qubit = qubitAt(world, here);
    const needQubit = () => { if (qubit < 0) fail('Tady není qubit.'); };
    switch (name) {
      case 'OTOC': needQubit(); applyX(world.state, qubit); return true;
      case 'ROZTOC': needQubit(); applyH(world.state, qubit); return true;
      case 'ZMER': needQubit(); measure(world.state, qubit, randomOf(input)); return true;
      case 'PROVAZ': {
        needQubit();
        const [fx, fy] = front(world), ahead = isWall(world, fx, fy) ? -1 : index(fx, fy), target = ahead < 0 ? -1 : qubitAt(world, ahead);
        if (target < 0) fail('Přede mnou není qubit.');
        if (!linked(world.arch, here, ahead)) fail('Tyto qubity nejsou propojeny.');
        // Two cells of one resonator strip are the same qubit (reachable under VSUDE or SEZNAM).
        if (target === qubit) fail('Přede mnou není jiný qubit.');
        applyCnot(world.state, qubit, target); return true;
      }
      case 'ZVEDNI':
        if (world.carried >= 0) fail('Už nesu qubit.');
        if (qubit < 0) return false;
        if (world.arch.moving === 'NE' || qubit >= world.arch.homes.length) fail('V tomto městě se qubity nepřesouvají.');
        if (world.arch.moving === 'JEDEN' && world.coins.some((_, q) => q !== qubit && away(world, q))) fail('Rezonátor je obsazen.');
        world.coins[qubit] = -1; world.carried = qubit; return true;
      case 'POLOZ':
        if (world.carried < 0) {
          if (qubit >= 0) fail('Na qubit značku položit nemohu.');
          return false;
        }
        if (qubit >= 0 || world.cells[here] !== 0) fail('Sem qubit položit nemohu.');
        world.coins[world.carried] = here; world.carried = -1; return true;
      default: return false;
    }
  }
  // QUBIT never measures; ZNACKA on a qubit measures it (true for 1); PLNO is false on a qubit.
  // undefined means the classic rule applies.
  function condition(world, name, input = {}) {
    const qubit = qubitAt(world, core().index(world.x, world.y));
    if (name === 'QUBIT') return qubit >= 0;
    if (qubit < 0) return undefined;
    if (name === 'ZNACKA') return measure(world.state, qubit, randomOf(input)).value === 1;
    if (name === 'PLNO') return false;
    return undefined;
  }

  const api = { MAX_QUBITS, createTableau, cloneTableau, applyX, applyH, applyCnot, measure, undecided, probability, groups, amplitudes,
    parseArchitecture, formatArchitecture, linkList, linked, qubitCount, qubitAt, qubitLabel, createCity, resetCity, value, primitive, condition };
  if (node) module.exports = api;
  else root.KarelQuantum = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
