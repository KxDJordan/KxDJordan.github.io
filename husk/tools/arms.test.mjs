// Checks that every weapon in the game has its own look, that no two are the same, and that each sprite and sound it names exists. node tools/arms.test.mjs
import assert from 'node:assert'; import fs from 'node:fs'; import { HUSKS } from '../src/rules.js'; import { ARMS, stuff } from '../src/arms.js'; import { FX } from '../src/fx.js'; import { PROPS } from '../src/props.js'; import { kit } from '../src/sound.js';
const blank = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 1 : blank, apply: () => blank }), S = kit({ sampleRate: 10, createBuffer: () => ({ getChannelData: () => [] }) }, blank).S;
const all = new Map(Object.values(HUSKS).flatMap(h => h.weapons.map(w => [w.name, w]))), seen = new Map(), board = fs.readFileSync(new URL('../src/board.js', import.meta.url), 'utf8');
for (const [name, w] of all) {
  const L = ARMS[name]; assert(L, name + ' has no look of its own');
  for (const n of [L.beam ? 'beam-' + L.beam : L.s, L.flash, L.hit].filter(Boolean)) assert(FX[n], `${name} wants a missing effect: ${n}`);
  assert(S[L.snd[0]], `${name} wants a missing sound: ${L.snd[0]}`); if (L.move) assert(board.includes(L.move + ': { back'), `${name} wants a missing move: ${L.move}`); assert(!!w.melee === !!L.move, name + ' is set up as the wrong kind'); assert(!!w.area === !!L.bang, name + ' and blasts');
  const { c, snd, ...look } = L, key = JSON.stringify(Object.entries(look).sort()); assert(!seen.has(key), `${name} looks just like ${seen.get(key)}`); seen.set(key, name);
}
for (const n of Object.keys(ARMS)) assert(all.has(n), n + ' is not a weapon any more'); for (const n of Object.keys(PROPS)) assert(FX['chip-' + stuff(n)]);
for (const m of board.matchAll(/sound\('(\w+)'/g)) assert(S[m[1]], 'no sound called ' + m[1]);
console.log('ok ', all.size, 'weapons, each with its own look');
