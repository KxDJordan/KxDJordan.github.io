// The Choir goes by sound: a Hollow walks at the noise and never waits on overwatch.
// Every faction shares one planner; `kin` switches on the House Marrow doctrine: close in, take legs, haul machines.
// Tidewall Authority doctrine, shared by House Cordite: take cover, cover lanes with overwatch, shoot what is exposed,
// capture stranded pilots, and leave on schedule once losses hit the line.
import * as R from './rules.js';

function expected(s, u, w, t) {
  if (w.area) {
    return R.blast(t).reduce((n, q) => {
      const v = R.unitAt(s, q.x, q.y), p = R.pilotAt(s, q.x, q.y);
      return n + (v ? (v.side === u.side ? -4 : w.dmg + (w.raze ? 1 + (R.level(s, q) || R.isLow(s.tiles[q.y][q.x]) ? 1 : 0) : 0)) : 0) + (p && p.side === u.side ? -6 : 0);
    }, 0);                                    // charges are worth more against someone dug in
  }
  const p = (h => R.odds(h.need, h.mods).reduce((n, g) => n + R.gradeDmg(g, w.dmg, h.mods), 0) / 6)(R.toHit(s, u, w, t)), side = R.sideHit(t, u);
  let v = p * w.dice; if (t.clad) v = Math.max(v * .3, v - .8 * R.stopped(t, null, w.dice * .7, w.dmg, w.fx === 'breach'));      // wearing a plate down is still worth something
  if (R.HUSKS[t.type].shield && side === 'front' && t.hp.la > 0 && !w.indirect) v *= .6;
  if (side === 'rear') v *= 1.15;
  if (t.drone) v *= .75;                      // the machine that sent it out is the better target
  if (u.side === 3 && !t.side) v *= 1.4;      // they will fight anyone here, but it is you they came for
  if (t.cart && s.goal && !s.goal.lost) v *= 1.1;
  return v * (1 + 1.6 * (1 - t.hp.f / R.maxHp(t).f));
}
function exposure(s, u, foes, loud) {
  let n = 0; const me = { x: u.x, y: u.y, loud, fx: u.fx };
  for (const f of foes) if (!f.cart && R.sight(s, f, me) && R.heard(s, f, me)) {
    n += (R.inCover(s, f, u) ? .55 : 1) + (R.sideHit(u, f) === 'rear' ? .7 : 0) + .25 * Math.sign(R.level(s, f) - R.level(s, u));
  }
  return n;
}
function field(s, foes) {                    // walking distance to the nearest foe
  const d = Array(R.W * R.H).fill(99), q = foes.map(f => [f.x, f.y]);
  for (const [x, y] of q) d[y * R.W + x] = 0;
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of R.DIRS) {
      const a = x + dx, b = y + dy;
      if (R.inb(a, b) && !R.isTall(s.tiles[b][a]) && Math.abs(R.level(s, { x: a, y: b }) - R.level(s, { x, y })) < 2 && d[b * R.W + a] === 99) { d[b * R.W + a] = d[y * R.W + x] + 1; q.push([a, b]); }
    }
  }
  return d;
}

export function pickUnit(s, side) {
  const foes = s.units.filter(u => u.side !== side && u.st === 'field');
  const c = s.units.filter(u => u.side === side && u.st === 'field' && !u.acted);
  return c.map(u => ({ u, v: plan(s, u, foes, R.maxAp(u)).v })).sort((a, b) => b.v - a.v)[0]?.u;
}

// Best immediate plan for a unit with `ap` points: a list of actions and its value.
export function plan(s, u, foes, ap) {
  const save = { x: u.x, y: u.y, f: u.f, moved: u.moved }, home = R.exitOf(u), goal = s.goal && !s.goal.done && !s.goal.lost ? s.goal : null, load = (goal?.k === 'free' && u.carry.some(id => goal.who.includes(id))) || (goal?.k === 'sab' && goal.at.every(p => p.set) && goal.hands.includes(u.id));
  const leaving = !u.drone && ((s.withdraw && u.side & 1 && (!u.hunter || s.round >= R.DUSK)) || (s.retreat && !u.side) || u.cart || load), kin = u.side & 1 && (u.foe || s.foe) === 'marrow';
  if (leaving && u.y === home && ap >= 1) return { v: 50, acts: [{ k: 'extract' }] };
  if (s.active === u.id && ap >= 1 && !leaving && R.canDeploy(s, u)) {      // the guns stay back, the rest go out in front
    const away = p => Math.min(...foes.map(f => R.dist(p, f))) * (['perseid', 'chandler'].includes(R.HUSKS[u.type].bay) ? -1 : 1), at = R.berths(s, u).filter(p => !R.danger(s, p)).sort((a, b) => away(a) - away(b))[0]; if (at) return { v: 3, acts: [{ k: 'deploy', at: { x: at.x, y: at.y } }] };
  }
  if (u.big && !leaving) return { v: -40, acts: [] };           // holding steady: what it lined up lands as the round ends
  if (s.active === u.id && R.canStand(s, u) && foes.some(f => R.dist(u, f) < 7)) return { v: 0, acts: [{ k: 'stand' }] };
  const hot = s.units.filter(v => v.big && v !== u && v.st === 'field'), fry = p => hot.reduce((n, v) => n + (v.big.cells.some(q => q.x === p.x && q.y === p.y) ? v.big.at <= s.round ? 11 : 3 : 0), 0);
  const rush = Math.min(1, Math.max(0, s.round - 7) / 5);      // patience runs out: late in a battle, stop waiting and close in
  const deaf = R.deaf(s, u), loud = foes.filter(f => f.loud), hush = s.sky === 'night' || (!deaf && foes.some(f => R.deaf(s, f)));
  const tend = R.HUSKS[u.type].mends ? s.units.filter(t => t !== u && t.side === u.side && t.st === 'field' && !t.cart && R.worn(t)) : [];
  const walk = field(s, tend.length ? tend : !deaf ? foes : u.lured ? [u.lured] : loud.length ? loud : foes), ws = R.armsOf(u);
  // Ground worth standing on: the marked tiles for both sides, or whoever you came to free.
  const want = goal?.k === 'hold' ? goal.at : goal?.k === 'free' && !u.side ? s.pilots.filter(p => p.cage && p.st === 'field') : goal?.k === 'sab' && !u.side ? goal.at.filter(p => !p.set) : [], pull = want.length ? field(s, want) : null;
  const slips = new Map(R.DIRS.map(([dx, dy]) => { const p = { x: u.x + dx, y: u.y + dy }; return [p.y * R.W + p.x, R.inb(p.x, p.y) ? R.parting(s, u, p).reduce((n, { o, wi }) => n + expected(s, o, R.armsOf(o)[wi], u), 0) : 0]; }));      // what it costs to turn your back on a blade
  let best = { v: -1e9, acts: [] };
  const tryIt = (v, acts) => { v += Math.random() * .4; if (v > best.v) best = { v, acts }; };
  for (const n of R.reach(s, u, ap).values()) {
    if (n.pass) continue;
    const rem = ap - n.ap, path = R.pathTo(n), mv = f => n.ap ? [{ k: 'move', path, f }] : [];
    u.x = n.x; u.y = n.y; u.moved = save.moved + n.c;
    const seen = foes.filter(f => R.sight(s, u, f) && R.heard(s, u, f)), faceFoe = foes.length ? R.faceTo(u, foes.reduce((a, b) => R.dist(u, b) < R.dist(u, a) ? b : a)) : save.f;
    u.f = n.ap ? faceFoe : save.f;
    const dodge = (u.habit === 'runner' || (u.cls === 'light' && R.seated(u, u.type))) && (n.ap ? save.moved + path.length > 3 : u.evade || R.nimble(u));      // a Runner or a light specialist on the move is harder to hit
    const ex = exposure(s, u, foes) * (dodge ? .65 : 1), low = 1 + .5 * (1 - u.hp.f / R.maxHp(u).f);
    let base = -ex * (kin ? .55 : deaf ? .35 * (1 - rush) : 1.3) * low;
    if (leaving) base = -Math.abs(n.y - home) * 6 - ex;
    else base -= Math.max(0, walk[n.y * R.W + n.x] - (kin || tend.length ? 1 : deaf ? 1 : 4 - 3 * rush)) * (kin || tend.length ? .8 : deaf ? .8 + rush : .45 + .5 * rush);
    if (pull && !leaving) base -= Math.min(20, pull[n.y * R.W + n.x]) * (goal.k === 'hold' ? .9 : 1.1) - (R.inZone(s, n) ? 2.5 : 0);
    base -= fry(n); if (path[1]) base -= 1.6 * (slips.get(path[1].y * R.W + path[1].x) || 0);
    if (!leaving) base += .7 * foes.filter(f => !f.cart && !f.drone && R.controls(s, u, f) && !R.armsOf(f).some(w => w.holds && R.weaponOk(f, w))).length;      // a blade pins a gunner
    tryIt(base - (u.attacked || !seen.length ? 0 : 1), mv(faceFoe));
    if (rem >= 1 && !leaving && u.side !== 2) for (const p of R.pilotsNear(s, u))
      tryIt(base + (p.side === u.side ? 9 : 7), [...mv(faceFoe), { k: 'grab', pid: p.id }]);
    if (rem >= 1 && !leaving && R.dumpNear(s, u)) tryIt(base + 9, [...mv(faceFoe), { k: 'plant' }]);
    if (rem >= 1 && !u.attacked) for (const t of R.mendable(s, u)) tryIt(base + 5 + (t.drone ? 0 : 2) - 3 * t.hp.f / R.maxHp(t).f, [...mv(faceFoe), { k: 'mend', of: t.id }]);
    if (rem >= 2) for (const t of foes) if (R.canHaul(s, u, t)) tryIt(base + 12, [...mv(faceFoe), { k: 'haul', of: t.id }]);
    if (u.attacked) continue;
    if (n.ap < 2 && rem > 1 && !leaving && seen.length && R.canBig(s, u)) {
      const burst = R.placed(u), spots = burst ? seen.flatMap(R.blast) : [0, 1, 2, 3];
      for (const at of spots) { const cells = R.bigCells(s, u, at), v = cells.reduce((k, p) => { const t = R.unitAt(s, p.x, p.y); return k + (!t || t === u ? 0 : t.side === u.side ? -5 : R.canMove(t) ? 2 + (t.cart ? 2 : 0) : 6); }, 0); if (v > 0) tryIt(base + 9 + v * 1.5, [...mv(faceFoe), { k: 'line', at: burst ? { x: at.x, y: at.y } : at }]); }
    }
    const noise = hush ? (exposure(s, u, foes, true) - ex) * 1.3 * low * (1 - rush) : 0;      // firing a gun tells every Hollow where you are
    const calm = base; ws.forEach((w, wi) => {
      const base = w.melee ? calm : calm - noise;
      if (rem < w.ap || !R.weaponOk(u, w)) return;
      for (const t of w.raze ? foes.flatMap(R.blast) : foes) {      // a charge may land between targets
        const f = R.faceTo(u, t); let turn = [];
        if (!n.ap && f !== save.f && !R.inArc({ ...save, x: u.x, y: u.y }, t)) { if (rem < w.ap + R.turnCost(u)) continue; turn = [{ k: 'pivot', f }]; }
        u.f = n.ap || turn.length ? f : save.f;
        if (R.blocked(s, u, w, t)) continue;
        const e = expected(s, u, w, t) * (t.big ? 1.3 : 1); if (e <= 0) continue;
        const left = rem - w.ap - turn.length * R.turnCost(u);
        tryIt(base + e * 2.2 + left * .4, [...mv(f), ...turn, { k: 'attack', wi, t: w.area ? { tile: { x: t.x, y: t.y } } : { unit: t.id } }]);
        const legs = ['ll', 'rl'].filter(p => t.hp?.[p] > 0).sort((a, b) => t.hp[a] - t.hp[b]);
        if (kin && left >= 1 && legs.length && R.aims(u, w)) tryIt(base + e * 2.2 + 1.5, [...mv(f), ...turn, { k: 'attack', wi, t: { unit: t.id }, aim: legs[0] }]);
      }
      for (const f of foes) for (const [dx, dy] of R.DIRS) for (const k of [1, 2]) {   // drop a tower on someone
        const t = { x: f.x - dx * k, y: f.y - dy * k };
        if (!n.ap || w.melee || w.area || !R.heard(s, u, f) || !R.inb(t.x, t.y) || !R.isTower(s.tiles[t.y][t.x])) continue;
        const fall = R.fallPath(s, u, t).tiles, d = R.faceTo(u, t);
        if (!fall.some(q => q.x === f.x && q.y === f.y) || fall.some(q => R.unitAt(s, q.x, q.y)?.side === u.side)) continue;
        u.f = d; if (R.blocked(s, u, w, t)) continue;
        tryIt(base + 8.5 - w.ap * .4, [...mv(d), { k: 'attack', wi, t: { tile: t } }]);
      }
      if (!w.melee && !w.indirect && !w.area && !R.ill(u, 'shock') && !leaving && !deaf && !seen.length && foes.some(R.canMove))
        tryIt(calm + (1.6 + w.dice * w.dmg * .15) * (1 - rush), [...mv(faceFoe), { k: 'overwatch', wi }]);
    });
  }
  Object.assign(u, save);
  return best;
}

export function perform(s, u, a) {
  if (u.st !== 'field' || s.over) return [];
  switch (a.k) {
    case 'move': return R.move(s, u.id, a.path, a.f);
    case 'pivot': return R.pivot(s, u.id, a.f);
    case 'attack': return R.attack(s, u.id, a.wi, a.t, a.aim);
    case 'haul': return R.haul(s, u.id, a.of);
    case 'overwatch': return R.overwatch(s, u.id, a.wi);
    case 'line': return R.lineUp(s, u.id, a.at);
    case 'stand': return R.stand(s, u.id);
    case 'deploy': return R.deploy(s, u.id, a.at);
    case 'mend': return R.mend(s, u.id, a.of);
    case 'plant': return R.plant(s, u.id);
    case 'grab': return R.grab(s, u.id, a.pid);
    case 'extract': return R.extract(s, u.id);
  }
  return [];
}
