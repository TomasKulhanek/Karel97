#!/usr/bin/env python3
"""Decode the complete BGI image bank in the supplied KAREL.EXE.

Run from anywhere: python3 scripts/extract_assets.py
Requires Pillow. Original bytes, indexed PNGs and Windows BMPs are all retained.
"""
import hashlib
import json
import struct
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
START, END = 0x9CA0, 0xFCFE
# RGB values from DOSBox's native PNG captures (RGB565 output).
PALETTE = [
    (0, 0, 0), (0, 0, 173), (0, 170, 0), (0, 170, 173),
    (222, 20, 16), (173, 0, 173), (173, 85, 0), (214, 203, 181),
    (82, 85, 82), (82, 85, 255), (82, 255, 82), (82, 255, 255),
    (255, 85, 82), (255, 85, 255), (255, 255, 82), (255, 255, 255),
]
NAMES = [
    'pick', 'step', 'tab_help', 'robot_animation_1', 'robot_animation_2',
    'robot_animation_3', 'direction_south', 'direction_north', 'direction_east',
    'direction_west', 'save', 'load', 'end_command', 'turn_left', 'tab_learn',
    'put', 'robot_body', 'tab_work', 'if', 'while', 'repeat', 'undo_command',
    'flowchart', 'tab_city', 'wall_tool', 'city_cursor', 'condition_random',
    'condition_north', 'condition_east', 'condition_west', 'condition_south',
    'condition_marker', 'is', 'is_not', 'turbo', 'condition_full',
    'condition_wall', 'condition_key', 'new_city', 'erase_tool', 'wall_tile',
    'exit', 'archive', 'delete_command', 'edit_command',
]


def decode(data, offset):
    xmax, ymax = struct.unpack_from('<HH', data, offset)
    width, height = xmax + 1, ymax + 1
    stride = (width + 7) // 8
    size = 6 + height * stride * 4
    pixels = bytearray(width * height)
    for y in range(height):
        for plane in range(4):
            start = offset + 4 + (y * 4 + plane) * stride
            for x in range(width):
                bit = (data[start + x // 8] >> (7 - x % 8)) & 1
                pixels[y * width + x] |= bit << (3 - plane)
    image = Image.frombytes('P', (width, height), bytes(pixels))
    image.putpalette([v for rgb in PALETTE for v in rgb] + [0] * 720)
    return image, size


def main():
    data = (ROOT / 'KAREL.EXE').read_bytes()
    if len(data) != 116528 or data[:2] != b'MZ':
        raise ValueError('This extractor targets the supplied 116,528-byte KAREL.EXE')
    output = ROOT / 'assets'
    for folder in ('icons', 'bmp', 'raw', 'sprites', 'canvas', 'screenshots'):
        (output / folder).mkdir(parents=True, exist_ok=True)
    entries, offset, images = [], START, []
    for name in NAMES:
        image, size = decode(data, offset)
        image.save(output / 'icons' / f'{name}.png')
        image.save(output / 'bmp' / f'{name}.bmp')
        raw = data[offset:offset + size]
        (output / 'raw' / f'{name}.bgi').write_bytes(raw)
        category = ('tab' if name.startswith('tab_') else 'sprite' if
                    name.startswith(('robot_', 'direction_')) or name in
                    ('wall_tile', 'city_cursor') else 'button')
        if category == 'sprite' and name != 'wall_tile':
            keyed = image.convert('RGBA')
            keyed.putalpha(image.point(lambda index: 0 if index == 0 else 255, mode='L'))
            keyed.save(output / 'sprites' / f'{name}.png')
        entries.append(dict(name=name, category=category, width=image.width,
                            height=image.height, file_offset=offset,
                            file_offset_hex=f'0x{offset:05X}',
                            address=f'0841:{offset - START:04X}',
                            size_bytes=size, sha256=hashlib.sha256(raw).hexdigest(),
                            png=f'icons/{name}.png', bmp=f'bmp/{name}.bmp',
                            raw=f'raw/{name}.bgi'))
        images.append(image)
        offset += size
    assert offset == END, f'Unexpected end of image bank: {offset:x}'
    manifest = dict(source='KAREL.EXE', source_sha256=hashlib.sha256(data).hexdigest(),
                    bank_start=START, bank_end_exclusive=END, image_count=len(entries),
                    format='BGI EGA/VGA row-interleaved I/R/G/B bitplanes',
                    palette_rgb=PALETTE,
                    palette_note='Native DOSBox RGB565 PNG colors; indices 1,5,10,11,13 '
                                 'are unused in the bitmap bank and use default EGA colors.',
                    images=entries)
    (output / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    # 2x nearest-neighbor preview; individual files retain their exact native size.
    sheet = Image.new('RGB', (900, 7 * 120), '#262a2b')
    draw = ImageDraw.Draw(sheet)
    for n, (entry, image) in enumerate(zip(entries, images)):
        x, y = (n % 7) * 128 + 6, (n // 7) * 120 + 6
        sheet.paste(image.resize((image.width * 2, image.height * 2), Image.Resampling.NEAREST), (x, y))
        draw.text((x, y + 82), entry['name'], fill='white')
        draw.text((x, y + 98), f"{image.width}x{image.height} {entry['file_offset_hex']}", fill='#acb6b8')
    sheet.save(output / 'contact_sheet.png')
    # Local-file-friendly gallery, without fetch() or a server requirement.
    cards = ''.join(f'<figure><img src="{e["png"]}" width="{e["width"] * 3}" '
                    f'height="{e["height"] * 3}" alt="{e["name"]}"><figcaption>'
                    f'{e["name"]}<br>{e["width"]} × {e["height"]} · {e["file_offset_hex"]}'
                    f'<br><a href="{e["png"]}" download>PNG</a> · '
                    f'<a href="{e["bmp"]}" download>BMP</a></figcaption></figure>' for e in entries)
    (output / 'index.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width"><title>Karel 97 — recovered graphics</title>'
        '<style>body{font:15px system-ui;background:#252a2b;color:#eee;margin:32px}a{color:#9ee39e}'
        'main{display:flex;flex-wrap:wrap;gap:16px}figure{width:180px;margin:0;padding:16px;'
        'background:#353b3c}img{image-rendering:pixelated;display:block;margin-bottom:12px}'
        'figcaption{overflow-wrap:anywhere;line-height:1.6}</style>'
        '<h1>Karel 97 — 45 recovered bitmaps</h1><p>Directly decoded from KAREL.EXE. '
        'Previews are 3×; downloads are native resolution. <a href="../index.html">Open web app</a> · '
        '<a href="contact_sheet.png">Contact sheet</a> · <a href="manifest.json">Offset manifest</a></p>'
        f'<main>{cards}</main></html>')
    print(f'Decoded {len(entries)} images; {END - START:,} source bytes, no gaps.')


if __name__ == '__main__':
    main()
