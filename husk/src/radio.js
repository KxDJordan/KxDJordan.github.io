// What people say over the radio while they fight. chatter(s, ev, mem) picks a line for a rule event, or null: most of the time nobody speaks.
// Lines go by habit for your pilots and by house for theirs. {n} is a first name. The Choir has nothing to say, so it plays back what it heard.
import * as R from './rules.js';

const first = n => n.split(' ').find(w => !w.endsWith('.'));
const OURS = {
  crowder: {
    down: ['They got {n}. Point me at one.', '{n} is down. I am going in there.'], partner: ['{n}! No. No, no. Who did that?', 'That was {n}. I want whoever did that.'],
    aimed: ['They are lining me up. Bring it.', 'Big gun, pointed at me. Flattering.'], backup: ['More of them? Good. I was running out.', 'Company coming. Let us finish the first lot.'],
    kill: ['Next!', 'Stay down.', 'Anybody else?'], lost: ['It took the {p}. I have others.', 'Lost the {p}. Still coming.'], stand: ['Everything. Right now. Everything!', 'If I am going, I am going loud!'] },
  runner: {
    down: ['{n} is hit! {n} is down!', 'We just lost {n}. Keep moving, keep moving.'], partner: ['{n}, get out of there! {n}?', 'I was right there. {n}, I was right there.'],
    aimed: ['I am standing on the mark. I am leaving the mark.', 'Something large wants my parking spot.'], backup: ['More dust on the edge. Can we go now?', 'That is a lot of new friends. Time to leave.'],
    kill: ['Too slow.', 'Did everyone see that?', 'And I am already gone.'], lost: ['There goes the {p}. Lighter, though.', 'Lost the {p}. I liked that one.'], stand: ['Burn it all, I only need one more run!', 'You will have to catch me first!'] },
  planted: {
    down: ['{n} is down. Noted.', '{n} is gone. Hold your lines.'], partner: ['{n}. Answer me, {n}.', 'That was my partner. Give me a clear shot.'],
    aimed: ['They have my range. Relocating.', 'That one is meant for me. I see it.'], backup: ['Second wave on the edge. We cannot hold this.', 'More coming. Count your rounds.'],
    kill: ['One less.', 'Target down.', 'Told them to stand still.'], lost: ['{p} is gone. Still shooting.', 'Lost the {p}. Adjusting.'], stand: ['One breath. One shot.', 'I am not moving. Watch.'] },
  bodyguard: {
    down: ['{n} is down! Somebody get to {n}!', 'I should have been next to {n}.'], partner: ['{n}! Hold on, I am coming to you!', 'Not {n}. Please, not {n}.'],
    aimed: ['It is aiming at me. Everyone, stay clear.', 'Get away from me, all of you. It is about to land here.'], backup: ['More of them. Stay close, and start pulling back.', 'We are not staying for that. Everyone home.'],
    kill: ['That one will not hurt anybody.', 'You are clear. Go.', 'Behind me, I have it.'], lost: ['Lost the {p}. It would have been one of you.', 'The {p} is gone. I am still in the way.'], stand: ['Get behind me. Now!', 'Nobody gets past. Nobody!'] },
  opener: {
    down: ['{n} is out. Adjust for it.', 'They dropped {n}. Change of plan.'], partner: ['{n}? That was not the plan, {n}.', 'You do not get to take {n}.'],
    aimed: ['I am in their sights. Shoot the gun, or I move.', 'They need a turn to fire that. Use it.'], backup: ['Clock is running. Finish this or walk.', 'Reinforcements marked. We are out of time.'],
    kill: ['As planned.', 'Clean.', 'Cross that one off.'], lost: ['{p} is gone. Work around it.', 'Lost the {p}. Acceptable.'], stand: ['All limits off. Do not wait up.', 'Overloading. Look away.'] },
};
const THEIRS = {
  tidewall: { hunter: ['{n}, by order of the Authority, stand down. I am done asking.', 'Three days of your tracks. Power down.'], grudge: ['I have your file here, {n}.', '{n}. There is a warrant with your name on it.'], aim: ['Clear the lane. Firing on my mark.', 'All units, clear the lane.'], kill: ['Unit disabled. Log it.', 'One more for the report.'], stand: ['The wall holds!', 'I do not have permission to die here!'], leave: ['Withdraw in order. This is not finished.', 'Fall back. They can keep the salt.'] },
  marrow: { hunter: ['Smelled your oil a mile off, {n}.', 'There you are! Told you I would be back, {n}.'], grudge: ['{n}! That machine is mine!', 'I still owe you, {n}.'], aim: ['Out of my road!', 'Coming through!'], kill: ['That one is ours. Mind the legs.', 'Lovely. Strip it later.'], stand: ['I will take a piece of you home!', 'Marrows do not stop!'], leave: ['Leave it! Family first!', 'Back to the yard. We know where they sleep.'] },
  lodestar: { hunter: ['There you are, {n}. Four minutes later than I worked out.', '{n}. You steer by our charts, you know. Every road on them ends here.'], grudge: ['I plotted this meeting a week ago, {n}.', '{n}. I have you marked.'], aim: ['Bearing locked. Two lines, and you are where they cross.', 'Hold the meridian. Firing on zero.'], kill: ['As charted.', 'Strike that one off the map.'], stand: ['The stars do not blink. Neither do I!', 'Correct the course! Correct it!'], leave: ['Fold the charts. We know the way back.', 'Recall the drones. There will be another crossing.'] },
  cordite: { hunter: ['{n}. I brought enough for everybody.', 'You left before I was finished, {n}.'], grudge: ['Good evening, {n}. Hold still.', '{n}. This one has your name chalked on it.'], aim: ['Range set. Say goodbye to that ground.', 'Fuse is lit. Mind your feet.'], kill: ['Beautiful.', 'And down it comes.'], stand: ['If I burn, we all burn!', 'One last charge!'], leave: ['We were paid by the hour anyway.', 'Pack it up. Leave the craters.'] },
};
export const recall = () => ({ gap: 0, last: null, used: new Set() });
export function chatter(s, e, mem, rng = Math.random) {
  const u = e.id && s.units.find(q => q.id === e.id), up = s.units.filter(q => q.side === 0 && q.st === 'field' && !q.cart && q.habit), any = l => l[Math.floor(rng() * l.length)];
  const mine = (who, k, f) => who && OURS[who.habit] && say(who, OURS[who.habit][k], f), house = who => THEIRS[who.foe || s.foe], theirs = (who, k, f) => who && who.mask == null && house(who) && say(who, house(who)[k], f);
  const say = (who, l, f = {}) => { const fresh = l.filter(t => !mem.used.has(t)); if (!fresh.length) return null; const t = any(fresh); mem.used.add(t); return { who, t: t.replace(/{(\w)}/g, (_, k) => f[k] || '').replace(/^./, c => c.toUpperCase()) }; };
  const rare = p => mem.gap <= 0 && rng() < p; mem.gap--; let q = null;
  if (e.e === 'stand') q = u.side ? theirs(u, 'stand') || null : mine(u, 'stand');
  else if (e.e === 'down' && u.side === 0 && !u.cart && !u.drone) { const p = up.find(v => v.partner === u.id); q = mine(p || any(up), p ? 'partner' : 'down', { n: first(u.pilot) }); }
  else if (e.e === 'down' && u.side) { const by = s.units.find(v => v.id === s.notes.filter(n => n.of === u.id && n.by).at(-1)?.by); if (by && by.side === 0 && rare(.55)) q = mine(by, 'kill'); }
  else if (e.e === 'aim') { const hit = up.filter(v => R.danger(s, v)); q = (rng() < .5 && theirs(u, 'aim')) || mine(any(hit), 'aimed') || theirs(u, 'aim'); }
  else if (e.e === 'signal' && e.k === 'backup') q = mine(any(up), 'backup');
  else if (e.e === 'signal' && e.k === 'choir') q = mem.last && { who: { ...s.noise.units[0], side: 2 }, t: `\u2026${mem.last.replace(/[.!?]+$/, '').toLowerCase()}\u2026`, echo: true };
  else if (e.e === 'arrive' && e.k === 'hunter' && u.hunter === 'lead') { const t = up.find(v => v.id === u.grudge) || any(up); q = t && theirs(u, 'hunter', { n: first(t.pilot) }); }
  else if (e.e === 'round' && e.n === 2) { const v = s.units.find(z => z.side === 1 && z.st === 'field' && z.grudge && up.some(p => p.id === z.grudge)); q = v && theirs(v, 'grudge', { n: first(up.find(p => p.id === v.grudge).pilot) }); }
  else if (e.e === 'hurt' && e.lost && e.part !== 'f' && !u.drone && u.side === 0 && rare(.5)) q = mine(u, 'lost', { p: R.partName(u, e.part).toLowerCase() });
  else if (e.e === 'withdraw' && !e.dusk) q = theirs(s.units.find(v => v.side === 1 && v.st === 'field' && v.mask == null), 'leave');
  if (q) { mem.gap = 6; if (!q.echo) mem.last = q.t; } return q || null;
}
