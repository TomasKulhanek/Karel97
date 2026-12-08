#!/usr/bin/env python3
"""End-to-end checks in Chrome, opening index.html directly as a file.

Requires: pip install playwright
Uses CHROME_PATH, or /usr/bin/google-chrome; no test server or npm packages.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'artifacts'
OUTPUT.mkdir(exist_ok=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get('CHROME_PATH', '/usr/bin/google-chrome'),
        headless=True, args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1100, 'height': 1020}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((ROOT / 'index.html').as_uri())
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    expect(page.locator('.screen-control')).to_have_count(16)
    expect(page.locator('#info-panel')).to_be_hidden()
    page.screenshot(path=str(OUTPUT / 'web-work.png'), full_page=True)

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

    click('KROK')
    wait_stored('s.world.x === 1')
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    print('PASS native artwork loads from file://; basic movement')

    click('mode-city')
    page.locator('#screen').press('3')
    wait_stored('s.world.cells[23] === 3')
    page.locator('#screen').press('ArrowUp')
    page.locator('#screen').press('z')
    wait_stored('s.world.cells[22] === 255')
    page.locator('#screen').press('x')
    wait_stored('s.world.cells[22] === 0')
    page.screenshot(path=str(OUTPUT / 'web-city.png'), full_page=True)
    print('PASS city keyboard editing and column-major cell positions')

    # Import genuine DOS files via the file input; all parsing happens in the browser.
    page.locator('#file-input').set_input_files(str(ROOT / 'KAREL.MES'))
    expect(page.locator('#accessible-status')).to_have_text('Načteno: KAREL.MES')
    page.locator('#file-input').set_input_files(str(ROOT / 'VZOR.KAR'))
    expect(page.locator('#accessible-status')).to_have_text('Načteno: VZOR.KAR')
    wait_stored('s.commands.length === 9')
    page.locator('#info-button').click()
    expect(page.locator('#info-panel')).to_be_visible()
    page.locator('#sample-button').click()
    expect(page.locator('#info-panel')).to_be_hidden()
    click('turbo')
    click('command-SBIREJ')
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz', timeout=30000)
    wait_stored('s.world.cells.every(n => n === 0 || n === 255)')
    assert stored('[s.world.x,s.world.y,s.world.direction]') == [0, 11, 0]
    print('PASS original MES/KAR imports, i-panel sample load and recursive SBIREJ execution')
    assert page.evaluate('document.activeElement?.id') == 'command-input'
    print('PASS focus returns to the command input after execution')
    page.evaluate("document.getElementById('info-button').focus()")
    page.keyboard.press('k')
    expect(page.locator('#command-input')).to_have_value('k')
    print('PASS typing lands in the command input regardless of focus')

    click('mode-learn')
    command('DVA')
    click('OPAKUJ')
    command('2')
    click('VLEVOVBOK')
    click('KONEC')
    click('KDYZ')
    click('NENI')
    page.screenshot(path=str(OUTPUT / 'web-teaching.png'), full_page=True)
    click('ZED')
    click('POLOZ')
    click('CHYBA')
    click('KONEC')  # THEN -> ELSE
    click('KONEC')  # end IF
    click('KONEC')  # commit definition
    wait_stored("s.commands.some(c => c.name === 'DVA')")
    command_definition = stored("s.commands.find(c => c.name === 'DVA')")
    assert command_definition['body'][0]['count'] == 2
    assert command_definition['body'][1]['negated'] is True
    assert command_definition['body'][1]['body'] == []
    click('flowchart')
    click('command-DVA')
    page.screenshot(path=str(OUTPUT / 'web-flowchart.png'), full_page=True)
    print('PASS guided teaching, repeat, conditions, undo and flowchart')

    # Text editing is transactional: invalid edits leave the live dictionary intact.
    # The editor opens from the on-screen OPRAV button of the teaching mode.
    click('edit')
    click('command-DVA')
    page.locator('#source-editor').fill('PRIKAZ BAD NEEXISTUJE KONEC')
    page.locator('#editor-form button[type=submit]').click()
    expect(page.locator('#editor-error')).to_contain_text('Neznámý')
    assert stored('s.commands.length') == 10
    page.locator('#source-editor').fill('PRIKAZ ROTACE OPAKUJ 4 KRAT VLEVOVBOK KONEC KONEC')
    page.locator('#editor-form button[type=submit]').click()
    expect(page.locator('#editor-dialog')).not_to_be_visible()
    wait_stored("s.commands.length === 1 && s.commands[0].name === 'ROTACE'")

    click('mode-work')
    click('command-ROTACE')
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz', timeout=15000)
    wait_stored('s.world.direction === 0')
    print('PASS source validation, text editing and a full run')

    click('save')
    with page.expect_download() as download_info:
        page.locator('#save-form button[type=submit]').click()
    downloaded_kar = OUTPUT / 'browser-export.KAR'
    download_info.value.save_as(str(downloaded_kar))
    decoded = page.evaluate('bytes => KarelCore.decodeKar(bytes)', list(downloaded_kar.read_bytes()))
    assert decoded[0]['name'] == 'ROTACE'
    click('mode-city')
    click('save')
    with page.expect_download() as download_info:
        page.locator('#save-form button[type=submit]').click()
    downloaded_mes = OUTPUT / 'browser-export.MES'
    download_info.value.save_as(str(downloaded_mes))
    assert len(downloaded_mes.read_bytes()) == 120
    assert list(downloaded_mes.read_bytes()) == stored('s.world.cells')
    page.reload()
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    assert page.locator('[data-id="command-ROTACE"]').count() == 1
    print('PASS original-format downloads and persisted reload')

    click('mode-learn')
    click('edit')
    click('command-ROTACE')
    page.locator('#source-editor').fill('PRIKAZ NAVZDY DOKUD JE VYCHOD KONEC KONEC')
    page.locator('#editor-form button[type=submit]').click()
    click('mode-work')
    click('command-NAVZDY')
    expect(page.locator('#accessible-status')).to_have_text('Provádím NAVZDY')
    page.locator('#screen').press('Space')   # pause
    page.locator('#screen').press('Space')   # resume
    page.locator('#screen').press('Escape')  # interrupt
    expect(page.locator('#accessible-status')).to_have_text('Přerušeno klávesou Esc.')
    click('mode-help')
    page.locator('#screen').press('PageDown')
    page.screenshot(path=str(OUTPUT / 'web-help.png'), full_page=True)
    print('PASS interruption of an infinite empty loop plus Space pause/resume and help navigation')

    # English localization via the language row in the i panel; data ids stay canonical.
    page.locator('#info-button').click()
    page.locator('[data-lang="en"]').click()
    expect(page.locator('#accessible-status')).to_have_text('Enter a known command')
    assert page.locator('[data-lang="en"][aria-pressed="true"]').count() == 1
    expect(page.locator('#editor-title')).to_have_text('Command editor')
    click('mode-work')
    page.locator('#command-input').fill('TURNLEFT')
    page.locator('#command-input').press('Enter')
    wait_stored('s.world.direction === 1')
    expect(page.locator('#accessible-status')).to_have_text('Enter a known command')
    click('mode-learn')
    command('STIR')
    click('OPAKUJ')
    command('5')
    click('VLEVOVBOK')
    click('KONEC')
    click('KONEC')
    wait_stored("s.commands.some(c => c.name === 'STIR') && s.commands.find(c => c.name === 'STIR').body[0].count === 5")
    click('edit')
    click('command-STIR')
    page.locator('#source-editor').fill('COMMAND SPIN MEANS REPEAT 2 TIMES TURNLEFT END END')
    page.locator('#editor-form button[type=submit]').click()
    wait_stored("s.commands.length === 1 && s.commands[0].name === 'SPIN'")
    click('mode-work')
    click('command-SPIN')
    expect(page.locator('#accessible-status')).to_have_text('Enter a known command', timeout=15000)
    page.locator('#info-button').click()
    page.locator('[data-lang="cz"]').click()
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    page.locator('#info-button').click()
    print('PASS English localization: command input, guided teaching, editor round-trip and back to Czech')

    # Speech synthesis: with the sound flag on, the executed command and errors are spoken,
    # and the classic step beeper is silenced as soon as a voice exists (it stays the
    # fallback on systems without voices, like Brave).
    page.evaluate("""
      window.__spoken = []; window.__beeps = 0; window.__voices = [];
      window.speechSynthesis.cancel = () => {};
      window.speechSynthesis.speak = u => { if (u && u.text) window.__spoken.push(u.text); };
      window.speechSynthesis.getVoices = () => window.__voices;
      window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
      window.AudioContext = function () {
        return { destination: {}, currentTime: 0,
          createOscillator: () => ({ type: 'square', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }),
          createGain: () => { window.__beeps++; return { gain: { value: 0 }, connect() {} } } };
      };
    """)
    click('mode-city')
    page.locator('#screen').press('n')
    click('mode-work')  # fresh empty city: Karel at (0,11) facing east, immune to earlier turns
    command('ZVUK')
    command('KROK')
    page.wait_for_function('window.__spoken.length > 0')
    assert page.evaluate('window.__spoken[0]') == 'KROK'
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')  # the run finished
    beeps = page.evaluate('window.__beeps')
    assert beeps >= 1                                    # no voices yet: the beeper stays
    page.evaluate("window.__voices = [{ lang: 'cs-CZ', name: 'FAKE' }]; window.speechSynthesis.onvoiceschanged && window.speechSynthesis.onvoiceschanged();")
    command('KROK')
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    assert page.evaluate('window.__beeps') == beeps       # a voice silences the step beeper
    assert page.evaluate('window.__spoken[1]') == 'KROK'  # and the voice announces the command
    command('NEEXISTUJE')
    expect(page.locator('#accessible-status')).to_have_text('Neznámý příkaz: NEEXISTUJE')
    assert page.evaluate("window.__spoken[2].indexOf('Neznámý') === 0")
    command('ZVUK')  # sound off silences further execution
    expect(page.locator('#accessible-status')).to_have_text('Zvuk vypnutý.')
    command('VLEVOVBOK')
    expect(page.locator('#accessible-status')).to_have_text('Zadej známý příkaz')
    assert page.evaluate('window.__spoken.length') == 3
    print('PASS speech synthesis: spoken command and error while the sound flag is on')

    # Voice diagnostics live in the i panel and work without the sound flag.
    page.locator('#info-button').click()
    expect(page.locator('#speech-test')).to_be_visible()
    page.locator('#speech-test').click()
    report = page.locator('#speech-state').text_content().lower()
    assert 'hlasy' in report, report   # headless Chrome: the no-voices diagnosis; with system voices: the count
    page.locator('#info-button').click()
    print('PASS voice test in the i panel reports speechSynthesis availability')

    # Debug view: LADENI shows the running command's source around the current line,
    # the recursion depth, and stays on the failing line after an error.
    click('mode-learn')
    click('edit')
    click('command-SPIN')
    page.locator('#source-editor').fill('PRIKAZ ZED10 OPAKUJ 10 KRAT KROK KONEC KONEC')
    page.locator('#editor-form button[type=submit]').click()
    wait_stored("s.commands.some(c => c.name === 'ZED10')")
    click('mode-city')
    page.locator('#screen').press('n')
    click('mode-work')
    assert page.locator('#screen[data-debug]').count() == 0
    def size(control):
        box = page.locator(f'[data-id="{control}"]').bounding_box()
        return [round(box['width']), round(box['height'])]
    width, height = size('KROK')
    for toggle in ('turbo', 'sound', 'debug'):   # text toggles: bitmap width, a third of its height
        w, h = size(toggle)
        assert w == width and abs(h - height / 3) <= 1, (toggle, w, h, width, height)
    column = ['load', 'turbo', 'sound', 'debug', 'exit']   # right column under NACTI
    tops = [page.locator(f'[data-id="{c}"]').bounding_box()['y'] for c in column]
    assert tops == sorted(tops) and len(set(tops)) == len(tops), tops
    top = lambda c: round(page.locator(f'[data-id="{c}"]').bounding_box()['y'])
    assert top('exit') == top('ZVEDNI'), (top('exit'), top('ZVEDNI'))   # KONEC level with ZVEDNI
    expect(page.locator('[data-id="sound"]')).to_have_attribute('aria-pressed', 'false')
    click('sound')
    expect(page.locator('[data-id="sound"]')).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#accessible-status')).to_have_text('Zvuk zapnutý.')
    click('sound')
    expect(page.locator('[data-id="sound"]')).to_have_attribute('aria-pressed', 'false')
    page.locator('#screen').press('F10')
    expect(page.locator('[data-id="debug"]')).to_have_attribute('aria-pressed', 'true')
    page.locator('#screen').press('F10')
    expect(page.locator('[data-id="debug"]')).to_have_attribute('aria-pressed', 'false')
    click('debug')
    expect(page.locator('[data-id="debug"]')).to_have_attribute('aria-pressed', 'true')
    wait_stored('s.debug === true')
    click('turbo')
    click('command-ZED10')
    page.wait_for_function("KarelCore.KAREL_VARIANTS.wall.includes(document.getElementById('accessible-status').textContent)", timeout=15000)
    expect(page.locator('#screen')).to_have_attribute('data-debug', 'ZED10:2:1')   # frozen on the failing KROK
    page.screenshot(path=str(OUTPUT / 'web-debug.png'), full_page=True)
    click('mode-learn')
    click('mode-work')
    assert page.locator('#screen[data-debug]').count() == 0   # no stale position after leaving
    click('debug')
    expect(page.locator('[data-id="debug"]')).to_have_attribute('aria-pressed', 'false')
    click('turbo')
    print("PASS debug view shows the failing line and depth; ZVUK and LADENI buttons, F10")

    page.set_viewport_size({'width': 390, 'height': 844})
    page.screenshot(path=str(OUTPUT / 'web-mobile.png'), full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    browser.close()
    print('PASS responsive viewport and zero browser exceptions')
    (OUTPUT / 'browser-verification.json').write_text(json.dumps({
        'result': 'passed', 'entrypoint': 'file:// index.html',
        'checks': ['artwork', 'movement', 'city editing', 'DOS imports', 'i-panel sample',
                   'recursive sample', 'guided teaching', 'undo', 'flowchart', 'source validation',
                   'run/pause/stop', 'DOS exports', 'persistence', 'infinite-loop cancellation',
                   'help', 'english localization', 'speech synthesis', 'debug view', 'mobile'],
        'browser_errors': errors,
    }, indent=2) + '\n')
