// One 64 pixel length of a beam, from (0, 0) to the right. Its ends match, so the game lays as many end to end as the shot needs.
// line: a clean thread. lance: a fat core. helix: two strands wound together. pair: a hot bar that breaks into rungs.
import { fit, clamp, WHITE, TAU } from "../../core/index.js";
export const meta = { name: "Beam", desc: "A tiling length of beam that snaps on, holds and burns out.", tags: ["beam", "one-shot"],
  size: [64, 44], origin: [0, 22], duration: 0.5, loop: false, fps: 30, bg: "dark",
  options: { palette: ["#141414", "#333333", "#616161", "#8c8c8c", "#bfbfbf", "#e6e6e6", "#ffffff"], kind: "line", seed: 2 } };
export function draw(p, t, o) {
  const C = fit(o.palette, 7), life = { line: 0.24, lance: 0.46, helix: 0.46, pair: 0.44 }[o.kind], u = t / life; if (u >= 1) return;
  const k = u < 0.12 ? 0.5 + u / 0.24 : 1 - clamp((u - 0.4) / 0.6), W = { line: 1.5, lance: 6, helix: 2, pair: 4 }[o.kind] * k, roll = t * 26, a = Math.min(1, k * 2.2);
  p.shade(0, -21, 63, 21, (x, y, out) => {
    const g = (x + 0.5) / 64 * TAU, d = Math.abs(y); let c = -1, z = 1;
    if (o.kind === "line") c = d <= W * 0.5 ? 6 : d <= W * 0.5 + 1 ? 4 : d <= W * 0.5 + 2.2 ? 2 : -1;
    if (o.kind === "lance") { const w = W * (1 + 0.14 * Math.sin(g * 3 - roll) + 0.08 * Math.sin(g * 5 + roll)); c = d < w * 0.45 ? 6 : d < w * 0.75 ? 5 : d < w ? 4 : d < w * 1.35 ? 2 : -1; if (d > w * 1.6 && d < w * 1.6 + 1 && Math.sin(g * 4 - roll * 1.4) > 0.75) c = 5; }
    if (o.kind === "helix") { c = d <= W * 0.6 ? 6 : d <= W * 0.6 + 1 ? 4 : -1; for (const s of [0, Math.PI]) { const q = Math.abs(y - Math.sin(g * 2 - roll + s) * 10 * (0.4 + 0.6 * k)); if (q < 1.7) c = Math.max(c, Math.cos(g * 2 - roll + s) > 0 ? 5 : 3); } }
    if (o.kind === "pair") { const w = W * (0.75 + 0.35 * Math.sin(g * 4 - roll * 1.3)); c = d < w * 0.5 ? 6 : d < w ? 5 : d < w * 1.3 ? 3 : -1; if (Math.sin(g * 8 - roll * 2) > 0.82 && d < W * 2.4) c = Math.max(c, 4); }
    if (c < 0) return; out.c = c > 5 ? WHITE : C[c]; out.a = a * z; });
  for (let x = 0; x < 64; x += 8) p.glow(x + 4, 0, 6 + W * 2.4, C[3], 0.3 * k);
}
