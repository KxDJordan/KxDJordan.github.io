// How a shot that is not plain lead lands, at body height. The floor is 30 px below. The game colours it.
// plasma: a wet burst that drips. zap: a discharge. pierce: straight through and out the back, travelling right. sizzle: a burn point. pull: the air drawn inward. prick: one small round among many.
import { Particles, Lights, P, Rng, fit, sparkle, flare, bolt, rng, clamp, ease, hex, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Strikes", desc: "Plasma, discharge, pierce, burn, pull and prick.", tags: ["impact", "one-shot"],
  size: [150, 120], origin: [70, 70], duration: 0.8, loop: false, fps: 30, bg: "ground",
  options: { palette: ["#141414", "#333333", "#616161", "#8c8c8c", "#bfbfbf", "#e6e6e6", "#ffffff"], kind: "plasma", seed: 3 } };
export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), k = o.kind, ps = new Particles({ rng: R, ground: () => 30, sparks: [C[6], C[5], C[4], C[3]] }), lights = new Lights(); let t = 0;
  lights.add(0, 0, k === "prick" ? 14 : 34, C[4], 0.7, k === "prick" ? 0.1 : 0.28);
  const spray = (n, a0, a1, v0, v1, l0, l1, up = 0) => { for (let i = 0; i < n; i++) { const a = R.range(a0, a1), v = R.range(v0, v1); ps.spawn(P.SPARK, 0, 0, Math.cos(a) * v, Math.sin(a) * v - up, R.range(l0, l1)); } };
  if (k === "plasma") { for (let i = 0; i < 26; i++) { const a = R.range(0, TAU), v = R.range(40, 150); ps.spawn(P.GRIT, 0, 0, Math.cos(a) * v, Math.sin(a) * v - 60, R.range(0.3, 0.65), C[3 + R.int(0, 3)], 2); } for (let i = 0; i < 7; i++) ps.spawn(P.VAPOUR, R.range(-6, 6), R.range(-6, 6), R.range(-20, 20), R.range(-40, -10), R.range(0.3, 0.7), C[2], R.range(2, 5)); }
  if (k === "zap") spray(24, 0, TAU, 70, 220, 0.12, 0.35); if (k === "pierce") { spray(30, -0.32, 0.32, 160, 420, 0.12, 0.32); spray(8, Math.PI - 0.7, Math.PI + 0.7, 60, 150, 0.1, 0.25); }
  if (k === "sizzle") { for (let i = 0; i < 9; i++) ps.spawn(P.EMBER, 0, 0, R.range(-30, 30), R.range(-60, 10), R.range(0.25, 0.6), C[5]); for (let i = 0; i < 5; i++) ps.spawn(P.VAPOUR, R.range(-2, 2), -2, R.range(-8, 8), R.range(-50, -20), R.range(0.35, 0.7), hex("#777777"), R.range(1, 2.4), i * 0.03); }
  if (k === "prick") spray(5, Math.PI - 1, Math.PI + 1, 50, 150, 0.08, 0.2, 20);
  return { update(dt) { t += dt; ps.update(dt); lights.update(dt); }, draw(p) {
    ps.draw(p, "back"); const u = clamp(t / 0.3), a = 1 - u, e = ease.outCubic(u);
    if (a > 0) {
      if (k === "plasma") { for (let i = 0; i < 8; i++) { const g = i / 8 * TAU + 0.4, r = 5 + 15 * e; p.circle(Math.cos(g) * r, Math.sin(g) * r * 0.85, (6 + (i % 3)) * a, C[u < 0.4 ? 4 : 3], Math.min(1, a * 1.6)); } p.circle(0, 0, 13 * a, C[5]); p.circle(0, 0, 8 * a, WHITE); p.ring(0, 0, 8 + 22 * e, 2.4 * a + 0.4, C[4], a); p.glow(0, 0, 36 * a + 6, C[3], 0.8 * a); }
      if (k === "zap") { const n = Math.floor(t * 20); for (let i = 0; i < 7; i++) { const g = i / 7 * TAU + n * 0.7, w = bolt(rng(o.seed, n, i), 0, 0, Math.cos(g) * (16 + 26 * e), Math.sin(g) * (14 + 22 * e), { jag: 0.36, depth: 4 }); for (let j = 1; j < w.length; j++) { const q = w[j - 1], s = w[j]; p.beam(q[0], q[1], s[0], s[1], 2.6, C[2], a); p.line(q[0], q[1], s[0], s[1], C[5], a); } } if (u < 0.35) p.circle(0, 0, 10 * (1 - u), WHITE); p.glow(0, 0, 38, C[3], 0.8 * a); }
      if (k === "pierce") { const q = clamp(t / 0.16); p.beam(-22 + 40 * q, 0, 58, 0, 5 * (1 - q) + 0.5, C[4], 1 - q * 0.6); p.beam(-14 + 40 * q, 0, 50, 0, 2.4 * (1 - q) + 0.3, WHITE, 1 - q * 0.6); p.shade(-6, -20, 8, 20, (x, y, out) => { const r = Math.hypot(x / 0.3, y); if (Math.abs(r - 4 - 14 * e) > 2 * a + 0.6) return; out.c = C[5]; out.a = a; }); sparkle(p, 0, 0, 16 * a, C[6], C[4], 0.8); p.glow(16, 0, 26, C[4], 0.6 * a); }
      if (k === "sizzle") { p.circle(0, 0, 4.5 * a + 1, C[4], a); p.circle(0, 0, 2.6 * a + 0.6, WHITE); sparkle(p, 0, 0, 12 * a, C[6], C[4], 0.7); p.glow(0, 0, 17, C[3], 0.8 * a); }
      if (k === "prick" && t < 0.12) { const q = 1 - t / 0.12; sparkle(p, 0, 0, 7 * q, C[6], C[4], 0.8); p.circle(0, 0, 2 * q, WHITE); } }
    if (k === "pull") { const q = clamp(t / 0.55), z = 1 - q; if (z > 0) { for (let i = 0; i < 3; i++) { const v = clamp(q * 1.5 - i * 0.2); if (v > 0 && v < 1) p.ring(0, 0, 42 * (1 - ease.outCubic(v)) + 3, 1 + 2.4 * v, C[v > 0.6 ? 5 : 3], v); } for (let i = 0; i < 14; i++) { const g = i * 2.4 + q * 2, r = 46 * z * (0.5 + (i % 4) / 6); p.line(Math.cos(g) * r, Math.sin(g) * r, Math.cos(g + 0.25) * r * 1.3, Math.sin(g + 0.25) * r * 1.3, C[4], Math.min(1, z * 2)); } p.circle(0, 0, 8 * Math.sin(q * Math.PI), C[0]); p.ring(0, 0, 8 * Math.sin(q * Math.PI) + 1.5, 1.6, C[6], Math.min(1, z * 2)); if (q > 0.7) flare(p, 0, 0, 90 * z, z * 3, C.slice(2)); } }
    ps.draw(p, "front"); lights.draw(p); } };
}
