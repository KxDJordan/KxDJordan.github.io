"""Cut each 5x4 HUSK sheet into an aligned atlas.
Rows follow `row` in src/rules.js. Columns: faces S, E, N, W.
Every cell is 256x296 with the centre of the base at (128, 250).
The Tidewall, Marrow, Cordite, Lodestar and Choir sheets are 6x5 (down, left, up, right, wrecked) and come without bases: see `stand`."""
from pathlib import Path
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFilter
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
# A stone base like the ones the other sheets are drawn on, w pixels wide.
def base(w):
    z = 4; im = Image.new('RGBA', (CW * z, CH * z)); d = ImageDraw.Draw(im); x0, x1 = AX - w / 2, AX + w / 2
    def slab(i, y0, y1, c, fill): d.polygon([(x * z, y * z) for x, y in [(x0 + i + c, y0), (x1 - i - c, y0), (x1 - i, y0 + c), (x1 - i, y1 - c), (x1 - i - c, y1), (x0 + i + c, y1), (x0 + i, y1 - c), (x0 + i, y0 + c)]], fill=fill)
    for i, y0, y1, c, fill in [(0, 213, 289, 14, '#10151a'), (1.5, 220, 287.5, 13, '#2b3945'), (1.5, 214.5, 278, 13, '#6d7b84'), (3, 216, 276.5, 12, '#475661'), (8, 220, 271.5, 10, '#5d6a73'), (9, 221, 270.5, 10, '#38454f')]: slab(i, y0, y1, c, fill)
    a = np.array(im.resize((CW, CH), Image.LANCZOS)).astype(float); grit = np.random.default_rng(7).normal(0, 1, (CH, CW)); a[..., :3] += (ndimage.gaussian_filter(grit, .7) * 7 + ndimage.gaussian_filter(grit, 5) * 40)[..., None]
    a[..., 3] = np.where(a[..., 3] > 127, 255, 0); return np.clip(a, 0, 255).astype(np.uint8)

# One scale and base width per row, so the light, medium and heavy machines stand as tall as everyone else's.
def stand(name, scales, widths):
    im = Image.open(A / name).convert('RGBA'); m = np.array(im)[..., 3] >= 215; out = np.zeros((CH * 6, CW * 5, 4), np.uint8)
    for r, (y0, y1) in enumerate(runs(m.sum(1) > 1)):
        plate = base(widths[r]); band = np.array(im)[y0:y1]; lab, n = ndimage.label(m[y0:y1], np.ones((3, 3)))
        spots = ndimage.find_objects(lab); size = np.bincount(lab.ravel()); col = [int((s[1].start + s[1].stop) / 2 * 5 / im.width) for s in spots]; big = [max((k for k, q in enumerate(col) if q == c), key=lambda k: size[k + 1]) for c in range(5)]      # the five figures; loose bits go with the nearest
        gap = lambda a, b: max(a[1].start - b[1].stop, b[1].start - a[1].stop, 0) + max(a[0].start - b[0].stop, b[0].start - a[0].stop, 0)
        whose = np.array([-1] + [big.index(k) if k in big else min(range(5), key=lambda c: (gap(s, spots[big[c]]), abs(s[1].start - spots[big[c]][1].start))) for k, s in enumerate(spots)])[lab]
        wide = [(lambda v: v[-1] - v[0] + 5)(np.where((whose == i).any(0))[0]) for i in range(5)]
        for c, i in enumerate((0, 3, 2, 1, 4)):                       # ours run down, right, up, left, wrecked
            xs = np.where((whose == i).any(0))[0]; k = min(scales[r], (CW - 6) / (wide[4] if c == 4 else max(wide[:4]))); a = np.pad(band[:, xs[0]:xs[-1] + 1] * (whose == i)[:, xs[0]:xs[-1] + 1, None], ((2, 2), (2, 2), (0, 0)))      # drops the smoky fringe
            cell = Image.fromarray(a, 'RGBA').convert('RGBa').resize((round(a.shape[1] * k), round(a.shape[0] * k)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 0)).convert('RGBA'); a = np.array(cell); a[..., 3] = np.where(a[..., 3] >= 150, 255, 0)
            lab, _ = ndimage.label(a[..., 3] > 0, np.ones((3, 3))); a[..., 3][np.bincount(lab.ravel())[lab] < 12] = 0
            on = a[..., 3] > 0; ys = np.where(on.any(1))[0]; feet = np.where(on[ys[-1] - 34:].any(0))[0]; xs = np.where(on.any(0))[0]
            ax = (xs[0] + xs[-1]) // 2 if c == 4 else (feet[0] + feet[-1]) // 2; ax = min(max(ax, xs[-1] - (CW - AX - 1)), xs[0] + AX) if xs[-1] - xs[0] < CW else (xs[0] + xs[-1]) // 2; low = 294 if c == 4 else 269
            box = out[r * CH:(r + 1) * CH, c * CW:(c + 1) * CW]
            if c < 4:
                box[:] = plate; yy, xx = np.mgrid[:CH, :CW]; dim = 1 - .42 * np.exp(-(((xx - AX) / (widths[r] * .36)) ** 2 + ((yy - 250) / 17) ** 2) ** 2); top = (box[..., 3] > 0) & (yy < 276); box[..., :3] = np.where(top[..., None], box[..., :3] * dim[..., None], box[..., :3])
            cut = 0
            for y, x in zip(*np.where(on)):
                ty, tx = y - ys[-1] + low, x - ax + AX
                if 0 <= ty < CH and 0 <= tx < CW: box[ty, tx] = a[y, x]
                else: cut += 1
            if cut: print('cropped', name, 'row', r, 'column', c, cut, 'pixels; figure is', xs[-1] - xs[0] + 1, 'by', ys[-1] - ys[0] + 1)
    return out
save(stand('tidewall-source.webp', [1, 1, 1.06, 1.06, 1.08, 1.12], [150, 160, 166, 170, 180, 184]), 'tidewall.webp')
save(stand('choir-source.webp', [1.24, 1.24, 1.24, 1.32, 1.3, 1.16], [150, 164, 166, 166, 180, 184]), 'choir.webp')
save(stand('cordite-source.webp', [1.14, 1.12, 1.12, 1.15, 1.12, 1.06], [150, 156, 166, 170, 184, 188]), 'cordite.webp')
save(stand('marrow-source.webp', [1.06, 1.06, 1.08, 1.08, 1.08, 1.08], [160, 164, 168, 168, 180, 184]), 'marrow.webp')
save(stand('lodestar-source.webp', [1.08, 1.06, 1.08, 1.12, 1.1, 1.1], [156, 168, 168, 170, 182, 186]), 'lodestar.webp')
for name in ('salvage', 'reserve'):
    save(cut(name + '-source.png'), name + '.webp')
save(cut('drones-source.png', .72, True), 'drones.webp')         # drawn on bigger bases than the machines that carry them

save(cut('hauler-source.png', .375), 'hauler.webp')             # one row, drawn larger than the rest
