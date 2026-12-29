"""Cut each 5x4 HUSK sheet into an aligned atlas.
Rows follow `row` in src/rules.js. Columns: faces S, E, N, W.
Every cell is 256x296 with the middle of the machine's footing at (128, 250).
The Tidewall, Marrow, Cordite, Lodestar and Choir sheets are 6x5 (down, left, up, right, wrecked) and stand without bases: see `stand`."""
from pathlib import Path
import numpy as np
from scipy import ndimage
from PIL import Image, ImageFilter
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
# These stand straight on the ground, with no base. One scale per row, so the light, medium and heavy machines stand as tall as everyone else's.
def stand(name, scales, look=lambda im: im):      # look: repaints the sheet first, without touching its outline
    im = look(Image.open(A / name).convert('RGBA')); m = np.array(im)[..., 3] >= 215; out = np.zeros((CH * 6, CW * 5, 4), np.uint8)
    for r, (y0, y1) in enumerate(runs(m.sum(1) > 1)):
        band = np.array(im)[y0:y1]; lab, n = ndimage.label(m[y0:y1], np.ones((3, 3)))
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
            cut = 0
            for y, x in zip(*np.where(on)):
                ty, tx = y - ys[-1] + low, x - ax + AX
                if 0 <= ty < CH and 0 <= tx < CW: box[ty, tx] = a[y, x]
                else: cut += 1
            if cut: print('cropped', name, 'row', r, 'column', c, cut, 'pixels; figure is', xs[-1] - xs[0] + 1, 'by', ys[-1] - ys[0] + 1)
    return out
save(stand('tidewall-source.webp', [1, 1, 1.06, 1.06, 1.08, 1.12]), 'tidewall.webp')
save(stand('choir-source.webp', [1.24, 1.24, 1.24, 1.32, 1.3, 1.16]), 'choir.webp')
save(stand('cordite-source.webp', [1.14, 1.12, 1.12, 1.15, 1.12, 1.06]), 'cordite.webp')
save(stand('marrow-source.webp', [1.06, 1.06, 1.08, 1.08, 1.08, 1.08]), 'marrow.webp')
save(stand('lodestar-source.webp', [1.08, 1.06, 1.08, 1.12, 1.1, 1.1]), 'lodestar.webp')
# The player's own machines are painted in the company's colours. Their sheets are lime for the main colour and magenta for the
# secondary, kept in the atlas as paint: pure green for main, pure blue for secondary, as bright as the plate was (200 is the plain
# coat, more is a highlight). See src/paint.js. Orange is their lights and sensors, and stays orange.
def hsv(rgb): q = np.array(Image.fromarray(rgb).convert('HSV')).astype(float); return q[..., 0] * 360 / 256, q[..., 1] / 255, q[..., 2]
def sort(im):                                                          # each pixel as red (neither), green (main) or blue (secondary)
    a = np.array(im); h, s, v = hsv(a[..., :3]); near = lambda m, n: ndimage.binary_dilation(m, np.ones((3, 3)), n); tint = (s > .33) & (v > 34) & (a[..., 3] > 60)
    main = tint & (h >= 50) & (h < 170); second = tint & ((h >= 308) | (h < 5)); amber = tint & (h >= 5) & (h < 50)
    lamp = (s > .78) & (v > 165) & (h > 12) & (h < 42); blur = amber & ~lamp & near(main & (v > 90), 2) & near(second & (v > 90), 2); main |= blur & (h >= 26); second |= blur & (h < 26)      # where lime meets magenta the picture smears into a duller, false orange
    main |= amber & ~blur & (h >= 42) & near(main, 1); second |= amber & ~blur & (h < 13) & near(second, 1)
    return Image.fromarray(np.dstack([np.where(main | second, 0, 255), main * 255, second * 255, a[..., 3]]).astype(np.uint8), 'RGBA')
def coat(name, scales):
    a, who = stand(name, scales), stand(name, scales, sort).astype(int); on = a[..., 3] > 0; h, s, v = hsv(a[..., :3]); main = on & (who[..., 1] > who[..., 0]) & (who[..., 1] >= who[..., 2]); second = on & ~main & (who[..., 2] > who[..., 0])
    for m in (main, second):                                           # no lone specks of paint, and no pinholes in it
        few = ndimage.convolve(m.astype(int), np.ones((3, 3), int)); m &= few > 2
    shade = np.where(v < 226, v / 226 * 200, 200 + (v - 226) / 29 * 22 + np.clip(.7 - s, 0, .5) * 70).clip(8, 250); bare = on & ~main & ~second; rgb = a[..., :3].astype(float)
    grey = bare & ~((h > 8) & (h < 50) & (s > .5) & (v > 70)); rgb[grey] = (rgb[grey] @ [.3, .4, .3])[:, None] * [1.02, 1, .98]      # no stray light left on the bare metal
    rgb[~bare] = 0; im = Image.fromarray(np.dstack([rgb.clip(0, 255).astype(np.uint8), bare.astype(np.uint8) * 255])); body = np.array(im.quantize(150, method=2, dither=0).convert('RGBA')); out = np.zeros_like(a); out[bare] = body[bare]; tone = (np.round(shade / 5) * 5).astype(np.uint8)
    out[main] = 0; out[second] = 0; out[..., 1][main] = tone[main]; out[..., 2][second] = tone[second]; out[on, 3] = 255
    return out
free = np.vstack([coat('free-source.webp', [1.3, 1.3, 1.3, 1.32, 1.34, 1.32]), coat('free2-source.webp', [1.06, 1.1, 1.08, 1.17, 1.16, .95])])
Image.fromarray(free).save(A / 'free.webp', lossless=True, quality=100, method=6, exact=True)
save(cut('drones-source.png', .72, True), 'drones.webp')         # drawn on bigger bases than the machines that carry them

save(cut('hauler-source.png', .375), 'hauler.webp')             # one row, drawn larger than the rest
