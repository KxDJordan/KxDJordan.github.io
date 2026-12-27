import assert from 'node:assert';
import * as R from '../src/rules.js';
const seq = a => R.setRng(() => (a.shift() - 1) / 6 + .01);
const blank = () => { const s = R.newBattle();
  for (const [id, type] of [['ives', 'skimmer'], ['sable', 'warden'], ['bram', 'breakwater'], ['noor', 'stormglass']]) Object.assign(R.unit(s, id), { type, hp: { ...R.HUSKS[type].hp } });
  s.tiles = s.tiles.map(r => r.map(() => 'open')); return s; };
const put = (s, id, x, y, f) => Object.assign(R.unit(s, id), { x, y, f });
const test = (n, f) => { f(); console.log('ok  ' + n); };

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
test('side hits strike the near limb; shield takes frontal frame hits', () => {
  const s = blank(); put(s, 'sable', 1, 5, 1); const v = put(s, 'lin', 5, 5, 0); seq([5, 2, 5, 4]);
  R.attack(s, 'sable', 0, { unit: 'lin' }); assert.equal(v.hp.la, 2); assert.equal(v.hp.ll, 2);
  const q = blank(); put(q, 'sable', 5, 9, 0); const b = put(q, 'dask', 5, 5, 2); seq([5, 5, 5, 6]);
  R.attack(q, 'sable', 0, { unit: 'dask' }); assert.equal(b.hp.f, 9); assert.equal(b.hp.la, 4);
});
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
  R.attack(s, 'sable', 0, { tile: { x: 5, y: 6 } }); assert.equal(b.hp.la + b.hp.ra, 4); assert.equal(s.pilots[0].st, 'dead');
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
test('House Marrow hauls a legless HUSK for 2 AP, only when adjacent', () => {
  const s = R.newBattle('marrow'); s.tiles = blank().tiles; put(s, 'oda', 5, 5, 2); const u = put(s, 'ives', 5, 6, 0);
  assert.equal(R.haul(s, 'oda', 'ives').length, 0); u.hp.ll = u.hp.rl = 0;
  assert.equal(R.haul(s, 'oda', 'ives')[0].e, 'haul'); assert.equal(u.st, 'hauled'); assert.equal(R.unit(s, 'oda').ap, 1);
});
test('the Marrows break off when Oda falls', () => {
  const s = R.newBattle('marrow'); s.tiles = blank().tiles; Object.assign(R.unit(s, 'sable'), { type: 'warden' }); put(s, 'oda', 5, 5, 0).hp.f = 1; put(s, 'sable', 5, 9, 0); seq([6, 5, 1, 1, 1, 1, 1]);
  R.attack(s, 'sable', 0, { unit: 'oda' }); assert(s.withdraw);
});
test('any four of the five can deploy, on separate legal tiles', () => {
  for (const [bench] of R.ROSTER) { const s = R.newBattle('tidewall', bench), us = s.units.filter(u => !u.side);
    assert.equal(us.length, 4); assert(!us.some(u => u.id === bench)); assert.equal(new Set(us.map(u => u.x + ',' + u.y)).size, 4); }
});
test('dice grade as miss, graze, hit, critical; a graze cannot destroy a part', () => {
  assert.deepEqual(R.odds(3), ['miss', 'miss', 'graze', 'hit', 'hit', 'critical']); assert.equal(R.odds(6)[5], 'critical');
  assert.deepEqual([1, 2, 3, 5].map(d => ['graze', 'hit', 'critical'].map(g => R.gradeDmg(g, d))), [[1, 1, 2], [1, 2, 3], [2, 3, 5], [3, 5, 8]]);
  const s = blank(), u = put(s, 'sable', 5, 9, 0), v = put(s, 'lin', 5, 5, 2); u.moved = 0; v.hp.la = 1; seq([2, 1, 6, 1]);
  R.attack(s, 'sable', 0, { unit: 'lin' }); assert.equal(v.hp.la, 0); assert.equal(v.hp.f, 8);
  const q = blank(); put(q, 'sable', 5, 9, 0); const z = put(q, 'lin', 5, 5, 2); z.hp.la = 1; seq([2, 1, 1]);
  R.attack(q, 'sable', 0, { unit: 'lin' }); assert.equal(z.hp.la, 1);
});
