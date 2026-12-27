// Both factions share one planner; `kin` switches on the House Marrow doctrine: close in, take legs, haul machines.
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
  const p = R.odds(R.toHit(s, u, w, t).need).reduce((n, g) => n + R.gradeDmg(g, w.dmg), 0) / 6, side = R.sideHit(t, u);
  let v = p * w.dice;
  if (R.HUSKS[t.type].shield && side === 'front' && t.hp.la > 0 && !w.indirect) v *= .6;
  if (side === 'rear') v *= 1.15;
  return v * (1 + 1.6 * (1 - t.hp.f / R.HUSKS[t.type].hp.f));
}
function exposure(s, u, foes) {
  let n = 0;
  for (const f of foes) if (R.los(s, f, u)) {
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
  const save = { x: u.x, y: u.y, f: u.f, moved: u.moved }, home = R.exitRow(u.side);
  const leaving = s.withdraw && u.side === 1, kin = u.side === 1 && s.foe === 'marrow';
  if (leaving && u.y === home && ap >= 1) return { v: 50, acts: [{ k: 'extract' }] };
  const rush = Math.min(1, Math.max(0, s.round - 7) / 5);      // patience runs out: late in a battle, stop waiting and close in
  const walk = field(s, foes), ws = R.HUSKS[u.type].weapons;
  let best = { v: -1e9, acts: [] };
  const tryIt = (v, acts) => { v += Math.random() * .4; if (v > best.v) best = { v, acts }; };
  for (const n of R.reach(s, u, ap).values()) {
    if (n.pass) continue;
    const rem = ap - n.ap, path = R.pathTo(n), mv = f => n.ap ? [{ k: 'move', path, f }] : [];
    u.x = n.x; u.y = n.y; u.moved = save.moved + n.c;
    const seen = foes.filter(f => R.los(s, u, f)), faceFoe = foes.length ? R.faceTo(u, foes.reduce((a, b) => R.dist(u, b) < R.dist(u, a) ? b : a)) : save.f;
    u.f = n.ap ? faceFoe : save.f;
    const ex = exposure(s, u, foes), low = 1 + .5 * (1 - u.hp.f / R.HUSKS[u.type].hp.f);
    let base = -ex * (kin ? .55 : 1.3) * low;
    if (leaving) base = -Math.abs(n.y - home) * 6 - ex;
    else base -= Math.max(0, walk[n.y * R.W + n.x] - (kin ? 1 : 4 - 3 * rush)) * (kin ? .8 : .45 + .5 * rush);
    tryIt(base - (u.attacked || !seen.length ? 0 : 1), mv(faceFoe));
    if (rem >= 1 && !leaving) for (const p of R.pilotsNear(s, u))
      tryIt(base + (p.side === u.side ? 9 : 7), [...mv(faceFoe), { k: 'grab', pid: p.id }]);
    if (rem >= 2) for (const t of foes) if (R.canHaul(s, u, t)) tryIt(base + 12, [...mv(faceFoe), { k: 'haul', of: t.id }]);
    if (u.attacked) continue;
    ws.forEach((w, wi) => {
      if (rem < w.ap || !R.weaponOk(u, w)) return;
      for (const t of w.raze ? foes.flatMap(R.blast) : foes) {      // a charge may land between targets
        const f = R.faceTo(u, t); let turn = [];
        if (!n.ap && f !== save.f && !R.inArc({ ...save, x: u.x, y: u.y }, t)) { if (rem < w.ap + 1) continue; turn = [{ k: 'pivot', f }]; }
        u.f = n.ap || turn.length ? f : save.f;
        if (R.blocked(s, u, w, t)) continue;
        const e = expected(s, u, w, t); if (e <= 0) continue;
        const left = rem - w.ap - turn.length;
        tryIt(base + e * 2.2 + left * .4, [...mv(f), ...turn, { k: 'attack', wi, t: w.area ? { tile: { x: t.x, y: t.y } } : { unit: t.id } }]);
        const legs = ['ll', 'rl'].filter(p => t.hp?.[p] > 0).sort((a, b) => t.hp[a] - t.hp[b]);
        if (kin && left >= 1 && legs.length && !w.noAim) tryIt(base + e * 2.2 + 1.5, [...mv(f), ...turn, { k: 'attack', wi, t: { unit: t.id }, aim: legs[0] }]);
      }
      for (const f of foes) for (const [dx, dy] of R.DIRS) for (const k of [1, 2]) {   // drop a tower on someone
        const t = { x: f.x - dx * k, y: f.y - dy * k };
        if (!n.ap || w.melee || w.area || !R.inb(t.x, t.y) || !R.isTower(s.tiles[t.y][t.x])) continue;
        const fall = R.fallPath(s, u, t).tiles, d = R.faceTo(u, t);
        if (!fall.some(q => q.x === f.x && q.y === f.y) || fall.some(q => R.unitAt(s, q.x, q.y)?.side === u.side)) continue;
        u.f = d; if (R.blocked(s, u, w, t)) continue;
        tryIt(base + 8.5 - w.ap * .4, [...mv(d), { k: 'attack', wi, t: { tile: t } }]);
      }
      if (!w.melee && !w.indirect && !w.area && !leaving && !seen.length && foes.some(R.canMove))
        tryIt(base + (1.6 + w.dice * w.dmg * .15) * (1 - rush), [...mv(faceFoe), { k: 'overwatch', wi }]);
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
    case 'grab': return R.grab(s, u.id, a.pid);
    case 'extract': return R.extract(s, u.id);
  }
  return [];
}
