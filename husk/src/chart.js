// Paints the Pan. The world is far bigger than the screen, so it is painted a square at a time as the Tender gets there, and kept until the ground changes.
import { PROPS } from './props.js';
import { WW, WH, SETTLED } from './world.js';

export const CH = 88, CW = 100, TOP = 112, MW = CW * WW, MH = TOP + CH * WH + 14, BIT = 400;      // the map in its own units: a strip of sea, then the places
const INK = { tidewall: [20, 158, 178], marrow: [74, 104, 134], cordite: [232, 62, 60], choir: [150, 78, 222] }, PIX = 4;
const mix = h => { h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const hash = (t, n) => { let h = 2166136261 + n * 7919; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return mix(h); }, grain = (x, y, s) => mix(Math.imul(x + 913, 374761393) ^ Math.imul(y + 577, 668265263) ^ Math.imul(s, 1274126177));
// Places sit a little off the square, so the map does not read as a grid.
export const spot = q => ({ x: (q.x + .5) * CW + (hash(q.name, 1) - .5) * 26, y: TOP + (q.y + .5) * CH + (hash(q.name, 2) - .5) * 16 });
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (grain(i, j, s) * (1 - a) + grain(i + 1, j, s) * a) * (1 - b) + (grain(i, j + 1, s) * (1 - a) + grain(i + 1, j + 1, s) * a) * b; };

// What stands on each kind of ground: [prop, dx, dy, height, mirrored].
const SETS = {
  wreck: [[['hull0', 0, 20, 40], ['plate', -30, 27, 17]], [['hull2', 2, 20, 40], ['anchor', 32, 28, 17]], [['hull1', -10, 18, 50], ['pylonRubble', 24, 25, 16]], [['ribs', -16, 14, 28], ['hull3', 16, 22, 42]], [['hull0', 0, 18, 37, 1], ['boulders', 30, 28, 15]]],
  coral: [[['coral0', -20, 12, 46], ['coral3', 14, 14, 54], ['coralStump', -4, 25, 20]], [['coral1', 18, 12, 52], ['coral2', -14, 16, 44], ['coralRubble', 12, 27, 18]], [['coral3', -18, 12, 50, 1], ['coral0', 6, 18, 42], ['coral2', 26, 22, 34]]],
  depot: [[['pylon0', -20, 14, 62], ['barrels', 8, 18, 26], ['barrels', 27, 26, 20, 1]]], market: [[['pylon2', 26, 10, 54], ['crates', -28, 24, 24], ['barrels', 6, 28, 17]]],
  ridge: [[['boulders', -18, 12, 34], ['boulders', 14, 16, 42, 1], ['boulders', -4, 25, 19]]],
  salt: [[], [], [['ribs', 6, 14, 20]], [['anchor', -8, 14, 19]], [['pylon3', 10, 12, 40]], []],
};


// ---------- towns ----------
const COAT = { tidewall: ['#2f9aa8', '#d9efe9', '#1f5f74'], marrow: ['#8296a6', '#e4e2d6', '#4b5a66'], cordite: ['#d9482b', '#f0d2b0', '#7c2a24'], none: ['#e9a93a', '#f4e6c6', '#8a5a34'] };
function house(g, x, y, w, h, col, lit, roof) {             // x: left edge, y: the ground it stands on
  const B = (a, b, c, d, f) => { g.fillStyle = f; g.fillRect(Math.round(a / 2) * 2, Math.round(b / 2) * 2, c, d); };
  B(x - 2, y - h - 2, w + 4, h + 2, '#221712'); B(x, y - h, w, h, col); B(x, y - h, w, 4, '#ffffff55'); B(x + w - 4, y - h, 4, h, '#00000030');
  for (let b = y - h + 7; b < y - 5; b += 8) for (let a = x + 3; a < x + w - 5; a += 7) { const on = grain(a | 0, b | 0, lit) < .62; B(a, b, 4, 4, on ? '#ffe08a' : '#2b3a40'); }
  if (roof === 1) { B(x + w / 2 - 1, y - h - 12, 2, 10, '#221712'); B(x + w / 2 - 3, y - h - 14, 6, 3, '#ff5a3c'); } else if (roof === 2) { B(x + 2, y - h - 8, 8, 7, '#221712'); B(x + 3, y - h - 7, 6, 5, '#b98a5a'); } else if (roof === 3) B(x - 4, y - h - 5, w + 8, 4, '#6b3b28');
}
function flag(g, x, y, h, col) { g.fillStyle = '#221712'; g.fillRect(x, y - h, 2, h); g.fillRect(x + 1, y - h - 1, 15, 10); g.fillStyle = col; g.fillRect(x + 2, y - h, 13, 8); g.fillStyle = '#fff6'; g.fillRect(x + 2, y - h, 13, 2); }
function settled(g, q, x, y, put) {
  const c = COAT[q.owner] || COAT.none, r = n => hash(q.name, 20 + n), city = q.kind === 'city', wide = city ? 122 : 74, foot = y + (city ? 30 : 24); g.fillStyle = '#2a180f55'; g.beginPath(); g.ellipse(x, foot, wide * .56, city ? 13 : 9, 0, 0, 7); g.fill();
  if (city) { put('pylon' + Math.floor(r(1) * 4), x - 50, foot - 8, 74); put('pylon' + Math.floor(r(2) * 4), x + 50, foot - 6, 62, 1); put(r(3) < .5 ? 'hull0' : 'hull2', x, foot - 10, 48); }
  const rows = city ? [[7, 40, 34, 46], [8, 26, 18, 30]] : [[4, 22, 16, 30], [4, 8, 10, 18]], tint = ['#c98a5a', c[0], c[1], '#9fb0ae', c[2], '#d9b98a'];
  rows.forEach(([n, up, lo, hi], k) => { const span = wide * (k ? .94 : .72); for (let i = 0; i < n; i++) { const w = 12 + Math.floor(r(k * 20 + i) * 4) * 2, h = lo + r(k * 20 + i + 7) * (hi - lo); house(g, x - span / 2 + span * i / n, foot - (city ? up * .55 : up * .5) + 6, w, h * (k ? .8 : 1), tint[Math.floor(r(k * 20 + i + 11) * 6)], q.look || 3, Math.floor(r(k * 20 + i + 5) * 5)); } });
  // the wall, the gate, the lamps
  const L = Math.round((x - wide / 2) / 2) * 2, H = city ? 14 : 9; g.fillStyle = '#221712'; g.fillRect(L - 2, foot - H, wide + 4, H + 4); g.fillStyle = c[2]; g.fillRect(L, foot - H + 2, wide, H); g.fillStyle = c[0]; g.fillRect(L, foot - H + 2, wide, 3); g.fillStyle = '#0003'; for (let a = 8; a < wide; a += 10) g.fillRect(L + a, foot - H + 5, 2, H - 3);
  g.fillStyle = '#221712'; g.fillRect(x - 9, foot - H - 3, 18, H + 7); g.fillStyle = '#ffd36b'; g.fillRect(x - 6, foot - H, 12, H + 3); g.fillStyle = '#fff1b8'; g.fillRect(x - 3, foot - H + 3, 6, H); for (const a of city ? [14, 36, wide - 38, wide - 16] : [8, wide - 10]) { g.fillStyle = '#ffe08a'; g.fillRect(L + a, foot - H - 1, 3, 3); }
  flag(g, L + 2, foot - H, city ? 40 : 28, c[0]); if (city) flag(g, L + wide - 6, foot - H, 34, c[0]);
}

// ---------- the ground ----------
export function painter(maps) {
  const kept = new Map(), ground = maps.ground.image, props = maps.props.image, softs = {};
  // Decals fade out at the rim, so nothing shows a square edge.
  const decal = (i, j) => softs[i + '/' + j] ||= (() => { const t = document.createElement('canvas'); t.width = t.height = 200; const q = t.getContext('2d'); q.drawImage(ground, i * 256 + 3, j * 256 + 3, 250, 250, 0, 0, 200, 200); q.globalCompositeOperation = 'destination-in'; const r = q.createRadialGradient(100, 100, 45, 100, 100, 99); r.addColorStop(0, '#000'); r.addColorStop(1, '#0000'); q.fillStyle = r; q.fillRect(0, 0, 200, 200); return t; })();
  function paint(c, bx, by) {
    const X0 = bx * BIT, Y0 = by * BIT, K = 2, cv = document.createElement('canvas'); cv.width = cv.height = BIT * K; cv.className = 'land'; const g = cv.getContext('2d'); g.scale(K, K); g.translate(-X0, -Y0); g.imageSmoothingQuality = 'high';
    const pos = new Map(), all = []; for (const q of c.chart) if ((q.x + .5) * CW > X0 - 190 && (q.x + .5) * CW < X0 + BIT + 190 && TOP + (q.y + .5) * CH > Y0 - 190 && TOP + (q.y + .5) * CH < Y0 + BIT + 190) { const s = { ...q, ...{ px: spot(q).x, py: spot(q).y } }; pos.set(q.x + ',' + q.y, s); all.push(s); }
    for (let y = Math.floor(Y0 / 84); y * 84 < Y0 + BIT; y++) for (let x = Math.floor(X0 / 84); x * 84 < X0 + BIT; x++) g.drawImage(ground, Math.floor(grain(x, y, 5) * 4) * 256 + 3, 3, 250, 250, x * 84, y * 84, 84.5, 84.5);
    g.globalCompositeOperation = 'soft-light'; g.fillStyle = '#ffd99a'; g.fillRect(X0, Y0, BIT, BIT); g.globalCompositeOperation = 'source-over';
    const soft = (i, j, x, y, w, a = 1) => { g.globalAlpha = a; g.drawImage(decal(i, j), x - w / 2, y - w * .42, w, w * .84); g.globalAlpha = 1; };
    for (const q of all) { const [i, j] = { salt: [0, 1], wreck: [1, 2], coral: [3, 1], depot: [1, 3], market: [2, 3], ridge: [1, 1], town: [2, 3], city: [3, 3] }[q.kind]; soft(i, j, q.px, q.py + 8, q.kind === 'city' ? 150 : q.kind === 'market' ? 92 : 112); if (q.land) soft(0, 3, q.px + 14, q.py + 14, 70, .85); if (q.kind === 'salt' && hash(q.name, 7) < .2) soft(0, 2, q.px - 6, q.py + 10, 118); }

    // Whose ground is whose: every speck belongs to the nearest place, with the lines shaken so they wander like a coast.
    const n = BIT / PIX, m = 3, w = n + m * 2, own = new Array(w * w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const u = x - m + bx * n, v = y - m + by * n, X = u * PIX + (noise(u / 9, v / 9, 1) - .5) * 46 + (noise(u / 3.5, v / 3.5, 3) - .5) * 12, Y = v * PIX + (noise(u / 9, v / 9, 2) - .5) * 46 + (noise(u / 3.5, v / 3.5, 4) - .5) * 12; let b = null, d = 1e9;
      const a = Math.min(WW - 1, Math.max(0, Math.floor(X / CW))), e = Math.min(WH - 1, Math.max(0, Math.floor((Y - TOP) / CH)));
      for (let j = Math.max(0, e - 1); j <= e + 1 && j < WH; j++) for (let i = Math.max(0, a - 1); i <= a + 1 && i < WW; i++) { const q = pos.get(i + ',' + j); if (!q) continue; const f = (q.px - X) ** 2 + ((q.py - Y) * 1.12) ** 2; if (f < d) { d = f; b = q; } } own[y * w + x] = b || all[0];
    }
    const lay = document.createElement('canvas'); lay.width = lay.height = n; const l = lay.getContext('2d'), im = l.createImageData(n, n), D = im.data, get = (x, y) => own[(y + m) * w + x + m];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const q = get(x, y), next = [get(x + 1, y), get(x, y + 1), get(x - 1, y), get(x, y - 1)], k = (y * n + x) * 4, col = INK[q.owner]; let rgb = col || [120, 96, 66], a = col ? 42 : 0;
      const edge = next.some(z => z.owner !== q.owner), wide = [get(x + 2, y), get(x, y + 2), get(x - 2, y), get(x, y - 2), get(x + 3, y), get(x - 3, y)].some(z => z.owner !== q.owner);
      if (edge) a = col ? 220 : 0; else if (wide && col) a = 100; else if (next.slice(0, 2).some(z => z !== q) && (x + y) % 3) { rgb = [70, 48, 30]; a = 46; }
      if (q.kind === 'ridge') { const under = [1, 2, 3].find(d => get(x, y + d).kind !== 'ridge'), over = next[3].kind !== 'ridge' || next[2].kind !== 'ridge'; if (under) { rgb = under === 3 ? [120, 92, 62] : [78, 56, 40]; a = 235; } else if (over) { rgb = [255, 250, 236]; a = 210; } else if (!edge && !wide) { rgb = [255, 250, 236]; a = 74; } }
      else if ([1, 2].some(d => get(x, y - d).kind === 'ridge')) { rgb = [50, 32, 22]; a = Math.max(a, 96); }
      // the old coast walls the Pan in on the other three sides
      const X = x + bx * n, Y = y + by * n, rim = Math.min(X, MW / PIX - 1 - X, MH / PIX - 1 - Y) - noise(X / 6, Y / 6, 9) * 6; if (rim < 0) { rgb = rim > -1 ? [214, 190, 142] : rim > -2 ? [70, 58, 44] : (X + Y) % 5 ? [86, 92, 66] : [70, 78, 58]; a = 255; } else if (rim < 2) { rgb = [50, 32, 22]; a = 110; }
      D[k] = rgb[0]; D[k + 1] = rgb[1]; D[k + 2] = rgb[2]; D[k + 3] = a;
    }
    l.putImageData(im, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(lay, X0, Y0, BIT, BIT); g.imageSmoothingEnabled = true;

    // Haul lines: sleepers, then a pair of rails.
    const lines = new Path2D(); for (const q of all) for (let k = 0; k < 4; k++) if (q.rail & 1 << k) { const [dx, dy] = [[0, -1], [1, -1], [1, 0], [1, 1]][k], p = pos.get(`${q.x + dx},${q.y + dy}`); if (p) { lines.moveTo(q.px, q.py + 12); lines.lineTo(p.px, p.py + 12); } }
    g.lineCap = 'butt'; for (const [wide, col, dash] of [[17, '#3b241655', []], [14, '#6b442b', [4, 5]], [8, '#2c383d', []], [4, '#c9ad84', []]]) { g.lineWidth = wide; g.strokeStyle = col; g.setLineDash(dash); g.stroke(lines); } g.setLineDash([]);

    // Everything that stands up, back to front.
    const put = (name, x, y, tall, flip) => { const p = PROPS[name], wide = p[2] * tall / p[3]; g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(props, p[0], p[1], p[2], p[3], -wide / 2, -tall, wide, tall); g.restore(); };
    const stand = []; for (const q of all) {
      if (SETTLED[q.kind]) stand.push([q.py + 28, 'town', q.px, 0, q]); else { const set = SETS[q.kind][Math.floor(hash(q.name, 3) * SETS[q.kind].length)]; for (const [n, dx, dy, tall, flip] of set) stand.push([q.py + dy, n, q.px + dx + (q.rail && q.kind === 'salt' ? 30 : 0), tall, flip]); }
      if (q.kind === 'market') stand.push([q.py + 20, 'tent', q.px - 6, 27]); if (q.land) stand.push([q.py + 30, hash(q.name, 5) < .5 ? 'wreck0' : 'wreck1', q.px + 24, 17]); }
    for (const r of c.graves || []) { const q = all.find(z => z.name === r.at); if (q && !r.lost) stand.push([q.py + 31, 'grave', q.px - 26 - 9 * (stand.filter(z => z[1] === 'grave' && Math.abs(z[2] - q.px) < 50).length), 15]); }
    for (const [y, n, x, tall, flip] of stand.sort((a, b) => a[0] - b[0])) {
      if (n === 'town') { settled(g, flip, x, y - 28, put); continue; }
      const p = PROPS[n], wide = p ? p[2] * tall / p[3] : tall * 1.4; g.fillStyle = '#2a180f55'; g.beginPath(); g.ellipse(x + wide * .08, y - 1, wide * .52, Math.max(3, tall * .1), 0, 0, 7); g.fill();
      if (n === 'tent') { for (let i = 0; i < 3; i++) { const X = x - 20 + i * 14, c1 = ['#d9482b', '#2f9aa8', '#e9b949'][i]; g.fillStyle = '#23323a'; g.fillRect(X, y - 13, 12, 13); g.fillStyle = '#f2e6cd'; g.fillRect(X - 1, y - 19, 14, 7); g.fillStyle = c1; for (let s = 0; s < 14; s += 4) g.fillRect(X - 1 + s, y - 19, 2, 7); g.fillRect(X - 1, y - 21, 14, 2); } continue; }
      if (n === 'grave') { g.fillStyle = '#3a2a20'; g.fillRect(x - 2, y - 15, 4, 15); g.fillRect(x - 6, y - 12, 12, 4); g.fillStyle = '#e9dcc0'; g.fillRect(x - 1, y - 14, 2, 13); g.fillRect(x - 5, y - 11, 10, 2); continue; }
      put(n, x, y, tall, flip);
    }
    return cv;
  }
  // One square of the map. Its key says what is on it, so it is only painted again when that changes.
  function bit(c, bx, by) {
    const a = Math.max(0, Math.floor(bx * BIT / CW) - 2), b = Math.max(0, Math.floor((by * BIT - TOP) / CH) - 2); let k = '';
    for (let y = b; y < Math.min(WH, b + 9); y++) for (let x = a; x < Math.min(WW, a + 8); x++) { const q = c.chart[y * WW + x]; k += q.name[0] + q.kind[0] + q.kind[1] + (q.owner || '-')[0] + (q.land ? 1 : 0); } k += c.graves.filter(z => !z.lost).length + c.chart[0].name;
    const id = bx + ',' + by, old = kept.get(id); if (old?.k === k) { kept.delete(id); kept.set(id, old); return old.cv; }
    const cv = paint(c, bx, by); Object.assign(cv.style, { left: `${bx * BIT / MW * 100}%`, top: `${by * BIT / MH * 100}%`, width: `calc(${BIT / MW * 100}% + 1px)`, height: `calc(${BIT / MH * 100}% + 1px)` }); old?.cv.remove(); kept.delete(id); kept.set(id, { k, cv }); if (kept.size > 20) { const [z, v] = kept.entries().next().value; v.cv.remove(); v.cv.width = 0; kept.delete(z); } return cv;
  }
  const has = (bx, by) => kept.has(bx + ',' + by);
  // The whole Pan on one sheet.
  let sheet = null; function whole(c) {
    const k = c.tide + c.chart[0].name + c.chart[99].name; if (sheet?.k === k) return sheet.cv; const P = 8, w = MW / P, h = Math.floor(MH / P), cv = document.createElement('canvas'); cv.width = w * 3; cv.height = h * 3; cv.className = 'land whole'; const lay = document.createElement('canvas'); lay.width = w; lay.height = h; const l = lay.getContext('2d'), im = l.createImageData(w, h), D = im.data, own = new Array(w * h), pos = c.chart.map(spot);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x * P + (noise(x / 4.5, y / 4.5, 1) - .5) * 46, Y = y * P + (noise(x / 4.5, y / 4.5, 2) - .5) * 46, a = Math.min(WW - 1, Math.max(0, Math.floor(X / CW))), e = Math.min(WH - 1, Math.max(0, Math.floor((Y - TOP) / CH))); let b = 0, d = 1e9;
      for (let j = Math.max(0, e - 1); j <= e + 1 && j < WH; j++) for (let i = Math.max(0, a - 1); i <= a + 1 && i < WW; i++) { const s = pos[j * WW + i], f = (s.x - X) ** 2 + (s.y - Y) ** 2; if (f < d) { d = f; b = j * WW + i; } } own[y * w + x] = c.chart[b]; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = own[y * w + x], col = INK[q.owner], t = grain(x, y, 6) * 14, edge = (own[y * w + Math.min(w - 1, x + 1)].owner !== q.owner) || (own[Math.min(h - 1, y + 1) * w + x].owner !== q.owner); let r = [222 - t, 200 - t, 160 - t]; const a = col ? edge ? .95 : .4 : edge ? .5 : 0, z = col || [96, 72, 50];
      if (q.kind === 'ridge') r = [246, 236, 212]; else if (q.kind === 'coral' && grain(x, y, 8) < .25) r = [150, 96, 80]; else if (q.kind === 'wreck' && grain(x >> 1, y, 7) < .16) r = [110, 84, 68]; const rim = Math.min(x, w - 1 - x, h - 1 - y) - noise(x / 3, y / 3, 9) * 3; const k = (y * w + x) * 4; for (let i = 0; i < 3; i++) D[k + i] = rim < 0 ? [80, 88, 64][i] : r[i] * (1 - a) + z[i] * a; D[k + 3] = 255; }
    l.putImageData(im, 0, 0); const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(lay, 0, 0, w * 3, h * 3); g.scale(3 / P, 3 / P); g.fillStyle = '#2f9db0'; g.fillRect(0, 0, MW, 60); g.fillStyle = '#eefaf5'; g.fillRect(0, 60, MW, 8);
    const lines = new Path2D(); c.chart.forEach((q, i) => { for (let k = 0; k < 4; k++) if (q.rail & 1 << k) { const [dx, dy] = [[0, -1], [1, -1], [1, 0], [1, 1]][k], p = pos[i + dy * WW + dx]; lines.moveTo(pos[i].x, pos[i].y); lines.lineTo(p.x, p.y); } }); g.lineWidth = 18; g.strokeStyle = '#f6ead0'; g.stroke(lines); g.lineWidth = 10; g.strokeStyle = '#4a3324'; g.setLineDash([22, 9]); g.stroke(lines); g.setLineDash([]);
    c.chart.forEach((q, i) => { const { x, y } = pos[i], col = (COAT[q.owner] || COAT.none)[0]; if (q.kind === 'depot' || q.kind === 'market') { g.fillStyle = '#221712'; g.fillRect(x - 13, y - 13, 26, 26); g.fillStyle = q.kind === 'depot' ? '#ffc845' : '#fff3dc'; g.fillRect(x - 7, y - 7, 14, 14); } if (!SETTLED[q.kind]) return; const s = q.kind === 'city' ? 44 : 27; g.fillStyle = '#221712'; g.fillRect(x - s, y - s * .7, s * 2, s * 1.4); g.fillStyle = col; g.fillRect(x - s + 7, y - s * .7 + 7, s * 2 - 14, s * 1.4 - 14); if (q.kind === 'city') { g.fillStyle = '#221712'; for (const [a, b] of [[-32, 34], [-8, 50], [16, 40]]) { g.fillRect(x + a - 4, y - 24 - b, 26, b); g.fillStyle = '#ffe9b0'; g.fillRect(x + a + 2, y - 18 - b, 14, b - 6); g.fillStyle = '#221712'; } } });
    sheet = { k, cv }; return cv;
  }
  return { bit, has, whole };
}

// The Tender parks outside the gate, not on top of the town.
export const berth = q => { const p = spot(q); return q.kind === 'city' ? { x: p.x + 74, y: p.y + 34 } : q.kind === 'town' ? { x: p.x + 58, y: p.y + 30 } : p; };

// Where a hunter shows on the map: as many places back along your tracks as they have stages still to climb, or coming in from their own side.
const HOME = { tidewall: [0, -1], marrow: [-1, 0], cordite: [1, 0], choir: [0, 1] };
export function behind(c, e, stage) {
  const n = 3 - stage, path = (c.path || []).slice(-n), p = path.length === n && path[0]; if (p) return { x: p[0], y: p[1] };
  const [dx, dy] = HOME[e.foe] || HOME.choir, clip = (v, m) => Math.min(m, Math.max(0, v)); let x = clip(c.x + dx * n, WW - 1), y = clip(c.y + dy * n, WH - 1); if (x === c.x && y === c.y) { x = clip(c.x + (c.x > 2 ? -n : n), WW - 1); } return { x, y };
}
