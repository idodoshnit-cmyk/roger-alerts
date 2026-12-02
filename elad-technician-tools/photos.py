#!/usr/bin/env python3
"""Turn original phone photos into web photos for the site gallery.

    python3 photos.py <folder-with-originals> [--only name-fragment]

Reads photos.json (next to this file): one entry per photo with the crop to apply.
Writes, into ../elad-technician/gallery/ :
    <out>.webp       large  (long edge up to 1600px)  - used in the photo viewer
    <out>-640.webp   small  (640px wide)              - used in cards
All metadata (EXIF, GPS, camera, date) is dropped. Only crop / rotate / resize are applied:
no retouching and no colour changes.

Originals are NOT kept in the repository (it is public and they show customers' homes).
"""
import json, os, sys
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'elad-technician', 'gallery')
LARGE, SMALL = 1600, 640


def process(src_dir, entry):
    im = Image.open(os.path.join(src_dir, entry['src']))
    im = ImageOps.exif_transpose(im).convert('RGB')
    rot = entry.get('rotate', 0)
    if rot:
        im = im.rotate(rot, resample=Image.BICUBIC, expand=False)
    box = entry.get('crop')
    if box:
        l, t, r, b = [int(round(v)) for v in box]
        im = im.crop((max(0, l), max(0, t), min(im.width, r), min(im.height, b)))
    size = entry.get('size')            # exact output size, used for aligned before/after pairs
    if size:
        big = im.resize(tuple(size), Image.LANCZOS)
    else:
        big = im.copy()
        big.thumbnail((LARGE, LARGE), Image.LANCZOS)
    small = big.copy()
    small.thumbnail((SMALL, SMALL * 3), Image.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    p_big = os.path.join(OUT, entry['out'] + '.webp')
    p_small = os.path.join(OUT, entry['out'] + '-640.webp')
    # a fresh image object carries no EXIF; exif=b'' makes that explicit
    big.save(p_big, 'WEBP', quality=80, method=6, exif=b'')
    small.save(p_small, 'WEBP', quality=74, method=6, exif=b'')
    return entry['out'], big.size, small.size, os.path.getsize(p_big), os.path.getsize(p_small)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src_dir = sys.argv[1]
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
    manifest = json.load(open(os.path.join(HERE, 'photos.json'), encoding='utf-8'))
    sizes = {}
    for e in manifest['photos']:
        if only and only not in e['out']:
            continue
        name, big, small, kb_big, kb_small = process(src_dir, e)
        sizes[name] = {'w': big[0], 'h': big[1]}
        print(f"{name:34s} {big[0]}x{big[1]} {kb_big // 1024:4d} KB   small {small[0]}x{small[1]} {kb_small // 1024:3d} KB")
    json.dump(sizes, open(os.path.join(HERE, 'photo-sizes.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
