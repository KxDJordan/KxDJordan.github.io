// Company colours. The player's machines are stored with their plates as paint: pure green for the main colour, pure blue for the
// secondary, 200 for the plain coat and more for a highlight (see `coat` in tools/make_atlas.py). This fills in the two colours.
export const PAINTS = [['Orange', '#dd6630'], ['Red', '#b8302f'], ['Yellow', '#e6b52c'], ['Lime', '#a0dc14'], ['Green', '#3f7f3e'], ['Teal', '#1f938d'], ['Sky', '#52a6da'], ['Navy', '#30519c'],
  ['Violet', '#7d52b4'], ['Rose', '#d86c96'], ['Bone', '#ece2cc'], ['Sand', '#c4a56d'], ['Slate', '#6c7b84'], ['Soot', '#3a3f45']];
let tex, cv, g, data, spots, now = '', url, timer;
// Finds every painted pixel once: where it is, how bright, and which of the two colours it takes.
export function mix(t) {
  tex = t; cv = document.createElement('canvas'); cv.width = t.image.width; cv.height = t.image.height; g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(t.image, 0, 0);
  data = g.getImageData(0, 0, cv.width, cv.height); const d = data.data, l = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && !d[i] && !d[i + 1] !== !d[i + 2]) l.push(i, d[i + 1] || d[i + 2], d[i + 1] ? 0 : 1);
  spots = Int32Array.from(l); t.image = cv;
}
// Repaints at once; the board and the menus follow a moment later, so dragging through a colour picker stays smooth.
export function paint(two) {
  if (two.join() === now) return; now = two.join(); const d = data.data, rgb = two.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  for (let n = 0; n < spots.length; n += 3) { const i = spots[n], v = spots[n + 1], c = rgb[spots[n + 2]]; for (let k = 0; k < 3; k++) d[i + k] = v <= 200 ? c[k] * v / 200 : c[k] + (255 - c[k]) * (v - 200) / 90; }
  g.putImageData(data, 0, 0); clearTimeout(timer); timer = setTimeout(show, url ? 160 : 0);
}
function show() {
  tex.needsUpdate = true; cv.toBlob(b => { const old = url; url = URL.createObjectURL(b); document.documentElement.style.setProperty('--free', `url(${url})`); if (old) setTimeout(() => URL.revokeObjectURL(old), 4000); });
}
// The round base a miniature stands on in the menus: the middle of its feet, and how wide one picture is drawn.
export function base(g, x, y, w) {
  const disc = (dy, rx, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + dy * w, rx * w, rx * w * .2, 0, 0, 7); g.fill(); }; disc(.035, .46, '#10191d'); disc(.015, .46, '#10191d'); disc(-.01, .46, '#93a19f'); disc(-.01, .36, '#59666a');
}
// The machines side by side, drawn straight from the paint shop.
export function line(to, rows) {
  const w = to.clientWidth, r = Math.min(2, devicePixelRatio || 1), n = rows.length; if (!w) return; to.width = w * r; to.height = to.clientHeight * r; const q = to.getContext('2d'), step = to.width / (n + .3), k = Math.min(step * 1.3 / 256, to.height / 268);
  rows.forEach((y, i) => { const x = step * (i + .65); base(q, x, to.height - 12 * k, 256 * k); q.drawImage(cv, 0, y * 296 + 20, 256, 256, step * (i + .65) - 128 * k, to.height - 262 * k, 256 * k, 256 * k); });
}
