// A spent case, tumbling out of the breech at (0, 0). The floor is 26 px down.
import { hex } from "../../core/index.js";
export const meta = { name: "Spent case", desc: "Flips up, falls, bounces once and lies there a moment.", tags: ["gun", "one-shot"], size: [60, 70], origin: [44, 34], duration: 0.8, loop: false, fps: 24, bg: "ground", options: { big: 0 } };
export function draw(p, t, o) {
  const S = o.big ? 1.6 : 1, T1 = 0.4, T2 = 0.56; if (t > 0.74) return; let x, y, a;
  if (t < T1) { x = -34 * t; y = -120 * t + 462 * t * t; a = t * 22; } else if (t < T2) { const u = t - T1; x = -13.6 - 24 * u; y = 26 - 70 * u + 437 * u * u; a = 8.8 + u * 14; } else { x = -17.4; y = 26; a = 11; }
  const c = Math.cos(a) * 2 * S, s = Math.sin(a) * 2 * S; p.beam(x - c, y - s, x + c, y + s, 1.6 * S + 0.8, hex("#5a3a0c")); p.line(x - c, y - s, x + c, y + s, hex(Math.sin(a * 2) > 0 ? "#ffe9a0" : "#e0a83a"));
}
