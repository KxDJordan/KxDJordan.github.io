// Edges in motion, through (0, 0) with the blow travelling right. The game mirrors and colours them.
// slash: the plain crescent. cut: one long thin draw. sweep: a wide flat arc. cleave: overhead and into the ground. hook: a curved blade closing round.
// cross: two at once. stab: a dagger's point. thrust: a long spear line. flurry: a fan of quick points.
import { Particles, Lights, P, Rng, fit, sparkle, clamp, ease, smooth, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Blades", desc: "Crescents, draws, sweeps, crosses, stabs and thrusts, each with thrown filings.", tags: ["melee", "one-shot"],
  size: [148, 140], origin: [74, 72], duration: 0.62, loop: false, fps: 30, bg: "dark",
  options: { palette: ["#141414", "#333333", "#616161", "#8c8c8c", "#bfbfbf", "#e6e6e6", "#ffffff"], kind: "slash", seed: 7 } };
// centre x, centre y, radius, thickness, start and end angle, delay, seconds to cross, flattening
const ARCS = { slash: [[-20, 0, 40, 12, -1.75, 1.15, 0, 0.08, 1], [-20, 0, 31, 6, -1.75, 1.15, 0.03, 0.08, 1]], cut: [[-70, 34, 92, 5, -1.05, 0.12, 0, 0.05, 1]], sweep: [[-14, -4, 58, 15, 2.5, -0.55, 0, 0.13, 0.42], [-14, -4, 44, 6, 2.5, -0.55, 0.04, 0.13, 0.42]],
  cleave: [[-34, 24, 56, 20, -2.1, 0.1, 0, 0.1, 1], [-34, 24, 40, 8, -2.1, 0.1, 0.03, 0.1, 1]], hook: [[0, 0, 30, 9, -2.6, 1.9, 0, 0.14, 1]], cross: [[-34, -18, 52, 8, -0.75, 0.95, 0, 0.06, 1], [-34, 18, 52, 8, 0.75, -0.95, 0.09, 0.06, 1]] };
const LINES = { stab: [[-34, 0, 30, 0, 3.4, 0]], thrust: [[-66, 3, 56, -3, 4.6, 0], [-50, 8, 34, 3, 1.6, 0.03], [-50, -4, 34, -8, 1.6, 0.03]], flurry: [[-40, 4, 34, -14, 2.4, 0], [-42, 0, 40, 2, 2.4, 0.05], [-38, -6, 32, 16, 2.4, 0.1], [-44, 0, 46, -4, 2.8, 0.15]] };
export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), ps = new Particles({ rng: R, sparks: [C[6], C[5], C[3], C[2]] }), lights = new Lights(), arcs = ARCS[o.kind] || [], lines = LINES[o.kind] || []; let t = 0;
  lights.add(8, 0, 32, C[4], 0.55, 0.24);
  for (const [cx, cy, r, w, a0, a1, d, s, q] of arcs) for (let i = 0; i < 6 + w * 0.7; i++) { const u = R.range(0.3, 1), g = a0 + (a1 - a0) * u, v = R.range(50, 170), m = Math.sign(a1 - a0); ps.spawn(P.MOTE, cx + Math.cos(g) * r, cy + Math.sin(g) * r * q, (Math.cos(g) * 0.5 - Math.sin(g) * 0.7 * m) * v, (Math.sin(g) * 0.5 + Math.cos(g) * 0.7 * m) * v * 0.7, R.range(0.12, 0.38), C[4 + R.int(0, 1)], 0.8, d + s * u); }
  for (const [, , x, y, w, d] of lines) for (let i = 0; i < 5 + w; i++) { const a = R.range(-0.7, 0.7), v = R.range(60, 200); ps.spawn(P.MOTE, x * 0.6, y * 0.6, Math.cos(a) * v, Math.sin(a) * v, R.range(0.1, 0.3), C[5], 0.8, d + 0.04); }
  const smear = (p, [cx, cy, r, w0, a0, a1, d, s, q]) => { const u = t - d; if (u < 0) return; const head = ease.outExpo(clamp(u / s)), tail = smooth(0.06, 0.32, u); if (tail >= 1) return;
    const m = Math.sign(a1 - a0), L = Math.abs(a1 - a0), a = L * tail, b = L * head, span = b - a; if (span < 0.03) return;
    p.shade(cx - r - 1, cy - r * q - 1, cx + r + 1, cy + r * q + 1, (x, y, out) => { const dx = x - cx, dy = (y - cy) / q, e = Math.hypot(dx, dy); let g = (Math.atan2(dy, dx) - a0) * m; g = ((g % TAU) + TAU) % TAU; const v = (g - a) / span; if (v < 0 || v > 1) return;
      const w = w0 * Math.pow(Math.sin(Math.PI * Math.pow(v, 1.7)), 0.7) * (1 - tail * 0.6), z = (r - e) / w; if (z < 0 || z > 1) return; out.c = C[clamp(Math.round(6.4 - z * 3.4 - u * 7 + v), 1, 6)]; out.a = Math.min(1, v * 2.5); });
    for (let g = a; g < b; g += 0.3) { const h = a0 + g * m; p.glow(cx + Math.cos(h) * (r - 3), cy + Math.sin(h) * (r - 3) * q, 9, C[3], 0.22 * (1 - tail)); }
    const f = u - s * 0.7; if (f > 0 && f < 0.16) sparkle(p, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r * q, 10 * (1 - f / 0.16), C[6], C[3], 0.7); };
  const jab = (p, [x0, y0, x1, y1, w, d]) => { const u = t - d; if (u < 0 || u > 0.24) return; const h = ease.outExpo(clamp(u / 0.05)), b = smooth(0.05, 0.24, u), at = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k], A = at(b), Z = at(h), n = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / n, ny = (x1 - x0) / n, M = [A[0] + (Z[0] - A[0]) * 0.72, A[1] + (Z[1] - A[1]) * 0.72];
    for (const [k, c] of [[1, C[2]], [0.68, C[4]], [0.36, WHITE]]) { const q = w * k * (1 - b * 0.7); p.poly([A, [M[0] + nx * q, M[1] + ny * q], Z, [M[0] - nx * q, M[1] - ny * q]], c, 1 - b * 0.6); }
    p.glowLine(A[0], A[1], Z[0], Z[1], 7, C[3], 0.35 * (1 - b)); if (u < 0.12) sparkle(p, Z[0], Z[1], 9 * (1 - u / 0.12), C[6], C[4], 0.8); };
  return { update(dt) { t += dt; ps.update(dt); lights.update(dt); }, draw(p) { for (const a of [...arcs].reverse()) smear(p, a); for (const l of lines) jab(p, l); ps.draw(p); lights.draw(p); } };
}
