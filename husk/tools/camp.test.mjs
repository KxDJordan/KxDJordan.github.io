// Plays whole campaigns with the computer making every choice: nothing may break, and no company may get stuck.
// node tools/camp.test.mjs [campaigns] [days]
import assert from 'node:assert';
import * as R from '../src/rules.js'; import * as C from '../src/camp.js'; import { ROAD } from '../src/road.js'; import { FACES, kept } from '../src/people.js'; import { pickUnit, plan, perform } from '../src/ai.js';
const N = +process.argv[2] || 6, DAYS = +process.argv[3] || 40, t = {}, inc = (k, n = 1) => { t[k] = (t[k] || 0) + n; };
function fight(s) {
  while (!s.over && s.round < 40) { s.retreat ||= R.pressed(s) && Math.random() < .5; const u = pickUnit(s, s.side); R.activate(s, u.id);
    for (let i = 0; i < 6 && u.st === 'field' && u.ap > 0 && !s.over; i++) { const p = plan(s, u, s.units.filter(v => v.side !== u.side && v.st === 'field'), u.ap), b = u.ap; if (!p.acts.length) break; for (const a of p.acts) perform(s, u, a); if (u.ap === b) break; }
    R.endActivation(s); }
  if (!s.over) { for (const u of s.units) if (!u.side && u.st === 'field') u.st = 'out'; s.over = 'left'; for (const p of s.pilots) if (p.st === 'field' || p.st === 'carried') p.st = p.side ? 'safe' : 'captured'; inc('stalled'); }
}
function sound(c) {
  assert(c.fuel >= 0 && c.salvage >= 0 && c.watch >= 0 && c.watch <= 3, 'stores'); assert(C.rivals(c).length <= 3, 'three rivals at most'); for (const v of C.rivals(c)) if (v.rival.save) assert(c.brig.some(e => e.id === v.rival.save), 'nobody sets out for an empty cell'); assert(C.alivePilots(c).length >= 3 && c.husks.filter(C.works).length >= 1, 'can limp on');
  const seats = c.husks.map(h => h.pilot).filter(Boolean); assert.equal(new Set(seats).size, seats.length, 'one seat each'); for (const id of seats) assert(c.pilots.some(p => p.id === id && !p.away), 'seated pilot exists');
  for (const h of c.husks) for (const p of R.PARTS) assert(h.hp[p] >= 0 && h.hp[p] <= C.huskMax(c, h)[p], `hp ${h.type} ${p} ${h.hp[p]}/${C.huskMax(c, h)[p]} ${h.mod}`);
  for (const p of [...c.pilots, ...c.staff, ...c.brig, ...c.graves, ...C.people(c).filter(e => (e.foe !== 'choir' && e.mask == null) || e.echo)]) assert(p.mask == null && FACES[p.face]?.g === p.g && p.nat, 'has a face, a gender and a country: ' + p.name); { const f = [...c.pilots, ...c.staff, ...c.brig].map(p => p.face); assert.equal(new Set(f).size, f.length, 'no two aboard share a face'); }
  for (const e of C.people(c)) if (e.mask == null && ['tidewall', 'lodestar'].includes(e.foe)) assert(kept(e.foe).includes(e.face) && (e.foe !== 'lodestar' || /Lodestar$/.test(e.name)), 'houses keep their own portraits: ' + e.name);
  for (const e of C.people(c)) if (e.mask != null) assert(e.mask < 45 && !e.rival && e.face == null, 'a helmet hides nobody we know'); for (const e of [...c.brig, ...C.rivals(c)]) assert(e.mask == null, 'captives and hunters have faces');
  const ids = [...c.pilots, ...C.people(c), ...c.brig].map(p => p.id); assert.equal(new Set(ids).size, ids.length, 'ids'); for (const p of c.pilots) assert(p.skills.length + (p.offer ? 1 : 0) <= (p.taught ? 3 : 2) && new Set(p.skills).size === p.skills.length && p.strain >= 0 && p.strain <= 10);
}
{ // who they are, how good they are, and what you have done since all move the odds
  const c = C.newCampaign(), n = (e, k = {}) => C.sway(c, { held: 0, beat: 0, foe: 'cordite', type: 'siegework', ...e, ...k }).n; c.husks = c.husks.filter(h => h.type !== 'siegework');
  const boss = n({ id: 'augusta' }), kin = n({ id: 'rook' }), hand = n({ id: 'e9' }), rook = { id: 'rook' }; assert(boss < kin && kin < hand); assert(n(rook, { was: true, level: 2 }) < kin); assert(n(rook, { habit: 'runner' }) < kin);
  assert.equal(n(rook, { held: 2 }), kin + 12); assert.equal(n(rook, { beat: 1 }), kin + 15); c.husks[0].type = 'siegework'; assert.equal(n(rook), kin + 10); c.husks[0].own = 'rook'; assert.equal(n(rook), kin + 20); assert.equal(n({ id: 'e9' }, { held: 30 }), 90);
}
const roads = new Set();
for (let g = 0; g < N; g++) {
  let c = C.newCampaign(), stageOf = {};
  const battle = () => {
    const q = c.contact; inc('fights'); inc(q.k); if (q.foe === 'choir') inc('choir'); if (q.k === 'ambush') assert(q.crew[0].id && C.people(c).find(e => e.id === q.crew[0].id).rival.warned === 2, 'warned twice');
    const ids = C.ready(c).sort((a, b) => b.hp.f - a.hp.f).slice(0, 4).map(h => h.id); if (!ids.length) { assert.notEqual(q.k, 'signal'); }
    const s = JSON.parse(JSON.stringify(C.deploy(c, ids))); assert(s.units.some(u => !u.side) && s.units.some(u => u.side)); if (s.noise) { inc('nearChoir'); assert(q.foe !== 'choir' && C.prowl(c), 'only with a patrol close by'); for (const u of s.noise.units) assert(!s.units.some(z => z.id === u.id) && c.foes.choir.some(e => e.id === u.id)); } else assert(q.foe === 'choir' || q.third || !C.prowl(c) || c.day < 3 || c.slump > 1); if (s.waves) { inc('late-' + s.waves[0].k); for (const w of s.waves) for (const u of w.units) assert(!s.units.some(z => z.id === u.id) && C.people(c).some(e => e.id === u.id), 'late and real'); if (s.help) { assert(!ids.includes(s.help.husk)); inc('couldCall'); } } const before = C.rivals(c).length, cells = q.k === 'ambush' || q.k === 'trap' ? c.brig.filter(e => e.foe === q.foe).map(e => [e.id, e.beat]) : [];
    const caught = s.goal?.k === 'free' && !s.pilots.some(p => p.id === 'stray') ? [...s.goal.who] : []; if (q.k === 'war') { assert.equal(s.units.filter(u => u.lent).length, q.ally ? 2 : 0); assert(s.units.filter(u => u.lent).every(u => !u.side && C.people(c).some(e => e.id === u.id))); if (q.third) assert(s.units.some(u => u.side > 1)); }
    fight(s); if (!q.third && s.units.some(u => u.side === 2)) inc('choirCame'); const o = C.settle(c, s); inc(o.over); for (const t of [...o.won, ...o.foes]) assert(!/undefined|null|NaN/.test(t), t); if (q.k === 'war') { const w = q.ally ? 'ally' : q.third ? 'both' : 'caught'; inc(w + '_' + o.over); if (q.sig) assert(!c.signals.some(z => z.id === q.war)); } for (const f of C.FACTIONS_LIVING) assert(Math.abs(C.repOf(c, f)) <= 10);
    if (s.goal) { inc(s.goal.k); if (s.goal.done) inc(s.goal.k + 'Done'); } assert(!o.crew.some(p => p.id === 'hauler') && !c.husks.some(h => h.type === 'hauler'), 'the hauler is not yours to keep');
    for (const id of caught) { const st = s.pilots.find(p => p.id === id).st, p = c.pilots.find(z => z.id === id); assert(st === 'dead' ? !p : st === 'safe' ? p && !p.away : p?.away === 'held', 'freed, killed or still held: ' + st); } for (const [id, beat] of cells) { const e = c.brig.find(z => z.id === id); if (o.over === 'held') { assert.equal(e.beat, beat + 1); inc('rescueBeaten'); } else { assert(!e && C.people(c).some(z => z.id === id), 'broken out'); inc('brokenOut'); } } if (c.day > DAYS / 2) { inc('lateFights'); if (o.over === 'held') inc('lateHeld'); } if (Object.keys(c.husks).length && c.husks.some(h => h.quirk)) inc('fightsWithQuirks'); if (q.foe === 'choir') inc('choir_' + o.over); assert(!c.brig.some(e => e.foe === 'choir'), 'no Hollow in the brig'); inc('dead', o.crew.filter(p => p.dead).length); inc('newRivals', Math.max(0, C.rivals(c).length - before)); if (o.claim?.length && c.salvage > 9) C.claim(c, o.claim[0]); sound(c);
  };
  while (c.day <= DAYS) {
    if (c.contact) { battle(); continue; }
    if (c.event) { const id = c.event.id, l = C.choices(c), i = Math.floor(Math.random() * l.length); assert(l.some(z => z.ok), 'always a way on'); assert.equal(C.endDay(c), null); if (!l[i].ok) { assert.equal(C.choose(c, i), null); continue; } const t = C.choose(c, i); assert(t && !/undefined|null/.test(t), id + ': ' + t); assert(!c.event); inc('road'); roads.add(id + i); sound(c); c = JSON.parse(JSON.stringify(c)); continue; }
    for (const p of c.pilots) { assert(p.cls && p.arm); if (p.offer) for (const k of p.offer) { const q = R.KIT[k]; assert(C.SKILLS[k] && (!q || q[2] === p.cls || q[3] === p.arm), k); } }
    for (const p of c.pilots) if (p.offer) assert(C.learn(c, p.id, p.offer[0]));
    for (const p of [...c.pilots]) if (C.rank(p) === 3 && !p.away) { if (!p.sig) { assert(C.sign(c, p.id, Object.keys(C.SIGS)[c.day % 3])); inc('aces'); } else { const k = Object.keys(C.POSTS).find(z => !C.post(c, z)); if (k && C.retire(c, p.id, k)) { inc('retired'); sound(c); } } }
    if (c.day % 9 === 0) C.christen(c, c.husks[0].id, `Bess <${c.day}>`);
    for (const e of [...c.brig]) { const { n, why } = C.sway(c, e); assert(n >= 3 && n <= C.SURE && why.length); if (e.beat) inc('afterRescue');
      if (e.held > 6 || (!e.held && Math.random() < .2)) C.captive(c, e.id, ['ransom', 'release'][c.day % 2]); else if (C.canAsk(c, e) && c.pilots.length < 7 && c.watch > 1) { assert(C.captive(c, e.id, 'recruit')); inc('asked'); if (c.pilots.some(p => p.name === e.name)) { inc('joined'); inc('joinedNight', e.held); } else assert(!C.canAsk(c, e), 'one ask a day'); } }
    for (let i = 0; i < 9 && c.watch > 0 && !c.contact && !c.event; i++) {
      const at = C.signalsHere(c)[0], hurt = c.husks.filter(h => C.repairCost(c, h) > 1 && C.repairCost(c, h) <= c.salvage).sort((a, b) => C.repairCost(c, b) - C.repairCost(c, a))[0], fit = C.ready(c).filter(h => h.hp.f > 4).length >= 3, hunter = C.rivals(c).find(e => C.stage(e) === 2);
      if (C.sells(c).length) while (c.fuel < 4 && c.salvage > 5) C.buy(c, 'fuel');
      if (C.inTown(c)) { inc('townWatches'); const l = C.work(c); assert(l.length <= 2 && l.every(j => C.inTown({ ...c, x: j.x, y: j.y }) && j.by > c.day)); if (c.cargo?.risk && Math.random() < .5) C.scout(c); if (!c.cargo && l.length && C.haul(c, l.length - 1)) inc('hauls'); if (c.salvage > 8 && C.canRoom(c) && C.room(c)) inc('rooms'); if (C.dockCost(c) > 4 && C.dock(c)) { inc('docked'); assert.equal(C.dockCost(c), 0); continue; } } else { assert.equal(C.haul(c, 0), null); assert.equal(C.room(c), null); }
      if (at?.kind === 'rescue' && C.ransom(c, at.id)) { inc('ransoms'); continue; }
      if (at?.kind === 'war') { const opt = [() => C.salvageWar(c, at.id), () => C.joinWar(c, at.id, at.foe), () => C.joinWar(c, at.id, at.vs), () => C.joinWar(c, at.id, 'both')], k = Math.floor(Math.random() * 4); assert.equal(C.answer(c, at.id), null); if ((k === 0 || fit) && (l => { if (l) assert(!/undefined|null/.test(l), l); return l; })(opt[k]())) { inc(k ? k > 2 ? 'warBoth' : 'warSide' : c.contact ? 'warCaught' : 'warPicked'); continue; } }
      if (at && fit && C.answer(c, at.id)) { if (!c.contact) inc('caches'); continue; }
      if (hurt && C.repair(c, hurt.id)) { inc('repairs'); continue; }
      if (hunter && fit && Math.random() < .3 && C.trap(c, hunter.id)) continue;
      if (hunter && C.cover(c)) { inc('covers'); continue; }
      if (C.alivePilots(c).some(p => p.strain > 6) && C.rest(c)) continue;
      if (Math.random() < .25 && C.scout(c)) continue;
      const h = c.husks[0], m = Object.keys(C.MODS)[c.day % 5]; if (Math.random() < .05 && C.refit(c, h.id, m)) continue;
      for (let k = 0; k < 6; k++) { const z = c.chart[Math.floor(Math.random() * c.chart.length)], w = C.route(c, z.x, z.y); assert.equal(w.length, C.far(c, z)); w.reduce((a, b) => (assert.equal(C.far(a, b), 1), b), c); } const q = [...c.signals].sort((a, b) => C.far(a, c) - C.far(b, c) + ((b.kind === 'rescue') - (a.kind === 'rescue')) * 9)[0], to = c.cargo && (Math.random() < .5 || !q) ? c.cargo : q; if (to && (to.x !== c.x || to.y !== c.y)) { const w = C.route(c, to.x, to.y)[0], f = c.fuel, had = c.cargo, use = C.fuelFor(c, [w]); if ((c.fuel || !use) && C.travel(c, w.x, w.y)) { assert(c.fuel === f - use, 'haul lines are free'); if (!use) inc('byLine'); if (had && !c.cargo) inc('delivered'); continue; } }
      if (Math.random() < .5 && C.train(c, C.alivePilots(c)[0].id)) continue; break;
    }
    sound(c); if (c.contact || c.event) continue; for (const f of C.FACTIONS_LIVING) inc('standing' + C.standing(c, f)); C.endDay(c); sound(c); c = JSON.parse(JSON.stringify(c));
  }
  inc('salvageEnd', c.salvage); inc('fuelEnd', c.fuel); inc('tide', c.tide); inc('rankSum', c.pilots.reduce((n, p) => n + C.rank(p), 0)); inc('crewEnd', C.alivePilots(c).length); inc('husksEnd', c.husks.length); inc('graves', c.graves.length); inc('echoes', c.graves.filter(g => g.echo).length); inc('laidToRest', c.graves.filter(g => g.rest).length); inc('note', c.note); inc('quirks', c.husks.filter(h => h.quirk).length); if (C.canFold(c)) assert(C.fold(c).log.length > 3); assert(!c.husks.some(h => /[<>]/.test(h.nick)));
}
for (const k in t) t[k] = +(t[k] / N).toFixed(1); console.log('ok ', N, 'campaigns of', DAYS, 'days. Each:', JSON.stringify(t).replace(/"/g, ''));

console.log('     road choices taken on the way:', roads.size);
// every choice of every road event, rich and poor
let n = 0; for (const id in ROAD) for (const i in ROAD[id].go) for (let k = 0; k < 12; k++) {
  const c = C.newCampaign(); if (k % 2) Object.assign(c, { fuel: 0, salvage: 0, watch: 0 }); const e = c.foes.marrow[0]; e.rival = { level: 0, met: 1, trail: 4, knows: [], scar: null, target: null, why: 'x', warned: 1 };
  if (id === 'raid') c.cargo = { x: c.x, y: c.y, what: 'the mail', pay: 5, risk: 1 + k % 2, foe: 'marrow', by: 9, hit: 1 }; c.event = { id, foe: 'marrow', who: e, risk: 1 + k % 2, seen: k % 3 === 0, what: 'the mail' }; const l = C.choices(c), was = JSON.stringify(c); assert(l.some(z => z.ok), id + ' can be survived by the broke'); const t = C.choose(c, +i);
  if (!l[i].ok) { assert.equal(t, null); assert.equal(JSON.stringify(c), was); continue; } assert(t && !/undefined|null|NaN/.test(t), id + ': ' + t); assert(!c.event); sound(c); n++; if (c.contact) { const s = C.deploy(c, C.ready(c).slice(0, 3).map(h => h.id)); fight(s); const raid = c.contact.k === 'raid', o = C.settle(c, s); if (raid) assert.equal(!!c.cargo, o.over === 'held' && !s.goal.lost, 'win and keep the load, lose and it is gone'); sound(c); }
}
console.log('ok ', n, 'road events played out');

// a thirty-place chart from an old save becomes the middle of the big one, with everything where it was
for (let k = 0; k < 20; k++) {
  const c = C.newCampaign(); c.chart = Array.from({ length: 30 }, (_, i) => ({ x: i % 5, y: Math.floor(i / 5), name: 'Old ' + i, kind: i % 7 ? 'salt' : 'wreck', owner: i < 10 ? 'tidewall' : null, land: null })); Object.assign(c, { x: 2, y: 4, path: [[1, 3]], course: null }); c.signals = [{ id: 's1', kind: 'hull', x: 4, y: 0, foe: 'marrow', days: 3, seen: false, n: 0 }];
  C.upgrade(c); assert.equal(c.chart.length, C.WW * C.WH); assert.equal(C.here(c).name, 'Old 22'); assert.equal(C.place(c, c.signals[0].x, c.signals[0].y).name, 'Old 4'); assert.equal(new Set(c.chart.map(q => q.name)).size, c.chart.length, 'no two places share a name'); c.chart.forEach(q => assert.equal(C.place(c, q.x, q.y), q));
  // every town can be reached along the haul lines
  const seen = new Set(), go = q => { if (seen.has(q)) return; seen.add(q); for (let i = 0; i < 9; i++) { const n = C.place(c, q.x + i % 3 - 1, q.y + Math.floor(i / 3) - 1); if (n && n !== q && C.fuelFor({ ...c, x: q.x, y: q.y }, [n]) === 0) go(n); } }, towns = c.chart.filter(q => C.SETTLED[q.kind]); go(towns[0]); assert(towns.length > 18 && towns.every(q => seen.has(q)), 'the lines join up');
}
console.log('ok  old charts grow into the new world');
{ // a company from before House Lodestar: they move into the south-east, and nothing of the player's changes hands
  const c = C.newCampaign(); delete c.foes.lodestar; delete c.power.lodestar; for (const q of c.chart) { if (q.home === 'lodestar') q.home = q.owner = null; if (q.name === 'Truenorth') q.kind = 'town'; } const was = JSON.stringify([c.pilots, c.husks, c.signals]);
  C.upgrade(c); assert.equal(c.foes.lodestar.length, 5); assert(c.power.lodestar >= 0 && c.chart.filter(q => q.home === 'lodestar').length > 20 && c.chart.filter(q => q.kind === 'city').length === 6); assert.equal(JSON.stringify([c.pilots, c.husks, c.signals]), was); const n = JSON.stringify(c.chart); C.upgrade(c); assert.equal(JSON.stringify(c.chart), n); console.log('ok  House Lodestar moves into charts that never had it');
  const v = c.foes.tidewall[0], j = c.foes.lodestar[2]; Object.assign(v, { face: 19 }); Object.assign(j, { id: 'jin', name: 'Jin Lodestar', face: 62 }); c.foes.lodestar[3].mask = 15; const e = { id: 'x9', name: 'Ana Reyes', foe: 'tidewall', face: 5, g: 'f', nat: 'Mexican', type: 'warden', rival: null }; c.foes.tidewall.push(e); C.upgrade(c); assert(v.face === 102 && j.face === 128 && j.name === 'Imani Lodestar' && c.foes.lodestar[3].mask === 40 && e.name === 'Ana Reyes' && e.g === 'f' && kept('tidewall').includes(e.face)); console.log('ok  older saves pick up the house portraits');
  const kinds = {}; c.day = 9; let wrecks = 0; for (let i = 0; i < 1500; i++) { if (i % 60 === 0) { for (const q of c.chart) q.owner = q.home; for (const f in c.power) c.power[f] = 2; } const cities = c.chart.filter(q => q.kind === 'city').map(q => q.owner).join(), sum = () => Object.values(c.power).reduce((a, b) => a + b), was = sum(), n = C.war(c); if (!n) continue; const q = c.chart.find(z => z.x === n.x && z.y === n.y);
    assert(q.owner === n.win && n.win !== n.lose && !/undefined|null/.test(n.t) && Math.abs(sum() - was) <= 1 && !(q.x === c.x && q.y === c.y)); assert.equal(c.chart.filter(z => z.kind === 'city').map(z => z.owner).join(), cities, 'cities never change hands'); const of = f => R.FOES[f].of; assert(of(n.win) !== of(n.lose) || of(n.win) === 'family'); kinds[of(n.win) + '>' + of(n.lose)] = (kinds[of(n.win) + '>' + of(n.lose)] || 0) + 1; if (/wreck left/.test(n.t)) wrecks++; }
  assert(['family>family', 'state>family', 'family>state', 'choir>family'].every(k => kinds[k]) && !kinds['family>choir'] && wrecks); console.log('ok  the families, the Authority and the Choir fight over the map', JSON.stringify(kinds), wrecks, 'wrecks');
  { // standing: what it changes, and who notices when you take a side
    const c = C.newCampaign(), town = c.chart.find(q => q.kind === 'city' && q.owner === 'marrow'); Object.assign(c, { x: town.x, y: town.y, salvage: 50, day: 5 }); const at = n => { c.rep.marrow = n; return C.price(c, 'husk'); }, l = [-10, -4, 0, 4, 10].map(at); assert(l.every((n, i) => !i || n < l[i - 1]), l.join()); assert.deepEqual([-10, -6, -5, -3, -2, 0, 2, 3, 5, 6].map(n => (c.rep.marrow = n, C.standing(c, 'marrow'))), [0, 0, 1, 1, 2, 2, 2, 3, 3, 4]);
    c.cargo = { risk: 2, foe: 'marrow', what: 'the mail' }; assert.equal(C.danger(c, { kind: 'salt' }), 0, 'friends leave your cargo alone'); c.cargo = null;
    const open = (foe, vs) => { const q = c.chart.find(q => q.kind === 'salt' && q.owner === vs) || c.chart.find(q => q.kind === 'coral'); Object.assign(c, { x: q.x, y: q.y, watch: 3, contact: null, patrols: [], rep: { tidewall: 0, marrow: 0, cordite: 0, lodestar: 0 } }); c.signals = [{ id: 'w', kind: 'war', x: q.x, y: q.y, foe, vs, days: 3, seen: true, n: 0, picks: 0 }]; return q; };
    const play = (over, f = () => {}) => { const s = C.deploy(c, C.ready(c).slice(0, 4).map(h => h.id)); s.over = over; s.round = 6; if (over === 'held') { if (s.goal) s.goal.done = true; for (const u of s.units) if (u.side) u.st = 'out'; } else for (const u of s.units) u.st = u.side ? 'field' : 'out'; f(s); const o = C.settle(c, s); C.setRng(Math.random); return o; };
    let q = open('tidewall', 'marrow'); assert(C.joinWar(c, 'w', 'marrow')); assert.equal(c.contact.goal, 'hold'); const had = c.salvage; play('held'); assert.deepEqual([c.rep.marrow, c.rep.tidewall, c.rep.cordite, c.rep.lodestar], [3, -2, 1, 1], 'the families notice'); assert(q.owner === 'marrow' && c.salvage >= had + 6);
    q = open('tidewall', 'marrow'); assert(C.joinWar(c, 'w', 'tidewall')); play('held'); assert.deepEqual([c.rep.tidewall, c.rep.marrow, c.rep.cordite], [3, -2, -1]); assert.equal(q.owner, 'tidewall');
    q = open('cordite', 'marrow'); assert(C.joinWar(c, 'w', 'cordite')); play('left'); assert.deepEqual([c.rep.cordite, c.rep.marrow, c.rep.tidewall], [1, -1, 0], 'you tried'); assert.equal(q.owner, 'marrow');
    q = open('cordite', 'marrow'); assert(C.joinWar(c, 'w', 'both')); { const s = C.deploy(c, C.ready(c).slice(0, 4).map(h => h.id)); assert.deepEqual([...new Set(s.units.map(u => u.side))].sort(), [0, 1, 3]); } play('held'); assert.deepEqual([c.rep.cordite, c.rep.marrow], [-2, -2]); assert.equal(q.owner, null);
    q = open('choir', 'marrow'); assert.equal(C.joinWar(c, 'w', 'choir'), null, 'nobody can side with the Choir'); assert(C.joinWar(c, 'w', 'both')); assert(c.contact.foe === 'marrow' && C.deploy(c, [C.ready(c)[0].id]).units.some(u => u.side === 2)); c.contact = null;
    q = open('cordite', 'marrow'); c.rep.marrow = -8; assert.equal(C.joinWar(c, 'w', 'marrow'), null, 'enemies do not want your help'); C.setRng(() => .99); for (let i = 1; i <= 3; i++) { c.watch = 3; assert.equal(C.risk(c, c.signals[0]), 20 * i); assert(C.salvageWar(c, 'w')); } assert.equal(C.salvageWar(c, 'w'), null, 'picked clean'); C.setRng(() => 0); c.signals[0].picks = 0; C.salvageWar(c, 'w'); assert(c.contact.first === 1 && !c.contact.sig); play('held'); assert(c.signals.some(z => z.id === 'w'), 'they go on fighting without you'); C.setRng(Math.random);
    console.log('ok  taking sides, scavenging, and what each faction makes of it');
  }
}
