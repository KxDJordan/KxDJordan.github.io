"""Cut each 5x4 HUSK sheet into an aligned atlas, plus a repainted Tidewall set for the player.
Rows follow `row` in src/rules.js. Columns: faces S, E, N, W.
Every cell is 256x296 with the centre of the base at (128, 250)."""
from pathlib import Path
import numpy as np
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

def cut(name):
    src = np.array(Image.open(A / name).convert('RGBA'))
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
            for y, x in zip(*np.where(mm)):
                ty, tx = y - ay + AY, x - ax + AX
                if 0 <= ty < CH and 0 <= tx < CW: atlas[r * CH + ty, c * CW + tx] = cell[y, x]
    return atlas

def save(a, name):
    Image.fromarray(a).quantize(255, method=2, dither=0).save(A / name, optimize=True)
save(cut('marrow-source.png'), 'marrow.png')
atlas = cut('tidewall-source.png')
save(atlas, 'tidewall.png')

rgb = atlas[..., :3].astype(float) / 255
mx, mn = rgb.max(-1), rgb.min(-1); d = mx - mn
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
cool = (B > R) & (G > R)
sat = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
visor = cool & (sat > .6) & (mx > .55)
yy = np.arange(CH * 5)[:, None] % CH                     # keep the slate bases slate
paint = cool & (sat > np.where(yy > AY - 42, .5, .33)) & (mx > .24) & ~visor
out = rgb.copy()
out[paint] = np.clip(mx[paint][:, None] * np.array([1.42, .56, .34]), 0, 1)
out[visor] = np.clip(mx[visor][:, None] * np.array([1.05, .80, .28]), 0, 1)
co = atlas.copy(); co[..., :3] = (out * 255).astype(np.uint8)
save(co, 'company.png')
