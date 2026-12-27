# Cuts the portrait and helmet sheets (8 x 5 busts on transparency) into even grids: assets/pilots.webp and assets/helmets.webp, 144 x 144 a cell, shoulders on the bottom edge.
from PIL import Image
import numpy as np, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'))
def runs(v):
    out, s = [], None
    for k, x in enumerate(list(v) + [False]):
        if x and s is None: s = k
        if not x and s is not None: out.append((s, k)); s = None
    return [r for r in out if r[1] - r[0] > 40]
for name in ('pilots', 'helmets'):
    src = Image.open(name + '-source.webp').convert('RGBA'); a = np.asarray(src).copy(); a[a[..., 3] < 40] = 0; on = a[..., 3] > 0
    C = 144; sheet = Image.new('RGBA', (C * 8, C * 5)); n = 0
    for j, (y0, y1) in enumerate(runs(on.any(1))):
        for i, (x0, x1) in enumerate(runs(on[y0:y1].any(0))):
            rows = np.where(on[y0:y1, x0:x1].any(1))[0]; t, b = y0 + rows[0], y0 + rows[-1] + 1
            cut = Image.fromarray(a[t:b, x0:x1]); assert cut.width <= C and cut.height <= C, cut.size
            sheet.paste(cut, (i * C + (C - cut.width) // 2, j * C + C - cut.height)); n += 1
    assert n == 40, n
    sheet.save(name + '.webp', lossless=True, method=6); print(n, name, os.path.getsize(name + '.webp') // 1024, 'KB')
