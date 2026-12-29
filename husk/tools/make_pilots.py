# Cuts the portrait and helmet sheets (8 x 5 busts on transparency) into even grids, 144 x 144 a cell, shoulders on the bottom edge:
# assets/pilots.webp   0-79 the two open sheets, 80-119 the Tidewall Authority, 120-154 House Lodestar
# assets/helmets.webp  0-39 the helmet sheet, 40-44 the five sealed helmets from the Lodestar sheet
from PIL import Image
import numpy as np, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'))
C, SEALED = 144, {0, 8, 12, 21, 36}
def runs(v, least):
    out, s = [], None
    for k, x in enumerate(list(v) + [False]):
        if x and s is None: s = k
        if not x and s is not None: out.append((s, k)); s = None
    return [r for r in out if r[1] - r[0] > least]
def busts(part):
    im = Image.open(part + '-source.webp').convert('RGBA'); a = np.asarray(im).copy(); a[a[..., 3] < 40] = 0; on = a[..., 3] > 0; out = []
    rows = runs(on.sum(1) > 2, 40)
    if len(rows) != 5: rows = [(k * im.height // 5, (k + 1) * im.height // 5) for k in range(5)]
    for y0, y1 in rows:
        cols = runs(on[y0:y1].sum(0) > 2, 40)
        if len(cols) != 8: cols = [(k * im.width // 8, (k + 1) * im.width // 8) for k in range(8)]
        for x0, x1 in cols:
            ys, xs = np.where(on[y0:y1, x0:x1]); out.append(Image.fromarray(a[y0 + ys.min():y0 + ys.max() + 1, x0 + xs.min():x0 + xs.max() + 1]))
    assert len(out) == 40, (part, len(out)); k = min(1, C / max(max(b.size) for b in out)); print(part, 'scale', round(k, 3))
    return [b if k == 1 else b.convert('RGBa').resize((int(b.width * k), int(b.height * k)), Image.LANCZOS).convert('RGBA') for b in out]
tide, lode = busts('pilots-tidewall'), busts('pilots-lodestar')
for name, l in (('pilots', busts('pilots') + busts('pilots2') + tide + [b for i, b in enumerate(lode) if i not in SEALED]), ('helmets', busts('helmets') + [lode[i] for i in sorted(SEALED)])):
    sheet = Image.new('RGBA', (C * 8, C * -(-len(l) // 8)))
    for n, b in enumerate(l): sheet.paste(b, (n % 8 * C + (C - b.width) // 2, n // 8 * C + C - b.height))
    sheet.save(name + '.webp', quality=92, alpha_quality=100, method=6); print(len(l), name, sheet.size, os.path.getsize(name + '.webp') // 1024, 'KB')
