"""Cut the prop, ship and ground sheets into game art: assets/props.webp + src/props.js, assets/ground.webp."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
R = Path(__file__).resolve().parent.parent; A = R / 'assets'
NAMES = [[f'coral{i}' for i in range(4)], [f'pylon{i}' for i in range(4)], ['plate', 'crates', 'boulders', 'anchor'],
         ['coralStump', 'pylonStump', 'coralRubble', 'pylonRubble'], ['wreck0', 'wreck1', 'barrels', 'ribs']]
# The freight yard, the street, and what missions need: two to a row with four pictures each: its front, back, right and left, or four different ones (`SIDES` in src/board.js says which). The number scales it to its tile.
YARD = [[('stack', 2.4), ('ruin0', 2.45)], [('ruin1', 2.55), ('ruin2', 2.5)], [('ruin3', 2.6), ('sleepers', 2.25)], [('signal', 1.95), ('drum', 2.1)],
        [('pallets', 2.1), ('car', 2.2)], [('bricks', 2.25), ('lamp', 2.2)], [('fountain', 2.3), ('cage', 2.25)], [('cockpit', 2.25), ('beacon', 2)]]
HULL = [['hull0', 'hull1'], ['hull2', 'hull3']]              # seen from S, E, N, W

def runs(v, gap=8):
    e = np.flatnonzero(np.diff(np.r_[0, v, 0])); return [(p, q) for p, q in zip(e[::2], e[1::2]) if q - p > gap]

cells = []
def cut(sheet, names):
    a = np.array(Image.open(A / sheet).convert('RGBA')); m = a[..., 3] >= 128; a[..., 3] = np.where(m, 255, 0); a[~m] = 0
    for (y0, y1), row in zip(runs(m.sum(1) > 3), names):
        for (x0, x1), name in zip(runs(m[y0:y1].sum(0) > 2), row):
            c = a[y0:y1, x0:x1]; foot = np.flatnonzero(c[-24:, :, 3].any(0)); cells.append((name, c, int(foot[0] + foot[-1]) // 2))
cut('props-source.png', NAMES); cut('hull-source.png', HULL)
a = np.array(Image.open(A / 'props2-source.webp').convert('RGBA')); m = a[..., 3] >= 128
def grow(c, k): im = Image.fromarray(c).convert('RGBa'); c = np.array(im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 110, 0)).convert('RGBA')); c[..., 3] = np.where(c[..., 3] >= 128, 255, 0); c[c[..., 3] == 0] = 0; return c
def add(name, c): foot = np.flatnonzero(c[-(999 if name[:4] == 'lamp' else 24):, :, 3].any(0)); cells.append((name, c, int(foot[0] + foot[-1]) // 2))
for (y0, y1), row in zip(runs(m.sum(1) > 0), YARD):
    xs = runs(m[y0:y1].sum(0) > 0); assert len(xs) == 8, xs
    for n, (name, k) in enumerate(row):
        views = [(lambda ys: np.pad(a[y0 + ys[0]:y0 + ys[-1] + 1, p:q], ((1, 0), (1, 1), (0, 0))))(np.flatnonzero(m[y0:y1, p:q].sum(1) > 2)) for p, q in xs[n * 4:n * 4 + 4]]
        if name == 'stack':                                   # four different piles; the two short ones get a third box, borrowed from each other
            def third(c, o): on = np.flatnonzero(c[..., 3].any(1)); top = on[0]; seam = top + 52; box = o[seam:seam + 45]; w = min(c.shape[1], o.shape[1]); out = np.zeros((c.shape[0] - top + 45, w, 4), np.uint8); out[:seam - top] = c[top:seam, :w]; low = c[seam:, :w]; out[seam - top + 45:][:low.shape[0]] = low; b = box[:, :w]; out[seam - top:seam - top + 45] = b; return out
            views[2:] = [third(views[2], views[3]), third(views[3], views[2])]
            for i, c in enumerate(views): add(f'stack{i}', grow(c, k))
        elif name == 'cage':                                  # its second view is the one with the door open; you can see through the bars
            for v, c in zip(('cageF', 'cageOpen', 'cageB'), views): add(v, grow(c, k))
        else:                                                 # '~1' to '~3': after each quarter turn of the table, or just another one
            for v, i in (('', 0), ('~1', 3), ('~2', 1), ('~3', 2)): add(name + v, grow(views[i][:, ::-1] if name + v == 'cockpit~1' else views[i], k))      # both its sides were drawn facing right
a = Image.open(A / 'buildings-source.png').convert('RGBA'); SIZE = {'town': [1.22, 1.22, 1.12, 1.12], 'works': [1, .97, 1, .85]}      # whole, then damaged ('b'); scaled to fill a tile
big = len(cells); cut('buildings-source.png', [[f'{k}{i}{d}' for i in range(4)] for k in SIZE for d in ('', 'b')])
for n in range(big, len(cells)):
    name, c, foot = cells[n]; k = SIZE[name.rstrip('0123b')][int(name.rstrip('b')[-1])]; im = Image.fromarray(c).convert('RGBa'); c = np.array(im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA'))
    c[..., 3] = np.where(c[..., 3] >= 128, 255, 0); c[c[..., 3] == 0] = 0; cells[n] = (name, c, round(foot * k))

g = np.array(Image.open(A / 'ground-source.png').convert('RGB')); CUT = [(8, 308), (320, 620), (633, 933), (946, 1246)]
tile = lambda r, c: g[CUT[r][0]:CUT[r][1], CUT[c][0]:CUT[c][1]]
def lift(t, lo, hi):                                          # keep only what is darker than the salt, as a see-through mark
    lum = t.astype(float) @ [.3, .59, .11]; al = np.clip((np.median(lum) - lo - lum) / (hi - lo), 0, 1)
    return np.dstack([t, (al * 235).astype(np.uint8)])
cells.append(('scorch', lift(tile(3, 0), 10, 60), 150)); cells.append(('print', lift(tile(2, 3)[14:158, 150:268], 8, 45), 59))

W, x, y, row, out = 2048, 0, 0, 0, {}
cells.sort(key=lambda c: -c[1].shape[0]); atlas = np.zeros((4096, W, 4), np.uint8)
for name, c, foot in cells:
    h, w = c.shape[:2]
    if x + w + 2 > W: x, y, row = 0, y + row, 0
    atlas[y:y + h, x:x + w] = c; out[name] = [x, y, w, h, foot]; x += w + 2; row = max(row, h + 2)
H = y + row; Image.fromarray(atlas[:H]).save(A / 'props.webp', quality=92, method=6)
(R / 'src/props.js').write_text('// Written by tools/make_terrain.py. Each prop: x, y, w, h in assets/props.webp, then the middle of its foot.\n'
    f'export const SIZE = [{W}, {H}];\nexport const PROPS = {json.dumps(out)};\n')
sheet = Image.new('RGB', (1024, 2048))                         # rows 0 to 3 are the salt, 4 to 7 the yard and the street
for r in range(4):
    for c in range(4): sheet.paste(Image.fromarray(tile(r, c)).resize((256, 256), Image.LANCZOS), (c * 256, r * 256))
g = np.array(Image.open(A / 'ground2-source.png').convert('RGB'))
for r in range(4):
    for c in range(4):
        t = tile(r, c)
        if (r, c) == (3, 0): t = g[950:1206, CUT[0][0]:CUT[0][1]]      # exactly four sleepers, so track joins end to end
        sheet.paste(Image.fromarray(t).resize((256, 256), Image.LANCZOS), (c * 256, 1024 + r * 256))
sheet.save(A / 'ground.webp', quality=88, method=6)
print(W, H, {f: (A / f).stat().st_size // 1024 for f in ('props.webp', 'ground.webp')})
