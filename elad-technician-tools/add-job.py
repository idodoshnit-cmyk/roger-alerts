#!/usr/bin/env python3
"""Add one job to the site gallery from photos the client sent.

    python3 add-job.py --title "החלפת מדחס במקרר" --device fridge  photo1.jpg photo2.jpg
    python3 add-job.py --title "ניקוי מסנן, לפני ואחרי" --device ac --before-after  before.jpg after.jpg

    --title       the client's own caption, in Hebrew (required)
    --title-en    English caption (optional; without it the Hebrew caption is shown in English too)
    --device      fridge | freezer | washer | dryer | oven | ac | winx
    --before-after  the first two photos are a before / after pair
    --date        YYYY-MM-DD (default: today). Newer jobs are shown first.
    --alt         Hebrew description of the photo, once per photo, in order (optional; default: the caption)

What it does: turns each photo into two web files in ../elad-technician/gallery/ (large + small, WebP,
all metadata such as GPS removed, black screenshot bars trimmed), and puts the job first in gallery/jobs.json.
Then run:   node build.cjs --share      (writes the cards into index.html and makes the single file to send)
            node check.cjs gallery      (optional: browser checks)

Before publishing, look at each photo: no customers' faces, house numbers, documents or screens.
"""
import argparse, datetime, json, os, re, sys
from PIL import Image, ImageOps
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
GAL = os.path.join(HERE, '..', 'elad-technician', 'gallery')
JOBS = os.path.join(GAL, 'jobs.json')
LARGE, SMALL = 1600, 640
DEVICES = ['fridge', 'freezer', 'washer', 'dryer', 'oven', 'ac', 'winx']


def trim_bars(im):
    """Cut flat black or white bars that phone screenshots add around a photo (at least 4px, at most a fifth of a side)."""
    a = np.asarray(im.convert('L')).astype(np.int16)
    h, w = a.shape

    def run(lines, limit):
        n = 0
        while n < limit and lines[n].std() < 4 and (lines[n].mean() < 20 or lines[n].mean() > 245):
            n += 1
        return n if n >= 4 else 0

    top, bottom = run(a, h // 5), run(a[::-1], h // 5)
    left, right = run(a.T, w // 5), run(a.T[::-1], w // 5)
    if top or bottom or left or right:
        return im.crop((left, top, w - right, h - bottom))
    return im


def web_photo(path, name):
    im = ImageOps.exif_transpose(Image.open(path)).convert('RGB')
    im = trim_bars(im)
    big = im.copy()
    big.thumbnail((LARGE, LARGE), Image.LANCZOS)
    small = big.copy()
    small.thumbnail((SMALL, SMALL * 3), Image.LANCZOS)
    big.save(os.path.join(GAL, name + '.webp'), 'WEBP', quality=80, method=6, exif=b'')
    small.save(os.path.join(GAL, name + '-640.webp'), 'WEBP', quality=74, method=6, exif=b'')
    return big.size


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('photos', nargs='+')
    ap.add_argument('--title', required=True)
    ap.add_argument('--title-en', default='')
    ap.add_argument('--device', required=True, choices=DEVICES)
    ap.add_argument('--before-after', action='store_true')
    ap.add_argument('--date', default=datetime.date.today().isoformat())
    ap.add_argument('--alt', action='append', default=[])
    a = ap.parse_args()
    if not re.match(r'^\d{4}-\d{2}-\d{2}$', a.date):
        sys.exit('--date must look like 2026-12-31')
    if len(a.photos) > 6:
        sys.exit('at most 6 photos per job')
    if a.before_after and len(a.photos) < 2:
        sys.exit('--before-after needs at least two photos')
    for f in a.photos:
        if not os.path.isfile(f):
            sys.exit('not found: ' + f)

    data = json.load(open(JOBS, encoding='utf-8'))
    taken = {j.get('id') for j in data['jobs']}
    n = 1
    while f"job-{a.date}-{n}" in taken:
        n += 1
    job_id = f"job-{a.date}-{n}"

    photos = []
    for i, f in enumerate(a.photos):
        name = f"{a.date.replace('-', '')}-{n}-{i + 1}"
        w, h = web_photo(f, name)
        p = {"src": f"gallery/{name}.webp", "thumb": f"gallery/{name}-640.webp", "w": w, "h": h}
        if a.before_after and i < 2:
            p["tag"] = "before" if i == 0 else "after"
        p["alt_he"] = a.alt[i] if i < len(a.alt) else ""
        p["alt_en"] = ""
        photos.append(p)
        print(f"  {os.path.basename(f)} -> gallery/{name}.webp  {w}x{h}")

    data['jobs'].insert(0, {"id": job_id, "date": a.date, "title_he": a.title, "title_en": a.title_en, "device": a.device, "photos": photos})
    json.dump(data, open(JOBS, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(f"added {job_id}: {a.title}  ({len(photos)} photos). Now run:  node build.cjs --share")


if __name__ == '__main__':
    main()
