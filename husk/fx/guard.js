// A shield takes the hit: the plate rings, a curved face of light shows for a moment and sparks slide off its rim.
// Centred on the strike, arc facing left, back along the shot; the game rotates it.
import { Particles, Lights, P, Rng, fit, sparkle, seg, WHITE } from "../../core/index.js";
export const meta = { name: "Shield ring", desc: "A curved face of light on a struck shield, sparks sliding off the rim.", tags: ["shield", "one-shot"],
  size: [124, 124], origin: [62, 62], duration: 0.8, loop: false, fps: 30, bg: "ground",
  options: { palette: ["#1d2a30", "#3d5a66", "#6f97a3", "#a9d0d6", "#dff4f2", "#ffffff", "#ffffff"], seed: 6 } };
export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), H = 0, ps = new Particles({ rng: R, sparks: ["#ffffff", "#fff0b0", "#ffcf5a", "#d9601a"] }), lights = new Lights(); let t = 0;
  lights.add(-8, -H, 34, C[3], 0.7, 0.3);
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const a = Math.PI + s * R.range(0.9, 1.7), v = R.range(80, 200); ps.spawn(P.SPARK, -9, -H + s * R.range(4, 15), Math.cos(a) * v, Math.sin(a) * v, R.range(0.15, 0.5)); }
  return { update(dt) { t += dt; ps.update(dt); lights.update(dt); }, draw(p) {
    const u = seg(t, 0, 0.32), k = 1 - u;
    if (k > 0) { for (let i = 0; i < 3; i++) p.arc(12 + i * 4, -H, 23 + i, 2.6 * k + 0.5, Math.PI - 0.95 + i * 0.15, Math.PI + 0.95 - i * 0.15, i ? C[3 - i] : u < 0.3 ? WHITE : C[4], k * (1 - i * 0.25));
      sparkle(p, -11, -H, 13 * k, WHITE, C[3], 0.7); }
    ps.draw(p); lights.draw(p); } };
}
