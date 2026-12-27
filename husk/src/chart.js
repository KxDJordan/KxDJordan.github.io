// Paints the Pan: one picture of the drained seabed for the chart screen, made fresh for each tide and kept until the ground changes.
import { PROPS } from './props.js';

export const MW = 500, TOP = 46, CH = 88, CW = 100, MH = TOP + CH * 6;      // the map in its own units: a strip of sea, then five places by six
const INK = { tidewall: [20, 158, 178], marrow: [74, 104, 134], cordite: [232, 62, 60], choir: [150, 78, 222] }, PIX = 4;
const hash = (...a) => { let h = 2166136261; for (const ch of a.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Places sit a little off the square, so the map does not read as a grid.
export const spot = q => ({ x: (q.x + .5) * CW + (hash(q.name, 1) - .5) * 26, y: TOP + (q.y + .5) * CH + (hash(q.name, 2) - .5) * 16 });
const noise = (x, y, s) => { const f = (i, j) => hash(i, j, s), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b; };

// What stands on each kind of ground: [prop, dx, dy, height, mirrored].
const SETS = {
  wreck: [[['hull0', 0, 20, 40], ['plate', -30, 27, 17]], [['hull2', 2, 20, 40], ['anchor', 32, 28, 17]], [['hull1', -10, 18, 50], ['pylonRubble', 24, 25, 16]], [['ribs', -16, 14, 28], ['hull3', 16, 22, 42]], [['hull0', 0, 18, 37, 1], ['boulders', 30, 28, 15]]],
  coral: [[['coral0', -20, 12, 46], ['coral3', 14, 14, 54], ['coralStump', -4, 25, 20]], [['coral1', 18, 12, 52], ['coral2', -14, 16, 44], ['coralRubble', 12, 27, 18]], [['coral3', -18, 12, 50, 1], ['coral0', 6, 18, 42], ['coral2', 26, 22, 34]]],
  depot: [[['pylon0', -20, 14, 62], ['barrels', 8, 18, 26], ['barrels', 27, 26, 20, 1]]], market: [[['pylon2', 26, 10, 54], ['crates', -28, 24, 24], ['barrels', 6, 28, 17]]],
  ridge: [[['boulders', -18, 12, 34], ['boulders', 14, 16, 42, 1], ['boulders', -4, 25, 19]]],
  salt: [[], [], [['ribs', 6, 14, 20]], [['anchor', -8, 14, 19]], [['pylon3', 10, 12, 40]], []],
};

export function paint(c, maps) {
  const K = 2, cv = document.createElement('canvas'); cv.width = MW * K; cv.height = MH * K; const g = cv.getContext('2d'); g.scale(K, K); g.imageSmoothingQuality = 'high';
  const at = c.chart.map(q => ({ ...q, ...{ px: spot(q).x, py: spot(q).y } })), ground = maps.ground.image, props = maps.props.image, tile = (i, j, x, y, w, h = w) => g.drawImage(ground, i * 256 + 3, j * 256 + 3, 250, 250, x, y, w, h);
  for (let y = 0; y * 84 < MH; y++) for (let x = 0; x < 6; x++) tile(Math.floor(hash(x, y, 'g') * 4), 0, x * 84, y * 84, 84.5);
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = '#ffd99a'; g.fillRect(0, 0, MW, MH); g.globalCompositeOperation = 'source-over';
  // Decals fade out at the rim, so nothing shows a square edge.
  const soft = (i, j, x, y, w, alpha = 1) => { const t = document.createElement('canvas'); t.width = t.height = 200; const q = t.getContext('2d'); q.drawImage(ground, i * 256 + 3, j * 256 + 3, 250, 250, 0, 0, 200, 200); q.globalCompositeOperation = 'destination-in'; const r = q.createRadialGradient(100, 100, 45, 100, 100, 99); r.addColorStop(0, '#000'); r.addColorStop(1, '#0000'); q.fillStyle = r; q.fillRect(0, 0, 200, 200); g.globalAlpha = alpha; g.drawImage(t, x - w / 2, y - w * .42, w, w * .84); g.globalAlpha = 1; };
  for (const q of at) { const [i, j] = { salt: [0, 1], wreck: [1, 2], coral: [3, 1], depot: [1, 3], market: [2, 3], ridge: [1, 1] }[q.kind]; soft(i, j, q.px, q.py + 8, q.kind === 'market' ? 92 : 112); if (q.land) soft(0, 3, q.px + 14, q.py + 14, 70, .85); }
  for (const q of at) if (hash(q.name, 7) < .2 && q.kind === 'salt') soft(0, 2, q.px - 6, q.py + 10, 118);

  // Whose ground is whose: every speck belongs to the nearest place, with the lines shaken so they wander like a coast.
  const w = MW / PIX, h = Math.ceil(MH / PIX), own = new Int16Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x * PIX + (noise(x / 9, y / 9, 'a') - .5) * 46 + (noise(x / 3.5, y / 3.5, 'c') - .5) * 12, Y = y * PIX + (noise(x / 9, y / 9, 'b') - .5) * 46 + (noise(x / 3.5, y / 3.5, 'd') - .5) * 12; let b = 0, d = 1e9;
    for (let i = 0; i < at.length; i++) { const e = (at[i].px - X) ** 2 + ((at[i].py - Y) * 1.12) ** 2; if (e < d) { d = e; b = i; } } own[y * w + x] = b;
  }
  const lay = document.createElement('canvas'); lay.width = w; lay.height = h; const l = lay.getContext('2d'), im = l.createImageData(w, h), D = im.data, get = (x, y) => at[own[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))]];
  const high = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = get(x, y), n = [get(x + 1, y), get(x, y + 1), get(x - 1, y), get(x, y - 1)], k = (y * w + x) * 4, col = INK[q.owner]; let rgb = col || [120, 96, 66], a = col ? 46 : 0;
    const edge = n.some(z => z.owner !== q.owner), wide = [get(x + 2, y), get(x, y + 2), get(x - 2, y), get(x, y - 2), get(x + 3, y), get(x - 3, y)].some(z => z.owner !== q.owner);
    if (edge) a = col ? 235 : 0; else if (wide && col) a = 112; else if (n.slice(0, 2).some(z => z !== q) && (x + y) % 3) { rgb = [70, 48, 30]; a = 62; }
    if (q.kind === 'ridge') { const under = [1, 2, 3].find(d => get(x, y + d).kind !== 'ridge'), over = get(x, y - 1).kind !== 'ridge' || get(x - 1, y).kind !== 'ridge'; if (under) { rgb = under === 3 ? [120, 92, 62] : [78, 56, 40]; a = 235; } else if (over) { rgb = [255, 250, 236]; a = 210; } else if (!edge && !wide) { rgb = [255, 250, 236]; a = 74; } }
    else if ([1, 2].some(d => get(x, y - d).kind === 'ridge')) { rgb = [50, 32, 22]; a = Math.max(a, 96); }
    D[k] = rgb[0]; D[k + 1] = rgb[1]; D[k + 2] = rgb[2]; D[k + 3] = a;
  }
  l.putImageData(im, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(lay, 0, 0, w * PIX, h * PIX); g.imageSmoothingEnabled = true;

  // Everything that stands up, back to front.
  const stand = []; for (const q of at) { const set = SETS[q.kind][Math.floor(hash(q.name, 3) * SETS[q.kind].length)]; for (const [n, dx, dy, tall, flip] of set) stand.push([q.py + dy, n, q.px + dx, tall, flip]); if (q.kind === 'market') stand.push([q.py + 20, 'tent', q.px - 6, 27]); if (q.land) stand.push([q.py + 30, hash(q.name, 5) < .5 ? 'wreck0' : 'wreck1', q.px + 24, 17]); }
  for (const r of c.graves || []) { const q = at.find(z => z.name === r.at); if (q && !r.lost) stand.push([q.py + 31, 'grave', q.px - 26 - 9 * (stand.filter(z => z[1] === 'grave' && Math.abs(z[2] - q.px) < 50).length), 15]); }
  for (const [y, n, x, tall, flip] of stand.sort((a, b) => a[0] - b[0])) {
    const p = PROPS[n], wide = p ? p[2] * tall / p[3] : tall * 1.4; g.fillStyle = '#2a180f55'; g.beginPath(); g.ellipse(x + wide * .08, y - 1, wide * .52, Math.max(3, tall * .1), 0, 0, 7); g.fill();
    if (n === 'tent') { for (let i = 0; i < 3; i++) { const X = x - 20 + i * 14, c1 = ['#d9482b', '#2f9aa8', '#e9b949'][i]; g.fillStyle = '#23323a'; g.fillRect(X, y - 13, 12, 13); g.fillStyle = '#f2e6cd'; g.fillRect(X - 1, y - 19, 14, 7); g.fillStyle = c1; for (let s = 0; s < 14; s += 4) g.fillRect(X - 1 + s, y - 19, 2, 7); g.fillRect(X - 1, y - 21, 14, 2); } continue; }
    if (n === 'grave') { g.fillStyle = '#3a2a20'; g.fillRect(x - 2, y - 15, 4, 15); g.fillRect(x - 6, y - 12, 12, 4); g.fillStyle = '#e9dcc0'; g.fillRect(x - 1, y - 14, 2, 13); g.fillRect(x - 5, y - 11, 10, 2); continue; }
    g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(props, p[0], p[1], p[2], p[3], -wide / 2, -tall, wide, tall); g.restore();
  }
  const v = g.createRadialGradient(MW / 2, MH / 2, MH * .4, MW / 2, MH / 2, MH * .8); v.addColorStop(0, '#2a140000'); v.addColorStop(1, '#2a140048'); g.fillStyle = v; g.fillRect(0, 0, MW, MH);
  return cv;
}
export const stamp = c => [c.tide, c.name && c.chart.map(q => q.name[0] + q.kind[0] + (q.owner || '-')[0] + (q.land ? 1 : 0)).join(''), c.graves.filter(z => !z.lost).length].join('/');

// Where a hunter shows on the map: as many places back along your tracks as they have stages still to climb, or coming in from their own side.
const HOME = { tidewall: [0, -1], marrow: [-1, 0], cordite: [1, 0], choir: [0, 1] };
export function behind(c, e, stage) {
  const n = 3 - stage, path = (c.path || []).slice(-n), p = path.length === n && path[0]; if (p) return { x: p[0], y: p[1] };
  const [dx, dy] = HOME[e.foe] || HOME.choir, clip = (v, m) => Math.min(m, Math.max(0, v)); let x = clip(c.x + dx * n, 4), y = clip(c.y + dy * n, 5); if (x === c.x && y === c.y) { x = clip(c.x + (c.x > 2 ? -n : n), 4); } return { x, y };
}
