// Renders fx/*.js with the Pixel FX forge engine into one trimmed, packed sheet: assets/fx.webp + src/fx.js.
// node tools/bake_fx.mjs [contact-sheet-folder]
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import vm from 'node:vm'; import zlib from 'node:zlib';
globalThis.window = globalThis; const at = p => new URL('../' + p, import.meta.url);
for (const f of ['pfxcore', 'engine']) vm.runInThisContext(fs.readFileSync(at(`tools/pixelfx/${f}.js`), 'utf8'), { filename: f });
const LIST = [];
// These are baked in greys. The game colours them as it draws, so every weapon can have its own (src/arms.js).
for (const [file, prefix, kinds] of [['shot', '', 'pellet round tracer slug shell spike bolt orb pulse coil well'], ['muzzle', '', 'jet fan brake ring charge'], ['beam', 'beam-', 'line lance helix pair'], ['blade', '', 'slash cut sweep cleave hook cross stab thrust flurry'],
  ['blow', '', 'punch bash slam ram stomp claw drill'], ['splash', '', 'plasma zap pierce sizzle pull prick']]) for (const kind of kinds.split(' ')) LIST.push([prefix + kind, file, { kind }]);
for (const kind of 'metal stone brick wood coral salt glass'.split(' ')) LIST.push(['chip-' + kind, 'chip', { kind }]);
LIST.push(['rocket', 'missile', {}], ['brass', 'brass', {}], ['brassBig', 'brass', { big: 1 }]);
LIST.push(['grenade', 'missile', { grenade: 1 }], ['puff', 'puff', {}], ['graze', 'spark', { level: 0 }], ['hit', 'spark', { level: 1 }], ['hit2', 'spark', { level: 1, seed: 21 }], ['critical', 'spark', { level: 2 }],
  ['guard', 'guard', {}], ['dirt', 'dirt', {}], ['dust', 'dirt', { big: 1 }], ['pop', 'blast', { size: .55, plates: 9 }], ['blast', 'blast', {}], ['warhead', 'warhead', {}], ['warhead2', 'warhead', { seed: 23 }]);

for (const kind of ['burn', 'shock', 'leak', 'stag', 'breach', 'pin']) LIST.push(['ail-' + kind, 'ail', { kind }], ['onset-' + kind, 'onset', { kind }]);
LIST.push(['smoke', 'smoke', {}], ['smoke2', 'smoke', { seed: 17, n: 13 }]);

const out = {}, cells = []; let bad = 0;
for (const [name, file, options] of LIST) {
  const mod = PFXGEN.loadEffect(fs.readFileSync(at(`fx/${file}.js`), 'utf8')), r = PFXGEN.render(mod, { bg: 'none', actor: false, options }), warn = PFXGEN.check(mod, r).filter(w => !/ms to draw/.test(w) && !(file === 'beam' && /spills/.test(w)))   /* a beam runs off both ends on purpose */;
  if (warn.length) { bad++; console.log(name + ':', warn.join(' ')); }
  const e = out[name] = { fps: r.fps, loop: r.loop, f: [] };
  r.frames.forEach((q, i) => {
    let x0 = r.w, y0 = r.h, x1 = -1, y1 = -1; const c = q.clear;
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const j = (y * r.w + x) * 4; if (c[j + 3] < 10) c.fill(0, j, j + 4); else { c[j + 3] = Math.min(255, Math.round(c[j + 3] / 17) * 17); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    if (x1 < 0) return e.f[i] = 0;
    cells.push({ e, i, c, W: r.w, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1, ox: x0 - r.pivot[0], oy: r.pivot[1] - y1 - 1 });
  });
}
const S = 2048, G = 1; let X = 0, Y = 0, row = 0; cells.sort((a, b) => b.h - a.h || b.w - a.w);
for (const k of cells) { if (X + k.w + G > S) { X = 0; Y += row; row = 0; } k.x = X; k.y = Y; X += k.w + G; row = Math.max(row, k.h + G); }
const HT = Y + row, raw = Buffer.alloc((S * 4 + 1) * HT);
for (const k of cells) { for (let y = 0; y < k.h; y++) for (let x = 0; x < k.w * 4; x++) raw[(k.y + y) * (S * 4 + 1) + 1 + k.x * 4 + x] = k.c[((k.y0 + y) * k.W + k.x0) * 4 + x]; k.e.f[k.i] = [k.x, k.y, k.w, k.h, k.ox, k.oy]; }
const chunk = (t, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, d.length + 8)), d.length + 8); return b; };
const ih = Buffer.alloc(13); ih.writeUInt32BE(S); ih.writeUInt32BE(HT, 4); ih.set([8, 6, 0, 0, 0], 8);
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
fs.writeFileSync(at('assets/fx.png'), png);      // then repacked as WebP, which is a third smaller and loses nothing (needs Python with Pillow)
execFileSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], lossless=True, quality=100, method=6, exact=True)', at('assets/fx.png').pathname, at('assets/fx.webp').pathname]); fs.rmSync(at('assets/fx.png'));
fs.writeFileSync(at('src/fx.js'), `// Written by tools/bake_fx.mjs. Each frame: x, y, w, h in assets/fx.webp, then its left and bottom edge from the anchor (y up).\nexport const SHEET = [${S}, ${HT}];\nexport const FX = ${JSON.stringify(out)};\n`);
console.log(LIST.length, 'effects,', cells.length, 'frames,', `${S}x${HT},`, (png.length / 1024 | 0) + ' KB', bad ? bad + ' WITH WARNINGS' : 'all checks pass');
