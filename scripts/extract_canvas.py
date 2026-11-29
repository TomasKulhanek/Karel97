#!/usr/bin/env python3
"""Keep native DOSBox screenshots and extract runtime-drawn UI components.

Usage: python3 scripts/extract_canvas.py /path/to/native/dosbox/captures
Source bitmaps are matched pixel-for-pixel before extracting their button frames.
"""
import json
import shutil
import sys
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1])
assets = ROOT / 'assets'
screens = ['work', 'learning', 'city_clean', 'teaching_commands', 'teaching_if',
           'teaching_conditions', 'teaching_if_body', 'teaching_else', 'flowchart',
           'help_native', 'city_example', 'dictionary_example', 'city_file_picker',
           'load_prompt', 'error_message', 'turbo_selected', 'archive_selected']
for name in screens:
    image = Image.open(source / (name + '.png'))
    assert image.size == (640, 480)
    destination = assets / 'screenshots' / (name + '.png')
    if (source / (name + '.png')).resolve() != destination.resolve():
        shutil.copyfile(source / (name + '.png'), destination)

entries = []
def crop(name, screen, bounds, category='canvas'):
    image = Image.open(assets / 'screenshots' / (screen + '.png')).crop(bounds)
    image.save(assets / 'canvas' / (name + '.png'))
    image.save(assets / 'bmp' / (name + '.bmp'))
    entries.append(dict(name=name, category=category, screenshot=screen + '.png',
                        bounds=list(bounds), width=image.width, height=image.height,
                        png='canvas/' + name + '.png', bmp='bmp/' + name + '.bmp'))

button_sources = []
for n, name in enumerate(['step', 'turn_left', 'put', 'pick']):
    button_sources.append((name, 'work', 361, 13 + 55 * n))
for n, name in enumerate(['save', 'load', 'turbo', 'exit']):
    button_sources.append((name, 'work', 424, 13 + 55 * n))
for n, name in enumerate(['edit_command', 'flowchart', 'delete_command']):
    button_sources.append((name, 'learning', 361, 13 + 55 * n))
button_sources.extend([('archive', 'learning', 424, 123), ('wall_tool', 'city_clean', 361, 13),
                       ('erase_tool', 'city_clean', 361, 68), ('new_city', 'city_clean', 424, 123),
                       ('undo_command', 'teaching_commands', 361, 233), ('end_command', 'teaching_commands', 361, 288)])
for n, name in enumerate(['repeat', 'while', 'if']):
    button_sources.append((name, 'teaching_commands', 423, 13 + 42 * n))
for name, x, y in [('is',413,139), ('is_not',451,139), ('condition_wall',431,169),
                   ('condition_marker',413,199), ('condition_full',451,199), ('condition_north',431,229),
                   ('condition_west',413,254), ('condition_east',448,254), ('condition_south',431,279),
                   ('condition_random',413,309), ('condition_key',451,309)]:
    button_sources.append((name, 'teaching_conditions', x, y))

for name, screen, hint_x, hint_y in button_sources:
    original = Image.open(assets / 'icons' / (name + '.png')).convert('RGB')
    screenshot = Image.open(assets / 'screenshots' / (screen + '.png')).convert('RGB')
    match = None
    for y in range(hint_y - 3, hint_y + 4):
        for x in range(hint_x - 3, hint_x + 4):
            if ImageChops.difference(original, screenshot.crop((x, y, x + original.width, y + original.height))).getbbox() is None:
                match = (x, y)
    if match is None:
        raise ValueError(f'{name}: no exact screenshot match at {hint_x},{hint_y}')
    x, y = match
    crop('button_' + name, screen, (x - 3, y - 3, x + original.width + 2, y + original.height + 2), 'button_with_frame')

for name, screen, bounds in [
    ('title_logo', 'help_native', (28, 19, 305, 70)),
    ('city_panel_empty', 'city_clean', (10, 10, 319, 427)),
    ('city_panel_example', 'city_example', (10, 10, 319, 427)),
    ('dictionary_panel', 'dictionary_example', (506, 10, 630, 462)),
    ('dictionary_selection_arrow', 'dictionary_example', (617, 35, 627, 48)),
    ('scroll_up', 'work', (508, 12, 628, 33)), ('scroll_down', 'work', (508, 439, 628, 460)),
    ('message_panel', 'work', (335, 372, 489, 443)), ('error_panel', 'error_message', (335, 372, 489, 443)),
    ('input_field', 'work', (335, 441, 489, 463)), ('flowchart_example', 'flowchart', (14, 350, 95, 423)),
    ('mode_tabs_work', 'work', (10, 426, 255, 463)), ('mode_tabs_learning', 'learning', (10, 426, 255, 463)),
    ('mode_tabs_city', 'city_clean', (10, 426, 255, 463)), ('mode_tabs_help', 'help_native', (10, 426, 255, 463)),
    ('button_step_disabled', 'teaching_conditions', (358, 10, 403, 55)),
    ('button_condition_disabled', 'teaching_commands', (428, 166, 461, 191)),
    ('button_turbo_selected', 'turbo_selected', (421, 120, 466, 165)),
    ('button_archive_selected', 'archive_selected', (421, 120, 466, 165)),
    ('marker_stack_9', 'city_example', (75, 15, 104, 48)),
    ('mouse_pointer', 'work', (319, 239, 330, 255)),
]: crop(name, screen, bounds)

mouse = Image.open(assets / 'canvas/mouse_pointer.png').convert('RGB')
mask = ImageChops.difference(mouse, Image.new('RGB', mouse.size, (214, 203, 181)))
keyed = mouse.convert('RGBA')
keyed.putalpha(mask.convert('L').point(lambda value: 255 if value else 0))
keyed.save(assets / 'sprites/mouse_pointer.png')

(assets / 'canvas-manifest.json').write_text(json.dumps(dict(
    note='Native DOSBox screenshot crops. Bounds use x0,y0,x1,y1, right/bottom exclusive.',
    exact_bitmap_matches=len(button_sources), artifacts=entries), indent=2) + '\n')
print(f'{len(button_sources)} exact bitmap/screenshot matches; {len(entries)} canvas artifacts.')

cards = ''.join(f'<figure><img src="{entry["png"]}" style="max-width:180px;height:auto" '
                f'alt="{entry["name"]}"><figcaption>{entry["name"]}<br>'
                f'{entry["width"]} × {entry["height"]}<br>'
                f'<a href="{entry["png"]}" download>PNG</a> · '
                f'<a href="{entry["bmp"]}" download>BMP</a></figcaption></figure>' for entry in entries)
gallery = assets / 'index.html'
html = gallery.read_text().split('<!-- runtime artifacts -->')[0].replace('</main></html>', '</main>')
gallery.write_text(html + f'<!-- runtime artifacts --><h2>{len(entries)} runtime canvas artifacts</h2>'
                   '<p>Button frames, panels, tabs, disabled states and other drawn elements. '
                   '<a href="canvas-manifest.json">Crop-coordinate manifest</a>.</p>'
                   f'<main>{cards}</main></html>')
