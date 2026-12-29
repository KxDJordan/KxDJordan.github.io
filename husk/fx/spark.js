// Shot meets armour. (0, 0) is the floor under the machine and the strike is H px up, so sparks fall and bounce.
// level 0 graze: sparks skip on past. level 1 hit: a burst thrown back. level 2 critical: flare, ring, torn plate.
import { Particles, Bits, Lights, P, B, Rng, fit, sparkle, flare, hex, clamp, ease, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Armour strike", desc: "Sparks off plate, from a glancing skip to a critical that tears metal loose.", tags: ["impact", "sparks", "one-shot"],
  size: [168, 116], origin: [84, 100], duration: 1.1, loop: false, fps: 30, bg: "ground",
  options: { palette: ["#3a1408", "#8a2f10", "#d9601a", "#ff9a2e", "#ffcf5a", "#fff0b0", "#ffffff"], level: 1, seed: 8 } };
const H = 30, PLATE = ["#1c2226", "#48515a", "#8b979c", "#d8dfe0"].map(hex);
export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), n = o.level, ps = new Particles({ rng: R, ground: () => 0, sparks: [C[5], C[4], C[3], C[2]] }), lights = new Lights(), bits = new Bits({ ground: () => 0 });
  lights.add(0, -H, [16, 28, 50][n], C[4], [0.5, 0.75, 0.95][n], [0.16, 0.25, 0.45][n]);
  for (let i = 0; i < [20, 34, 70][n]; i++) {
    const a = n === 0 ? R.range(-0.62, 0.02) : n === 1 ? Math.PI + R.range(-1.1, 1.1) : R.range(0, TAU), v = R.range(70, [260, 230, 300][n]);
    ps.spawn(P.SPARK, 0, -H, Math.cos(a) * v, Math.sin(a) * v - (n ? 50 : 10), R.range(0.14, [0.4, 0.5, 0.75][n]));
  }
  for (let i = 0; i < [1, 4, 8][n]; i++) ps.spawn(P.VAPOUR, R.range(-3, 3), -H + R.range(-3, 3), R.range(-22, 22), R.range(-26, -6), R.range(0.35, 0.7), hex("#6b625c"), R.range(0.8, 1.4));
  if (n === 2) for (let i = 0; i < 9; i++) bits.add({ kind: B.CHUNK, x: 0, y: -H, vx: R.range(-120, 120), vy: -R.range(50, 190), g: 1, drag: 0.4, bounce: 0.35, life: R.range(0.55, 0.95), a: R.range(0, TAU), va: R.range(-16, 16), s: R.int(1, 3) });
  bits.list.forEach((b) => (b.z = R.range(-7, 7)));
  let t = 0; const life = [0.12, 0.16, 0.24][n], arm = [7, 13, 24][n];
  return { update(dt) { t += dt; ps.update(dt); bits.update(dt); lights.update(dt); }, draw(p) {
    ps.draw(p, "back");
    for (const b of bits.list) { const z = b.y + b.z * clamp(t * 2.5), k = clamp(b.life / 0.25), r = 1 + b.s * 0.7, c = Math.cos(b.a) * r, s = Math.sin(b.a) * r; p.beam(b.x - c, z - s, b.x + c, z + s, 2.6, PLATE[0], k); p.line(b.x - c, z - s, b.x + c, z + s, PLATE[s > 0 ? 2 : 3], k); }
    ps.draw(p, "front"); const u = t / life;
    if (u < 1) { const k = 1 - u;
      if (n === 2) { if (u < 0.35) p.circle(0, -H, 9 * (1 - u), WHITE); flare(p, 0, -H, arm * (0.5 + 0.5 * k), k, C.slice(2)); }
      else if (n === 1 && u < 0.4) p.circle(0, -H, 4 * k, WHITE);
      sparkle(p, 0, -H, arm * k, C[6], C[4], 0.8); }
    if (n === 2 && t < 0.34) { const e = t / 0.34; p.ring(0, -H, 6 + 26 * ease.outCubic(e), 2.4 * (1 - e) + 0.6, C[e < 0.4 ? 5 : 3], 1 - e); }
    lights.draw(p); } };
}
