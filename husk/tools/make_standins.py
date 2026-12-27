"""Stand-in art, rendered as pixel sprites until painted sheets replace it: the hauler (assets/hauler.png, a mecha
atlas) and the battlefield props in assets/standins/ that make_terrain.py packs with the painted ones."""
from pathlib import Path
import numpy as np
from PIL import Image
A = Path(__file__).resolve().parent.parent / 'assets'; OUT = A / 'standins'; OUT.mkdir(exist_ok=True)
PITCH, LIGHT = np.radians(27), np.array([-.55, .72, .5]); LIGHT = LIGHT / np.linalg.norm(LIGHT)
hexa = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
RUST, SALT, INK = hexa('#8a4a2a'), hexa('#d9ccb4'), np.array([22, 20, 22.])

def noise(u, v, s, seed):                                     # smooth value noise
    r = np.random.default_rng(seed).random((64, 64)); x, y = u * s, v * s; i, j = np.floor(x).astype(int), np.floor(y).astype(int); a, b = x - i, y - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    g = lambda p, q: r[p % 64, q % 64]
    return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b

def worn(c, u, v, seed, rust=.62, salt=0):
    n = noise(u + 9, v + 3, 14, seed) * .6 + noise(u, v, 34, seed + 1) * .4; c = c * (1 + (noise(u, v, 26, seed + 2) - .5) * .22)[:, None]
    c = np.where((n > rust)[:, None], RUST * (.75 + .5 * noise(u, v, 40, seed + 3))[:, None], c)
    if salt: c = np.where((v < salt * (.5 + noise(u, u, 18, seed + 4)))[:, None], SALT * (.8 + .3 * noise(u, v, 30, seed))[:, None], c)
    return c

class Shot:
    def __init__(s, px, yaw, size=420):
        s.px, s.n = px, size; s.col = np.zeros((size, size, 3)); s.z = np.full((size, size), -1e9); s.id = np.zeros((size, size), int); s.k = 0; s.c, s.s = np.cos(yaw), np.sin(yaw)
    def put(s, p, nrm, col):                                  # p: points (x right, y up, z towards the viewer) before turning
        turn = lambda q: np.stack([q[..., 0] * s.c + q[..., 2] * s.s, q[..., 1], -q[..., 0] * s.s + q[..., 2] * s.c], -1); p, nrm = turn(p), turn(np.broadcast_to(nrm, p.shape))
        sx = p[:, 0]; sy = p[:, 1] * np.cos(PITCH) - p[:, 2] * np.sin(PITCH); d = p[:, 2] * np.cos(PITCH) + p[:, 1] * np.sin(PITCH)
        keep = nrm[:, 2] * np.cos(PITCH) + nrm[:, 1] * np.sin(PITCH) > 1e-6; s.k += 1
        lum = .5 + .62 * np.clip(nrm @ LIGHT, -.25, 1); c = np.clip(col * lum[:, None], 0, 255)
        X = np.round(sx * s.px + s.n / 2).astype(int); Y = np.round(s.n * .72 - sy * s.px).astype(int); ok = keep & (X >= 0) & (X < s.n) & (Y >= 0) & (Y < s.n)
        X, Y, d, c = X[ok], Y[ok], d[ok], c[ok]; o = np.argsort(d); X, Y, d, c = X[o], Y[o], d[o], c[o]; win = d > s.z[Y, X]; X, Y, d, c = X[win], Y[win], d[win], c[win]
        s.z[Y, X] = d; s.col[Y, X] = c; s.id[Y, X] = s.k
    def box(s, x, y, z, w, h, l, tex):                        # centre x and z, foot y. tex(face, u, v, w, h) -> colours
        for f, (n, a, b) in {'front': ((0, 0, 1), w, h), 'back': ((0, 0, -1), w, h), 'right': ((1, 0, 0), l, h), 'left': ((-1, 0, 0), l, h), 'top': ((0, 1, 0), w, l)}.items():
            m, k = max(2, int(a * s.px * 1.8)), max(2, int(b * s.px * 1.8)); u, v = [q.ravel() for q in np.meshgrid(np.linspace(0, a, m), np.linspace(0, b, k))]
            P = {'front': (x - w / 2 + u, y + v, 0 * u + z + l / 2), 'back': (x + w / 2 - u, y + v, 0 * u + z - l / 2), 'right': (0 * u + x + w / 2, y + v, z + l / 2 - u), 'left': (0 * u + x - w / 2, y + v, z - l / 2 + u), 'top': (x - w / 2 + u, 0 * u + y + h, z + l / 2 - v)}[f]
            s.put(np.stack(P, -1), np.array(n, float), tex(f, u, v, a, b))
    def tube(s, x, y, z, r, h, tex, cap=None, axis='y'):
        m, k = int(6.3 * r * s.px * 2) + 8, max(2, int(h * s.px * 1.8)); a, v = [q.ravel() for q in np.meshgrid(np.linspace(0, 2 * np.pi, m), np.linspace(0, h, k))]; n = np.stack([np.cos(a), 0 * a, np.sin(a)], -1)
        p = np.stack([x + r * np.cos(a), y + v, z + r * np.sin(a)], -1); q = np.stack([(r * np.sqrt(np.linspace(0, 1, len(a)))) * np.cos(a * 37), 0 * a + h, (r * np.sqrt(np.linspace(0, 1, len(a)))) * np.sin(a * 37)], -1) + [x, y, z]
        s.put(p, n, tex('side', a * r, v, 6.28 * r, h)); s.put(q, np.array([0, 1., 0]), (cap or tex)('top', q[:, 0], q[:, 2], r, r))
    def finish(s, up=2):
        m = s.z > -1e8; c = s.col.copy(); sh = lambda a, dy, dx: np.roll(a, (dy, dx), (0, 1)); inner = np.zeros_like(m)
        for dy, dx in ((0, 1), (1, 0)): inner |= m & sh(m, dy, dx) & (s.id != sh(s.id, dy, dx)) & (abs(s.z - sh(s.z, dy, dx)) > .035)
        lit = m & sh(m, 1, 0) & (s.id != sh(s.id, 1, 0)) & ~inner; c[lit] = np.minimum(255, c[lit] * 1.22); c[inner] *= .34
        c = np.round(c / 13) * 13; ring = np.zeros_like(m)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): ring |= sh(m, dy, dx)
        c[ring & ~m] = INK; a = np.where(ring | m, 255, 0); im = np.dstack([np.clip(c, 0, 255), a]).astype(np.uint8); return np.repeat(np.repeat(im, up, 0), up, 1)

near = lambda t, d: np.abs(t) < d
def steel(col, seed, rust=.66, seam=.16, salt=0):
    def f(face, u, v, w, h):
        c = worn(np.broadcast_to(hexa(col), (len(u), 3)), u, v, seed, rust, salt); edge = (u < .016) | (u > w - .016) | (v < .016) | (v > h - .016); c[edge] *= .8
        if seam: c[near((u + 1e-4) % seam, .006) | near((v + 1e-4) % seam, .006)] *= .72
        return c
    return f
def container(col, seed):
    def f(face, u, v, w, h):
        c = worn(np.broadcast_to(hexa(col), (len(u), 3)), u, v, seed, .7); rib = (u % .062) / .062
        if face != 'top': c *= np.where(rib < .5, 1.1, .8)[:, None]
        frame = (u < .035) | (u > w - .035) | (v < .035) | (v > h - .035); c[frame] = worn(np.broadcast_to(hexa(col) * .72, (frame.sum(), 3)), u[frame], v[frame], seed + 5, .74)
        bolt = ((u < .06) | (u > w - .06)) & ((v < .06) | (v > h - .06)); c[bolt] = hexa('#c9a24a') * .85
        if face == 'front': bar = near(u - w / 2, .008) | near(u - w * .3, .007) | near(u - w * .7, .007); c[bar] = hexa('#c4beb0') * .7
        return c
    return f
def wall(col, seed, sills=(), door=False):
    def f(face, u, v, w, h):
        row = np.floor(v / .062); br = (u + (row % 2) * .06) % .12; c = np.broadcast_to(hexa(col), (len(u), 3)) * (.86 + .28 * noise(np.floor((u + (row % 2) * .06) / .12) * 1.7, row * 2.3, 1, seed))[:, None]
        c[(v % .062 < .009) | (br < .009)] *= .68; c = worn(c, u, v, seed, .8, .1); plaster = (noise(u, v, 7, seed + 6) > .52) & (face != 'top'); c[plaster] = hexa('#c9b796') * (.86 + .2 * noise(u[plaster], v[plaster], 30, seed))[:, None]
        if face in ('front', 'left', 'right', 'back'):
            for y in sills:
                for x in ((w * .27, w * .73) if w > .5 else (w / 2,)):
                    if door and face == 'front' and y < .3 and x > w / 2: continue
                    fr = near(u - x, .098) & near(v - y - .1, .13); hole = near(u - x, .075) & near(v - y - .1, .107); c[fr] = hexa('#8a7a5c'); c[hole] = hexa('#1b2a30'); c[hole & (near(u - x, .008) | near(v - y - .1, .008))] = hexa('#6d5a40')
            if door and face == 'front': fr = near(u - w * .72, .11) & (v < .36); hole = near(u - w * .72, .085) & (v < .335); c[fr] = hexa('#7a5a3a'); c[hole] = hexa('#33515a') * (.8 + .3 * (u[hole] % .05 > .012))[:, None]
        return c
    return f
def ragged(shot, x, y, z, w, l, tex, seed, high=.2, n=9, lean=1):     # a broken top edge: short columns round the rim
    r = np.random.default_rng(seed)
    for i in range(n):
        for sx, sz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            t = (i + .5) / n - .5; h = high * max(0, .55 + 1.5 * ((sx or 2 * t) * lean - (sz or 2 * t)) / 2 + .3 * r.random() - .25)      # highest at one back corner, fallen away towards the front
            if h > .03: shot.box(x + (sx * (w / 2 - .04) if sx else t * w), y, z + (sz * (l / 2 - .04) if sz else t * l), w / n if not sx else .08, h, l / n if not sz else .08, tex)
def salts(shot, seed, w=.42, n=9):
    r = np.random.default_rng(seed)
    for i in range(n): a = r.random() * 6.28; q = .05 + .07 * r.random(); shot.box(np.cos(a) * w, 0, np.sin(a) * w * .85, q, q * .7, q, steel('#e0d4bd', seed + i, .9, 0))

def save(name, im):
    ys, xs = np.nonzero(im[..., 3]); Image.fromarray(im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]).save(OUT / (name + '.png')); print(name, xs.max() - xs.min() + 1, ys.max() - ys.min() + 1)
TEAL, RED, OCH, GREY = '#3f8a86', '#a8452f', '#d29a33', '#76827f'
for i, cans in enumerate(([(0, 0, TEAL, 0), (.02, .5, RED, .05), (-.03, 1., OCH, -.04)], [(0, 0, OCH, .03), (0, .5, GREY, -.05)], [(0, 0, RED, 0), (-.02, .5, TEAL, .06), (.03, 1., GREY, -.03)], [(0, 0, GREY, -.03), (.03, .5, OCH, .04)])):
    s = Shot(117, np.radians([24, -26, -22, 28][i]))
    for j, (x, y, c, dz) in enumerate(cans): s.box(x, y, dz, .74, .5, .66, container(c, i * 9 + j))
    salts(s, i + 40); save(f'stack{i}', s.finish())
for i in range(4):
    s = Shot(117, np.radians([20, -24, -18, 26][i])); t = wall(['#a8623f', '#8f7a5e', '#9c5638', '#7f7f78'][i], 60 + i, [(.12, .56), (.14, .6, 1.04), (.13, .55), (.12, .58)][i], i % 2 == 0); h = [.92, 1.36, .74, 1.1][i]
    s.box(0, 0, 0, .8, h, .74, t); s.box(0, h * .5, 0, .84, .035, .78, steel('#8a7a5c', i, .7, 0)); ragged(s, 0, h, 0, .8, .74, wall(['#a8623f', '#8f7a5e', '#9c5638', '#7f7f78'][i], 60 + i), 90 + i, .34, lean=1 if i % 2 else -1)
    if i == 1: s.tube(.18, h, -.1, .13, .3, steel('#5d6a6c', 5, .55, .1))                    # a water tank still on the roof
    if i == 3: s.box(-.2, h, .1, .03, .5, .03, steel('#59626a', 3, .5, 0)); s.box(-.2, h + .36, .1, .26, .03, .03, steel('#59626a', 3, .5, 0)); s.box(-.2, h + .25, .1, .36, .03, .03, steel('#59626a', 3, .5, 0)); s.box(-.2, h + .46, .1, .16, .03, .03, steel('#59626a', 3, .5, 0))
    salts(s, i + 50); save(f'ruin{i}', s.finish())
for name, front in (('cageB', 0), ('cageF', 1)):              # drawn behind and in front of whoever is inside
    s = Shot(117, np.radians(18)); iron = steel('#6a7276', 8, .6, 0); r = .3
    if not front: s.box(0, 0, 0, .72, .07, .72, steel('#59626a', 9, .6, .12))
    for i in range(6):
        t = -r + i * r * .4
        for x, z in (((t, r), (r, t)) if front else ((t, -r), (-r, t))): s.box(x, .07, z, .035, .62, .035, iron)
    if front: s.box(0, .69, 0, .7, .07, .7, steel('#c98a2e', 10, .62, .12)); s.box(.0, .34, r + .02, .12, .13, .05, steel('#d2a23c', 11, .8, 0))
    im = s.finish(); OFF = im.shape[0]; Image.fromarray(im).save(OUT / (name + '_raw.png'))
b, f = [np.array(Image.open(OUT / (n + '_raw.png'))) for n in ('cageB', 'cageF')]; ys, xs = np.nonzero(b[..., 3] | f[..., 3]); box = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
for n, q in (('cageB', b), ('cageF', f)): Image.fromarray(q[box]).save(OUT / (n + '.png')); (OUT / (n + '_raw.png')).unlink()

# The hauler, from S, E, N, W, on the same grey base and in the same 256x296 cells as every machine.
def hauler(yaw):
    s = Shot(99, yaw, 300); base = steel('#4a545c', 1, .97, 0); s.box(0, -.075, 0, .62, .07, .7, base); s.box(0, -.075, 0, .7, .07, .62, base)
    def track(face, u, v, w, h):
        c = np.broadcast_to(hexa('#3a3f42'), (len(u), 3)).copy(); c[(u % .05) < .014] *= .6
        if face in ('left', 'right'):
            c[(v > .035) & (v < h - .035)] = hexa('#22282b')
            for x in np.linspace(.1, w - .1, 5): d = np.hypot(u - x, v - h / 2); c[d < .072] = hexa('#6b7478'); c[d < .046] = hexa('#8a4a2a'); c[d < .018] = hexa('#c9b796')
        return c
    for x in (-.24, .24): s.box(x, 0, 0, .15, .2, .92, track)
    s.box(0, .12, 0, .36, .12, .9, steel('#4b555b', 2, .6)); s.box(0, .22, -.14, .6, .05, .62, steel('#59626a', 3, .6, .1))
    def cab(face, u, v, w, h):
        c = steel('#d8cbb2', 4, .74, 0)(face, u, v, w, h); g = near(v - h * .66, h * .17) & (u > .05) & (u < w - .05) if face != 'back' else np.zeros(len(u), bool)
        if face != 'top': c[v < h * .3] = worn(np.broadcast_to(hexa('#d9662c'), ((v < h * .3).sum(), 3)), u[v < h * .3], v[v < h * .3], 6, .72)
        c[g] = hexa('#1f3a42'); c[g & ((u + v) % .13 < .025)] = hexa('#5fb4b3')
        if face == 'front': lamp = (np.hypot(u - .07, v - .05) < .03) | (np.hypot(u - w + .07, v - .05) < .03); c[lamp] = hexa('#ffe08a') * 1.1
        return c
    s.box(0, .22, .31, .54, .4, .27, cab); s.box(0, .62, .31, .4, .035, .2, steel('#d9662c', 7, .7, 0)); s.box(0, .16, .47, .5, .07, .05, steel('#c98a2e', 8, .6, .1))
    s.box(-.13, .27, -.2, .3, .3, .44, container(TEAL, 3)); s.box(.16, .27, -.1, .24, .22, .24, steel('#8a6a44', 12, .85, .11)); s.box(.16, .49, -.1, .2, .13, .2, steel('#7d7a55', 13, .85, .1)); s.tube(.17, .27, -.33, .095, .25, steel(RED, 14, .66, .125))
    s.tube(.23, .58, .2, .024, .24, steel('#59626a', 15, .5, 0)); s.box(-.13, .57, -.2, .04, .012, .46, steel('#2b3034', 1, .99, 0)); return s.finish()
atlas = np.zeros((1480, 1024, 4), np.uint8)
for c, yaw in enumerate((-18, 72, 162, 252)):                 # columns: faces S, E, N, W
    im = hauler(np.radians(yaw)); cx, cy = 300, round(300 * .72) * 2; cell = im[cy - 244:cy + 52, cx - 128:cx + 128]; atlas[0:296, c * 256:c * 256 + 256] = cell
Image.fromarray(atlas).quantize(200, method=2, dither=0).save(A / 'hauler.png', optimize=True)
