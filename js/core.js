/* Reconstructed Karel 97 model, language and DOS file formats. No browser APIs. */
(function (root) {
  'use strict';
  const WIDTH = 10, HEIGHT = 12, WALL = 255;
  const PRIMITIVES = ['KROK', 'VLEVOVBOK', 'POLOZ', 'ZVEDNI'];
  const CONDITIONS = { ZED: 0, ZNACKA: 1, VYCHOD: 2, SEVER: 3, ZAPAD: 4, JIH: 5, STISKNUTO: 6, PLNO: 7, NAHODA: 42 };
  const QUANTUM_PRIMITIVES = ['OTOC', 'ROZTOC', 'PROVAZ', 'ZMER'], QUANTUM_CONDITIONS = ['QUBIT'];
  const DIRECTIONS = [[1, 0], [0, -1], [-1, 0], [0, 1]];
  const RESERVED = [...PRIMITIVES, ...Object.keys(CONDITIONS), ...QUANTUM_PRIMITIVES, ...QUANTUM_CONDITIONS, 'KVANT', 'PRIKAZ', 'ZNAMENA', 'KDYZ', 'DOKUD', 'OPAKUJ', 'KRAT', 'JE', 'NENI', 'JINAK', 'KONEC', 'OPRAV', 'CHYBA', 'ARCHIV', 'KOPENOGRAM', 'ULOZ', 'NACTI', 'PRIPOJ', 'TURBO', 'ZVUK', 'NOVE', 'LADENI'];
  class KarelError extends Error { constructor(message) { super(message); this.name = 'KarelError'; } }
  const fail = message => { throw new KarelError(message); };
  const QUANTUM_ONLY = 'Tento příkaz umím jen v kvantovém městě.';
  // The qubit engine, resolved at call time so either file can load first.
  const quantum = () => root.KarelQuantum || require('./quantum');
  /* Karel has a personality: runtime failures rotate through these variants
     (canonical Czech first). The pick goes through the same injected random as
     NAHODA, so tests stay deterministic; the browser rotates randomly. */
  const KAREL_VARIANTS = {
    wall: ['Narazil jsem.', 'Bum to bolí.', 'Au, tady je zeď.', 'Naběhl jsem do zdi.', 'To tam neprojdu.'],
    walled: ['Karel je zazděn.', 'Stojím ve zdi, to nejde.', 'Pod nohama mám zeď.'],
    nothing: ['Není co zvednout.', 'Tady žádná značka neleží.', 'Zvedat není nic.', 'Vzduch zvednout neumím.'],
    full: ['Více značek položit nemohu.', 'V rukou už nic neunesu.', 'Tady už je plno.', 'Devět značek je dost.'],
    deep: ['Už mě to nebaví, příště to nedělej.', 'Tohle se bude opakovat donekonečna.', 'Opakuje se to, opakuje se to.', 'Pořád stejné, znovu a znovu.'],
  };
  const variant = (key, input = {}) => {
    const list = KAREL_VARIANTS[key];
    return list[Math.floor(((input && input.random) || Math.random)() * list.length)];
  };
  const normalize = text => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  const clone = value => JSON.parse(JSON.stringify(value));
  const index = (x, y) => x * HEIGHT + y;
  function createWorld() { return { cells: Array(WIDTH * HEIGHT).fill(0), x: 0, y: 11, direction: 0 }; }
  function validateWorld(world) {
    if (!world || !Array.isArray(world.cells) || world.cells.length !== 120 ||
        world.cells.some(n => !Number.isInteger(n) || (n !== WALL && (n < 0 || n > 9))) ||
        !Number.isInteger(world.x) || world.x < 0 || world.x >= WIDTH ||
        !Number.isInteger(world.y) || world.y < 0 || world.y >= HEIGHT ||
        !Number.isInteger(world.direction) || world.direction < 0 || world.direction > 3) fail('Neplatné město.');
    return world;
  }
  function front(world) {
    const [dx, dy] = DIRECTIONS[world.direction];
    return [world.x + dx, world.y + dy];
  }
  function isWall(world, x, y) { return x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT || world.cells[index(x, y)] === WALL; }
  function condition(world, name, negated = false, input = {}) {
    // In a quantum city the engine answers QUBIT and coin cells; undefined leaves the classic rule.
    let result = world.quantum ? quantum().condition(world, name, input) : undefined;
    if (result === undefined) switch (name) {
      case 'ZED': result = isWall(world, ...front(world)); break;
      case 'ZNACKA': result = world.cells[index(world.x, world.y)] > 0 && world.cells[index(world.x, world.y)] <= 9; break;
      case 'PLNO': result = world.cells[index(world.x, world.y)] === 9; break;
      case 'VYCHOD': result = world.direction === 0; break;
      case 'SEVER': result = world.direction === 1; break;
      case 'ZAPAD': result = world.direction === 2; break;
      case 'JIH': result = world.direction === 3; break;
      case 'STISKNUTO': result = Boolean(input.control); break;
      case 'NAHODA': result = (input.random || Math.random)() < 0.5; break;
      default: fail(QUANTUM_CONDITIONS.includes(name) ? QUANTUM_ONLY : `Neznámá podmínka: ${name}`);
    }
    return negated ? !result : result;
  }
  function primitive(world, name, input = {}) {
    const pos = index(world.x, world.y);
    if (world.cells[pos] === WALL) fail(variant('walled', input));
    // The engine runs the quantum commands and ZVEDNI / POLOZ on coins; false leaves markers.
    if (world.quantum) { if (quantum().primitive(world, name, input)) return; }
    else if (QUANTUM_PRIMITIVES.includes(name)) fail(QUANTUM_ONLY);
    switch (name) {
      case 'KROK':
        if (isWall(world, ...front(world))) fail(variant('wall', input));
        [world.x, world.y] = front(world); break;
      case 'VLEVOVBOK': world.direction = (world.direction + 1) % 4; break;
      case 'POLOZ':
        if (world.cells[pos] >= 9) fail(variant('full', input));
        world.cells[pos]++; break;
      case 'ZVEDNI':
        if (!world.cells[pos]) fail(variant('nothing', input));
        world.cells[pos]--; break;
      default: fail(`Neznámý příkaz: ${name}`);
    }
  }
  const CLASHING = [...QUANTUM_PRIMITIVES, ...QUANTUM_CONDITIONS, 'KVANT'];
  function validName(name, allowClash = false) {
    name = normalize(name);
    if (!/^[A-Z][A-Z0-9_-]{0,63}$/.test(name)) fail('Jméno musí začínat písmenem; použij písmena, číslice, - nebo _.');
    if (RESERVED.includes(name) && !(allowClash && CLASHING.includes(name))) fail(`Jméno ${name} je vyhrazené.`);
    return name;
  }
  function resolve(text, names) {
    const value = normalize(text);
    if (value === 'STISK') return 'STISKNUTO';
    if (!value.endsWith('.')) return value;
    const matches = [...new Set(names)].filter(name => name.startsWith(value.slice(0, -1)));
    if (matches.length !== 1) fail(matches.length ? 'Nejednoznačná zkratka.' : 'Neznámý příkaz.');
    return matches[0];
  }
  function references(body) {
    const result = new Set();
    const visit = nodes => nodes.forEach(node => {
      if (node.type === 'call') result.add(node.name);
      if (node.body) visit(node.body);
      if (node.elseBody) visit(node.elseBody);
    });
    visit(body); return result;
  }
  function validateCommands(commands) {
    if (!Array.isArray(commands) || commands.length > 243) fail('Slovník může obsahovat nejvýše 243 příkazů.');
    const names = new Set();
    for (const command of commands) {
      if (validName(command.name) !== command.name || names.has(command.name)) fail(`Duplicitní nebo neplatné jméno: ${command.name}`);
      names.add(command.name);
    }
    function check(body, depth = 0) {
      if (depth > 100 || !Array.isArray(body)) fail('Příliš hluboké nebo neplatné vnoření.');
      for (const node of body) {
        if (node.type === 'call') {
          if (!names.has(node.name) && !PRIMITIVES.includes(node.name) && !QUANTUM_PRIMITIVES.includes(node.name)) fail(`Neznámý příkaz: ${node.name}`);
        } else if (node.type === 'repeat') {
          if (!Number.isInteger(node.count) || node.count < 1 || node.count > 255) fail('Počet opakování musí být 1 až 255.');
          check(node.body, depth + 1);
        } else if (node.type === 'if' || node.type === 'while') {
          if (!(Object.hasOwn(CONDITIONS, node.condition) || QUANTUM_CONDITIONS.includes(node.condition)) || typeof node.negated !== 'boolean') fail('Neplatná podmínka.');
          check(node.body, depth + 1); check(node.elseBody || [], depth + 1);
        } else fail('Neplatná instrukce.');
      }
    }
    commands.forEach(command => check(command.body)); return commands;
  }
  const callsOf = (body, visit) => body.forEach(node => {
    if (node.type === 'call') visit(node);
    else { callsOf(node.body, visit); callsOf(node.elseBody || [], visit); }
  });
  /* Names of commands that reach a quantum primitive or QUBIT, directly or through calls. */
  function quantumCommands(commands) {
    const found = new Set();
    const direct = nodes => nodes.some(node => node.type === 'call' ? QUANTUM_PRIMITIVES.includes(node.name) :
      (node.type !== 'repeat' && QUANTUM_CONDITIONS.includes(node.condition)) || direct(node.body) || direct(node.elseBody || []));
    let changed = true;
    while (changed) {
      changed = false;
      for (const command of commands) {
        if (found.has(command.name)) continue;
        let quantum = direct(command.body);
        if (!quantum) callsOf(command.body, node => { if (found.has(node.name)) quantum = true; });
        if (quantum) { found.add(command.name); changed = true; }
      }
    }
    return found;
  }
  /* Old dictionaries predate the quantum keywords: a defined command named like one is renamed NAME_K
     (NAME_K2, ... if taken) together with every call to it. Returns new commands; pairs go to renames. */
  function renameClashes(rawCommands, renames = []) {
    const taken = new Set(rawCommands.map(command => command.name)), map = new Map();
    for (const command of rawCommands) {
      if (!CLASHING.includes(command.name)) continue;
      let n = 1, target;
      do { target = `${command.name}_K${n > 1 ? n : ''}`; n++; } while (taken.has(target));
      taken.add(target); map.set(command.name, target); renames.push([command.name, target]);
    }
    const commands = clone(rawCommands);
    for (const command of commands) {
      callsOf(command.body, node => { if (map.has(node.name)) node.name = map.get(node.name); });
      if (map.has(command.name)) command.name = map.get(command.name);
    }
    return commands;
  }
  function parseSource(text, options = {}) {
    const tokens = normalize(text.replace(/#[^\n]*/g, '')).split(/\s+/).filter(Boolean);
    const renaming = Array.isArray(options.renames);
    const userClash = new Set(renaming ? tokens.filter((token, n) => tokens[n - 1] === 'PRIKAZ' && CLASHING.includes(token)) : []);
    let at = 0;
    const peek = () => tokens[at];
    const take = () => tokens[at++] || fail('Příkaz není dokončený.');
    const expect = value => { if (take() !== value) fail(`Očekávám ${value}.`); };
    function body(depth = 0) {
      if (depth > 100) fail('Příliš hluboké vnoření.');
      const nodes = [];
      while (peek() && !['KONEC', 'JINAK'].includes(peek())) {
        const word = take();
        if (word === 'OPAKUJ') {
          const count = Number(take());
          if (!Number.isInteger(count) || count < 1 || count > 255) fail('Počet opakování musí být 1 až 255.');
          if (peek() === 'KRAT') take();
          const nested = body(depth + 1); expect('KONEC');
          nodes.push({ type: 'repeat', count, body: nested });
        } else if (word === 'KDYZ' || word === 'DOKUD') {
          const polarity = take();
          if (!['JE', 'NENI'].includes(polarity)) fail('Očekávám JE nebo NENI.');
          let name = take(); if (name === 'STISK') name = 'STISKNUTO';
          if (!Object.hasOwn(CONDITIONS, name) && !QUANTUM_CONDITIONS.includes(name)) fail(`Neznámá podmínka: ${name}`);
          const nested = body(depth + 1);
          let otherwise = [];
          if (peek() === 'KONEC') { take(); if (peek() === 'JINAK') { take(); otherwise = body(depth + 1); expect('KONEC'); } }
          else { expect('JINAK'); otherwise = body(depth + 1); expect('KONEC'); }
          nodes.push({ type: word === 'KDYZ' ? 'if' : 'while', condition: name, negated: polarity === 'NENI', body: nested, elseBody: otherwise });
        } else {
          if (RESERVED.includes(word) && !PRIMITIVES.includes(word) && !QUANTUM_PRIMITIVES.includes(word) && !userClash.has(word)) fail(`Zde nelze použít ${word}.`);
          nodes.push({ type: 'call', name: word });
        }
      }
      return nodes;
    }
    const commands = [];
    while (peek()) {
      expect('PRIKAZ'); const name = validName(take(), renaming);
      if (peek() === 'ZNAMENA') take();
      const nodes = body(); expect('KONEC'); commands.push({ name, body: nodes });
    }
    if (!commands.length) fail('Nenalezen žádný příkaz. Začni řádkem PRIKAZ JMENO.');
    return renaming ? renameClashes(commands, options.renames) : commands;
  }
  function formatBody(body, level = 1) {
    const lines = [], indent = '  '.repeat(level);
    for (const node of body) {
      if (node.type === 'call') lines.push(indent + node.name);
      else {
        lines.push(indent + (node.type === 'repeat' ? `OPAKUJ ${node.count} KRAT` :
          `${node.type === 'if' ? 'KDYZ' : 'DOKUD'} ${node.negated ? 'NENI' : 'JE'} ${node.condition}`));
        lines.push(...formatBody(node.body, level + 1));
        if (node.type === 'if' || (node.elseBody && node.elseBody.length)) {
          lines.push(indent + 'KONEC JINAK');
          lines.push(...formatBody(node.elseBody || [], level + 1));
        }
        lines.push(indent + 'KONEC');
      }
    }
    return lines;
  }
  const formatCommand = command => [`PRIKAZ ${command.name} ZNAMENA`, ...formatBody(command.body), 'KONEC'].join('\n');
  const formatSource = commands => commands.map(formatCommand).join('\n\n') + '\n';

  function decodeMes(bytes) {
    bytes = new Uint8Array(bytes);
    if (bytes.length !== 120 || bytes.some(n => n !== WALL && n > 9)) fail('Soubor MES musí mít 120 buněk s hodnotami 0–9 nebo 255.');
    return Array.from(bytes);
  }
  function encodeMes(world) { validateWorld(world); return Uint8Array.from(world.cells); }
  function decodeKar(input, options = {}) {
    const bytes = new Uint8Array(input), records = [];
    if (bytes.length > 16385) fail('Slovník KAR je větší než paměť původního programu (16 KiB).');
    let at = 0;
    while (at < bytes.length) {
      // A final zero is allowed after the last record.
      if (bytes[at] === 0 && at === bytes.length - 1) { at++; break; }
      let name = '';
      while (at < bytes.length && bytes[at]) {
        const byte = bytes[at++];
        if (byte < 32 || byte > 126) fail('KAR: nepodporované kódování jména. Použij ASCII jména.');
        name += String.fromCharCode(byte);
      }
      if (at >= bytes.length) fail('KAR: nedokončené jméno.');
      at++; name = validName(name, Array.isArray(options.renames));
      const words = [];
      while (at < bytes.length && bytes[at] !== 0) {
        if (at + 1 >= bytes.length) fail('KAR: nedokončená instrukce.');
        words.push([bytes[at], bytes[at + 1]]); at += 2;
      }
      if (at >= bytes.length) fail('KAR: chybí konec záznamu.');
      at++; records.push({ name, words });
    }
    const conditionNames = Object.fromEntries(Object.entries(CONDITIONS).map(([name, code]) => [code, name]));
    const commands = records.map(record => {
      let pos = 0;
      function readBody(depth = 0) {
        if (depth > 100) fail('KAR: příliš hluboké vnoření.');
        const nodes = [];
        while (pos < record.words.length) {
          const [code, argument] = record.words[pos++];
          if (code === 12) {
            if (argument !== 0 && argument !== 1) fail('KAR: neplatný konec bloku.');
            return { nodes, end: argument };
          }
          if (code >= 5 && code <= 8) nodes.push({ type: 'call', name: PRIMITIVES[code - 5] });
          else if (code >= 13) {
            if (!records[code - 13]) fail(`KAR: neznámý odkaz ${code}.`);
            nodes.push({ type: 'call', name: records[code - 13].name });
          } else if (code === 11) {
            if (!argument) fail('KAR: nulový počet opakování.');
            const nested = readBody(depth + 1);
            if (nested.end !== 0) fail('KAR: neplatné ukončení opakování.');
            nodes.push({ type: 'repeat', count: argument, body: nested.nodes });
          } else if (code === 9 || code === 10) {
            const negated = argument >= 80, condition = conditionNames[negated ? argument - 80 : argument];
            if (!condition) fail(`KAR: neznámá podmínka ${argument}.`);
            const nested = readBody(depth + 1); let otherwise = [];
            if (nested.end === 1) {
              const branch = readBody(depth + 1);
              if (branch.end !== 0) fail('KAR: neplatná větev JINAK.');
              otherwise = branch.nodes;
            }
            nodes.push({ type: code === 9 ? 'if' : 'while', condition, negated, body: nested.nodes, elseBody: otherwise });
          } else fail(`KAR: neznámý operační kód ${code}.`);
        }
        fail('KAR: nedokončený blok.');
      }
      const result = readBody();
      if (result.end !== 0 || pos !== record.words.length) fail('KAR: data za koncem příkazu.');
      return { name: record.name, body: result.nodes };
    });
    return validateCommands(Array.isArray(options.renames) ? renameClashes(commands, options.renames) : commands);
  }
  function encodeKar(commands) {
    validateCommands(commands);
    if (quantumCommands(commands).size) fail('Slovník obsahuje kvantové příkazy, původní Karel ho nepřečte.');
    const ids = new Map(commands.map((command, n) => [command.name, n + 13])), bytes = [];
    function write(body) {
      for (const node of body) {
        if (node.type === 'call') bytes.push(PRIMITIVES.includes(node.name) ? PRIMITIVES.indexOf(node.name) + 5 : ids.get(node.name), 0);
        else if (node.type === 'repeat') { bytes.push(11, node.count); write(node.body); bytes.push(12, 0); }
        else {
          bytes.push(node.type === 'if' ? 9 : 10, CONDITIONS[node.condition] + (node.negated ? 80 : 0));
          write(node.body);
          if (node.type === 'if' || (node.elseBody || []).length) { bytes.push(12, 1); write(node.elseBody || []); }
          bytes.push(12, 0);
        }
      }
    }
    for (const command of commands) {
      bytes.push(...Array.from(command.name, c => c.charCodeAt(0)), 0);
      write(command.body); bytes.push(12, 0, 0);
    }
    if (bytes.length > 16385) fail('Slovník se nevejde do 16 KiB původního formátu KAR.');
    return Uint8Array.from(bytes);
  }

  // Line of every node in formatCommand() output, mirroring formatBody's order.
  function lineMap(body) {
    const map = new Map(); let line = 1;
    (function walk(items) {
      for (const node of items) {
        const entry = { line: line++ }; map.set(node, entry);
        if (node.type === 'call') continue;
        walk(node.body);
        if (node.type === 'if' || (node.elseBody && node.elseBody.length)) { entry.elseLine = line++; walk(node.elseBody || []); }
        line++;
      }
    })(body);
    return map;
  }

  // Explicit frames keep recursive programs off the JavaScript call stack.
  // Every control operation yields too: even an empty infinite loop is stoppable.
  // Each yield (and each thrown KarelError, as error.at) carries the position
  // (KDYZ and DOKUD also the condition they just tested, e.g. a ZNACKA that measured a coin):
  // { command, line, depth } with line indexing formatCommand(command) lines,
  // or null while no user command is running.
  function* execute(world, commands, name, input = {}) {
    validateWorld(world); validateCommands(commands);
    const basic = word => PRIMITIVES.includes(word) || QUANTUM_PRIMITIVES.includes(word);
    name = resolve(name, [...PRIMITIVES, ...(world.quantum ? QUANTUM_PRIMITIVES : []), ...commands.map(command => command.name)]);
    const dictionary = new Map(commands.map(command => [command.name, command.body]));
    if (!basic(name) && !dictionary.has(name)) fail(`Neznámý příkaz: ${name}`);
    // Refused up front in a classic city, so Karel never half-runs a quantum program.
    if (!world.quantum && (QUANTUM_PRIMITIVES.includes(name) || quantumCommands(commands).has(name))) fail(QUANTUM_ONLY);
    const maps = new Map(), lines = command => {
      if (!maps.has(command)) maps.set(command, lineMap(dictionary.get(command)));
      return maps.get(command);
    };
    const stack = [{ kind: 'sequence', body: [{ type: 'call', name }], position: 0, remaining: 1, command: null, depth: 0, line: 0 }];
    const push = (body, parent, extra = {}) => stack.push({ kind: 'sequence', body, position: 0, remaining: 1, command: parent.command, depth: parent.depth, line: parent.line, ...extra });
    let at = null;
    const mark = (frame, line) => { at = frame.command === null ? null : { command: frame.command, line, depth: frame.depth }; return at; };
    try {
      while (stack.length) {
        // Too deep: point at the call that recursed, not the callee's header.
        if (stack.length >= 1280) { at = stack.findLast(f => f.call)?.call ?? at; fail(variant('deep', input)); }
        const frame = stack[stack.length - 1];
        if (frame.kind === 'while') {
          mark(frame, frame.line);
          const yes = condition(world, frame.node.condition, frame.node.negated, input);
          yield { type: 'control', name: 'DOKUD', condition: frame.node.condition, at };
          if (yes) push(frame.node.body, frame);
          else { stack.pop(); if (frame.node.elseBody?.length) push(frame.node.elseBody, frame); }
          continue;
        }
        if (frame.position >= frame.body.length) {
          if (--frame.remaining > 0) { frame.position = 0; yield { type: 'control', name: 'OPAKUJ', at: mark(frame, frame.line) }; }
          else stack.pop();
          continue;
        }
        const node = frame.body[frame.position++];
        const line = frame.command === null ? 0 : lines(frame.command).get(node).line;
        if (node.type === 'call') {
          if (basic(node.name)) { mark(frame, line); primitive(world, node.name, input); yield { type: 'primitive', name: node.name, at }; }
          else {
            push(dictionary.get(node.name), frame, { command: node.name, depth: frame.depth + 1, line: 0, call: mark(frame, line) });
            yield { type: 'control', name: node.name, at: mark(stack[stack.length - 1], 0) };
          }
        } else if (node.type === 'repeat') {
          push(node.body, frame, { remaining: node.count, line });
          yield { type: 'control', name: 'OPAKUJ', at: mark(frame, line) };
        } else if (node.type === 'if') {
          mark(frame, line);
          push(condition(world, node.condition, node.negated, input) ? node.body : (node.elseBody || []), frame);
          yield { type: 'control', name: 'KDYZ', condition: node.condition, at };
        } else stack.push({ kind: 'while', node, command: frame.command, depth: frame.depth, line });
      }
    } catch (error) {
      if (error instanceof KarelError && error.at === undefined) error.at = at;
      throw error;
    }
  }
  const api = { WIDTH, HEIGHT, WALL, PRIMITIVES, CONDITIONS, QUANTUM_PRIMITIVES, QUANTUM_CONDITIONS, DIRECTIONS, RESERVED, KarelError, normalize, clone,
    index, createWorld, validateWorld, front, isWall, condition, primitive, validName, resolve, references,
    validateCommands, parseSource, quantumCommands, renameClashes, formatBody, formatCommand, formatSource, decodeMes, encodeMes, decodeKar, encodeKar, execute, KAREL_VARIANTS, variant };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KarelCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
