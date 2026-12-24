#!/usr/bin/env python3
"""Pack rendered frames into the sprite sheets the site plays (xmas/*.webp + xmas/sheets.json).
   python3 tools/xmas3d/pack.py <frames-folder>"""
import json, os, sys, glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
F = sys.argv[1]; ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); OUT = os.path.join(ROOT, 'xmas'); os.makedirs(OUT, exist_ok=True)
load = lambda n: [Image.open(p).convert('RGBA') for p in sorted(glob.glob(f'{F}/{n}-*.png'))]
def box(ims, pad=6):
    bs = [i.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox() for i in ims]
    w, h = ims[0].size
    return max(0, min(b[0] for b in bs) - pad), max(0, min(b[1] for b in bs) - pad), min(w, max(b[2] for b in bs) + pad), min(h, max(b[3] for b in bs) + pad)
SHEETS = {}
def sheet(name, ims, bb, cols, width, q=80):
    ims = [i.crop(bb) for i in ims]; h = round(width * ims[0].height / ims[0].width)
    ims = [i.resize((width, h), Image.LANCZOS) for i in ims]; rows = -(-len(ims) // cols)
    s = Image.new('RGBA', (width * cols, h * rows))
    for k, i in enumerate(ims): s.paste(i, (k % cols * width, k // cols * h))
    s.save(f'{OUT}/{name}.webp', quality=q, method=4, alpha_quality=85)
    SHEETS[name] = dict(n=len(ims), cols=cols, w=width, h=h)
fl, em = load('flight'), load('empty'); fb = box(fl + em); print('flight crop', fb, fl[0].size)
bl, rd = load('blue'), load('red'); bb = box(bl + rd); bb = (bb[0], 0, bb[2], bb[3]); print('bauble crop', bb, bl[0].size)
gf, dz, fa = load('gift'), load('dozer'), load('fall'); gb, db = box(gf), box(dz); print('gift crop', gb, 'dozer crop', db, dz[0].size)
bu = load('bulb')
W = fb[2] - fb[0]
jobs = [('flight', fl, fb, 4, W, 80), ('flight-m', fl, fb, 4, 520, 66), ('empty', em, fb, 4, W, 80), ('empty-m', em, fb, 4, 520, 66), ('blue', bl, bb, 5, 310, 78), ('red', rd, bb, 5, 310, 78),
        ('gift', gf, gb, 5, gb[2] - gb[0], 82), ('dozer', dz, db, 4, 300, 82), ('fall', fa, (0, 0, 360, 360), 4, 300, 80), ('bulbs', bu, (0, 0, *bu[0].size), 10, bu[0].width, 90)]
with ThreadPoolExecutor(6) as ex: list(ex.map(lambda j: sheet(*j), jobs))
json.dump(SHEETS, open(f'{OUT}/sheets.json', 'w'), indent=1, sort_keys=True)
for n in sorted(SHEETS): print(f'{n:10} {os.path.getsize(f"{OUT}/{n}.webp") / 1024:6.0f} KB', SHEETS[n])
