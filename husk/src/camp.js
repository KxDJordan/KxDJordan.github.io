// The campaign between battles: the Tender, its crew and machines, the chart, and the people hunting it.
// Pure data and functions, no DOM. Every action changes the campaign `c` and returns a line saying what happened, or null if it can't be done.
import { ROAD } from './road.js';
import * as R from './rules.js';
import { lay, stir, railed, SETTLED, WW, WH } from './world.js';
import { known, kept, who, stranger, trooper, helmet, words } from './people.js';

export { SETTLED, WW, WH }; export const TIDE = 12, SQUAD = R.SQUAD;
// A day is six watches: three of daylight, then three of night. c.watch counts down what is left of it.
export const DAY = 6, HALF = 3, isNight = c => c.watch <= HALF, dark = c => c.watch < HALF;      // isNight: the next watch is a night one. dark: the one being spent is
let rng = Math.random;
export const setRng = f => { rng = f; };
const rnd = n => Math.floor(rng() * n), pick = a => a[rnd(a.length)], take = a => a.splice(rnd(a.length), 1)[0];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sum = a => a.reduce((n, v) => n + v, 0);
// Small changes made all over the campaign, kept inside their limits in one place each.
const tire = (p, n) => { p.strain = clamp(p.strain + n, 0, 10); }, shift = (c, f, n) => { c.power[f] = clamp(c.power[f] + n, 0, 4); };
const some = (n, word) => `${n} ${n === 1 ? word : word + 's'}`; export const an = s => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`;
const hunter = (why, target = null) => ({ level: 0, met: 0, trail: 0, knows: [], scar: null, target, why, warned: 0 });      // what anyone who comes after you carries
const bury = (c, p, q, at, how) => c.graves.push({ name: p.name, ...who(p), day: c.day, x: q.x, y: q.y, at, foe: q.foe, rank: RANKS[rank(p)], sorties: p.sorties, habit: p.habit, partner: p.partner, ...how });
const FACTIONS = Object.keys(R.FOES), LIVING = FACTIONS.filter(f => !R.FOES[f].hollow);     // the Choir takes no sides, pays no ransom and wants no high ground

export const RANKS = ['Green', 'Salted', 'Veteran', 'Ace'], RANK_XP = [0, 4, 11, 22];
export const SKILLS = {
  marksman: ['Marksman', 'Aiming at a part costs no extra AP.'],
  saltlegs: ['Salt legs', 'Climbing and rubble cost no extra movement.'],
  watchful: ['Watchful', 'Overwatch and opportunity attacks are one step easier.'],
  brace: ['Braced', 'Attackers get no bonus from behind.'],
  quickhands: ['Quick hands', 'Rescuing or capturing a pilot costs no AP.'],
  ...R.KIT,                                  // the rest belong to a specialty
};
const COMMON = Object.keys(SKILLS).filter(k => !R.KIT[k]);
export const SCARS = {
  burned: ['Burned', 'Frame +1 HP, but shaken from 5 strain instead of 7.'],
  oneeye: ['One eye', 'Better odds within 2 tiles, much worse at long range.'],
  stubborn: ['Stubborn', 'Never shaken, but resting only clears 1 strain.'],
};
// Aces choose one signature. When they leave the cockpit they take a post aboard for good.
export const SIGS = {
  ace: ['Undying', '+1 AP while any part is lost.'], chain: ['Follow through', 'Attack again after downing an enemy, once per turn, if you have the AP.'], ghost: ['Ghost', 'Any move at all makes them harder to hit.'],
};
// Each post: name, what they always do, the room they run (a key of UPGRADES), and what that room gains once it has been built up.
export const POSTS = {
  mechanic: ['Mechanic', 'The nightly patch-up mends 1 HP more on every part.', 'shop', 'Building a part costs 1 salvage less for each level.'], medic: ['Medic', 'Strain eases 1 faster every night and every rest.', 'bunks', 'Resting by day eases 1 more strain for each level.'],
  lookout: ['Lookout', 'Signals next to the Tender are always scouted.', 'mast', 'They reach 1 move further for each level.'], quartermaster: ['Quartermaster', 'The crew eats for free, and everything you buy costs 1 less.', 'bay', 'The rack holds 2 more for each level.'],
  instructor: ['Instructor', 'Recruits arrive Salted, and training counts double.', 'guns', 'The guns scare off 1 machine more.'], driver: ['Driver', 'Crawling on dry tanks takes 2 watches, not 3.', 'engine', 'One more move each day burns no fuel.'],
  warden: ['Warden', 'Captives are 10% likelier to sign on.', 'brig', '5% more for each level.'],
};
const boost = (c, k) => post(c, k) ? lvl(c, POSTS[k][2]) : 0;      // how built up a room is, if its Ace is there to run it
// A machine that comes home four times has a character of its own.
export const QUIRK_AT = 4, QUIRKS = {
  diehard: ['Diehard', 'Once a battle, a killing blow leaves the frame on 1 HP. Legs −1 HP.'], loose: ['Loose joints', '+1 tile per AP, legs −1 HP.'], longeye: ['Long eye', 'No long-range penalty, frame −1 HP.'],
  thick: ['Thick-skinned', 'Frame +2 HP, arms −1.'], packrat: ['Packrat', '+2 salvage whenever it helps hold the field, frame −1 HP.'],
};
// What can be bolted onto the Tender. Each has two levels: name, icon, cost of each, what each does.
export const UPGRADES = {
  bay: ['Bay racks', 'bay', [10, 20], ['Room for 9 machines.', 'Room for 11 machines.']],
  bunks: ['Bunks and galley', 'bed', [8, 16], ['Room for 10 crew, and 7 of them eat free.', 'Room for 12 crew, and 10 of them eat free.']],
  shop: ['Workshop', 'repair', [12, 22], ['Repairs cost 1 less. The nightly patch-up mends 1 HP more.', 'Building, fitting and repairing take no watch.']],
  mast: ['Radio mast', 'sound', [8, 18], ['Read signals 1 move further away.', 'One more signal on the radio at any time, and teams can go 2 moves further.']],
  engine: ['Engines', 'fuel', [10, 20], ['The first move each day burns no fuel.', 'The first three moves each day burn no fuel.']],
  guns: ['Deck guns', 'cannon', [10, 20], ['Hunters and raiders who jump you come with 1 machine fewer.', '2 machines fewer.']],
  brig: ['Cells', 'near', [6, 14], ['Holds 3 captives.', 'Holds 4, and each night counts for more when you ask them to join.']],
};
export const lvl = (c, k) => c.up?.[k] || 0, bayMax = c => 7 + 2 * lvl(c, 'bay'), crewMax = c => 8 + 2 * lvl(c, 'bunks'), brigMax = c => 2 + lvl(c, 'brig'), fed = c => [5, 7, 10][lvl(c, 'bunks')];
export const upCost = (c, k) => UPGRADES[k][2][lvl(c, k)] ?? null;
export function upgradeTender(c, k) {
  const n = upCost(c, k); if (n == null || c.salvage < n || !spend(c)) return null; c.salvage -= n; (c.up ??= {})[k] = lvl(c, k) + 1; spot(c);
  log(c, `The Tender gets ${['', 'new', 'better'][lvl(c, k)]} ${UPGRADES[k][0].toLowerCase()}.`); return `${UPGRADES[k][0]}, level ${lvl(c, k)}. ${UPGRADES[k][3][lvl(c, k) - 1]}`;
}
// ---------- what turns up in the wreckage ----------
// Weapons are named by the machine they came off ('magpie:0'); parts by one of these. A machine takes two parts, and never two the same.
// The workshop can build the basic ones, and each of those costs the machine something. The rest only come out of wreckage.
export const GEAR = {
  plated: ['Plated legs', 'Legs +2 HP, arms −1.'], stripped: ['Stripped plating', '+1 tile per AP, frame −2 HP.'], slabs: ['Slab armour', 'Frame +3 HP, −1 tile per AP.'],
  gyros: ['Gyros', 'No long-range penalty, legs −1 HP.'], crash: ['Crash seat', 'No scar or extra strain when shot down, frame −1 HP.'],
  sheath: ['Rough shielding', 'A steel plate on every part. It blocks 1 damage, then breaks. First move each turn goes 1 tile shorter.'], ward: ['Shield plating', 'A steel plate on every part. It blocks 1 damage, then breaks.'], aegis: ['Heavy shielding', 'A steel plate on every part. It blocks 2 from the first hit and 1 from the next, then breaks. First move each turn goes 1 tile shorter.'],
  plate: ['Bolt-on plate', 'Frame +2 HP.'], braces: ['Arm braces', 'Arms +2 HP.'], greaves: ['Leg guards', 'Legs +2 HP.'], scope: ['Long scope', 'No long-range penalty.'],
  servos: ['Climbing servos', 'Climbing and rubble cost no extra movement.'], seals: ['Fire seals', 'Cannot be set burning or leaking.'], shunt: ['Surge shunt', 'Cannot be shocked or staggered.'], tracker: ['Motion tracker', 'Overwatch and opportunity attacks are one step easier.'],
};
export const BASIC = ['plated', 'stripped', 'slabs', 'gyros', 'crash', 'sheath'], BUILD = 4, BOLTS = 2; const FOUND = Object.keys(GEAR).filter(k => !BASIC.includes(k));
// Whose machines the found ones come off. The Choir wears whatever it has walked over, so it can drop any of them.
export const HOUSE = { tidewall: ['greaves', 'tracker', 'ward'], marrow: ['servos', 'braces'], cordite: ['plate', 'seals', 'aegis'], lodestar: ['scope', 'shunt'] }, madeBy = foe => HOUSE[foe] || FOUND;
const GIVES = { gyros: 'gyros', scope: 'gyros', servos: 'saltlegs', seals: 'sealed', shunt: 'shunt', tracker: 'watchful' }, PACE = { stripped: 1, slabs: -1 };
// Plates take their value off every hit and lose 1 each time. What they have lost (h.chips) stays lost until the machine is repaired.
const CLAD = { sheath: 1, ward: 1, aegis: 2 }, LAG = { sheath: 1, aegis: 1 }; export const cladding = h => sum(h.gear.map(v => CLAD[v] || 0)), plates = h => Object.fromEntries(R.PARTS.map(p => [p, Math.max(0, cladding(h) - (h.chips?.[p] || 0))])), chipped = h => { const n = cladding(h); return n ? sum(R.PARTS.map(p => Math.min(n, h.chips?.[p] || 0))) : 0; };
// Worn plating is stuck fast: it has to be repaired before it can come off.
export const stuck = (h, v) => !!CLAD[v] && chipped(h) > 0;
const ARMS = ['la', 'ra'], LEGS = ['ll', 'rl'], BULK = { plated: [[LEGS, 2], [ARMS, -1]], stripped: [[['f'], -2]], slabs: [[['f'], 3]], gyros: [[LEGS, -1]], crash: [[['f'], -1]], plate: [[['f'], 2]], braces: [[ARMS, 2]], greaves: [[LEGS, 2]] };
export const RACK = 8, rackMax = c => RACK + 2 * boost(c, 'quartermaster'), buildCost = c => BUILD - boost(c, 'mechanic'), itemName = q => q.k === 'gun' ? R.gun(q.v).name : GEAR[q.v][0], armsOf = h => R.fit(h.type, h.guns);
// Slab armour would leave the slowest machines unable to move.
export const canFit = (h, v) => !h.gear.includes(v) && !((v === 'slabs' || LAG[v]) && R.HUSKS[h.type].move < 2);
// Where this could go on that machine: a weapon's number, 'gear' for a free part slot, or 'g0' and 'g1' to swap out what is there.
export const slots = (h, q) => q.k === 'gear' ? (!canFit(h, q.v) ? [] : h.gear.length < BOLTS ? ['gear'] : h.gear.map((_, i) => 'g' + i).filter((_, i) => !stuck(h, h.gear[i]))) : R.HUSKS[h.type].weapons.map((w, i) => i).filter(i => R.takes(h.type, i, q.v) && (h.guns?.[i] || h.type + ':' + i) !== q.v);
const stow = (c, q) => { if (c.rack.length < rackMax(c)) { c.rack.push({ id: 'i' + c.next++, ...q }); return true; } c.salvage += 2; return false; };
const free = c => lvl(c, 'shop') > 1;         // a full workshop does small jobs while the crew does something else
export function install(c, id, item, slot) {
  const h = c.husks.find(z => z.id === id), q = c.rack.find(z => z.id === item); if (!h || !q || h.out || !works(h)) return null; const s = slots(h, q), at = s.find(z => String(z) === String(slot)) ?? (slot == null ? s[0] : null); if (at == null || !workshop(c)) return null;
  c.rack = c.rack.filter(z => z !== q); const was = huskMax(c, h); if (at === 'gear') h.gear = [...h.gear, q.v]; else if (q.k === 'gear') { const i = +at[1]; stow(c, { k: 'gear', v: h.gear[i] }); h.gear = h.gear.map((v, n) => n === i ? q.v : v); } else { if (h.guns?.[at]) stow(c, { k: 'gun', v: h.guns[at] }); h.guns = { ...h.guns, [at]: q.v }; }
  grown(c, h, was); return `${title(h)} now carries the ${itemName(q).toLowerCase()}.`;
}
export function strip(c, id, slot) {         // back to what it left the yard with
  const h = c.husks.find(z => z.id === id), g = /^g\d$/.test(slot) ? +slot[1] : -1, v = h && !h.out && (g < 0 ? h.guns?.[slot] : h.gear[g]); if (!v || c.contact || c.rack.length >= rackMax(c) || (g >= 0 && stuck(h, v))) return null; const was = huskMax(c, h), q = { k: g < 0 ? 'gun' : 'gear', v };
  stow(c, q); if (g >= 0) h.gear = h.gear.filter((_, i) => i !== g); else { const { [slot]: _, ...rest } = h.guns; h.guns = rest; } grown(c, h, was); return `The ${itemName(q).toLowerCase()} goes back on the rack.`;
}
export function build(c, id, v) {            // made to measure in the workshop, and bolted straight on
  const h = c.husks.find(z => z.id === id); if (!h || !BASIC.includes(v) || !works(h) || h.out || h.gear.length >= BOLTS || !canFit(h, v) || c.salvage < buildCost(c) || !workshop(c)) return null;
  c.salvage -= buildCost(c); const was = huskMax(c, h); h.gear = [...h.gear, v]; grown(c, h, was); return `${title(h)} now has ${/s$|armour$|plating$|shielding$/.test(GEAR[v][0]) ? '' : 'a '}${GEAR[v][0].toLowerCase()}.`;
}
export function sellItem(c, id) { const q = c.rack.find(z => z.id === id); if (!q || c.contact) return null; c.rack = c.rack.filter(z => z !== q); c.salvage += 2; return `The ${itemName(q).toLowerCase()} is melted down for 2 salvage.`; }
const grown = (c, h, was) => { const now = huskMax(c, h); for (const p of R.PARTS) if (h.hp[p]) h.hp[p] = clamp(h.hp[p] + now[p] - was[p], 1, now[p]); };
// Every machine left on the field has a chance of giving something up: better odds on harder missions, and a hunter's own weapon always survives.
function drops(c, foe, downed, d, sure) {
  const got = []; for (const u of downed) { if (got.length > 2) break; const l = u.type in R.HUSKS ? R.loot(u.type) : []; if (u.hunter || rng() < .1 + .04 * d) got.push(l.length && (u.hunter || rng() < .6) ? { k: 'gun', v: pick(l) } : { k: 'gear', v: u.clad && rng() < .5 ? 'ward' : pick(madeBy(u.foe || foe)) }); }      // a shielded machine may give up its plating
  if (!got.length && sure) got.push({ k: 'gear', v: pick(madeBy(foe)) });
  return got.map(q => { const from = q.k === 'gun' ? `the ${itemName(q).toLowerCase()} off ${an(R.HUSKS[q.v.split(':')[0]].name)}` : `${/s$/.test(itemName(q)) ? 'a set of' : 'a'} ${itemName(q).toLowerCase()}`; return stow(c, q) ? { ...q, t: `Your crew cuts loose ${from}. It is on the rack.` } : { ...q, full: 1, t: `Your crew cuts loose ${from}, but the rack is full. 2 salvage instead.` }; });
}
// ---------- how hard a mission is ----------
// Fixed when the mission turns up, and never changed by who you send. d is 1 to 5; it sets how many machines are there and how good they are.
export const LEVELS = ['', 'Skirmish', 'Fight', 'Battle', 'Siege', 'Last word'], COUNT = [0, 3, 4, 6, 7, 9], SUITS = [1, 3, 4, 5, 6, 6];      // SUITS: the squad that has a fair chance
const LESS = { distress: 1, stores: 1 }, count = (d, kind) => Math.max(2, COUNT[d] - (LESS[kind] || 0));
// What each new tide leaves behind.
export const TIDES = {
  fog: ['Fog tide', 'Scouts only read signals 1 move away, but hunters gain less ground each night.'], iron: ['Iron tide', 'Half as much salvage again from every fight, and new missions are a step harder.'],
  dry: ['Dry tide', 'Fuel costs double, but everyone else is short too: new missions are a step easier.'], slack: ['Long slack', 'The sea stays away 4 days longer. Your enemies use the time.'],
  song: ['Song tide', 'The Choir has spread across the Pan, and everyone else is weaker for it.'],
};
export const PLACES = { salt: 'Open salt', wreck: 'Wreck field', depot: 'Fuel depot', market: 'Drift market', town: 'Town', city: 'City', coral: 'Dead reef', ridge: 'High ground' };
export const STAGES = ['Rumour', 'Tailing', 'Harrying', 'Ambush'];
export const SIGNALS = {
  cache: ['Buried cache', 'Nobody has claimed it. No fight expected.'], hull: ['Fresh hull', 'A new wreck, with someone else already cutting into it. Hold the ground to keep it.'],
  stores: ['Supply dump', 'Their fuel, lightly guarded. Blow it up and get out: they grow weaker, and their hunters lose your trail.'],
  convoy: ['Fuel convoy', 'Tanks on the move, under guard. Beat the guard and the fuel is yours.'], distress: ['Distress call', 'A lone pilot, trapped in a wreck. Dig them out.'], rescue: ['Prison march', 'They are moving one of yours, in a cage.'],
  war: ['Territory dispute', 'Two sides are fighting over this ground.'],
};
const VOICES = ['Treble', 'Alto', 'Tenor', 'Bass', 'Descant'];

// ---------- a new company ----------
// Every pilot knows one weight of machine and one kind of weapon best. A captured pilot knows what they were driving.
export const trade = p => { const h = HUSK(p.type); return { cls: p.cls || (h ? pick(h.cls) : pick(Object.keys(R.CLASS))), arm: p.arm || (h ? h.weapons[0].cls : pick(Object.keys(R.ARMS))) }; }, HUSK = t => t && R.HUSKS[t];
const pilot = (c, p, habit, xp = 0) => ({ id: 'p' + c.next++, name: p.name, ...who(p), ...trade(p), habit, xp, skills: [], offer: null, strain: 0, scar: null, partner: null, venge: null, sorties: 0, kills: 0, away: null });
const husk = (c, type, wear = 0) => { const h = { id: 'h' + c.next++, type, wear, hp: null, pilot: null, kills: 0, sorties: 0, nick: null, quirk: null, guns: {}, gear: [], out: null }; h.hp = { ...huskMax(c, h) }; return h; };
export function newCampaign(old) {           // old: a retired company, one of whose crew signs on again
  const c = { v: 1, cast: R.CAST, day: 1, watch: DAY, split: 1, up: {}, rack: [], teams: [], tide: 1, left: TIDE, fuel: 8, salvage: 10, note: 0, next: 1, x: 0, y: 0, moved: 0, fought: 0, pilots: [], husks: [], brig: [], graves: [], bonds: {},
    power: {}, foes: {}, chart: [], signals: [], report: null, contact: null, last: null };
  const mate = old?.staff?.length ? pick(old.staff) : null, gone = [...(old?.staff || []), ...(old?.graves || [])].map(p => p.name || p);
  const crew = R.hire(rng, mate?.name, gone), rigs = R.deal(rng, crew);
  for (const [i, who] of crew.entries()) { const [id, , name, habit, cls, arm] = R.HANDS.find(r => r[0] === who), p = pilot(c, { name, ...known(id), cls, arm }, habit), h = husk(c, rigs[i]); h.pilot = p.id; c.pilots.push(p); c.husks.push(h); }
  for (const f of FACTIONS) enlist(c, f);
  c.chart = lay(rng).chart; const home = c.chart.find(q => q.name === 'Fathom'), at = pick(c.chart.filter(q => far(q, home) === 2 && q.kind === 'salt')) || pick(c.chart.filter(q => far(q, home) === 2)); c.x = at.x; c.y = at.y;
  c.signals.push(signal(c, 'cache'), signal(c, 'hull')); upgrade(c); roam(c); log(c, 'The Tender rolls out onto the salt with five pilots aboard.');
  if (mate) { const e = mate; c.staff.push({ id: 'p' + c.next++, name: e.name, ...who(e), post: e.post }); faces(c); log(c, `${e.name}, once of ${old.name}, signs on as ${POSTS[e.post][0].toLowerCase()}.`); }
  return c;
}
function enlist(c, f) { c.power[f] = 1; c.foes[f] = R.regulars(f).map(u => ({ id: u.id, name: u.pilot, ...(u.mask == null ? known(u.id) : { mask: u.mask }), type: u.type, foe: f, rival: null })); }
export const log = (c, t) => { c.log.push([c.day, t]); if (c.log.length > 150) c.log.splice(1, 1); };
export function upgrade(c) {                 // companies saved by an older version pick up whatever has been added since
  if (!c.split) { c.split = 1; c.watch += HALF; }      // days used to be three watches long
  c.up ??= {}; c.rack ??= []; c.teams ??= []; for (const h of c.husks) { h.guns ??= {}; h.out ??= null; if (!Array.isArray(h.gear)) { h.gear = [h.mod, h.gear].filter(Boolean); delete h.mod; } }      // a refit and a part used to be two different things: both stay on
  if (c.cast !== R.CAST) { const was = c.cast; c.cast = R.CAST; c.rack.push(...R.recast(c, was).map(v => ({ id: 'i' + c.next++, k: 'gun', v }))); for (const h of c.husks) if (R.HUSKS[h.type].grid) { const m = huskMax(c, h); for (const p of R.PARTS) h.hp[p] = h.hp[p] > 0 ? m[p] : 0; } }
  c.coat ??= [...COAT]; c.rep ??= {}; for (const f of LIVING) c.rep[f] ??= 0; c.staff ??= []; c.log ??= []; c.wx ??= null; c.wins ??= 0; c.name ??= `The ${c.chart.find(q => q.kind === 'salt')?.name.replace(/^The /, '') || 'Salt'} Company`; for (const h of c.husks) { h.sorties ??= 0; h.nick ??= null; h.quirk ??= null; }
  if (c.chart.length < 100) {                // the Pan used to be thirty places: that country is now the middle of a much larger one
    const { chart, dx, dy } = lay(rng, c.chart); c.chart = chart; c.x += dx; c.y += dy; for (const q of [...c.signals, ...c.graves, ...(c.contact ? [c.contact] : []), ...(c.course ? [c.course] : [])]) if (q.x != null) { q.x += dx; q.y += dy; }
    c.path = (c.path || []).map(([x, y]) => [x + dx, y + dy]); if (c.wx === 'song') for (const q of c.chart) if (!SETTLED[q.kind] && rng() < .24) q.owner = 'choir'; log(c, 'The haze lifts, and the Pan turns out to be far bigger than the chart.');
  }
  for (const p of c.pilots) if (!p.cls) { const r = R.HANDS.find(z => z[2] === p.name); Object.assign(p, trade(r ? { cls: r[4], arm: r[5] } : { type: c.husks.find(h => h.pilot === p.id)?.type })); }
  if (!c.patrols && c.foes.choir) roam(c);
  if (!c.foes.lodestar) {                    // House Lodestar came later: they take the free country in the south-east, and the town nearest its middle
    enlist(c, 'lodestar'); for (const q of c.chart) if (!q.home && !SETTLED[q.kind] && q.x > 12 && q.y > 16) { q.home = 'lodestar'; q.owner ??= 'lodestar'; }
    const q = c.chart.filter(z => z.kind === 'town' && !z.home).sort((a, b) => far(a, { x: 19, y: 18 }) - far(b, { x: 19, y: 18 }))[0]; if (q) { Object.assign(q, { kind: 'city', home: 'lodestar', owner: 'lodestar' }); log(c, `Black and gold machines are seen in the south-east. House Lodestar has taken ${q.name}.`); }
  }
  if (!c.foes.choir) { enlist(c, 'choir'); for (const q of c.chart) if (q.kind === 'coral') q.owner = 'choir'; } for (const q of c.signals) if (q.d == null || q.why == null) grade_(c, q); faces(c); return c;
}
// Anyone still without a portrait gets one. Named people get their own back.
const crowd = c => [...c.pilots, ...c.staff, ...c.brig, ...c.graves, ...people(c).filter(e => e.foe !== 'choir' && e.mask == null)];
function faces(c) {
  const cast = Object.fromEntries([...R.HANDS.map(r => [r[2], r[0]]), ...LIVING.flatMap(f => R.regulars(f).filter(u => u.mask == null).map(u => [u.pilot, u.id]))]), all = crowd(c), used = new Set(all.map(p => p.face).filter(n => n != null));
  for (const p of all) if (p.face == null && cast[p.name]) { Object.assign(p, known(cast[p.name])); used.add(p.face); }
  for (const p of all) if (p.face == null) { Object.assign(p, who(stranger(used, new Set(), rng, p.foe))); used.add(p.face); }
  // The Authority and the Lodestars have portraits of their own now. Whoever still serves them changes picture, and keeps their name.
  const HELM = { 15: 40, 20: 41, 32: 43, 38: 42 }, jin = c.foes.lodestar?.find(e => e.id === 'jin'); if (jin) { if (jin.name === 'Jin Lodestar') Object.assign(jin, { name: 'Imani Lodestar', ...known('imani') }); }
  for (const f of ['tidewall', 'lodestar']) for (const e of c.foes[f] || []) {
    if (e.mask != null) { if (f === 'lodestar') e.mask = HELM[e.mask] ?? e.mask; continue; } if (kept(f).includes(e.face)) continue;
    const q = cast[e.name] ? known(cast[e.name]) : null; let n = null; for (let i = 0; !q && i < 40 && (!n || (e.g && n.g !== e.g)); i++) n = stranger(used, new Set(), rng, f); Object.assign(e, q || who(n)); used.add(e.face);
    if (f === 'lodestar' && !/Lodestar$/.test(e.name)) e.name = `${e.name.split(' ')[0]} Lodestar`;
  }
  for (const e of c.foes.choir) if (e.echo && e.face == null) Object.assign(e, who(c.graves.find(g => g.echo === e.echo) || {}));
}
// ---------- questions ----------
export const place = (c, x, y) => x >= 0 && y >= 0 && x < WW && y < WH ? c.chart[y * WW + x] : undefined;
export const here = c => place(c, c.x, c.y);
export const far = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const rank = p => RANK_XP.filter(n => p.xp >= n).length - 1;
export const shaken = p => p.scar !== 'stubborn' && p.strain >= (p.scar === 'burned' ? 5 : 7);
export const pilotOf = (c, h) => c.pilots.find(p => p.id === h.pilot);
export const alivePilots = c => c.pilots.filter(p => !p.away);
export const works = h => h.hp.f > 0;
export const ready = c => c.husks.filter(h => works(h) && !h.out && pilotOf(c, h) && !pilotOf(c, h).away);
export const people = c => FACTIONS.flatMap(f => c.foes[f]);
export const rivals = c => people(c).filter(e => e.rival);
export const stage = e => Math.min(3, Math.floor(e.rival.trail / 3));
export const captives = (c, q) => c.pilots.filter(p => p.away === 'held' && p.by === q.foe && q.who?.includes(p.id));
export const signalsHere = c => c.signals.filter(q => q.x === c.x && q.y === c.y);
export function huskMax(c, h) {
  const m = { ...R.HUSKS[h.type].hp }, add = (ps, n) => ps.forEach(p => { m[p] = Math.max(1, m[p] + n); }), p = c && h.pilot && pilotOf(c, h);
  for (const v of h.gear) for (const [ps, n] of BULK[v] || []) add(ps, n);
  if (h.quirk === 'diehard' || h.quirk === 'loose') add(['ll', 'rl'], -1); else if (h.quirk === 'thick') { add(['f'], 2); add(['la', 'ra'], -1); } else if (h.quirk) add(['f'], -1);
  add(['f'], -h.wear + (p?.scar === 'burned' ? 1 : 0)); return m;
}
const missing = (c, h) => { const m = huskMax(c, h); return sum(R.PARTS.map(p => Math.max(0, m[p] - h.hp[p]))) + chipped(h); };
export const repairCost = (c, h) => { const n = missing(c, h); return !n ? 0 : Math.max(1, (works(h) ? Math.ceil(n / 5) + R.PARTS.filter(p => !h.hp[p]).length : 7) - (lvl(c, 'shop') ? 1 : 0)); };
const trim = (c, h) => { const m = huskMax(c, h); for (const p of R.PARTS) h.hp[p] = Math.min(h.hp[p], m[p]); };

// ---------- the chart ----------
function signal(c, kind, more = {}) {
  const spots = c.chart.filter(q => !SETTLED[q.kind] && far(q, c) > 0 && far(q, c) < 4 && !c.signals.some(s => s.x === q.x && s.y === q.y)), q = pick(spots.filter(z => far(z, c) < 3).length && kind !== 'rescue' ? spots.filter(z => far(z, c) < 3) : spots);
  let foe = q.owner || (rng() < .5 ? 'choir' : pick(LIVING)); if (foe === 'choir' && (kind === 'convoy' || kind === 'stores' || c.day < 3)) foe = pick(LIVING);
  return grade_(c, { id: 's' + c.next++, kind, x: q.x, y: q.y, foe, days: 2 + rnd(3), seen: false, n: 0, with: null, ...more });
}
// Harder missions turn up as the company makes a name for itself, but easy ones never stop. A company that keeps losing hears of more of those.
const GUARD = ['', 'Lightly guarded.', 'An ordinary guard.', 'Well guarded: your name is getting around.', 'Heavily guarded: they have heard of you.', 'They have sent everyone. They know who you are.'];
function grade_(c, q) {
  if (q.kind === 'cache') { q.d = 0; q.n = 0; return q; } const top = (c.slump || 0) > 1 || c.day < 3 ? 2 : clamp(2 + Math.floor(c.note / 4), 2, Math.min(5, 2 + c.tide));
  const F = R.FOES[q.foe].name, strong = c.power[q.foe] > 2, sore = standing(c, q.foe) === 0, push = (c.wx === 'iron') - (c.wx === 'dry') + (c.day > 2 && (strong || sore) ? 1 : 0);
  if (q.d == null && q.kind === 'war') q.d = clamp(3 + rnd(2) + (c.tide > 2 ? 1 : 0) - ((c.slump || 0) > 1 ? 1 : 0), 2, 5);
  else if (q.d == null) {
    const n = 1 + rnd(top); q.d = clamp(n + push, 1, q.kind === 'rescue' ? 2 + (c.tide > 2) : 5);
    q.why = [GUARD[Math.min(n, q.d)], ...(q.d > n ? [c.day > 2 && strong && `${F} is strong, which makes it a step harder.`, c.day > 2 && !strong && sore && `${F} counts you an enemy, which makes it a step harder.`, c.wx === 'iron' && 'The iron tide makes it a step harder.'] : q.d < n && c.wx === 'dry' ? ['The dry tide makes it a step easier.'] : [])].filter(Boolean).join(' ');
  }
  q.why ??= q.kind === 'war' ? 'Two sides have brought everything they can spare.' : GUARD[q.d]; q.n = count(q.d, q.kind); return q;
}
// Everyone a faction holds is marched together, so one rescue can bring them all back.
function word(c, days) {
  const out = []; for (const f of FACTIONS) { const who = c.pilots.filter(p => p.away === 'held' && p.by === f && !c.signals.some(q => q.who?.includes(p.id))).map(p => p.id); if (who.length) { const q = signal(c, 'rescue', { who, foe: f, days }); c.signals.push(q); out.push(q); } }
  return out;
}
export const ransomCost = (c, q) => q.foe === 'choir' ? 0 : captives(c, q).length * 5;
export function ransom(c, id) {               // buy your own back
  const q = c.signals.find(s => s.id === id), n = q && ransomCost(c, q); if (!n || q.x !== c.x || q.y !== c.y || c.salvage < n || c.contact) return null;
  c.salvage -= n; const got = captives(c, q); for (const p of got) { p.away = null; tire(p, 1); } c.signals = c.signals.filter(s => s !== q); seat(c); return `${got.map(p => p.name).join(' and ')} walk${got.length > 1 ? '' : 's'} back across the line.`;
}
// A new face for somebody we have only known by a callsign. The dead lend out theirs last.
const someone = (c, foe) => { const all = crowd(c); let f = new Set(all.map(p => p.face)); if (kept(foe).every(i => f.has(i))) f = new Set(all.filter(p => !c.graves.includes(p)).map(p => p.face)); return stranger(f, new Set(all.map(p => p.name)), rng, foe); };
// The helmet comes off: a callsign becomes a person.
const unmask = (c, e) => { if (e.mask == null || e.foe === 'choir') return false; Object.assign(e, someone(c, e.foe)); delete e.mask; return true; };

const SHOD = [0, 0, 0, 0, 2, 3];              // how many of them come shielded, by difficulty. On the hardest, whoever leads has 2 armour
// Who turns up: the faction's own people, still carrying whatever happened last time.
function muster(c, foe, n, must, d = 2) {       // d: how hard the mission is, 1 to 5
  const all = c.foes[foe], types = Object.keys(R.HUSKS).filter(t => R.HUSKS[t].sheet === foe);
  const worn = () => new Set(all.map(e => e.mask)), named = () => new Set(all.map(e => e.name));
  while (all.length < Math.max(5, n) || (foe !== 'choir' && all.filter(e => e.mask != null).length < 4)) all.push({ id: 'e' + c.next++, ...(foe === 'choir' ? { name: `${pick(VOICES)} ${2 + rnd(97)}`, mask: helmet(foe, worn(), rng) } : trooper(foe, worn(), named(), rng)), type: pick(types), foe, rival: null });
  const out = must ? [must] : [], pool = all.filter(e => e !== must && !(must && e.rival)); while (out.length < n && pool.length) out.push(!out.length ? pool.shift() : take(pool));
  const tough = Math.max(0, d - 2);
  const old = foe === 'choir' ? 0 : Math.max(0, d - 2);        // on the harder ones, some of them have habits of their own
  const clad = i => i < SHOD[d] ? { clad: R.coat(d > 4 && !i ? 2 : 1) } : {};
  return out.map((e, i) => {
    const v = e.rival, max = { ...R.HUSKS[e.type].hp }; max.f += Math.min(tough, 2) + (v ? v.level : 0);
    if (v?.scar) max[v.scar] = Math.max(1, max[v.scar] - 2);
    const q = { id: e.id, pilot: e.name, ...who(e), type: e.type, habit: e.habit || (i < old ? pick(Object.keys(R.HABITS)) : null), max, ...clad(i), knows: v?.knows || [], grudge: v?.target || null }; return e.mask == null ? R.expert(q) : q;
  });
}
// The Choir walks. Patrols drift about the Pan, a step or two a night, and turn toward gunfire. A loud fight within EAR of one brings it in.
export const EAR = 2; const PATROLS = 11;
export const patrols = c => (c.patrols || []).filter(p => far(p, c) <= (c.wx === 'fog' ? 2 : 4));       // the ones you can hear from here
export const prowl = (c, at = c) => (c.patrols || []).filter(p => far(p, at) <= EAR).sort((a, b) => far(a, at) - far(b, at))[0] || null;
function roam(c) {
  const all = c.patrols ??= [], free = q => !SETTLED[q.kind] && !all.some(p => p.x === q.x && p.y === q.y), was = prowl(c);
  for (const p of all) {
    const near = far(p, c), heard = c.fought && near <= 4 && near > 0 && rng() < .5, o = c.chart.filter(q => far(q, p) > 0 && far(q, p) <= 1 && free(q)), best = Math.min(...o.map(q => far(q, c))), q = pick(heard ? o.filter(z => far(z, c) === best) : o); if (q) { p.x = q.x; p.y = q.y; }
  }
  const n = c.wx === 'song' ? 18 : PATROLS; if (all.length > n) all.splice(0, 1); else for (let i = all.length ? 1 : n; i > 0 && all.length < n; i--) { const q = pick(c.chart.filter(z => far(z, c) > 3 && free(z) && (z.owner === 'choir' || !z.owner || rng() < .3))); if (q) all.push({ x: q.x, y: q.y }); }
  return !was && c.fought ? prowl(c) : null;
}
// The war goes on without you. Some nights a family raids another for what it has, the Authority leans on a family (and now and then gets
// pushed back), or the Choir walks over somebody. The ground changes hands until the tide, and a fight on open salt leaves a wreck.
const KIN = LIVING.filter(f => R.FOES[f].of === 'family');
export function war(c) {
  if (c.day < 2 || rng() > .4) return null; const n = rng(), a = pick(KIN), others = KIN.filter(f => f !== a);
  const [win, lose] = n < .45 ? [a, pick(others)] : n < .75 ? ['tidewall', a] : n < .87 ? [a, 'tidewall'] : ['choir', pick(LIVING)];
  const l = c.chart.filter(q => q.owner === lose && !SETTLED[q.kind] && far(q, c) && !c.signals.some(z => z.x === q.x && z.y === q.y)), edge = l.filter(q => c.chart.some(z => z.owner === win && far(z, q) === 1)), q = pick(edge.length ? edge : l); if (!q) return null;
  q.owner = win; const left = win !== 'choir' && q.kind === 'salt'; if (left) q.kind = 'wreck'; shift(c, win, 1); shift(c, lose, -1);
  return { win, lose, x: q.x, y: q.y, t: tale(win, lose, q.name) + (left ? ' There is a wreck left to pick over.' : '') };
}
const tale = (win, lose, at) => { const q = { name: at }, W = R.FOES[win].name, L = R.FOES[lose].name; return win === 'choir' ? `The Choir walks through ${q.name}. ${L} pulls out, and nobody can say why it wanted the place.`
    : win === 'tidewall' ? pick([`The Authority drives ${L} off ${q.name} and calls it an inspection.`, `The Authority fines ${L} for ${q.name}, then takes it anyway.`])
    : lose === 'tidewall' ? `${W} throws an Authority garrison out of ${q.name}. There will be an answer.` : pick([`${W} raids ${L} at ${q.name} and keeps the ground.`, `${W} and ${L} fight over ${q.name}. ${W} is still there in the morning.`]); };
// ---------- standing ----------
// c.rep: what each faction thinks of you, -10 to 10. Nobody can talk to the Choir, so it thinks nothing. Grudges and favours both fade.
export const STANDING = ['Enemy', 'Unwelcome', 'Stranger', 'Welcome', 'Friend'], BANDS = [-6, -3, 3, 6];
export const PERKS = ['Their missions are a step harder, and they charge half as much again.', 'Their markets charge a quarter more.', 'They have no opinion of you yet.', 'Cheaper markets, and no tolls on their roads.', 'Much cheaper markets. Their hunters stand down, their raiders leave your cargo alone, and they will answer if you call for help with nobody spare.'];
// c.power: how much each of them can put in the field, 0 to 4. The war moves it at night, and so do you.
export const STRENGTH = ['Broken', 'Weak', 'Steady', 'Strong', 'Dominant'];
// Who meets you when the sea comes back. Friends stand with you, sworn enemies come along to make it worse, and hunters from anywhere else turn up among the rest.
export function landfall(c) {
  const friends = LIVING.filter(f => standing(c, f) === 4), rest = LIVING.filter(f => !friends.includes(f)), top = l => l.reduce((a, b) => c.power[b] > c.power[a] ? b : a), foe = top(rest.length ? rest : LIVING), sworn = rest.filter(f => f !== foe && standing(c, f) === 0);
  const d = clamp(1 + c.tide - ((c.slump || 0) > 1 ? 1 : 0), 1, 5), sore = sworn.length ? top(sworn) : null, hunters = rivals(c).filter(e => !e.echo && !(e.rival.sated > 0) && e.foe !== foe && e.foe !== sore && !friends.includes(e.foe)).sort((a, b) => b.rival.trail - a.rival.trail).slice(0, Math.min(2, COUNT[d] - 2));
  return { foe, d, sore, hunters, friends: friends.filter(f => f !== foe).slice(0, 2), n: COUNT[d] + (sore ? 2 : 0) };
}
function tide(c) {
  const { foe, d, sore, hunters, friends } = landfall(c), name = f => R.FOES[f].name, best = f => rivals(c).filter(e => e.foe === f && !e.echo).sort((a, b) => b.rival.level - a.rival.level || b.rival.trail - a.rival.trail)[0], from = f => u => ({ ...u, foe: f });
  const sworn = sore ? (e => e ? muster(c, sore, 2, e, d) : squadOf(c, sore, 2))(best(sore)).map(from(sore)) : [], guests = [...hunters.map(e => from(e.foe)(muster(c, e.foe, 1, e, d)[0])), ...sworn];
  const allies = friends.flatMap(f => squadOf(c, f, friends.length > 1 ? 1 : 2).map(u => ({ ...u, foe: f, lent: true })));
  contact(c, 'tide', foe, COUNT[d] - hunters.length, { map: 2, first: 0, d, lead: best(foe)?.id, ...(guests.length ? { guests } : {}), ...(allies.length ? { allies } : {}),
    why: [standing(c, foe) === 4 ? `Everyone is your friend, and ${name(foe)} still needs somewhere to stand.` : `${name(foe)} is the strongest side that is not your friend, and every tide more of them come.`, sore && `${name(sore)} hates you enough to come too.`, hunters.length && `${names(hunters.map(e => e.name))} followed you here.`].filter(Boolean).join(' ') });
}
export const FACTIONS_LIVING = LIVING, repOf = (c, f) => c.rep?.[f] || 0;
export const standing = (c, f) => { const n = repOf(c, f); return !LIVING.includes(f) ? 2 : n <= BANDS[0] ? 0 : n <= BANDS[1] ? 1 : n < BANDS[2] ? 2 : n < BANDS[3] ? 3 : 4; };
function swing(c, f, n, out) {
  if (!LIVING.includes(f) || !n) return ''; const was = standing(c, f), a = repOf(c, f); c.rep[f] = clamp(a + n, -10, 10); const d = c.rep[f] - a, now = standing(c, f);
  if (d && out) { const o = out.rep.find(z => z.f === f); if (o) o.n += d; else out.rep.push({ f, n: d }); }
  if (now === was) return ''; const t = `${R.FOES[f].name} now counts you as ${['an enemy', 'unwelcome', 'a stranger', 'welcome', 'a friend'][now]}.`; log(c, t); return t;
}
// ---------- territory disputes ----------
// A dispute is a signal of kind 'war': foe came for the ground, vs is holding it. You can pick over the edges, take a side, or take on both.
export const PICKS = 3, WARS = 2, wars = c => c.signals.filter(q => q.kind === 'war');
export const risk = (c, q) => clamp(20 + 20 * (q.picks || 0) - (stormy(c) ? 10 : 0), 10, 90);
function dispute(c) {
  if (c.day < 2 || wars(c).length >= WARS || (c.warred && rng() > .4)) return null;
  const l = c.chart.filter(q => !SETTLED[q.kind] && q.kind !== 'depot' && q.kind !== 'market' && far(q, c) > 0 && far(q, c) < 5 && !c.signals.some(z => z.x === q.x && z.y === q.y)), edge = l.filter(q => c.chart.some(z => z.owner && z.owner !== q.owner && far(z, q) === 1)), q = pick(edge.length && rng() < .7 ? edge : l); if (!q) return null;
  const vs = q.owner || (rng() < .25 ? 'tidewall' : pick(KIN)), foe = vs === 'choir' ? pick(LIVING) : rng() < .18 ? 'choir' : vs === 'tidewall' ? pick(KIN) : rng() < .4 ? 'tidewall' : pick(KIN.filter(f => f !== vs));
  c.warred = 1; const z = grade_(c, { id: 's' + c.next++, kind: 'war', x: q.x, y: q.y, foe, vs, days: 3 + rnd(2), seen: true, n: 0, with: null, picks: 0 }); c.signals.push(z);
  return { t: `${R.FOES[foe].name} and ${R.FOES[vs].name} are fighting over ${q.name}. It will be settled in ${z.days} days, with or without you.` };
}
// Who ends up with it. Winning makes them stronger, losing weaker.
function seize(c, z, win, lose) { const q = place(c, z.x, z.y); q.owner = win; if (q.kind === 'salt') q.kind = 'wreck'; if (win) shift(c, win, 1); if (lose) shift(c, lose, -1); return q; }
function burnOut(c, z) { const a = c.power[z.foe] + 1, b = c.power[z.vs] + 1, win = rng() * (a + b) < a ? z.foe : z.vs, lose = win === z.foe ? z.vs : z.foe, q = seize(c, z, win, lose); return tale(win, lose, q.name); }
const zone = (c, id) => { const z = c.signals.find(s => s.id === id); return z?.kind === 'war' && !z.team && z.x === c.x && z.y === c.y && !c.contact && !c.event ? z : null; };
export const canPick = (c, z) => !z.team && (z.picks || 0) < PICKS && c.watch > 0;
// One trip's worth from the edges of a dispute: the same whether you go yourself or a team does.
function pickings(c, z) {
  const n = 3 + rnd(3), f = rng() < .35 ? 1 + rnd(2) : 0, t = [`${n} salvage`]; c.salvage += n; if (f) { c.fuel += f; t.push(`${f} fuel`); }
  if (rng() < .12 && c.husks.length < bayMax(c)) { const h = husk(c, pick(Object.keys(R.HUSKS).filter(k => [z.foe, z.vs].includes(R.HUSKS[k].sheet) && R.HUSKS[k].sheet !== 'choir')), 1); h.hp = Object.fromEntries(R.PARTS.map(k => [k, 0])); c.husks.push(h); t.push(`a wrecked ${R.HUSKS[h.type].name} to rebuild`); }
  return t;
}
export function salvageWar(c, id) {          // creep in at the edges while they are busy with each other
  const z = zone(c, id); if (!z || !canPick(c, z)) return null; const p = risk(c, z); if (!spend(c)) return null; z.picks++;
  if (rng() * 100 < p) { const foe = z.foe === 'choir' ? z.vs : z.vs === 'choir' ? z.foe : pick([z.foe, z.vs]); contact(c, 'war', foe, 3, { first: 1, war: z.id, d: 2, why: 'Only the nearest of them noticed.' }); return `You have your arms full when somebody looks round. ${R.FOES[foe].name} has seen you.`; }
  const t = pickings(c, z);
  return `Nobody looks round. You drag off ${t.length > 1 ? `${t.slice(0, -1).join(', ')} and ${t.at(-1)}` : t[0]}.${z.picks >= PICKS ? ' That is everything within reach.' : ''}`;
}
// Who is on the ground in a dispute. Beside one of them you face the other at full strength; against both, each has already lost some.
export const warSize = (z, both) => both ? [Math.ceil(COUNT[z.d || 3] / 2) + 1, Math.ceil(COUNT[z.d || 3] / 2)] : [COUNT[z.d || 3] + 1, 0];
export const canJoin = (c, z, f) => !z.team && LIVING.includes(f) && [z.foe, z.vs].includes(f) && standing(c, f) > 0;
export function joinWar(c, id, side) {       // side: one of the two, or 'both' to take on everybody
  const z = zone(c, id), both = side === 'both'; if (!z || !ready(c).length || (!both && !canJoin(c, z, side)) || !spend(c)) return null;
  const foe = both ? (z.foe === 'choir' ? z.vs : z.foe) : side === z.foe ? z.vs : z.foe, other = foe === z.foe ? z.vs : z.foe;
  if (both) { contact(c, 'war', foe, warSize(z, 1)[0], { sig: z.id, war: z.id, d: z.d, why: 'Both of them have already lost machines to each other.', third: squadOf(c, other, warSize(z, 1)[1]).map(u => ({ ...u, foe: other })) }); return `Two sides, too busy to look behind them.`; }
  contact(c, 'war', foe, warSize(z)[0], { sig: z.id, war: z.id, d: z.d, why: z.why, ally: side, allies: squadOf(c, side, 2).map(u => ({ ...u, foe: side, lent: true })) }); return `${R.FOES[side].name} puts two machines under your orders.`;
}
// What everyone makes of it afterwards. sig: you chose this fight; without it, you were caught with your arms full.
function spoils(c, s, q, z, held, win, out) {
  const name = f => R.FOES[f].name, say = t => t && out.won.push(t), at = place(c, q.x, q.y).name;
  if (!q.sig) { if (held) { c.salvage += 4; say('You keep what you came for, and what they dropped: 4 more salvage.'); } say(swing(c, q.foe, -1, out)); return; }
  if (q.third) { const o = q.third[0].foe; for (const f of [q.foe, o]) say(swing(c, f, held ? -2 : -1, out));
    if (held) { c.salvage += 8; seize(c, z, null, o); place(c, q.x, q.y).picked = 1; say(`Both of them are gone, and ${at} is nobody\u2019s. 8 salvage out of the war zone.`); log(c, `The company takes on ${name(q.foe)} and ${name(o)} at once, and clears ${at}.`); } else say(burnOut(c, z)); return; }
  if (win) {
    seize(c, z, q.ally, null); c.salvage += 6; c.fuel += 2; say(`${name(q.ally)} takes ${at}, and pays what it promised: 6 salvage and 2 fuel.`); say(swing(c, q.ally, 3, out)); say(swing(c, q.foe, -2, out)); log(c, `The company fights beside ${name(q.ally)} and takes ${at} from ${name(q.foe)}.`);
    for (const f of LIVING) if (f !== q.ally && f !== q.foe) say(swing(c, f, q.foe === 'choir' ? 1 : R.allied(f, q.foe) && !R.allied(f, q.ally) ? -1 : R.allied(f, q.ally) && !R.allied(f, q.foe) ? 1 : 0, out));      // the rest of the families notice who you side with
  } else { seize(c, z, q.foe, q.ally); const ran = s.over === 'left' && s.round < 4; say(`${name(q.foe)} holds ${at}. ${ran ? `${name(q.ally)} saw you leave early.` : `${name(q.ally)} saw you try.`}`); say(swing(c, q.ally, ran ? -2 : 1, out)); say(swing(c, q.foe, -1, out)); }
}
export const stormy = c => c.storm === c.day;
// What each kind of trouble asks of you.
const aim = (c, k, sig, ally) => k === 'war' ? ally ? 'hold' : 'clear' : k === 'raid' ? 'escort' : k === 'tide' ? 'hold' : k === 'trap' ? 'mark' : sig?.kind === 'hull' ? 'hold' : sig?.kind === 'stores' ? 'sab' : sig?.kind === 'distress' ? 'free' : sig?.kind === 'rescue' && captives(c, sig).length ? 'free' : 'clear';
// Who else might turn up: somebody already on your trail, or more of the same. Never on the first days, nor to a company on its knees.
const NEAR = [0, .2, .35, .5];
// n of a faction's people who are not hunting you and not already spoken for.
function squadOf(c, foe, n, on = () => false) { const all = c.foes[foe], busy = all.filter(z => z.rival || on(z.id)).length; return muster(c, foe, Math.max(all.length, busy + n)).filter(u => !on(u.id) && !all.find(z => z.id === u.id).rival).slice(0, n); }
function company(c, q) {
  if (q.third || q.guests || c.day < 3 || (c.slump || 0) > 1) return null; const kind = q.foe === 'choir', on = id => q.crew.some(u => u.id === id);
  const e = rivals(c).filter(z => (z.foe === 'choir') === kind && !z.rival.sated && stage(z) && !on(z.id) && z.foe !== q.ally).sort((a, b) => b.rival.trail - a.rival.trail)[0], at = 7 + rnd(2);
  const more = (foe, n) => squadOf(c, foe, n, on).map(u => foe === q.foe ? u : { ...u, foe });
  if (e && rng() < NEAR[stage(e)]) return { k: 'hunter', at, who: e.id, units: [{ ...muster(c, e.foe, 1, e)[0], ...(e.foe === q.foe ? {} : { foe: e.foe }) }, ...more(e.foe, 2)] };
  return rng() < .25 ? { k: 'backup', at, units: more(q.foe, 6) } : null;
}
function contact(c, k, foe, n, more = {}) {          // n: how many of them. more.d: how hard
  const at = here(c), sig = more.sig && c.signals.find(q => q.id === more.sig), open = !['wreck', 'coral', 'ridge'].includes(at.kind);
  c.contact = { k, foe, goal: aim(c, k, sig, more.ally), sky: k === 'ambush' || (dark(c) && k !== 'tide') ? 'night' : stormy(c) ? 'storm' : null, x: at.x, y: at.y, map: at.land?.map ?? (['town', 'city'].includes(at.kind) ? 6 : at.kind === 'market' ? pick([4, 6]) : at.kind === 'depot' || (open && sig?.kind === 'stores') ? 7 : (open && sig?.kind === 'convoy') ? 4 : open && sig?.kind === 'distress' ? 5 : at.kind === 'wreck' ? pick([0, 0, 3]) : at.kind === 'coral' ? 1 : at.kind === 'ridge' ? 2 : pick([1, 2, 3])), first: 0, crew: muster(c, foe, n, more.lead && people(c).find(e => e.id === more.lead), more.d), d: 2, ...more };
  c.contact.late = company(c, c.contact);
  if (foe !== 'choir' && !more.third && !more.guests && c.day > 2 && (c.slump || 0) < 2 && prowl(c)) { const all = c.foes.choir, n = all.filter(e => e.rival).length; c.contact.choir = { d: far(prowl(c), c), units: muster(c, 'choir', Math.max(all.length, n + 3)).filter(u => !all.find(e => e.id === u.id).rival).slice(0, 3).map(u => ({ ...u, foe: 'choir' })) }; }
}
// squad: up to six HUSK ids. How many you bring changes nothing about who is waiting. Returns the battle state the board plays.
export function deploy(c, ids) {
  const q = c.contact, at = place(c, q.x, q.y), land = at.land?.map === q.map ? at.land : null;      // the high ground at tide is its own place, whatever was fought over here before
  const rig = h => { const p = pilotOf(c, h), max = huskMax(c, h);
    return { id: p.id, husk: h.id, pilot: p.name, ...who(p), nick: h.nick, type: h.type, habit: p.habit, cls: p.cls, arm: p.arm, hp: { ...h.hp }, max, ...(Object.keys(h.guns || {}).length ? { guns: armsOf(h) } : {}), ...(cladding(h) ? { clad: plates(h) } : {}), lag: sum(h.gear.map(v => LAG[v] || 0)), mv: Math.max(1, R.HUSKS[h.type].move + sum(h.gear.map(v => PACE[v] || 0)) + (h.quirk === 'loose' ? 1 : 0)),
      partner: p.partner, grudge: p.venge, tr: [...p.skills, ...(p.scar ? [p.scar] : []), ...(shaken(p) ? ['shaken'] : []), ...(h.quirk ? [h.quirk] : []), ...h.gear.map(v => GIVES[v]).filter(Boolean), ...(rank(p) === 3 && p.sig ? [p.sig] : [])] }; };
  const squad = ids.slice(0, SQUAD).map(id => rig(c.husks.find(h => h.id === id)));
  const spare = (q.late || q.choir) && c.fuel > 0 && ready(c).filter(h => !ids.includes(h.id)).sort((a, b) => b.hp.f - a.hp.f)[0];
  const s = R.fieldBattle({ foe: q.foe, squad, crew: q.crew, map: q.map, first: q.first, ...(land?.tiles ? { tiles: land.tiles.map(r => [...r]), high: land.high.map(r => [...r]) } : {}) });
  const sig = c.signals.find(z => z.id === q.sig), held = sig?.kind === 'rescue' ? captives(c, sig).map(p => ({ id: p.id, name: p.name, ...who(p) })) : [{ id: 'stray', name: 'The caller', mask: 26 }];
  if (q.allies) R.enter(s, q.allies, 0, 4, 11, 0);
  for (const u of q.guests || []) R.enter(s, [u], R.allied(u.foe, q.foe) ? 1 : 3, 0, 5, 1);      // the families fight side by side; anyone else fights everybody
  if (q.third) R.enter(s, q.third, q.third[0].foe === 'choir' ? 2 : 3, 0, 5, 1);
  R.setGoal(s, q.goal, { who: q.goal === 'free' ? held : q.crew[0].id, stray: sig?.kind === 'distress', driver: 'Hauler crew' });
  if (q.late) {
    const n = 3, { units, ...w } = q.late; s.waves = [{ ...w, units: units.slice(0, n) }, ...(w.k === 'backup' ? [{ ...w, at: w.at + R.NEXT, units: units.slice(3, 3 + n) }] : [])];
  }
  if (q.choir) s.noise = { n: 0, max: R.DIN, units: q.choir.units }; if (spare) s.help = rig(spare); else if (q.late || q.choir) { const f = LIVING.find(z => standing(c, z) === 4 && z !== q.foe && z !== q.ally && !q.allies?.some(u => u.foe === z)), v = f && squadOf(c, f, 1)[0]; if (v) s.help = { ...v, foe: f, lent: true }; }
  s.sky = q.sky || null; s.k = q.k; return s;
}

export function backOff(c) { const q = c.contact; if (!['signal', 'war'].includes(q?.k) || q.first) return null; c.contact = null; return 'You watch them from a ridge, then leave them to it.'; }
export function overrun(c) {                 // caught with nothing that can fight
  if (!c.contact || ready(c).length) return null; const q = c.contact, n = Math.ceil(c.salvage / 2), gone = q.k === 'ambush' ? loose(c, q.foe) : ''; c.salvage -= n; c.contact = null; if (q.k === 'raid') c.cargo = null;
  for (const p of alivePilots(c)) tire(p, 2); for (const v of rivals(c)) v.rival.trail = Math.min(v.rival.trail, 2);
  if (q.k === 'tide') turnTide(c); help(c); return `With nothing to put in the field, you cut ${n} salvage loose and run.${gone ? ` ${gone} went with them.` : ''}`;
}

// ---------- a watch's work ----------
const spend = (c, n = 1) => { if (c.contact || c.event || c.watch < n) return false; c.watch -= n; return true; };
const workshop = c => free(c) ? !c.contact && !c.event : spend(c);      // fitting and mending take a watch until the workshop is full size
export const canMove = (c, x, y) => c.watch > 0 && !c.contact && !c.event && far(c, { x, y }) === 1;
// What each kind of ground does for a Tender that stops on it.
export const GROUND = { salt: 'Open and empty. Nothing to find, nothing to hide behind.', wreck: 'Worth 1 salvage the first time you pass through.', depot: 'The cheapest fuel on the Pan.', market: 'Fuel, pilots and machines for sale.', town: 'Fuel, a bed, work, and gossip.', city: 'Everything a town has, with pilots, machines and a dry dock.',
  coral: 'Hides your prints: hunters lose a step.', ridge: 'From the top you can read every signal in range.' };
const perk = (c, q) => q.kind === 'wreck' && !q.picked ? 1 : q.kind === 'coral' && tracked(c).length ? 1 : q.kind === 'ridge' && c.signals.some(z => !z.seen && far(z, q) <= sight(c)) ? 1.5 : 0;
// The shortest way there, by whichever places are most use on the way.
export function route(c, x, y) {
  const best = new Map(), walk = (px, py) => {
    const from = place(c, px, py), d = far(from, { x, y }), key = px + ',' + py; if (!d) return [0, []]; if (best.has(key)) return best.get(key); let top = null;
    for (let k = 0; k < 9; k++) { const q = place(c, px + k % 3 - 1, py + Math.floor(k / 3) - 1); if (!q || q === from || far(q, { x, y }) !== d - 1) continue; const [n, way] = walk(q.x, q.y), v = n + perk(c, q) + (railed(from, q) ? 1.2 : 0) - .01 * (Math.abs(q.x - px) + Math.abs(q.y - py)); if (!top || v > top[0]) top = [v, [q, ...way]]; }
    best.set(key, top); return top; };
  return walk(c.x, c.y)[1];
}
// Nights on the road before the Tender has covered n moves, and w more watches of work at the end.
export const nights = (c, n, w = 0) => Math.max(0, Math.ceil((n + w - c.watch) / DAY));
// Fuel for a route: legs along a haul line are free, and so are the first few each day with better engines. today: how many of its legs can be driven before dark.
export const coast = c => Math.max(0, [0, 1, 3][lvl(c, 'engine')] + (boost(c, 'driver') ? 1 : 0) - (c.coasted || 0));
export const fuelFor = (c, way) => { let p = here(c), n = 0, k = coast(c); for (const q of way) { if (!railed(p, q) && k-- <= 0) n++; p = q; } return n; };
export const today = (c, way) => { let n = 0; while (n < way.length && n < c.watch) { const f = fuelFor(c, way.slice(0, n + 1)); if (f > c.fuel) return n || 1; n++; } return n; };
export const dryCost = c => post(c, 'driver') ? 2 : 3;      // watches for one move with nothing in the tanks
export function travel(c, x, y) {             // prints left after dark have blown away by morning
  if (!canMove(c, x, y)) return null; const q = place(c, x, y); if (!q) return null; const hook = railed(here(c), q), roll = !hook && coast(c) > 0, dry = !c.fuel && !hook && !roll, t = [], by = isNight(c);
  c.watch -= dry ? Math.min(dryCost(c), c.watch) : 1; if (roll) c.coasted = (c.coasted || 0) + 1; else if (!dry && !hook) c.fuel--; (c.path ||= []).push([c.x, c.y]); if (c.path.length > 9) c.path.shift(); c.x = x; c.y = y; if (!by) c.moved++; spot(c);
  if (c.course && c.course.x === x && c.course.y === y) c.course = null;
  if (q.kind === 'wreck' && !q.picked) { q.picked = 1; c.salvage++; t.push('1 salvage picked out of the wrecks.'); }
  if (q.kind === 'coral' && tracked(c).length) { trails(c, -1); t.push('The reef hides your prints.'); }
  if (q.kind === 'ridge') { const near = c.signals.filter(z => far(z, q) <= sight(c) && !z.seen); if (near.length) { read(c, near); t.push(`From up here you can read ${some(near.length, 'signal')}.`); } }
  if (SETTLED[q.kind]) t.push(...arrive(c, q)); else if (raided(c, q, hook)) t.push('Somebody was waiting for you.'); else if (c.day > 1 && q.kind !== 'market' && q.kind !== 'depot' && q.been !== c.day) { if (rng() < .22 + .14 * (c.dull || 0)) { c.dull = 0; meet(c, q); } else c.dull = (c.dull || 0) + 1; } q.been = c.day;
  return [hook ? `The haul line pulls the Tender to ${q.name}.` : `The Tender crawls to ${q.name}.`, ...(dry ? [`With dry tanks it takes ${dryCost(c) > 2 ? 'three' : 'two'} watches.`] : []), ...t.filter(Boolean)].join(' ');
}
// ---------- towns and cities ----------
export const inTown = c => !!SETTLED[here(c).kind];
const FREIGHT = ['drinking water', 'seed stock', 'medicine', 'the mail', 'a church bell', 'school books', 'a wedding party', 'spare pumps', 'a surveyor and six crates of maps', 'lamp oil', 'twelve goats'];
function arrive(c, q) {                      // walking in through the gate: drop what you carry, hear what they know
  const t = [], j = c.cargo; if (j && j.x === q.x && j.y === q.y) { c.salvage += j.pay; c.cargo = null; c.hauls = (c.hauls || 0) + 1; t.push(`They have been waiting for ${j.what}. ${j.pay} salvage.`); log(c, `The company brings ${j.what} to ${q.name}.`); t.push(swing(c, q.owner, 1)); }
  const near = c.signals.filter(z => far(z, q) <= 4 && !z.seen); if (near.length) { read(c, near); t.push(`Gossip at the gate covers ${some(near.length, 'signal')}.`); } return t;
}
// Two loads wait in every town each day: one for somewhere near, one for somewhere far.
export function work(c) {
  const q = here(c); if (!inTown(c)) return []; if (c.jobs?.x === q.x && c.jobs.y === q.y && c.jobs.day === c.day) return c.jobs.list;
  const l = c.chart.filter(z => SETTLED[z.kind] && z !== q).sort((a, b) => far(a, q) - far(b, q)), cargo = [...FREIGHT].filter(z => z !== c.cargo?.what), job = (z, risk) => { const n = far(z, q); return { x: z.x, y: z.y, what: take(cargo), risk, foe: z.home && z.home !== 'choir' ? pick(LIVING.filter(f => f !== z.home)) : pick(LIVING), pay: 1 + n + rnd(3) + risk * 3, fuel: Math.ceil(n / 3), by: c.day + Math.ceil(n / 5) + 1 }; };
  c.jobs = { x: q.x, y: q.y, day: c.day, list: [job(pick(l.slice(0, 3)), rnd(2)), job(pick(l.slice(4, 10)), 1 + rnd(2))] }; return c.jobs.list;
}
// Word of a load gets around. Haul lines are free, but everyone knows where they go; reefs hide you.
export const RISKS = ['Quiet road', 'Risky', 'Dangerous'], scouted = c => c.eyes === c.day || onJob(c, 'guard') > 0;
export const danger = (c, q, hook) => !c.cargo?.risk || c.cargo.hit || standing(c, c.cargo.foe) === 4 ? 0 : ([0, .13, .23][c.cargo.risk] * (q.kind === 'coral' ? .4 : 1) + (hook ? .05 : 0) + (dark(c) ? .05 : 0)) * [1, .5, .25][onJob(c, 'guard')];
function raided(c, q, hook) {
  const j = c.cargo; if (rng() >= danger(c, q, hook)) return false; j.hit = 1; const v = rivals(c).filter(e => e.foe === j.foe && !e.echo)[0];
  c.event = { id: 'raid', foe: j.foe, risk: j.risk, what: j.what, seen: scouted(c), ...(v ? { who: { id: v.id, name: v.name, foe: v.foe, type: v.type, ...who(v) } } : {}) }; return true;
}
export function haul(c, i) { const j = work(c)[i]; if (!j || c.cargo || c.contact || c.event) return null; c.cargo = j; c.fuel += j.fuel; c.jobs.list = c.jobs.list.filter(z => z !== j); return `You take on ${j.what} for ${place(c, j.x, j.y).name}, and ${j.fuel} fuel to get it there.`; }
export function dump(c) { const j = c.cargo; if (!j) return null; c.cargo = null; return `You leave ${j.what} by the road.`; }
// Rooms ashore: everyone sleeps, and nobody who is hunting you gets past the gate tonight.
export const ROOMS = 2, canRoom = c => inTown(c) && c.roomed !== c.day && !c.contact && !c.event && c.salvage >= ROOMS;
export function room(c) { if (!canRoom(c)) return null; c.salvage -= ROOMS; c.roomed = c.day; for (const p of alivePilots(c)) tire(p, -(p.scar === 'stubborn' ? 1 : 3)); return 'Hot water, real beds, and a wall between you and whoever is out there. Hunters gain nothing tonight.'; }
// A city's dry dock does the whole bay in one watch.
export const dockCost = c => sum(c.husks.filter(h => !h.out).map(h => repairCost(c, h)));
export function dock(c) { const n = dockCost(c); if (here(c).kind !== 'city' || !n || c.salvage < n || !spend(c)) return null; c.salvage -= n; for (const h of c.husks) if (!h.out && repairCost(c, h)) { if (!works(h)) h.wear = Math.min(3, h.wear + 1); h.hp = { ...huskMax(c, h) }; h.chips = null; } return 'The dock crew swarms over the bay. Every machine is whole again.'; }
const trails = (c, n) => { for (const e of tracked(c)) e.rival.trail = Math.max(0, e.rival.trail + n); };
// The road: see road.js. What is happening is kept as plain data, so a saved company wakes up to the same card.
const kit = c => ({ chance: n => rng() < n, hunted: () => tracked(c).length > 0, welcome: f => standing(c, f) > 2, ready: () => ready(c).length > 0, trails: n => trails(c, n), strain: n => { for (const p of alivePilots(c)) tire(p, n); },
  read: l => { const near = l.filter(q => !q.seen); read(c, near); return near.length; }, find: () => { const q = signal(c, 'cache', { seen: true, days: 3 }); c.signals.push(q); return place(c, q.x, q.y).name; },
  raid: (e, first, t) => { const d = clamp(e.risk > 1 ? 3 : 2, 1, (c.slump || 0) > 1 ? 1 : 5); contact(c, 'raid', e.foe, scared(c, COUNT[d]), { first, d, why: d < 2 ? GUARD[1] : `${e.risk > 1 ? 'A load this wanted draws a crowd.' : 'Enough of them to take a load.'}${lvl(c, 'guns') ? ' Your deck guns scared some off.' : ''}`, lead: e.who?.id }); return t; },
  fight: (foe, first, t) => { contact(c, 'toll', foe, 3, { first, d: 1, why: 'A roadblock, and no more than that.' }); return t; },
  scuff: n => { const h = pick(c.husks.filter(works)), p = pick(R.PARTS.filter(k => k !== 'f' && h.hp[k] > 1)); if (!p) return 'Everything rattles, but nothing comes loose.'; h.hp[p] = Math.max(1, h.hp[p] - n); return `A line snaps, and ${title(h).replace(/^The/, 'the')} takes a beating. ${R.PART_NAME[p]} damaged.`; } });
function meet(c, q) {
  const k = kit(c), l = Object.keys(ROAD).filter(z => !(c.road ||= []).includes(z) && (!ROAD[z].when || ROAD[z].when(c, q, k))); if (!l.length) return; const id = pick(l), E = ROAD[id];
  c.road.push(id); if (c.road.length > 5) c.road.shift(); const v = E.hunter && [...tracked(c)].sort((a, b) => b.rival.trail - a.rival.trail)[0];
  c.event = { id, ...(E.foe ? { foe: q.owner } : {}), ...(v ? { who: { id: v.id, name: v.name, foe: v.foe, type: v.type, ...who(v) } } : E.who ? { who: someone(c) } : {}) };
}
export const choices = c => ROAD[c.event.id].go.map(([t, sub, , ok]) => ({ t, sub: typeof sub === 'function' ? sub(c.event) : sub, ok: !ok || !!ok(c, kit(c), c.event) }));
export function choose(c, i) { const e = c.event, g = e && ROAD[e.id].go[i]; if (!g || !choices(c)[i].ok) return null; c.event = null; return g[2](c, kit(c), e); }
export const sight = c => (c.wx === 'fog' ? 1 : 2) + (lvl(c, 'mast') ? 1 : 0), post = (c, k) => c.staff.find(e => e.post === k);
const spot = c => { if (post(c, 'lookout')) read(c, c.signals.filter(q => far(q, c) <= 1 + boost(c, 'lookout') && !q.seen)); };
export const canEye = c => !!c.cargo?.risk && !c.cargo.hit && !scouted(c);       // scouts can go ahead of a load worth stealing
export function scout(c) {
  const near = c.signals.filter(q => far(q, c) <= sight(c) && !q.seen), ahead = canEye(c); if ((!near.length && !ahead) || !spend(c)) return null;
  read(c, near); c.eyes = c.day; if (ahead) return `Scouts go on ahead to watch the road${near.length ? `, and read ${some(near.length, 'signal')} on the way` : ''}. Nobody will surprise you today.`; return `Scouts read ${some(near.length, 'signal')}. You will have the first move there.`;
}
const scared = (c, n) => Math.max(2, n - lvl(c, 'guns') - (boost(c, 'instructor') ? 1 : 0));         // what the deck guns take off a raid before it starts
function read(c, near) {
  for (const q of near) {
    q.seen = true;
    const v = c.foes[q.foe].filter(e => e.rival && !e.rival.trap); if (q.n && v.length && rng() < .5) q.with = pick(v).id;
  }
}
export function answer(c, id) {
  const q = c.signals.find(s => s.id === id); if (!q || q.kind === 'war' || q.x !== c.x || q.y !== c.y || (q.kind !== 'cache' && !ready(c).length) || q.team || !spend(c)) return null;
  if (q.kind === 'cache') { c.signals = c.signals.filter(s => s !== q); const n = 3 + rnd(3), f = rnd(3); c.salvage += n; c.fuel += f; return `The cache holds ${n} salvage${f ? ` and ${f} fuel` : ''}.`; }
  contact(c, 'signal', q.foe, q.n, { sig: q.id, d: q.d, why: q.why, first: q.seen ? 0 : 1, lead: q.with }); return `Contact with ${R.FOES[q.foe].name}.`;
}
export function repair(c, id) {
  const h = c.husks.find(z => z.id === id), n = h && repairCost(c, h); if (!n || h.out || c.salvage < n || !workshop(c)) return null;
  c.salvage -= n; const hulk = !works(h); if (hulk) h.wear = Math.min(3, h.wear + 1); h.hp = { ...huskMax(c, h) }; h.chips = null;
  return `${title(h)} is ${hulk ? 'rebuilt, though the frame will never be quite as strong' : 'whole again'}.`;
}
export function scrap(c, id) { const h = c.husks.find(z => z.id === id); if (!h || h.out || c.husks.length < 2 || c.contact) return null; c.husks = c.husks.filter(z => z !== h); c.salvage += 3; for (const v of Object.values(h.guns || {})) stow(c, { k: 'gun', v }); for (const v of h.gear) stow(c, { k: 'gear', v }); return `${title(h)} is stripped for 3 salvage.`; }
export const title = h => h.nick || `The ${R.HUSKS[h.type].name}`;
const clean = (t, n) => String(t).replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
export function christen(c, id, t) { const h = c.husks.find(z => z.id === id), n = clean(t, 18); if (!h || n === (h.nick || '')) return null; h.nick = n || null; if (n) log(c, `The ${R.HUSKS[h.type].name} is named ${n}.`); return n ? `The crew paints ${n} on the hull.` : 'The old name is scraped off.'; }
export const COAT = ['#dd6630', '#ece2cc'];      // main, secondary
export function repaint(c, i, hex) { if (!/^#[0-9a-f]{6}$/i.test(hex) || !(i in COAT) || c.coat[i] === hex) return false; c.coat[i] = hex; return true; }
const called = c => `The ${pick(c.chart.filter(q => q.kind === 'salt')).name.replace(/^The /, '')} Company`;
export function restyle(c, paints) { c.name = called(c); const i = Math.floor(rng() * paints.length), j = (i + 1 + Math.floor(rng() * (paints.length - 1))) % paints.length; c.coat = [paints[i], paints[j]]; }
export function rename(c, t) { const n = clean(t, 32); if (!n || n === c.name) return null; c.name = n; return `You sail as ${n} now.`; }
export function rest(c) {                    // by day. After dark, whatever is left of the night is for sleeping
  if (isNight(c) || !alivePilots(c).some(p => p.strain) || !spend(c)) return null;
  for (const p of alivePilots(c)) tire(p, -(p.scar === 'stubborn' ? 1 : 2) - (post(c, 'medic') ? 1 : 0) - boost(c, 'medic')); return 'The crew gets a quiet watch. Strain eases.';
}
export function train(c, id) { const p = c.pilots.find(z => z.id === id); if (!p || p.away || rank(p) > 1 || !spend(c)) return null; gain(c, p, post(c, 'instructor') ? 2 : 1); return `${p.name} runs drills until the light goes.`; }
export function relearn(c, id, habit) {      // a new habit makes everything a rival learned about the old one worthless
  const p = c.pilots.find(z => z.id === id); if (!p || p.away || p.habit === habit || !R.HABITS[habit] || !spend(c)) return null;
  p.habit = habit; let n = 0; for (const e of rivals(c)) if (e.rival.knows.includes(p.id)) { e.rival.knows = e.rival.knows.filter(k => k !== p.id); n++; }
  return `${p.name} picks up a new habit: ${R.HABITS[habit].name.toLowerCase()}.${n ? ' What your rivals learned no longer holds.' : ''}`;
}
export const tracked = c => rivals(c).filter(e => !e.echo && e.rival.trail);        // Echoes follow gunfire, not prints
export function cover(c) { if (!tracked(c).length || !spend(c)) return null; for (const e of tracked(c)) e.rival.trail = Math.max(0, e.rival.trail - 3); return 'Drag chains wipe the Tender\u2019s prints. Everyone hunting you loses ground.'; }
const LEARNED = e => `${e.name} has fought you before, and comes back tougher each time.`;
export const canTrap = (c, e) => !!e?.rival && stage(e) > 0 && c.watch > 0 && c.fuel > 0 && !c.contact && ready(c).length > 0;
export function trap(c, id) {                // stop running and meet a hunter on your terms
  const e = rivals(c).find(z => z.id === id); if (!canTrap(c, e)) return null; c.watch--; c.fuel--;
  contact(c, 'trap', e.foe, 3 + (e.rival.level > 1 ? 1 : 0), { lead: e.id, d: clamp(1 + e.rival.level, 1, 4), why: e.rival.level ? LEARNED(e) : 'They came looking, not expecting you to be ready.' }); return e.echo ? `You fire three shots into the air and wait. ${e.name} comes to the sound.` : `You leave clear prints, then double back. ${e.name} walks into it.`;
}
export function offerSkill(p) { const r = rank(p); if (p.offer || p.skills.length - (p.taught ? 1 : 0) >= Math.min(r, 2)) return; // one skill from each specialty and one anybody can pick up
  const open = l => l.filter(k => !p.skills.includes(k)), lists = [open(Object.keys(R.KIT).filter(k => R.KIT[k][2] === p.cls)), open(Object.keys(R.KIT).filter(k => R.KIT[k][3] === p.arm)), open(COMMON)];
  p.offer = lists.filter(l => l.length).map(l => pick(l)); }
export function learn(c, id, k) { const p = c.pilots.find(z => z.id === id); if (!p?.offer?.includes(k)) return null; p.skills.push(k); p.offer = null; offerSkill(p); return `${p.name} learns ${SKILLS[k][0].toLowerCase()}.`; }
const gain = (c, p, n) => { const r = rank(p); p.xp += n; offerSkill(p); if (rank(p) > r && rank(p) === 3) log(c, `${p.name} makes Ace after ${p.sorties} sorties.`); return rank(p) > r; };
export function sign(c, id, k) { const p = c.pilots.find(z => z.id === id); if (!p || p.away || rank(p) < 3 || p.sig || !SIGS[k]) return null; p.sig = k; return `Word gets around about ${p.name}: ${SIGS[k][0].toLowerCase()}. Hunters listen for that name now.`; }
// An Ace who leaves the cockpit takes a post aboard and hands one skill down.
export const heir = (c, p) => alivePilots(c).filter(o => o !== p && !o.taught && p.skills.some(k => !o.skills.includes(k) && !o.offer?.includes(k))).sort((a, b) => a.xp - b.xp)[0];
export const canRetire = (c, p) => !!p && !p.away && rank(p) === 3 && !c.contact && alivePilots(c).length > 3;
export function retire(c, id, k) {
  const p = c.pilots.find(z => z.id === id); if (!canRetire(c, p) || !POSTS[k] || post(c, k)) return null; const o = heir(c, p); let t = `${p.name} hangs up the helmet and takes over as ${POSTS[k][0].toLowerCase()}.`;
  if (o) { const s = p.skills.find(z => !o.skills.includes(z) && !o.offer?.includes(z)); o.skills.push(s); o.taught = true; t += ` ${words(p).They} ${words(p).v('teach').replace('chs', 'ches')} ${o.name} ${SKILLS[s][0].toLowerCase()} first.`; }
  c.pilots = c.pilots.filter(z => z !== p); for (const z of c.pilots) if (z.partner === p.id) z.partner = null; for (const h of c.husks) if (h.pilot === p.id) { h.pilot = null; trim(c, h); }
  c.staff.push({ id: p.id, name: p.name, ...who(p), post: k }); log(c, `${p.name} retires from the cockpit after ${p.sorties} sorties and ${p.kills} kills, and stays on as ${POSTS[k][0].toLowerCase()}.`); seat(c); spot(c); return t;
}
// Retire the whole company: the last page of the log, kept after the save is gone.
export const canFold = c => c.tide > 1 && !c.contact && !c.teams.length;
export function fold(c) { if (!canFold(c)) return null; log(c, 'The Tender parks on high ground and shuts down its engines.'); return { name: c.name, days: c.day, tides: c.tide - 1, fights: c.fights || 0, wins: c.wins, staff: c.staff, crew: c.pilots.filter(p => !p.away).map(p => ({ name: p.name, ...who(p), rank: RANKS[rank(p)] })), graves: c.graves.map(g => ({ name: g.name, ...who(g) })), log: c.log }; }
export function assign(c, huskId, pilotId) { // swapping seats is free
  const h = c.husks.find(z => z.id === huskId), p = c.pilots.find(z => z.id === pilotId); if (!h || !p || h.out || p.away) return null;
  const o = c.husks.find(z => z.pilot === p.id); if (o === h) return null; if (o) o.pilot = h.pilot; h.pilot = p.id; if (o) trim(c, o); trim(c, h); return `${p.name} takes the ${R.HUSKS[h.type].name}.`;
}
export const sells = c => ({ town: ['fuel'], depot: ['fuel'], market: ['fuel', 'pilot', 'husk'], city: ['fuel', 'pilot', 'husk'] })[here(c).kind] || [], atDepot = c => here(c).kind === 'depot';
export const GOODS = { fuel: ['2 fuel', 3], pilot: ['A Green pilot', 6], husk: ['A worn HUSK', 9] };
export const RATE = [1.5, 1.25, 1, .85, .7], price = (c, k) => Math.max(1, Math.round(RATE[standing(c, here(c).owner)] * (k === 'fuel' && atDepot(c) ? 2 : GOODS[k][1]) * (k === 'fuel' && c.wx === 'dry' ? 2 : 1)) - (post(c, 'quartermaster') ? 1 : 0));
export function buy(c, k) {
  if (c.contact || !sells(c).includes(k)) return null; const cost = price(c, k); if (c.salvage < cost) return null;
  if (k === 'pilot' && c.pilots.length >= crewMax(c) || k === 'husk' && c.husks.length >= bayMax(c)) return null; c.salvage -= cost;
  if (k === 'fuel') { c.fuel += 2; return 'Two drums of fuel come aboard.'; }
  if (k === 'pilot') return `${recruit(c).name} signs on.`;
  const h = husk(c, pick(Object.keys(R.HUSKS).filter(t => R.HUSKS[t].sheet !== 'choir')), 1); c.husks.push(h); seat(c); return `A second-hand ${R.HUSKS[h.type].name} rolls into the bay.`;
}
// A faction's own city sells its own gear, to people it likes: one part and one weapon when you are welcome, two of each to a friend. New stock every day.
const TAG = { gear: 10, gun: 12 }, armory = f => Object.keys(R.HUSKS).filter(t => R.HUSKS[t].sheet === f).flatMap(R.loot);
export const outfitter = c => { const q = here(c); return q.kind === 'city' && LIVING.includes(q.owner) ? q.owner : null; };
export function shelf(c) {
  const f = outfitter(c), n = f ? standing(c, f) - 2 : 0; if (n < 1) return []; const q = here(c);
  if (c.shelf?.x !== q.x || c.shelf.y !== q.y || c.shelf.day !== c.day) { const g = [...HOUSE[f]], w = armory(f); c.shelf = { x: q.x, y: q.y, day: c.day, list: [0, 1].flatMap(i => [{ k: 'gear', v: take(g), tier: i }, { k: 'gun', v: take(w), tier: i }]) }; }
  return c.shelf.list.filter(z => z.tier < n);
}
export const tagPrice = (c, z) => Math.max(1, Math.round(RATE[standing(c, here(c).owner)] * TAG[z.k]) - (post(c, 'quartermaster') ? 1 : 0));
export function buyGear(c, v) {
  const z = !c.contact && !c.event && shelf(c).find(q => q.v === v), n = z && tagPrice(c, z); if (!z || c.salvage < n || c.rack.length >= rackMax(c)) return null;
  c.salvage -= n; c.shelf.list = c.shelf.list.filter(q => q !== z); stow(c, { k: z.k, v: z.v }); return `The ${itemName(z).toLowerCase()} is on your rack.`;
}
function recruit(c, xp = 0) { const p = pilot(c, someone(c), pick(Object.keys(R.HABITS)), post(c, 'instructor') ? Math.max(xp, RANK_XP[1]) : xp); offerSkill(p); c.pilots.push(p); seat(c); return p; }
function seat(c) { const spare = c.pilots.filter(p => !p.away && !c.husks.some(h => h.pilot === p.id)); for (const h of c.husks) { if (h.out) continue; const p = pilotOf(c, h); if ((!p || p.away) && spare.length) { h.pilot = spare.shift().id; trim(c, h); } }
  for (const h of c.husks) if (works(h) && !h.out && !pilotOf(c, h)) { const o = c.husks.find(z => !works(z) && !z.out && pilotOf(c, z)); if (o) { h.pilot = o.pilot; o.pilot = null; trim(c, h); } } }
// How likely a captive is to sign on. Who they are and how good they are sets the start; time, beaten rescuers and their own machine do the rest.
const LEAD = new Set(LIVING.map(f => R.regulars(f)[0].id)), CAST = new Set(LIVING.flatMap(f => R.regulars(f).filter(u => u.mask == null).map(u => u.id)));
export const NIGHT = 6, BEATEN = 15, OWN = 20, SAME = 10, SURE = 90;
export function sway(c, e) {
  const kin = R.FOES[e.foe].of === 'family', why = [], add = (t, n) => n && why.push([t, n]);
  add(LEAD.has(e.id) ? `Leads ${R.FOES[e.foe].name.replace(/^Tidewall/, 'the Tidewall')}` : CAST.has(e.id) ? (kin ? 'Family, not hired help' : 'Career officer') : 'Hired trooper', LEAD.has(e.id) ? 10 : CAST.has(e.id) ? (kin ? 20 : 28) : 45);
  add(`Their people count you ${['an enemy', 'unwelcome', '', 'welcome', 'a friend'][standing(c, e.foe)]}`, [-10, -5, 0, 5, 10][standing(c, e.foe)]); add('The warden has their ear', post(c, 'warden') ? 10 + 5 * boost(c, 'warden') : 0); add('Hunted you', e.was ? -5 : 0); add(`Hardened by ${e.level} ${e.level === 1 ? 'rematch' : 'rematches'}`, -5 * (e.level || 0)); add('Skilled pilot', e.habit ? -5 : 0);
  add(`${e.held} ${e.held === 1 ? 'night' : 'nights'} aboard`, e.held * (NIGHT + (lvl(c, 'brig') > 1 ? 4 : 0))); add(`${e.beat} ${e.beat === 1 ? 'rescue' : 'rescues'} beaten`, (e.beat || 0) * BEATEN);
  const own = c.husks.some(h => h.own === e.id); add(own ? `Their own ${R.HUSKS[e.type].name} is in your bay` : `A ${R.HUSKS[e.type].name} like theirs is in your bay`, own ? OWN : c.husks.some(h => h.type === e.type) ? SAME : 0);
  return { n: clamp(sum(why.map(w => w[1])), 3, SURE), why, own };
}
export const grade = e => LEAD.has(e.id) || e.level > 1 ? 2 : 1;      // the hard ones to win over arrive Veteran
export const canAsk = (c, e) => !!e.held && e.asked !== c.day && c.pilots.length < crewMax(c) && c.watch > 0 && !c.contact;
// Anyone hunting you from a captive's faction is also there to get them back.
export const rescuers = (c, e) => rivals(c).filter(v => v.foe === e.foe);
const home = (c, e) => { c.foes[e.foe].push({ id: e.id, name: e.name, ...who(e), type: e.type, foe: e.foe, rival: null, ...(e.habit ? { habit: e.habit } : {}) }); quit(c, e); };
const quit = (c, e) => { for (const v of rivals(c)) if (v.rival.save === e.id) { if (v.rival.met) v.rival.save = null; else v.rival = null; } };   // whoever came only for them goes home too
const loose = (c, foe) => { const out = c.brig.filter(e => e.foe === foe); c.brig = c.brig.filter(e => e.foe !== foe); for (const e of out) home(c, e); return out.map(e => e.name).join(' and '); };
export function captive(c, id, what) {
  const e = c.brig.find(z => z.id === id); if (!e || c.contact) return null;
  if (what === 'recruit') {
    if (!canAsk(c, e) || !spend(c)) return null; const { n, own } = sway(c, e), w = words(e); e.asked = c.day;
    if (rng() * 100 >= n) return `${e.name} hears you out and says no. ${n < 30 ? `${w.They} ${w.v('expect')} to be home soon.` : n < 60 ? `${w.They} took a while to answer, though.` : 'It was close. Ask again tomorrow.'}`;
    c.brig = c.brig.filter(z => z !== e); const p = pilot(c, e, e.habit || pick(Object.keys(R.HABITS)), RANK_XP[grade(e)]); offerSkill(p); c.pilots.push(p);
    const h = own && c.husks.find(z => z.own === e.id); if (h) { h.own = null; if (!h.pilot) h.pilot = p.id; } seat(c); swing(c, e.foe, -1);
    for (const v of rivals(c)) if (v.rival.save === e.id) { v.rival.save = null; v.rival.why = `${words(v).They} came for ${e.name}, who flies with you now.`; }
    log(c, `${e.name}, once of ${R.FOES[e.foe].name}, signs on.`); return `${e.name} takes a bunk${h ? ' and climbs back into a familiar seat' : ''}. Not everyone aboard is pleased.`; }
  c.brig = c.brig.filter(z => z !== e);
  if (what === 'release') swing(c, e.foe, 2);
  if (what === 'ransom') { const n = 5 + (e.was ? 3 : 0); c.salvage += n; home(c, e); return `${R.FOES[e.foe].name} pays ${n} salvage for ${e.name}.`; }
  home(c, e); shift(c, e.foe, -1); let n = 0; for (const v of c.foes[e.foe]) if (v.rival) { v.rival.trail = Math.max(0, v.rival.trail - 4); n++; }
  return `${e.name} walks home with water and a story.${n ? ' Their people call off the chase for now.' : ''}`;
}

// ---------- what winning is worth ----------
// One table, whether you led the squad yourself or sent a team: salvage, fuel, and how it is told. STRIP is what each machine left on the field is worth.
const PAY = { hull: [6, 0, () => 'The hull gives up 6 more salvage.'], convoy: [2, 5, () => '5 fuel and 2 salvage from the convoy.'], stores: [3, 0, F => `${F} will be walking for a while. 3 salvage pulled from the fire.`] }, STRIP = c => c.wx === 'iron' ? 3 : 2;
const goods = (s, f) => [s && `${s} salvage`, f && `${f} fuel`].filter(Boolean).join(' and ');
export const pays = (c, q) => q.kind === 'cache' ? '3 to 5 salvage, and maybe fuel' : q.kind === 'war' ? '3 to 5 salvage for each machine, and maybe fuel' : (([s, f] = [0, 0]) => `up to ${goods(q.n * STRIP(c) + s, f)}${{ distress: ', and maybe a new pilot', stores: ', and their hunters fall behind', rescue: ', and your people back' }[q.kind] || ''}`)(PAY[q.kind]);
// down: how many of theirs are left on it. field: you held it. job: what you came for was done. out.won gets what it paid, out.news (if there is one) what else changed.
function reap(c, foe, kind, { down, field, job }, out) {
  const news = out.news || out.won, F = R.FOES[foe].name, p = (kind === 'stores' ? job : field) && PAY[kind]; c.wins++; c.note++; shift(c, foe, -1);
  if (field) { const n = down * STRIP(c); c.salvage += n; out.won.unshift(`${n} salvage stripped from the field.`); } if (p) { c.salvage += p[0]; c.fuel += p[1]; out.won.push(p[2](F)); }
  if (p && kind === 'stores') { shift(c, foe, -1); let n = 0; for (const e of rivals(c)) if (e.foe === foe && e.rival.trail) { e.rival.trail = Math.max(0, e.rival.trail - 3); n++; } if (n) news.push('With no fuel, their hunters fall behind.'); }
}
// The other side of the war enjoys hearing about it.
function gossip(c, foe, out) { if (LIVING.includes(foe)) for (const [f, n] of [[foe, -1], ...LIVING.filter(z => !R.allied(z, foe)).map(z => [z, 1])]) { const t = swing(c, f, n, out); if (t) (out.news || out.won).push(t); } }
const caller = c => { if (c.pilots.length < crewMax(c)) return `${recruit(c, rnd(2) * 4).name} climbs out of the wreckage and asks for a bunk.`; c.salvage += 4; return 'The caller has no wish to stay, and pays 4 salvage.'; };
// ---------- after a battle ----------
export function settle(c, s) {
  const q = c.contact, held = s.over === 'held', goal = s.goal, win = held ? !(goal?.lost && goal.k === 'free') : !!goal?.done, out = { over: s.over, k: q.k, won: [], crew: [], foes: [], rep: [], claim: null, loot: [] }, lead = rivals(c).find(e => e.id === q.crew[0].id)?.id, sig = c.signals.find(z => z.id === q.sig), P = id => s.pilots.find(p => p.id === id);
  const cells = ['ambush', 'trap'].includes(q.k) ? c.brig.filter(e => e.foe === q.foe) : [];       // they came for these
  const land = place(c, q.x, q.y); land.land = { map: s.map, tiles: s.tiles, high: s.high }; c.fought++; c.fights = (c.fights || 0) + 1; c.slump = held || win ? 0 : (c.slump || 0) + 1;
  const us = s.units.filter(u => !u.side && !u.cart && !u.drone && !u.lent), them = s.units.filter(u => u.side && !u.drone), stood = k => s.units.some(u => u.side === k && !u.drone && u.st === 'field'), taker = stood(1) ? q.foe : stood(3) ? s.units.find(u => u.side === 3).foe : stood(2) ? 'choir' : q.foe, from = id => { const u = s.units.find(z => z.id === id); return u?.foe || q.foe; }, grip = id => { const u = s.units.find(z => z.side && z.carry.includes(id)); return u ? from(u.id) : taker; }, find = id => people(c).find(e => e.id === id);
  if (s.called) c.fuel = Math.max(0, c.fuel - 1);
  for (const w of s.waves || []) if (w.k === 'hunter' && !w.done && s.over !== 'lost') out.foes.push(`${w.units[0].pilot} came looking for you, and found an empty field.`);
  // Yours
  for (const u of us) {
    const p = c.pilots.find(z => z.id === u.id), h = c.husks.find(z => z.id === u.husk), st = P(u.id)?.st, bits = [];
    p.sorties++; h.sorties++; if (rank(p) === 3) c.famed = 1; p.kills += u.downs; h.kills += u.downs; tire(p, 2); h.hp = { ...u.hp }; trim(c, h); if (u.clad && cladding(h)) h.chips = Object.fromEntries(R.PARTS.map(p => [p, cladding(h) - (u.hp[p] ? u.clad[p] : 0)]));
    if (u.stood) { tire(p, 1); if (u.st !== 'down') bits.push('made a last stand and lived'); }
    if (u.st === 'hauled') { const e = find(u.by); if (e) e.type = h.type; c.husks = c.husks.filter(z => z !== h); p.away = 'held'; p.by = from(u.by); bits.push(`taken by ${R.FOES[p.by].name}, HUSK and all`); }
    else if (u.st === 'down') {
      if (!held) { c.husks = c.husks.filter(z => z !== h); bits.push('HUSK lost'); } else bits.push('HUSK wrecked, but you have the hull');
      if (st === 'dead') p.away = 'dead'; else if (st === 'captured' && rng() < .5) { tire(p, 2); bits.push('slipped away on foot and found the Tender by morning'); }
      else if (st === 'captured') { p.away = 'held'; p.by = grip(p.id); }
      else if (!h.gear.includes('crash')) { tire(p, 2); if (!p.scar && rng() < .5) { p.scar = pick(Object.keys(SCARS)); bits.push(`scarred: ${SCARS[p.scar][0].toLowerCase()}`); } }
    }
    if (!p.away) { const r = gain(c, p, 2 + u.downs + (held ? 1 : 0)); if (r) bits.push(`now ${RANKS[rank(p)]}`); }
    else for (const z of c.husks) if (z.pilot === p.id) z.pilot = null;
    out.crew.push({ id: p.id, name: p.name, ...who(p), rank: RANKS[rank(p)], dead: p.away === 'dead', held: p.away === 'held', text: bits.join(', ') });
  }
  for (const u of us) { const h = c.husks.find(z => z.id === u.husk); if (!h) continue; if (held && h.quirk === 'packrat') { c.salvage += 2; out.won.push(`${title(h)} comes home with 2 salvage nobody remembers picking up.`); }
    if (h.sorties >= QUIRK_AT && !h.quirk && works(h)) { h.quirk = pick(Object.keys(QUIRKS)); trim(c, h); out.won.push(`${title(h)} has been out ${h.sorties} times and grown a quirk. ${QUIRKS[h.quirk][0]}: ${QUIRKS[h.quirk][1]}`); log(c, `${title(h)} earns a reputation: ${QUIRKS[h.quirk][0].toLowerCase()}.`); } }
  // Whoever you went in for. Anyone not carried out stays where they were: held.
  if (sig?.kind === 'rescue') for (const p of captives(c, sig)) { const st = goal ? P(p.id)?.st : held ? 'safe' : 'captured'; if (st === 'safe') { p.away = null; p.strain = 6; out.won.push(`${p.name} is free, and wants a HUSK.`); } else if (st === 'dead') { p.away = 'dead'; out.won.push(`${p.name} was killed on the way out.`); } else if (win) out.won.push(`${p.name} is still in their hands.`); }
  if (sig?.kind === 'distress' && (goal ? P('stray')?.st === 'safe' : held)) out.won.push(caller(c));
  const back = us.map(u => c.pilots.find(z => z.id === u.id)).filter(p => !p.away);
  for (const p of back) for (const o of back) if (p.id < o.id) { const k = p.id + '|' + o.id, n = c.bonds[k] = (c.bonds[k] || 0) + 1; if (n >= 3 && !p.partner && !o.partner) { p.partner = o.id; o.partner = p.id; out.won.push(`${p.name} and ${o.name} are partners now. They fight better side by side.`); } }
  for (const p of c.pilots.filter(z => z.away === 'dead')) {
    const by = s.notes.find(n => n.k === 'killed' && n.of === p.id)?.by; bury(c, p, q, land.name, { left: !held }); log(c, `${p.name} dies at ${land.name}, fighting ${R.FOES[q.foe].name}.`);
    for (const o of alivePilots(c)) { tire(o, o.partner === p.id ? 3 : 1); if (o.partner === p.id) { o.partner = null; if (find(by)) { o.venge = by; out.won.push(`${o.name} has sworn vengeance on ${find(by).name}.`); } } }
  }
  c.pilots = c.pilots.filter(p => p.away !== 'dead');
  // Theirs
  const free = []; let hush = 0;
  for (const u of them) {
    const e = find(u.id), st = P(u.id)?.st; if (!e) continue;
    if ((u.foe || q.foe) === 'choir') {        // nobody to capture and nothing to hold a grudge, unless it is an Echo
      if (u.st === 'down' && held) {
        c.foes.choir = c.foes.choir.filter(z => z !== e); if (!e.echo) { hush++; continue; }
        const g = c.graves.find(z => z.id === e.echo); if (g) { g.rest = true; log(c, `${g.name} is laid to rest at ${land.name}.`); } for (const p of alivePilots(c)) tire(p, -3); out.foes.push(`${e.name} is still at last. You bury what you find in the seat, and the crew sleeps better for it.`);
      } else if (e.echo) free.push([e, u]);
      continue;
    }
    if (u.st === 'down' && (st === 'dead' || st === 'captured')) {
      const home = u.foe || q.foe; c.foes[home] = c.foes[home].filter(z => z !== e); for (const p of c.pilots) if (p.venge === e.id) { p.venge = null; tire(p, -3); }
      if (e.rival) log(c, `${e.name}, who hunted you, is ${st === 'dead' ? 'killed' : 'captured'} at ${land.name}.`); if (st === 'dead') out.foes.push(`${e.name} is dead.`);
      else if (c.brig.length < brigMax(c)) { const was = e.name, off = unmask(c, e); c.brig.push({ id: e.id, name: e.name, ...who(e), type: e.type, foe: e.foe, was: !!e.rival, level: e.rival?.level || 0, ...(e.habit ? { habit: e.habit } : {}), held: 0, beat: 0, fight: c.fights }); quit(c, e); out.foes.push(`${was} is in your brig.${off ? ` Under the helmet: ${e.name}.` : ''}`); }
      else { c.foes[home].push({ ...e, rival: null }); out.foes.push(`${e.name} was disarmed and sent walking. The brig is full.`); }
    } else free.push([e, u]);
  }
  if (them.some(u => u.side === 2)) { const p = prowl(c, q); if (p && held) { c.patrols = c.patrols.filter(z => z !== p); log(c, `A Choir patrol walks into the fighting at ${land.name}, and stops there.`); } else if (p) { p.x = q.x; p.y = q.y; } }
  if (hush) out.foes.push(`${hush} ${hush === 1 ? 'Hollow falls' : 'Hollows fall'} silent.`);
  const old = free.filter(([e]) => e.rival), fresh = free.filter(([e]) => !e.rival).sort((a, b) => b[1].downs - a[1].downs || (b[1].st === 'down') - (a[1].st === 'down'));
  for (const [e, u] of [...old, ...fresh.slice(0, Math.max(0, Math.min(rivals(c).length ? 1 : 2, 3 - rivals(c).length)))]) { const was = e.name, off = unmask(c, e); grudge(c, s, e, u); out.foes.push(e.echo ? `${e.name} is still out there.` : `${was} got away. ${off ? `Now you know the face: ${e.name}. ` : ''}${e.rival.why}`); }
  if (cells.length) { const names = cells.map(e => e.name).join(' and '); if (held) { for (const e of cells) e.beat = (e.beat || 0) + 1; out.foes.push(`${names} heard the rescue fail, and may listen to you now.`); }
    else { loose(c, q.foe); out.foes.push(`They broke open the brig. ${names} ${cells.length > 1 ? 'are' : 'is'} free.`); log(c, `${names} ${cells.length > 1 ? 'are' : 'is'} broken out of the brig.`); } }
  // Spoils
  if (held || win) reap(c, q.foe, sig?.kind, { down: them.filter(u => u.st === 'down').length, field: held, job: goal?.done }, out);
  if (held) {
    if (q.k === 'tide') { c.salvage += 10; out.won.push('You hold the high ground as the water comes in. 10 salvage.'); for (const f of new Set((q.allies || []).map(u => u.foe))) { swing(c, f, 1, out); out.won.push(`${R.FOES[f].name} held it with you, and will not forget it.`); } }
    out.loot = drops(c, q.foe, them.filter(u => u.st === 'down').map(u => ({ type: u.type, foe: u.foe, clad: u.clad, hunter: !!find(u.id)?.rival || lead === u.id })), q.d || 2, (q.d || 2) > 3); out.loot = out.loot.filter(z => !z.full || (out.won.push(z.t), false));
    if (c.husks.length < bayMax(c)) out.claim = [...new Set(them.filter(u => u.st === 'down').map(u => u.type))];
  } else if (q.k === 'tide') { const n = Math.floor(c.salvage / 2); c.salvage -= n; out.won.push(`The surge takes ${n} salvage out of the hold before the Tender floats clear.`); }
  if (q.k === 'raid' && c.cargo) { if (held && goal?.lost) { c.salvage += 3; out.won.push(`The hauler burned with ${c.cargo.what} aboard. Their stores are worth 3 salvage.`); c.cargo = null; } else if (held) { c.salvage += 3; out.won.push('The cargo is safe, and their own stores are worth 3 salvage.'); } else { out.won.push(`They drive off with ${c.cargo.what}.`); c.cargo = null; } }
  if (s.over === 'lost') { c.note = Math.max(0, c.note - 1); for (const e of rivals(c)) if (e.foe === q.foe || them.some(u => u.id === e.id)) { e.rival.trail = 0; e.rival.sated = 3; } }   // they got what they came for
  for (const u of s.units.filter(z => z.lent && !z.drone)) { const st = P(u.id)?.st; if (u.st === 'down' && st === 'dead') { c.foes[u.foe] = c.foes[u.foe].filter(z => z.id !== u.id); out.foes.push(`${u.pilot} of ${R.FOES[u.foe].name} died fighting beside you.`); } }
  if (q.k === 'war') spoils(c, s, q, c.signals.find(z => z.id === q.war), held, win, out);
  else if (win && ['signal', 'trap'].includes(q.k)) gossip(c, q.foe, out);
  if (sig) c.signals = c.signals.filter(z => z !== sig);
  c.contact = null; if (q.k === 'tide') { log(c, held ? `Tide ${c.tide}: the company holds the high ground against ${R.FOES[q.foe].name}.` : `Tide ${c.tide}: the high ground is lost, and the Tender floats clear.`); turnTide(c); out.tide = c.tide; } help(c); seat(c); c.last = out; return out;
}
export function claim(c, type) {             // drag one wreck home instead of stripping it
  if (!c.last?.claim?.includes(type) || c.husks.length >= bayMax(c)) return null; c.last.claim = null; c.salvage = Math.max(0, c.salvage - 2);
  const h = husk(c, type); h.hp = Object.fromEntries(R.PARTS.map(p => [p, 0])); h.own = c.brig.find(e => e.type === type && e.fight === c.fights)?.id || null; c.husks.push(h); seat(c); return `The ${R.HUSKS[type].name} is winched aboard. It needs a rebuild before it can fight.`;
}
function grudge(c, s, e, u) {
  const v = e.rival ||= hunter(''); v.met++; if (v.met > 1) v.level = Math.min(3, v.level + 1);
  v.trail = Math.min(v.trail, 2) + (c.contact.k === 'trap' ? 0 : 1); v.warned = 0; if (u.st === 'down') v.trail = 0;
  const dead = s.notes.filter(n => (n.k === 'killed' || n.k === 'down') && s.units.find(z => z.id === n.by)?.side === 0 && n.of !== e.id && s.units.find(z => z.id === n.of)?.side === 1).sort((a, b) => (a.k === 'down') - (b.k === 'down'));
  const mine = s.notes.filter(n => n.k === 'down' && n.of === e.id)[0], lost = R.PARTS.find(p => p !== 'f' && !u.hp[p]), stole = s.units.find(z => z.st === 'hauled' && z.by === e.id), who = id => s.units.find(z => z.id === id)?.pilot, on = id => c.pilots.some(p => p.id === id);
  if (lost) v.scar = lost; if (e.echo) return;
  const w = words(e); if (stole) v.why = `${w.They} ${w.v('drive')} ${stole.pilot}\u2019s ${R.HUSKS[stole.type].name} now.`;
  else if (mine && on(mine.by)) { v.target = mine.by; v.why = `${who(mine.by)} shot ${w.them} down, and ${w.they} walked home across the salt.`; }
  else if (dead.length && on(dead[0].by)) { const n = pick(dead.filter(d => on(d.by))); v.target = n.by; v.why = `${w.They} watched ${who(n.by)} ${n.k === 'killed' ? 'kill' : 'bring down'} ${who(n.of)}.`; }
  else if (!v.why) v.why = `${w.They} saw what you carry, and ${w.they} ${w.v('want')} it.`;
  const seen = [...new Set(s.notes.filter(n => n.k === 'habit' && s.units.find(z => z.id === n.by)?.side === 0).map(n => n.by))].filter(id => on(id) && !v.knows.includes(id));
  if (seen.length && v.knows.length < 3) v.knows.push(pick(seen));
}
function turnTide(c) {
  c.tide++; c.wx = pick(Object.keys(TIDES).filter(k => k !== c.wx)); c.left = TIDE + (c.wx === 'slack' ? 4 : 0); c.fuel += 4; log(c, `The water draws back. ${TIDES[c.wx][0]}.`); stir(c.chart, rng, c.wx === 'song'); c.signals = []; c.path = []; c.signals.push(signal(c, 'cache'), signal(c, 'hull'));
  for (const f of FACTIONS) shift(c, f, c.wx === 'slack' ? 2 : c.wx === 'song' && f !== 'choir' ? -1 : 1); word(c, 5); spot(c);
}
function help(c) {                           // the company can always limp on: strays join, and a loaner turns up
  const got = []; while (c.pilots.filter(p => !p.away || p.away === 'out').length < 3) got.push(`${recruit(c).name} walks in off the salt looking for work.`);
  while (c.husks.filter(works).length < 3) {
    if (c.husks.length >= bayMax(c)) { c.husks.splice(c.husks.findIndex(h => !works(h)), 1); c.salvage += 3; }
    const h = husk(c, pick(Object.keys(R.STARTERS)), 1); c.husks.push(h); got.push(`A scrapper lends you a tired ${R.HUSKS[h.type].name}.`); }
  seat(c); return got;
}

// ---------- night ----------
const WARN = {
  tidewall: ['A drone hangs on the horizon, then turns back.', 'Patrol lamps keep pace with you. {n} is on the radio, reading out your heading.'],
  marrow: ['A trader says {n} was asking the colour of your paint.', 'Fresh tracks cross yours twice. {n} left a cut tow cable where you would find it.'],
  lodestar: ['Something small on four legs watches you from a ridge, then folds itself flat.', 'A star chart is nailed to the ramp. {n} has marked tomorrow’s position on it, and it is yours.'],
  choir: ['The radio plays back a gunshot you fired this morning.', '{n} is humming on the crew channel. It has heard enough gunfire to know where you are.'],
  cordite: ['Dull thumps to the south. Someone is testing charges.', 'The road ahead has been cratered. {n} signed the rubble.'],
};
export const patch = c => 1 + (post(c, 'mechanic') ? 1 : 0) + (lvl(c, 'shop') ? 1 : 0), slept = c => Math.min(HALF, c.watch) + (post(c, 'medic') ? 1 : 0);      // work through the night and nobody sleeps
// What tonight does to one hunter's trail, and why. The night itself and the Tender's warning both read this, so they cannot disagree.
const rush = c => Object.fromEntries(c.signals.filter(q => q.kind === 'convoy' && !q.team && q.days < 2).map(q => [q.foe, 1]));
export function pace(c, e, quick = rush(c)) {
  const v = e.rival, why = [], add = (t, n) => n && why.push([t, n]); if (e.echo) add('today’s gunfire', c.fought ? 2 : 0);
  else { add('every night', 1); add('your tracks from today', c.moved ? 1 : 0); add('today’s fighting', c.fought ? 1 : 0); add('an Ace was out', c.famed ? 1 : 0); add('their convoy arrives tonight', quick[e.foe] || 0); add('fog', c.wx === 'fog' ? -1 : 0); add('your picket', onJob(c, 'picket') ? -1 : 0); add('their side counts you a friend', standing(c, e.foe) === 4 ? -3 : 0); }
  const wind = stormy(c) ? 1 : 0, n = clamp(Math.max(0, v.trail - wind) + sum(why.map(w => w[1])), 0, Math.min(9, Math.min(stage(e), v.warned > 1 ? 2 : 1) * 3 + 5)); add('the storm', -wind); return { n, why };
}
// Everything that could come for you before tomorrow's work starts, worst first.
export const walled = c => c.roomed === c.day && inTown(c);
export function threats(c) {
  const sea = c.left < 2; let first = !sea; const l = rivals(c).map(e => { const low = e.rival.sated > 0, { n, why } = pace(c, e), next = walled(c) || low ? e.rival.trail : n; const near = !low && !walled(c) && next > 8, jump = near && first; if (jump) first = false; return { k: 'hunter', e, now: e.rival.trail, next, why, low, jump, held: near && !jump && (sea ? 'sea' : 'other') }; }).sort((a, b) => b.jump - a.jump || b.next - a.next);      // one ambush a night, and none on the night the sea comes back
  if (sea) l.unshift({ k: 'tide', ...landfall(c) });
  if (c.cargo?.risk && !c.cargo.hit && standing(c, c.cargo.foe) < 4) l.push({ k: 'raid', foe: c.cargo.foe, what: c.cargo.what, odds: Math.round(danger(c, { kind: 'salt' }) * 100), seen: scouted(c) });
  const p = patrols(c).sort((a, b) => far(a, c) - far(b, c))[0]; if (p && far(p, c) <= EAR + 1) l.push({ k: 'choir', d: far(p, c), x: p.x, y: p.y }); return l;
}
export function endDay(c) {
  if (c.contact || c.event) return null; const r = { day: c.day, lines: [], warn: [] }, say = (t, k = '') => r.lines.push({ t, k });
  for (const h of c.husks) if (works(h) && !h.out) { const m = huskMax(c, h); for (const p of R.PARTS) if (h.hp[p]) h.hp[p] = Math.min(m[p], h.hp[p] + patch(c)); }
  for (const p of alivePilots(c)) tire(p, -slept(c));
  for (const e of c.brig) e.held++;
  const eats = post(c, 'quartermaster') ? 0 : Math.max(0, c.pilots.filter(p => !p.away || p.away === 'out').length - fed(c)); if (eats) { const n = Math.min(c.salvage, eats); c.salvage -= n; if (n) say(`A crew this size eats. ${n} salvage goes on food and water.`); }
  const quick = rush(c); report(c, say); const picket = c.teams.some(t => t.job === 'picket');
  for (const q of [...c.signals]) if (!q.team && --q.days <= 0) {
    c.signals = c.signals.filter(z => z !== q); const F = R.FOES[q.foe].name, at = place(c, q.x, q.y).name;
    if (q.kind === 'war') say(burnOut(c, q)); else if (q.kind === 'hull') { shift(c, q.foe, 1); say(`${F} finished stripping the hull at ${at}. They are stronger for it.`, 'bad'); }
    else if (q.kind === 'convoy') say(`The convoy reached ${F}. Their hunters move faster tonight.`, 'bad');
    else if (q.kind === 'stores') { shift(c, q.foe, 1); say(`${F} filled every tank from the dump at ${at}. They are stronger for it.`, 'bad'); }
    else if (q.kind === 'distress') { for (const p of alivePilots(c)) tire(p, 1); say(`The voice from ${at} stopped at dusk. Nobody aboard says much.`, 'bad'); }
    else if (q.kind === 'rescue') { for (const p of captives(c, q)) { c.pilots = c.pilots.filter(z => z !== p); bury(c, p, q, at, { lost: true }); log(c, `${p.name} is marched beyond reach.`); for (const o of c.pilots) if (o.partner === p.id) { o.partner = null; tire(o, 3); } say(`${p.name} was moved beyond reach. The bunk stays made up.`, 'bad'); } }
    else say(`Someone else dug up the cache at ${at}.`);
  }
  for (const q of word(c, 5)) say(`Word of ${captives(c, q).map(p => p.name).join(' and ')}: ${q.foe === 'choir' ? 'seen walking with the Choir, not answering the radio' : `${R.FOES[q.foe].name} is marching them across the Pan`}.`, 'good');
  // The hunt. A trail climbs one stage a night at most, so an ambush is always announced twice.
  let jump = null;
  const safe = walled(c); if (safe && rivals(c).length) say(`You sleep behind the walls of ${here(c).name}. Nobody who wants you gets in.`, 'good');
  for (const e of rivals(c)) {
    if (safe) break; const v = e.rival, was = stage(e); if (v.sated > 0) { v.sated--; continue; } v.trail = pace(c, e, quick).n; const now = stage(e);
    if (now < 3 && (now > was || now > v.warned)) { v.warned = now; r.warn.push({ id: e.id, t: WARN[e.foe][now - 1].replace('{n}', e.name) }); }
    if (now === 3 && !jump) jump = e;
  }
  // Nobody is left in a brig for long without somebody setting out to fetch them.
  for (const e of c.brig) if (e.held > 1 && !rescuers(c, e).length && rivals(c).length < 3 && rng() < (LEAD.has(e.id) ? .6 : CAST.has(e.id) ? .45 : .3)) {
    const l = c.foes[e.foe], v = l.length && pick(l.some(z => z.mask == null) ? l.filter(z => z.mask == null) : l); if (!v) continue; unmask(c, v);
    v.rival = { ...hunter(`${words(v).They} ${words(v).v('mean')} to bring ${e.name} home.`), save: e.id }; say(`${v.name} of ${R.FOES[e.foe].name} has set out to get ${e.name} back.`, 'bad');
  }
  // Someone you left behind may come back with the Choir, moving the way they used to.
  const g = c.graves.find(z => (z.lost || z.left) && z.habit && !z.echo);
  const cold = rivals(c).filter(e => !stage(e)).sort((a, b) => a.rival.trail - b.rival.trail)[0];
  if (g && !rivals(c).some(e => e.echo) && (rivals(c).length < 3 || cold) && rng() < .6) {
    if (rivals(c).length > 2) { cold.rival = null; say(`${cold.name} has given up looking for you.`); }
    const id = g.echo = g.id = 'e' + c.next++, old = c.pilots.find(p => p.id === g.partner && !p.away);
    c.foes.choir.push({ id, name: `Echo of ${g.name}`, type: pick(Object.keys(R.HUSKS).filter(t => R.HUSKS[t].sheet === 'choir')), foe: 'choir', ...who(g), habit: g.habit, echo: id,
      rival: hunter(`It fights the way ${g.name} did, before you left them at ${g.at}.`, old?.id) });
    say(`${g.name}\u2019s voice is on the old channel tonight, reading out their own callsign. There is an Echo in the Choir.`, 'bad');
  }
  for (const t of help(c)) say(t, 'good');
  if (rng() < .3) c.note = Math.max(0, c.note - 1);
  if (c.day % 4 === 0) for (const f of LIVING) if (c.rep[f]) c.rep[f] -= Math.sign(c.rep[f]);
  const news = dispute(c) || war(c); if (news) say(news.t);
  if (roam(c)) say('The Choir heard your guns. One of its patrols has turned this way.', 'bad');
  for (const t of c.teams.filter(z => ERRANDS[z.job])) home_(c, t, say); c.left--; c.day++; c.watch = DAY; c.moved = c.fought = c.famed = c.coasted = 0;
  if (c.day > 2 && rng() < .2) { c.storm = c.day; say('A salt storm is blowing in. Fights today will be at close range, and it buries your tracks.', 'bad'); }
  if (c.slump > 1) { c.salvage += 3; say('Word of your losses gets around. A drift market sends 3 salvage and no bill.', 'good'); }
  if (!c.fuel) { c.fuel = 1; say('With the tanks dry, the crew siphons 1 fuel out of old wrecks.'); }
  while (c.signals.filter(q => q.kind !== 'rescue' && q.kind !== 'war' && !q.team).length < 4 + (lvl(c, 'mast') > 1 ? 1 : 0)) c.signals.push(signal(c, pick(['cache', 'hull', 'hull', 'convoy', 'convoy', 'stores', 'stores', 'distress'])));
  const open = c.signals.filter(q => q.d && q.kind !== 'war' && !q.team); if (!open.some(q => q.d < 3) && open.length) { const q = open.filter(z => z.kind !== 'rescue').at(-1); if (q) { q.d = 1 + rnd(2); q.n = count(q.d, q.kind); q.why = GUARD[q.d]; } }      // there is always something a small squad can do
  if (c.cargo && c.cargo.by < c.day) { say(`Nobody at ${place(c, c.cargo.x, c.cargo.y).name} is waiting for ${c.cargo.what} any more.`, 'bad'); c.cargo = null; }
  spot(c);
  if (c.left <= 0) { say('The horizon has gone white. The sea is coming back, and there is only so much high ground.', 'bad'); tide(c); }
  else if (jump) { say(`${jump.name} has found you.`, 'bad'); const d = clamp(2 + jump.rival.level + (c.power[jump.foe] > 2 ? 1 : 0) - ((c.slump || 0) > 1 ? 1 : 0), 1, 5); contact(c, 'ambush', jump.foe, scared(c, COUNT[d]), { lead: jump.id, first: picket ? 0 : 1, d, why: [jump.rival.level ? LEARNED(jump) : 'They picked the ground and the hour.', c.power[jump.foe] > 2 && `${R.FOES[jump.foe].name} is strong, which makes it a step harder.`, lvl(c, 'guns') && 'Your deck guns scared some off.'].filter(Boolean).join(' ') }); }
  c.report = r; return r;
}

// ---------- teams ----------
// Anyone with a machine and nothing to do can be sent out without the Tender. Nobody dies on an away job, but they can be caught.
// An errand is back by morning and always comes off. A mission is judged on who you send against how hard it is, never the other way round.
export const TEAM = 3, ERRANDS = {
  scavenge: ['Pick over the wrecks', 'cargo', n => `${1 + n} salvage by morning`], siphon: ['Siphon old tanks', 'fuel', n => `${n} fuel by morning`], picket: ['Stand picket', 'eye', () => 'Hunters gain 1 less tonight, and none of them can surprise you'],
  scouts: ['Scout the signals', 'scout', n => `The nearest ${2 * n} unread signals, read by morning`], guard: ['Guard the load', 'cargo', n => `Raiders are ${n > 1 ? 'a quarter' : 'half'} as likely until morning, and cannot surprise you`],
};
const onJob = (c, job) => sum(c.teams.filter(t => t.job === job).map(t => t.ids.length));
export const RANGE = c => 5 + (lvl(c, 'mast') > 1 ? 2 : 0), teamMax = (c, job) => { const q = c.signals.find(z => z.id === job); return ERRANDS[job] ? 2 : q?.kind === 'war' ? Math.min(TEAM, PICKS - (q.picks || 0)) : TEAM; }, inTeam = (c, t) => t.ids.map(id => c.husks.find(h => h.id === id)).filter(Boolean);
export const nightsOut = (c, q) => far(q, c) > 3 ? 2 : 1;
const sound = (c, h) => { const m = huskMax(c, h); return sum(R.PARTS.map(p => h.hp[p])) / sum(R.PARTS.map(p => m[p])); };
const punch = (c, h) => { const p = pilotOf(c, h); return (1.4 + .35 * rank(p) + (R.seated(p, h.type) ? .15 : 0) + (R.armed(p, h.type, armsOf(h)) ? .15 : 0)) * (.5 + .5 * sound(c, h)) - (shaken(p) ? .4 : 0); };
export function odds(c, q, ids) {            // chances out of 100: it works, or somebody is taken
  if (!ids.length) return { win: 0, taken: 0 }; if (q.kind === 'war') { const n = risk(c, { picks: (q.picks || 0) + ids.length - 1 }); return { win: 100 - n, taken: Math.round(n * .4) }; }      // every machine is another trip
  const need = q.kind === 'cache' ? .8 : q.n * .62 + q.d * .3, k = sum(ids.map(id => punch(c, c.husks.find(h => h.id === id)))) / need;
  const win = clamp(Math.round(50 + (k - 1) * 70), 5, 95); return { win, taken: q.kind === 'cache' ? 0 : Math.round((100 - win) * .4) };
}
const unread = c => c.signals.filter(q => !q.seen && far(q, c) <= RANGE(c)).sort((a, b) => far(a, c) - far(b, c));
// Why this job cannot be done, or null if it can.
export function barred(c, job) {
  if (c.contact || c.event) return 'Not now'; if (c.watch < HALF) return 'Too late tonight'; if (ready(c).length < 2) return 'Someone has to stay with the Tender';
  if (ERRANDS[job]) return c.teams.some(t => t.job === job) ? 'Already out' : job === 'guard' && (!c.cargo?.risk || c.cargo.hit) ? 'No load worth stealing' : job === 'scouts' && !unread(c).length ? 'Nothing unread in range' : null; const q = c.signals.find(z => z.id === job); return !q ? 'It is gone' : q.team ? 'A team is on it' : far(q, c) > RANGE(c) ? 'Too far for a team' : q.days < nightsOut(c, q) ? 'It would be gone' : (q.picks || 0) >= PICKS ? 'Nothing left within reach' : null;
}
export function send(c, job, ids) {
  ids = [...new Set(ids)]; const l = ready(c).filter(h => ids.includes(h.id)); if (barred(c, job) || !l.length || l.length !== ids.length || l.length > teamMax(c, job) || ready(c).length - l.length < 1) return null;
  const q = c.signals.find(z => z.id === job), t = { id: 't' + c.next++, job, ids, nights: q ? nightsOut(c, q) : 1, ...(q ? { ...odds(c, q, ids), at: place(c, q.x, q.y).name } : {}) }; c.teams.push(t); if (q) q.team = t.id;
  for (const h of l) { h.out = t.id; pilotOf(c, h).away = 'out'; } return `${names(l.map(h => pilotOf(c, h).name))} ${l.length > 1 ? 'walk' : 'walks'} down the ramp. Back ${t.nights > 1 ? `in ${t.nights} days` : 'by morning'}.`;
}
const names = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0];
function home_(c, t, say) {                  // everyone still with the team climbs back aboard
  const l = inTeam(c, t); c.teams = c.teams.filter(z => z !== t); for (const h of l) { h.out = null; const p = pilotOf(c, h); if (p?.away === 'out') p.away = null; if (p && ERRANDS[t.job]) tire(p, 1); }
  const n = l.length, who_ = names(l.map(h => pilotOf(c, h)?.name).filter(Boolean)); if (t.job === 'scavenge') { c.salvage += 1 + n; say(`${who_} ${n > 1 ? 'come' : 'comes'} back dusty, with ${1 + n} salvage.`, 'good'); } else if (t.job === 'siphon') { c.fuel += n; say(`${who_} ${n > 1 ? 'roll' : 'rolls'} ${n} fuel up the ramp.`, 'good'); } else if (t.job === 'picket') say(`${who_} ${n > 1 ? 'keep' : 'keeps'} watch until dawn. Nobody gets close without being seen.`, 'good');
  else if (t.job === 'scouts') { const q = unread(c).slice(0, 2 * n); read(c, q); say(`${who_} ${n > 1 ? 'come' : 'comes'} back with ${q.length ? `${some(q.length, 'signal')} read. You will have the first move there` : 'nothing new to report'}.`, 'good'); }
  else if (t.job === 'guard') say(`${who_} ${n > 1 ? 'ride' : 'rides'} back in off the road.`);
}
function report(c, say) {                    // what became of the teams on missions
  for (const t of [...c.teams]) {
    if (ERRANDS[t.job] || --t.nights > 0) continue; const q = c.signals.find(z => z.id === t.job), l = inTeam(c, t), crew = l.map(h => pilotOf(c, h)), who_ = names(crew.map(p => p.name)); home_(c, t, say); if (!q) { say(`${who_} ${crew.length > 1 ? 'come' : 'comes'} back from ${t.at}. There was nothing left there.`); continue; }
    const edges = q.kind === 'war', foe = edges ? (q.foe === 'choir' ? q.vs : q.foe) : q.foe; if (edges) { q.team = null; q.picks = Math.min(PICKS, (q.picks || 0) + l.length); } else { c.signals = c.signals.filter(z => z !== q); if (q.kind !== 'cache') c.fights = (c.fights || 0) + 1; }
    const roll = rng() * 100, won = roll < t.win, lost = !won && roll >= 100 - t.taken, F = R.FOES[foe].name, many = crew.length > 1;
    const knock = (h, n) => { for (; n > 0; n--) { const p = pick(R.PARTS); h.hp[p] = Math.max(p === 'f' ? 1 : 0, h.hp[p] - 1 - rnd(2)); } }; if (q.kind !== 'cache' && !(edges && won)) for (const h of l) knock(h, won ? rnd(q.d + 1) : 3 + rnd(3));
    for (const p of crew) { p.sorties++; tire(p, won ? q.kind === 'cache' || edges ? 0 : 1 : 3); } for (const h of l) h.sorties++;
    if (!won) {
      let t_ = `${who_} ${many ? 'come' : 'comes'} back from ${t.at} shot up and empty-handed. ${edges ? 'Somebody saw them at it.' : `${q.n} of them was too many.`}`; if (edges) swing(c, foe, -1);
      if (lost) { const h = pick(l), p = pilotOf(c, h); p.away = 'held'; p.by = foe; h.pilot = null; h.hp = Object.fromEntries(R.PARTS.map(k => [k, 0])); t_ = `It went badly at ${t.at}. ${p.name} was taken by ${F}. ${many ? 'The others dragged' : 'A passing hauler brings'} the wreck home.`; log(c, `${p.name} is taken by ${F} at ${t.at}.`); }
      say(t_, 'bad'); continue;
    }
    const s0 = c.salvage, f0 = c.fuel, out = { won: [], news: [], rep: [] }, more = []; let tail = '';
    if (q.kind === 'cache') { c.salvage += 3 + rnd(3); c.fuel += rnd(3); } else if (edges) for (const _ of l) more.push(...pickings(c, q).filter(z => /^a wrecked/.test(z))); else {
      reap(c, q.foe, q.kind, { down: q.n, field: true, job: true }, out); gossip(c, q.foe, out); if (q.kind === 'distress') out.news.push(caller(c));
      for (const p of crew) if (gain(c, p, 1 + Math.ceil(q.d / 2))) out.news.push(`${p.name} is ${RANKS[rank(p)]} now.`);
      if (q.kind === 'rescue') { const f = captives(c, q); for (const p of f) { p.away = null; p.strain = 6; } if (f.length) out.news.push(`${names(f.map(p => p.name))} ${f.length > 1 ? 'are' : 'is'} home.`); }
      for (const z of drops(c, q.foe, Array.from({ length: q.n }, () => ({ type: pick(Object.keys(R.HUSKS).filter(k => R.HUSKS[k].sheet === q.foe)) })), q.d, q.d > 3)) out.news.push(z.t.replace('Your crew cuts', 'They cut'));
      tail = [...out.news, ...(out.rep.length ? [`Standing: ${out.rep.map(z => `${R.FOES[z.f].name} ${z.n > 0 ? '+' : '−'}${Math.abs(z.n)}`).join(', ')}.`] : [])].map(z => ' ' + z).join('');
    }
    const bits = [goods(c.salvage - s0, c.fuel - f0), ...more];
    say(`${who_} ${many ? 'are' : 'is'} back from ${t.at} with ${names(bits)}.${tail}`, 'good');
  }
  seat(c);
}
