// Everything that flies, head at (0, 0), pointing right. Drawn in greys: the game colours each by the gun that fired it.
import { fit, bolt, rng, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Shots", desc: "Pellet, round, tracer, shell, spike, energy bolt, plasma orb, pulse, coil slug and gravity well.", tags: ["projectile", "loop"],
  size: [104, 44], origin: [80, 22], duration: 0.2, loop: true, fps: 30, bg: "dark",
  options: { palette: ["#141414", "#333333", "#616161", "#8c8c8c", "#bfbfbf", "#e6e6e6", "#ffffff"], kind: "round", seed: 1 } };
export function draw(p, t, o) {
  const C = fit(o.palette, 7), k = o.kind, ph = (t / meta.duration) * TAU, f = Math.sin(ph), n = Math.floor(t * 30 + 0.01);
  const streak = (L, w, hot = 0.25) => { for (let i = -w; i <= w; i++) p.line(0, i, -L * (1 - Math.abs(i) * 0.3), i, (u) => C[u < hot ? 6 : u < 0.5 ? 5 : u < 0.75 ? 3 : 2], (u) => (1 - u * u) * (i ? 0.7 : 1)); };
  if (k === "pellet") { streak(9 + f, 0, 0.5); p.glow(0, 0, 5, C[4], 0.6); }
  if (k === "round") { streak(24 + 2 * f, 1); p.beam(-3, 0, 0, 0, 1.6, WHITE); p.glow(-1, 0, 8, C[4], 0.65); }
  if (k === "tracer") { streak(50 + 3 * f, 0, 0.45); p.beam(-9, 0, 0, 0, 1.4, WHITE); p.glowLine(0, 0, -36, 0, 5, C[3], 0.35); p.glow(0, 0, 7, C[4], 0.7); }
  if (k === "slug") { for (const s of [-1, 1]) p.line(-2, s * 2.5, -20 - 3 * f, s * 7, C[3], (u) => 0.75 * (1 - u)); streak(42, 1); p.beam(-7, 0, 1, 0, 4, C[4]); p.beam(-6, 0, 1, 0, 2, WHITE); p.glow(-1, 0, 12, C[4], 0.65); }
  if (k === "shell") {                                      // a solid casing you can see, base still burning
    for (let i = 0; i < 5; i++) p.circle(-12 - i * 5, Math.sin(ph + i * 2) * 1.2, 3.6 - i * 0.6, C[5 - i], 0.9 - i * 0.16);
    p.beam(-11, 0, -2, 0, 7, C[0]); p.beam(-10, 0, -3, 0, 5, C[2]); p.line(-10, -1, -3, -1, C[4]); p.poly([[-3, -3], [3, 0], [-3, 3]], C[5]); p.line(-8, -2, -8, 2, C[5]); p.glow(-12, 0, 11, C[4], 0.7);
  }
  if (k === "spike") {                                      // faster than its own noise
    streak(74, 0, 0.3); p.beam(-14, 0, 2, 0, 2.2, WHITE);
    for (const [x, r] of [[-6, 7], [-26, 11], [-48, 8]]) for (const s of [-1, 1]) p.line(x, 0, x - r, s * r * (0.8 + 0.1 * f), C[4], (u) => 0.8 * (1 - u * 0.7));
    p.glow(0, 0, 10, C[5], 0.7);
  }
  if (k === "bolt") { p.beam(-19, 0, 0, 0, 7 + f, C[2], 0.8); p.beam(-16, 0, 0, 0, 4.6, C[4]); p.beam(-12, 0, 0, 0, 2.2, WHITE); p.line(-19, 0, -30 - 3 * f, 0, C[3], (u) => 0.8 * (1 - u)); p.glow(-7, 0, 17, C[3], 0.8); }
  if (k === "orb") {
    for (let i = 1; i < 6; i++) p.circle(-i * 5.5, Math.sin(ph + i * 1.3) * (1 + i * 0.5), 6 - i, C[Math.max(1, 4 - i)], 0.75 - i * 0.1);
    p.circle(0, 0, 7.4 + 0.6 * f, C[3]); p.circle(0, 0, 5.6, C[4]); p.circle(1, -1, 3.2, WHITE); p.glow(0, 0, 19, C[3], 0.9);
    for (let i = 0; i < 3; i++) p.dot(Math.cos(ph + i * 2.1) * 10, Math.sin(ph + i * 2.1) * 9, C[5]);
  }
  if (k === "pulse") { for (const [x, r, c] of [[0, 9, 5], [-7, 7, 4], [-13, 5, 3]]) { p.arc(x - r, 0, r + 0.4 * f, 2.4, -1.05, 1.05, C[c]); p.arc(x - r, 0, r, 1, -0.7, 0.7, C[6]); } p.glow(-3, 0, 13, C[3], 0.7); }
  if (k === "coil") {
    p.beam(-13, 0, 2, 0, 5, C[3]); p.beam(-10, 0, 2, 0, 2.6, WHITE); p.line(-13, 0, -46, 0, C[4], (u) => 1 - u); p.glow(-6, 0, 18, C[3], 0.8);
    for (let i = 0; i < 4; i++) { const w = bolt(rng(o.seed, n, i), -2 - i * 9, 0, -12 - i * 9, (i % 2 ? 1 : -1) * (8 + (n + i) % 3 * 2), { jag: 0.4, depth: 3 }); for (let j = 1; j < w.length; j++) p.line(w[j - 1][0], w[j - 1][1], w[j][0], w[j][1], C[5]); }
  }
  if (k === "well") {                                       // light bent around nothing
    for (let i = 0; i < 4; i++) { const u = (i + t / meta.duration) / 4, r = 17 * (1 - u) + 4; p.ellipse(-20 * (1 - u) + 2, 0, r * 0.42, r, C[2 + Math.floor(u * 4)], 0.28 * Math.sin(u * Math.PI)); p.arc(-20 * (1 - u) + 2, 0, r, 1.4, -1.3, 1.3, C[3 + Math.floor(u * 3)], Math.sin(u * Math.PI)); }
    p.circle(2, 0, 5.5, C[0]); p.ring(2, 0, 6.5, 1.6, C[6]); p.glow(0, 0, 18, C[2], 0.6);
  }
}
