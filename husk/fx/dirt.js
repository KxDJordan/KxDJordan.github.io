// Salt kicked up off the Pan. A stray round, or (big) a footfall, a heavy blow or a falling tower.
import { Particles, P, PF, Rng, hex, band, ease } from "../../core/index.js";
export const meta = { name: "Salt kick", desc: "A spout of salt grit and pale dust that hangs and thins.", tags: ["dust", "ground", "one-shot"],
  size: [150, 84], origin: [75, 70], duration: 1.6, loop: false, fps: 24, bg: "ground",
  options: { palette: ["#7d6a50", "#b8a684", "#dccfae", "#f6ecd2"], big: 0, seed: 3 } };
export function create(o) {
  const C = o.palette.map(hex), R = new Rng(o.seed), S = o.big ? 1 : 0.5, ps = new Particles({ rng: R, ground: () => 0 }); let t = 0;
  for (let i = 0; i < (o.big ? 44 : 20); i++) { const a = -Math.PI / 2 + R.range(-0.7, 0.7) * (o.big ? 1.5 : 0.8), v = R.range(60, 230) * (o.big ? 0.8 : 0.75); ps.spawn(P.GRIT, R.range(-6, 6) * S, -1, Math.cos(a) * v, Math.sin(a) * v, R.range(0.5, 1.2), R.pick(C), R.chance(0.4) ? 2 : 1); }
  if (o.big) for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; ps.spawn(P.DUST, s * R.range(2, 16), -R.range(3, 6), s * R.range(60, 220), -R.range(5, 40), R.range(0.8, 1.45), R.pick([C[1], C[2], C[3]]), R.range(6, 10), R.range(0, 0.05)); }
  for (let i = 0; i < (o.big ? 9 : 8); i++) ps.spawn(P.DUST, R.range(-5, 5) * S, -R.range(2, 8), R.range(-40, 40) * S, -R.range(40, 190) * (o.big ? 0.8 : 0.9), R.range(0.6, 1.3), R.pick([C[1], C[2], C[3]]), R.range(4, 8) * (o.big ? 1.1 : 0.7));
  const ring = (p, far) => { const u = t / 0.4; if (o.big && u < 1) band(p, 0, 0, 12 + 50 * ease.outCubic(u), 0.22, 4 * (1 - u) + 0.8, 1 - u, C, (g) => (Math.sin(g) < 0) === far); };
  return { update(dt) { t += dt; ps.update(dt); }, drawBack(p) { ring(p, true); ps.draw(p, "back"); }, draw(p) { ring(p, false); ps.draw(p, "front"); } };
}
