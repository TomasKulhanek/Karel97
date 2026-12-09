/* Static browser reconstruction. Original artwork is in assets/icons. */
(async function () {
  'use strict';
  const C = window.KarelCore, O = window.KarelOriginal, Q = window.KarelQuantum, A = window.KarelArchitectures;
  const BASIC = [...C.PRIMITIVES, ...C.QUANTUM_PRIMITIVES];
  const $ = id => document.getElementById(id);
  const canvas = $('canvas'), ctx = canvas.getContext('2d'), screen = $('screen'), input = $('command-input');
  const infoButton = $('info-button'), infoPanel = $('info-panel');
  const LANGS = window.KarelLocales, LANGKEY = 'karel97.lang';
  let lang = 'cz', locale = null;
  function storedLang() {
    try { const value = JSON.parse(localStorage.getItem(LANGKEY)); if (LANGS[value]) return value; } catch { /* A fresh start keeps Czech. */ }
    return 'cz';
  }
  function tw(word) { return locale.words[C.normalize(word)] ?? word; }
  // Phrases may hold placeholders {0} ... {9}; each filled-in value is shown through tw().
  const phrasePatterns = new WeakMap();
  function tr(text) {
    const phrases = locale.phrases || {};
    if (phrases[text] !== undefined) return phrases[text];
    if (!phrasePatterns.has(phrases)) phrasePatterns.set(phrases, Object.entries(phrases).flatMap(([pattern, value]) => {
      const slots = [...pattern.matchAll(/\{(\d)\}/g)].map(match => match[1]);
      if (!slots.length) return [];
      const source = pattern.split(/\{\d\}/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]*?)');
      return [{ regex: new RegExp(`^${source}$`), slots, value }];
    }));
    for (const { regex, slots, value } of phrasePatterns.get(phrases)) {
      const match = regex.exec(text);
      if (!match) continue;
      const filled = Object.fromEntries(slots.map((slot, n) => [slot, tw(match[n + 1])]));
      return value.replace(/\{(\d)\}/g, (all, slot) => filled[slot] ?? all);
    }
    return text;
  }
  function tc(text) {
    text = String(text);
    if (lang === 'cz') return text;
    if (!locale.canonical) {
      locale.canonical = Object.fromEntries(Object.entries(locale.words).map(([key, value]) => [value, key]));
      locale.candidates = [C.PRIMITIVES, ['ULOZ', 'NACTI', 'PRIPOJ', 'TURBO', 'ZVUK', 'LADENI', 'OPRAV', 'KOPENOGRAM', 'ARCHIV', 'CHYBA']].flat().map(word => locale.words[word]).filter(Boolean);
      // The quantum words shorten only where they run, so classic shortcuts (L. = LOAD) stay unique.
      locale.quantumCandidates = [...locale.candidates, ...C.QUANTUM_PRIMITIVES.map(word => locale.words[word]).filter(Boolean)];
    }
    const candidates = quantumContext ? locale.quantumCandidates : locale.candidates;
    return text.split(/(\s+)/).map(part => {
      if (!part || /^\s+$/.test(part)) return part;
      const word = C.normalize(part);
      if (locale.canonical[word]) return locale.canonical[word];
      if (word.endsWith('.')) {
        const matches = candidates.filter(value => value.startsWith(word.slice(0, -1)));
        if (matches.length === 1) return locale.canonical[matches[0]];
      }
      return part;
    }).join('');
  }
  function translateSource(text) {
    if (lang === 'cz') return text;
    return String(text).split(/(\s+)/).map(part => /^[#0-9\s]*$/.test(part) ? part : (locale.words[C.normalize(part)] ?? part)).join('');
  }
  function buildLangs() {
    const row = $('langs');
    row.textContent = '';
    for (const [code, data] of Object.entries(LANGS)) {
      const item = document.createElement('button');
      item.type = 'button'; item.dataset.lang = code; item.textContent = code; item.title = data.name;
      item.setAttribute('aria-pressed', String(code === lang));
      item.addEventListener('click', () => { if (code !== lang) setLang(code); });
      row.appendChild(item);
    }
  }
  function applyDom() {
    for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = locale.gui[el.dataset.i18n] ?? '';
    for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', locale.gui[el.dataset.i18nAria] ?? '');
  }
  function emitMessage() { status(message, messageError); }
  function setLang(next) {
    if (!LANGS[next]) return;
    lang = next; locale = LANGS[lang];
    try { localStorage.setItem(LANGKEY, JSON.stringify(lang)); } catch { /* Preferences are optional. */ }
    document.documentElement.lang = lang === 'cz' ? 'cs' : lang;
    document.title = locale.gui.title;
    $('langs').querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.lang === lang)));
    applyDom(); emitMessage(); speechLine();
  }
  lang = storedLang();
  const COLORS = ['#000000', '#0000ad', '#00aa00', '#00aaad', '#de1410', '#ad00ad', '#ad5500', '#d6cbb5', '#525552', '#5255ff', '#52ff52', '#52ffff', '#ff5552', '#ff55ff', '#ffff52', '#ffffff'];
  const MODE_NAMES = { work: 'PRACE', learn: 'UCENI', city: 'MESTO', help: 'POMOC', quantum: 'KVANT' };
  const TABS = ['help', 'work', 'learn', 'city', 'quantum'];   // F1 ... F5
  const STORAGE = 'karel97.web.v1';
  const images = {}, buttons = [];
  const defaultQuantumWorld = () => Q.createCity(Q.parseArchitecture(A.VLQ));
  // Two independent cities: quantumContext is true in KVANT and in UČENÍ / MĚSTO / POMOC
  // entered from it; world is whichever city that context works on.
  let classicWorld = C.createWorld(), quantumWorld = defaultQuantumWorld(), quantumContext = false, world = classicWorld;
  let commands = [], mode = 'work', previousMode = 'work';
  let selected = '', scroll = 0, cityTool = 'wall_tool', cursor = { x: 0, y: 11 };
  let message = 'Zadej známý příkaz', messageError = false, turbo = false, sound = false, archive = false, debug = false, debugAt = null;
  let draft = null, dictionaryAction = '', view = 'source', helpPage = 0, viewScroll = 0;
  let execution = null, playing = false, runToken = 0, pressed = '', pointerCell = '', drawing = false;
  let saveTimer, saveKind = 'kar', appendImport = false, audio;
  let animPose = null, animTimer, shimmerTimer = 0, voice = null, voiceReady = null, sayName = '';
  let coinAnim = null, coinAnimTimer, shownCoins = null, stateScroll = 0, panelKeep = null;
  const archiveEntries = [], keys = { control: false, shift: false };

  function status(text, error = false) {
    message = text; messageError = error;
    $('accessible-status').textContent = tr(text);
    render();
  }
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE, JSON.stringify({ version: 1, world: classicWorld, commands, turbo, sound, archive, debug, selected, archiveEntries,
          quantumCity: Q.formatArchitecture(quantumLayout()), quantumCells: quantumWorld.cells,
          quantumPose: { x: quantumWorld.x, y: quantumWorld.y, direction: quantumWorld.direction },
          lastMode: quantumContext ? 'quantum' : 'work' }));
      }
      catch { $('accessible-status').textContent = tr('Automatické uložení není dostupné. Použij ULOŽ pro stažení souboru.'); }
    }, 150);
  }
  // The layout to remember: markers Karel moved on plain cells, the architecture's own
  // cells elsewhere (a house or resonator under a marker would not survive the text format).
  // Markers on the other cells are stored separately (quantumCells). Coins and their state
  // are not stored; they start at home and 0.
  function quantumLayout() {
    const { arch, cells } = quantumWorld;
    return { ...arch, cells: cells.map((value, at) => arch.kinds[at] === '.' ? value : arch.cells[at]) };
  }
  // Returns the start-up status as [text, error]: renamed commands or a damaged dictionary.
  function restore() {
    let notice = ['Zadej známý příkaz', false];
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE));
      if (data?.version === 1) {
        try { C.validateWorld(data.world); classicWorld = data.world; } catch { /* The fresh city stays; the rest still restores. */ }
        turbo = Boolean(data.turbo);
        sound = Boolean(data.sound); archive = Boolean(data.archive); debug = Boolean(data.debug); selected = data.selected || '';
        if (Array.isArray(data.archiveEntries)) archiveEntries.push(...data.archiveEntries.filter(entry => typeof entry === 'string'));
        // The dictionary restores on its own, so damaged commands never cost the city (nor the reverse).
        const renames = [];
        try {
          commands = storedCommands(() => data.commands ?? [], renames);
          if (renames.length) {
            selected = renames.find(([from]) => from === selected)?.[1] ?? selected;
            notice = [renameNotice(renames), false]; persist();
          }
        } catch {
          try { commands = C.validateCommands(data.commands ?? []); }   // should renaming itself ever fail
          catch { commands = []; selected = ''; notice = ['Uložené příkazy jsou poškozené; slovník začíná prázdný.', true]; }
        }
        restoreQuantum(data);
      }
    } catch { /* A fresh world remains available if storage is absent or invalid. */ }
    world = quantumContext ? quantumWorld : classicWorld;
    cursor = { x: world.x, y: world.y };
    return notice;
  }
  // The built-in VLQ before its avenue became the resonator qubit R (coins were carried onto
  // it). Work that stored it unchanged gets today's VLQ.
  const PREVIOUS_VLQ = ['NAZEV: VLQ', 'POPIS: Kvantový počítač VLQ v Ostravě: 24 qubitů kolem jednoho rezonátoru.', 'SPOJENI: REZONATOR',
    'PRESOUVANI: JEDEN', 'KAREL: E12 SEVER', 'MAPA:', ...Array(12).fill('. . . Q R Q . . . .'), ''].join('\n');
  // Stored text carries the pupil's markers on plain cells, so it is compared by structure
  // (name, description, rules, kinds, walls, start), not as exact text; the markers are kept.
  function migratedCity(text) {
    const old = Q.parseArchitecture(text), was = Q.parseArchitecture(PREVIOUS_VLQ), wall = arch => arch.cells.map(v => v === C.WALL).join();
    const same = ['name', 'description', 'links', 'moving'].every(key => old[key] === was[key]) && old.kinds.join() === was.kinds.join()
      && wall(old) === wall(was) && JSON.stringify(old.start) === JSON.stringify(was.start);
    if (!same) return text;
    const now = Q.parseArchitecture(A.VLQ);
    return Q.formatArchitecture({ ...now, cells: old.cells.map((value, at) => QUBIT_KINDS.includes(now.kinds[at]) ? 0 : value) });
  }
  function restoreQuantum(data) {
    // Work stored before KVANT has none of these fields and keeps the default VLQ city.
    try {
      if (typeof data.quantumCity === 'string') quantumWorld = Q.createCity(Q.parseArchitecture(migratedCity(data.quantumCity)));
      restoreQuantumCells(data.quantumCells);
      const pose = data.quantumPose;
      if (pose) {
        C.validateWorld({ cells: quantumWorld.cells, x: pose.x, y: pose.y, direction: pose.direction });
        if (quantumWorld.cells[C.index(pose.x, pose.y)] !== C.WALL) Object.assign(quantumWorld, { x: pose.x, y: pose.y, direction: pose.direction });
      }
    } catch { quantumWorld = defaultQuantumWorld(); }
    if (data.lastMode === 'quantum') { quantumContext = true; mode = 'quantum'; }
  }
  // Markers Karel left on gate-zone cells, which the architecture text cannot hold. Used only
  // when the walls agree with the layout; qubit cells stay clear: every coin is home, and the
  // resonator is a qubit (ZNACKA there measures it), so older work's markers on it are dropped.
  const QUBIT_KINDS = 'QPR';
  function restoreQuantumCells(cells) {
    const { arch } = quantumWorld;
    if (!Array.isArray(cells) || cells.length !== 120) return;
    const fits = (value, at) => (value === C.WALL) === (arch.cells[at] === C.WALL) && (value === C.WALL || (Number.isInteger(value) && value >= 0 && value <= 9));
    if (!cells.every(fits)) return;
    quantumWorld.cells = cells.map((value, at) => QUBIT_KINDS.includes(arch.kinds[at]) ? 0 : value);
  }
  // Whole-dictionary checks before it is accepted. KAR encoding measures the 16 KiB limit;
  // a dictionary with quantum commands cannot be KAR, so it is measured with every quantum
  // word swapped for a classic one of the same encoded size.
  function checkDictionary(list) {
    C.validateCommands(list);
    const classic = body => body.map(node => node.type === 'call'
      ? (C.QUANTUM_PRIMITIVES.includes(node.name) ? { ...node, name: 'KROK' } : node)
      : { ...node, ...(C.QUANTUM_CONDITIONS.includes(node.condition) ? { condition: 'ZED' } : {}), body: classic(node.body), ...(node.elseBody ? { elseBody: classic(node.elseBody) } : {}) });
    C.encodeKar(list.map(command => ({ name: command.name, body: classic(command.body) })));
  }
  // Commands from a JSON file or from stored work are untrusted: any shape the core cannot
  // walk (null entries, nodes without a body, bad JSON) ends in one Czech message.
  function storedCommands(read, renames) {
    try { return C.validateCommands(C.renameClashes(read(), renames)); }
    catch (error) { throw error instanceof C.KarelError ? error : new C.KarelError('Neplatný slovník.'); }
  }
  const renameNotice = renames => `Přejmenoval jsem příkazy: ${renames.map(([from, to]) => `${from} → ${to}`).join(', ')}.`;
  function useWorld(next) {
    if (quantumContext) quantumWorld = next; else classicWorld = next;
    world = next;
  }
  function guarded(action) { try { action(); } catch (error) { status(error.message, true); if (mode === 'work' || mode === 'quantum') speak(tr(error.message)); } }
  async function loadImages() {
    const entries = O.images.map(name => [name, `assets/icons/${name}.png`]);
    entries.push(['robot_body_keyed', 'assets/sprites/robot_body.png'], ['robot_animation_1_keyed', 'assets/sprites/robot_animation_1.png'], ['robot_animation_2_keyed', 'assets/sprites/robot_animation_2.png'], ['robot_animation_3_keyed', 'assets/sprites/robot_animation_3.png'], ['city_cursor_keyed', 'assets/sprites/city_cursor.png'], ['title_logo', 'assets/canvas/title_logo.png']);
    await Promise.all(entries.map(([name, path]) => new Promise((resolve, reject) => {
      const image = new Image(); image.onload = () => { images[name] = image; resolve(); };
      image.onerror = () => reject(new Error(`Chybí bitmapa ${name}.`)); image.src = path;
    })));
    // The city cursor marks where Karel will stand on leaving MĚSTO, so it turns blue with him.
    for (const name of ['robot_body', 'robot_animation_1', 'robot_animation_2', 'robot_animation_3', 'city_cursor']) images[name + '_blue'] = blueCopy(images[name + '_keyed']);
    // The direction arrow on Karel's chest sits on a patch of his yellow.
    for (const name of ['direction_east', 'direction_north', 'direction_west', 'direction_south']) images[name + '_blue'] = blueCopy(images[name]);
    images.tab_work_blue = blueCopy(images.tab_work);
    // The tab's key hint reads F5: the 2 at columns 37-39, rows 1-5 becomes a 5.
    const tab = images.tab_work_blue.getContext('2d');
    tab.fillStyle = COLORS[7]; tab.fillRect(37, 1, 3, 5); tab.fillStyle = COLORS[8];
    [7, 4, 6, 1, 6].forEach((row, dy) => { for (let dx = 0; dx < 3; dx++) if (row & (4 >> dx)) tab.fillRect(37 + dx, 1 + dy, 1, 1); });
  }
  // Karel's blue for KVANT; bright enough on the black city, the resonator strip and next to coins.
  const KAREL_BLUE = '#64a0ff';
  function blueCopy(source) {
    // A copy of a bitmap with its yellow (#ffff52) pixels in KAREL_BLUE and the rest unchanged.
    // file:// images taint the canvas, so pixels cannot be read back; compositing does it.
    // Only yellow has red and green at 255 in these bitmaps: inverting and dodging turns
    // that into a black (yellow) / white (everything else) mask, which then picks either
    // the original pixel or the blue.
    const { width: w, height: h } = source;
    const layer = () => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; return canvas; };
    const paint = (g, operation, style) => { g.globalCompositeOperation = operation; g.fillStyle = style; g.fillRect(0, 0, w, h); };
    const mask = layer(), m = mask.getContext('2d');
    paint(m, 'source-over', '#000'); m.drawImage(source, 0, 0);
    paint(m, 'difference', '#fff');       // yellow: red = green = 0; others: red, green >= 41
    paint(m, 'color-dodge', '#e6e6e6');   // threshold: anything above 25 becomes 255
    paint(m, 'multiply', '#ffff00');      // drop blue, which cannot tell yellow from grey
    paint(m, 'saturation', '#808080');    // grey from red and green: yellow 0, others 227
    paint(m, 'color-dodge', '#e6e6e6');   // mask: yellow black, others white
    const tint = layer(), t = tint.getContext('2d');
    t.drawImage(mask, 0, 0); paint(t, 'difference', '#fff'); paint(t, 'multiply', KAREL_BLUE);
    const out = layer(), o = out.getContext('2d');
    paint(o, 'source-over', '#000'); o.drawImage(source, 0, 0);
    o.globalCompositeOperation = 'multiply'; o.drawImage(mask, 0, 0);
    o.globalCompositeOperation = 'lighter'; o.drawImage(tint, 0, 0);
    o.globalCompositeOperation = 'destination-in'; o.drawImage(source, 0, 0);
    o.globalCompositeOperation = 'source-over';
    return out;
  }
  function fill(x, y, w, h, color) { ctx.fillStyle = COLORS[color] || color; ctx.fillRect(x, y, w, h); }
  function line(x1, y1, x2, y2, color) {
    ctx.strokeStyle = COLORS[color] || color; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x1 + .5, y1 + .5); ctx.lineTo(x2 + .5, y2 + .5); ctx.stroke();
  }
  function box(x, y, w, h, color) { line(x, y, x + w - 1, y, color); line(x, y, x, y + h - 1, color); line(x + w - 1, y, x + w - 1, y + h - 1, color); line(x, y + h - 1, x + w - 1, y + h - 1, color); }
  function frame(x, y, w, h, sunken = false) {
    fill(x, y, w, h, 7); const light = sunken ? 8 : 15, dark = sunken ? 15 : 8;
    line(x + 1, y + 1, x + w - 2, y + 1, light); line(x + 1, y + 1, x + 1, y + h - 2, light);
    line(x + 2, y + 2, x + w - 3, y + 2, light); line(x + 2, y + 2, x + 2, y + h - 3, light);
    line(x + w - 2, y + 2, x + w - 2, y + h - 2, dark); line(x + 2, y + h - 2, x + w - 2, y + h - 2, dark);
  }
  function panel(x, y, w, h, background) {
    fill(x, y, w, h, 7); box(x, y, w, h, 15); box(x + 1, y + 1, w - 2, h - 2, 8);
    line(x + 2, y + h - 2, x + w - 2, y + h - 2, 15); line(x + w - 2, y + 2, x + w - 2, y + h - 2, 15);
    fill(x + 4, y + 4, w - 8, h - 8, background);
  }
  function text(value, x, y, color = 0, scale = 1) {
    value = String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    ctx.fillStyle = COLORS[color] || color;
    for (const character of value) {
      const rows = O.glyphs[character.charCodeAt(0)] || O.glyphs[63];
      rows.forEach((row, dy) => {
        for (let dx = 0; dx < 8; dx++) if (row & (128 >> dx)) ctx.fillRect(x + dx * scale, y + dy * scale, scale, scale);
      });
      x += 8 * scale;
    }
  }
  // Thin 5x7 capitals in the style of the labels inside the original button
  // bitmaps (KROK, TURBO, NAČTI ...), for drawn buttons that have no bitmap.
  const SMALL_FONT = {
    A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [14,17,16,16,16,17,14], D: [30,17,17,17,17,17,30],
    E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16], G: [14,17,16,23,17,17,14], H: [17,17,17,31,17,17,17],
    I: [4,4,4,4,4,4,4], J: [7,2,2,2,2,18,12], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
    M: [17,27,21,21,17,17,17], N: [17,25,21,19,17,17,17], O: [14,17,17,17,17,17,14], P: [30,17,17,30,16,16,16],
    Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17], S: [14,17,16,14,1,17,14], T: [31,4,4,4,4,4,4],
    U: [17,17,17,17,17,17,14], V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,27,17], X: [17,17,10,4,10,17,17],
    Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
    // Digits and a little punctuation, for architecture names such as MOJE2.
    0: [14,17,19,21,25,17,14], 1: [4,12,4,4,4,4,14], 2: [14,17,1,2,4,8,31], 3: [31,2,4,2,1,17,14],
    4: [2,6,10,18,31,2,2], 5: [31,16,30,1,1,17,14], 6: [6,8,16,30,17,17,14], 7: [31,1,2,4,8,8,8],
    8: [14,17,17,14,17,17,14], 9: [14,17,17,15,1,2,12], '-': [0,0,0,31,0,0,0], '_': [0,0,0,0,0,0,31],
    '.': [0,0,0,0,0,0,4], ':': [0,0,4,0,0,4,0],
  };
  function smallText(value, centerX, y, color = 0) {
    // Centered at centerX; háček and čárka sit in the two rows above the capitals.
    const letters = [];
    for (const character of String(value).toUpperCase().normalize('NFD')) {
      if (character === '\u030c' || character === '\u0301') { if (letters.length) letters[letters.length - 1].mark = character; }
      else letters.push({ character });
    }
    // I is a single column, as in the bitmaps (NA\u010cTI, ZVEDNI); the rest are 5 wide.
    const width = character => character === 'I' ? 1 : 5;
    let x = centerX - Math.floor((letters.reduce((sum, { character }) => sum + width(character) + 1, 0) - 1) / 2);
    ctx.fillStyle = COLORS[color] || color;
    for (const { character, mark } of letters) {
      const w = width(character), mid = Math.floor(w / 2);
      (SMALL_FONT[character] || []).forEach((row, dy) => {
        for (let dx = 0; dx < 5; dx++) if (row & (16 >> dx)) ctx.fillRect(x + dx - 2 + mid, y + dy, 1, 1);
      });
      if (mark === '\u030c') { ctx.fillRect(x + mid - 1, y - 3, 1, 1); ctx.fillRect(x + mid + 1, y - 3, 1, 1); ctx.fillRect(x + mid, y - 2, 1, 1); }
      if (mark === '\u0301') { ctx.fillRect(x + mid + 1, y - 3, 1, 1); ctx.fillRect(x + mid, y - 2, 1, 1); }
      x += w + 1;
    }
  }
  function wrap(value, columns) {
    const lines = [];
    for (const paragraph of String(value).split('\n')) {
      let current = '';
      for (let word of paragraph.split(/\s+/)) {
        if (current.length + word.length + (current ? 1 : 0) > columns) { if (current) lines.push(current); current = ''; }
        while (word.length > columns) { lines.push(word.slice(0, columns)); word = word.slice(columns); }
        current += (current ? ' ' : '') + word;
      }
      lines.push(current);
    }
    return lines;
  }
  function image(name, x, y) { ctx.drawImage(images[name], x, y); }
  function transparentImage(name, x, y) {
    ctx.drawImage((quantumContext && images[name + '_blue']) || images[name + '_keyed'], x, y);
  }
  function button(id, label, icon, x, y, action, options = {}) {
    const w = options.width || (icon ? images[icon].width + 5 : 45), h = options.height || (icon ? images[icon].height + 5 : 45);
    const down = pressed === id || options.active;
    if (!options.invisible) {
      frame(x, y, w, h, down);
      if (icon) image(icon, x + 3, y + 3);
      else if (options.paint) options.paint(x, y);
      if (options.disabled) {
        ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 3, w - 5, h - 5); ctx.clip();
        for (let n = -h; n < w + h; n += 8) { line(x + n, y, x + n + h, y + h, 15); line(x + n, y + h, x + n + h, y, 15); }
        ctx.restore();
      }
    }
    buttons.push({ id, label, icon, x, y, w, h, action, disabled: Boolean(options.disabled), active: Boolean(options.active), toggle: Boolean(options.toggle) });
  }
  function drawCity(summary) {
    panel(10, 10, 309, 417, 0);
    for (let x = 0; x <= 10; x++) line(14 + x * 30, 14, 14 + x * 30, 422, 8);
    for (let y = 0; y <= 12; y++) line(14, 14 + y * 34, 314, 14 + y * 34, 8);
    if (world.quantum) drawGround();
    for (let x = 0; x < 10; x++) for (let y = 0; y < 12; y++) {
      const value = world.cells[C.index(x, y)], left = 15 + x * 30, top = 15 + y * 34;
      if (value === C.WALL) image('wall_tile', left, top);
      else for (let n = 1; n <= value; n++) fill(left + 1, top + 31 - 3 * n, 27, 2, 12);
    }
    const coins = world.quantum ? coinLooks(summary) : null;
    if (coins) drawQubits(coins);
    if (mode === 'city') transparentImage('city_cursor', 22 + cursor.x * 30, 23 + cursor.y * 34);
    else {
      const x = 15 + world.x * 30, y = 15 + world.y * 34;
      // While a step is in progress, the walking pose bitmap covers the midpoint
      // between the starting and ending cell (half cell = 15 px x, 17 px y).
      const moving = animPose && performance.now() < animPose.mid;
      const ox = moving ? animPose.dx * 15 : 0, oy = moving ? animPose.dy * 17 : 0;
      transparentImage(moving ? animPose.pose : 'robot_body', x - ox, y - oy);
      const arrow = ['direction_east', 'direction_north', 'direction_west', 'direction_south'][world.direction];
      ctx.drawImage((quantumContext && images[arrow + '_blue']) || images[arrow], x - ox + 9, y - oy + 14);
      // A carried coin travels in Karel's left hand (the free lower-left corner of his bitmap).
      if (coins && world.carried >= 0) drawCoin(x - ox + 5, y - oy + 27, 5, coins[world.carried]);
    }
  }
  // KVANT city pictures. Cell (x, y) spans 29 x 33 px from (15 + 30x, 15 + 34y).
  const GROUNDS = { R: '#004850', Z: '#4a3a00' }, LINK_COLOR = '#d6cbb5', NUMBER_COLOR = '#a8a8a8';
  // Rim colours of the entanglement groups shown at once, in group order: twelve clearly
  // different colours, none of them Karel's blue, the white ring or the red coin fill. Twelve
  // covers every pair of VLQ; only a city with more than twelve groups at once (MRIZKA can
  // hold up to 60 pairs) repeats them, from the first colour on.
  const RIMS = ['#52ff52', '#ff55ff', '#52ffff', '#ffaa00', '#ffaaaa', '#ffff52', '#aa55ff', '#00aa00', '#ad5500', '#00aaad', '#ad00ad', '#aaaa00'];
  // 3 x 5 digits of the house numbers, and R for a resonator qubit.
  const TINY_GLYPHS = { ...[[7,5,5,5,7], [2,6,2,2,7], [7,1,7,4,7], [7,1,7,1,7], [5,5,7,1,1], [7,4,7,1,7], [7,4,7,5,7], [7,1,2,2,2], [7,5,7,5,7], [7,5,7,1,7]], R: [6,5,6,5,5] };
  const cellLeft = at => 15 + Math.floor(at / 12) * 30, cellTop = at => 15 + (at % 12) * 34;
  function drawGround() {
    // Resonator and gate-zone cells; the grid line between two cells of one kind is
    // painted over, so a resonator reads as one continuous strip.
    const { kinds } = world.arch;
    kinds.forEach((kind, at) => {
      const color = GROUNDS[kind]; if (!color) return;
      const left = cellLeft(at), top = cellTop(at), right = at + 12 < 120 && kinds[at + 12] === kind, below = at % 12 < 11 && kinds[at + 1] === kind;
      fill(left, top, 29, 33, color);
      if (right) fill(left + 29, top, 1, 33, color);
      if (below) fill(left, top + 33, 29, 1, color);
      if (right && below && kinds[at + 13] === kind) fill(left + 29, top + 33, 1, 1, color);
    });
  }
  function tinyText(value, x, y, color) {
    ctx.fillStyle = color;
    for (const glyph of String(value)) {
      TINY_GLYPHS[glyph].forEach((row, dy) => { for (let dx = 0; dx < 3; dx++) if (row & (4 >> dx)) ctx.fillRect(x + dx, y + dy, 1, 1); });
      x += 4;
    }
  }
  // The joint state of the quantum city, computed once per frame for the city, the state
  // panel and the test hooks: per qubit the share of 1 (0, 1, or 0.5 while undecided), the
  // undecided qubits, their group ids, and the panel's qubits. The panel shows the undecided
  // qubits and those the last quantum command acted on (so a second ROZTOC leaves one bar
  // standing), in qubit order (houses, then resonators); with at most four of them their
  // amplitudes: those of the undecided ones times the definite value of the others, the first
  // qubit being the most significant bit of the combination. Untouched definite qubits stay out.
  function quantumSummary() {
    const { state, arch } = quantumWorld, shares = Array.from({ length: Q.qubitCount(arch) }, (_, q) => Q.probability(state, q));
    const open = shares.flatMap((share, q) => share === 0.5 ? [q] : []);
    const panel = [...new Set([...open, ...(panelKeep?.world === quantumWorld ? panelKeep.qubits : [])])].sort((a, b) => a - b);
    let amplitudes = null;
    if (panel.length && panel.length <= 4) {
      const inner = open.length ? Q.amplitudes(state, open) : [1];
      amplitudes = Array.from({ length: 1 << panel.length }, (_, combination) => {
        let index = 0;
        for (let j = 0; j < panel.length; j++) {
          const bit = (combination >> (panel.length - 1 - j)) & 1, share = shares[panel[j]];
          if (share === 0.5) index = index * 2 + bit;
          else if (bit !== share) return 0;
        }
        return inner[index];
      });
    }
    return { shares, open, panel, amplitudes, groups: open.length ? Q.groups(state) : shares.map(() => -1) };
  }
  // Per qubit: filled share, entanglement group and the rim colour of that group.
  function coinLooks({ shares, groups }) {
    const ranks = [...new Set(groups.filter(id => id >= 0))].sort((a, b) => a - b);
    return shares.map((share, q) => ({ share, group: groups[q], rim: groups[q] < 0 ? '' : RIMS[ranks.indexOf(groups[q]) % RIMS.length] }));
  }
  const linkLists = new WeakMap();
  // The links drawn: every link of the city, except under VSUDE (any two neighbouring cells),
  // where only those touching a lying coin or a resonator are drawn, so they show where PROVAZ
  // can work now.
  function shownLinks(city) {
    if (!linkLists.has(city.arch)) linkLists.set(city.arch, Q.linkList(city.arch));
    const links = linkLists.get(city.arch);
    if (city.arch.links !== 'VSUDE') return links;
    const lying = new Set([...city.coins.filter(at => at >= 0), ...city.arch.resonators.flat()]);
    return links.filter(([a, b]) => lying.has(a) || lying.has(b));
  }
  function drawQubits(coins) {
    const { arch } = world, houses = arch.homes.length, strip = at => arch.kinds[at] === 'R';
    // Links: short bars across the shared border, from rim to rim of the coins (or the
    // resonator bar) they join.
    for (const [a, b] of shownLinks(world)) {
      const left = cellLeft(a), top = cellTop(a);
      if (b === a + 1) { const y1 = top + (strip(a) ? 30 : 26), y2 = cellTop(b) + (strip(b) ? 2 : 6); fill(left + 13, y1, 2, y2 - y1 + 1, LINK_COLOR); }
      else { const x1 = left + (strip(a) ? 20 : 24), x2 = cellLeft(b) + (strip(b) ? 8 : 4); fill(x1, top + 15, x2 - x1 + 1, 2, LINK_COLOR); }
    }
    arch.homes.forEach((at, q) => tinyText(q + 1, cellLeft(at) + 1, cellTop(at) + 1, NUMBER_COLOR));
    // A resonator qubit is labelled at its north end (its first cell), like a house.
    arch.resonators.forEach((cells, r) => tinyText(Q.qubitLabel(arch, houses + r), cellLeft(cells[0]) + 1, cellTop(cells[0]) + 1, NUMBER_COLOR));
    // A coin is a disc in its cell; under Karel it moves to the free lower-right corner. A
    // resonator's animation plays on one cell of its strip: the one the command used, else
    // the one under or in front of Karel, else its north end.
    const under = mode === 'city' ? -1 : C.index(world.x, world.y), [fx, fy] = C.front(world);
    const ahead = mode === 'city' || C.isWall(world, fx, fy) ? -1 : C.index(fx, fy), used = coinAnim?.world === world ? coinAnim.cells : {};
    const spot = at => at === under ? [cellLeft(at) + 23, cellTop(at) + 27, 5] : [cellLeft(at) + 14, cellTop(at) + 16, 9];
    const stripCell = q => { const cells = arch.resonators[q - houses]; const near = at => Math.abs(at % 12 - world.y) + Math.abs(Math.floor(at / 12) - world.x);
      return [used[q], under, ahead].find(at => cells.includes(at)) ?? cells.reduce((best, at) => near(at) < near(best) ? at : best); };
    const coinAt = q => spot(q < houses ? world.coins[q] : stripCell(q));
    const frame = coinAnimFrame(coins);
    arch.resonators.forEach((_, r) => drawResonator(arch, r, frame.looks[houses + r]));
    world.coins.forEach((at, q) => { if (at >= 0) drawCoin(...coinAt(q), frame.looks[q], frame.squash[q]); });
    // A flip or toss of a resonator turns a coin of its look on the strip cell.
    for (let q = houses; q < coins.length; q++) if (frame.squash[q] !== undefined) drawCoin(...coinAt(q), frame.looks[q], frame.squash[q]);
    // A carried coin of the measured group (in Karel's hand, at no cell) gets no flash.
    for (const q of frame.flash.filter(q => q >= houses || world.coins[q] >= 0)) { const [x, y, r] = coinAt(q); ctx.drawImage(coinSprite(r + 2, 1, 0, 15, 15, ''), x - r - 2, y - r - 2); }
    if (frame.rope) {
      // PROVAZ: a rope grows from the rim of the coin under Karel into the coin in front of him.
      const [x1, y1, r1] = coinAt(frame.rope.from), [x2, y2] = coinAt(frame.rope.to), distance = Math.hypot(x2 - x1, y2 - y1);
      for (let s = r1 + 1; s <= r1 + 1 + (distance - r1 - 1) * frame.rope.length; s++) fill(Math.round(x1 + (x2 - x1) * s / distance) - 1, Math.round(y1 + (y2 - y1) * s / distance) - 1, 2, 2, 14);
    }
    shownCoins = { world, coins };
    if (coins.some(coin => coin.share === 0.5)) scheduleShimmer();
  }
  /* A resonator qubit looks like a coin stretched along its strip: a bar 11 px wide through
     the middle of every strip cell, joined across the borders between them, with the coin's
     white ring, its red filling at 1 (none at 0) and the rim of its group outside the ring.
     Undecided, each cell's part of the bar is filled on one side of a turning diameter, as a
     coin is. The pixel mask of a strip is built once per city, its pictures once per look. */
  const resonatorMasks = new WeakMap();
  function resonatorMask(arch, r) {
    if (!resonatorMasks.has(arch)) resonatorMasks.set(arch, []);
    const masks = resonatorMasks.get(arch);
    if (masks[r]) return masks[r];
    const cells = new Set(arch.resonators[r]), inside = new Set();
    const rect = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) inside.add(y * 640 + x); };
    for (const at of cells) {
      const left = cellLeft(at), top = cellTop(at);
      rect(left + 9, top + 3, left + 19, top + 29);
      if (at % 12 < 11 && cells.has(at + 1)) rect(left + 9, top + 29, left + 19, top + 37);
      if (cells.has(at + 12)) rect(left + 19, top + 11, left + 39, top + 21);
    }
    const xs = [...inside].map(p => p % 640), ys = [...inside].map(p => Math.floor(p / 640));
    return (masks[r] = { inside, left: Math.min(...xs) - 2, top: Math.min(...ys) - 2, right: Math.max(...xs) + 2, bottom: Math.max(...ys) + 2, sprites: new Map() });
  }
  function drawResonator(arch, r, { share, rim = '', step }) {
    const mask = resonatorMask(arch, r), turn = share === 0.5 ? step ?? Math.floor(performance.now() / 200) % 16 : 0, key = [share, turn, rim].join();
    if (!mask.sprites.has(key)) {
      const { inside, left, top, right, bottom } = mask, has = (x, y) => inside.has(y * 640 + x), angle = turn * Math.PI / 8;
      const sprite = document.createElement('canvas'), g = sprite.getContext('2d');
      sprite.width = right - left + 1; sprite.height = bottom - top + 1;
      for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
        let color = null;
        if (!has(x, y)) {
          if (rim) for (let dy = -2; dy <= 2 && !color; dy++) for (let dx = -2; dx <= 2; dx++) if (has(x + dx, y + dy)) { color = rim; break; }
        } else if (!has(x - 1, y) || !has(x + 1, y) || !has(x, y - 1) || !has(x, y + 1)) color = 15;
        else {
          // The centre of the cell this pixel belongs to (a border pixel to the cell before it).
          const cx = 15 + Math.floor((x - 15) / 30) * 30 + 14, cy = 15 + Math.floor((y - 15) / 34) * 34 + 16;
          if (share === 1 || (share === 0.5 && (x - cx) * Math.cos(angle) + (y - cy) * Math.sin(angle) >= 0)) color = 12;
        }
        if (color !== null) { g.fillStyle = COLORS[color] || color; g.fillRect(x - left, y - top, 1, 1); }
      }
      mask.sprites.set(key, sprite);
    }
    ctx.drawImage(mask.sprites.get(key), mask.left, mask.top);
  }
  // A quantum command ran (or a ZNACKA measured the qubit under Karel, shown as ZMER): the
  // panel keeps the qubits it acted on until the next one, and the command's animation starts.
  function quantumStep(name) {
    if (!world.quantum) return;
    const cell = C.index(world.x, world.y), here = Q.qubitAt(world, cell);
    if (here < 0) return;
    const [fx, fy] = C.front(world), ahead = name === 'PROVAZ' && !C.isWall(world, fx, fy) ? C.index(fx, fy) : -1;
    const target = ahead < 0 ? -1 : Q.qubitAt(world, ahead);
    panelKeep = { world, qubits: target >= 0 ? [here, target] : [here] };
    startCoinAnim(name, here, target, { [here]: cell, [target]: ahead });
  }
  // KVANT command animations. Like the walking sprite they last about two thirds of the
  // step pacing, are skipped in turbo or with Shift, and stop() clears them. A primitive has
  // already changed the state when it yields, so the pictures before it are those of the
  // last drawn frame. cells holds the cell each qubit was used on (for a resonator's strip).
  function startCoinAnim(name, here, target, cells) {
    if (turbo || keys.shift || shownCoins?.world !== world) return;
    const half = Math.min(150, (Number($('speed')?.value) || 300) * 0.35), start = performance.now();
    coinAnim = { name, world, here, target, cells, before: shownCoins.coins, start, end: start + half * 2 };
    tickCoinAnim();
  }
  function tickCoinAnim() {
    clearTimeout(coinAnimTimer);
    coinAnimTimer = setTimeout(() => {
      if (coinAnim && performance.now() >= coinAnim.end) coinAnim = null; else tickCoinAnim();
      render();
    }, 30);
  }
  function stopCoinAnim() { clearTimeout(coinAnimTimer); coinAnim = null; }
  // What one frame of the running animation shows: the look per coin, a horizontal squash
  // (a flip turns the coin edge-on), coins under a flash, and the PROVAZ rope.
  function coinAnimFrame(coins) {
    const frame = { looks: coins, squash: [], flash: [], rope: null }, anim = coinAnim;
    if (!anim || anim.world !== world || anim.before.length !== coins.length) return frame;
    const p = Math.min(1, (performance.now() - anim.start) / (anim.end - anim.start)), { name, here, target, before } = anim;
    const flip = (q, from, to) => {   // edge-on halfway between from and to, the old side before it
      const t = Math.max(0, Math.min(1, (p - from) / (to - from)));
      frame.squash[q] = Math.abs(Math.cos(Math.PI * t));
      if (t < .5) frame.looks[q] = before[q];
    };
    frame.looks = coins.slice();
    if (name === 'OTOC') flip(here, 0, 1);
    else if (name === 'ROZTOC' && p < .7) {   // a quick toss: turning fast, then it settles
      frame.looks[here] = { share: .5, rim: before[here].rim, step: Math.floor(p * 60) % 16 };
      frame.squash[here] = .4 + .6 * Math.abs(Math.cos(3 * Math.PI * p / .7));
    } else if (name === 'PROVAZ' && target >= 0) {
      frame.rope = { from: here, to: target, length: Math.min(1, p * 2) };
      if (p < .5) frame.looks = before.slice();   // rims appear once the rope is tied
      else if (coins[here].share === 1) flip(target, .5, 1);
    } else if (name === 'ZMER' && p < .5) {   // a flash, then every coin of the group shows its value
      frame.looks = before.slice();
      frame.flash = before.flatMap((look, q) => q === here || (look.group >= 0 && look.group === before[here].group) ? [q] : []);
    }
    return frame;
  }
  function scheduleShimmer() {
    if (!shimmerTimer) shimmerTimer = setTimeout(() => { shimmerTimer = 0; render(); }, 200);
  }
  const coinSprites = new Map();
  function coinSprite(r, share, step, ring, inside, rim) {
    // Pixel coin: a ring, filled fully (1), not at all (0), or on one side of a diameter
    // at angle step * 22.5 degrees (undecided); optionally a 2 px rim outside the ring.
    const key = [r, share, step, ring, inside, rim].join();
    if (coinSprites.has(key)) return coinSprites.get(key);
    const pad = rim ? 2 : 0, size = 2 * (r + pad) + 1, c = r + pad, angle = step * Math.PI / 8;
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = size;
    const g = sprite.getContext('2d');
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = x - c, dy = y - c, d = Math.hypot(dx, dy);
      let color = null;
      if (d > r + .5) color = rim && d <= r + pad + .5 ? rim : null;
      else if (d > r - 1) color = ring;
      else if (share === 1 || (share === 0.5 && dx * Math.cos(angle) + dy * Math.sin(angle) >= 0)) color = inside;
      if (color !== null) { g.fillStyle = COLORS[color] || color; g.fillRect(x, y, 1, 1); }
    }
    coinSprites.set(key, sprite);
    return sprite;
  }
  function drawCoin(cx, cy, r, { share, rim = '', step }, squash = 1) {
    // An undecided coin turns its filled half slowly round (one turn in 3.2 s); an animation
    // may set the step and squash the coin horizontally.
    const sprite = coinSprite(r, share, share === 0.5 ? step ?? Math.floor(performance.now() / 200) % 16 : 0, 15, 12, rim);
    const w = Math.max(1, Math.round(sprite.width * squash) | 1);
    ctx.drawImage(sprite, cx - (w >> 1), cy - (sprite.height >> 1), w, sprite.height);
  }
  // Icons of the KVANT buttons, under the label: a flipped coin, a spinning coin,
  // two linked coins and an eye over a coin. Coins on buttons have a black ring.
  const ZERO = { share: 0 }, ONE = { share: 1 }, HALF = { share: 0.5 };
  const iconCoin = (cx, cy, r, look, step = 0) => ctx.drawImage(coinSprite(r, look.share, step, 0, 12, ''), cx - r, cy - r);
  const QUANTUM_ICONS = {
    OTOC(x, y) {   // full disc turned over into an empty ring
      iconCoin(x + 11, y + 29, 7, ONE); iconCoin(x + 33, y + 29, 7, ZERO);
      fill(x + 19, y + 26, 7, 1, 0); fill(x + 24, y + 25, 1, 3, 0); fill(x + 19, y + 32, 7, 1, 0); fill(x + 20, y + 31, 1, 3, 0);
    },
    ROZTOC(x, y) {   // half-filled coin between two motion arcs
      iconCoin(x + 22, y + 29, 8, HALF, 2);
      for (const [dx, side] of [[8, -1], [36, 1]]) {
        fill(x + dx, y + 25, 1, 9, 0); fill(x + dx - side, y + 22, 1, 3, 0); fill(x + dx - side, y + 34, 1, 3, 0);
      }
    },
    PROVAZ(x, y) {   // two coins joined by a line
      iconCoin(x + 10, y + 29, 6, ONE); iconCoin(x + 34, y + 29, 6, ZERO);
      fill(x + 17, y + 28, 11, 2, 0);
    },
    ZMER(x, y) {   // an eye over a coin
      line(x + 13, y + 20, x + 17, y + 17, 0); line(x + 17, y + 17, x + 27, y + 17, 0); line(x + 27, y + 17, x + 31, y + 20, 0);
      line(x + 13, y + 20, x + 17, y + 23, 0); line(x + 17, y + 23, x + 27, y + 23, 0); line(x + 27, y + 23, x + 31, y + 20, 0);
      fill(x + 20, y + 18, 5, 5, 1); fill(x + 21, y + 19, 3, 3, 0);
      iconCoin(x + 22, y + 34, 6, HALF, 4);
    },
  };
  function drawTabs() {
    TABS.forEach((name, n) => {
      const x = 10 + n * 55, y = 426;
      ctx.fillStyle = COLORS[7]; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 64, y); ctx.lineTo(x + 54, y + 35); ctx.lineTo(x + 9, y + 35); ctx.closePath(); ctx.fill();
      line(x, y, x + 64, y, 15); line(x, y, x + 9, y + 35, 15);
      line(x + 64, y, x + 54, y + 35, mode === name ? 0 : 8); line(x + 9, y + 35, x + 54, y + 35, mode === name ? 0 : 8);
      image(name === 'quantum' ? 'tab_work_blue' : `tab_${name}`, x + 14, y + 3);
      button('mode-' + name, tw(MODE_NAMES[name]) + ` (F${n + 1})`, null, x + 5, y, () => switchMode(name), { invisible: true, width: 55, height: 36, active: mode === name, disabled: Boolean(draft) });
    });
  }
  function drawDictionary() {
    // In KVANT the state panel takes the lower part: 11 rows instead of 28, still scrolling.
    const height = mode === 'quantum' ? 208 : 452, bottom = 10 + height - 23, rows = Math.floor((bottom - 34) / 14);
    panel(506, 10, 124, height, 0);
    const list = [...new Set([...commands.map(command => command.name), ...(draft ? [draft.name] : [])])].sort();
    scroll = Math.max(0, Math.min(scroll, Math.max(0, list.length - rows)));
    list.slice(scroll, scroll + rows).forEach((name, n) => {
      const y = 34 + n * 14;
      fill(510, y, 117, 14, 7); text(name.slice(0, 13), 510, y + 3, 8);
      if (selected === name) { ctx.fillStyle = COLORS[15]; ctx.beginPath(); ctx.moveTo(626, y + 2); ctx.lineTo(618, y + 7); ctx.lineTo(626, y + 12); ctx.fill(); }
      button('command-' + name, name, null, 510, y, () => selectCommand(name), { invisible: true, width: 117, height: 14, disabled: Boolean(execution || draft?.pending) });
    });
    button('scroll-up', 'Slovník nahoru', null, 508, 12, () => { scroll = Math.max(0, scroll - 10); render(); }, { width: 120, height: 21 });
    text('^', 563, 18, 15);
    button('scroll-down', 'Slovník dolů', null, 508, bottom, () => { scroll += 10; render(); }, { width: 120, height: 21 });
    text('v', 563, bottom + 6, 15);
  }
  // KVANT state panel under the dictionary: the machine's name (opens the chooser), NULUJ,
  // and the joint state of the undecided qubits, labelled by house number, a resonator by R.
  const BAR_UP = COLORS[10], BAR_DOWN = COLORS[12], BAR_AXIS = 332, BAR_HALF = 82, DIGITS_TOP = 422;
  function drawStatePanel({ panel: open, shares, amplitudes }) {
    panel(506, 220, 124, 242, 0);
    const busy = Boolean(execution), name = quantumWorld.arch.name;
    button('quantum-machine', `${tr('Počítač')}: ${name}`, null, 510, 224, openArchitectures,
      { disabled: busy, width: 68, height: 17, paint: (x, y) => smallText(name.slice(0, 10), x + 34, y + 6) });
    button('quantum-reset', tr('NULUJ'), null, 580, 224, resetQuantum,
      { disabled: busy, width: 46, height: 17, paint: (x, y) => smallText(tr('NULUJ'), x + 23, y + 6) });
    if (!open.length) return;
    ctx.save(); ctx.beginPath(); ctx.rect(510, 244, 116, 214); ctx.clip();
    if (amplitudes) drawAmplitudeBars(open, amplitudes); else drawProbabilityBars(open, shares);
    ctx.restore();
  }
  function qubitLabel(q, y) { const value = Q.qubitLabel(quantumWorld.arch, q); tinyText(value, 526 - value.length * 4, y, NUMBER_COLOR); }
  function drawAmplitudeBars(open, amplitudes) {
    // One bar per combination of values, left to right 0...0 to 1...1; its digits are listed
    // under it, one row per qubit in ascending order (the first qubit is the leftmost digit
    // of the combination). Height = size of the amplitude; up for +, down for -.
    const count = amplitudes.length, column = 96 / count, width = Math.min(20, column - 2);
    fill(512, BAR_AXIS - BAR_HALF + 1, 3, 1, BAR_UP); fill(513, BAR_AXIS - BAR_HALF, 1, 3, BAR_UP);   // + and - signs
    fill(512, BAR_AXIS + BAR_HALF - 1, 3, 1, BAR_DOWN);
    fill(518, BAR_AXIS, 106, 1, 8);
    amplitudes.forEach((amplitude, i) => {
      const left = 528 + i * column, x = Math.round(left + (column - width) / 2), h = Math.round(Math.abs(amplitude) * BAR_HALF);
      if (amplitude > 0) fill(x, BAR_AXIS - h, width, h, BAR_UP);
      if (amplitude < 0) fill(x, BAR_AXIS + 1, width, h, BAR_DOWN);
      open.forEach((_, j) => tinyText((i >> (open.length - 1 - j)) & 1, Math.round(left + column / 2 - 1.5), DIGITS_TOP + j * 8, COLORS[15]));
    });
    open.forEach((q, j) => qubitLabel(q, DIGITS_TOP + j * 8));
  }
  function drawProbabilityBars(open, shares) {
    // More than four undecided: one bar per qubit, its length the probability of 1; the wheel scrolls.
    const rows = 23;
    stateScroll = Math.max(0, Math.min(stateScroll, open.length - rows));
    open.slice(stateScroll, stateScroll + rows).forEach((q, n) => {
      const y = 248 + n * 9;
      qubitLabel(q, y);
      fill(528, y, 92, 5, 8); fill(528, y, Math.round(92 * shares[q]), 5, 12);   // filled like a coin
    });
    if (open.length > rows) fill(623, 248 + Math.round(stateScroll * 206 / open.length), 2, Math.round(rows * 206 / open.length), 15);
  }
  function draftState() {
    const body = [], stack = [{ body, node: null, branch: 'body' }], lines = [];
    for (const action of draft?.actions || []) {
      let frame = stack[stack.length - 1]; const pad = '  '.repeat(stack.length - 1);
      if (action.type === 'call') { frame.body.push({ ...action }); lines.push(pad + action.name); }
      else if (action.type === 'open') {
        const node = { ...action.node, body: [] };
        if (node.type !== 'repeat') node.elseBody = [];
        frame.body.push(node);
        lines.push(pad + (node.type === 'repeat' ? `OPAKUJ ${node.count} KRAT` : `${node.type === 'if' ? 'KDYZ' : 'DOKUD'} ${node.negated ? 'NENI' : 'JE'} ${node.condition}`));
        stack.push({ body: node.body, node, branch: 'body' });
      } else if (frame.node?.type === 'if' && frame.branch === 'body') {
        lines.push('  '.repeat(stack.length - 2) + 'KONEC JINAK'); frame.branch = 'else'; frame.body = frame.node.elseBody;
      } else { stack.pop(); lines.push('  '.repeat(Math.max(0, stack.length - 1)) + 'KONEC'); }
    }
    return { body, stack, lines };
  }
  function drawSource() {
    panel(10, 10, 309, 417, 15);
    let lines = [];
    if (draft) lines = [`PRIKAZ ${draft.name} ZNAMENA`, ...draftState().lines];
    else if (selected) { const command = commands.find(c => c.name === selected); if (command) lines = C.formatCommand(command).split('\n'); }
    if (!lines.length) return;
    ctx.save(); ctx.beginPath(); ctx.rect(14, 14, 301, 409); ctx.clip();
    const start = draft ? Math.max(0, lines.length - 48) : Math.min(viewScroll, Math.max(0, lines.length - 48));
    const shown = lines.slice(start, start + 48); let y = 422 - shown.length * 8;
    shown.forEach(value => { const trimmed = value.trim(); text(value, 14, y, BASIC.includes(trimmed) ? 4 : /^(KDYZ|KONEC JINAK|KONEC)/.test(trimmed) ? 1 : /^(PRIKAZ|DOKUD|OPAKUJ)/.test(trimmed) ? 2 : 0); y += 8; });
    ctx.restore();
  }
  function drawFlowchart() {
    // Matches the DOS kopenogram (artifacts/ analysis): condition rows hold only
    // the condition name, a ¬ glyph marks negation, a solid down arrow sits in the
    // KDYZ row above the JINAK half, and a loop-back up arrow breaks the bottom
    // border of every DOKUD/OPAKUJ frame. Blue = KDYZ, green = DOKUD/OPAKUJ,
    // red = primitive calls, black = user command calls.
    panel(10, 10, 309, 417, 15);
    const command = commands.find(c => c.name === selected); if (!command) return;
    ctx.save(); ctx.beginPath(); ctx.rect(14, 14, 301, 409); ctx.clip();
    const ROW = 16, LOOP = 11;
    function stackHeight(items) {
      let total = 0, lastFramed = false;
      for (const node of items) {
        const framed = node.type !== 'call';
        total += framed && lastFramed ? itemHeight(node) - 1 : itemHeight(node);
        lastFramed = framed;
      }
      return total;
    }
    function itemHeight(node) {
      if (node.type === 'call') return ROW;
      if (node.type === 'if') return ROW + 1 + Math.max(stackHeight(node.body), stackHeight(node.elseBody || [])) + 1;
      return ROW + 1 + stackHeight(node.body) + LOOP + 1;
    }
    function negation(x, y, color) { fill(x, y + 1, 7, 2, color); fill(x, y + 3, 2, 3, color); return x + 11; }
    function conditionText(node, x, y, limit, color) {
      const at = node.negated ? negation(x, y, color) : x;
      text(tw(node.condition).slice(0, Math.max(1, Math.floor((limit - at) / 8))), at, y, color);
    }
    function downArrow(x, y, color) { fill(x, y, 7, 1, color); fill(x + 1, y + 1, 5, 1, color); fill(x + 2, y + 2, 3, 1, color); }
    function drawStack(items, x, y, width, color) {
      let cursor = y, lastFramed = false;
      for (const node of items) {
        const framed = node.type !== 'call';
        const shared = framed && lastFramed;
        draw(node, x, cursor - (shared ? 1 : 0), width, color, shared);
        cursor += shared ? itemHeight(node) - 1 : itemHeight(node);
        lastFramed = framed;
      }
    }
    function frame(x, y, width, height, color, noTop) {
      line(x, noTop ? y + 1 : y, x, y + height - 1, color);
      line(x + width - 1, noTop ? y + 1 : y, x + width - 1, y + height - 1, color);
      if (!noTop) line(x, y, x + width - 1, y, color);
      line(x, y + height - 1, x + width - 1, y + height - 1, color);
    }
    function draw(node, x, y, width, color, shared = false) {
      if (node.type === 'call') {
        text(tw(node.name).slice(0, Math.max(1, Math.floor((width - 8) / 8))), x + 4, y + 4, BASIC.includes(node.name) ? 4 : 0);
      } else if (node.type === 'if') {
        const split = x + Math.floor(width * 0.55);
        const h = ROW + 1 + Math.max(stackHeight(node.body), stackHeight(node.elseBody || [])) + 1;
        frame(x, y, width, h, 1, shared);
        conditionText(node, x + 4, y + 4, split - 4, 1);
        downArrow(split + 5, y + 6, 1);
        line(x + 1, y + ROW, x + width - 2, y + ROW, 1);
        line(split, y + 1, split, y + h - 2, 1);
        drawStack(node.body, x + 4, y + ROW + 1, split - x - 8, 1);
        drawStack(node.elseBody || [], split + 4, y + ROW + 1, x + width - split - 8, 1);
      } else {
        const cx = x + Math.floor(width / 2), yb = y + ROW + stackHeight(node.body) + LOOP + 1;
        frame(x, y, width, yb - y + 1, 2, shared);
        if (node.type === 'repeat') text(`${tw('OPAKUJ')} ${node.count}`.slice(0, Math.max(1, Math.floor((width - 10) / 8))), x + 4, y + 4, 2);
        else conditionText(node, x + 4, y + 4, x + width - 2, 2);
        line(x + 1, y + ROW, x + width - 2, y + ROW, 2);
        drawStack(node.body, x + 4, y + ROW + 1, width - 8, 2);
        fill(cx - 5, yb, 11, 1, 15);
        line(x + 1, yb, cx - 6, yb, 2); line(cx + 6, yb, x + width - 2, yb, 2);
        fill(cx - 1, yb - 7, 3, 1, 2); fill(cx - 2, yb - 6, 5, 1, 2); fill(cx - 3, yb - 5, 7, 1, 2);
        fill(cx - 1, yb - 4, 3, 3, 2); fill(cx - 1, yb + 1, 3, 2, 2);
      }
    }
    const total = 24 + stackHeight(command.body) + 3;
    viewScroll = Math.max(0, Math.min(viewScroll, Math.max(0, total - 380)));
    const y = 14 - viewScroll;
    box(18, y, 292, total, 0);
    text(command.name.slice(0, 33), 26, y + 4);
    line(19, y + 17, 309, y + 17);
    line(19, y + 20, 309, y + 20);
    drawStack(command.body, 23, y + 24, 282, 0);
    ctx.restore();
  }
  function drawDebug() {
    // LADENI: the status message, the running command with its recursion depth,
    // and its source around the current line (1 before, current, 2 after).
    const { command: name, line: current, depth } = debugAt;
    const command = commands.find(c => c.name === name);
    const source = command ? C.formatCommand(command).split('\n') : [];
    panel(335, 340, 154, 104, 7);
    ctx.save(); ctx.beginPath(); ctx.rect(339, 344, 146, 96); ctx.clip();
    if (messageError) fill(339, 344, 146, 30, 12);
    wrap(tr(message), 18).slice(0, 2).forEach((value, n) => text(value, 412 - value.length * 4, 348 + n * 13, messageError ? 15 : 8));
    const depthText = String(depth);
    text(name.slice(0, 17 - depthText.length), 341, 380, 0);
    text(depthText, 483 - depthText.length * 8, 380, 13);
    line(339, 391, 484, 391, 8);
    const first = Math.max(0, Math.min(current - 1, source.length - 4));
    source.slice(first, first + 4).forEach((value, n) => {
      const y = 397 + n * 11, trimmed = value.trim();
      if (first + n === current) fill(339, y - 2, 146, 11, 14);
      text(value.slice(0, 18), 341, y, BASIC.includes(trimmed) ? 4 : /^(KDYZ|KONEC JINAK|KONEC)/.test(trimmed) ? 1 : /^(PRIKAZ|DOKUD|OPAKUJ)/.test(trimmed) ? 2 : 0);
    });
    ctx.restore();
    screen.dataset.debug = `${name}:${current}:${depth}`;
  }
  function drawHelp() {
    panel(10, 10, 309, 417, 7);
    image('title_logo', 28, 19);
    const [title, description] = locale.help[helpPage]; text(title, 19, 109); line(19, 125, 307, 125, 0);
    let y = 134; for (const row of wrap(description, 36)) { if (y > 413) break; text(row, 19, y); y += 12; }
  }
  function drawButtons() {
    const baseMode = mode === 'help' ? previousMode : mode;
    const busy = Boolean(execution), pending = Boolean(draft?.pending);
    const main = (id, label, icon, x, y, action, extra = {}) => button(id, label, icon, x, y, action, { disabled: busy, ...extra });
    if (draft) {
      // From KVANT: three columns. The left column moves left, the right cluster 15 px right,
      // and a middle column of text buttons holds the quantum commands and, lower, QUBIT.
      const left = quantumContext ? 324 : 358, shift = quantumContext ? 15 : 0;
      const conditionOff = !draft.pending || draft.pending.stage !== 'condition';
      [['KROK', 'step'], ['VLEVOVBOK', 'turn_left'], ['POLOZ', 'put'], ['ZVEDNI', 'pick'], ['CHYBA', 'undo_command'], ['KONEC', 'end_command']].forEach(([name, icon], n) =>
        main(name, tw(name), icon, left, 10 + n * 55, () => acceptDraft(name), { disabled: pending && name !== 'CHYBA' }));
      [['OPAKUJ', 'repeat'], ['DOKUD', 'while'], ['KDYZ', 'if']].forEach(([name, icon], n) =>
        main(name, tw(name), icon, 420 + shift, 10 + n * 42, () => acceptDraft(name), { disabled: pending }));
      const options = [
        ['JE','is',410,136], ['NENI','is_not',448,136], ['ZED','condition_wall',428,166],
        ['ZNACKA','condition_marker',410,196], ['PLNO','condition_full',448,196], ['SEVER','condition_north',428,226],
        ['ZAPAD','condition_west',410,251], ['VYCHOD','condition_east',445,251], ['JIH','condition_south',428,276],
        ['NAHODA','condition_random',410,306], ['STISKNUTO','condition_key',448,306],
      ];
      options.forEach(([name, icon, x, y]) => main(name, tw(name), icon, x + shift, y, () => acceptDraft(name), {
        disabled: !draft.pending || (['JE', 'NENI'].includes(name) ? draft.pending.kind === 'repeat' : conditionOff),
        active: ['JE', 'NENI'].includes(name) && draft.pending?.stage === 'condition' && (name === 'NENI') === draft.pending.negated,
      }));
      if (quantumContext) {
        const textButton = (name, y, disabled) => main(name, tw(name), null, 374, y, () => acceptDraft(name),
          { disabled, height: 25, paint: (x, top) => smallText(tw(name), x + 22, top + 9) });
        C.QUANTUM_PRIMITIVES.forEach((name, n) => textButton(name, 10 + n * 30, pending));
        textButton('QUBIT', 166, conditionOff);   // level with the first condition row (ZED)
      }
    } else if (baseMode === 'work' || baseMode === 'quantum') {
      [['KROK','step'], ['VLEVOVBOK','turn_left'], ['POLOZ','put'], ['ZVEDNI','pick']].forEach(([name, icon], n) => main(name, name, icon, 358, 10 + n * 55, () => run(name)));
      // KVANT: a 2 x 2 block of drawn buttons under ZVEDNI and KONEC, ending above the LADENI box (y 340).
      if (baseMode === 'quantum') C.QUANTUM_PRIMITIVES.forEach((name, n) => {
        const x = 358 + (n % 2) * 63, y = 230 + Math.floor(n / 2) * 55;
        main(name, tw(name), null, x, y, () => run(name), { paint: (left, top) => { smallText(tw(name), left + 22, top + 5); QUANTUM_ICONS[name](left, top); } });
      });
      main('save', tw('ULOZ') + ' (F6)', 'save', 421, 10, openSave); main('load', tw('NACTI') + ' (F7)', 'load', 421, 65, () => openFile(keys.control));
      // Under NACTI (ends at y=110): three text toggles a third of a bitmap button
      // high, 5 px apart, so KONEC lines up with ZVEDNI at y=175.
      [['turbo', 'TURBO', 'F8', toggleTurbo, turbo], ['sound', 'ZVUK', 'F9', toggleSound, sound], ['debug', 'LADENI', 'F10', toggleDebug, debug]]
        .forEach(([id, word, key, action, active], n) => {
          const y = 115 + n * 20;
          main(id, `${tw(word)} (${key})`, null, 421, y, action, { disabled: false, active, toggle: true, height: 15 });
          smallText(tw(word), 443, y + 5);
        });
      main('exit', tw('KONEC'), 'exit', 421, 175, () => { stop(); askFinish(); });
    } else if (baseMode === 'learn') {
      main('edit', tw('OPRAV'), 'edit_command', 358, 10, () => chooseAction('edit'));
      main('flowchart', tw('KOPENOGRAM'), 'flowchart', 358, 65, () => chooseAction('flowchart'));
      main('delete', tr('CHYBA — smazat příkaz'), 'delete_command', 358, 120, () => chooseAction('delete'));
      main('save', tw('ULOZ') + ' (F6)', 'save', 421, 10, openSave); main('load', tw('NACTI') + ' (F7)', 'load', 421, 65, () => openFile(keys.control));
      main('archive', tw('ARCHIV'), 'archive', 421, 120, toggleArchive, { active: archive, toggle: true });
    } else {
      [['wall_tool', 'ZEĎ (Z)'], ['erase_tool', 'SMAŽ (X)'], ['put', 'POLOŽ (P)'], ['pick', 'ZVEDNI (U)']].forEach(([name, label], n) => {
        main(name, tr(label), name, 358, 10 + n * 55, () => { cityTool = name; render(); }, { active: cityTool === name, toggle: true });
        text(['Z','X','P','U'][n],350,27+n*55);
      });
      main('save', tw('ULOZ') + ' (F6)', 'save', 421, 10, openSave); main('load', tw('NACTI') + ' (F7)', 'load', 421, 65, () => openFile(false));
      main('new-city', tr('NOVÉ (N)'), 'new_city', 421, 120, newCity);
      text('F6',403,27); text('F7',403,82); text('N',412,137);
      if (quantumContext) {
        // A fifth tool under ZVEDNI places and removes a house; the machine button under NOVÉ opens the chooser.
        main('qubit_tool', `${tw('QUBIT')} (Q)`, null, 358, 230, () => { cityTool = 'qubit_tool'; render(); }, { active: cityTool === 'qubit_tool', toggle: true,
          paint: (x, y) => { smallText(tw('QUBIT'), x + 22, y + 5); iconCoin(x + 22, y + 28, 8, ZERO); } });
        text('Q', 350, 247);
        const name = quantumWorld.arch.name;
        main('quantum-machine', `${tr('Počítač')}: ${name}`, null, 421, 175, openArchitectures, { width: 80, height: 45, paint: (x, y) => {
          smallText(C.normalize(tr('Počítač')), x + 40, y + 6);
          iconCoin(x + 26, y + 22, 5, ONE); fill(x + 32, y + 21, 5, 2, 0); iconCoin(x + 43, y + 22, 5, ZERO); fill(x + 49, y + 21, 5, 2, 0); iconCoin(x + 60, y + 22, 5, HALF, 2);
          smallText(name.slice(0, 12), x + 40, y + 33);
        } });
      }
    }
  }
  function syncControls() {
    const container = $('controls'), ids = new Set(buttons.map(b => b.id));
    for (const element of Array.from(container.children)) if (!ids.has(element.dataset.id)) element.remove();
    for (const b of buttons) {
      let element = Array.from(container.children).find(node => node.dataset.id === b.id);
      if (!element) {
        element = document.createElement('button'); element.className = 'screen-control'; element.dataset.id = b.id;
        element.type = 'button';
        element.addEventListener('pointerdown', () => { pressed = element.dataset.id; render(); });
        element.addEventListener('click', event => {
          const current = buttons.find(candidate => candidate.id === element.dataset.id);
          if (current && !current.disabled) guarded(() => current.action(event));
        });
        container.appendChild(element);
      }
      Object.assign(element.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
      element.setAttribute('aria-label', b.label); element.title = b.label; element.disabled = b.disabled;
      if (b.toggle) element.setAttribute('aria-pressed', String(b.active)); else element.removeAttribute('aria-pressed');
    }
  }
  function render() {
    if (!images.step) return;
    buttons.length = 0; ctx.imageSmoothingEnabled = false; fill(0, 0, 640, 480, 7);
    const summary = quantumSummary();
    if (mode === 'help') drawHelp();
    else if (mode === 'learn') { if (view === 'flowchart' && !draft) drawFlowchart(); else drawSource(); }
    else drawCity(summary);
    drawButtons(); drawDictionary(); drawTabs();
    if (mode === 'quantum') drawStatePanel(summary);
    if ((mode === 'work' || mode === 'quantum') && debug && debugAt) drawDebug();
    else {
      delete screen.dataset.debug;
      panel(335, 372, 154, 72, messageError ? 12 : 7);
      const lines = wrap(mode === 'help' ? tr('Pomoc\n-----\nPgUp / PgDown') : tr(message), 18).slice(0, 4);
      lines.forEach((value, n) => text(value, 412 - value.length * 4, 385 + n * 13, messageError ? 15 : 8));
    }
    panel(335, 441, 154, 22, 15);
    input.hidden = mode === 'city' || mode === 'help'; input.disabled = Boolean(execution);
    $('sample-button').disabled = Boolean(execution || draft);
    $('archive-export').hidden = archiveEntries.length === 0;
    // Test hooks: the mode; one character per qubit, houses then resonators (0, 1, ? while
    // undecided), c while carrying; the amplitudes (up to 4 panel qubits) or p: and the
    // probabilities of the panel qubits; the group id per qubit; the drawn links as cell pairs; the running coin animation; the
    // title of the shown help page.
    const round = value => String(Number(value.toFixed(3)));
    screen.dataset.mode = mode;
    if (mode === 'help') screen.dataset.help = locale.help[helpPage][0]; else delete screen.dataset.help;
    screen.dataset.qubits = summary.shares.map(share => share === 0.5 ? '?' : share).join('') + (quantumWorld.carried >= 0 ? 'c' : '');
    screen.dataset.amplitudes = summary.amplitudes ? summary.amplitudes.map(round).join(',') : summary.panel.length ? 'p:' + summary.panel.map(q => round(summary.shares[q])).join(',') : '';
    screen.dataset.groups = summary.groups.join(',');
    screen.dataset.links = shownLinks(quantumWorld).map(pair => pair.join('-')).join(',');
    if (coinAnim) screen.dataset.anim = coinAnim.name; else delete screen.dataset.anim;
    syncControls();
  }
  function switchMode(next) {
    if (draft) return status('Nejdříve dokonči příkaz tlačítkem KONEC.');
    stop(false);
    if (next === 'help') { previousMode = mode === 'help' ? previousMode : mode; helpPage = { work: 0, learn: 1, city: 2, quantum: 5 }[previousMode]; }
    if ((mode === 'city' || (mode === 'help' && previousMode === 'city')) && next !== 'help') {
      if (world.cells[C.index(cursor.x, cursor.y)] !== C.WALL) { world.x = cursor.x; world.y = cursor.y; }
    }
    // KVANT and PRÁCE choose the city; UČENÍ, MĚSTO and POMOC stay in the current one.
    if (next === 'quantum') quantumContext = true;
    if (next === 'work') quantumContext = false;
    world = quantumContext ? quantumWorld : classicWorld;
    if (!quantumContext && cityTool === 'qubit_tool') cityTool = 'wall_tool';   // the classic city has no qubits
    if (next === 'city' && mode !== 'help') cursor = { x: world.x, y: world.y };
    mode = next; dictionaryAction = ''; viewScroll = 0; debugAt = null;
    status(next === 'learn' ? 'Který příkaz se mám naučit (nebo vypsat)' : next === 'city' ? 'Zadej zdi a značky' : 'Zadej známý příkaz');
    persist(); if (next === 'city' || next === 'help') screen.focus(); else input.focus();
  }
  function toggleTurbo() { turbo = !turbo; persist(); render(); }
  function toggleDebug() { debug = !debug; persist(); if (execution || messageError) render(); else status(debug ? 'Ladění zapnuto.' : 'Ladění vypnuto.'); }
  function toggleArchive() { archive = !archive; persist(); status(archive ? 'Archiv zapnutý. Změny se zaznamenají.' : 'Archiv vypnutý.'); }
  function voiceUsable() {
    if (voiceReady === null) voiceReady = Boolean(window.speechSynthesis && window.speechSynthesis.getVoices().length);
    return voiceReady;
  }
  function speak(text) {
    // Talks through the Web Speech API when the sound flag is on; degrades to a
    // no-op when voices or the API are unavailable (file:// needs no network).
    if (!sound || !text || !window.speechSynthesis) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const picked = voiceFor();
      const utterance = new SpeechSynthesisUtterance(text);
      if (picked) utterance.voice = picked;
      utterance.lang = lang === 'cz' ? 'cs-CZ' : 'en-US';
      synth.speak(utterance);
    } catch { /* Voice is optional. */ }
  }
  function voiceFor() {
    if (!window.speechSynthesis) return null;
    if (!voice) voice = window.speechSynthesis.getVoices().find(item => item.lang.toLowerCase().startsWith(lang === 'cz' ? 'cs' : 'en')) || null;
    return voice;
  }
  function speechReport() {
    if (!window.speechSynthesis) return tr('Syntéza řeči v prohlížeči chybí.');
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return tr('Žádné hlasy v prohlížeči. Nainstalujte hlas v nastavení operačního systému.');
    const matching = voiceFor();
    if (!matching) return `${tr(`Hlas pro jazyk ${lang === 'cz' ? 'cs' : 'en'} chybí.`)} ${tr(`Dostupné hlasy: ${voices.length}`)}`;
    return `${tr(`Dostupné hlasy: ${voices.length}`)} · ${matching.name} (${matching.lang})`;
  }
  function speechLine() {
    const element = $('speech-state');
    if (element) element.textContent = speechReport();
  }
  function speakSample() {
    // Diagnostics: speaks a sample regardless of the sound flag and reports what
    // the browser actually provides (Brave ships no voices by default).
    speechLine();
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const voices = synth.getVoices();
    if (!voices.length) return;
    const utterance = new SpeechSynthesisUtterance(tr('Zvuk Karla 97 funguje.'));
    const picked = voiceFor() || voices[0];
    if (picked) utterance.voice = picked;
    utterance.lang = lang === 'cz' ? 'cs-CZ' : 'en-US';
    synth.speak(utterance);
  }
  function beep() {
    // Classic robot tick from the DOS original. Where speech is available the
    // voice carries the feedback, so the beeper stays the no-voice fallback only.
    if (!sound || voiceUsable()) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      oscillator.type = 'square'; oscillator.frequency.value = 660; gain.gain.value = .018;
      oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + .035);
    } catch { /* Audio is optional. */ }
  }
  function toggleSound() {
    sound = !sound; persist();
    if (!sound && window.speechSynthesis) speechSynthesis.cancel();
    status(sound ? 'Zvuk zapnutý.' : 'Zvuk vypnutý.');
  }
  function stop(announce = true) {
    const wasRunning = Boolean(execution); execution = null; playing = false; runToken++; sayName = '';
    clearTimeout(animTimer); animPose = null; stopCoinAnim();
    if (wasRunning) { persist(); input.focus(); if (announce) status('Přerušeno klávesou Esc.'); else render(); }
  }
  function startStepAnim() {
    // One intermediate walking frame between the old and the new cell, shown for
    // roughly a third of the per-step pacing; the pose differs per direction
    // (2 = north, 3 = south, 1 = sideways). Fast runs (turbo, Shift) skip it.
    if (turbo || keys.shift) return;
    const [dx, dy] = C.DIRECTIONS[world.direction];
    const pose = dy < 0 ? 'robot_animation_2' : dy > 0 ? 'robot_animation_3' : 'robot_animation_1';
    const half = Math.min(150, (Number($('speed')?.value) || 300) * 0.35);
    animPose = { dx, dy, pose, mid: performance.now() + half };
    clearTimeout(animTimer);
    animTimer = setTimeout(() => { animPose = null; render(); }, half * 2);
  }
  function startExecution(name) {
    if (draft) return acceptDraft(name);
    const home = quantumContext ? 'quantum' : 'work';
    if (mode !== home) switchMode(home);
    stop(false); selected = BASIC.includes(name) ? selected : name;
    execution = C.execute(world, commands, name, keys); view = 'source'; sayName = tw(name); debugAt = null;
  }
  async function animate(token) {
    let lastPrimitive = performance.now();
    while (execution && playing && token === runToken) {
      const until = performance.now() + 8;
      try {
        do {
          const result = execution.next();
          // The command name is spoken only after the generator accepts it, so an
          // invalid command is announced by its error message alone.
          if (sayName) { speak(sayName); sayName = ''; }
          if (result.done) { execution = null; debugAt = null; playing = false; persist(); status('Zadej známý příkaz'); input.focus(); return; }
          debugAt = result.value.at;
          if (result.value.type === 'primitive') {
            lastPrimitive = performance.now(); beep();
            if (result.value.name === 'KROK') startStepAnim();
            else if (C.QUANTUM_PRIMITIVES.includes(result.value.name)) quantumStep(result.value.name);
            render();
            if (!turbo && !keys.shift) break;
          } else if (result.value.condition === 'ZNACKA' && world.quantum && Q.qubitAt(world, C.index(world.x, world.y)) >= 0) {
            // ZNACKA on a qubit measures it exactly as ZMER does: the same picture and pacing.
            lastPrimitive = performance.now(); quantumStep('ZMER'); render();
            if (!turbo && !keys.shift) break;
          }
        } while (performance.now() < until);
      } catch (error) { debugAt = error.at ?? null; stop(false); speak(tr(error.message)); status(error.message, true); return; }
      const delay = turbo || keys.shift ? 0 : Math.max(0, (Number($('speed')?.value) || 300) - (performance.now() - lastPrimitive));
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  function run(name) {
    if (execution) return;
    // The same names as C.execute resolves against, so a shortcut means one thing in both
    // (in a quantum city P. is POLOZ or PROVAZ, so it is ambiguous).
    name = C.resolve(name, [...C.PRIMITIVES, ...(world.quantum ? C.QUANTUM_PRIMITIVES : []), ...commands.map(c => c.name)]);
    startExecution(name); if (!execution) return;
    playing = true; status(`Provádím ${tw(name)}`); animate(runToken);
  }
  function askFinish() {
    // KONEC finishes the work: leave fullscreen along with it, and do not re-force it later.
    $('exit-dialog').showModal();
    enteredFullscreen = true;
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { /* Leaving is best effort. */ });
  }
  function togglePlay() {
    if (playing) { playing = false; runToken++; render(); return; }
    if (draft || mode === 'city') return;
    guarded(() => {
      if (!execution) startExecution(input.value.trim() || selected || 'KROK');
      if (execution) { playing = true; render(); animate(runToken); }
    });
  }
  function beginDraft(name) {
    name = C.validName(name);
    draft = { name, actions: [], pending: null }; selected = name; dictionaryAction = ''; view = 'source';
    status('Zadej známý příkaz'); input.value = ''; input.focus();
  }
  function finishDraft() {
    const candidate = { name: draft.name, body: draftState().body };
    const next = [...commands.filter(command => command.name !== candidate.name), candidate];
    checkDictionary(next);
    if (archive) archiveEntries.push(C.formatCommand(candidate));
    commands = next; selected = candidate.name; draft = null; persist(); status('Příkaz je naučený.');
  }
  function acceptDraft(raw) {
    // The quantum words are offered only when UČENÍ was entered from KVANT.
    const primitives = quantumContext ? BASIC : C.PRIMITIVES, conditions = [...Object.keys(C.CONDITIONS), ...(quantumContext ? C.QUANTUM_CONDITIONS : [])];
    const name = C.resolve(raw, [...primitives, ...conditions, ...commands.map(c => c.name), draft.name, 'KDYZ', 'DOKUD', 'OPAKUJ', 'JE', 'NENI', 'KONEC', 'CHYBA']);
    if (name === 'CHYBA') {
      if (draft.pending) draft.pending = null; else draft.actions.pop();
      status('Zadej známý příkaz'); return;
    }
    if (draft.pending) {
      const pending = draft.pending;
      if (pending.kind === 'repeat') {
        const count = Number(name);
        if (!Number.isInteger(count) || count < 1 || count > 255) throw new C.KarelError('Kolikrát? Zadej číslo 1 až 255.');
        draft.actions.push({ type: 'open', node: { type: 'repeat', count } }); draft.pending = null; status('Zadej známý příkaz'); return;
      }
      if (['JE', 'NENI'].includes(name)) { pending.negated = name === 'NENI'; pending.stage = 'condition'; status('Která podmínka?'); return; }
      if (pending.stage !== 'condition' || !conditions.includes(name)) throw new C.KarelError(pending.stage === 'condition' ? 'Která podmínka?' : 'Zvol JE nebo NENI.');
      draft.actions.push({ type: 'open', node: { type: pending.kind, condition: name, negated: pending.negated } });
      draft.pending = null; status('Zadej známý příkaz'); return;
    }
    if (name === 'KONEC' || name === 'JINAK') {
      const state = draftState();
      if (state.stack.length === 1) { if (name === 'JINAK') throw new C.KarelError('JINAK patří k podmínce KDYZ.'); finishDraft(); }
      else { draft.actions.push({ type: 'end' }); status('Zadej známý příkaz'); }
    } else if (['KDYZ', 'DOKUD', 'OPAKUJ'].includes(name)) {
      draft.pending = { kind: { KDYZ: 'if', DOKUD: 'while', OPAKUJ: 'repeat' }[name], stage: 'polarity', negated: false };
      status(name === 'OPAKUJ' ? 'Kolikrát? (1 až 255)' : 'Zvol JE nebo NENI.');
    } else {
      if (![...primitives, ...commands.map(c => c.name), draft.name].includes(name)) throw new C.KarelError(`Neznámý příkaz: ${name}`);
      draft.actions.push({ type: 'call', name }); status('Zadej známý příkaz');
    }
  }
  function chooseAction(action) {
    dictionaryAction = action; status(action === 'edit' ? 'Který příkaz mám opravit?' : action === 'flowchart' ? 'Který příkaz mám nakreslit?' : 'Který příkaz mám smazat?');
  }
  function selectCommand(name) {
    if (execution) return;
    if (draft) return acceptDraft(name);
    selected = name; viewScroll = 0;
    if (mode === 'work' || mode === 'quantum') run(name);
    else if (mode === 'learn') {
      if (dictionaryAction === 'delete') {
        const dependent = commands.find(c => c.name !== name && C.references(c.body).has(name));
        if (dependent) throw new C.KarelError(`Nelze smazat. Používá jej ${tw(dependent.name)}.`);
        commands = commands.filter(c => c.name !== name); selected = ''; dictionaryAction = ''; persist(); status('Příkaz smazán.');
      } else if (dictionaryAction === 'edit') { dictionaryAction = ''; openEditor(name); }
      else { view = dictionaryAction === 'flowchart' ? 'flowchart' : 'source'; render(); }
    } else render();
  }
  function submitCommand(raw) {
    raw = tc(raw.trim()); if (!raw) return;
    if (execution) return;
    if (draft) {
      for (const word of C.normalize(raw).split(/\s+/)) { if (word !== 'KRAT') { if (!draft) throw new C.KarelError('Příkaz už je dokončený.'); acceptDraft(word); } }
      return;
    }
    // QUBIT and KVANT are never commands, and the quantum primitives are words only in the KVANT
    // context, so outside it a dot shortcut such as R. still means the pupil's ROH.
    const words = C.RESERVED.filter(word => (!C.QUANTUM_PRIMITIVES.includes(word) || quantumContext) && !C.QUANTUM_CONDITIONS.includes(word) && word !== 'KVANT');
    const name = C.resolve(raw, [...words, ...commands.map(c => c.name)]);
    if (name === 'ULOZ') return openSave();
    if (name === 'NACTI' || name === 'PRIPOJ') return openFile(name === 'PRIPOJ');
    if (name === 'TURBO') return toggleTurbo();
    if (name === 'LADENI') return toggleDebug();
    if (name === 'ZVUK') { toggleSound(); return; }
    if (mode === 'learn') {
      if (name === 'OPRAV') return chooseAction('edit');
      if (name === 'KOPENOGRAM') return chooseAction('flowchart');
      if (name === 'CHYBA') return chooseAction('delete');
      if (name === 'ARCHIV') return toggleArchive();
      if (commands.some(command => command.name === name)) return selectCommand(name);
      return beginDraft(name);
    }
    if (name === 'KONEC') { askFinish(); return; }
    run(name);
  }
  function paintCell(x, y, erase = false, setValue = null) {
    if (mode !== 'city') return;
    if (world.quantum) return paintQuantumCell(x, y, erase, setValue);
    cursor = { x, y }; const at = C.index(x, y), value = world.cells[at];
    if (setValue !== null) world.cells[at] = setValue;
    else if (erase || cityTool === 'erase_tool') world.cells[at] = 0;
    else if (cityTool === 'wall_tool') world.cells[at] = C.WALL;
    else if (cityTool === 'put' && value !== C.WALL) world.cells[at] = Math.min(9, value + 1);
    else if (cityTool === 'pick' && value !== C.WALL) world.cells[at] = Math.max(0, value - 1);
    panelKeep = null;   // a city change ends what the state panel keeps
    persist(); render();
  }
  // The quantum city editor. The text format holds one character per cell, so a cell is a
  // wall, markers, a house (Q, P), a resonator (R), a gate zone (Z) or free. Markers go on free
  // cells only; a house clears the markers under it; a wall replaces a house, markers or a free
  // cell; SMAŽ clears walls, markers and houses. The resonator and gate-zone ground cannot be
  // built over (nothing could bring it back), so a wall or a house there is refused. Every
  // edit makes a new layout and resets the qubits: each coin home at 0.
  function paintQuantumCell(x, y, erase, setValue) {
    cursor = { x, y };
    const { arch } = world, at = C.index(x, y), value = world.cells[at], kind = arch.kinds[at];
    const cells = world.cells.slice(), kinds = arch.kinds.slice(), house = 'QP'.includes(kind), ground = 'RZ'.includes(kind);
    const noMarker = house ? 'Na qubit značku položit nemohu.' : 'Na rezonátor ani zónu hradel značku položit nemohu.';
    const noBuilding = 'Rezonátor ani zónu hradel přestavět nemohu.';
    if (setValue !== null) {
      if (setValue > 0 && value !== C.WALL && kind !== '.') return status(noMarker);
      cells[at] = setValue;
    } else if (erase || cityTool === 'erase_tool') { cells[at] = 0; if (house) kinds[at] = '.'; }
    else if (cityTool === 'wall_tool') { if (ground) return status(noBuilding); cells[at] = C.WALL; kinds[at] = '.'; }
    else if (cityTool === 'put' && value !== C.WALL) {
      if (kind !== '.') return status(noMarker);
      cells[at] = Math.min(9, value + 1);
    } else if (cityTool === 'pick' && value !== C.WALL) cells[at] = Math.max(0, value - 1);
    else if (cityTool === 'qubit_tool' && value !== C.WALL) {
      if (ground) return status(noBuilding);
      kinds[at] = house ? '.' : 'Q'; if (!house) cells[at] = 0;
    }
    else return render();
    replaceQuantumLayout({ ...arch, kinds, cells: cells.map((cell, n) => kinds[n] === '.' ? cell : 0) }, cells);
  }
  // A new quantum city from an edited, loaded or new layout. Karel keeps his place when he
  // can; live markers the text cannot hold (on Z cells) are kept through liveCells.
  function replaceQuantumLayout(layout, liveCells = null, pose = null) {
    const free = n => layout.cells[n] !== C.WALL;
    let start = layout.start;
    if (!free(C.index(start.x, start.y))) {
      const here = C.index(world.x, world.y), first = layout.cells.findIndex((_, n) => free(n));
      const at = free(here) ? here : first;
      if (at < 0) return render();   // Karel needs one free cell: the last one stays free
      start = { x: Math.floor(at / 12), y: at % 12, direction: start.direction };
    }
    // Through the text format, so homes, links and every check are exactly those of a loaded file.
    const arch = Q.parseArchitecture(Q.formatArchitecture({ ...layout, start }));
    const next = Q.createCity(arch);
    if (liveCells) next.cells = liveCells.map((cell, n) => QUBIT_KINDS.includes(arch.kinds[n]) ? 0 : cell);
    const keep = pose || { x: world.x, y: world.y, direction: world.direction };
    if (next.cells[C.index(keep.x, keep.y)] !== C.WALL) Object.assign(next, keep);
    stopCoinAnim(); stateScroll = 0; panelKeep = null;
    quantumWorld = next; if (quantumContext) world = next;
    persist(); render();
  }
  // A layout without qubits: walls and markers only, Karel at the classic start A12 facing east.
  function plainLayout(name, cells) {
    return { name, description: '', links: 'SOUSEDE', moving: 'NE', cells, kinds: Array(120).fill('.'), pairs: [], homes: [], start: { x: 0, y: 11, direction: 0 } };
  }
  // Outside MĚSTO a text file is a dictionary unless it opens like an architecture: a ';'
  // comment or one of its settings (a dictionary opens with PRIKAZ or a # comment).
  function looksLikeArchitecture(text) {
    const first = String(text).split('\n').map(line => line.trim()).find(Boolean) || '';
    return first.startsWith(';') || ['NAZEV', 'POPIS', 'SPOJENI', 'PRESOUVANI', 'KAREL', 'SPOJ', 'MAPA'].includes(C.normalize(first.split(':')[0]));
  }
  function newCity() {
    // From KVANT the quantum city starts empty: no houses, no walls.
    if (quantumContext) {
      replaceQuantumLayout(plainLayout('MESTO', Array(120).fill(0)), null, { x: 0, y: 11, direction: 0 });
      cursor = { x: world.x, y: world.y }; status('Zadej zdi a značky'); return;
    }
    useWorld(C.createWorld()); cursor = { x: world.x, y: world.y }; persist(); status('Zadej zdi a značky');
  }
  // NULUJ: every coin back home at 0; Karel stays where he is.
  function resetQuantum() {
    stopCoinAnim(); Q.resetCity(quantumWorld); stateScroll = 0; panelKeep = null; persist(); status('Všechny qubity jsou na 0.');
  }
  function openArchitectures() {
    if (execution || draft) return;
    const list = $('architecture-list');
    list.textContent = '';
    for (const name of A.ORDER) {
      const item = document.createElement('button'), title = document.createElement('strong'), about = document.createElement('span');
      item.type = 'button'; item.dataset.arch = name;
      if (name === quantumWorld.arch.name) item.setAttribute('aria-current', 'true');
      title.textContent = name; about.textContent = tr(Q.parseArchitecture(A[name]).description);
      item.append(title, about);
      item.addEventListener('click', () => guarded(() => chooseArchitecture(name)));
      list.appendChild(item);
    }
    $('architecture-dialog').showModal();
    (list.querySelector('[aria-current]') || list.firstChild).focus();
  }
  function chooseArchitecture(name) {
    $('architecture-dialog').close();
    stopCoinAnim(); quantumWorld = Q.createCity(Q.parseArchitecture(A[name])); stateScroll = 0; panelKeep = null;
    if (quantumContext) world = quantumWorld;
    if (mode === 'city') cursor = { x: world.x, y: world.y };
    persist(); status(`Vybraný počítač: ${name}`);
  }
  function openFile(append) {
    if (execution || draft) return;
    appendImport = append; $('file-input').value = ''; $('file-input').click();
  }
  function openSave() {
    if (execution || draft) return;
    // A quantum city is written as architecture text, never as MES.
    const city = mode === 'city' || (mode === 'help' && previousMode === 'city');
    // A dictionary with quantum commands cannot be KAR: the default is the whole dictionary as
    // source text (saveKind 'source'); a KAR of only the classic commands is the second choice.
    const reaching = city ? new Set() : C.quantumCommands(commands);
    const quantum = commands.filter(command => reaching.has(command.name)).map(command => command.name);
    saveKind = city ? (quantumContext ? 'txt' : 'mes') : quantum.length ? 'source' : 'kar';
    $('save-title').textContent = locale.gui[city ? 'saveCityTitle' : 'saveDictionaryTitle'];
    $('save-description').textContent = locale.gui[saveKind === 'txt' ? 'saveArchitectureDescription' : 'saveDescription'];
    $('save-description').hidden = saveKind === 'source';
    $('save-quantum-note').textContent = locale.gui.saveQuantumNote.replace('{0}', quantum.join(', '));
    $('save-quantum-note').hidden = $('save-text').hidden = $('save-kar-classic').hidden = saveKind !== 'source';
    $('save-download').hidden = saveKind === 'source';
    $('save-kar-classic').disabled = quantum.length === commands.length;
    $('save-name').value = saveKind === 'txt' ? `MESTO-${quantumWorld.arch.name}.TXT` : saveKind === 'mes' ? 'MESTO.MES' : saveKind === 'source' ? 'PRIKAZY.TXT' : 'SLOVNIK.KAR';
    $('save-dialog').showModal(); $('save-name').focus();
  }
  // The name typed in the save dialog with the given extension (PRIKAZY.TXT -> PRIKAZY.KAR).
  function saveName(extension) {
    const name = $('save-name').value.trim().replace(/[\\/:*?"<>|]/g, '_') || 'PRIKAZY';
    return name.toLowerCase().endsWith('.' + extension) ? name : name.replace(/\.[a-z0-9]{1,4}$/i, '') + '.' + extension.toUpperCase();
  }
  function downloadArchive() {
    if (archive && archiveEntries.length) download(archiveEntries.join('\n\n'), 'ARCHIV.TXT', 'text/plain;charset=utf-8');
  }
  function download(bytes, filename, mime = 'application/octet-stream') {
    const link = document.createElement('a'), url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function openEditor(name = '') {
    if (execution) return;
    let contents = C.formatSource(commands);
    if (draft) {
      const state = draftState();
      contents = C.formatSource([...commands, { name: draft.name, body: state.body }]);
    }
    if (!contents.trim()) contents = 'PRIKAZ CTVERec ZNAMENA\n  OPAKUJ 4 KRAT\n    KROK\n    VLEVOVBOK\n  KONEC\nKONEC\n'.toUpperCase();
    const displayed = translateSource(contents);
    $('source-editor').value = displayed; $('editor-error').textContent = '';
    $('editor-dialog').showModal(); $('source-editor').focus();
    if (name) { const at = displayed.indexOf(`${tw('PRIKAZ')} ${tw(name)} `); if (at >= 0) $('source-editor').setSelectionRange(at, at); }
  }
  function useExamples() {
    stop(false); draft = null;
    quantumContext = false; world = classicWorld = C.createWorld(); world.cells = C.decodeMes(O.mes); commands = C.decodeKar(O.kar);
    selected = 'SBIREJ'; scroll = 0; cursor = { x: 0, y: 11 }; mode = 'work'; dictionaryAction = '';
    persist(); status('Původní ukázka načtena. Zkus SBIREJ.');
  }
  function resize() {
    const margin = document.fullscreenElement ? 0 : 24;
    const scale = Math.min((window.innerWidth - margin * 2) / 640, (window.innerHeight - margin * 2) / 480);
    screen.style.transform = `scale(${scale})`;
    $('screen-wrap').style.width = `${640 * scale}px`;
    $('screen-wrap').style.height = `${480 * scale}px`;
  }
  function point(event) {
    const rectangle = screen.getBoundingClientRect();
    return [(event.clientX - rectangle.left) * 640 / rectangle.width, (event.clientY - rectangle.top) * 480 / rectangle.height];
  }
  function paintEvent(event) {
    const [x, y] = point(event);
    if (x < 14 || x >= 314 || y < 14 || y >= 422) return;
    const cellX = Math.floor((x - 14) / 30), cellY = Math.floor((y - 14) / 34), key = `${cellX}:${cellY}`;
    if (pointerCell === key) return;
    pointerCell = key; paintCell(cellX, cellY, event.buttons === 2 || event.button === 2);
  }
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); const value = input.value; input.value = ''; guarded(() => submitCommand(value)); }
  });
  document.addEventListener('pointerup', () => { pressed = ''; drawing = false; pointerCell = ''; render(); });
  canvas.addEventListener('pointerdown', event => {
    if (mode !== 'city') { if (mode === 'work' || mode === 'learn' || mode === 'quantum') input.focus(); return; }
    screen.focus(); drawing = true; pointerCell = ''; canvas.setPointerCapture(event.pointerId); paintEvent(event);
  });
  canvas.addEventListener('pointermove', event => { if (drawing) paintEvent(event); });
  canvas.addEventListener('contextmenu', event => { if (mode === 'city') event.preventDefault(); });
  screen.addEventListener('wheel', event => {
    const [x, y] = point(event); event.preventDefault();
    if (x >= 506 && mode === 'quantum' && y >= 220) stateScroll = Math.max(0, stateScroll + Math.sign(event.deltaY) * 3);
    else if (x >= 506) scroll += Math.sign(event.deltaY) * 3;
    else if (mode === 'learn') viewScroll = Math.max(0, viewScroll + Math.sign(event.deltaY) * (view === 'flowchart' ? 36 : 3));
    else if (mode === 'help') helpPage = (helpPage + Math.sign(event.deltaY) + locale.help.length) % locale.help.length;
    render();
  }, { passive: false });
  screen.addEventListener('keydown', event => {
    keys.control = event.ctrlKey; keys.shift = event.shiftKey;
    if (event.key === 'Enter' && event.target === input) return;
    if (event.key === ' ' && event.target.classList.contains('screen-control')) return;
    if (/^F[1-5]$/.test(event.key)) { event.preventDefault(); switchMode(TABS[Number(event.key[1]) - 1]); return; }
    if (event.key === 'F6') { event.preventDefault(); openSave(); return; }
    if (event.key === 'F7') { event.preventDefault(); openFile(event.ctrlKey); return; }
    if (event.key === 'F8') { event.preventDefault(); toggleTurbo(); return; }
    if (event.key === 'F9') { event.preventDefault(); toggleSound(); return; }
    if (event.key === 'F10') { event.preventDefault(); toggleDebug(); return; }
    if (event.key === 'Escape') { event.preventDefault(); if (execution) stop(); else if (draft?.pending) { draft.pending = null; status('Zadej známý příkaz'); } else input.value = ''; return; }
    if (event.key === ' ' && event.target !== input && !event.target.classList.contains('screen-control')) { event.preventDefault(); if (mode !== 'city') togglePlay(); return; }
    if (mode === 'help' && ['PageUp','PageDown'].includes(event.key)) { event.preventDefault(); helpPage = (helpPage + (event.key === 'PageDown' ? 1 : -1) + locale.help.length) % locale.help.length; render(); return; }
    if (mode === 'city') {
      const offsets = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
      if (offsets[event.key]) {
        event.preventDefault(); const [dx,dy] = offsets[event.key]; cursor.x = Math.max(0, Math.min(9, cursor.x + dx)); cursor.y = Math.max(0, Math.min(11, cursor.y + dy)); render();
      } else if (/^[0-9]$/.test(event.key)) { event.preventDefault(); paintCell(cursor.x, cursor.y, false, Number(event.key)); }
      else if (/^[zxp un]$/i.test(event.key) || (world.quantum && /^q$/i.test(event.key))) {
        event.preventDefault(); const name = event.key.toUpperCase();
        if (name === 'N') newCity();
        else if (name !== ' ') { cityTool = { Z: 'wall_tool', X: 'erase_tool', P: 'put', U: 'pick', Q: 'qubit_tool' }[name]; paintCell(cursor.x, cursor.y); }
      }
      return;
    }
  });
  document.addEventListener('keydown', event => {
    keys.control = event.ctrlKey; keys.shift = event.shiftKey;
    if (event.key === 'Escape' && execution) stop();
    // Every printable keystroke lands in the command input, whatever has focus.
    if (mode !== 'city' && event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.altKey && !event.metaKey
        && event.target instanceof Element && !event.target.closest('input, textarea, dialog')) {
      event.preventDefault(); input.focus(); input.value += event.key;
    }
    if (event.key === 'F5' && !screen.contains(event.target) && !document.querySelector('dialog[open]')) guarded(() => switchMode('quantum'));
  });
  // F5 is the KVANT key: it never reloads the page, wherever the focus is.
  window.addEventListener('keydown', event => { if (event.key === 'F5') event.preventDefault(); }, true);
  document.addEventListener('keyup', event => { keys.control = event.ctrlKey; keys.shift = event.shiftKey; });
  window.addEventListener('blur', () => { keys.control = false; keys.shift = false; });
  function refocusApp() { const target = mode === 'city' || mode === 'help' || execution ? screen : input; target.focus(); }
  function showInfo(show) { infoPanel.hidden = !show; infoButton.setAttribute('aria-expanded', String(show)); if (show) speechLine(); }
  function hideInfo(refocus = true) { if (infoPanel.hidden) return; showInfo(false); if (refocus) refocusApp(); }
  let enteredFullscreen = false;
  function tryFullscreen() {
    if (enteredFullscreen || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    document.documentElement.requestFullscreen().then(() => { enteredFullscreen = true; }).catch(() => { /* The next user gesture makes the attempt succeed. */ });
  }
  document.addEventListener('pointerdown', event => {
    tryFullscreen();
    if (!infoPanel.hidden && !infoPanel.contains(event.target) && event.target !== infoButton) hideInfo();
  }, true);
  document.addEventListener('keydown', event => {
    tryFullscreen();
    if (infoPanel.hidden) return;
    const inside = infoPanel.contains(event.target);
    if (event.key === 'Escape' || (!inside && event.key !== 'Enter' && event.key !== ' ')) { if (!inside) event.stopPropagation(); hideInfo(); }
  }, true);
  infoButton.addEventListener('click', () => showInfo(infoPanel.hidden));
  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', () => { resize(); refocusApp(); });
  $('sample-button').onclick = () => { guarded(useExamples); hideInfo(); };
  $('archive-export').onclick = () => { download(archiveEntries.join('\n\n'), 'ARCHIV.TXT', 'text/plain;charset=utf-8'); hideInfo(); };
  $('speech-test').onclick = () => speakSample();
  $('reset-button').onclick = () => { stop(false); draft = null; commands = []; quantumContext = false; world = classicWorld = C.createWorld(); quantumWorld = defaultQuantumWorld(); selected = ''; mode = 'work'; cursor = { x: 0, y: 11 }; persist(); status('Nová práce.'); hideInfo(); };
  document.querySelectorAll('[data-close]').forEach(button => button.onclick = () => $(button.dataset.close).close());
  $('architecture-dialog').addEventListener('close', () => input.focus());
  $('editor-form').addEventListener('submit', event => {
    event.preventDefault();
    try {
      const parsed = C.parseSource(tc($('source-editor').value)); checkDictionary(parsed);
      if (archive) archiveEntries.push(C.formatSource(parsed));
      commands = parsed; draft = null; selected = commands[0]?.name || ''; persist(); $('editor-dialog').close(); switchMode('learn');
      status(quantumContext ? 'Příkazy uloženy. Přepni do režimu KVANT.' : 'Příkazy uloženy. Přepni do PRÁCE.');
    } catch (error) { $('editor-error').textContent = tr(error.message); }
  });
  $('export-source').onclick = () => download($('source-editor').value, 'PRIKAZY.TXT', 'text/plain;charset=utf-8');
  $('save-form').addEventListener('submit', event => {
    event.preventDefault(); guarded(() => {
      if (saveKind === 'source') {
        download(C.formatSource(commands), saveName('txt'), 'text/plain;charset=utf-8'); $('save-dialog').close(); status('Soubor stažen.');
        return downloadArchive();
      }
      const bytes = saveKind === 'txt' ? Q.formatArchitecture(quantumLayout()) : saveKind === 'mes' ? C.encodeMes(world) : C.encodeKar(commands);
      let filename = $('save-name').value.trim().replace(/[\\/:*?"<>|]/g, '_');
      if (!filename.toLowerCase().endsWith('.' + saveKind)) filename += '.' + saveKind.toUpperCase();
      download(bytes, filename, saveKind === 'txt' ? 'text/plain;charset=utf-8' : undefined); $('save-dialog').close(); status('Soubor stažen.');
      if (saveKind === 'kar') downloadArchive();
    });
  });
  // The form's one submit button stays hidden for a quantum dictionary; Enter and this button
  // both submit, and saveKind 'source' downloads the whole dictionary as text.
  $('save-text').onclick = () => $('save-form').requestSubmit();
  // The DOS-compatible part of a quantum dictionary: every command that reaches no quantum word.
  $('save-kar-classic').onclick = () => guarded(() => {
    const quantum = C.quantumCommands(commands), left = commands.filter(command => quantum.has(command.name)).map(command => command.name);
    download(C.encodeKar(commands.filter(command => !quantum.has(command.name))), saveName('kar')); $('save-dialog').close();
    status(`Soubor stažen bez kvantových příkazů: ${left.join(', ')}.`);
    downloadArchive();
  });
  $('file-input').addEventListener('change', async event => {
    const file = event.target.files[0]; if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw new C.KarelError('Soubor je příliš velký.');
      const cityMode = mode === 'city' || (mode === 'help' && previousMode === 'city');
      if (quantumContext && /\.mes$/i.test(file.name)) {
        // A classic city becomes a quantum layout without qubits; the classic city is untouched.
        const cells = C.decodeMes(await file.arrayBuffer());
        replaceQuantumLayout(plainLayout(C.normalize(file.name.replace(/\.mes$/i, '')) || 'MESTO', cells), null, { x: 0, y: 11, direction: 0 });
        cursor = { x: world.x, y: world.y }; mode = 'city';
      } else if (quantumContext && !/\.(kar|json)$/i.test(file.name) && (cityMode || looksLikeArchitecture(await file.text()))) {
        // Parsed in full before anything changes: a faulty file leaves the city as it was.
        const arch = Q.parseArchitecture(await file.text());
        replaceQuantumLayout(arch, null, arch.start);
        if (cityMode) cursor = { x: world.x, y: world.y };
      } else if (/\.mes$/i.test(file.name)) {
        const cells = C.decodeMes(await file.arrayBuffer()); world.cells = cells; panelKeep = null;
        if (world.cells[C.index(world.x, world.y)] === C.WALL) {
          const free = cells.findIndex(cell => cell !== C.WALL); if (free >= 0) { world.x = Math.floor(free / 12); world.y = free % 12; }
        }
        cursor = { x: world.x, y: world.y }; mode = 'city';
      } else {
        // Commands named like a quantum keyword come back renamed NAME_K, with every call to them.
        let parsed; const renames = [];
        if (/\.kar$/i.test(file.name)) parsed = C.decodeKar(await file.arrayBuffer(), { renames });
        else if (/\.json$/i.test(file.name)) {
          const text = await file.text();
          parsed = storedCommands(() => { const data = JSON.parse(text); return Array.isArray(data) ? data : data.commands; }, renames);
        } else parsed = C.parseSource(await file.text(), { renames });
        const next = appendImport ? [...commands.filter(command => !parsed.some(c => c.name === command.name)), ...parsed] : parsed;
        checkDictionary(next); commands = next; selected = commands[0]?.name || ''; scroll = 0;
        if (renames.length) { persist(); return status(renameNotice(renames)); }
      }
      persist(); status(`Načteno: ${file.name}`);
    } catch (error) { status(error.message, true); }
  });
  try {
    locale = LANGS[lang]; buildLangs(); applyDom();
    document.documentElement.lang = lang === 'cz' ? 'cs' : lang;
    document.title = locale.gui.title;
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = () => { voice = null; voiceReady = null; speechLine(); };
    const [notice, damaged] = restore(); await loadImages(); resize(); status(notice, damaged); input.focus(); tryFullscreen();
  } catch (error) { $('accessible-status').textContent = tr(`Grafiku se nepodařilo načíst: ${tr(error.message)}`); }
})();
