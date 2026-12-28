// What leaves the barrel first. Points right from the muzzle at (0, 0); the game rotates and colours it, so nothing here falls.
// jet: a plain gun. fan: scattershot. brake: a big gun venting sideways. ring: an energy weapon. charge: one drawing breath.
import { Particles, Lights, P, Rng, fit, sparkle, bolt, rng, clamp, ease, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Muzzle flash", desc: "Jet, fan, braked blast, energy ring or a gathering charge.", tags: ["gun", "one-shot"],
  size: [100, 84], origin: [32, 42], duration: 0.44, loop: false, fps: 30, bg: "dark",
  options: { palette: ["#141414", "#333333", "#616161", "#8c8c8c", "#bfbfbf", "#e6e6e6", "#ffffff"], kind: "jet", seed: 4 } };
export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), kind = o.kind, ps = new Particles({ rng: R, sparks: [C[6], C[5], C[4], C[2]] }), lights = new Lights(), gun = kind !== "ring" && kind !== "charge"; let t = 0;
  if (gun) {
    lights.add(6, 0, 30, C[4], 0.8, 0.18); const wide = { jet: 0.4, fan: 0.75, brake: 0.3 }[kind];
    for (let i = 0; i < (kind === "fan" ? 24 : 11); i++) { const a = R.range(-wide, wide), v = R.range(90, 230); ps.spawn(P.MOTE, 6, 0, Math.cos(a) * v, Math.sin(a) * v, R.range(0.1, 0.24), C[5], 0.8); }
    for (let i = 0; i < 5; i++) ps.spawn(P.VAPOUR, 5 + i * 3, R.range(-2, 2), R.range(20, 50), R.range(-10, 10), R.range(0.22, 0.36), C[1], R.range(0.8, 1.4));
    if (kind === "brake") for (const s of [-1, 1]) for (let i = 0; i < 5; i++) ps.spawn(P.VAPOUR, -2, s * 5, R.range(-60, 0), s * R.range(50, 130), R.range(0.24, 0.38), C[2], R.range(1.2, 2.4));
  } else if (kind === "ring") { lights.add(3, 0, 30, C[4], 0.8, 0.2); for (let i = 0; i < 10; i++) { const a = R.range(-1.2, 1.2), v = R.range(50, 150); ps.spawn(P.MOTE, 3, 0, Math.cos(a) * v, Math.sin(a) * v, R.range(0.12, 0.3), C[5], 0.7); } }
  const jet = (p, a, len, w, k, x = 0, y = 0) => { const c = Math.cos(a), s = Math.sin(a);
    for (const [m, col] of [[1, C[2]], [0.78, C[4]], [0.52, WHITE]]) p.poly([[0, -w * m * 0.4], [len * m * 0.35, -w * m], [len * m, 0], [len * m * 0.35, w * m], [0, w * m * 0.4]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), col, k); };
  return { update(dt) { t += dt; ps.update(dt); lights.update(dt); }, draw(p) {
    ps.draw(p, "back"); const u = t / 0.14, k = 1 - u * u;
    if (u < 1) {
      if (kind === "jet") { jet(p, 0, 20 * (0.8 + u * 0.5), 5 * k + 0.6, clamp(k * 1.4)); jet(p, -0.95, 9 * k, 2 * k + 0.4, k); jet(p, 0.95, 9 * k, 2 * k + 0.4, k); sparkle(p, 4, 0, 9 * k, C[6], C[4], 0.7); }
      if (kind === "fan") { for (const a of [-0.62, -0.31, 0, 0.31, 0.62]) jet(p, a, (a ? 24 : 30) * (0.7 + u * 0.5), 4.4 * k + 0.4, clamp(k * 1.4)); p.circle(3, 0, 6 * k, WHITE); }
      if (kind === "brake") { jet(p, 0, 34 * (0.8 + u * 0.4), 6.5 * k + 0.6, clamp(k * 1.4)); for (const a of [-1.75, 1.75]) jet(p, a, 26 * (0.7 + u * 0.5), 5 * k + 0.4, clamp(k * 1.3), -1, a > 0 ? 3 : -3); p.circle(2, 0, 7 * k, WHITE); }
    }
    if (kind === "ring") { const e = clamp(t / 0.3), q = 1 - e; if (e < 1) { for (const d of [0, 7]) { const r = 4 + (13 - d * 0.6) * ease.outCubic(e); p.shade(d + 10 * e - r, -r - 2, d + 10 * e + r, r + 2, (x, y, out) => { const v = Math.hypot((x - d - 10 * e) / 0.38, y); if (Math.abs(v - r) > 1.1 + 2 * q) return; out.c = C[q > 0.6 ? 6 : 4]; out.a = q; }); } if (e < 0.4) p.circle(2, 0, 7 * (1 - e * 2), WHITE); sparkle(p, 2, 0, 12 * q, C[6], C[4], 0.7); } }
    if (kind === "charge") { const e = clamp(t / 0.4), a = Math.sin(e * Math.PI) ** 0.5; if (e < 1) {
      for (let i = 0; i < 12; i++) { const g = i * 2.4, r = 26 * (1 - ((e * 1.6 + i / 12) % 1)); p.line(Math.cos(g) * r, Math.sin(g) * r, Math.cos(g) * r * 1.25, Math.sin(g) * r * 1.25, C[4], a); }
      p.ring(0, 0, 22 * (1 - e) + 3, 1.4, C[3], a); p.circle(0, 0, 2 + 5 * e * a, C[4], a); p.circle(0, 0, 1 + 3.2 * e * a, WHITE, a); p.glow(0, 0, 10 + 16 * e * a, C[3], 0.8 * a);
      if (e > 0.4) for (let i = 0; i < 3; i++) { const g = i * 2.1 + Math.floor(t * 30), w = bolt(rng(o.seed, Math.floor(t * 30), i), 0, 0, Math.cos(g) * 14, Math.sin(g) * 14, { jag: 0.4, depth: 3 }); for (let j = 1; j < w.length; j++) p.line(w[j - 1][0], w[j - 1][1], w[j][0], w[j][1], C[5], a); } } }
    ps.draw(p, "front"); lights.draw(p); } };
}
