// A stray shot meeting the scenery at (0, 0), which is DROP px off the ground for things that stand and on it for the ground itself.
import { Particles, Bits, Lights, P, B, Rng, hex, sparkle, clamp, ease, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Stray impact", desc: "Metal rings with sparks, stone and brick chip, wood splinters, coral snaps, salt spurts, and hot shots leave glass.", tags: ["impact", "ground", "one-shot"],
  size: [140, 110], origin: [70, 80], duration: 1.1, loop: false, fps: 24, bg: "ground", options: { kind: "metal", seed: 3 } };
const M = { metal: ["#1c2226", "#48515a", "#8b979c", "#d8dfe0"], stone: ["#4c463e", "#81786a", "#b3a992", "#dcd3bb"], brick: ["#4a2a22", "#8d4a36", "#b9705a", "#d9b49a"], wood: ["#3a2616", "#704a28", "#a87440", "#d9ad70"], coral: ["#6b3a3a", "#b0665c", "#dc9a86", "#f6d9c8"], salt: ["#7d6a50", "#b8a684", "#dccfae", "#f6ecd2"] };
export function create(o) {
  const k = o.kind, R = new Rng(o.seed), glass = k === "glass", C = (M[k] || M.salt).map(hex), floor = k === "salt" || glass ? 0 : 20, ground = () => floor, metal = k === "metal"; let t = 0;
  const ps = new Particles({ rng: R, ground, sparks: ["#fff8dc", "#ffe08a", "#ff9a2e", "#b0461a"] }), bits = new Bits({ ground }), lights = new Lights();
  if (metal) { lights.add(0, 0, 22, "#ffcf7a", 0.7, 0.14); for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + R.range(-1.5, 1.5), v = R.range(70, 260); ps.spawn(P.SPARK, 0, 0, Math.cos(a) * v, Math.sin(a) * v, R.range(0.14, 0.5)); } }
  else if (!glass) {
    for (let i = 0; i < (k === "salt" ? 12 : 20); i++) { const a = -Math.PI / 2 + R.range(-1, 1) * (k === "salt" ? 0.5 : 1.1), v = R.range(50, k === "salt" ? 170 : 200); ps.spawn(P.GRIT, R.range(-2, 2), -1, Math.cos(a) * v, Math.sin(a) * v, R.range(0.4, 0.9), R.pick(C), R.chance(k === "salt" ? 0.2 : 0.5) ? 2 : 1); }
    for (let i = 0; i < (k === "wood" ? 2 : 6); i++) ps.spawn(P.DUST, R.range(-3, 3), -2, R.range(-30, 30), -R.range(10, k === "salt" ? 90 : 45), R.range(0.4, 0.9), R.pick([C[2], C[3]]), R.range(2.5, 5));
    if (k === "wood") for (let i = 0; i < 8; i++) bits.add({ kind: B.CHUNK, x: 0, y: 0, vx: R.range(-110, 110), vy: -R.range(40, 170), g: 1, drag: 0.5, bounce: 0.25, life: R.range(0.5, 0.9), a: R.range(0, TAU), va: R.range(-18, 18), s: R.int(2, 4) });
    if (k === "brick" || k === "coral") for (let i = 0; i < 5; i++) bits.add({ kind: B.CHUNK, x: 0, y: 0, vx: R.range(-70, 70), vy: -R.range(40, 130), g: 1, drag: 0.4, bounce: 0.3, life: R.range(0.5, 0.9), a: R.range(0, TAU), va: R.range(-12, 12), s: R.int(1, 2) });
  } else { lights.add(0, 0, 30, "#ffb060", 0.8, 0.5); for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + R.range(-0.9, 0.9), v = R.range(50, 170); ps.spawn(P.SPARK, 0, -1, Math.cos(a) * v, Math.sin(a) * v, R.range(0.2, 0.55)); } for (let i = 0; i < 6; i++) ps.spawn(P.VAPOUR, R.range(-6, 6), -2, R.range(-8, 8), -R.range(20, 50), R.range(0.5, 0.95), hex("#e8dfd0"), R.range(2, 4), i * 0.04); }
  return { update(dt) { t += dt; ps.update(dt); bits.update(dt); lights.update(dt); }, draw(p) {
    if (glass) { const u = t / 1.05, a = 1 - u; if (a > 0) for (const [r, c] of [[13, "#5a2412"], [10.5, "#d9501a"], [7.5, "#ffa63a"], [4, "#fff2c0"]]) { const q = r * (0.5 + 0.5 * ease.outCubic(clamp(t / 0.1))) * (r < 12 ? clamp(a * 1.25 - (13 - r) * 0.03) : 1); if (q > 0.6) p.ellipse(0, 0, q, q * 0.36, hex(c), clamp(a * 2)); } }
    ps.draw(p, "back"); for (const b of bits.list) { const z = clamp(b.life / 0.25), r = 0.8 + b.s * 0.8, c = Math.cos(b.a) * r, s = Math.sin(b.a) * r; p.beam(b.x - c, b.y - s, b.x + c, b.y + s, k === "wood" ? 1.8 : 3, C[0], z); p.line(b.x - c, b.y - s, b.x + c, b.y + s, C[s > 0 ? 2 : 3], z); }
    ps.draw(p, "front"); if (metal && t < 0.14) { const q = 1 - t / 0.14; sparkle(p, 0, 0, 12 * q, "#fffbe8", "#ffb84a", 0.8); p.circle(0, 0, 3 * q, WHITE); } lights.draw(p); } };
}
