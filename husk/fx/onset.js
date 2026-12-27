// The moment a status takes hold: a burst in its own colours around a machine standing on (0, 0).
import { Particles, P, Rng, fit, bolt, rng, flare, hex, clamp, ease, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Status, onset", desc: "A fireball, a discharge, a burst line, a bell-ring, splitting plate, or a hail of rounds.", tags: ["status", "one-shot"],
  size: [150, 130], origin: [75, 104], duration: 1, loop: false, fps: 24, bg: "ground", options: { kind: "burn", seed: 6 } };
const C = { burn: ["#7a1c0c", "#d9421a", "#ff8a2a", "#ffc23d", "#fff3a6"], shock: ["#1a3fb0", "#2f7fff", "#4fb4ff", "#9fe0ff", "#eefbff"], leak: ["#0b5a4c", "#17a07f", "#2fd09a", "#5ff0b8", "#d6ffee"], stag: ["#4a3008", "#a86f0c", "#ffd23e", "#ffe98a", "#fffbe0"], breach: ["#3a0c08", "#b8281a", "#ff5a46", "#ff9a6a", "#ffe6d0"], pin: ["#8c7a5e", "#c9a24a", "#ffd23e", "#fff0b0", "#ffffff"] };
export function create(o) {
  const k = o.kind, c = C[k].map(hex), R = new Rng(o.seed), Y = -22, ps = new Particles({ rng: R, ground: () => 0, sparks: [c[4], c[3], c[2], c[1]] }); let t = 0;
  const spray = (n, v0, v1, up, l0, l1) => { for (let i = 0; i < n; i++) { const a = R.range(0, TAU), v = R.range(v0, v1); ps.spawn(P.SPARK, 0, Y, Math.cos(a) * v, Math.sin(a) * v - up, R.range(l0, l1)); } };
  if (k === "burn") { for (let i = 0; i < 34; i++) { const a = R.range(0, TAU); ps.spawn(P.FIRE, Math.cos(a) * 9, Y + 10 + Math.sin(a) * 8, Math.cos(a) * R.range(8, 46), -R.range(20, 90), R.range(0.35, 0.72), 0, R.range(4, 8.5), R.range(0, 0.1)); } spray(22, 40, 150, 70, 0.25, 0.6); }
  if (k === "shock") spray(34, 70, 240, 20, 0.12, 0.4);
  if (k === "leak") spray(46, 40, 150, 70, 0.3, 0.7);
  if (k === "stag") spray(20, 60, 170, 40, 0.15, 0.4);
  if (k === "breach") spray(50, 80, 260, 50, 0.2, 0.6);
  if (k === "pin") for (let i = 0; i < 26; i++) { const x = R.range(-26, 26); ps.spawn(P.SPARK, x, -1, R.range(-40, 40), -R.range(50, 150), R.range(0.2, 0.5), 0, 0, R.range(0, 0.3)); }
  return { update(dt) { t += dt; ps.update(dt); }, draw(p) {
    ps.draw(p); const u = clamp(t / 0.55), e = ease.outCubic(u), a = 1 - u;
    if (a > 0) {
      if (k === "burn") { p.glow(0, Y, 44 * a + 8, c[2], 0.8 * a); if (t < 0.12) p.circle(0, Y + 4, 15, c[4]); }
      if (k === "shock") { const n = Math.floor(t * 20); for (let i = 0; i < 7; i++) { const g = i / 7 * TAU + n * 0.7, w = bolt(rng(o.seed, n, i), 0, Y, Math.cos(g) * (20 + 26 * e), Y + Math.sin(g) * (16 + 22 * e), { jag: 0.36, depth: 4 }); for (let j = 1; j < w.length; j++) { const q = w[j - 1], s = w[j]; p.beam(q[0], q[1], s[0], s[1], 3, c[1], a); p.line(q[0], q[1], s[0], s[1], c[4], a); } } p.glow(0, Y, 40, c[2], 0.9 * a); if (t < 0.1) p.circle(0, Y, 13, WHITE); }
      if (k === "leak") { p.ellipse(0, 1, 8 + 20 * e, 2 + 6 * e, c[1], 0.8 * a); p.ring(0, Y, 6 + 22 * e, 2.5 * a + 0.5, c[3], a); p.glow(0, Y, 30, c[2], 0.6 * a); }
      if (k === "stag") { for (let i = 0; i < 3; i++) { const v = clamp((t - i * 0.12) / 0.4); if (v > 0 && v < 1) p.ring(0, -40, 6 + 34 * ease.outCubic(v), 3 * (1 - v) + 0.6, c[v < 0.5 ? 3 : 2], 1 - v); } if (t < 0.25) flare(p, 0, -40, 30 * (1 - t / 0.25), 1 - t / 0.25, c.slice(1)); }
      if (k === "breach") { if (t < 0.3) flare(p, 0, Y, 40 * (1 - t / 0.3), 1 - t / 0.3, c.slice(1)); if (t < 0.08) p.circle(0, Y, 12, WHITE); for (let i = 0; i < 8; i++) { const g = i / 8 * TAU + 0.3, r0 = 8 + 26 * e, r1 = r0 + 12 * a; p.beam(Math.cos(g) * r0, Y + Math.sin(g) * r0 * 0.85, Math.cos(g) * r1, Y + Math.sin(g) * r1 * 0.85, 2.6, c[2], a); } p.glow(0, Y, 34, c[2], 0.7 * a); }
      if (k === "pin") for (let i = 0; i < 12; i++) { const s = clamp((t - i * 0.03) / 0.16); if (s <= 0 || s >= 1) continue; const x = -26 + 52 * R0(i), y = 2 - 5 * R0(i + 40), z = 1 - s; p.beam(x + 30 * z, y - 62 * z, x + 30 * z + 9, y - 62 * z - 18, 3.4, hex("#6a4508")); p.beam(x + 30 * z, y - 62 * z, x + 30 * z + 9, y - 62 * z - 18, 1.8, c[2]); p.circle(x + 30 * z, y - 62 * z, 1.6, WHITE); }
      if (k === "pin") for (let i = 0; i < 12; i++) { const s = clamp((t - i * 0.03 - 0.16) / 0.3); if (s <= 0 || s >= 1) continue; const x = -26 + 52 * R0(i), y = 2 - 5 * R0(i + 40); p.circle(x, y - 12 * s, 3 + 5 * s, c[0], 1 - s); if (s < 0.3) { p.circle(x, y, 4 * (1 - s), c[3]); p.glow(x, y, 14, c[2], 0.8); } }
    } } };
}
const R0 = (i) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
