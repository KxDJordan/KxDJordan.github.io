// A small missile (or a tumbling grenade) at (0, 0), pointing right, its motor flickering.
import { fit, rng, WHITE, TAU, hex } from "../../core/index.js";
export const meta = { name: "Missile", desc: "A finned missile on a flickering motor.", tags: ["projectile", "loop"],
  size: [64, 32], origin: [44, 16], duration: 0.4, loop: true, fps: 30, bg: "dark",
  options: { palette: ["#3a1408", "#8a2f10", "#d9601a", "#ff9a2e", "#ffcf5a", "#fff0b0", "#ffffff"], grenade: 0, seed: 5 } };
const DK = hex("#23292e"), MD = hex("#5b646b"), LT = hex("#c9ced0"), BAND = hex("#c2452b");
export function draw(p, t, o) {
  const C = fit(o.palette, 7), r = rng(o.seed, Math.round(t * 30) % 12);
  if (o.grenade) { const a = (t / meta.duration) * TAU, c = Math.cos(a), s = Math.sin(a);
    p.beam(-c * 3, -s * 3, c * 3, s * 3, 7, DK); p.beam(-c * 3, -s * 3, c * 3, s * 3, 5, MD); p.circle(c * 2.6, s * 2.6, 1.6, BAND); p.px(-1, -2, LT);
    if (t < 0.2) { p.circle(-c * 4, -s * 4, 1, WHITE); p.glow(-c * 4, -s * 4, 9, C[4], 0.8); } return; }
  const L = r.range(12, 19);
  p.tri(-6, -2.5, -6, 2.5, -6 - L, 0, C[3]); p.tri(-6, -1.6, -6, 1.6, -6 - L * 0.65, 0, C[5]); p.line(-6, 0, -6 - L * 0.4, 0, WHITE);
  p.glow(-9, 0, 13, C[3], 0.7);
  p.tri(-6, -5, -2, 0, -6, 0, DK); p.tri(-6, 5, -2, 0, -6, 0, DK);
  p.beam(-5, 0, 4, 0, 5, DK); p.beam(-5, 0, 4, 0, 3, LT); p.line(-5, 1, 5, 1, MD); p.beam(5, 0, 7, 0, 2, BAND);
}
