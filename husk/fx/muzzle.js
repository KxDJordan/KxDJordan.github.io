// Barrel flash. Points right from the muzzle at (0, 0); the game rotates it, so nothing here falls.
import { Particles, Lights, P, Rng, fit, sparkle, clamp, WHITE } from "../../core/index.js";
export const meta = { name: "Muzzle flash", desc: "A white-hot jet with two side vents, a glint and thrown sparks.", tags: ["gun", "one-shot"],
  size: [84, 60], origin: [20, 30], duration: 0.4, loop: false, fps: 30, bg: "dark",
  options: { palette: ["#3a1408", "#8a2f10", "#d9601a", "#ff9a2e", "#ffcf5a", "#fff0b0", "#ffffff"], power: 1, seed: 4 } };
export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), S = o.power, L = 20 * S, ps = new Particles({ rng: R, sparks: [C[6], C[5], C[4], C[2]] }), lights = new Lights();
  lights.add(6, 0, 26 * S, C[4], 0.8, 0.18);
  for (let i = 0; i < 9 * S; i++) { const a = R.range(-0.45, 0.45), v = R.range(90, 210) * S; ps.spawn(P.MOTE, 6, 0, Math.cos(a) * v, Math.sin(a) * v, R.range(0.1, 0.26), C[5], 0.8); }
  for (let i = 0; i < 4 * S; i++) ps.spawn(P.VAPOUR, 5 + i * 3, R.range(-2, 2), R.range(20, 50), R.range(-10, 10), R.range(0.22, 0.36), C[1], R.range(0.6, 1) * S);
  let t = 0;
  const jet = (p, a, len, w, k) => { const c = Math.cos(a), s = Math.sin(a);
    for (const [m, col] of [[1, C[2]], [0.78, C[4]], [0.52, WHITE]]) p.poly([[0, -w * m * 0.4], [len * m * 0.35, -w * m], [len * m, 0], [len * m * 0.35, w * m], [0, w * m * 0.4]].map(([x, y]) => [x * c - y * s, x * s + y * c]), col, k); };
  return { update(dt) { t += dt; ps.update(dt); lights.update(dt); }, draw(p) {
    ps.draw(p, "back"); const u = t / 0.13;
    if (u < 1) { const k = 1 - u * u; jet(p, 0, L * (0.8 + u * 0.5), 5 * S * k + 0.6, clamp(k * 1.4)); jet(p, -0.95, L * 0.45 * k, 2 * S * k + 0.4, k); jet(p, 0.95, L * 0.45 * k, 2 * S * k + 0.4, k); sparkle(p, 4, 0, 9 * S * k, C[6], C[4], 0.7); }
    ps.draw(p, "front"); lights.draw(p); } };
}
