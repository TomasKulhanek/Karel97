#!/usr/bin/env python3
"""End-to-end checks of the KVANT mode in Chrome, opening index.html directly as a file.

Requires: pip install playwright pillow
Uses CHROME_PATH, or /usr/bin/google-chrome; no test server or npm packages.
"""
import io
import json
import os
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
    assert qubits() == '0' * 24, qubits()
    pixels = cell_pixels(4, 11)   # VLQ: Karel starts on E12, the south end of the avenue
    assert any(b > 200 and r < 150 for r, g, b in pixels), 'no blue Karel pixel'
    assert YELLOW not in pixels, 'a yellow Karel pixel in KVANT'
    print('PASS KVANT buttons, 24 VLQ qubits at 0 and a blue Karel')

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

    command('ROZTOC')
    wait_qubit(22, '?')
    command('ZVEDNI')
    page.wait_for_function("(document.getElementById('screen').dataset.qubits || '').endsWith('c')")
    assert qubits() == '0' * 22 + '?0c', qubits()
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    page.screenshot(path=str(OUTPUT / 'web-kvant.png'), full_page=True)
    print('PASS a carried coin keeps its state and is flagged')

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
    assert qubits().endswith('c'), qubits()   # the coin stays carried
    assert YELLOW in cell_pixels(0, 11), 'classic Karel is not yellow'
    screen.press('F5')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    wait_stored("s.lastMode === 'quantum'")
    assert stored('s.quantumPose') == pose
    print('PASS F2 mid-run returns to the unchanged yellow classic world; F5 keeps the quantum pose')

    screen.press('F2')
    expect(screen).to_have_attribute('data-mode', 'work')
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
    assert qubits() == '0' * 24, qubits()
    print('PASS pre-KVANT stored work restores; KVANT opens the default VLQ city')

    command('VLEVOVBOK')
    wait_stored('s.quantumPose.direction === 2')
    page.reload()
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    expect(screen).to_have_attribute('data-mode', 'quantum')
    assert stored('s.quantumPose.direction') == 2
    assert qubits() == '0' * 24, qubits()
    print('PASS reload while in KVANT returns to KVANT with the quantum pose')

    assert not errors, errors
    browser.close()
    print('PASS zero browser exceptions')
