// Fuel and ammunition going up. The recipe (fire puffs cooling to smoke, sparks, embers, brands, thrown grit) follows Sprite
// Fusion's open-source explosion (https://www.spritefusion.com/pixel-art-vfx/explosion), MIT License, Copyright (c) 2026 Hugo Duprez.
import { Particles, Bits, Lights, Blazes, P, PF, B, Rng, fit, band, flare, ease, clamp, hex, rgb, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Magazine blast", desc: "A white flash and shock ring over the salt, fire rolling into black smoke, sparks, burning scrap and torn plate.", tags: ["explosion", "one-shot"],
  size: [260, 200], origin: [130, 168], duration: 3.8, loop: false, fps: 24, bg: "ground",
  options: { palette: ["#4a1712", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"], size: 1, plates: 16, seed: 11 } };
const PLATE = ["#1c2226", "#48515a", "#8b979c"].map(hex), SALT = ["#b8a684", "#dccfae", "#8c7a5e"].map(hex);
export function create(o) {
  const F = fit(o.palette, 8), S = o.size, RAD = 17 * S, Y = -13 * S, R = new Rng(o.seed), ground = () => 0; let blazes, t = 0;
  const ps = new Particles({ rng: R, ground, sparks: [F[6], F[5], F[3], F[2]], onLand: (x, y) => blazes.add(x, y, R.range(0.5, 0.9), R.range(0.45, 0.7)) }); blazes = new Blazes(ps);
  const bits = new Bits({ ground }), lights = new Lights();
  lights.add(0, Y, RAD * 3.4, rgb(255, 176, 96), 0.7, 0.6); lights.add(0, Y, RAD * 1.6, WHITE, 0.7, 0.09);
  for (let i = 0; i < 58 * S; i++) { const a = R.range(0, TAU), d = R.range(0, RAD * 0.8), v = R.range(10, 95) * S; ps.spawn(P.FIRE, Math.cos(a) * d, Y + Math.sin(a) * d, Math.cos(a) * v, Math.sin(a) * v * 0.7 - 40, R.range(0.45, 1.05), 0, R.range(RAD * 0.26, RAD * 0.56), R.range(0, 0.06), R.chance(0.45) ? PF.SMOKES | PF.BIG : 0); }
  for (let i = 0; i < 16 * S; i++) { const a = R.range(0, TAU), d = R.range(0, RAD * 0.6); ps.spawn(P.SMOKE, Math.cos(a) * d, Y + Math.sin(a) * d, Math.cos(a) * 45, -R.range(15, 60), R.range(1, 1.9), 0, R.range(RAD * 0.36, RAD * 0.62), R.range(0.12, 0.4), PF.BIG); }
  for (let i = 0; i < 60 * S; i++) { const a = R.range(0, TAU), v = R.range(120, 320) * Math.sqrt(S); ps.spawn(P.SPARK, 0, Y, Math.cos(a) * v, Math.sin(a) * v - 60, R.range(0.2, 0.6)); }
  for (let i = 0; i < 22 * S; i++) { const a = R.range(0, TAU), v = R.range(25, 110); ps.spawn(P.EMBER, Math.cos(a) * RAD * 0.4, Y, Math.cos(a) * v, Math.sin(a) * v - 60, R.range(0.8, 1.6), F[3]); }
  for (let i = 0; i < 7 * (S - 0.4); i++) { const a = -Math.PI / 2 + R.range(-1.1, 1.1), v = R.range(130, 240); ps.spawn(P.BRAND, 0, Y, Math.cos(a) * v, Math.sin(a) * v, R.range(0.6, 1)); }
  for (let i = 0; i < 22 * S; i++) { const s = R.sign(); ps.spawn(P.DUST, s * R.range(0, RAD), -R.range(1, 5), s * R.range(80, 320) * S, -R.range(2, 30), R.range(0.8, 1.6), SALT[i % 2], R.range(6, 10) * S); }
  for (let i = 0; i < 40 * S; i++) { const u = R.range(-1, 1), a = -Math.PI / 2 + u * 0.7, v = R.range(70, 220) * S; ps.spawn(P.GRIT, u * 6, -1, Math.cos(a) * v, Math.sin(a) * v, R.range(0.8, 1.6), R.pick(SALT), R.chance(0.4) ? 2 : 1); }
  for (let i = 0; i < o.plates; i++) bits.add({ kind: B.CHUNK, x: R.range(-6, 6), y: Y, vx: R.range(-120, 120) * S, vy: -R.range(70, 240) * Math.sqrt(S), g: 1, drag: 0.4, bounce: 0.35, life: R.range(1.2, 2.1), a: R.range(0, TAU), va: R.range(-15, 15), s: R.int(1, 4) });
  bits.list.forEach((b) => (b.z = R.range(-7, 7)));
  const ring = (p, far) => { const u = t / 0.45; if (u < 1) band(p, 0, 0, RAD * (0.6 + 3.3 * ease.outCubic(u)), 0.24, 5 * S * (1 - u) + 1, 1.1 - u, [SALT[2], SALT[1], F[3], F[6]], (g) => (Math.sin(g) < 0) === far); };
  return { update(dt) { t += dt; bits.update(dt); blazes.update(dt); ps.update(dt); lights.update(dt); },
    drawBack(p) { ring(p, true); ps.draw(p, "back"); blazes.drawBack(p); },
    draw(p) { ring(p, false);
      for (const b of bits.list) { const z = b.y + b.z * clamp(t * 2.5), k = clamp(b.life / 0.4), r = 0.8 + b.s * 0.9, c = Math.cos(b.a) * r, s = Math.sin(b.a) * r; p.beam(b.x - c, z - s, b.x + c, z + s, 3, PLATE[0], k); p.line(b.x - c, z - s, b.x + c, z + s, PLATE[s > 0 ? 1 : 2], k); }
      ps.draw(p, "front"); const f = t / 0.1;
      if (f < 1) { p.circle(0, Y, RAD * (1.1 - 0.2 * f), F[5]); p.circle(0, Y, RAD * (0.85 - 0.3 * f), WHITE); flare(p, 0, Y, RAD * 2.2 * (1 - f * 0.5), 1 - f, F.slice(3)); }
      if (t < 0.28) { const e = t / 0.28; p.ring(0, Y, RAD * (0.6 + 1.8 * ease.outCubic(e)), 3 * (1 - e) + 0.6, F[e < 0.4 ? 6 : 4], 1 - e); }
      lights.draw(p); } };
}
