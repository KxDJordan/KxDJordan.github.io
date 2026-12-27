// Smoke pouring from the stump of a lost part. (0, 0) is the wound. Every knot is a function of its own phase, so it loops cleanly.
import { hash as whole, hex, mix, clamp, TAU } from "../../core/index.js";
const hash = (...n) => whole(...n) / 4294967296;
export const meta = { name: "Wreck smoke", desc: "Oily smoke climbing off torn metal, with an ember in its throat.", tags: ["smoke", "loop"],
  size: [64, 88], origin: [28, 78], duration: 2, loop: true, fps: 15, bg: "ground", options: { seed: 3, n: 15 } };
const S = ["#15191b", "#2b3032", "#4b4f4f", "#77756f", "#a19c92"].map(hex);
export function draw(p, t, o) {
  const T = meta.duration, k = [];
  for (let i = 0; i < o.n; i++) { const u = (t / T + i / o.n) % 1; k.push([u, i]); }
  k.sort((a, b) => b[0] - a[0]);
  for (const [u, i] of k) {
    const h = hash(i, o.seed), g = hash(i, o.seed, 7), y = -3 - 50 * Math.pow(u, 0.85), x = Math.sin(u * 5 + h * 2) * (1 + 3 * u) + 11 * u * u + (g - 0.5) * 13 * u, r = 2.2 + 7.4 * Math.sqrt(u) * (0.75 + 0.5 * h), a = clamp(u * 12) * clamp((1 - u) * 2.6);
    if (a < 0.06) continue; const c = mix(S[u < 0.3 ? 0 : 1], S[2], clamp(u * 1.2));
    p.circle(x, y, r, c, a); p.circle(x - r * 0.28, y - r * 0.3, r * 0.6, mix(S[2], S[u < 0.45 ? 3 : 4], clamp(u * 1.4)), a * 0.9);
  }
  const f = 0.6 + 0.4 * Math.sin((t / T) * TAU * 4);
  p.circle(0, -1, 2, hex("#d9501a"), 0.9); p.circle(0, -1, 1, hex("#ffd27a"), f); p.glow(0, -1, 8, hex("#ff7a2a"), 0.5 * f);
  for (let i = 0; i < 3; i++) { const u = (t / T * 2 + i / 3) % 1; p.px(Math.sin(i * 2.4) * 9 * u, -2 - 26 * u + 10 * u * u, hex(u < 0.5 ? "#ffcf5a" : "#d9501a")); }
}
