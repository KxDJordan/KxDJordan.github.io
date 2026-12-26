// AI vs AI: checks the rules never hang or break, and shows rough balance.
import assert from 'node:assert';
import * as R from '../src/rules.js';
import { pickUnit, plan, perform } from '../src/ai.js';
const N = +process.argv[2] || 200, foe = process.argv[3], bench = process.argv[4], tally = {}, sum = { rounds: 0, dead: 0, cap: 0, esc: 0, hauled: 0, topple: 0, hit: 0, dice: 0, ow: 0 };
for (let g = 0; g < N; g++) {
  let s = R.newBattle(foe, bench), acts = 0;
  while (!s.over && s.round < 40) {
    const u = pickUnit(s, s.side); assert(u, 'someone can act'); R.activate(s, u.id);
    for (let i = 0; i < 6 && u.st === 'field' && u.ap > 0 && !s.over; i++) {
      const p = plan(s, u, s.units.filter(v => v.side !== u.side && v.st === 'field'), u.ap);
      if (!p.acts.length) break;
      const before = u.ap;
      for (const a of p.acts) for (const e of perform(s, u, a)) {
        if (e.e === 'topple') sum.topple++;
        if (e.e === 'attack') { sum.dice += e.shots.length; sum.hit += e.shots.filter(x => x.hit).length; if (e.reaction) sum.ow++; }
      }
      if (u.ap === before) break;
    }
    R.endActivation(s); assert(++acts < 2000);
    const live = s.units.filter(v => v.st === 'field');
    assert.equal(new Set(live.map(v => v.x + ',' + v.y)).size, live.length, 'no stacking');
    for (const v of live) assert(R.inb(v.x, v.y) && !R.isTall(s.tiles[v.y][v.x]) && v.hp.f > 0 && v.ap >= 0);
    s = JSON.parse(JSON.stringify(s));
  }
  tally[s.over] = (tally[s.over] || 0) + 1; sum.rounds += s.round;
  sum.dead += s.pilots.filter(p => p.st === 'dead').length; sum.cap += s.pilots.filter(p => p.st === 'captured' && p.side === 0).length;
  sum.hauled += s.units.filter(u => u.st === 'hauled').length;
  sum.esc += s.units.filter(u => u.side === 1 && u.st === 'out').length;
}
console.log(foe, 'without', bench, tally, Object.entries(sum).map(([k, v]) => k + ' ' + (v / N).toFixed(1)).join(', '));
