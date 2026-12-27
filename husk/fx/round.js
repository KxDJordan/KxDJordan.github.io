// Bullets in flight, head at (0, 0), pointing right: a tracer or a heavy slug with a pressure cone.
import { fit, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Tracer", desc: "A tapering streak of light with a white head.", tags: ["projectile", "loop"],
  size: [68, 28], origin: [54, 14], duration: 0.2, loop: true, fps: 30, bg: "dark",
  options: { palette: ["#3a1408", "#8a2f10", "#d9601a", "#ff9a2e", "#ffcf5a", "#fff0b0", "#ffffff"], heavy: 0, seed: 1 } };
export function draw(p, t, o) {
  const C = fit(o.palette, 7), f = Math.sin((t / meta.duration) * TAU), L = o.heavy ? 42 : 24 + 2 * f;
  if (o.heavy) for (const s of [-1, 1]) p.line(-2, s * 2.5, -20 - 3 * f, s * 7, C[3], (u) => 0.75 * (1 - u));
  p.line(0, 0, -L, 0, (u) => C[u < 0.25 ? 6 : u < 0.5 ? 5 : u < 0.75 ? 3 : 2], (u) => 1 - u * u);
  for (const s of [-1, 1]) p.line(0, s, -L * (o.heavy ? 0.7 : 0.45), s, (u) => C[u < 0.35 ? 4 : 2], (u) => 1 - u);
  if (o.heavy) { p.beam(-7, 0, 1, 0, 4, C[4]); p.beam(-6, 0, 1, 0, 2, WHITE); } else p.beam(-3, 0, 0, 0, 1.6, WHITE);
  p.glow(-1, 0, o.heavy ? 12 : 8, C[4], 0.65); p.glowLine(0, 0, -L * 0.7, 0, 5, C[3], 0.3);
}
