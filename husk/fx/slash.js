// A blade's smear, cutting down through (0, 0) with its belly to the right. Mirrored by the game for blows to the left.
import { Particles, Lights, P, Rng, fit, sparkle, clamp, ease, smooth, TAU } from "../../core/index.js";
export const meta = { name: "Cleave", desc: "A crescent smear that whips down, cools and scatters filings.", tags: ["melee", "slash", "one-shot"],
  size: [120, 116], origin: [62, 58], duration: 0.65, loop: false, fps: 30, bg: "dark",
  options: { palette: ["#3b2a2a", "#7a4c3c", "#c9824e", "#f0b878", "#ffe3b8", "#fff8e8", "#ffffff"], seed: 7 } };
export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), ps = new Particles({ rng: R, sparks: [C[6], C[5], C[3], C[2]] }), lights = new Lights(), CX = -20, RR = 40, A0 = -1.75, A1 = 1.15; let t = 0, cut = false;
  const smear = (p, r0, w0, delay, hot) => { const u = t - delay; if (u < 0) return;
    const head = ease.outExpo(clamp(u / 0.08)), tail = smooth(0.07, 0.34, u); if (tail >= 1) return;
    const a = A0 + (A1 - A0) * tail, b = A0 + (A1 - A0) * head, span = b - a; if (span < 0.03) return;
    p.shade(CX - r0 - 1, -r0 - 1, CX + r0 + 1, r0 + 1, (x, y, out) => { const dx = x - CX, dy = y, r = Math.hypot(dx, dy); let g = Math.atan2(dy, dx); if (g < A0 - 0.3) g += TAU; const v = (g - a) / span; if (v < 0 || v > 1) return;
      const w = w0 * Math.pow(Math.sin(Math.PI * Math.pow(v, 1.7)), 0.7) * (1 - tail * 0.6), q = (r0 - r) / w; if (q < 0 || q > 1) return;
      out.c = C[clamp(Math.round(hot - q * 3.4 - u * 7 + v), 1, 6)]; out.a = Math.min(1, v * 2.5); });
    for (let g = a; g < b; g += 0.3) p.glow(CX + Math.cos(g) * (r0 - 3), Math.sin(g) * (r0 - 3), 9, C[3], 0.24 * (1 - tail)); };
  return { update(dt) { t += dt;
    if (!cut && t > 0.05) { cut = true; lights.add(18, 6, 30, C[4], 0.6, 0.22);
      for (let i = 0; i < 22; i++) { const g = R.range(-0.7, 1.15), v = R.range(60, 190); ps.spawn(P.MOTE, CX + Math.cos(g) * RR, Math.sin(g) * RR, (Math.cos(g) * 0.5 - Math.sin(g) * 0.7) * v, (Math.sin(g) * 0.5 + Math.cos(g) * 0.7) * v * 0.7, R.range(0.15, 0.45), C[4 + R.int(0, 1)], 0.8); } }
    ps.update(dt); lights.update(dt); }, draw(p) { smear(p, RR - 9, 6, 0.03, 4); smear(p, RR, 12, 0, 6.4);
    const g = t - 0.05; if (g > 0 && g < 0.2) sparkle(p, CX + Math.cos(A1) * RR, Math.sin(A1) * RR, 11 * (1 - g / 0.2), C[6], C[3], 0.7);
    ps.draw(p); lights.draw(p); } };
}
