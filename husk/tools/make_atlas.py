"""Cut each 5x4 HUSK sheet into an aligned atlas.
Rows follow `row` in src/rules.js. Columns: faces S, E, N, W.
Every cell is 256x296 with the centre of the base at (128, 250)."""
from pathlib import Path
import numpy as np
from scipy import ndimage
from PIL import Image
A = Path(__file__).resolve().parent.parent / 'assets'
CW, CH, AX, AY = 256, 296, 128, 250

def runs(v, gap=8):
    out, s = [], None
    for i, x in enumerate(list(v) + [False]):
        if x and s is None: s = i
        if not x and s is not None:
            if i - s > gap: out.append((s, i))
            s = None
    return out

# Loose specks and the coloured fringe some sheets carry around each figure.
def clean(src):
    a, rgb = src[..., 3], src[..., :3].astype(int); src[..., 3] = np.where(a >= 235, a, 0)
    for _ in range(3):                                          # peel saturated or grey fringe pixels, but only from the outside in
        m = src[..., 3] > 0; p = np.pad(m, 1); edge = m & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
        hi, lo = rgb.max(2), rgb.min(2); odd = ((rgb[..., 1] > rgb[..., 0] * .92) & (hi - lo > 50) & (rgb[..., 2] < 60)) | ((hi - lo > 110) & (lo < 25) & (rgb[..., 1] < 70)) | (abs(rgb[..., 0] - 128) + abs(rgb[..., 1] - 128) + abs(rgb[..., 2] - 128) < 30)
        src[..., 3][edge & odd] = 0
    lab, n = ndimage.label(src[..., 3] > 0, np.ones((3, 3))); size = np.bincount(lab.ravel()); src[..., 3][size[lab] < 400] = 0
    return src

def cut(name, scale=1, noisy=False):
    im = Image.open(A / name).convert('RGBA')
    if noisy: im, noisy = Image.fromarray(clean(np.array(im))), False
    if scale != 1: im = im.convert('RGBa').resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS).convert('RGBA')
    src = np.array(im)
    src[..., 3] = np.where(src[..., 3] >= 128, 255, 0)
    atlas = np.zeros((CH * 5, CW * 4, 4), np.uint8)
    m = src[..., 3] > 0
    for r, (y0, y1) in enumerate(runs(m.sum(1) > 3)):
        for c, (x0, x1) in enumerate(runs(m[y0:y1].sum(0) > 2)):
            cell = src[y0:y1, x0:x1]
            mm = cell[..., 3] > 0
            rows = np.where(mm.sum(1) > 40)[0]
            bot = rows.max()
            bx = np.where(mm[bot - 14:bot - 4].any(0))[0]      # front lip of the base
            ax, ay = (bx.min() + bx.max()) // 2, bot - 38
            ax = min(max(ax, cell.shape[1] - CW + AX + 1), AX - 1)   # nudge wide poses so nothing is cropped
            for y, x in zip(*np.where(mm)):
                ty, tx = y - ay + AY, x - ax + AX
                if 0 <= ty < CH and 0 <= tx < CW: atlas[r * CH + ty, c * CW + tx] = cell[y, x]
    return atlas

def save(a, name):                                            # 255 colours, then packed without losing a pixel
    Image.fromarray(a).quantize(255, method=2, dither=0).convert('RGBA').save(A / name, lossless=True, quality=100, method=6, exact=True)
for name in ('salvage', 'reserve', 'tidewall', 'marrow', 'cordite', 'choir'):
    save(cut(name + '-source.png'), name + '.webp')
save(cut('lodestar-source.png', noisy=True), 'lodestar.webp')
save(cut('drones-source.png', .72, True), 'drones.webp')         # drawn on bigger bases than the machines that carry them

save(cut('hauler-source.png', .375), 'hauler.webp')             # one row, drawn larger than the rest
