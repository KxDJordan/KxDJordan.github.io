// Renders every sound in src/sound.js offline and checks that none is silent, clipped, cut off or far too long.
// Serve this folder on localhost:8123 first, then: node tools/sound.test.mjs
import { createRequire } from 'node:module'; import assert from 'node:assert';
const { chromium } = createRequire(import.meta.url)('playwright'), br = await chromium.launch(), p = await br.newPage(); await p.goto('http://localhost:8123/README.md');
const r = await p.evaluate(async () => {
  const { kit } = await import('/src/sound.js'), out = {}, tmp = new OfflineAudioContext(1, 100, 44100), names = Object.keys(kit(tmp, tmp.createGain()).S);
  for (const n of names) {
    const c = new OfflineAudioContext(1, 44100 * 3, 44100), g = c.createGain(); g.gain.value = .55; g.connect(c.destination); kit(c, g).S[n](.01); const d = (await c.startRendering()).getChannelData(0);
    let peak = 0, end = 0, loud = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; if (a > .004) end = i; } for (let i = 0; i < d.length - 2205; i += 2205) { let s = 0; for (let j = i; j < i + 2205; j++) s += d[j] * d[j]; loud = Math.max(loud, Math.sqrt(s / 2205)); }
    out[n] = [+peak.toFixed(2), +loud.toFixed(3), +(end / 44100).toFixed(2)];
  } return out;
});
await br.close(); console.log(Object.entries(r).map(([n, v]) => `${n} ${v.join('/')}`).join('  '));
for (const [n, [peak, loud, s]] of Object.entries(r)) { assert(peak > .02 && loud > .002, n + ' is silent'); assert(peak < 1.15, n + ' clips'); assert(s < 2.9, n + ' rings on'); }
assert(r.boom[1] > r.rifle[1] && r.cannon[1] > r.rifle[1] && r.rifle[1] > r.tap[1]); console.log('ok ', Object.keys(r).length, 'sounds (peak/loudness/seconds)');
