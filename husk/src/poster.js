// The title picture: the company on the drained seabed, with the sea standing on the horizon. Painted once per size from the game's own sprites.
import { PROPS } from './props.js';
// Where a machine touches the ground, in its own picture: [left, right, bottom] of each foot.
function feet(im, row, col) {
  const d = im.getContext('2d').getImageData(col * 256, row * 296 + 235, 256, 36).data, l = []; let on = null;
  for (let x = 0; x <= 256; x++) { let y = 35; while (y >= 0 && !(x < 256 && d[(y * 256 + x) * 4 + 3])) y--; if (y >= 0) { on ??= [x, x, 0]; on[1] = x; on[2] = Math.max(on[2], y + 235); } else { if (on && on[1] - on[0] > 9) l.push(on); on = null; } }
  return l;
}
export function poster(cv, maps, bare) {
  const r = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; cv.width = W * r; cv.height = H * r;
  const g = cv.getContext('2d'); g.scale(r, r); g.imageSmoothingEnabled = false; const wide = W > H * 1.05, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, seed = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
  const line = H * (wide ? .66 : H < 700 ? .41 : .44), u = wide ? Math.min(W / 1200, H / 760) : Math.min(W / 390, H / 780), cx = wide ? W * .66 : W * .5;
  const sky = g.createLinearGradient(0, 0, 0, line); [['#123a48', 0], ['#2d6f7b', .4], ['#e58a5f', .8], ['#ffcf8a', 1]].forEach(([c, k]) => sky.addColorStop(k, c)); g.fillStyle = sky; g.fillRect(0, 0, W, line + 2);
  const sun = 150 * u; g.fillStyle = '#ffe6a6'; g.beginPath(); g.arc(cx, line - sun * .55, sun, 0, 7); g.fill(); for (let i = 0; i < 5; i++) { const y = line - sun * .55 + sun * (.1 + i * .19); g.fillStyle = sky; g.fillRect(cx - sun, y, sun * 2, (2 + i * 2.4) * u); }      // the sun, cut by haze
  // the sea, standing where it was held back
  for (const [h, c, n] of [[46, '#3f8d97', 1], [30, '#2b7482', 5], [15, '#1d5c6b', 9]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, line + 2); for (let x = 0; x <= W + 16; x += 8) g.lineTo(x, line - (h + Math.sin(x / 61 + n) * 5 + Math.sin(x / 23 + n * 2) * 2) * u); g.lineTo(W, line + 2); g.fill(); }
  for (let i = 0; i < 40; i++) box(seed(i) * W, line - (12 + seed(i + 90) * 34) * u, (8 + seed(i + 7) * 26) * u, 2, 'rgba(230,250,244,.45)');
  const gd = g.createLinearGradient(0, line, 0, H); gd.addColorStop(0, '#f0d9a6'); gd.addColorStop(.35, '#d8bc8a'); gd.addColorStop(1, '#8d6f52'); g.fillStyle = gd; g.fillRect(0, line, W, H - line);
  g.globalAlpha = .5; g.globalCompositeOperation = 'multiply'; for (let y = line, h = 26 * u; y < H; y += h, h *= 1.7) g.drawImage(maps.ground.image, 0, 0, 1024, 256, -((y * 7) % 90), y, Math.max(W * 1.3, h * 7), h + 1); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const prop = (n, x, y, h, dim) => { const p = PROPS[n], w = p[2] * h / p[3]; shade(x, y, w * .8, h); g.filter = dim || 'none'; g.drawImage(maps.props.image, p[0], p[1], p[2], p[3], x - w / 2, y - h, w, h); g.filter = 'none'; };
  const pool = (x, y, w, h, a) => { g.fillStyle = `rgba(70,40,36,${a})`; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); }, shade = (x, y, w, h) => pool(x, y - h * .02, w * .62, Math.max(3, h * .06), .38);
  prop('pylon2', cx - 255 * u, line + 16 * u, 120 * u, 'brightness(.6) saturate(.6)'); prop('coral3', cx + 215 * u, line + 18 * u, 92 * u, 'brightness(.62) saturate(.7)'); prop('coral1', cx - 150 * u, line + 14 * u, 66 * u, 'brightness(.62) saturate(.7)');
  if (!bare) { // the name stands behind the machines
    g.fillStyle = '#fff6dd'; g.font = '400 100px Stencil, Saira, sans-serif'; const size = Math.min(wide ? 250 * u : 999, 100 * W * (wide ? .56 : .9) / g.measureText('HUSK').width); g.font = `400 ${size}px Stencil, Saira, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('HUSK', cx, line - (wide ? 96 : 88) * u); }
  const im = maps.free.image, m = (row, col, x, y, k) => { const w = 256 * k * u, h = 296 * k * u; const l = feet(im, row, col), s = w / 256, X = q => x - w / 2 + q * s, Y = q => y - h * .97 + q * s, a = l[0], z = l[l.length - 1];
    if (a) pool((X(a[0]) + X(z[1])) / 2, l.reduce((n, f) => n + Y(f[2]), 0) / l.length - 4 * s, (X(z[1]) - X(a[0])) / 2 + 12 * s, 15 * s, .3); for (const f of l) pool((X(f[0]) + X(f[1])) / 2, Y(f[2]) - 3 * s, (X(f[1]) - X(f[0])) / 2 + 5 * s, 7 * s, .42);
    g.drawImage(im, col * 256, row * 296, 256, 296, x - w / 2, y - h * .97, w, h); };
  const base = line + (wide ? 60 : 58) * u; m(3, 0, cx - 128 * u, base, .56); m(1, 0, cx + 122 * u, base - 6 * u, .56); m(4, 0, cx + 74 * u, base + 52 * u, .78); m(0, 0, cx - 78 * u, base + 60 * u, .74); m(2, 0, cx + 2 * u, base + 104 * u, .86);
  const v = g.createLinearGradient(0, H * .62, 0, H); v.addColorStop(0, 'rgba(14,36,41,0)'); v.addColorStop(1, 'rgba(14,36,41,.94)'); if (!wide) { g.fillStyle = v; g.fillRect(0, H * .6, W, H * .4); } else { const s = g.createLinearGradient(0, 0, W * .5, 0); s.addColorStop(0, 'rgba(14,36,41,.92)'); s.addColorStop(1, 'rgba(14,36,41,0)'); g.fillStyle = s; g.fillRect(0, 0, W * .5, H); }
}
