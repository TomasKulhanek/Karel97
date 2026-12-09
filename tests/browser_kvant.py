#!/usr/bin/env python3
"""End-to-end checks of the KVANT mode in Chrome, opening index.html directly as a file.

Requires: pip install playwright pillow
Uses CHROME_PATH, or /usr/bin/google-chrome; no test server or npm packages.
"""
import io
import json
import os
import re
import time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'artifacts'
OUTPUT.mkdir(exist_ok=True)
YELLOW = (255, 255, 82)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get('CHROME_PATH', '/usr/bin/google-chrome'),
        headless=True, args=['--no-sandbox'])
    # Canvas pixels are read from screenshots: file:// images taint getImageData.
    page = browser.new_page(viewport={'width': 1100, 'height': 1020}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((ROOT / 'index.html').as_uri())
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    expect(page.locator('.screen-control')).to_have_count(17)
    screen = page.locator('#screen')

    def click(control):
        page.locator(f'[data-id="{control}"]').click()

    def command(value):
        page.locator('#command-input').fill(value)
        page.locator('#command-input').press('Enter')

    def stored(expression):
        page.wait_for_function("() => localStorage.getItem('karel97.web.v1') !== null")
        return page.evaluate("expression => {const s=JSON.parse(localStorage.getItem('karel97.web.v1')); return Function('s', 'return '+expression)(s)}", expression)

    def wait_stored(expression):
        page.wait_for_function("expression => { const s=JSON.parse(localStorage.getItem('karel97.web.v1')); return s && Function('s', 'return '+expression)(s); }", arg=expression)

    def qubits():
        return screen.get_attribute('data-qubits')

    def wait_qubit(position, value):
        page.wait_for_function("([n, v]) => (document.getElementById('screen').dataset.qubits || '')[n] === v", arg=[position, value])

    def cell_pixels(x, y):
        # The canvas is scaled with image-rendering: pixelated, so colours survive exactly.
        shot = Image.open(io.BytesIO(page.locator('#canvas').screenshot())).convert('RGB')
        scale = shot.size[0] / 640
        left, top = 15 + x * 30, 15 + y * 34
        return [shot.getpixel((px, py)) for px in range(round(left * scale), round((left + 29) * scale))
                for py in range(round(top * scale), round((top + 33) * scale))]

    def set_language(code):
        page.locator('#info-button').click()
        page.locator(f'[data-lang="{code}"]').click()
        page.locator('#info-button').click()

    def amplitudes():
        return screen.get_attribute('data-amplitudes')

    def wait_amplitudes(value):
        page.wait_for_function("v => document.getElementById('screen').dataset.amplitudes === v", arg=value)

    def wait_idle():
        expect(page.locator('#command-input')).to_be_enabled()

    def wait_still():
        # The run is over and its coin animation has ended.
        wait_idle()
        page.wait_for_function("() => !document.getElementById('screen').dataset.anim")

    def record_anims():
        # Every coin animation name that appears on #screen[data-anim] from now on.
        page.evaluate("""() => { window.__anims = [];
          new MutationObserver(() => { const a = document.getElementById('screen').dataset.anim; if (a && window.__anims.at(-1) !== a) window.__anims.push(a); })
            .observe(document.getElementById('screen'), { attributes: true, attributeFilter: ['data-anim'] }); }""")

    page.evaluate('window.__marker = 1')
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    assert page.evaluate('window.__marker') == 1   # F5 switched the mode and did not reload
    print('PASS F5 enters KVANT without reloading the page')

    krok = page.locator('[data-id="KROK"]').bounding_box()
    for name in ('OTOC', 'ROZTOC', 'PROVAZ', 'ZMER'):
        expect(page.locator(f'[data-id="{name}"]')).to_be_visible()
        box = page.locator(f'[data-id="{name}"]').bounding_box()
        assert (round(box['width']), round(box['height'])) == (round(krok['width']), round(krok['height'])), (name, box)
    assert qubits() == '0' * 25, qubits()   # 24 houses, then the resonator R
    pixels = cell_pixels(4, 11)   # VLQ: Karel starts on E12, the south end of the avenue
    assert any(b > 200 and r < 150 for r, g, b in pixels), 'no blue Karel pixel'
    assert YELLOW not in pixels, 'a yellow Karel pixel in KVANT'
    print('PASS KVANT buttons, 24 VLQ houses and the resonator R at 0, and a blue Karel')

    # The avenue is one qubit R: the commands on it act on R, and the strip shows its value.
    command('ROZTOC')
    wait_qubit(24, '?')
    wait_amplitudes('0.707,0.707')
    wait_still()
    command('ROZTOC')
    wait_qubit(24, '0')
    wait_still()
    zero = cell_pixels(4, 5)
    command('OTOC')
    wait_qubit(24, '1')
    wait_still()
    assert cell_pixels(4, 5) != zero, 'the strip at E6 looks the same for R = 0 and R = 1'
    command('OTOC')
    wait_qubit(24, '0')
    wait_still()
    print('PASS ROZTOC on the avenue makes R undecided; the strip shows R = 0 and R = 1 apart')

    command('VLEVOVBOK')
    command('KROK')
    command('ROZTOC')
    wait_qubit(22, '?')   # D12 is house 23
    set_language('en')
    command('toss')
    wait_qubit(22, '0')
    expect(page.locator('#accessible-status')).to_have_text('Enter a known command')
    set_language('cz')
    print('PASS ROZTOC makes house 23 undecided; English TOSS undoes it')

    # PROVAZ from house 23 (D12) onto the avenue: the house is the control, R the target.
    command('OTOC')
    wait_qubit(22, '1')
    command('VLEVOVBOK')
    command('VLEVOVBOK')
    command('PROVAZ')
    wait_qubit(24, '1')
    assert qubits()[22] == '1', qubits()
    wait_still()
    command('OTOC')
    command('ROZTOC')
    command('PROVAZ')   # R = 1 xor house 23: a Bell pair of the house and the bus
    wait_amplitudes('0,0.707,0.707,0')   # house 23 is the first digit, R the second
    groups = screen.get_attribute('data-groups').split(',')
    assert len(groups) == 25 and groups[22] == groups[24] != '-1', groups
    wait_still()
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    page.screenshot(path=str(OUTPUT / 'web-kvant.png'), full_page=True)
    print('PASS PROVAZ from house 23 sets R; ROZTOC PROVAZ makes house 23 and R a Bell pair')

    # Teach through the UČENÍ editor, entered from KVANT.
    screen.press('F3')
    command('X')
    click('KROK')
    click('KONEC')
    wait_stored("s.commands.some(c => c.name === 'X')")
    click('edit')
    click('command-X')
    page.locator('#source-editor').fill('PRIKAZ TOC OPAKUJ 20 KRAT VLEVOVBOK KONEC KONEC\nPRIKAZ Q OTOC KONEC')
    page.locator('#editor-form button[type=submit]').click()
    expect(page.locator('#editor-dialog')).not_to_be_visible()
    wait_stored("s.commands.length === 2 && s.commands.some(c => c.name === 'Q')")

    classic = stored('JSON.stringify(s.world)')
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    click('command-TOC')
    expect(page.locator('#accessible-status')).to_have_text('Provádím TOC')
    page.wait_for_timeout(700)
    screen.press('F2')
    expect(screen).to_have_attribute('data-mode', 'work')
    wait_stored("s.lastMode === 'work'")
    assert stored('JSON.stringify(s.world)') == classic
    pose = stored('s.quantumPose')
    assert (pose['x'], pose['y']) == (3, 11), pose
    assert qubits()[22] == qubits()[24] == '?', qubits()   # the Bell pair stays
    assert YELLOW in cell_pixels(0, 11), 'classic Karel is not yellow'
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    wait_stored("s.lastMode === 'quantum'")
    assert stored('s.quantumPose') == pose
    print('PASS F2 mid-run returns to the unchanged yellow classic world; F5 keeps the quantum pose')

    screen.press('F2')
    expect(screen).to_have_attribute('data-mode', 'work')
    wait_stored("s.lastMode === 'work'")   # the debounced save lands before the storage is replaced below
    click('command-Q')
    expect(page.locator('#accessible-status')).to_have_text('Tento příkaz umím jen v kvantovém městě.')
    command('OTOC')
    expect(page.locator('#accessible-status')).to_have_text('Tento příkaz umím jen v kvantovém městě.')
    print('PASS quantum commands are refused in classic PRÁCE')

    # Stored work from before KVANT existed: classic state restores, KVANT opens VLQ.
    page.evaluate("""() => {
      const world = KarelCore.createWorld(); world.x = 2; world.cells[5] = 3;
      localStorage.setItem('karel97.web.v1', JSON.stringify({ version: 1, world,
        commands: [{ name: 'STARY', body: [{ type: 'call', name: 'KROK' }] }] }));
    }""")
    page.reload()
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    expect(screen).to_have_attribute('data-mode', 'work')
    assert page.locator('[data-id="command-STARY"]').count() == 1
    click('KROK')
    wait_stored('s.world.x === 3 && s.world.cells[5] === 3')
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    assert qubits() == '0' * 25, qubits()
    print('PASS pre-KVANT stored work restores; KVANT opens the default VLQ city')

    command('VLEVOVBOK')
    wait_stored('s.quantumPose.direction === 2')
    page.reload()
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    assert stored('s.quantumPose.direction') == 2
    assert qubits() == '0' * 25, qubits()
    print('PASS reload while in KVANT returns to KVANT with the quantum pose')

    # The key classroom experiment on house 23 (D12): ROZTOC, ROZTOC; then OTOC, ROZTOC.
    command('KROK')
    wait_stored('s.quantumPose.x === 3')
    assert amplitudes() == '', amplitudes()
    record_anims()
    command('ROZTOC')
    wait_amplitudes('0.707,0.707')
    page.wait_for_function("() => !document.getElementById('screen').dataset.anim")
    assert page.evaluate('window.__anims') == ['ROZTOC'], page.evaluate('window.__anims')
    wait_idle()
    command('ROZTOC')
    wait_amplitudes('1,0')   # the coin ROZTOC acted on stays in the panel: one bar left
    wait_idle()
    command('OTOC')
    wait_idle()
    command('ROZTOC')
    wait_amplitudes('0.707,-0.707')
    wait_idle()
    page.screenshot(path=str(OUTPUT / 'web-kvant-bars.png'), full_page=True)
    print('PASS amplitudes of house 23: ROZTOC gives two bars up, a second ROZTOC leaves one, OTOC ROZTOC points one down')

    reset = page.locator('[data-id="quantum-reset"]')
    expect(reset).to_have_attribute('aria-label', 'NULUJ')
    assert 'VLQ' in page.locator('[data-id="quantum-machine"]').get_attribute('aria-label')
    origin = screen.bounding_box()
    scale = origin['width'] / 640

    def canvas_box(control):
        box = page.locator(f'[data-id="{control}"]').bounding_box()
        return [round((box['x'] - origin['x']) / scale), round((box['y'] - origin['y']) / scale),
                round(box['width'] / scale), round(box['height'] / scale)]

    down = canvas_box('scroll-down')
    assert down[0] >= 506 and down[1] + down[3] <= 220, down   # the dictionary ends above the state panel
    for box in (canvas_box('quantum-machine'), canvas_box('quantum-reset')):
        assert box[0] >= 506 and box[1] >= 220 and box[0] + box[2] <= 630, box
    print('PASS the state panel header (machine, NULUJ) sits under the shortened dictionary')

    # Teach the commands of the next checks from KVANT.
    screen.press('F3')
    click('edit')
    click('command-STARY')
    page.locator('#source-editor').fill('PRIKAZ STARY KROK KONEC\nPRIKAZ MRAK OPAKUJ 11 KRAT ROZTOC PROVAZ KROK KONEC KONEC\n'
                                        'PRIKAZ BLIK OPAKUJ 200 KRAT OTOC KONEC KONEC\nPRIKAZ ZNAK KDYZ JE ZNACKA OTOC KONEC KONEC\n'
                                        # VLQ: house 1 (D1) and house 24 (F12) entangled through R, which ends at 0.
                                        'PRIKAZ DALEKO OPAKUJ 11 KRAT KROK KONEC VLEVOVBOK KROK ROZTOC VLEVOVBOK VLEVOVBOK PROVAZ '
                                        'KROK VLEVOVBOK VLEVOVBOK VLEVOVBOK OPAKUJ 11 KRAT KROK KONEC VLEVOVBOK PROVAZ '
                                        'KROK VLEVOVBOK VLEVOVBOK PROVAZ KONEC')
    page.locator('#editor-form button[type=submit]').click()
    expect(page.locator('#editor-dialog')).not_to_be_visible()
    wait_stored("s.commands.length === 5")
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')

    # The architecture chooser.
    click('quantum-machine')
    dialog = page.locator('#architecture-dialog')
    expect(dialog).to_be_visible()
    expect(dialog.locator('[data-arch]')).to_have_count(12)
    for name in ('LABORATOR', 'PETKA', 'RADA', 'KRUH', 'VLQ', 'OPRAVA', 'CTVEREC', 'PLAST', 'MRIZKA', 'IONTY', 'DRAHA', 'ATOMY'):
        expect(dialog.locator(f'[data-arch="{name}"]')).to_contain_text(name)
    expect(dialog.locator('[data-arch="LABORATOR"]')).to_contain_text('Tři sousední qubity')
    page.screenshot(path=str(OUTPUT / 'web-kvant-chooser.png'), full_page=True)
    dialog.locator('[data-arch="LABORATOR"]').click()
    expect(dialog).not_to_be_visible()
    page.wait_for_function("() => document.getElementById('screen').dataset.qubits === '000'")
    assert 'LABORATOR' in page.locator('[data-id="quantum-machine"]').get_attribute('aria-label')
    command('ROZTOC')
    wait_idle()
    command('PROVAZ')
    wait_amplitudes('0.707,0,0,0.707')
    groups = screen.get_attribute('data-groups').split(',')
    assert len(groups) == 3 and groups[0] == groups[1] != '-1' and groups[2] == '-1', groups
    wait_idle()
    command('ZMER')
    page.wait_for_function("() => { const q = document.getElementById('screen').dataset.qubits; return q[0] !== '?' && q[0] === q[1]; }")
    page.wait_for_function("() => ['1,0', '0,1'].includes(document.getElementById('screen').dataset.amplitudes)")   # house 1 stays in the panel
    assert screen.get_attribute('data-groups') == '-1,-1,-1', screen.get_attribute('data-groups')
    wait_idle()
    print('PASS LABORATOR from the chooser: ROZTOC PROVAZ gives a Bell pair in one group, ZMER decides both')

    command('ROZTOC')
    wait_idle()
    click('quantum-reset')
    page.wait_for_function("() => document.getElementById('screen').dataset.qubits === '000'")
    wait_amplitudes('')
    print('PASS NULUJ returns every qubit to 0')

    # ZNACKA on a spinning coin measures it like ZMER, with the same flash; ZNAK leaves it at 0.
    command('ROZTOC')
    wait_amplitudes('0.707,0.707')
    wait_idle()
    record_anims()
    click('command-ZNAK')
    page.wait_for_function("() => document.getElementById('screen').dataset.qubits === '000'")
    wait_idle()
    wait_amplitudes('1,0')
    assert page.evaluate('window.__anims')[:1] == ['ZMER'], page.evaluate('window.__anims')
    print('PASS ZNACKA on a spinning coin measures it with the ZMER flash')

    # A long animated run is interrupted by Esc; stop() clears the coin animation.
    click('command-BLIK')
    page.wait_for_function("() => document.getElementById('screen').dataset.anim === 'OTOC'")
    page.keyboard.press('Escape')
    expect(page.locator('#accessible-status')).to_have_text('Přerušeno klávesou Esc.')
    assert screen.get_attribute('data-anim') is None
    print('PASS the OTOC flip animation plays and Esc clears it')

    set_language('en')
    expect(reset).to_have_attribute('aria-label', 'RESET')
    click('quantum-machine')
    expect(dialog.locator('[data-arch="LABORATOR"]')).to_contain_text('Three neighbouring qubits')
    dialog.locator('[data-arch="MRIZKA"]').click()
    expect(dialog).not_to_be_visible()
    set_language('cz')
    page.wait_for_function("() => document.getElementById('screen').dataset.qubits === '0'.repeat(120)")
    print('PASS RESET and the chooser in English; MRIZKA has 120 qubits')

    # The 120-qubit grid in turbo: no coin animations, done in time, probability bars.
    record_anims()
    click('turbo')
    started = time.monotonic()
    command('MRAK')
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz', timeout=5000)
    elapsed = time.monotonic() - started
    assert elapsed < 5, elapsed
    assert amplitudes().startswith('p:'), amplitudes()
    assert amplitudes() == 'p:' + ','.join(['0.5'] * 12), amplitudes()
    assert page.evaluate('window.__anims') == [], page.evaluate('window.__anims')
    page.screenshot(path=str(OUTPUT / 'web-kvant-state.png'), full_page=True)
    click('turbo')
    print(f'PASS MRAK on MRIZKA in turbo: {elapsed:.2f} s, twelve probability bars, no animations')

    # UČENÍ entered from KVANT: three columns, the middle one with the quantum words.
    screen.press('F3')
    expect(screen).to_have_attribute('data-mode', 'learn')
    command('QB')
    for name in ('OTOC', 'ROZTOC', 'PROVAZ', 'ZMER', 'QUBIT'):
        expect(page.locator(f'[data-id="{name}"]')).to_be_visible()

    def assert_disjoint():
        boxes = page.evaluate("""() => Array.from(document.querySelectorAll('.screen-control'), element => {
          const r = element.getBoundingClientRect(); return [element.dataset.id, r.left, r.top, r.right, r.bottom]; })""")
        for i, (a, *ra) in enumerate(boxes):
            for b, *rb in boxes[i + 1:]:
                overlap = min(ra[2], rb[2]) - max(ra[0], rb[0]) > 0.5 and min(ra[3], rb[3]) - max(ra[1], rb[1]) > 0.5
                assert not overlap, (a, ra, b, rb)

    assert_disjoint()
    x_of = {name: canvas_box(name)[0] for name in ('KROK', 'OTOC', 'OPAKUJ')}
    assert x_of['KROK'] < x_of['OTOC'] < x_of['OPAKUJ'], x_of
    assert canvas_box('OTOC')[0] + canvas_box('OTOC')[2] <= 420 and canvas_box('KROK')[0] >= 320, x_of
    expect(page.locator('[data-id="QUBIT"]')).to_be_disabled()
    click('KDYZ')
    expect(page.locator('[data-id="OTOC"]')).to_be_disabled()
    expect(page.locator('[data-id="QUBIT"]')).to_be_disabled()
    click('JE')
    expect(page.locator('[data-id="QUBIT"]')).to_be_enabled()
    click('QUBIT')
    expect(page.locator('[data-id="QUBIT"]')).to_be_disabled()
    click('OTOC')
    page.screenshot(path=str(OUTPUT / 'web-kvant-learn.png'), full_page=True)
    click('KONEC')
    click('KONEC')
    click('KONEC')
    wait_stored("s.commands.some(c => c.name === 'QB')")
    body = stored("s.commands.find(c => c.name === 'QB').body")
    assert body == [{'type': 'if', 'condition': 'QUBIT', 'negated': False, 'body': [{'type': 'call', 'name': 'OTOC'}], 'elseBody': []}], body
    print('PASS UČENÍ from KVANT: three columns without overlaps; KDYZ JE QUBIT OTOC built by clicks')

    # MĚSTO entered from KVANT: the QUBIT tool, the machine button and architecture files.
    screen.press('F4')
    expect(screen).to_have_attribute('data-mode', 'city')
    assert canvas_box('qubit_tool')[:2] == [358, 230], canvas_box('qubit_tool')
    assert canvas_box('quantum-machine')[:2] == [421, 175], canvas_box('quantum-machine')
    assert_disjoint()
    click('quantum-machine')
    dialog.locator('[data-arch="LABORATOR"]').click()
    page.wait_for_function("() => document.getElementById('screen').dataset.qubits === '000'")
    expect(screen).to_have_attribute('data-mode', 'city')
    screen.focus()
    screen.press('ArrowUp')   # LABORATOR: Karel and the cursor on D6, a house; D5 is free
    screen.press('q')
    page.wait_for_function("() => document.getElementById('screen').dataset.qubits === '0000'")
    wait_stored("s.quantumCity.includes('. . . Q . . . . . .')")
    screen.press('p')   # a marker cannot go on a house
    expect(page.locator('#accessible-status')).to_have_text('Na qubit značku položit nemohu.')
    assert stored("KarelQuantum.parseArchitecture(s.quantumCity).cells[3 * 12 + 4]") == 0
    page.screenshot(path=str(OUTPUT / 'web-kvant-city.png'), full_page=True)
    print('PASS MĚSTO from KVANT: Q places a house; markers stay off houses')

    with page.expect_download() as info:
        click('save')
        expect(page.locator('#save-name')).to_have_value('MESTO-LABORATOR.TXT')
        page.locator('#save-form button[type=submit]').click()
    download = info.value
    assert download.suggested_filename == 'MESTO-LABORATOR.TXT', download.suggested_filename
    saved = Path(download.path()).read_text(encoding='utf-8')
    assert saved.startswith('NAZEV: LABORATOR\n'), saved
    assert saved.count('Q') == 4, saved

    screen.press('n')
    page.wait_for_function("() => document.getElementById('screen').dataset.qubits === ''")
    print('PASS ULOŽ downloads the architecture text; NOVÉ clears every house')

    def load(name, text):
        page.locator('#file-input').set_input_files(files=[{'name': name, 'mimeType': 'text/plain', 'buffer': text.encode('utf-8')}])

    mine = saved.replace('NAZEV: LABORATOR', 'NAZEV: MOJE2')
    load('MOJE2.TXT', mine)
    expect(page.locator('#accessible-status')).to_have_text('Načteno: MOJE2.TXT')
    assert qubits() == '0000', qubits()
    assert 'MOJE2' in page.locator('[data-id="quantum-machine"]').get_attribute('aria-label')
    page.screenshot(path=str(OUTPUT / 'web-kvant-city-file.png'), full_page=True)
    map_at = mine.index('MAPA:\n') + len('MAPA:\n')
    faulty = mine[:map_at] + 'X' + mine[map_at + 1:]
    load('CHYBA.TXT', faulty)
    expect(page.locator('#accessible-status')).to_have_text(re.compile(r'^Řádek \d+: neznámý znak X\.$'))
    assert qubits() == '0000', qubits()
    assert 'MOJE2' in page.locator('[data-id="quantum-machine"]').get_attribute('aria-label')
    set_language('en')
    load('CHYBA.TXT', faulty)
    expect(page.locator('#accessible-status')).to_have_text(re.compile(r'^Line \d+: unknown character X\.$'))
    set_language('cz')
    print('PASS NAČTI takes an edited architecture file; a faulty one is refused by line, in Czech and English')

    classic = stored('JSON.stringify(s.world)')
    page.locator('#file-input').set_input_files(str(ROOT / 'KAREL.MES'))
    expect(page.locator('#accessible-status')).to_have_text('Načteno: KAREL.MES')
    assert qubits() == '', qubits()
    mes = list((ROOT / 'KAREL.MES').read_bytes())
    wait_stored("s.quantumCity.startsWith('NAZEV: KAREL\\n')")
    city = stored("KarelQuantum.parseArchitecture(s.quantumCity)")
    assert city['cells'] == mes, city['cells']   # walls and markers as in the file
    assert city['links'] == 'SOUSEDE' and city['moving'] == 'NE' and city['homes'] == [], city
    assert stored('JSON.stringify(s.world)') == classic   # the classic city is untouched
    with page.expect_download() as info:
        click('save')
        page.locator('#save-form button[type=submit]').click()
    assert info.value.suggested_filename == 'MESTO-KAREL.TXT', info.value.suggested_filename
    print('PASS a classic KAREL.MES becomes a quantum layout without qubits; ULOŽ still writes text')

    # Two far houses of VLQ, D1 and F12, entangled through the bus R, which ends at 0.
    click('quantum-machine')
    dialog.locator('[data-arch="VLQ"]').click()
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    click('turbo')
    command('DALEKO')
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz', timeout=10000)
    wait_idle()
    click('turbo')
    groups = screen.get_attribute('data-groups').split(',')
    assert len(groups) == 25 and groups[0] == groups[23] != '-1' and groups[24] == '-1', groups
    assert qubits()[0] == qubits()[23] == '?' and qubits()[24] == '0', qubits()
    page.screenshot(path=str(OUTPUT / 'web-kvant-far.png'), full_page=True)
    print('PASS houses 1 and 24 of VLQ become one pair through R, and R ends at 0')

    # A marker Karel puts on a gate-zone cell survives a reload, but not in the architecture text.
    click('quantum-machine')
    dialog.locator('[data-arch="DRAHA"]').click()
    for name in ('VLEVOVBOK', 'VLEVOVBOK', 'VLEVOVBOK', 'KROK', 'POLOZ'):   # from D5 onto the gate zone E5
        command(name)
    wait_stored('s.quantumCells && s.quantumCells[4 * 12 + 4] === 1')
    assert stored("KarelQuantum.parseArchitecture(s.quantumCity).kinds[4 * 12 + 4]") == 'Z'
    page.reload()
    expect(screen).to_have_attribute('data-mode', 'quantum')
    command('ZVEDNI')
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    wait_stored('s.quantumCells[4 * 12 + 4] === 0')
    print('PASS runtime markers on gate-zone cells are kept across a reload')

    # Yesterday's stored VLQ (coins carried over the avenue) loads as today's VLQ; a stored
    # marker on the avenue is dropped, as ZNACKA there now measures R.
    old_vlq = ('NAZEV: VLQ\nPOPIS: Kvantový počítač VLQ v Ostravě: 24 qubitů kolem jednoho rezonátoru.\n'
               'SPOJENI: REZONATOR\nPRESOUVANI: JEDEN\nKAREL: E12 SEVER\nMAPA:\n' + '. . . Q R Q . . . .\n' * 12)
    page.evaluate("""text => { const s = JSON.parse(localStorage.getItem('karel97.web.v1'));
      s.quantumCity = text; s.quantumCells = Array(120).fill(0); s.quantumCells[4 * 12 + 5] = 2;
      delete s.quantumPose; s.lastMode = 'work'; localStorage.setItem('karel97.web.v1', JSON.stringify(s)); }""", old_vlq)
    page.reload()
    expect(screen).to_have_attribute('data-mode', 'work')
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    assert qubits() == '0' * 25, qubits()
    command('VLEVOVBOK')
    command('KROK')
    command('ZVEDNI')   # house 23, D12
    expect(page.locator('#accessible-status')).to_have_text('V tomto městě se qubity nepřesouvají.')
    wait_stored('s.quantumCity === KarelArchitectures.VLQ && s.quantumCells[4 * 12 + 5] === 0')
    print("PASS yesterday's stored VLQ loads as the resonator VLQ, without markers on the avenue")

    # The same stored VLQ with a marker Karel left on a plain cell (A1) is still yesterday's VLQ:
    # it migrates and keeps the marker.
    page.evaluate("""text => { const s = JSON.parse(localStorage.getItem('karel97.web.v1'));
      s.quantumCity = text.replace('MAPA:\\n.', 'MAPA:\\n1'); s.quantumCells = Array(120).fill(0); s.quantumCells[0] = 1;
      delete s.quantumPose; s.lastMode = 'work'; localStorage.setItem('karel97.web.v1', JSON.stringify(s)); }""", old_vlq)
    page.reload()
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    assert qubits() == '0' * 25, qubits()
    command('VLEVOVBOK')
    command('KROK')
    command('ZVEDNI')   # house 23, D12
    expect(page.locator('#accessible-status')).to_have_text('V tomto městě se qubity nepřesouvají.')
    wait_stored('s.quantumCity.includes("MAPA:\\n1 ") && s.quantumCells[0] === 1 && s.quantumCity.includes("PRESOUVANI: NE")')
    print("PASS yesterday's stored VLQ with a marker on a plain cell still migrates, keeping the marker")

    # Saving a dictionary with quantum commands: a note, the whole dictionary as text, or a KAR without them.
    screen.press('F3')
    click('edit')
    click('command-STARY')
    page.locator('#source-editor').fill('PRIKAZ Q OTOC KONEC PRIKAZ D KROK KONEC')
    page.locator('#editor-form button[type=submit]').click()
    expect(page.locator('#editor-dialog')).not_to_be_visible()
    wait_stored("s.commands.map(c => c.name).join() === 'Q,D'")
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    screen.press('F6')
    expect(page.locator('#save-dialog')).to_be_visible()
    expect(page.locator('#save-quantum-note')).to_be_visible()
    expect(page.locator('#save-quantum-note')).to_contain_text('Q')
    expect(page.locator('#save-description')).to_be_hidden()
    expect(page.locator('#save-name')).to_have_value('PRIKAZY.TXT')
    page.screenshot(path=str(OUTPUT / 'web-kvant-save.png'), full_page=True)
    with page.expect_download() as info:
        page.locator('#save-text').click()
    assert info.value.suggested_filename == 'PRIKAZY.TXT', info.value.suggested_filename
    text = Path(info.value.path()).read_text(encoding='utf-8')
    assert 'PRIKAZ Q' in text and 'PRIKAZ D' in text, text
    expect(page.locator('#save-dialog')).not_to_be_visible()
    screen.press('F6')
    with page.expect_download() as info:
        page.locator('#save-kar-classic').click()
    assert info.value.suggested_filename == 'PRIKAZY.KAR', info.value.suggested_filename
    kar = list(Path(info.value.path()).read_bytes())
    assert page.evaluate('bytes => KarelCore.decodeKar(bytes).map(c => c.name)', kar) == ['D']
    expect(page.locator('#accessible-status')).to_have_text('Soubor stažen bez kvantových příkazů: Q.')
    set_language('en')
    expect(page.locator('#accessible-status')).to_have_text('The file was downloaded without the quantum commands: Q.')
    set_language('cz')
    print('PASS a quantum dictionary saves as PRIKAZY.TXT, or as a KAR of the classic commands naming what was left out')

    # A classic dictionary keeps the classic dialog and the byte-identical KAR.
    screen.press('F3')
    click('edit')
    click('command-Q')
    page.locator('#source-editor').fill('PRIKAZ D KROK KONEC PRIKAZ E D VLEVOVBOK KONEC')
    page.locator('#editor-form button[type=submit]').click()
    expect(page.locator('#editor-dialog')).not_to_be_visible()
    wait_stored("s.commands.map(c => c.name).join() === 'D,E'")
    screen.press('F5')
    screen.press('F6')
    expect(page.locator('#save-dialog')).to_be_visible()
    for hidden in ('#save-quantum-note', '#save-text', '#save-kar-classic'):
        expect(page.locator(hidden)).to_be_hidden()
    expect(page.locator('#save-description')).to_have_text('Soubor lze otevřít i v původním DOS programu.')
    expect(page.locator('#save-name')).to_have_value('SLOVNIK.KAR')
    with page.expect_download() as info:
        page.locator('#save-form button[type=submit]:visible').click()
    assert info.value.suggested_filename == 'SLOVNIK.KAR', info.value.suggested_filename
    assert list(Path(info.value.path()).read_bytes()) == stored('Array.from(KarelCore.encodeKar(s.commands))')
    expect(page.locator('#accessible-status')).to_have_text('Soubor stažen.')
    print('PASS a classic dictionary keeps the classic save dialog and its byte-identical KAR')

    # Loaded and restored dictionaries: a command named like a new keyword becomes NAME_K, with a notice.
    kar = page.evaluate("""() => { const bytes = Array.from(KarelCore.encodeKar([{ name: 'KVANX', body: [{ type: 'call', name: 'KROK' }] },
      { name: 'VOLA', body: [{ type: 'call', name: 'KVANX' }] }])); bytes[4] = 'T'.charCodeAt(0); return bytes; }""")
    page.locator('#file-input').set_input_files(files=[{'name': 'STARY.KAR', 'mimeType': 'application/octet-stream', 'buffer': bytes(kar)}])
    expect(page.locator('#accessible-status')).to_contain_text('KVANT → KVANT_K')
    wait_stored("s.commands.some(c => c.name === 'KVANT_K')")
    assert stored("s.commands.find(c => c.name === 'VOLA').body") == [{'type': 'call', 'name': 'KVANT_K'}]
    page.locator('#file-input').set_input_files(files=[{'name': 'STARY.TXT', 'mimeType': 'text/plain', 'buffer': 'PRIKAZ OTOC KROK KONEC'.encode('utf-8')}])
    expect(page.locator('#accessible-status')).to_contain_text('OTOC → OTOC_K')
    wait_stored("s.commands.some(c => c.name === 'OTOC_K')")
    page.locator('#file-input').set_input_files(files=[{'name': 'STARY.JSON', 'mimeType': 'application/json',
                                                        'buffer': json.dumps([{'name': 'QUBIT', 'body': []}]).encode('utf-8')}])
    expect(page.locator('#accessible-status')).to_have_text('Přejmenoval jsem příkazy: QUBIT → QUBIT_K.')
    wait_stored("s.commands.some(c => c.name === 'QUBIT_K')")
    set_language('en')
    page.locator('#file-input').set_input_files(files=[{'name': 'STARY2.JSON', 'mimeType': 'application/json',
                                                        'buffer': json.dumps({'commands': [{'name': 'KVANT', 'body': []}]}).encode('utf-8')}])
    expect(page.locator('#accessible-status')).to_have_text('I renamed commands: KVANT → KVANT_K.')
    page.locator('#file-input').set_input_files(files=[{'name': 'VADNY.JSON', 'mimeType': 'application/json',
                                                        'buffer': json.dumps([{'name': 'ZMER', 'body': [{'type': 'repeat'}]}, None]).encode('utf-8')}])
    expect(page.locator('#accessible-status')).to_have_text('Invalid dictionary.')
    set_language('cz')
    page.locator('#file-input').set_input_files(files=[{'name': 'VADNY.JSON', 'mimeType': 'application/json', 'buffer': b'{'}])
    expect(page.locator('#accessible-status')).to_have_text('Neplatný slovník.')
    wait_stored("s.commands.length === 1 && s.commands[0].name === 'KVANT_K'")
    print('PASS KAR, TXT and JSON imports rename clashing commands with a notice; a malformed JSON is refused in Czech')

    page.evaluate("""() => {
      const world = KarelCore.createWorld(); world.x = 2;
      localStorage.setItem('karel97.web.v1', JSON.stringify({ version: 1, world, selected: 'ZMER',
        commands: [{ name: 'ZMER', body: [{ type: 'call', name: 'KROK' }] }, { name: 'DVA', body: [{ type: 'call', name: 'ZMER' }] }] }));
    }""")
    page.reload()
    expect(page.locator('#accessible-status')).to_have_text('Přejmenoval jsem příkazy: ZMER → ZMER_K.')
    expect(screen).to_have_attribute('data-mode', 'work')
    wait_stored("s.commands.some(c => c.name === 'ZMER_K')")
    assert stored("s.commands.find(c => c.name === 'DVA').body") == [{'type': 'call', 'name': 'ZMER_K'}]
    assert stored('s.selected') == 'ZMER_K'
    print('PASS restored work renames ZMER to ZMER_K with a notice and keeps it stored')

    page.evaluate("""() => {
      const world = KarelCore.createWorld(); world.x = 2;
      localStorage.setItem('karel97.web.v1', JSON.stringify({ version: 1, world,
        commands: [{ name: 'ZMER', body: [{ type: 'if' }] }, null] }));
    }""")
    page.reload()
    expect(page.locator('#accessible-status')).to_have_text('Uložené příkazy jsou poškozené; slovník začíná prázdný.')
    expect(screen).to_have_attribute('data-mode', 'work')
    click('KROK')
    wait_stored('s.world.x === 3 && s.commands.length === 0')
    print('PASS malformed stored commands still restore the classic city, with a Czech notice')

    # POMOC entered from KVANT opens the KVANT page, in Czech and in English.
    screen.press('F5')
    screen.press('F1')
    expect(screen).to_have_attribute('data-mode', 'help')
    expect(screen).to_have_attribute('data-help', 'Karel je v rezimu Kvant:')

    def help_text():
        # The text of the shown help page, found by its title.
        return page.evaluate("""() => Object.values(KarelLocales).flatMap(locale => locale.help)
          .find(([title]) => title === document.getElementById('screen').dataset.help)[1]""")

    assert 'Rezonator R' in help_text() and 'nosi' not in help_text(), help_text()
    page.screenshot(path=str(OUTPUT / 'web-kvant-help.png'), full_page=True)
    set_language('en')
    expect(screen).to_have_attribute('data-help', 'Karel is in Quantum mode:')
    assert 'Resonator R' in help_text() and 'carr' not in help_text(), help_text()
    page.screenshot(path=str(OUTPUT / 'web-kvant-help-en.png'), full_page=True)
    set_language('cz')
    screen.press('F2')
    screen.press('F1')
    expect(screen).to_have_attribute('data-help', 'Karel je v rezimu Prace:')
    print('PASS F1 from KVANT opens the KVANT help page, with the resonator R, in Czech and English')

    # Fresh work with a dictionary whose names share a prefix with the quantum words.
    status = page.locator('#accessible-status')
    dialog = page.locator('#architecture-dialog')
    page.evaluate("""() => localStorage.setItem('karel97.web.v1', JSON.stringify({ version: 1, world: KarelCore.createWorld(),
      commands: KarelCore.parseSource(['ROH', 'QUADRAT', 'OTEVRI', 'ZMIZ', 'PROVOZ', 'KVETINA'].map(name => `PRIKAZ ${name} VLEVOVBOK KONEC`).join('\\n') + `
        PRIKAZ PAR ROZTOC PROVAZ KROK PROVAZ VLEVOVBOK VLEVOVBOK KROK VLEVOVBOK VLEVOVBOK PROVAZ KONEC
        PRIKAZ PARY VLEVOVBOK KROK VLEVOVBOK VLEVOVBOK OPAKUJ 11 KRAT PAR VLEVOVBOK KROK VLEVOVBOK VLEVOVBOK VLEVOVBOK KONEC PAR KROK KONEC
        PRIKAZ NES VLEVOVBOK KROK ROZTOC VLEVOVBOK VLEVOVBOK VLEVOVBOK PROVAZ ZVEDNI KROK KONEC
        PRIKAZ PRESUN VLEVOVBOK KROK ZVEDNI KROK POLOZ KONEC`) }))""")
    page.reload()
    expect(status).to_have_text('Zadej známý příkaz')
    expect(screen).to_have_attribute('data-mode', 'work')
    direction = stored('s.world.direction')
    for n, shortcut in enumerate(('R.', 'Q.', 'OT.', 'ZM.', 'PROV.', 'KV.')):
        command(shortcut)
        assert status.text_content() != 'Nejednoznačná zkratka.', shortcut
        wait_stored(f's.world.direction === {(direction + n + 1) % 4}')
        wait_idle()
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    command('OT.')
    expect(status).to_have_text('Nejednoznačná zkratka.')   # OTOC or OTEVRI, as before
    command('OTO.')
    wait_qubit(24, '1')   # OTOC ran on R: Karel starts on the avenue
    expect(status).to_have_text('Zadej známý příkaz')
    command('OTOC')
    wait_qubit(24, '0')
    print('PASS classic PRÁCE runs R., Q., OT., ZM., PROV. and KV. as the pupil\'s commands; in KVANT OT. stays ambiguous')

    def save_editor():
        click('edit')
        click('command-KVETINA')
        page.locator('#editor-form button[type=submit]').click()
        expect(page.locator('#editor-dialog')).not_to_be_visible()

    screen.press('F3')
    save_editor()
    expect(status).to_have_text('Příkazy uloženy. Přepni do režimu KVANT.')
    set_language('en')
    expect(status).to_have_text('Commands saved. Switch to QUANTUM mode.')
    set_language('cz')
    screen.press('F2')
    screen.press('F3')
    save_editor()
    expect(status).to_have_text('Příkazy uloženy. Přepni do PRÁCE.')
    print('PASS the editor sends the pupil back to KVANT from UČENÍ entered from KVANT, and to PRÁCE otherwise')

    # MĚSTO from KVANT: the cursor starts on Karel, E12, the south end of the VLQ avenue (a resonator cell).
    screen.press('F5')
    screen.press('F4')
    expect(screen).to_have_attribute('data-mode', 'city')
    for key in ('z', 'q'):
        screen.press(key)
        expect(status).to_have_text('Rezonátor ani zónu hradel přestavět nemohu.')
    for key in ('p', '3'):
        screen.press(key)
        expect(status).to_have_text('Na rezonátor ani zónu hradel značku položit nemohu.')
    set_language('en')
    screen.press('z')
    expect(status).to_have_text('I cannot rebuild the resonator or the gate zone.')
    set_language('cz')
    assert qubits() == '0' * 25, qubits()
    wait_stored("s.quantumCity.startsWith('NAZEV: VLQ\\n')")
    assert stored("KarelQuantum.parseArchitecture(s.quantumCity).kinds[4 * 12 + 11]") == 'R'
    assert stored("KarelQuantum.parseArchitecture(s.quantumCity).cells[4 * 12 + 11]") == 0
    assert stored("KarelQuantum.linkList(KarelQuantum.parseArchitecture(s.quantumCity)).length") == 24
    print('PASS MĚSTO from KVANT refuses a wall, a house and markers on the resonator with a message; the avenue stays linked')

    # Twelve Bell pairs on VLQ, house D_y with F_y through R (D_y -> R, R -> F_y, D_y -> R again clears R):
    # twelve groups, twelve rim colours.
    click('quantum-machine')
    dialog.locator('[data-arch="VLQ"]').click()
    expect(dialog).not_to_be_visible()
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    click('turbo')
    command('PARY')
    expect(status).to_have_text('Zadej známý příkaz', timeout=20000)
    wait_idle()
    click('turbo')
    assert qubits() == '?' * 24 + '0', qubits()
    groups = screen.get_attribute('data-groups').split(',')
    assert len(groups) == 25 and '-1' not in groups[:24] and len(set(groups[:24])) == 12 and groups[24] == '-1', groups
    shot = Image.open(io.BytesIO(page.locator('#canvas').screenshot())).convert('RGB')
    shot_scale = shot.size[0] / 640

    def rim(x, y):
        # The rim pixel 10 px above the centre (15 + 30x + 14, 15 + 34y + 16) of the coin in cell (x, y).
        return shot.getpixel((int((15 + 30 * x + 14.5) * shot_scale), int((15 + 34 * y + 6.5) * shot_scale)))

    rims = [(rim(3, y), rim(5, y)) for y in range(12)]
    assert all(d == f and d != (0, 0, 0) for d, f in rims), rims
    assert len({d for d, _ in rims}) == 12, rims
    page.screenshot(path=str(OUTPUT / 'web-kvant-pairs.png'), full_page=True)
    print('PASS twelve Bell pairs on VLQ show twelve different rim colours, one per pair')

    assert len(screen.get_attribute('data-links').split(',')) == 24   # VLQ keeps all 24 links drawn

    # IONTY links every two neighbouring cells: only links touching a lying coin are drawn, and they move with it.
    click('quantum-machine')
    dialog.locator('[data-arch="IONTY"]').click()
    expect(dialog).not_to_be_visible()
    page.wait_for_function("() => document.getElementById('screen').dataset.qubits === '0'.repeat(20)")
    links = screen.get_attribute('data-links').split(',')
    assert len(links) == 58 and '4-5' in links and '2-3' not in links, links
    command('PRESUN')   # house 1 from A5 to A4
    wait_idle()
    links = screen.get_attribute('data-links').split(',')
    assert len(links) == 59 and '4-5' not in links and '2-3' in links and '3-15' in links, links
    page.screenshot(path=str(OUTPUT / 'web-kvant-ions.png'), full_page=True)
    print('PASS IONTY draws only the links of cells holding a coin, and they follow a moved coin')

    # A carried coin keeps its state and is flagged; ZMER on its partner flashes the group,
    # without drawing the carried coin off the canvas.
    click('quantum-machine')
    dialog.locator('[data-arch="IONTY"]').click()
    page.wait_for_function("() => document.getElementById('screen').dataset.qubits === '0'.repeat(20)")
    command('NES')   # house 1 (A5) and house 2 (B5) a Bell pair; coin 1 carried onto B5
    page.wait_for_function("(document.getElementById('screen').dataset.qubits || '').endsWith('c')")
    wait_idle()
    assert qubits() == '??' + '0' * 18 + 'c', qubits()
    page.evaluate("""() => { window.__outside = []; const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        const [x, y] = args.length >= 9 ? args.slice(5, 7) : args.slice(1, 3);
        if (this.canvas.id === 'canvas' && (x < 0 || y < 0)) window.__outside.push([x, y]);
        return draw.apply(this, args);
      }; }""")
    record_anims()
    command('ZMER')
    page.wait_for_function("() => window.__anims.includes('ZMER') && !document.getElementById('screen').dataset.anim")
    wait_idle()
    assert qubits()[0] == qubits()[1] != '?' and qubits().endswith('c'), qubits()
    assert page.evaluate('window.__outside') == [], page.evaluate('window.__outside')
    print('PASS a carried coin keeps its state and is flagged; ZMER flashes its group without drawing it off the canvas')

    assert not errors, errors
    browser.close()
    print('PASS zero browser exceptions')
