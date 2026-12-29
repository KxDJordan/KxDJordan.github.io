import assert from 'node:assert';
import * as R from '../src/rules.js';
import { chatter, recall } from '../src/radio.js';
const seq = a => R.setRng(() => (a.shift() - 1) / 6 + .01);
const blank = () => { const s = R.newBattle();
  for (const [id, type] of [['ives', 'skimmer'], ['sable', 'warden'], ['bram', 'breakwater'], ['noor', 'stormglass']]) Object.assign(R.unit(s, id), { type, hp: { ...R.HUSKS[type].hp } });
  for (const u of s.units) { delete u.cls; delete u.arm; delete u.max; }
  s.tiles = s.tiles.map(r => r.map(() => 'open')); s.high = s.high.map(r => r.map(() => 0)); return s; };
const put = (s, id, x, y, f) => Object.assign(R.unit(s, id), { x, y, f });
const test = (n, f) => { f(); console.log('ok  ' + n); };
// For rules that have nothing to do with size: every machine is as easy to hit as a medium one while f runs.
const even = f => () => { const l = Object.values(R.HUSKS), was = l.map(h => h.cls); l.forEach(h => { h.cls = ['medium']; }); try { f(); } finally { l.forEach((h, i) => { h.cls = was[i]; }); } };

test('AP: 3 by default, 2 with one leg, 1 with none', () => {
  const u = R.unit(blank(), 'sable'); assert.equal(R.maxAp(u), 3); u.hp.ll = 0; assert.equal(R.maxAp(u), 2);
  u.hp.rl = 0; assert.equal(R.maxAp(u), 1); assert(!R.canMove(u));
});
test('movement can spend all AP, at leg distance per AP', () => {
  const s = blank(), u = put(s, 'ives', 0, 12, 0), n = R.reach(s, u, 3).get(3 * R.W);
  assert.equal(n.ap, 3); assert(!R.reach(s, u, 3).has(2 * R.W));
  R.move(s, 'ives', R.pathTo(n), 1); assert.deepEqual([u.x, u.y, u.f, u.ap], [0, 3, 1, 0]);
});
test('one attack per activation; no weapon under 1 AP; aiming costs +1', () => {
  const s = blank(); put(s, 'sable', 5, 8, 0); put(s, 'vey', 5, 3, 2); seq([1, 1, 1, 1]);
  assert(R.attack(s, 'sable', 0, { unit: 'vey' }).length); assert.equal(R.unit(s, 'sable').ap, 2);
  assert.equal(R.attack(s, 'sable', 0, { unit: 'vey' }).length, 0);
  for (const h of Object.values(R.HUSKS)) for (const w of h.weapons) assert(w.ap >= 1);
  assert.equal(R.attackCost(R.HUSKS.warden.weapons[0], 'f'), 2);
});
test('side hits strike the near limb; shield takes frontal frame hits', even(() => {
  const s = blank(); put(s, 'sable', 1, 5, 1); const v = put(s, 'lin', 5, 5, 0); seq([5, 2, 5, 4]);
  R.attack(s, 'sable', 0, { unit: 'lin' }); assert.equal(v.hp.la, 1); assert.equal(v.hp.ll, 1);
  const q = blank(); put(q, 'sable', 5, 9, 0); const b = put(q, 'dask', 5, 5, 2); seq([5, 5, 5, 6]);
  R.attack(q, 'sable', 0, { unit: 'dask' }); assert.equal(b.hp.f, 9); assert.equal(b.hp.la, 4);
}));
test('tall blocks sight both ways, low gives cover, toppling opens the lane', () => {
  const s = blank(); const a = put(s, 'sable', 5, 9, 0), b = put(s, 'lin', 5, 3, 2); s.tiles[6][5] = 'coral';
  assert(!R.los(s, a, b) && !R.los(s, b, a));
  R.attack(s, 'sable', 0, { tile: { x: 5, y: 6 } });
  assert(R.los(s, a, b)); assert.equal(s.tiles[4][5], 'rubble'); assert(R.inCover(s, a, b));
  for (let i = 0; i < 3000; i++) { const t = R.newBattle(), r = n => Math.floor(Math.random() * n), p = { x: r(10), y: r(14) }, q = { x: r(10), y: r(14) }; assert.equal(R.los(t, p, q), R.los(t, q, p)); }
});
test('falling tower hurts what it lands on and kills pilots on foot', () => {
  const s = blank(); put(s, 'sable', 5, 9, 0); const b = put(s, 'lin', 5, 4, 2); s.tiles[6][5] = 'pylon';
  s.pilots.push({ id: 'tam', name: 'T', side: 1, x: 5, y: 5, st: 'field' }); seq([1, 2]);
  R.attack(s, 'sable', 0, { tile: { x: 5, y: 6 } }); assert.equal(b.hp.la + b.hp.ra, 2); assert.equal(s.pilots[0].st, 'dead');
});
test('frame loss shucks the pilot, who can be rescued', () => {
  const s = blank(); put(s, 'vey', 5, 5, 2); const u = put(s, 'ives', 5, 8, 0); put(s, 'sable', 7, 8, 0); u.hp.f = 1; seq([6, 5, 1, 1, 1, 1, 1, 1, 1]);
  R.attack(s, 'vey', 0, { unit: 'ives' }); assert.equal(u.st, 'down'); const p = s.pilots[0]; assert.equal(p.st, 'field');
  R.endActivation(s); put(s, 'sable', p.x, p.y + 1, 0); R.grab(s, 'sable', 'ives'); assert.equal(p.st, 'carried');
});
test('overwatch interrupts movement once', () => {
  const s = blank(); put(s, 'lin', 5, 3, 2); const u = put(s, 'ives', 2, 9, 0); R.overwatch(s, 'lin', 0); R.endActivation(s);
  R.setRng(() => .01); const ev = R.move(s, 'ives', R.pathTo(R.reach(s, u, 3).get(9 * R.W + 8)), 0);
  assert.equal(ev.filter(e => e.reaction).length, 1); assert.equal(u.x, 8);
});
test('zone of control: a blade holds its front and sides, stops a move, and never its back', () => {
  const s = blank(), o = put(s, 'lin', 5, 5, 2), u = put(s, 'ives', 5, 8, 0); o.type = 'assassin'; o.hp = { ...R.HUSKS.assassin.hp }; const key = z => z.map(p => p.x + ',' + p.y).sort().join(' ');
  assert.equal(key(R.zone(s, o)), '4,5 5,6 6,5'); const r = R.reach(s, u, 3); assert(r.has(6 * R.W + 5)); assert.equal(r.get(6 * R.W + 5).c, 2); assert(!r.has(5 * R.W + 4) || r.get(5 * R.W + 4).c > 3); for (const n of r.values()) for (let p = n.prev; p?.prev; p = p.prev) assert(!R.controls(s, o, p), 'no path runs through it');
  o.stag = true; assert.equal(R.zone(s, o).length, 0); o.stag = false; o.fx = { shock: 1 }; assert.equal(R.zone(s, o).length, 0); o.fx = {}; for (const p of ['la', 'ra']) o.hp[p] = 0; assert.equal(R.zone(s, o).length, 0);
  o.type = 'cathedral'; o.hp = { ...R.HUSKS.cathedral.hp }; assert.equal(R.zone(s, o).length, 6, 'a lance reaches two tiles'); for (const t of ['deluge', 'mirage', 'breakwater', 'carillon']) { o.type = t; o.hp = { ...R.HUSKS[t].hp }; assert.equal(R.zone(s, o).length, 0, t); }
});
test('opportunity attacks: one free strike on whoever leaves, before they get away', () => {
  const set = (f = 2) => { const s = blank(), o = put(s, 'lin', 5, 5, f), u = put(s, 'ives', 5, 6, 0); o.type = 'assassin'; o.hp = { ...R.HUSKS.assassin.hp }; u.hp.f = 9; return { s, o, u, go: (x, y) => R.move(s, 'ives', R.pathTo(R.reach(s, u, 3).get(y * R.W + x)), 0) }; };
  { const { s, o, u, go } = set(); seq([5, 1, 5, 2]); const ev = go(5, 8); assert.deepEqual(ev.map(e => e.e), ['attack', 'hurt', 'hurt', 'move', 'face']); assert.equal(ev[0].reaction, 'part'); assert.deepEqual([u.x, u.y], [5, 8]); assert(o.parted); R.setRng(() => .01); assert.equal(R.move(s, 'ives', R.pathTo(R.reach(s, u).get(6 * R.W + 5)), 0).some(e => e.reaction), false); assert.equal(R.parting(s, u, { x: 5, y: 7 }).length, 0, 'once'); R.endActivation(s); R.activate(s, 'lin'); assert.equal(R.parting(s, u, { x: 5, y: 7 }).length, 1, 'and again after its own turn'); }
  { const { go } = set(0); assert.equal(go(5, 8).some(e => e.reaction), false, 'nothing from behind'); }
  { const { u, go } = set(); u.hp.f = 1; seq([6, 5, 1, 1, 1, 1, 1, 1]); go(5, 8); assert.equal(u.st, 'down'); assert.deepEqual([u.x, u.y], [5, 6], 'it falls where it stood'); }
  { const { s, o, u, go } = set(); o.type = 'executioner'; o.hp = { ...R.HUSKS.executioner.hp }; seq([5, 5]); go(4, 6); assert.deepEqual([u.x, u.y], [5, 7], 'a greatsword throws it off its line'); }
});
test('House Marrow hauls a legless HUSK for 2 AP, only when adjacent', () => {
  const s = R.newBattle('marrow'); s.tiles = blank().tiles; s.high = blank().high; put(s, 'oda', 5, 5, 2); const u = put(s, 'ives', 5, 6, 0);
  assert.equal(R.haul(s, 'oda', 'ives').length, 0); u.hp.ll = u.hp.rl = 0;
  assert.equal(R.haul(s, 'oda', 'ives')[0].e, 'haul'); assert.equal(u.st, 'hauled'); assert.equal(R.unit(s, 'oda').ap, 1);
});
test('the Marrows break off when Oda falls', () => {
  const s = R.newBattle('marrow'); s.tiles = blank().tiles; s.high = blank().high; Object.assign(R.unit(s, 'sable'), { type: 'warden' }); put(s, 'oda', 5, 5, 0).hp.f = 1; put(s, 'sable', 5, 9, 0); seq([6, 5, 1, 1, 1, 1, 1]);
  R.attack(s, 'sable', 0, { unit: 'oda' }); assert(s.withdraw);
});
test('any four of the five can deploy, on separate legal tiles', () => {
  for (const [bench] of R.ROSTER) { const s = R.newBattle('tidewall', bench), us = s.units.filter(u => !u.side);
    assert.equal(us.length, 4); assert(!us.some(u => u.id === bench)); assert.equal(new Set(us.map(u => u.x + ',' + u.y)).size, 4); }
});
test('dice grade as miss, graze, hit, critical; a graze cannot destroy a part', even(() => {
  assert.deepEqual(R.odds(3), ['miss', 'miss', 'graze', 'hit', 'hit', 'critical']); assert.equal(R.odds(6)[5], 'critical');
  assert.deepEqual([1, 2, 3, 5].map(d => ['graze', 'hit', 'critical'].map(g => R.gradeDmg(g, d))), [[1, 1, 2], [1, 2, 3], [2, 3, 5], [3, 5, 8]]);
  const s = blank(), u = put(s, 'sable', 5, 9, 0), v = put(s, 'lin', 5, 5, 2); u.moved = 0; v.hp.la = 1; seq([2, 1, 6, 1]);
  R.attack(s, 'sable', 0, { unit: 'lin' }); assert.equal(v.hp.la, 0); assert.equal(v.hp.f, R.HUSKS.warden.hp.f);
  const q = blank(); put(q, 'sable', 5, 9, 0); const z = put(q, 'lin', 5, 5, 2); z.hp.la = 1; seq([2, 1, 1]);
  R.attack(q, 'sable', 0, { unit: 'lin' }); assert.equal(z.hp.la, 1);
}));

test('height: climbing costs 1 more, two levels at once is impassable', () => {
  const s = blank(), u = put(s, 'ives', 5, 9, 0); s.high[8][5] = 1; s.high[7][5] = 2; s.high[9][6] = 2;
  const r = R.reach(s, u, 3); assert.equal(r.get(8 * R.W + 5).c, 2); assert.equal(r.get(7 * R.W + 5).c, 4); assert.notEqual(r.get(9 * R.W + 6)?.prev, r.get(9 * R.W + 5));
  put(s, 'ives', 5, 7, 2); assert.equal(R.reach(s, u, 3).get(8 * R.W + 5).c, 1);
});
test('height: a ridge blocks sight between low HUSKs, not from its top; a ledge gives cover', () => {
  const s = blank(), a = put(s, 'sable', 5, 9, 0), b = put(s, 'lin', 5, 3, 2); s.high[6][5] = 1; assert(!R.los(s, a, b) && !R.los(s, b, a));
  s.high[9][5] = 1; assert(R.los(s, a, b) && R.los(s, b, a)); assert(!R.inCover(s, a, b)); s.high[4][5] = 1; assert(R.inCover(s, a, b));
});
test('height: shooting down is a step easier, shooting up is not; melee reaches one level', () => {
  const s = blank(), a = put(s, 'sable', 5, 9, 0), b = put(s, 'lin', 5, 5, 2), w = R.HUSKS.warden.weapons[0]; a.habit = b.habit = null; const flat = R.toHit(s, a, w, b).need;
  s.high[9][5] = 1; assert.equal(R.toHit(s, a, w, b).need, flat - 1); assert(R.toHit(s, a, w, b).why.includes('high ground')); assert.equal(R.toHit(s, b, w, a).need, flat);
  const m = put(s, 'ives', 5, 6, 0), k = R.HUSKS.skimmer.weapons[1]; assert.equal(R.blocked(s, m, k, b), null); s.high[5][5] = 1; assert.equal(R.blocked(s, m, k, b), null); s.high[5][5] = 2; assert(R.blocked(s, m, k, b));
});
test('height: a shove off a ledge drops and hurts a leg; a shove into one slams the frame', () => {
  const go = (from, to) => { const s = blank(); Object.assign(R.unit(s, 'bram'), { type: 'redoubt', hp: { ...R.HUSKS.redoubt.hp } }); put(s, 'bram', 5, 9, 0); const v = put(s, 'lin', 5, 8, 0); s.high[9][5] = s.high[8][5] = from; s.high[7][5] = to; seq([5, 1, 6]); R.attack(s, 'bram', 1, { unit: 'lin' }); return v; };
  const d = go(1, 0); assert.equal(d.y, 7); assert.equal(d.hp.ll, 2); const u = go(0, 1); assert.equal(u.y, 8); assert.equal(u.hp.f, R.HUSKS.warden.hp.f - 1);
});
test('every map: all open ground can be walked to, starts are clear, and height treats both sides alike', () => {
  R.MAPS.forEach((m, map) => {
    const s = R.fieldBattle({ foe: 'marrow', map, squad: R.ROSTER.slice(0, 4).map(([id, type, pilot]) => ({ id, type, pilot })), crew: ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ id, type: 'assassin', pilot: id })) });
    assert.equal(s.tiles.length, 14); assert(s.tiles.every(r => r.length === 10 && !r.includes(undefined)));
    for (const u of s.units) assert.equal(s.tiles[u.y][u.x], 'open', m.name + ' start ' + u.x + ',' + u.y);
    s.units = [s.units[0]]; const r = R.reach(s, { ...s.units[0], ap: 99 }, 99);
    s.tiles.forEach((row, y) => row.forEach((t, x) => { if (!R.isTall(t)) assert(r.has(y * R.W + x), m.name + ' ' + x + ',' + y); assert.equal(s.high[y][x], s.high[R.H - 1 - y][R.W - 1 - x]);
      for (const [dx, dy] of R.DIRS) if (R.inb(x + dx, y + dy)) assert(Math.abs(s.high[y][x] - s.high[y + dy][x + dx]) < 2, m.name + ' cliff ' + x + ',' + y); }));
  });
});
test('height: House Marrow climbs at no extra cost', () => {
  const s = R.newBattle('marrow'); s.tiles = blank().tiles; s.high = blank().high; s.high[6][5] = 1;
  assert.equal(R.reach(s, put(s, 'oda', 5, 5, 2), 3).get(6 * R.W + 5).c, 1); assert.equal(R.reach(s, put(s, 'sable', 5, 7, 0), 3).get(6 * R.W + 5).c, 2);
});

const cord = () => { const s = R.newBattle('cordite'); s.tiles = blank().tiles; s.high = blank().high; for (const u of s.units) { u.habit = null; if (u.side) u.x = u.y = 0; } return s; };
test('House Cordite: a charge clears cover, sinks the shelf and drops whoever stood there', () => {
  const s = cord(); put(s, 'nell', 5, 3, 2); const v = put(s, 'ives', 5, 7, 0); s.high[7][5] = 1; s.tiles[7][5] = 'low'; s.tiles[7][6] = 'rubble'; s.tiles[7][8] = 'low'; seq([5, 6]);
  const ev = R.attack(s, 'nell', 0, { unit: 'ives' }); assert(ev.some(e => e.e === 'raze')); assert.equal(s.high[7][5], 0);
  assert.equal(s.tiles[7][5], 'open'); assert.equal(s.tiles[7][6], 'open'); assert.equal(s.tiles[7][8], 'low'); assert.equal(v.hp.f, 5); assert.equal(v.hp.ll, 2);
});
test('House Cordite: razed ground slumps, so nothing is ever cut off', () => {
  for (let g = 0; g < 40; g++) { const s = R.newBattle('cordite'); R.setRng(Math.random); for (const u of s.units) u.st = 'out'; const n = Object.assign(R.unit(s, 'nell'), { st: 'field' });
    for (let i = 0; i < 25; i++) { const t = { x: Math.floor(Math.random() * R.W), y: 1 + Math.floor(Math.random() * 11) }; Object.assign(n, { x: t.x, y: t.y + 2, f: 0, ap: 3, attacked: false, st: 'field', acted: false, hp: { ...R.HUSKS.sapper.hp } }); s.over = null; s.active = 'nell'; s.units[0].st = 'field'; s.units[0].x = t.x; s.units[0].y = t.y; s.units[0].hp.f = 99; n.side = 1; R.attack(s, 'nell', 0, { tile: t }); }
    for (let y = 0; y < R.H; y++) for (let x = 0; x < R.W; x++) for (const [dx, dy] of R.DIRS) if (R.inb(x + dx, y + dy)) assert(Math.abs(s.high[y][x] - s.high[y + dy][x + dx]) < 2 && s.high[y][x] >= 0);
  }
});
test('House Cordite: the siege gun needs all 3 AP and cannot stand overwatch', () => {
  const s = cord(), a = put(s, 'augusta', 5, 3, 2); put(s, 'ives', 5, 8, 0); assert.equal(R.overwatch(s, 'augusta', 0).length, 0);
  a.hp.ll = 0; s.active = null; assert.equal(R.attack(s, 'augusta', 0, { unit: 'ives' }).length, 0); a.hp.ll = 4; s.active = null; R.attack(s, 'augusta', 0, { unit: 'ives' }); assert.equal(a.ap, 0); assert.equal(R.unit(s, 'ives').hp.f + R.PARTS.slice(1).reduce((n, p) => n + R.unit(s, 'ives').hp[p], 0), 16);   // Augusta is a heavy arms specialist: 3, not 2
});

const pulse = R.HUSKS.stormglass.weapons[0];
const sing = () => { const s = R.newBattle('choir'); s.tiles = blank().tiles; s.high = blank().high; for (const u of s.units) { u.habit = null; if (u.side) u.x = u.y = 0; } return s; };
test('The Choir: quiet HUSKs are only noticed within 3 tiles; firing makes one loud until its next turn', () => {
  const s = sing(), h = put(s, 'treble', 5, 3, 2), v = put(s, 'ives', 5, 9, 0), w = pulse; assert.equal(R.blocked(s, h, w, v), 'It cannot hear that');
  assert.equal(R.blocked(s, v, R.HUSKS.drifter.weapons[0], h), null); seq([1, 1, 1, 1]); R.attack(s, 'ives', 0, { unit: 'treble' }); assert(v.loud); assert.equal(R.blocked(s, h, w, v), null);
  s.active = null; R.activate(s, 'ives'); assert(R.blocked(s, h, w, v)); v.y = 6; assert.equal(R.blocked(s, h, w, v), null);
  put(s, 'ives', 5, 4, 0); seq([1, 1]); s.active = null; R.attack(s, 'ives', 1, { unit: 'treble' }); assert(!v.loud);
});
test('The Choir: overwatch is quiet until it fires; no pilot climbs out of a Hollow', () => {
  const s = sing(), h = put(s, 'treble', 5, 3, 2), v = put(s, 'ives', 5, 9, 0); R.overwatch(s, 'ives', 0); assert(!v.loud); h.hp.f = 1; seq([6, 6, 5, 5, 1, 1]);
  s.active = null; R.move(s, 'treble', R.pathTo(R.reach(s, h, 3).get(5 * R.W + 5)), 2); assert(v.loud); assert.equal(h.st, 'down'); assert.equal(s.pilots.length, 0);
});
test('The Choir: a falling tower takes their attention for one turn', () => {
  const s = sing(), h = put(s, 'treble', 5, 2, 2), v = put(s, 'ives', 5, 9, 0); s.tiles[8][8] = 'coral'; put(s, 'sable', 8, 12, 0); v.loud = true; assert.equal(R.blocked(s, h, pulse, v), null);
  const ev = R.attack(s, 'sable', 0, { tile: { x: 8, y: 8 } }); assert(ev.some(e => e.e === 'lure')); assert.deepEqual(h.lured, { x: 8, y: 6 }); assert(R.blocked(s, h, pulse, v));
  s.active = 'treble'; R.endActivation(s); assert.equal(h.lured, null);
});

test('Runner: evading after 3 tiles, so a Drifter can dodge and still attack', () => {
  const s = R.newBattle(), u = put(s, 'ives', 0, 12, 0); s.tiles = blank().tiles; s.high = blank().high;
  R.move(s, 'ives', R.pathTo(R.reach(s, u, 3).get(9 * R.W)), 0); assert(u.evade); assert.equal(u.ap, 2);
});

test('every deal is five different machines with a light, a medium and a heavy, and all twelve turn up', () => {
  const all = new Set(); for (let i = 0; i < 500; i++) { const d = R.deal(), w = d.map(t => R.STARTERS[t][0]); assert.equal(new Set(d).size, 5); for (const k of ['light', 'medium', 'heavy']) assert(w.includes(k)); d.forEach(t => all.add(t)); }
  assert.equal(all.size, 12); const s = R.newBattle('marrow', 'dov', ['magpie', 'mirage', 'redoubt', 'haymaker', 'broadside']); assert.deepEqual(s.units.filter(u => !u.side).map(u => u.type), ['magpie', 'mirage', 'redoubt', 'haymaker']);
});
test('every hire is five people, one per habit, from both sets, and never the one who already signed on', () => {
  const all = new Set(); for (let i = 0; i < 500; i++) { const h = R.hire(Math.random, 'Ives Calder', ['Batu Ganbold']); assert.equal(new Set(h).size, 5); assert(!h.includes('ives') && !h.includes('batu')); const g = R.hire(), n = g.filter(id => R.ROSTER.some(r => r[0] === id)).length; assert(n === 2 || n === 3); g.forEach(id => all.add(id));
    assert.equal(new Set(g.map(id => R.HANDS.find(r => r[0] === id)[3])).size, 5); }
  assert.equal(all.size, 10); assert.equal(R.newBattle('marrow', 'dov', R.deal(), ['sina', 'harjit', 'batu', 'ama', 'arnaq']).units.filter(u => !u.side).length, 4);
});
test('specialties: weight and weapon perks only count where they fit', () => {
  for (const h of Object.values(R.HUSKS)) { assert(h.cls.length); for (const w of h.weapons) assert(R.ARMS[w.cls]); }
  const s = blank(), u = put(s, 'ives', 0, 12, 0); u.cls = 'light'; assert.equal(R.reach(s, u, 3).get(2 * R.W).ap, 3); assert(!R.reach(s, u, 3).has(1 * R.W)); assert.equal(R.reach(s, u, 1).size > 0, true);
  R.activate(s, 'ives'); u.moved = 2; assert(!R.reach(s, u, 3).has(2 * R.W)); u.type = 'deluge'; u.moved = 0; assert(!R.reach(s, u, 3).has(8 * R.W));
  const b = put(s, 'sable', 5, 8, 0); b.type = 'breakwater'; b.cls = 'medium'; R.pivot(s, 'sable', 1); assert.equal(b.ap, 3); b.cls = 'light'; R.pivot(s, 'sable', 0); assert.equal(b.ap, 2);
  const v = put(s, 'vey', 5, 3, 2), rifle = R.HUSKS.warden.weapons[0]; b.arm = 'medium'; let h = R.toHit(s, b, rifle, v); assert(!R.odds(h.need, h.mods).includes('graze')); b.arm = 'heavy'; h = R.toHit(s, b, rifle, v); assert(R.odds(h.need, h.mods).includes('graze'));
  const g = R.newBattle('tidewall', 'ives', ['drifter', 'mirage', 'redoubt', 'broadside', 'haymaker']); assert.equal(R.unit(g, 'dov').hp.f, R.HUSKS.haymaker.hp.f); assert(R.steady(R.unit(g, 'dov')) && R.steady(R.unit(g, 'noor')) && !R.steady(R.unit(g, 'sable')));
});
test('specialist skills', () => {
  const s = blank(), a = put(s, 'sable', 5, 8, 0), v = put(s, 'vey', 5, 3, 2), rifle = R.HUSKS.warden.weapons[0]; v.wall = 99 /* evens out the big target */; a.type = 'stormglass'; a.habit = R.unit(s, 'ives').habit = R.unit(s, 'noor').habit = null; const need = () => R.toHit(s, a, rifle, v).need;
  const o = (tr, on = a, r) => { on.tr = tr; const h = R.toHit(s, a, rifle, v, r), l = R.odds(h.need, h.mods).join(); on.tr = []; return l; }, plain = 'miss,miss,graze,hit,hit,critical'; assert.equal(o([]), plain);
  assert.equal(o(['deadeye']), 'miss,miss,graze,hit,critical,critical'); assert.equal(o(['bulwark'], v), 'miss,miss,graze,hit,hit,hit'); assert.equal(o(['shrug'], v), 'miss,miss,miss,hit,hit,critical'); v.type = 'skimmer'; v.wall = 0; assert.equal(o(['slip'], v, true), 'miss,miss,miss,miss,graze,critical'); v.type = 'deluge'; v.wall = 99;
  v.y = 0; assert.equal(need(), 4); a.tr = ['steady']; assert.equal(need(), 3); a.tr = []; v.y = 3; put(s, 'ives', 5, 4, 0); a.tr = ['crossfire']; assert.equal(need(), 2); a.tr = ['follow']; assert.equal(need(), 3); v.struck = { r: s.round, by: 'ives' }; assert.equal(need(), 2); a.tr = [];
  s.tiles[4][5] = 'low'; R.unit(s, 'ives').x = 0; v.type = 'stormglass'; v.wall = 0; assert.equal(need(), 4); v.tr = ['dug']; assert.equal(need(), 5); v.tr = []; s.tiles[4][5] = 'open'; v.type = 'deluge'; v.wall = 99;
  a.hp.ll = 0; assert.equal(R.maxAp(a), 2); a.tr = ['limp']; assert.equal(R.maxAp(a), 3); a.hp.rl = 0; assert.equal(R.maxAp(a), 1);
  const c = put(s, 'noor', 6, 9, 0), W = R.HUSKS; c.type = 'mantlet'; c.hp = { ...W.mantlet.hp }; c.tr = ['stagger', 'overcharge', 'zeroed']; seq([6, 5]); const f = v.hp.f; R.attack(s, 'noor', 0, { unit: 'vey' }); assert.equal(v.hp.f, Math.max(0, f - 7)); assert(v.stag); assert.equal(R.maxAp(v), 2); R.activate(s, 'vey'); assert.equal(v.ap, 2); assert.equal(R.maxAp(v), 3);
  v.y = 7; assert(!R.blocked(s, c, W.broadside.weapons[1], v)); c.tr = []; assert.equal(R.blocked(s, c, W.broadside.weapons[1], v), 'Too close');
  const g = blank(), i = put(g, 'ives', 5, 9, 0); i.tr = ['vault']; g.high[8][5] = 2; assert(R.reach(g, i, 3).get(8 * R.W + 5).c === 2); i.type = 'warden'; assert(!(R.reach(g, i, 3).get(8 * R.W + 5)?.prev === R.reach(g, i, 3).get(9 * R.W + 5)));
});
test('a spear reaches two tiles in a straight line, not diagonally and not past a tower', () => {
  const s = blank(); Object.assign(R.unit(s, 'bram'), { type: 'cathedral', hp: { ...R.HUSKS.cathedral.hp } }); const u = put(s, 'bram', 5, 9, 0), v = put(s, 'lin', 5, 7, 0), w = R.HUSKS.cathedral.weapons[0];
  assert.equal(R.blocked(s, u, w, v), null); s.tiles[8][5] = 'coral'; assert(R.blocked(s, u, w, v)); s.tiles[8][5] = 'open'; v.x = 6; v.y = 8; assert.equal(R.blocked(s, u, w, v), 'Out of range'); v.x = 5; v.y = 6; assert.equal(R.blocked(s, u, w, v), 'Out of range'); v.y = 8; assert.equal(R.blocked(s, u, w, v), null);
});
test('Ace signatures and quirks: follow through attacks again once; ghost always evades; diehard survives one killing blow', () => {
  const s = blank(), a = put(s, 'sable', 5, 9, 0), b = put(s, 'lin', 5, 5, 2), d = put(s, 'dask', 6, 5, 2); a.tr = ['chain']; b.hp.f = 1; seq([6, 6, 6, 6, 1, 1, 1, 1]); R.attack(s, 'sable', 0, { unit: 'lin' }); assert.equal(b.st, 'down'); assert(!a.attacked && a.chained);
  d.hp.f = 1; d.tr = ['diehard']; d.hp.la = 0; seq([6, 5, 6, 5, 1, 1, 1, 1]); s.units.find(u => u.id === 'dask').hp.f = 1; const w = R.HUSKS.warden.weapons[0]; if (w.dice > 1) { R.attack(s, 'sable', 0, { unit: 'dask' }); assert(d.spent); assert(a.attacked); }
  const g = blank(), u = put(g, 'sable', 5, 9, 0); u.tr = ['ghost']; R.move(g, 'sable', R.pathTo(R.reach(g, u, 3).get(8 * R.W + 5)), 0); assert(u.evade);
});

test('dusk: two wrecks that cannot hurt each other still reach an end, and the enemy gets away', () => {
  const s = blank(), a = put(s, 'sable', 5, 9, 0), d = put(s, 'dask', 5, 4, 2); for (const u of [a, d]) Object.assign(u.hp, { la: 0, ra: 0, ll: 0, rl: 0 }); let n = 0, dusk = 0;
  while (!s.over && n++ < 999) { const u = s.units.find(v => v.side === s.side && v.st === 'field' && !v.acted); R.activate(s, u.id); for (const e of R.endActivation(s)) if (e.dusk) { dusk++; assert.equal(s.round, R.DUSK); } }
  assert.equal(dusk, 1); assert.equal(s.round, R.DUSK + 5); assert.equal(s.over, 'held'); assert.equal(d.st, 'out'); assert.equal(a.st, 'field');
});

test('campaign traits: a rival who studied a pilot cancels their habit; grudges and partners help', even(() => {
  const s = blank(), a = put(s, 'sable', 5, 9, 0), b = put(s, 'lin', 5, 5, 2), w = R.HUSKS.warden.weapons[0]; a.habit = 'planted'; const base = R.toHit(s, a, w, b).need; assert.equal(base, 2);
  b.knows = ['sable']; assert.equal(R.toHit(s, a, w, b).need, 3); a.grudge = 'lin'; assert.equal(R.toHit(s, a, w, b).need, 2); a.grudge = null;
  a.partner = 'ives'; put(s, 'ives', 6, 9, 0); assert.equal(R.toHit(s, a, w, b).need, 2); a.tr = ['shaken']; assert.equal(R.toHit(s, a, w, b).need, 3);
  a.tr = ['marksman', 'ace']; assert.equal(R.attackCost(w, 'f', a), 1); a.hp.la = 0; assert.equal(R.maxAp(a), 4);
}));
test('status effects: each weapon brings on its own, and they change what a machine can do until its next turn ends', even(() => {
  const s = blank(), a = put(s, 'sable', 5, 9, 0), v = put(s, 'lin', 5, 5, 2), W = R.HUSKS, end = u => { s.active = u.id; return R.endActivation(s); }, hit = (type, wi, ...d) => { a.type = type; a.hp = { ...W[type].hp }; a.attacked = false; s.active = 'sable'; a.ap = 3; seq(d); return R.attack(s, 'sable', wi, { unit: 'lin' }).filter(e => e.e === 'status').map(e => e.k); };
  v.type = 'deluge'; v.hp = { ...W.deluge.hp }; a.habit = v.habit = null;
  assert.deepEqual(['resonant', 'mirage', 'magpie', 'warden', 'broadside', 'carillon', 'siegework'].map(t => W[t].weapons[0].fx), ['shock', 'shock', 'leak', 'breach', 'pin', 'burn', 'burn']);
  assert.deepEqual(hit('warden', 0, 6, 1, 5, 1), ['breach']); a.type = 'warden'; assert.equal(R.toHit(s, a, W.warden.weapons[0], v).need, 2); end(v); assert.deepEqual(R.ails(v), []); assert.equal(R.toHit(s, a, W.warden.weapons[0], v).need, 3);
  assert.deepEqual(hit('warden', 0, 5, 1, 5, 1), [], 'a plain hit brings on nothing');
  v.hp = { ...W.deluge.hp }; assert.deepEqual(hit('skimmer', 0, 4, 1, 4, 2, 4, 3), ['pin']); assert.equal(R.toHit(s, v, W.deluge.weapons[0], a).need, 4); end(v); assert.equal(R.toHit(s, v, W.deluge.weapons[0], a).need, 3);
  v.hp = { ...W.deluge.hp }; v.ow = 0; assert.deepEqual(hit('mirage', 0, 6, 1), ['shock']); assert.equal(v.ow, null); s.active = 'lin'; v.ap = 3; v.attacked = false; assert.deepEqual(R.overwatch(s, 'lin', 0), []); assert(!R.aims(v, W.magpie.weapons[0])); end(v); assert(R.aims(v, W.magpie.weapons[0]));
  a.x = 5; a.y = 6; v.hp = { ...W.deluge.hp }; const far = [...R.reach(s, v, 3).values()].reduce((n, q) => Math.max(n, q.c), 0); assert.deepEqual(hit('magpie', 0, 6, 5), ['leak']); s.active = null; assert.equal([...R.reach(s, v, 3).values()].reduce((n, q) => Math.max(n, q.c), 0), far - 1); end(v);
  v.hp = { ...W.deluge.hp }; assert.deepEqual(hit('redoubt', 1, 6, 1), ['stag']); assert.equal(R.maxAp(v), 2); v.stag = false;
}));
test('fire: one frame HP at the end of each of two turns, never the last one; old saves carry no statuses', () => {
  const s = blank(), v = put(s, 'lin', 5, 5, 2); assert.deepEqual(R.ails(v), []); const a = put(s, 'sable', 5, 9, 0); a.type = 'warden'; a.hp = { ...R.HUSKS.warden.hp }; const f = v.hp.f, end = () => { s.active = 'lin'; return R.endActivation(s).filter(e => e.e === 'burn').length; };
  seq([1]); assert(R.attack(s, 'sable', 1, { tile: { x: 5, y: 5 } }).some(e => e.e === 'status' && e.k === 'burn')); const g = v.hp.f; assert(g <= f); assert.equal(end(), 1); assert.equal(v.hp.f, g - 1); v.hp.f = 1; assert.equal(end(), 0); assert.equal(v.hp.f, 1); assert.deepEqual(R.ails(v), []); assert.equal(v.st, 'field');
});

const { pickUnit, plan, perform } = await import('../src/ai.js');
const strip = s => { for (const u of s.units) if (!u.cart && !['sable', 'lin'].includes(u.id)) u.st = 'out'; return s; }, aim = (k, o) => { const s = strip(blank()); put(s, 'sable', 1, 12, 0); put(s, 'lin', 9, 0, 2); return R.setGoal(s, k, o); };
const finish = (s, id) => { s.active = id; return R.endActivation(s); };
test('escort: the hauler leaves by the far edge and wins; lose it and only a cleared field counts', () => {
  let s = aim('escort'), h = R.unit(s, 'hauler'); assert.equal(R.maxAp(h), 3); assert(!Object.keys(R.HUSKS).includes('hauler')); h.x = 4; h.y = 1; assert(R.move(s, 'hauler', [{ x: 4, y: 1 }, { x: 4, y: 0 }], 0).some(e => e.e === 'goal' && !e.lost)); assert.equal(s.over, 'held'); assert(s.goal.done);
  s = aim('escort'); h = R.unit(s, 'hauler'); put(s, 'sable', 5, 9, 0); put(s, 'lin', 5, 5, 2); h.x = 5; h.y = 6; h.hp.f = 1; for (let i = 0; i < 40 && h.st === 'field'; i++) { Object.assign(R.unit(s, 'lin'), { ap: 3, attacked: false }); s.active = 'lin'; R.setRng(() => .7); R.attack(s, 'lin', H1(s), { unit: 'hauler' }); }
  R.setRng(Math.random); assert.equal(h.st, 'down'); assert(!s.pilots.some(p => p.id === 'hauler'), 'nobody to rescue'); assert(s.goal.lost && !s.over); const l = put(s, 'lin', 9, 0, 2); Object.assign(l, { ap: 1, moved: 1 }); assert(R.extract(s, 'lin').length); assert.equal(s.over, 'held'); assert(!s.goal.done);
});
function H1(s) { return R.HUSKS[R.unit(s, 'lin').type].weapons.findIndex(w => w.melee || (!w.min && !w.area)); }
test('hold: three rounds alone on the ground wins it, five of theirs loses it, sharing it counts for nobody', () => {
  const round = s => { for (const u of s.units) u.acted = u.st === 'field'; s.side = 1; const l = s.units.find(u => u.id === 'lin'); l.acted = false; return finish(s, 'lin').filter(e => e.e === 'score')[0]; };
  let s = aim('hold'); const z = s.goal.at; assert(z.length > 2); put(s, 'sable', z[0].x, z[0].y, 0); assert.equal(round(s).by, 0); put(s, 'lin', z[1].x, z[1].y, 2); assert.equal(round(s).by, null); put(s, 'lin', 9, 0, 2); round(s); assert(!s.over); round(s); assert.equal(s.over, 'held'); assert(s.goal.done);
  s = aim('hold'); put(s, 'lin', s.goal.at[0].x, s.goal.at[0].y, 2); for (let i = 0; i < 5; i++) { assert(!s.over); round(s); } assert.equal(s.over, 'left'); assert(s.goal.lost && !s.goal.done);
});
test('breakout: open the cage, carry them off your own edge; bars keep the enemy out', () => {
  const s = aim('free', { who: [{ id: 'cap', name: 'Cap' }] }), p = s.pilots[0], u = put(s, 'sable', p.x, p.y + 1, 2), l = put(s, 'lin', p.x, p.y - 1, 2); assert.equal(p.cage, 'bars'); assert.deepEqual(R.pilotsNear(s, l), []); R.activate(s, 'sable'); assert.equal(R.grab(s, 'sable', 'cap').length, 1); assert(!p.cage && u.carry.includes('cap'));
  u.y = 13; u.x = 4; u.moved = 1; assert(R.extract(s, 'sable').some(e => e.e === 'goal' && !e.lost)); assert.equal(s.over, 'left'); assert(s.goal.done); assert.equal(p.st, 'safe');
});
test('take one down: the rest scatter once the target falls, and nobody leaves early', () => {
  const s = aim('mark', { who: 'lin' }); const l = put(s, 'lin', 5, 5, 2); put(s, 'sable', 5, 9, 0); R.setRng(() => .7); for (let i = 0; i < 60 && l.st === 'field'; i++) { Object.assign(R.unit(s, 'sable'), { ap: 3, attacked: false }); s.active = 'sable'; R.attack(s, 'sable', 0, { unit: 'lin' }); } R.setRng(Math.random); assert.equal(l.st, 'down'); assert.equal(s.over, 'held'); assert(s.goal.done);
});
test('sabotage: both dumps, then out; charges hurt whoever is beside them, and lost hands lose it', () => {
  const setBoth = s => { const [a, z] = s.goal.at; for (const p of [a, z]) { const u = put(s, 'sable', p.x, p.y + 1, 0); s.active = null; Object.assign(u, { acted: false }); assert.equal(R.dumpNear(s, u), p); assert.equal(R.plant(s, 'sable').length, 1); assert(!R.dumpNear(s, u)); } };
  let s = aim('sab'); assert.equal(s.goal.at.length, 2); assert(s.goal.at.every(p => s.tiles[p.y][p.x] === 'dump')); assert(!R.dumpNear(s, put(s, 'lin', s.goal.at[0].x, s.goal.at[0].y - 1, 2)), 'theirs, not yours');
  setBoth(s); const l = R.unit(s, 'lin'), hp = R.PARTS.reduce((n, k) => n + l.hp[k], 0); for (const u of s.units) u.acted = u.id !== 'lin'; s.side = 1; const ev = finish(s, 'lin'); assert.equal(ev.filter(e => e.e === 'charge').length, 2); assert(R.PARTS.reduce((n, k) => n + l.hp[k], 0) < hp); assert(s.goal.at.every(p => s.tiles[p.y][p.x] === 'open')); assert(!s.over);
  const u = put(s, 'sable', 4, 13, 2); Object.assign(u, { ap: 1, moved: 1 }); s.active = 'sable'; assert(R.extract(s, 'sable').some(e => e.e === 'goal' && !e.lost)); assert.equal(s.over, 'left'); assert(s.goal.done);
  s = aim('sab'); put(s, 'bram', 0, 13, 0).st = 'field'; setBoth(s); put(s, 'lin', 9, 0, 2); R.unit(s, 'sable').st = 'down'; for (const u of s.units) u.acted = u.id !== 'lin'; s.side = 1; finish(s, 'lin'); assert(s.goal.lost && !s.over);
});
test('night hides what is far off until it fires or burns; Hollows do not care; a storm hides everything, then ends', () => {
  const s = strip(blank()), u = put(s, 'sable', 4, 12, 0), l = put(s, 'lin', 4, 6, 2), w = { part: [], max: 9, min: 0, dice: 1, dmg: 1, opt: 5 }; assert.equal(R.blocked(s, u, w, l), null);
  s.sky = 'night'; assert.equal(R.blocked(s, u, w, l), 'Too dark to see'); assert(!R.sight(s, l, u)); l.loud = true; assert.equal(R.blocked(s, u, w, l), null); l.loud = false; l.fx = { burn: 1 }; assert(R.sight(s, u, l)); l.fx = {}; put(s, 'lin', 4, 8, 2); assert(R.sight(s, u, l)); put(s, 'lin', 4, 6, 2);
  s.foe = 'choir'; assert(R.sight(s, l, u) && !R.sight(s, u, l)); s.sky = 'storm'; u.loud = true; assert(!R.sight(s, l, u)); assert.equal(R.blocked(s, u, w, l), 'Lost in the storm');
  s.round = R.BLOWN; for (const v of s.units) v.acted = v.id !== 'lin'; s.side = 1; assert(finish(s, 'lin').some(e => e.e === 'clear')); assert.equal(s.sky, null);
});
test('explosions take a house down in two steps', () => {
  const s = strip(blank()), u = R.unit(s, 'noor'); u.st = 'field'; put(s, 'noor', 4, 12, 0); put(s, 'lin', 4, 8, 2); s.tiles[8][5] = 'house'; assert(R.isTall('house') && R.isTall('shell') && !R.isTower('house'));
  const wi = R.HUSKS.stormglass.weapons.push({ name: 'Test charge', part: ['f'], ap: 2, dice: 1, dmg: 2, opt: 5, max: 9, area: true, indirect: true, note: '', cls: 'heavy' }) - 1; for (const k of ['shell', 'rubble']) { Object.assign(u, { ap: 3, attacked: false }); s.active = 'noor'; put(s, 'lin', 4, 8, 2); assert(R.attack(s, 'noor', wi, { tile: { x: 4, y: 8 } }).some(e => e.e === 'crack' && e.k === k)); }
  R.HUSKS.stormglass.weapons.pop();
});
test('late arrivals: warned three rounds ahead, held off by standing on the tile, answered by a call', () => {
  const late = (k, foe) => { const s = strip(blank()); put(s, 'sable', 1, 12, 0); put(s, 'lin', 9, 0, 2); s.help = { id: 'dov', type: 'warden', pilot: 'Dov' }; s.waves = [{ k, who: 'x', at: 5, units: [{ id: 'x', type: 'stalker', pilot: 'Oda Marrow', ...(foe ? { foe } : {}) }] }]; return s; };
  const round = s => { for (const u of s.units) u.acted = u.id !== 'lin'; s.side = 1; return finish(s, 'lin'); }, has = (ev, k) => ev.some(e => e.e === k);
  let s = late('hunter', 'marrow'); assert(!R.canCall(s)); assert(has(round(s), 'signal')); assert.equal(R.due(s)[0].at - s.round, R.LEAD); s.side = 0; assert(R.canCall(s)); assert(has(R.call(s), 'signal')); assert(!R.canCall(s), 'once a battle');
  const p = s.waves[0].cells[0]; put(s, 'sable', p.x, p.y, 0); assert(!has(round(s), 'arrive')); const ev = round(s); assert(ev.some(e => e.e === 'arrive' && e.id === 'dov')); assert(has(round(s), 'barred')); assert(!R.unit(s, 'x')); assert(has(round(s), 'barred')); assert(has(round(s), 'arrive'), 'nobody holds a tile forever');
  const x = R.unit(s, 'x'); assert(x.hunter === 'lead' && x.side === 3 && R.unit(s, 'dov').side === 0); assert(R.house(s, x).hauls && !R.house(s, R.unit(s, 'lin')).hauls); assert(!(x.x === p.x && x.y === p.y)); assert.equal(R.due(s).length, 0);
  // A family hunter in an Authority fight is a side of their own; in another family's fight they join in.
  assert.equal(R.sideOf({ foe: 'cordite' }, { k: 'hunter', units: [{ foe: 'marrow' }] }), 1); assert.equal(R.sideOf({ foe: 'cordite' }, { k: 'hunter', units: [{ foe: 'tidewall' }] }), 3); assert.equal(R.sideOf({ foe: 'cordite' }, { k: 'choir', units: [{ foe: 'choir' }] }), 2);
  { const t = R.unit(s, 'lin'); put(s, 'x', 4, 6, 2); put(s, 'lin', 4, 7, 0); assert.equal(R.blocked(s, x, R.HUSKS.stalker.weapons[0], t), null, 'at war with the enemy as well'); s.side = 1; for (const u of s.units) u.acted = u.id !== 'lin' && u.id !== 'x'; finish(s, 'lin'); assert.equal(s.side, 3, 'takes its own turn'); }
  { const o = structuredClone(s); o.units.find(u => u.id === 'lin').st = 'out'; for (const u of o.units) u.acted = true; o.side = 0; finish(o, 'sable'); assert(!o.over, 'the field is not yours while they stand on it'); }
  s = late('backup'); s.withdraw = true; round(s); round(s); round(s); assert(!R.unit(s, 'x'), 'no backup for a side that is leaving');
});
const endRound = (s, id, side = 1) => { for (const u of s.units) u.acted = u.id !== id; s.side = side; return finish(s, id); };
test('big attacks: marked a round early, land as the next round ends, and hit whoever stayed', () => {
  R.setRng(Math.random); const set = (type, x, y, f) => { const s = strip(blank()); s.round = 2; const u = Object.assign(put(s, 'lin', x, y, f), { type, hp: { ...R.HUSKS[type].hp } }); return [s, u]; };
  for (const [type, at, x, y] of [['siegework', { x: 4, y: 8 }, 4, 8], ['deluge', 2, 4, 5], ['executioner', 2, 4, 5], ['chorus', 2, 4, 12]]) {
    const [s, u] = set(type, 4, 2, 2); put(s, 'sable', x, y, 0); const safe = put(s, 'ives', 8, 13, 0); Object.assign(safe, { st: 'field' }); assert(R.lineUp(s, 'lin', at).some(e => e.e === 'aim'), type); assert(R.danger(s, { x, y }) === u && !R.danger(s, safe)); assert.equal(u.ap, 0);
    assert(!endRound(s, 'lin').some(e => e.e === 'strike'), 'not the round it is marked'); const ev = endRound(s, 'lin'); assert(ev.some(e => e.e === 'strike') && ev.some(e => e.e === 'hurt' && e.id === 'sable'), type); assert(!ev.some(e => e.e === 'hurt' && e.id === 'ives')); assert(!u.big && !R.canBig(s, u), 'needs time to do it again');
    if (type === 'executioner') assert(u.y > 5, 'ends its run past them');
  }
  for (const stop of [u => { u.hp.ll = 0; }, u => { (u.fx = {}).shock = 1; }, u => { u.x = 5; }]) { const [s, u] = set('siegework', 4, 2, 2); put(s, 'sable', 4, 8, 0); R.lineUp(s, 'lin', { x: 4, y: 8 }); stop(u); s.active = null; put(s, 'sable', 4, 9, 0); assert(R.move(s, 'sable', [{ x: 4, y: 9 }, { x: 4, y: 10 }], 0).some(e => e.e === 'lapse')); assert(!u.big); }
});
test('last stands: once, only when nearly finished, and paid for next turn', () => {
  for (const h of Object.keys(R.STANDS)) { const s = strip(blank()), u = put(s, 'sable', 4, 8, 0); put(s, 'lin', 4, 5, 2); u.habit = h; R.activate(s, 'sable'); assert(!R.canStand(s, u)); u.hp.f = 2; const ap = u.ap; assert(R.stand(s, 'sable').length && u.ap > ap); assert(!R.stand(s, 'sable').length, 'once'); if (h === 'crowder') { for (const n of [1, 2]) assert(R.attack(s, 'sable', 0, { unit: 'lin' }).length, 'attack ' + n); assert(!R.attack(s, 'sable', 0, { unit: 'lin' }).length); } R.endActivation(s); assert(u.stag); }
  { const s = strip(blank()), u = put(s, 'sable', 4, 8, 0); put(s, 'lin', 4, 5, 2); u.habit = 'crowder'; u.hp.f = R.brink(u); R.activate(s, 'sable'); assert(R.attack(s, 'sable', 0, { unit: 'lin' }).length); R.stand(s, 'sable'); assert(R.attack(s, 'sable', 0, { unit: 'lin' }).length, 'All in after an attack still gives the second'); assert(!R.attack(s, 'sable', 0, { unit: 'lin' }).length, 'and no third'); }
});
test('noise: guns fill the meter, blades do not, and the Choir that comes fights everyone', () => {
  const s = strip(blank()); put(s, 'sable', 4, 8, 0); put(s, 'lin', 4, 5, 2); s.noise = { n: 0, max: 4, units: [{ id: 'h', type: 'cantor', pilot: 'Alto 9', foe: 'choir', side: 1 }] }; const gun = R.HUSKS.warden.weapons.findIndex(w => !w.melee);
  let ev = []; for (let i = 0; i < 4 && !s.noise.heard; i++) { Object.assign(R.unit(s, 'sable'), { ap: 3, attacked: false }); R.unit(s, 'lin').hp = { ...R.HUSKS.warden.hp }; s.active = 'sable'; ev = R.attack(s, 'sable', gun, { unit: 'lin' }); } assert(ev.some(e => e.e === 'signal' && e.k === 'choir')); assert(R.pressed(s));
  endRound(s, 'lin'); assert(endRound(s, 'lin').some(e => e.e === 'arrive')); const h = R.unit(s, 'h'); assert(h.side === 2 && R.deaf(s, h)); put(s, 'h', 4, 6, 2); put(s, 'lin', 4, 7, 0); assert.equal(R.blocked(s, h, R.HUSKS.cantor.weapons[0], R.unit(s, 'lin')), null, 'it will strike the house too');
  Object.assign(R.unit(s, 'lin'), { st: 'out' }); s.side = 0; for (const u of s.units) u.acted = false; finish(s, 'sable'); assert(!s.over, 'the field is not yours while the Choir stands on it'); assert.equal(s.side, 2);
});
test('gravity emitter: drags its target two tiles in, and stops at whatever is in the way', () => {
  const go = (more = () => {}, type = 'warden') => { const s = blank(), u = Object.assign(put(s, 'sable', 5, 9, 0), { type: 'cathedral', hp: { ...R.HUSKS.cathedral.hp }, habit: null }), v = Object.assign(put(s, 'lin', 5, 4, 2), { type, hp: { ...R.HUSKS[type].hp }, habit: null }); more(s, v, u); seq([6, 1, 6, 1]); return [R.attack(s, 'sable', 1, { unit: 'lin' }), v]; };
  const [ev, v] = go(); assert.equal(v.y, 6); assert(ev.some(e => e.e === 'push' && e.y === 6 && !e.drop)); assert.equal(go(s => put(s, 'ives', 5, 6, 0))[1].y, 5); assert.equal(go(s => { s.high[5][5] = 2; })[1].y, 4);
  assert.equal(go((s, v) => { v.y = 8; })[1].y, 8, 'already as close as it gets'); { const v = go((s, v, u) => { Object.assign(u, { x: 3, y: 0, f: 2 }); Object.assign(v, { x: 2, y: 2 }); })[1]; assert(v.x === 2 && v.y === 0, 'never dragged past it or off the board'); } assert.equal(go((s, v) => { v.cls = 'heavy'; v.tr = ['rooted']; }, 'deluge')[1].y, 4);
});
test('the redrawn houses: six machines each, and old saves are carried over once', () => {
  for (const f of Object.keys(R.FOES)) { const l = Object.values(R.HUSKS).filter(h => h.sheet === f); assert.deepEqual(l.map(h => h.row), [0, 1, 2, 3, 4, 5]); assert.deepEqual(l.map(h => h.cls[0]), ['light', 'light', 'medium', 'medium', 'heavy', 'heavy']); assert.equal(R.regulars(f).length, 5); }
  assert.deepEqual([0, 1].map(map => R.newBattle('tidewall', '', undefined, undefined, { map }).units.some(u => u.type === 'dredger')), [false, true]);
  { const s = { units: [{ type: 'gnomon', guns: { 0: 'sledge:0' } }, { type: 'cantor' }] }; assert.deepEqual(R.recast(s, 2), []); assert.deepEqual(s.units.map(u => u.type), ['halo', 'cantor'], 'only what has changed since'); assert.equal(s.units[0].guns[0], 'haymaker:0'); }
  const s = { units: [{ type: 'requiem', side: 1, hp: { f: 11, la: 5, ra: 0, ll: 5, rl: 5 }, max: { f: 11, la: 5, ra: 5, ll: 5, rl: 5 } }, { type: 'cantor', hp: { f: 7, la: 3, ra: 3, ll: 4, rl: 4 }, guns: { 0: 'cantor:0' } }, { type: 'vesper', hp: { f: 2, la: 4, ra: 4, ll: 4, rl: 4 }, guns: { 0: 'gaff:0', 1: 'skimmer:1' } }, { type: 'gaff', hp: { f: 6, la: 3, ra: 3, ll: 3, rl: 3 } }], rack: [{ k: 'gun', v: 'vesper:0' }, { k: 'gear', v: 'plate' }] };
  const loose = R.recast(s); assert.deepEqual(s.units.map(u => u.type), ['chorus', 'resonant', 'cantor', 'assassin']); assert.equal(s.units[0].hp.ra, 0); for (const u of s.units) for (const p of R.PARTS) assert(u.hp[p] <= (u.max || R.HUSKS[u.type].hp)[p]);
  assert.deepEqual(loose, ['assassin:1']); assert.deepEqual(s.units[1].guns, { 0: 'stormglass:0' }); assert.deepEqual(s.units[2].guns, { 1: 'assassin:1' }); assert.equal(s.rack[0].v, 'haymaker:0'); for (const u of s.units) for (const w of R.fit(u.type, u.guns)) assert(w.name);
});
const lode = () => { const s = blank(), q = R.newBattle('lodestar', '', ['sunray', 'warden', 'warden', 'warden', 'halo']); s.foe = 'lodestar'; s.units = s.units.filter(u => !u.side); for (const u of s.units) u.st = 'out'; s.units.push(...q.units.filter(u => u.side)); for (const u of s.units) { u.habit = null; if (u.side) { delete u.cls; delete u.arm; } } return s; };
const on = (s, id, x, y, f, more) => Object.assign(put(s, id, x, y, f), { st: 'field', ...more });
test('drones: sent out once for 1 AP, act from the next round, and stop with the machine that sent them', () => {
  const s = lode(); s.units = s.units.filter(u => u.st !== 'out' || !u.side); const i = on(s, 'ives', 4, 10, 0, { type: 'sunray', hp: { ...R.HUSKS.sunray.hp } }), t = on(s, 'tariq', 4, 4, 2), w = on(s, 'wren', 8, 1, 2); s.side = 0;
  assert(R.canDeploy(s, i)); assert.equal(R.deploy(s, 'ives', { x: 4, y: 8 }).length, 0, 'next to it only'); assert.equal(R.deploy(s, 'ives', { x: 4, y: 9 })[0].d, 'ives-d'); assert.equal(i.ap, 2); assert(!R.canDeploy(s, i)); assert.equal(R.deploy(s, 'ives', { x: 5, y: 10 }).length, 0);
  const d = R.unit(s, 'ives-d'); assert(d.acted && d.side === 0 && R.maxAp(d) === 2 && R.canMove(d) && !R.canStand(s, d)); s.pilots.push({ id: 'z', name: 'Z', side: 0, x: 4, y: 8, st: 'field' }); assert.equal(R.pilotsNear(s, d).length, 0); s.pilots = [];
  seq([4]); s.active = null; R.activate(s, 'ives-d'); d.x = 4; d.y = 7; const ev = R.attack(s, 'ives-d', 0, { unit: 'tariq' }, 'll'); assert(ev.find(e => e.e === 'attack').shots[0].loc != null || !ev.find(e => e.e === 'attack').shots[0].hit); R.setRng(Math.random);
  Object.assign(d, { attacked: false, ap: 2 }); t.hp.f = 1; t.hp.la = 0; t.f = 0; R.setRng(() => .99); const kill = R.attack(s, 'ives-d', 0, { unit: 'tariq' }); assert(kill.some(e => e.e === 'down')); assert.equal(i.downs, 1, 'credit goes to the pilot'); assert(s.notes.some(n => n.k === 'down' && n.by === 'ives')); R.setRng(Math.random);
  d.y = 13; s.active = 'ives-d'; d.ap = 2; assert.equal(R.extract(s, 'ives-d').length, 0); i.y = 13; s.active = 'ives'; i.ap = 1; const out = R.extract(s, 'ives'); assert(out.some(e => e.e === 'dark')); assert(s.over, 'a drone alone does not hold a battle open');
});
test('drones: one body, no wreck and no pilot; they do not count as losses; repairs never bring back a lost part', () => {
  const s = lode(); for (const [k, id] of ['odile', 'tariq', 'imani', 'wren', 'perrin'].entries()) on(s, id, k * 2, 1, 2); const u = on(s, 'sable', 4, 8, 0), g = R.unit(s, 'tariq'); Object.assign(g, { x: 4, y: 3 });
  s.side = 1; assert.equal(R.deploy(s, 'tariq', { x: 4, y: 4 }).length, 1); const d = R.unit(s, 'tariq-d'); assert.equal(d.type, 'chandler'); s.active = null; g.hp.la = 0; g.hp.ra = 1; g.hp.f = 7; R.activate(s, d.id); assert.deepEqual(R.mendable(s, d), [g]); const m = R.mend(s, d.id, 'tariq')[0]; assert.deepEqual([m.part, m.n, g.hp.ra, g.hp.la], ['ra', 2, 3, 0]); assert.equal(R.mend(s, d.id, 'tariq').length, 0, 'once a turn');
  R.setRng(() => .5); const n = s.pilots.length; for (let k = 0; k < 9 && d.st === 'field'; k++) { s.active = 'sable'; Object.assign(u, { ap: 3, attacked: false }); const ev = R.attack(s, 'sable', 0, { unit: d.id }); assert(ev.filter(e => e.e === 'hurt').every(e => e.part === 'f')); } R.setRng(Math.random);
  assert.equal(d.st, 'down'); assert.equal(s.pilots.length, n); assert.equal(s.tiles[4][4], 'open'); assert(!s.withdraw && u.downs === 0);
  for (const id of ['imani', 'wren', 'perrin']) { const v = R.unit(s, id); v.st = 'down'; } assert(R.FOES.lodestar.leaves(s)); R.unit(s, 'imani').st = 'field'; assert(!R.FOES.lodestar.leaves(s));
  const o = R.unit(s, 'odile'); Object.assign(o, { x: 4, y: 1 }); const c = R.bigCells(s, o, { x: 4, y: 8 }); assert.equal(c.length, 13); assert.equal(R.bigCells(s, o, { x: 4, y: 4 }).length, 0, 'never on itself');
});
test('radio: every line fills in, nobody repeats themselves, and the Choir plays back the last thing said', () => {
  R.setRng(Math.random); const said = new Set(); for (let i = 0; i < 400; i++) { const s = R.newBattle(['tidewall', 'marrow', 'cordite', 'lodestar'][i % 4], 'dov', undefined, undefined, { guests: 'choir' }), mem = recall(), us = s.units.filter(u => !u.side), them = s.units.filter(u => u.side); us[0].partner = us[1].id;
    for (const e of [{ e: 'signal', k: 'backup' }, { e: 'aim', id: them[0].id }, { e: 'down', id: us[1].id }, { e: 'hurt', id: us[2].id, part: 'la', lost: true }, { e: 'stand', id: us[3].id }, { e: 'stand', id: them[0].id }, { e: 'withdraw' }]) { const q = chatter(s, e, mem); if (q) { assert(!/[{}]|undefined|  /.test(q.t), q.t); assert(!said.has(i + q.t)); said.add(i + q.t); } }
    const last = mem.last, q = chatter(s, { e: 'signal', k: 'choir' }, mem); assert(q.echo && q.t.includes(last.slice(1, 8).toLowerCase())); }
});
test('every mission on every battlefield can be played to an end', () => {
  R.setRng(Math.random); let n = 0; for (const k of Object.keys(R.GOALS)) for (let map = 0; map < R.MAPS.length; map++) {
    const M = R.MAPS[map]; assert.equal(M.map.length, R.H); assert(M.map.every(r => r.length === R.W) && M.elev.every(r => r.length === R.W));
    let s = R.newBattle(['tidewall', 'marrow', 'cordite', 'choir', 'lodestar'][(map + n) % 5], 'dov', undefined, undefined, { map, goal: k, sky: [null, 'night', 'storm'][n % 3], guests: [null, 'backup', 'hunter', 'choir'][n % 4] }); for (const u of [...s.units, ...s.pilots]) assert(!R.isTall(s.tiles[u.y][u.x]), `${k} on ${M.name}: ${u.id} stands in a wall`); if (k === 'hold') assert(s.goal.at.length > 3, M.name);
    while (!s.over && s.round < 40) { if (n % 2) R.call(s); const u = pickUnit(s, s.side); R.activate(s, u.id); for (let i = 0; i < 6 && u.st === 'field' && u.ap > 0 && !s.over; i++) { const p = plan(s, u, s.units.filter(v => v.side !== u.side && v.st === 'field'), u.ap), b = u.ap; if (!p.acts.length) break; for (const a of p.acts) perform(s, u, a); if (u.ap === b) break; } R.endActivation(s); s = JSON.parse(JSON.stringify(s)); }
    assert(s.over, k + ' on ' + M.name); if (s.goal) assert(!(s.goal.done && s.goal.lost)); n++; }
  console.log('     ' + n + ' played');
});
test('weight: the three classes never overlap in the limbs, small machines are harder to hit and big ones easier', () => {
  const of = k => Object.values(R.HUSKS).filter(h => h.cls[0] === k), limbs = h => [h.hp.ra, h.hp.ll, h.hp.rl], span = k => of(k).flatMap(limbs), frame = k => of(k).map(h => h.hp.f);
  for (const [a, b] of [['light', 'medium'], ['medium', 'heavy']]) { assert(Math.max(...span(a)) < Math.min(...span(b)), `${a} and ${b} limbs`); assert(Math.max(...frame(a)) < Math.min(...frame(b)), `${a} and ${b} frames`); }
  const s = blank(), a = put(s, 'sable', 5, 9, 0), v = put(s, 'lin', 5, 5, 2), w = R.HUSKS.warden.weapons[0], need = type => { v.type = type; v.hp = { ...R.HUSKS[type].hp }; const h = R.toHit(s, a, w, v); return [h.need, ...h.why].join(); }; a.habit = v.habit = null;
  assert.equal(need('warden'), '4,small target'); assert.equal(need('stormglass'), '3'); assert.equal(need('deluge'), '2,big target');
  v.cls = 'light'; v.moved = 3; assert.equal(need('warden'), '5,small target,on the move'); assert.equal(need('stormglass'), '3'); v.evade = true; assert.equal(need('warden'), '5,small target,evading', 'dodging twice does not count twice');
  v.type = 'warden'; v.hp.ll = v.hp.rl = 0; v.evade = false; assert.equal(R.toHit(s, a, w, v).need, 3, 'with no legs it is an ordinary target');
});
test('goliaths: two turns a round, armour until a limb goes, no shoving, and never in a list of machines', () => {
  for (const foe of Object.keys(R.FOES)) {
    const s = R.newBattle(foe, 'dov', undefined, undefined, { goal: 'goliath' }), them = s.units.filter(u => u.side), g = R.unit(s, s.goal.who); assert.equal(them.length, 3); assert(R.huge(g)); assert.deepEqual(g.hp, R.maxHp(g)); assert(!Object.keys(R.HUSKS).includes(g.type)); assert(R.BIG[g.type]); assert(!Object.keys(R.BIG).includes(g.type));
    for (const u of s.units) u.acted = u !== g; s.side = 1; for (const last of [false, true]) { R.activate(s, g.id); assert.equal(g.ap, 3); R.endActivation(s); assert.equal(s.round, last ? 2 : 1); assert.equal(g.acted, false); }
    const us = put(s, s.units.find(u => !u.side).id, 5, 7, 0); s.tiles = blank().tiles; s.high = blank().high; for (const u of s.units) if (u !== us && u !== g) u.y = 0; put(s, g.id, 5, 6, 2); g.hp.f = 1; g.hp.la = 0; s.side = 0; for (let i = 0; i < 60 && !s.over; i++) { us.hp = { ...R.maxHp(us) }; s.active = us.id; us.ap = 3; us.attacked = false; R.setRng(Math.random); R.attack(s, us.id, i % R.armsOf(us).length, { unit: g.id }, 'f'); } assert.equal(s.over, 'held', 'the rest scatter');
  }
  const s = blank(), a = put(s, 'sable', 5, 9, 0), v = put(s, 'lin', 5, 5, 2); a.habit = null; v.type = 'goliath-tidewall'; v.hp = { ...R.HUSKS[v.type].hp }; const shot = (...d) => { a.attacked = false; s.active = 'sable'; a.ap = 3; seq(d); const f = v.hp.f; R.attack(s, 'sable', 0, { unit: 'lin' }); return f - v.hp.f; };
  assert.equal(shot(4, 5, 4, 5), 2, 'two hits of 2, halved'); v.hp.la = 0; assert.equal(shot(4, 5, 4, 5), 4);
  a.type = 'redoubt'; a.hp = { ...R.HUSKS.redoubt.hp }; put(s, 'sable', 5, 6, 0); a.attacked = false; s.active = 'sable'; a.ap = 3; seq([6, 1]); const ev = R.attack(s, 'sable', 1, { unit: 'lin' }); assert(ev.length && !ev.some(e => e.e === 'push' || e.e === 'status')); assert.equal(v.y, 5); assert(!v.stag);
});
test('new HP: what a saved machine still has comes back at the new full, and what it lost stays lost', () => {
  const o = { husks: [{ type: 'deluge', hp: { f: 7, la: 5, ra: 0, ll: 2, rl: 5 } }], units: [{ type: 'deluge', hp: { f: 7, la: 5, ra: 0, ll: 2, rl: 5 }, max: { f: 11, la: 5, ra: 5, ll: 5, rl: 5 } }] }; R.recast(o, 4);
  assert.deepEqual(o.husks[0].hp, { ...R.HUSKS.deluge.hp, ra: 0 }); assert.equal(o.units[0].hp.ll, 2, 'a machine in the middle of a campaign fight is left alone');
});
test('armour: goes before the part does, stays gone for the fight, and fire gets past it', even(() => {
  const s = blank(), a = put(s, 'sable', 5, 9, 0), v = put(s, 'lin', 5, 5, 2), clad = n => Object.fromEntries(R.PARTS.map(p => [p, n])); a.habit = null; v.clad = clad(1); const was = v.hp.la, gun = R.armsOf(a)[0], own = gun.fx; gun.fx = 'none';      // a plain gun first: this one breaches
  const shot = (...d) => { a.attacked = false; s.active = 'sable'; a.ap = 3; seq(d); return R.attack(s, 'sable', 0, { unit: 'lin' }).filter(e => e.e === 'hurt'); };
  const ev = shot(5, 1, 5, 1); assert.deepEqual(ev.map(e => [e.part, e.dmg, e.soak || 0]), [['la', 1, 1], ['la', 2, 0]]); assert.equal(v.hp.la, Math.max(0, was - 3)); assert.equal(v.clad.la, 0); assert.equal(v.clad.ra, 1);
  v.hp.ra = 1; v.clad.ra = 2; assert(!shot(5, 2, 1)[0].lost); assert.equal(v.hp.ra, 1, 'stopped whole'); assert.equal(v.clad.ra, 1, 'and it wears by 1, not by the damage'); v.hp.ll = 9; v.clad.ll = 3; assert.deepEqual([...shot(5, 3, 5, 3), ...shot(5, 3, 5, 3)].map(e => [e.dmg, e.soak || 0, e.plate]), [[0, 2, 2], [0, 2, 1], [1, 1, 0], [2, 0, undefined]], '3, then 2, then 1, then gone');
  { gun.fx = own; assert.equal(own, 'breach'); v.fx = null; v.hp.rl = 9; v.clad.rl = 3; assert.deepEqual([...shot(5, 4, 5, 4), ...shot(5, 4, 5, 4)].map(e => [e.dmg, e.soak || 0, e.plate]), [[0, 2, 2], [1, 1, 1], [2, 0, 0], [2, 0, undefined]], 'breach finds it worth 1 less, and still wears it by 1'); v.clad.rl = 3; assert.deepEqual([1, 2, 3].map(n => R.stopped(v, 'rl', n, 5, true)), [2, 3, 3]); v.fx = null; } v.clad.ll = 3; assert.deepEqual([1, 2, 3, 4].map(n => R.stopped(v, 'll', n, 5)), [3, 5, 6, 6]); const f = v.hp.f; v.fx = { burn: 1 }; s.active = 'lin'; R.endActivation(s); assert.equal(v.hp.f, f - 1); assert.equal(v.clad.f, 1);
}));
