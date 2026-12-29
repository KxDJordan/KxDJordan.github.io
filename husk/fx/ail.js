// Status effects worn by a machine, looping for as long as they last. (0, 0) is the floor under it; it stands about 40 px tall.
// kind: burn, shock, leak, stag, breach, pin. Everything is a function of phase, so every one loops cleanly.
import { hash as whole, hex, mix, clamp, bolt, rng, WHITE, TAU } from "../../core/index.js";
const hash = (...n) => whole(...n) / 4294967296;
export const meta = { name: "Status, worn", desc: "Flames, arcs, spraying coolant, a reeling head, a split hull, or rounds chewing the ground.", tags: ["status", "loop"],
  size: [84, 84], origin: [42, 70], duration: 1.2, loop: true, fps: 20, bg: "ground", options: { kind: "burn", seed: 4 } };
const F = ["#7a1c0c", "#d9421a", "#ff8a2a", "#ffc23d", "#fff3a6"].map(hex), A = ["#1a5fd0", "#4fb4ff", "#c8f0ff"].map(hex), L = ["#0b5a4c", "#17a07f", "#5ff0b8", "#d6ffee"].map(hex);
const N = ["#4a3008", "#c98a0e", "#ffd23e", "#fff6c0"].map(hex), D = ["#8c7a5e", "#c9ba98", "#efe6d0"].map(hex);
const K = {
  burn(p, q, o) {
    const seat = [[-10, -3], [9, -4], [-6, -19], [7, -23], [0, -12]];
    seat.forEach(([x, y], j) => { const kn = []; for (let i = 0; i < 7; i++) kn.push((q * 2 + i / 7 + j * 0.19) % 1); kn.sort((a, b) => b - a);
      for (const u of kn) { const w = Math.sin(u * 6 + j * 2) * 2.2 * u, r = 4.4 * Math.pow(1 - u, 1.25) + 0.4, Y = y - 22 * u; p.circle(x + w, Y, r + 1, F[u > 0.5 ? 0 : 1]); p.circle(x + w, Y, r, F[u > 0.55 ? 1 : 2]); }
      for (const u of kn) if (u < 0.55) { const w = Math.sin(u * 6 + j * 2) * 2.2 * u, r = 2.7 * (1 - u / 0.55); p.circle(x + w, y - 20 * u + 0.8, r + 0.4, F[3]); if (u < 0.3) p.circle(x + w, y - 20 * u + 1.2, r * 0.6, F[4]); }
      p.glow(x, y - 5, 15, F[2], 0.34 + 0.08 * Math.sin((q * 4 + j / 5) * TAU)); });
    for (let i = 0; i < 9; i++) { const u = (q + hash(i, 3)) % 1; p.px((hash(i, 1) - 0.5) * 26 + Math.sin(u * 7 + i) * 3, -12 - 46 * u, F[u < 0.5 ? 3 : 1]); }
  },
  shock(p, q, o) {
    const n = Math.floor(q * 12), run = (i, a, b, c, d, k) => { const w = bolt(rng(o.seed, n, i), a, b, c, d, { jag: 0.34, depth: 4 }); for (let j = 1; j < w.length; j++) { const [x0, y0] = w[j - 1], [x1, y1] = w[j]; p.beam(x0, y0, x1, y1, 3, A[0], 0.8 * k); p.line(x0, y0, x1, y1, A[1], k); p.line(x0, y0, x1, y1, A[2], k * 0.8); } };
    const pts = [[-15, -8], [13, -6], [-14, -30], [15, -28], [0, -43], [2, -16]];
    for (let i = 0; i < 4; i++) { if (hash(n, i, 5) < 0.22) continue; const a = pts[Math.floor(hash(n, i, 1) * 6)], b = pts[(pts.indexOf(a) + 1 + Math.floor(hash(n, i, 2) * 5)) % 6]; run(i, a[0], a[1], b[0], b[1], 1); p.glow(b[0], b[1], 11, A[1], 0.6); p.circle(b[0], b[1], 1.3, WHITE); }
    p.glow(0, -22, 26, A[0], 0.22 + 0.16 * hash(n, 9));
  },
  leak(p, q, o) {
    p.ellipse(0, 1, 17, 5, L[0], 0.75); p.ellipse(-2, 0.5, 12, 3.2, L[1], 0.8); for (let i = 0; i < 2; i++) { const u = (q * 2 + i / 2) % 1; p.ellipse(-3 + i * 7, 0.5, 2 + 9 * u, 0.7 + 2.4 * u, L[2], 0.7 * (1 - u)); }
    const jet = (x, y, vx, vy, m, sd) => { for (let i = 0; i < m; i++) { const u = (q * 2 + i / m) % 1, v = 0.85 + 0.3 * hash(i, sd), X = x + vx * v * u, Y = Math.min(0, y + vy * v * u + 46 * u * u); p.circle(X, Y, 2.3 - 0.9 * u, L[0]); p.circle(X, Y, 1.5 - 0.7 * u, L[2]); p.px(X, Y - 1, L[u < 0.4 ? 3 : 2]); } };
    jet(5, -20, 24, -20, 13, 1); jet(-7, -13, -17, -8, 9, 2); p.circle(5, -20, 2, L[3]); p.circle(-7, -13, 1.6, L[3]); p.glow(5, -20, 9, L[2], 0.5); p.glow(0, -2, 16, L[1], 0.2);
  },
  stag(p, q, o) {
    for (const far of [1, 0]) for (let i = 0; i < 4; i++) { const a = (q + i / 4) * TAU, z = Math.sin(a), x = Math.cos(a) * 18, y = -45 + z * 5; if ((z < 0) !== !!far) continue; const r = far ? 2.6 : 4;
      for (let j = 1; j < 7; j++) { const b = a - j * 0.13; p.px(Math.cos(b) * 18, -45 + Math.sin(b) * 5, N[j < 3 ? 2 : 1]); }
      const h = q * TAU * 0.5 + i; for (const w of [0, 1]) { const c = Math.cos(h + w * Math.PI / 2) * r, s = Math.sin(h + w * Math.PI / 2) * r; p.beam(x - c, y - s, x + c, y + s, 3, N[0]); } for (const w of [0, 1]) { const c = Math.cos(h + w * Math.PI / 2) * r, s = Math.sin(h + w * Math.PI / 2) * r; p.line(x - c, y - s, x + c, y + s, N[far ? 1 : 2]); } p.circle(x, y, 1, N[3]); if (!far) p.glow(x, y, 7, N[2], 0.4); }
  },
  breach(p, q, o) {
    const b = 0.5 + 0.5 * Math.sin(q * TAU * 2), cr = [[[0, -29], [4, -25], [1, -21], [6, -16], [3, -11]], [[4, -25], [9, -27], [12, -24]], [[1, -21], [-5, -19], [-8, -14]], [[6, -16], [11, -13]]];
    for (const w of cr) for (let i = 1; i < w.length; i++) p.beam(w[i - 1][0], w[i - 1][1], w[i][0], w[i][1], 5, hex("#1a0d0a")); for (const w of cr) for (let i = 1; i < w.length; i++) { p.beam(w[i - 1][0], w[i - 1][1], w[i][0], w[i][1], 2.4, mix(F[1], F[2], b)); p.line(w[i - 1][0], w[i - 1][1], w[i][0], w[i][1], mix(F[3], F[4], b)); }
    p.glow(3, -20, 13 + 5 * b, F[1], 0.35 + 0.25 * b);
    for (let i = 0; i < 4; i++) { const g = 25 - 3 * b, sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, x = 2 + sx * g * 0.8, y = -21 + sy * g * 0.8; for (const [c, z] of [[hex("#1a0d0a"), 4], [hex("#ff5a46"), 2]]) { p.beam(x, y, x - sx * 6, y, z, c); p.beam(x, y, x, y - sy * 6, z, c); } }
  },
  pin(p, q, o) {
    for (let i = 0; i < 9; i++) { const u = (q * 2 + hash(i, 1)) % 1, a = hash(i, 2) * TAU, x = Math.cos(a) * (13 + 9 * hash(i, 3)), y = 1 + Math.sin(a) * 6, k = 1 - u;
      p.circle(x, y - 13 * u * (2 - u), 1.5 + 3.6 * u, D[i % 3 ? 1 : 0], k * 0.85); p.line(x, y, x + (hash(i, 4) - 0.5) * 9 * u, y - 19 * Math.sin(u * 2.6), D[2], k); if (u < 0.16) { p.circle(x, y, 2.4, N[2]); p.glow(x, y, 9, N[2], 0.7); } }
    for (let i = 0; i < 5; i++) { const u = (q * 3 + hash(i, 6)) % 1, s = i % 2 ? 1 : -1, y = -8 - 34 * hash(i, 7), x = s * (-38 + 76 * u); p.beam(x, y, x - s * 13, y - 2, 3, N[0], 0.55); p.line(x, y, x - s * 14, y - 2, N[2]); p.beam(x, y, x - s * 4, y - 0.6, 1.6, N[3]); }
  },
};
export function draw(p, t, o) { K[o.kind](p, (t / meta.duration) % 1, o); }
