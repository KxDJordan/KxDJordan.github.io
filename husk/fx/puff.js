// One knot of a smoke trail. The game drops these along a missile's path.
import { Particles, P, Rng, hex, smooth } from "../../core/index.js";
export const meta = { name: "Trail puff", desc: "A knot of motor smoke that swells, lifts and thins.", tags: ["smoke", "one-shot"],
  size: [48, 48], origin: [24, 30], duration: 0.9, loop: false, fps: 20, bg: "dark", options: { palette: ["#6f6a66", "#cfc6b8"], seed: 2 } };
export function create(o) {
  const R = new Rng(o.seed), ps = new Particles({ rng: R }); let t = 0;
  for (let i = 0; i < 4; i++) ps.spawn(P.SMOKE, R.range(-2, 2), R.range(-2, 2), R.range(-9, 9), R.range(-9, 0), R.range(0.5, 0.8), hex(o.palette[1]), R.range(2, 3.6));
  return { update(dt) { t += dt; ps.update(dt); }, draw(p) { ps.draw(p); const k = 1 - smooth(0, 0.12, t); if (k > 0) p.glow(0, 0, 9, hex("#ffb45a"), 0.7 * k); } };
}
