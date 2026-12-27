// One missile's warhead going off against armour, at body height. Same fire recipe as blast.js (after Sprite Fusion's MIT explosion),
// but quick and without the ground ring, because four can land on one HUSK within a third of a second.
import { Particles, Bits, Lights, P, PF, B, Rng, fit, flare, ease, clamp, hex, rgb, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Warhead", desc: "A white pop and star flare on the plate, a ball of fire curling into dark smoke, sparks and a few torn scraps.", tags: ["explosion", "one-shot"],
  size: [150, 150], origin: [75, 86], duration: 2.4, loop: false, fps: 24, bg: "ground",
  options: { palette: ["#4a1712", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"], size: 1, seed: 5 } };
const PLATE = ["#1c2226", "#48515a", "#8b979c"].map(hex);
export function create(o) {
  const F = fit(o.palette, 8), S = o.size, RAD = 11 * S, R = new Rng(o.seed), ground = () => 38; let t = 0;
  const ps = new Particles({ rng: R, ground, sparks: [F[6], F[5], F[3], F[2]] }), bits = new Bits({ ground }), lights = new Lights();
  lights.add(0, 0, RAD * 3.2, rgb(255, 176, 96), 0.65, 0.35); lights.add(0, 0, RAD * 1.6, WHITE, 0.7, 0.08);
  for (let i = 0; i < 26; i++) { const a = R.range(0, TAU), d = R.range(0, RAD * 0.7), v = R.range(10, 62) * S; ps.spawn(P.FIRE, Math.cos(a) * d, Math.sin(a) * d, Math.cos(a) * v, Math.sin(a) * v * 0.8 - 22, R.range(0.28, 0.6), 0, R.range(RAD * 0.28, RAD * 0.58), R.range(0, 0.04), R.chance(0.35) ? PF.SMOKES : 0); }
  for (let i = 0; i < 6; i++) { const a = R.range(0, TAU); ps.spawn(P.SMOKE, Math.cos(a) * RAD * 0.4, Math.sin(a) * RAD * 0.4, Math.cos(a) * 22, -R.range(18, 42), R.range(0.5, 0.95), 0, R.range(RAD * 0.3, RAD * 0.5), R.range(0.1, 0.24)); }
  for (let i = 0; i < 26; i++) { const a = R.range(0, TAU), v = R.range(110, 270); ps.spawn(P.SPARK, 0, 0, Math.cos(a) * v, Math.sin(a) * v - 40, R.range(0.14, 0.4)); }
  for (let i = 0; i < 7; i++) { const a = R.range(0, TAU), v = R.range(25, 80); ps.spawn(P.EMBER, 0, 0, Math.cos(a) * v, Math.sin(a) * v - 40, R.range(0.5, 1), F[3]); }
  for (let i = 0; i < 5; i++) bits.add({ kind: B.CHUNK, x: 0, y: 0, vx: R.range(-90, 90), vy: -R.range(50, 150), g: 1, drag: 0.4, bounce: 0.3, life: R.range(0.6, 1.1), a: R.range(0, TAU), va: R.range(-15, 15), s: R.int(1, 2) });
  return { update(dt) { t += dt; bits.update(dt); ps.update(dt); lights.update(dt); },
    drawBack(p) { ps.draw(p, "back"); },
    draw(p) {
      for (const b of bits.list) { const k = clamp(b.life / 0.3), r = 0.8 + b.s * 0.8, c = Math.cos(b.a) * r, s = Math.sin(b.a) * r; p.beam(b.x - c, b.y - s, b.x + c, b.y + s, 3, PLATE[0], k); p.line(b.x - c, b.y - s, b.x + c, b.y + s, PLATE[s > 0 ? 1 : 2], k); }
      ps.draw(p, "front"); const f = t / 0.09;
      if (f < 1) { p.circle(0, 0, RAD * (1.1 - 0.2 * f), F[5]); p.circle(0, 0, RAD * (0.8 - 0.3 * f), WHITE); flare(p, 0, 0, RAD * 2.3 * (1 - f * 0.5), 1 - f, F.slice(3)); }
      if (t < 0.22) { const e = t / 0.22; p.ring(0, 0, RAD * (0.6 + 1.5 * ease.outCubic(e)), 2.4 * (1 - e) + 0.6, F[e < 0.4 ? 6 : 4], 1 - e); }
      lights.draw(p); } };
}
