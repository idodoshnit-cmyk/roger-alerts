#!/usr/bin/env python3
"""Turn original phone photos into web photos for the site gallery.

    python3 photos.py <folder-with-originals> [--only name-fragment]

Reads photos.json (next to this file): one entry per photo.
Writes into ../elad-technician/gallery/ :
    <out>.webp       large (long edge up to 1600px)   - photo viewer
    <out>-640.webp   small (640px wide)               - cards
    entries with "square": N  ->  one N x N file only  - small decorative tiles
All metadata (EXIF, GPS, camera, date) is dropped. Only crop / rotate / resize are applied:
no retouching and no colour changes.

Entry fields:
    src     file name inside the originals folder
    out     output name (no extension)
    crop    [left, top, right, bottom] in original pixels (optional)
    rotate  degrees, PIL convention (positive = counter-clockwise), turned about the CENTRE of the crop box (optional)
    size    [w, h] exact output size: used for before/after pairs that were aligned to each other (optional)
    square  N: centre-crop to a square and save a single N x N file (optional)

Originals are NOT kept in the repository (it is public and they show customers' homes).
"""
import json, os, sys
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'elad-technician', 'gallery')
LARGE, SMALL, SS = 1600, 640, 2


def cut(im, entry):
    """crop (+ optional rotation about the crop-box centre), no resampling unless rotated or sized"""
    W, H = im.size
    box = entry.get('crop') or [0, 0, W, H]
    x0, y0, x1, y1 = [float(v) for v in box]
    angle = entry.get('rotate', 0)
    size = entry.get('size')
    if not angle:
        im = im.crop((int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))))
        return im.resize(tuple(size), Image.LANCZOS) if size else im
    # rotate about the crop-box centre on a supersampled copy, then crop and scale down
    ow = size[0] if size else int(round(x1 - x0))
    oh = size[1] if size else int(round(y1 - y0))
    f = SS * ow / (x1 - x0)
    nW, nH = round(W * f), round(H * f)
    big = im.resize((nW, nH), Image.LANCZOS)
    fx, fy = nW / W, nH / H
    big = big.rotate(angle, resample=Image.BICUBIC, center=((x0 + x1) / 2 * fx, (y0 + y1) / 2 * fy))
    bx, by = round(x0 * fx), round(y0 * fy)
    return big.crop((bx, by, bx + ow * SS, by + oh * SS)).resize((ow, oh), Image.LANCZOS)


def save(im, path, q):
    # a new image object carries no EXIF; exif=b'' makes that explicit
    im.save(path, 'WEBP', quality=q, method=6, exif=b'')
    return os.path.getsize(path)


def process(src_dir, entry):
    im = ImageOps.exif_transpose(Image.open(os.path.join(src_dir, entry['src']))).convert('RGB')
    im = cut(im, entry)
    os.makedirs(OUT, exist_ok=True)
    name = entry['out']
    if entry.get('square'):
        n = entry['square']
        s = min(im.size)
        l, t = (im.width - s) // 2, (im.height - s) // 2
        sq = im.crop((l, t, l + s, t + s))
        if s > n:
            sq = sq.resize((n, n), Image.LANCZOS)
        kb = save(sq, os.path.join(OUT, name + '.webp'), 80)
        return name, sq.size, None, kb, 0
    big = im.copy()
    big.thumbnail((LARGE, LARGE), Image.LANCZOS)
    small = big.copy()
    small.thumbnail((SMALL, SMALL * 3), Image.LANCZOS)
    kb_big = save(big, os.path.join(OUT, name + '.webp'), 80)
    kb_small = save(small, os.path.join(OUT, name + '-640.webp'), 74)
    return name, big.size, small.size, kb_big, kb_small


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src_dir = sys.argv[1]
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
    manifest = json.load(open(os.path.join(HERE, 'photos.json'), encoding='utf-8'))
    sizes_path = os.path.join(HERE, 'photo-sizes.json')
    sizes = json.load(open(sizes_path)) if os.path.exists(sizes_path) else {}
    total = 0
    for e in manifest['photos']:
        if only and only not in e['out']:
            continue
        name, big, small, kb_big, kb_small = process(src_dir, e)
        sizes[name] = {'w': big[0], 'h': big[1]}
        total += kb_big + kb_small
        extra = f"   small {small[0]}x{small[1]} {kb_small // 1024:3d} KB" if small else ''
        print(f"{name:26s} {big[0]}x{big[1]} {kb_big // 1024:4d} KB{extra}")
    json.dump(sizes, open(sizes_path, 'w'), indent=1, sort_keys=True)
    print(f"total {total // 1024} KB")


if __name__ == '__main__':
    main()
