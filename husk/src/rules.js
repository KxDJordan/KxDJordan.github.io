// HUSK battle rules. Pure data + functions, no DOM: every action mutates the state
// and returns a list of events for the renderer to play back.

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];           // N E S W
export const PARTS = ['f', 'la', 'ra', 'll', 'rl'];
export const PART_NAME = { f: 'Frame', la: 'Left arm', ra: 'Right arm', ll: 'Left leg', rl: 'Right leg' };

// part: which part(s) must survive for the weapon to work. ap: cost, never below 1.
// opt: range before the long-range penalty. area: hits a plus-shaped blast, no roll to hit.
export const HUSKS = {};

// `limbs` weapons never strike the frame first.
const kin = (row, name, role, move, f, arm, leg, weapons, more) => ({ row, name, role, frameAp: 1, legAp: 1, move, hp: { f, la: arm, ra: arm, ll: leg, rl: leg }, weapons, ...more });
const blade = (name, part, ap, dice, dmg, note, more) => ({ name, part: [part], ap, dice, dmg, opt: 1, max: 1, melee: true, note, ...more });
// The Tidewall Authority: riot shields, issue rifles and dredging gear painted for war.
Object.assign(HUSKS, {
  warden: kin(0, 'Warden', 'Light rifle', 3, 7, 3, 3, [{ name: 'Rifle', part: ['ra'], ap: 1, dice: 2, dmg: 2, opt: 6, max: 10, note: 'Reliable at range' },
    { name: 'Grenade', part: ['la'], ap: 2, dice: 1, dmg: 2, opt: 5, max: 5, area: true, indirect: true, note: 'Blast, always hits, no line of sight needed' }]),
  skimmer: kin(1, 'Skimmer', 'Fast gunner', 3, 7, 3, 3, [{ name: 'Twin machine pistols', part: ['la', 'ra'], ap: 1, dice: 4, dmg: 1, opt: 3, max: 6, noAim: true, note: 'Two-handed: lost with either arm' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  stormglass: kin(2, 'Stormglass', 'Machine gunner', 2, 8, 4, 5, [{ name: 'Drum gun', part: ['la', 'ra'], ap: 1, dice: 4, dmg: 1, opt: 5, max: 8, note: 'Two-handed: lost with either arm' },
    blade('Stomp', 'rl', 1, 1, 3, 'Melee')]),
  breakwater: kin(3, 'Breakwater', 'Shield', 2, 9, 4, 5, [{ name: 'Carbine', part: ['ra'], ap: 1, dice: 3, dmg: 1, opt: 4, max: 7, note: 'Quick burst' },
    blade('Shield bash', 'la', 1, 1, 2, 'Pushes 1 tile', { push: true }),
    { name: 'Missile box', part: ['f'], ap: 2, dice: 2, dmg: 1, opt: 10, max: 10, min: 4, indirect: true, noAim: true, note: 'Ignores cover, needs a spotter' }], { shield: 'la' }),
  deluge: kin(4, 'Deluge', 'Heavy gunner', 1, 11, 6, 6, [{ name: 'Rotary cannon', part: ['la', 'ra'], ap: 2, dice: 5, dmg: 1, opt: 4, max: 7, noAim: true, note: 'Two-handed: lost with either arm' },
    { name: 'Missile box', part: ['f'], ap: 2, dice: 3, dmg: 1, opt: 10, max: 10, min: 4, indirect: true, noAim: true, note: 'Ignores cover, needs a spotter' }]),
  dredger: kin(5, 'Dredger', 'Siege drill', 2, 11, 7, 6, [blade('Siege drill', 'ra', 2, 3, 2, 'Three grinding bites'),
    { name: 'Carbine', part: ['la'], ap: 1, dice: 3, dmg: 1, opt: 4, max: 7, note: 'Quick burst' }]),
});
HUSKS.breakwater.hp.la = 8;

// House Marrow, a Keel family: swordsmen. Not one of them carries a gun, so they cross the ground fast.
Object.assign(HUSKS, {
  assassin: kin(0, 'Assassin', 'Twin daggers', 3, 7, 3, 3, [blade('Twin daggers', 'ra', 1, 2, 2, 'Two-handed. Two quick cuts', { part: ['la', 'ra'] }),
    blade('Dagger', 'la', 1, 1, 2, 'One blade, if the other arm is gone')]),
  duelist: kin(1, 'Duelist', 'Katana', 3, 7, 3, 3, [blade('Katana', 'ra', 1, 1, 5, 'Two-handed. One clean cut', { part: ['la', 'ra'] }),
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  stalker: kin(2, 'Stalker', 'Bladed spear', 3, 9, 4, 5, [blade('Bladed spear', 'ra', 1, 1, 4, 'Two-handed. Reaches 2 tiles in a straight line', { part: ['la', 'ra'], opt: 2, max: 2 }),
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  reaper: kin(3, 'Reaper', 'Limb cutter', 3, 9, 4, 5, [blade('Twin crescent blades', 'ra', 1, 2, 3, 'Two-handed. Takes legs, not frames', { part: ['la', 'ra'], limbs: true }),
    blade('Crescent blade', 'la', 1, 1, 2, 'One blade, if the other arm is gone', { limbs: true })]),
  samurai: kin(4, 'Samurai', 'Odachi', 2, 10, 6, 6, [blade('Odachi', 'ra', 1, 1, 6, 'Two-handed. A long heavy cut', { part: ['la', 'ra'] }),
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  executioner: kin(5, 'Executioner', 'Greatsword', 2, 11, 6, 6, [blade('Greatsword', 'ra', 2, 1, 7, 'Two-handed. Pushes 1 tile', { part: ['la', 'ra'], push: true }),
    blade('Stomp', 'rl', 1, 1, 3, 'Melee')]),
});

// House Cordite, a Keel family: demolition and heavy guns. `raze` blasts clear cover, drop towers and collapse the ground.
Object.assign(HUSKS, {
  linstock: kin(0, 'Linstock', 'Anti-materiel rifle', 3, 7, 3, 3, [{ name: 'Anti-materiel rifle', part: ['la', 'ra'], ap: 2, dice: 1, dmg: 4, opt: 10, max: 14, pierce: true, note: 'Two-handed. Punches straight through cover' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  tocsin: kin(1, 'Tocsin', 'Twin machine guns', 3, 7, 3, 3, [{ name: 'Twin belt-fed guns', part: ['la', 'ra'], ap: 2, dice: 5, dmg: 1, opt: 3, max: 6, noAim: true, note: 'Two-handed: lost with either arm' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  sapper: kin(2, 'Sapper', 'Mortar and cannon', 2, 8, 4, 4, [{ name: 'Mortar', part: ['f'], ap: 2, dice: 1, dmg: 2, opt: 7, max: 7, min: 2, area: true, indirect: true, raze: true, note: 'Blast, always hits, levels the ground' },
    { name: 'Hand cannon', part: ['la', 'ra'], ap: 1, dice: 1, dmg: 3, opt: 4, max: 6, note: 'Two-handed: lost with either arm' }]),
  mantlet: kin(3, 'Mantlet', 'Blast shield', 2, 8, 5, 5, [{ name: 'Assault cannon', part: ['ra'], ap: 2, dice: 1, dmg: 4, opt: 4, max: 7, note: 'One heavy shell' },
    blade('Shield bash', 'la', 1, 1, 2, 'Pushes 1 tile', { push: true })], { shield: 'la' }),
  carillon: kin(4, 'Carillon', 'Howitzer', 1, 10, 6, 6, [{ name: 'Howitzer', part: ['f'], ap: 2, dice: 1, dmg: 2, opt: 12, max: 12, min: 4, area: true, indirect: true, noAim: true, note: 'Blast, always hits, no line of sight needed' },
    { name: 'Autocannon', part: ['la', 'ra'], ap: 1, dice: 3, dmg: 1, opt: 3, max: 5, note: 'Two-handed: lost with either arm' }]),
  siegework: kin(5, 'Siegework', 'Twin siege cannons', 1, 10, 6, 6, [{ name: 'Twin siege cannons', part: ['f'], ap: 3, dice: 1, dmg: 2, opt: 12, max: 12, min: 2, area: true, raze: true, noAim: true, note: 'Takes all 3 AP, so it needs both legs. Blast, always hits, levels the ground' },
    { name: 'Autocannon', part: ['la', 'ra'], ap: 1, dice: 3, dmg: 1, opt: 3, max: 5, note: 'Two-handed: lost with either arm' }]),
});

// The Choir: machines with nobody inside. They go by sound (see `heard`), and nothing climbs out when one falls.
Object.assign(HUSKS, {
  needle: kin(0, 'Needle', 'Light marksman', 3, 6, 3, 3, [{ name: 'Precision particle rifle', part: ['la', 'ra'], ap: 2, dice: 1, dmg: 4, opt: 10, max: 14, pierce: true, note: 'Two-handed. Burns straight through cover' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  cantor: kin(1, 'Cantor', 'Twin blades', 3, 7, 3, 3, [blade('Twin plasma blades', 'ra', 1, 2, 2, 'Two-handed. Both blades, silent and clean', { part: ['la', 'ra'] }),
    blade('Plasma blade', 'la', 1, 1, 2, 'One blade, if the other arm is gone')]),
  resonant: kin(2, 'Resonant', 'Particle accelerator', 2, 8, 4, 5, [{ name: 'Particle accelerator', part: ['la', 'ra'], ap: 2, dice: 1, dmg: 5, opt: 7, max: 11, pierce: true, note: 'Two-handed. Burns straight through cover' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  vesper: kin(3, 'Vesper', 'Shield bearer', 2, 8, 5, 4, [{ name: 'Plasma sidearm', part: ['ra'], ap: 1, dice: 2, dmg: 2, opt: 3, max: 5, note: 'Two hot bolts' },
    blade('Shield bash', 'la', 1, 1, 2, 'Pushes 1 tile', { push: true })], { shield: 'la' }),
  chorus: kin(4, 'Chorus', 'Plasma cannon', 1, 11, 6, 6, [{ name: 'Multi-emitter plasma cannon', part: ['la', 'ra'], ap: 2, dice: 3, dmg: 2, opt: 5, max: 9, noAim: true, note: 'Two-handed: lost with either arm' },
    blade('Stomp', 'rl', 1, 1, 3, 'Melee')]),
  cathedral: kin(5, 'Cathedral', 'Lance and gravity', 2, 10, 6, 6, [blade('Energy lance', 'ra', 1, 1, 4, 'Reaches 2 tiles in a straight line', { opt: 2, max: 2 }),
    { name: 'Gravity emitter', part: ['la'], ap: 1, dice: 2, dmg: 1, opt: 4, max: 5, fx: 'stag', pull: true, note: 'Drags the target up to 2 tiles closer' }]),
});

// House Lodestar, a Keel family of navigators: beams, rails, and a drone folded up in the back of every machine (`bay`, see DRONES).
Object.assign(HUSKS, {
  sunray: kin(0, 'Sunray', 'Laser carbine', 3, 6, 3, 3, [{ name: 'Laser carbine', part: ['la', 'ra'], ap: 1, dice: 3, dmg: 1, opt: 4, max: 7, energy: true, note: 'Two-handed: lost with either arm' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })], { bay: 'sextant' }),
  flare: kin(1, 'Flare', 'Dual pulse emitters', 3, 6, 3, 3, [{ name: 'Dual pulse emitters', part: ['la', 'ra'], ap: 1, dice: 4, dmg: 1, opt: 3, max: 5, energy: true, noAim: true, note: 'Two-handed: lost with either arm' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })], { bay: 'picket' }),
  prism: kin(2, 'Prism', 'Beam rifle', 2, 8, 4, 4, [{ name: 'Precision beam rifle', part: ['la', 'ra'], ap: 2, dice: 1, dmg: 4, opt: 9, max: 12, pierce: true, energy: true, note: 'Two-handed. Burns straight through cover' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })], { bay: 'picket' }),
  halo: kin(3, 'Halo', 'Shield and blaster', 2, 8, 5, 4, [{ name: 'Blaster', part: ['ra'], ap: 1, dice: 1, dmg: 3, opt: 4, max: 6, energy: true, note: 'One hot bolt' },
    blade('Shield bash', 'la', 1, 1, 2, 'Pushes 1 tile', { push: true })], { shield: 'la', bay: 'chandler' }),
  helios: kin(4, 'Helios', 'Plasma accelerator', 1, 10, 6, 6, [{ name: 'Plasma accelerator', part: ['f'], ap: 2, dice: 2, dmg: 2, opt: 5, max: 8, energy: true, noAim: true, note: 'Shoulder-mounted: works with both arms gone' },
    { name: 'Heavy blaster', part: ['la', 'ra'], ap: 1, dice: 1, dmg: 3, opt: 3, max: 5, energy: true, note: 'Two-handed: lost with either arm' }], { bay: 'bolide' }),
  solstice: kin(5, 'Solstice', 'Twin particle cannons', 1, 10, 6, 6, [{ name: 'Twin particle cannons', part: ['la', 'ra'], ap: 3, dice: 2, dmg: 3, opt: 12, max: 16, pierce: true, noAim: true, energy: true, note: 'Takes all 3 AP. Goes straight through cover' },
    blade('Stomp', 'rl', 1, 1, 3, 'Melee')], { bay: 'perseid' }),
});

// The player's own: twelve independent machines, painted in the company's colours. A new company is dealt five of them (see `deal`).
Object.assign(HUSKS, {
  drifter: kin(0, 'Drifter', 'Light skirmisher', 3, 7, 3, 3, [{ name: 'Assault carbine', part: ['la', 'ra'], ap: 1, dice: 4, dmg: 1, opt: 5, max: 7, note: 'Two-handed. Quick burst' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  magpie: kin(1, 'Magpie', 'Light duelist', 3, 7, 3, 3, [blade('Twin blades', 'ra', 1, 2, 3, 'Two-handed. Two quick cuts', { part: ['la', 'ra'] }),
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  mirage: kin(2, 'Mirage', 'Medium marksman', 2, 8, 4, 4, [{ name: 'Energy rifle', part: ['la', 'ra'], ap: 2, dice: 1, dmg: 4, opt: 10, max: 14, pierce: true, energy: true, note: 'Two-handed. Burns straight through cover' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  redoubt: kin(3, 'Redoubt', 'Medium shotgun and shield', 2, 9, 5, 5, [{ name: 'Shotgun', part: ['ra'], ap: 1, dice: 2, dmg: 2, opt: 3, max: 5, noAim: true, note: 'Two loads of shot, best up close' },
    blade('Shield bash', 'la', 1, 1, 2, 'Pushes 1 tile', { push: true })], { shield: 'la' }),
  broadside: kin(4, 'Broadside', 'Heavy fire support', 1, 10, 6, 6, [{ name: 'Rotary cannon', part: ['la', 'ra'], ap: 2, dice: 5, dmg: 1, opt: 4, max: 7, noAim: true, note: 'Two-handed. Storm of fire' },
    { name: 'Missile pods', part: ['f'], ap: 2, dice: 3, dmg: 1, opt: 12, max: 12, min: 4, indirect: true, noAim: true, note: 'Ignores cover, needs a spotter' }]),
  haymaker: kin(5, 'Haymaker', 'Heavy brawler', 2, 10, 6, 6, [blade('Warhammer', 'ra', 1, 1, 5, 'Pushes 1 tile', { push: true }),
    { name: 'Arm cannon', part: ['la'], ap: 1, dice: 1, dmg: 3, opt: 4, max: 7, note: 'One solid shot' }]),
  heron: kin(6, 'Heron', 'Light rocketeer', 3, 7, 3, 3, [{ name: 'Burst rifle', part: ['ra'], ap: 1, dice: 3, dmg: 1, opt: 6, max: 9, note: 'Three-round burst' },
    { name: 'Rocket launcher', part: ['la'], ap: 2, dice: 1, dmg: 4, opt: 5, max: 8, noAim: true, note: 'One rocket, straight ahead' }]),
  avocet: kin(7, 'Avocet', 'Light fencer', 3, 7, 3, 3, [blade('Rapier', 'ra', 1, 1, 4, 'Long, thin and exact. Reaches 2 tiles', { opt: 2, max: 2 }),
    blade('Buckler punch', 'la', 1, 1, 2, 'Pushes 1 tile', { push: true })], { shield: 'la' }),
  thresher: kin(8, 'Thresher', 'Medium gunner', 2, 8, 4, 5, [{ name: 'Twin machine guns', part: ['la', 'ra'], ap: 1, dice: 5, dmg: 1, opt: 4, max: 7, noAim: true, note: 'Belt-fed, one in each hand' },
    blade('Shoulder charge', 'f', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  dynamo: kin(9, 'Dynamo', 'Medium coil gunner', 2, 8, 5, 4, [{ name: 'Coil cannon', part: ['la', 'ra'], ap: 2, dice: 1, dmg: 5, opt: 7, max: 10, energy: true, pierce: true, note: 'Two-handed. A bolt that goes through cover' },
    blade('Kick', 'rl', 1, 1, 2, 'Pushes 1 tile', { push: true })]),
  longshore: kin(10, 'Longshore', 'Heavy breaker', 1, 12, 7, 7, [blade('Crushing claw', 'ra', 1, 1, 5, 'Closes on a limb and does not let go'),
    { name: 'Shoulder cannon', part: ['f'], ap: 2, dice: 1, dmg: 4, opt: 6, max: 9, note: 'One heavy shell' }]),
  pelter: kin(11, 'Pelter', 'Heavy bombardier', 1, 10, 6, 6, [{ name: 'Autocannon', part: ['la', 'ra'], ap: 1, dice: 2, dmg: 2, opt: 5, max: 9, noAim: true, note: 'Two-handed. Heavy shells, two at a time' },
    { name: 'Missile batteries', part: ['f'], ap: 2, dice: 4, dmg: 1, opt: 12, max: 12, min: 4, indirect: true, noAim: true, note: 'Ignores cover, needs a spotter' }]),
});
for (const [sheet, types] of Object.entries({ tidewall: ['warden', 'skimmer', 'stormglass', 'breakwater', 'deluge', 'dredger'], marrow: ['assassin', 'duelist', 'stalker', 'reaper', 'samurai', 'executioner'],
  cordite: ['linstock', 'tocsin', 'sapper', 'mantlet', 'carillon', 'siegework'], choir: ['needle', 'cantor', 'resonant', 'vesper', 'chorus', 'cathedral'], lodestar: ['sunray', 'flare', 'prism', 'halo', 'helios', 'solstice'], free: ['drifter', 'magpie', 'mirage', 'redoubt', 'broadside', 'haymaker', 'heron', 'avocet', 'thresher', 'dynamo', 'longshore', 'pelter'] })) for (const t of types) Object.assign(HUSKS[t], { sheet, grid: [5, types.length] });      // a row to a machine, and a fifth picture each: the wreck
// What a machine weighs and what kind of weapon each one is: pilots specialise in one of each.
const WEIGHT = { light: 'warden skimmer assassin duelist linstock tocsin sunray flare needle cantor drifter magpie heron avocet', medium: 'breakwater stormglass stalker reaper sapper mantlet prism halo resonant vesper redoubt mirage thresher dynamo',
  heavy: 'deluge dredger samurai executioner carillon siegework helios solstice chorus cathedral broadside haymaker longshore pelter' };
for (const h of Object.keys(HUSKS)) {
  HUSKS[h].cls = Object.keys(WEIGHT).filter(k => WEIGHT[k].split(' ').includes(h));
  for (const w of HUSKS[h].weapons) w.holds = !!w.melee && !/kick|stomp|palm|bash|charge$|^fists$/i.test(w.name);      // made for close work, so it controls the ground around it
  for (const w of HUSKS[h].weapons) w.cls = w.melee ? 'melee' : /pistol|carbine|sidearm|blaster|pulse emitter/i.test(w.name) ? 'light' : /rifle/i.test(w.name) || (w.ap === 1 && !w.area) ? 'medium' : 'heavy';
}
// Every machine has been redrawn, in three goes: saves from before then are carried over to whichever new machine comes closest.
const RECAST = [
  [{ cantor: 'resonant', vesper: 'cantor', antiphon: 'cathedral', chantry: 'vesper', requiem: 'chorus' },
    { 'skimmer:0': 'breakwater:0', 'skimmer:1': 'wrecklight:1', 'stormglass:0': 'haymaker:0', 'cantor:0': 'stormglass:0', 'vesper:0': 'gnomon:0', 'chantry:0': 'pelter:0', 'requiem:0': 'resonant:0' }],
  [{ gaff: 'assassin', wrecklight: 'duelist', boarder: 'stalker', flenser: 'reaper', shipbreaker: 'executioner', sledge: 'tocsin', vernier: 'sunray', azimuth: 'prism', gnomon: 'halo', zenith: 'helios', polestar: 'solstice' },
    { 'gaff:0': 'drifter:1', 'gaff:1': 'magpie:0', 'wrecklight:0': 'magpie:0', 'wrecklight:1': 'drifter:1', 'boarder:0': 'redoubt:0', 'flenser:0': 'breakwater:0', 'flenser:1': 'redoubt:0', 'shipbreaker:0': 'redoubt:0', 'shipbreaker:1': 'magpie:0', 'sapper:0': 'pelter:0', 'sapper:1': 'magpie:0',
      'sledge:0': 'redoubt:0', 'siegework:0': 'linstock:0', 'vernier:0': 'halo:0', 'vernier:1': 'magpie:1', 'azimuth:0': 'prism:0', 'gnomon:0': 'magpie:1', 'polestar:0': 'solstice:0' }],
  [{ palisade: 'redoubt' },
    { 'drifter:0': 'breakwater:0', 'drifter:1': 'assassin:1', 'heron:0': 'linstock:0', 'redoubt:0': 'haymaker:0', 'palisade:0': 'stalker:0', 'pelter:0': 'halo:0', 'magpie:0': 'breakwater:0', 'magpie:1': 'haymaker:0', 'haymaker:0': 'mantlet:0' }],
];
export const CAST = 5;       // the fifth is the same machines with new HP: whatever a saved one still has is brought up to the new full
const each = (o, f) => { if (o && typeof o === 'object') { for (const k of Object.keys(o)) each(o[k], f); f(o); } };
// from: the cast the save was made with. Returns any fitted weapon the new machine has no hand for.
export function recast(all, from = 1) {
  const loose = [], fresh = new Set();
  for (const [was, had] of RECAST.slice(from - 1)) each(all, o => { for (const k of Object.keys(o)) if (typeof o[k] === 'string' && Object.hasOwn(had, o[k])) o[k] = had[o[k]]; if (Array.isArray(o.rigs)) o.rigs = o.rigs.map(t => was[t] || t); if (Object.hasOwn(was, o.type)) { o.type = was[o.type]; fresh.add(o); } });
  each(all, o => {
    const h = Object.hasOwn(HUSKS, o.type) && HUSKS[o.type]; if (!h?.grid) return; if (fresh.has(o) && o.max) o.max = { ...h.hp };
    if (o.hp && (fresh.has(o) || !o.max)) for (const p of PARTS) o.hp[p] = Math.min(o.hp[p], h.hp[p]);
    if (o.hp && !o.max) for (const p of PARTS) if (o.hp[p] > 0) o.hp[p] = h.hp[p];
    if (o.guns) for (const [i, v] of Object.entries(o.guns)) if (!takes(o.type, +i, v)) { delete o.guns[i]; loose.push(v); }
  });
  return loose;
}
// Status effects. A critical from the right weapon brings one on (see `causes`); it lasts to the end of the victim's next turn.
export const STATUS = {
  burn: ['Burning', 'Loses 1 frame HP at the end of its turn, twice. Fire never finishes a machine off.', '1 frame damage as its turn ends'],
  shock: ['Shocked', 'Drops overwatch and evasion at once. Cannot aim, watch, control ground or use its habit.', 'no aim, overwatch, control or habit'],
  leak: ['Leaking', 'Its first move of the turn goes 1 tile shorter.', 'first move 1 tile shorter'],
  stag: ['Staggered', 'Has 1 AP less on its next turn, and controls no ground until then.', '1 AP less next turn, no control'],
  breach: ['Breached', 'Every attack against it is one step easier.', 'easier to hit'],
  pin: ['Suppressed', 'Its own attacks are one step harder.', 'its attacks are harder'],
};
const SMASH = /bash|sledge|hammer|fist|stomp|maul|kick|claw|gauntlet|charge|palm/i;
for (const h of Object.values(HUSKS)) for (const w of h.weapons)
  w.fx ??= w.indirect || w.area ? 'burn' : w.energy || (h.sheet === 'choir' && !SMASH.test(w.name)) || /energy/i.test(w.name) ? 'shock' : w.melee ? SMASH.test(w.name) ? 'stag' : 'leak' : w.dice > 2 ? 'pin' : 'breach';
export const causes = w => w.marks ? 'any hit' : w.area ? 'the middle tile' : w.fx === 'pin' ? '3 hits' : 'a critical';                                 // what brings it on
export const ails = u => Object.keys(STATUS).filter(k => k === 'stag' ? u.stag : u.fx?.[k] > 0);
export const ill = (u, k) => u.fx?.[k] > 0;
// The hauler: yours to drive in an escort, never dealt, sold or mustered, so it stays out of every list of machines.
Object.defineProperty(HUSKS, 'hauler', { value: { row: 0, sheet: 'hauler', cls: [], name: 'Hauler', role: 'Unarmed', frameAp: 1, legAp: 1, move: 1, hp: { f: 20, la: 4, ra: 4, ll: 7, rl: 7 }, weapons: [] } });
// Goliaths: bosses, one to a faction, and out of every list of machines for the same reason. They belong to no pilot and cannot be claimed.
// Until each has a picture and weapons of its own, it borrows them from the heaviest machine its faction builds.
export const GOLIATHS = { tidewall: ['deluge', 38, 12], marrow: ['executioner', 40, 14], cordite: ['siegework', 30, 11], lodestar: ['solstice', 28, 11], choir: ['chorus', 44, 14] };       // whose pictures and weapons, frame HP, HP of each limb
export const goliath = foe => 'goliath-' + foe, huge = u => HUSKS[u.type].cls[0] === 'goliath';
for (const [foe, [was, f, n]] of Object.entries(GOLIATHS)) { const h = HUSKS[was]; Object.defineProperty(HUSKS, goliath(foe), { value: { ...h, name: h.name + ' Goliath', role: 'Goliath', cls: ['goliath'], move: 1, bay: undefined, hp: { f, la: n, ra: n, ll: n, rl: n } } }); }
// Drones: nobody inside, one body with no limbs to lose, 2 AP, and they stop the moment the machine that sent them out is gone.
const drone = (row, name, role, move, f, weapons, more) => ({ row, name, role, sheet: 'drones', drone: true, cls: [], frameAp: 2, legAp: 0, move, hp: { f, la: 1, ra: 1, ll: 1, rl: 1 }, weapons, ...more });
export const DRONES = {
  sextant: drone(0, 'Sextant', 'Scout drone', 3, 3, [{ name: 'Marker laser', part: ['f'], ap: 1, dice: 1, dmg: 1, opt: 6, max: 9, energy: true, noAim: true, marks: true, fx: 'breach', cls: 'light', note: 'Any hit leaves the target Breached' }]),
  picket: drone(1, 'Picket', 'Sentry drone', 2, 4, [{ name: 'Turret gun', part: ['f'], ap: 1, dice: 2, dmg: 1, opt: 4, max: 6, noAim: true, fx: 'breach', cls: 'light', note: 'Good on overwatch' }]),
  bolide: drone(2, 'Bolide', 'Assault drone', 2, 4, [{ name: 'Plasma cannon', part: ['f'], ap: 2, dice: 1, dmg: 3, opt: 3, max: 5, energy: true, noAim: true, fx: 'burn', cls: 'heavy', note: 'One slow burning shot' }]),
  perseid: drone(3, 'Perseid', 'Missile drone', 1, 3, [{ name: 'Drone missiles', part: ['f'], ap: 2, dice: 3, dmg: 1, opt: 10, max: 10, min: 3, indirect: true, noAim: true, fx: 'burn', cls: 'heavy', note: 'Ignores cover, needs a spotter' }]),
  chandler: drone(4, 'Chandler', 'Repair drone', 2, 4, [{ name: 'Claw', part: ['f'], ap: 1, dice: 1, dmg: 2, opt: 1, max: 1, melee: true, noAim: true, fx: 'leak', cls: 'melee', note: 'Melee' }], { mends: 2 }),
};
for (const [k, d] of Object.entries(DRONES)) Object.defineProperty(HUSKS, k, { value: d });      // like the hauler, left out of every list of machines
const CART = { la: 'Left rack', ra: 'Right rack', ll: 'Left track', rl: 'Right track' };
export const partName = (u, p) => (u?.drone && 'Body') || (u?.cart && CART[p]) || PART_NAME[p];
// What a machine's size does for it, whoever is inside.
export const SIZE = { light: ['Light', 'Small target: every attack on it is one step harder while it can walk, and the edge of a blast does 1 less. Little HP.'], medium: ['Medium', 'No better or worse to shoot at. Sturdier limbs, and most of the shields.'], heavy: ['Heavy', 'Big target: every attack on it is one step easier. About twice the limb HP of a light one.'],
  goliath: ['Goliath', 'A boss. Takes two turns every round, cannot be shoved, pulled or staggered, and its frame takes half damage until you destroy an arm or a leg. Every part starts with a plate worth 2. A big target.'] };
export const CLASS = { light: ['Light', 'First move each turn goes 1 tile further. After moving 3 tiles or more, another step harder to hit.'], medium: ['Medium', 'Turning in place costs no AP.'], heavy: ['Heavy', 'Their machine cannot be staggered or suppressed.'] };
export const ARMS = { melee: ['Melee', 'Never grazes: every melee hit lands in full.'], light: ['Light arms', 'Never grazes with light arms: every hit lands in full.'], medium: ['Medium arms', 'Never grazes with medium arms: every hit lands in full.'],
  heavy: ['Heavy arms', 'Never grazes with heavy arms, and blasts do 1 more damage.'] };
// Skills only a specialist is offered: name, text, the machine weight it needs, the weapon class it needs.
export const KIT = {
  slip: ['Slipstream', 'In a light machine: overwatch and opportunity attacks on them are one step harder.', 'light'],
  flank: ['Flanker', 'In a light machine: attacks from behind are critical on a 5 as well.', 'light'],
  vault: ['Vault', 'In a light machine: can climb or drop two levels at once.', 'light'],
  limp: ['Limp home', 'In a medium machine: losing one leg costs no AP.', 'medium'],
  dug: ['Dug in', 'In a medium machine: cover makes them another step harder to hit.', 'medium'],
  follow: ['Follow up', 'In a medium machine: one step easier against anyone a squadmate has hurt this round.', 'medium'],
  bulwark: ['Bulwark', 'In a heavy machine: critical hits on them count as plain hits.', 'heavy'],
  shrug: ['Shrug it off', 'In a heavy machine: grazes do nothing to them.', 'heavy'],
  rooted: ['Rooted', 'In a heavy machine: cannot be shoved, and falling towers do no damage.', 'heavy'],
  closer: ['Closer', 'Melee attacks are one step easier.', null, 'melee'],
  rush: ['Running start', 'Melee hits do 1 more damage after moving 2 tiles or more.', null, 'melee'],
  parry: ['Parry', 'Melee attacks against them are one step harder while they hold a melee weapon.', null, 'melee'],
  saturate: ['Saturate', 'Light arms ignore cover.', null, 'light'],
  snap: ['Snap shot', 'Light arms are one step easier within 3 tiles.', null, 'light'],
  pick: ['Pick apart', 'Light arms are one step easier against anyone missing a part.', null, 'light'],
  steady: ['Steady hands', 'Medium arms have no long-range penalty.', null, 'medium'],
  deadeye: ['Deadeye', 'Medium arms are critical on a 5 as well.', null, 'medium'],
  crossfire: ['Crossfire', 'Medium arms are one step easier when a squadmate is next to the target.', null, 'medium'],
  zeroed: ['Zeroed in', 'Heavy arms reach 2 tiles further and have no minimum range.', null, 'heavy'],
  stagger: ['Stagger', 'A critical with heavy arms costs the target 1 AP next turn.', null, 'heavy'],
  overcharge: ['Overcharge', 'Criticals with heavy arms do 1 more damage.', null, 'heavy'],
};
export const seated = (p, type) => !!p.cls && HUSKS[type].cls.includes(p.cls);            // in the weight of machine they know
// What a machine carries: whatever has been fitted to it (u.guns), or what it left the yard with.
export const armsOf = u => u.guns || HUSKS[u.type].weapons;
export const armed = (p, type, guns = HUSKS[type].weapons) => !!p.arm && guns.some(w => w.cls === p.arm);
export const fits = (u, w) => !!u.arm && u.arm === w.cls;
// Does this skill do anything in this machine?
export const usable = (k, type, guns = HUSKS[type].weapons) => { const q = KIT[k]; return !q || ((!q[2] || HUSKS[type].cls.includes(q[2])) && (!q[3] || guns.some(w => w.cls === q[3]))); };
// ---------- things worth picking up ----------
// A weapon can go on another machine if it hangs off an arm. It keeps everything about itself except which arm: that is the arm it replaces.
const LIMB = /claw|fist|kick|palm|stomp|gauntlet|bash|charge$/i, onArm = p => p === 'la' || p === 'ra';
export const loot = type => HUSKS[type].weapons.map((w, i) => [w, i]).filter(([w]) => w.part.every(onArm) && !LIMB.test(w.name)).map(([, i]) => `${type}:${i}`);
export const gun = key => { const [t, i] = key.split(':'); return HUSKS[t].weapons[+i]; };
// Hands have to match, and a light frame cannot carry heavy arms.
export const takes = (type, i, key) => { const w = HUSKS[type].weapons[i], g = gun(key); return !!w && w.part.every(onArm) && HUSKS[type].shield !== w.part[0] && w.part.length === g.part.length && !(g.cls === 'heavy' && HUSKS[type].cls.join() === 'light'); };
export const fit = (type, guns) => HUSKS[type].weapons.map((w, i) => guns?.[i] ? { ...gun(guns[i]), part: [...w.part] } : w);
const knack = (u, k, w) => { const q = KIT[k]; return has(u, k) && (!q[2] || HUSKS[u.type].cls.includes(q[2])) && (!q[3] || !w || w.cls === q[3]); };
export const ROSTER = [['ives', 'drifter', 'Ives Calder', 'runner', 'light', 'light'], ['sable', 'mirage', 'Sable Okoro', 'planted', 'medium', 'medium'], ['bram', 'redoubt', 'Bram Teague', 'bodyguard', 'medium', 'melee'],
  ['noor', 'broadside', 'Noor Vance', 'opener', 'heavy', 'heavy'], ['dov', 'haymaker', 'Dov Marsh', 'crowder', 'heavy', 'melee']];
// One more pilot for each habit. A new company hires one of the two, so every crew has all five habits and some of each set.
export const HANDS = [...ROSTER, ['sina', 'avocet', 'Sina Faleolo', 'runner', 'light', 'melee'], ['harjit', 'heron', 'Harjit Gill', 'planted', 'light', 'medium'], ['batu', 'longshore', 'Batu Ganbold', 'bodyguard', 'heavy', 'melee'],
  ['ama', 'pelter', 'Ama Boateng', 'opener', 'heavy', 'heavy'], ['arnaq', 'thresher', 'Arnaq Kleist', 'crowder', 'medium', 'medium']];
// Ids of five pilots, two or three from each set. `never` cannot come; `rather` (names already gone) only if there is no one else.
export function hire(rnd = Math.random, never = null, rather = []) {
  const seats = [0, 1, 2, 3, 4], fresh = new Set(), n = 2 + Math.floor(rnd() * 2); while (fresh.size < n) fresh.add(Math.floor(rnd() * 5));
  return seats.map(i => { const two = fresh.has(i) ? [HANDS[i + 5], HANDS[i]] : [HANDS[i], HANDS[i + 5]], ok = two.filter(r => r[2] !== never); return (ok.find(r => !rather.includes(r[2])) || ok[0])[0]; });
}
// What a new company can start with: weight, then the habits that suit it best.
export const STARTERS = { drifter: ['light', 'runner', 'opener'], magpie: ['light', 'crowder', 'runner'], mirage: ['medium', 'planted', 'opener'], redoubt: ['medium', 'bodyguard', 'crowder'],
  broadside: ['heavy', 'opener', 'planted'], haymaker: ['heavy', 'crowder', 'bodyguard'],
  heron: ['light', 'runner', 'opener'], avocet: ['light', 'crowder', 'bodyguard'], thresher: ['medium', 'crowder', 'bodyguard'], dynamo: ['medium', 'planted', 'opener'], longshore: ['heavy', 'bodyguard', 'crowder'], pelter: ['heavy', 'planted', 'opener'] };
// Five different machines with at least one light, one medium and one heavy, in the order of the crew: each pilot gets the best fit going, specialties first, then habit.
export function deal(rnd = Math.random, crew = ROSTER.map(r => r[0])) {
  const who = crew.map(id => HANDS.find(r => r[0] === id)).map(r => ({ habit: r[3], cls: r[4], arm: r[5] }));
  const bag = Object.keys(STARTERS), draw = ok => { const l = bag.filter(ok), t = l[Math.floor(rnd() * l.length)]; bag.splice(bag.indexOf(t), 1); return t; };
  const got = [...['light', 'medium', 'heavy'].map(k => draw(t => STARTERS[t][0] === k)), draw(() => true), draw(() => true)];
  let best = null, top = -1; const fit = (i, t) => (seated(who[i], t) ? 4 : 0) + (armed(who[i], t) ? 4 : 0) + ([0, 3, 1][STARTERS[t].indexOf(who[i].habit)] || 0);
  (function seat(row, left, n) { if (!left.length) { if (n > top) { top = n; best = row; } return; } for (const t of left) seat([...row, t], left.filter(z => z !== t), n + fit(row.length, t)); })([], got, 0);
  return best;
}
const SLOTS = [[1, 12], [4, 12], [5, 12], [8, 13]];       // a fifth and sixth form up behind the middle
export const SQUAD = 6;

const theirs = s => s.units.filter(u => u.side === 1 && !u.drone), downed = s => theirs(s).filter(u => u.st === 'down').length;
// Three sides to the war. The families squabble among themselves but stand together against the Authority; the Choir is nobody's.
export const SIDES = {
  family: ['The families', 'House Marrow, House Cordite and House Lodestar. They raid each other over wrecks, fuel and ground, but against anyone else they are on the same side.'],
  state: ['The Tidewall Authority', 'The military. It leans on the families, takes their ground when it can, and calls that order.'],
  choir: ['The Choir', 'Machines with nobody inside. Nobody knows where they came from or what they want. They attack everyone.'] };
export const allied = (a, b) => FOES[a].of === FOES[b].of;
// In a battle: 0 is you, 1 the enemy you met, 2 the Choir walking in, 3 a hunter from the other side of the war. Odd sides have people in them.
// Each faction bends a different rule. leaves(state) says when it breaks off.
export const FOES = {
  tidewall: { name: 'Tidewall Authority', of: 'state',
    brief: 'The military, here to bring the families to heel, and you with them. Five HUSKs, led by Capt. Halloran Vey. They hold range and cover lanes with overwatch, and withdraw once they lose three.',
    out: 'The Authority is withdrawing', leaves: s => downed(s) >= Math.ceil(theirs(s).length * .6) },
  marrow: { name: 'House Marrow', of: 'family', hauls: true, climbs: true,
    brief: 'The Marrows want your machines, not your lives. They carry blades and nothing else, so they come at you fast and cut the legs out. A HUSK with no legs can be hauled away with its pilot inside. They run if Oda falls, or once they have hauled two.',
    out: 'The Marrows are breaking off', leaves: s => unit(s, s.boss || 'oda')?.st === 'down' || s.units.filter(u => u.st === 'hauled').length >= 2 },
  cordite: { name: 'House Cordite', of: 'family',
    brief: 'The Cordites are paid to leave nothing standing. Slow, heavy machines that shoot the ground out from under you: their charges clear cover, drop towers and bring salt shelves down a level. Augusta\u2019s siege cannons need all 3 AP, so take a leg and they fall silent. They do not run until one is left.',
    out: 'The last Cordite is pulling out', leaves: s => downed(s) >= theirs(s).length - 1 },
  lodestar: { name: 'House Lodestar', of: 'family',
    brief: 'The Lodestars sold the charts everyone here steers by, and want the Pan back. Each machine carries a drone and sends it out for 1 AP. Drones are weak but there are a lot of them: they mark targets, stand watch, throw missiles and patch armour. Bring down a machine and its drone stops with it. They withdraw once they lose three.',
    out: 'The Lodestars are folding up their charts', leaves: s => downed(s) >= Math.ceil(theirs(s).length * .6) },
  choir: { name: 'The Choir', of: 'choir', hollow: true,
    brief: 'Nobody is inside them, and nobody knows where they come from. Hollows go by sound: past 3 tiles they can only strike a HUSK that has fired a gun since its last turn. Blades, moving and waiting on overwatch are quiet. Drop a tower and every Hollow turns to look at it instead of you. They never retreat, and there is no pilot to capture.',
    out: '', leaves: () => false },
};

export const HABITS = {
  crowder: { name: 'In your face', text: 'Better odds within 2 tiles.' },
  runner: { name: 'Runner', text: 'After moving 3+ tiles, is harder to hit until next activation.' },
  planted: { name: 'Planted', text: 'Better odds if they have not moved this activation.' },
  bodyguard: { name: 'Bodyguard', text: 'Allies next to them are harder to hit.' },
  opener: { name: 'Opener', text: 'Better odds against undamaged targets.' },
};

export const MAP = [
  '..........',
  '..r.......',
  '.T....P...',
  '....r...r.',
  'r..T....T.',
  '..r...r...',
  'P..HHHH..r',
  'r..HHHH..P',
  '...r...r..',
  '.T....T..r',
  '.r...r....',
  '...P....T.',
  '..r....r..',
  '..........'];
// Ground level of each tile. A HUSK can step one level at a time; the same from either end so neither side is favoured.
export const ELEV = [
  '0000000000',
  '0000000000',
  '0000001110',
  '0011001221',
  '0011000111',
  '1100000000',
  '1100000011',
  '1100000011',
  '0000000011',
  '1110001100',
  '1221001100',
  '0111000000',
  '0000000000',
  '0000000000'].map(r => [...r].map(Number));
// More ground for the campaign. Each is written as its top half; the bottom half is the same turned about.
const turn = rows => [...rows, ...rows.map(r => [...r].reverse().join('')).reverse()], lift = rows => turn(rows).map(r => [...r].map(Number));
export const MAPS = [
  { name: 'The Hull', map: MAP, elev: ELEV },
  { name: 'Coral Stand', map: turn(['..........', '..r.......', '.T.....T..', '...T..r...', 'r....T....', '..T.....Tr', '....r..T..']),
    elev: lift(['0000000000', '0000000000', '0000000000', '0110000110', '0110000110', '0000110000', '0001110000']) },
  { name: 'The Terraces', map: turn(['..........', '..........', '...r....P.', '.P....r...', '....T.....', 'r.......r.', '..r..P....']),
    elev: lift(['0000000000', '0000000000', '1110000000', '1221001110', '1221001221', '1111001221', '0011111111']) },
  { name: 'Pylon Line', map: turn(['..........', '..r....r..', '....P.....', '.P.....P..', '...r......', 'P.....P..r', '..r.r.....']),
    elev: lift(['0000000000', '0000000000', '0011000000', '0011000011', '0000000011', '0000110000', '1100110000']) },
  { name: 'Freight Yard', block: 'stack', map: turn(['..........', '..........', '.B..r..B..', '.B.....B..', '...B.r....', 'r..B....P.', '......r...']),
    elev: lift(['0000000000', '0000000000', '0000000000', '0000000000', '0000000110', '0000000110', '0110000000']) },
  { name: 'Drowned Street', block: 'ruin', map: turn(['..........', '...r......', '.BB....BB.', '.BB..r.BB.', '..........', 'r..BB...r.', '..........']),
    elev: lift(['0000000000', '0000000000', '0000000000', '0000000000', '0000000000', '0000000111', '1100000111']) },
  { name: 'Harbour Town', block: 'town', map: turn(['..........', '..........', '.D.DD..D..', '.D.....D.r', '...r.D....', 'r..D..D.D.', '..D.......']),
    elev: lift(['0000000000', '0000000000', '0000000000', '0000000000', '0000000000', '0000000011', '0000000011']) },
  { name: 'Pumping Station', block: 'works', map: turn(['..........', '..........', '.DD....DD.', '.....r....', '..D.r..D..', '..D....D.r', 'r.........']),
    elev: lift(['0000000000', '0000000000', '0000000000', '0000000000', '0000000000', '0001111000', '0001111000']) },
];
export const W = 10, H = 14;

let rng = Math.random;
export const setRng = f => { rng = f; };
const d6 = () => 1 + Math.floor(rng() * 6);

export const steady = u => huge(u) || (u.cls === 'heavy' && seated(u, u.type));     // nothing staggers these
export const nimble = u => u.cls === 'light' && seated(u, u.type) && u.moved >= 3;     // a light specialist on the move
export const plated = u => huge(u) && PARTS.every(p => alive(u, p));     // a goliath's frame, until you open it up
// ---------- attacks you can see coming ----------
// One machine in each house can line up something terrible. The tiles are marked, and it lands as the NEXT round ends, so everyone gets a turn to
// clear out, or to stop it: destroy the machine, take off a part it needs, shock it, or shove it off its tile. It hits whoever is standing there.
export const BIG = {
  siegework: { k: 'burst', name: 'Full barrage', parts: ['ll', 'rl'], dmg: 3, mid: 2, fx: 'burn', text: 'everything within 1 tile of the middle, and levels the ground' },
  deluge: { k: 'sweep', name: 'Broadside sweep', parts: ['la', 'ra'], dmg: 3, fx: 'pin', text: 'three lanes, five tiles deep' },
  executioner: { k: 'rush', name: 'Wrecking run', parts: ['la', 'ra'], dmg: 5, fx: 'stag', text: 'a straight line up to five tiles, and it ends up at the far end' },
  solstice: { k: 'cross', name: 'Zero meridian', parts: ['la', 'ra'], dmg: 4, mid: 1, fx: 'breach', text: 'a cross of tiles, three each way from the middle, through everything' },
  chorus: { k: 'lance', name: 'Last hymn', parts: ['la', 'ra'], dmg: 5, fx: 'shock', text: 'a straight line right across the board, through everything' },
};
for (const [foe, [was]] of Object.entries(GOLIATHS)) Object.defineProperty(BIG, goliath(foe), { value: BIG[was] });
export const placed = u => ['burst', 'cross'].includes(BIG[u.type].k);      // aimed at a tile rather than down a line
const bigFit = u => BIG[u.type].parts.every(p => alive(u, p)) && !ill(u, 'shock') && (BIG[u.type].k !== 'rush' || canMove(u));
export const canBig = (s, u) => !!BIG[u.type] && u.side > 0 && !u.big && !u.attacked && s.round >= (u.cool || 2) && bigFit(u) && !s.units.some(v => v.big && v.st === 'field' && v.side === u.side);
// The tiles it would cover from where it stands. `at` is a tile for a burst, a facing for the rest.
export function bigCells(s, u, at) {
  const k = BIG[u.type].k, out = [], go = (x, y, dx, dy, n, stop) => { let was = level(s, { x, y }); for (let i = 1; i <= n; i++) { const p = { x: x + dx * i, y: y + dy * i }; if (!inb(p.x, p.y) || (stop && isTall(s.tiles[p.y][p.x])) || (stop > 1 && Math.abs(level(s, p) - was) > 1)) break; was = level(s, p); out.push(p); } };
  if (k === 'burst') { if (Math.max(Math.abs(at.x - u.x), Math.abs(at.y - u.y)) < 3) return []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (inb(at.x + i, at.y + j)) out.push({ x: at.x + i, y: at.y + j }); return out; }
  if (k === 'cross') { if (dist(at, u) < 3) return []; out.push({ x: at.x, y: at.y }); for (const [dx, dy] of DIRS) go(at.x, at.y, dx, dy, 3, 0); return out.some(p => p.x === u.x && p.y === u.y) ? [] : out; }
  const [dx, dy] = DIRS[at]; if (k === 'sweep') for (const n of [-1, 0, 1]) { const x = u.x - dy * n, y = u.y + dx * n; if (inb(x, y)) go(x, y, dx, dy, 5, 1); } else go(u.x, u.y, dx, dy, k === 'rush' ? 5 : 99, k === 'rush' ? 2 : 0);
  return out;
}
export function lineUp(s, id, at) {
  const u = unit(s, id); activate(s, id); if (!canBig(s, u) || u.ap < 2) return []; const cells = bigCells(s, u, at); if (!cells.length) return [];
  u.f = typeof at === 'number' ? at : faceTo(u, at); u.ap = 0; u.attacked = true; u.big = { at: s.round + 1, x: u.x, y: u.y, cells, aim: at };
  return [{ e: 'face', id, f: u.f }, { e: 'aim', id, at: u.big.at }];
}
export const danger = (s, p) => s.units.find(u => u.big && u.st === 'field' && u.big.cells.some(q => q.x === p.x && q.y === p.y)) || null;
function lapse(s, ev) { for (const u of s.units) if (u.big && (u.st !== 'field' || u.x !== u.big.x || u.y !== u.big.y || !bigFit(u))) { delete u.big; u.cool = s.round + 2; ev.push({ e: 'lapse', id: u.id }); } }
function strikes(s, ev) {
  for (const u of s.units) {
    const q = u.big; if (!q || u.st !== 'field' || s.round < q.at) continue; const B = BIG[u.type]; let cells = q.cells, to; delete u.big; u.cool = s.round + 3; u.loud = true;
    if (B.k === 'rush') { const wall = cells.findIndex((p, i) => isTall(s.tiles[p.y][p.x]) || Math.abs(level(s, p) - level(s, cells[i - 1] || u)) > 1); if (wall >= 0) cells = cells.slice(0, wall); }
    const hit = { e: 'strike', id: u.id, k: B.k, cells, x: u.x, y: u.y, mid: placed(u) ? q.aim : null }; ev.push(hit); din(s, 4, u);
    for (const p of cells) {
      const v = unitAt(s, p.x, p.y), f = pilotAt(s, p.x, p.y), mid = placed(u) && p.x === q.aim.x && p.y === q.aim.y; if (f) killPilot(s, f, u, ev);
      if (v && v !== u) { hurt(s, v, LOC[d6()], B.dmg + (mid ? B.mid : 0), u, ev, false, B.fx === 'breach'); if (B.k !== 'burst' || mid) afflict(s, v, B.fx, ev); }
      crack(s, p, ev);
    }
    if (B.k === 'burst') { const cover = cells.filter(p => ['low', 'rubble', 'stump'].includes(s.tiles[p.y][p.x])); for (const p of cells) if (isTower(s.tiles[p.y][p.x])) topple(s, u, u, p, ev); raze(s, u, q.aim, cover, ev); }
    if (B.k === 'rush' && u.st === 'field') { to = [...cells].reverse().find(p => !unitAt(s, p.x, p.y) && !pilotAt(s, p.x, p.y) && !isTall(s.tiles[p.y][p.x])); if (to) { hit.to = to; u.x = to.x; u.y = to.y; } }
  }
}

// ---------- last stands ----------
// Once a battle, a pilot whose frame is nearly gone can throw everything at it. It is free, and it costs them 1 AP on their next turn.
// Name, what it does, its numbers, and when to use it.
export const STANDS = {
  crowder: ['All in', '+2 AP, and attack twice this turn.', { ap: 2, twice: true }, 'Best with a target or two in reach.'],
  runner: ['Full burn', '+3 AP, and harder to hit until next turn.', { ap: 3, evade: true }, 'Best for getting out, or getting to somebody.'],
  planted: ['Dead aim', '+1 AP, and each die needs 2 less to hit this turn.', { ap: 1, sharp: true }, 'Use it before you attack.'],
  bodyguard: ['Nobody gets past', '+1 AP. Friends within 2 tiles, and this HUSK, are harder to hit until the next round ends.', { ap: 1 }, 'Best with friends close by.'],
  opener: ['Overload', '+1 AP, and any 4 or better is a critical this turn.', { ap: 1, hot: true }, 'Use it before you attack.'],
};
// A named enemy without a habit falls back on what suits the machines they know.
export const standOf = u => STANDS[u.habit] ? u.habit : u.side & 1 && u.mask == null && u.cls ? { light: 'runner', medium: 'opener', heavy: 'crowder' }[u.cls] : null;
export const brink = u => Math.max(2, Math.floor(maxHp(u).f / 3));   // the frame health it takes
export const desperate = u => u.st === 'field' && !!standOf(u) && !u.stood && !u.cart && !u.drone && u.hp.f <= brink(u);
export const canStand = (s, u) => desperate(u) && !ill(u, 'shock') && !deaf(s, u) && !(u.side && u.mask != null);
export function stand(s, id) {
  const u = unit(s, id); activate(s, id); if (!canStand(s, u)) return []; const { ap, ...more } = STANDS[standOf(u)][2], way = standOf(u);
  u.stood = true; u.ap += ap; Object.assign(u, more); u.stag = true; if (u.twice && u.attacked) u.twice = u.attacked = false; if (way === 'bodyguard') for (const v of s.units) if (v.side === u.side && v.st === 'field' && dist(v, u) <= 2) v.wall = s.round + 1;
  s.notes.push({ k: 'stand', by: id }); return [{ e: 'stand', id, h: way }];
}

// ---------- noise ----------
// s.noise = { n, max, units }: a Choir patrol is walking somewhere near. Guns, blasts and falling things fill the meter; when it is full they come.
// Your own noise counts double: how soon they come is mostly up to you.
export const DIN = 72;
const din = (s, n, by) => { if (s.noise && !s.noise.heard) s.noise.n = Math.min(s.noise.max, s.noise.n + n * (by?.side ? 1 : 2)); };
function listen(s, ev) {
  const q = s.noise; if (!q || q.heard || q.n < q.max || s.over) return; q.heard = true; const w = { k: 'choir', at: s.round + 2, units: q.units }; (s.waves ||= []).push(w); mark(s, w, ev);
}
const mk = (id, side, type, pilot, habit, x, y, f) => ({
  id, side, type, pilot, habit, x, y, f, hp: { ...HUSKS[type].hp },
  ap: 0, acted: false, moved: 0, evade: false, attacked: false, ow: null, st: 'field', carry: [], downs: 0 });

// Give a unit its specialties. Enemies with a name and a face know the machine they came in; helmeted troopers have none.
export const expert = (u, cls = HUSKS[u.type].cls[0], arm = HUSKS[u.type].weapons[0].cls) => {
  return Object.assign(u, { cls, arm }); };
// mask: a generic enemy, seen only as a helmet (people.js).
const CREW = {
  tidewall: () => [
      mk('vey', 1, 'deluge', 'Capt. Halloran Vey', null, 5, 1, 2),
      mk('dask', 1, 'breakwater', 'Sgt. Imre Dask', null, 4, 1, 2),
      mk('lin', 1, 'warden', 'Lin Aubrecht', null, 8, 1, 2),
      { ...mk('tam', 1, 'skimmer', 'Buoy', null, 1, 1, 2), mask: 18 },
      { ...mk('orsk', 1, 'stormglass', 'Gauge', null, 6, 1, 2), mask: 21 }],
  marrow: () => [
      mk('oda', 1, 'samurai', 'Oda Marrow', null, 5, 1, 2),
      mk('teck', 1, 'executioner', 'Teck Marrow', null, 4, 1, 2),
      mk('sunny', 1, 'reaper', 'Sunny Marrow', null, 8, 1, 2),
      { ...mk('pim', 1, 'assassin', 'Shank', null, 1, 1, 2), mask: 13 },
      { ...mk('wick', 1, 'stalker', 'Tallow', null, 7, 1, 2), mask: 16 }],
  cordite: () => [
      mk('augusta', 1, 'siegework', 'Augusta Cordite', null, 6, 0, 2),
      mk('rook', 1, 'mantlet', 'Rook Cordite', null, 5, 1, 2),
      mk('bell', 1, 'carillon', 'Bell Cordite', null, 3, 0, 2),
      { ...mk('tully', 1, 'tocsin', 'Slag', null, 8, 1, 2), mask: 30 },
      { ...mk('nell', 1, 'sapper', 'Fuse', null, 1, 1, 2), mask: 25 }],
  lodestar: () => [
      mk('odile', 1, 'solstice', 'Odile Lodestar', null, 6, 0, 2),
      mk('tariq', 1, 'halo', 'Tariq Lodestar', null, 5, 1, 2),
      mk('imani', 1, 'helios', 'Imani Lodestar', null, 4, 1, 2),
      { ...mk('wren', 1, 'prism', 'Bearing', null, 8, 1, 2), mask: 40 },
      { ...mk('perrin', 1, 'sunray', 'Parallax', null, 1, 1, 2), mask: 42 }],
  choir: () => [
      { ...mk('bass', 1, 'chorus', 'Bass', null, 5, 1, 2), mask: 11 },
      { ...mk('tenor', 1, 'vesper', 'Tenor', null, 4, 1, 2), mask: 37 },
      { ...mk('alto', 1, 'cathedral', 'Alto', null, 6, 1, 2), mask: 22 },
      { ...mk('treble', 1, 'resonant', 'Treble', null, 8, 1, 2), mask: 3 },
      { ...mk('descant', 1, 'cantor', 'Descant', 'runner', 1, 1, 2), mask: 28 }],
};

const tilesOf = map => map.map(r => [...r].map(c => ({ '.': 'open', r: 'low', T: 'coral', P: 'pylon', H: 'hull', B: 'block', D: 'house' })[c]));
const LATE = { tidewall: ['Rivet Weir Caisson Ballast Plumb Sluice', [6, 24]], marrow: ['Suet Rind Knuckle Sinew Jowl Hock', [8, 17]], cordite: ['Ember Flint Soot Tinder Primer Clinker', [4, 27]], lodestar: ['Almanac Transit Declination Plumbline Gimbal Fathomer', [41, 43]], choir: ['Sexton Verger Beadle Crozier Thurible Lectern', [11, 22]] };
const LINE = [[5, 1], [4, 1], [8, 1], [1, 1], [6, 0], [3, 0]];      // a seventh and eighth find their own footing
// A campaign battle. squad and crew: { id, type, pilot, habit, hp?, max?, mv?, tr?, ... }; extra fields ride along on the unit.
// ---------- late arrivals ----------
// s.waves = [{ k: 'backup' | 'hunter' | 'ally', at, units, cells? }]. A wave is signalled LEAD rounds ahead, when its tiles are marked,
// and walks on as round `at` begins. A machine of the other side standing on a marked tile holds that arrival off for a round, twice at most.
// They come in strength: the warning is there so that you can finish the job or get out, not so that you can dig in.
export const LEAD = 3, HOLD = 2, NEXT = 3;                         // NEXT: rounds between one wave of backup and the second
export const pressed = s => !s.over && (s.waves || []).some(w => w.cells && w.k !== 'ally');
const join = (q, side, x, y, f) => ({ ...mk(q.id, side, q.type, q.pilot, q.habit || null, x, y, f), ...q, side, hp: { ...(q.hp || q.max || HUSKS[q.type].hp) } });
export const sideOf = (s, w) => w.k === 'ally' ? 0 : w.k === 'choir' ? 2 : allied(w.units[0].foe || s.foe, s.foe) ? 1 : 3;
export const due = s => (s.waves || []).filter(w => w.cells && !w.done);
function mark(s, w, ev) {
  const side = rng() < .5 ? 0 : W - 1, at = w.k === 'ally' ? [4.5, H - 1] : w.k === 'hunter' || w.k === 'choir' ? [side, 5 + Math.floor(rng() * 4)] : [1.5 + rng() * 6, 0], used = due(s).flatMap(z => z.cells);
  w.cells = nearestFree(s, ...at, w.units.length + used.length).filter(p => !used.some(q => q.x === p.x && q.y === p.y)).slice(0, w.units.length); ev.push({ e: 'signal', k: w.k, at: w.at, id: w.units[0].id, n: w.units.length, x: w.cells[0].x, y: w.cells[0].y });
}
function arrivals(s, ev) {
  for (const w of s.waves || []) {
    if (w.done) continue; if (w.k === 'backup' && s.withdraw) { w.done = true; continue; } const side = sideOf(s, w);
    if (!w.cells) { if (s.round >= w.at - LEAD) mark(s, w, ev); continue; } if (s.round < w.at) continue;
    const wait = [], cells = []; w.units.forEach((q, i) => {
      let p = w.cells[i]; const v = unitAt(s, p.x, p.y);
      if (v && v.side !== side && (w.held || 0) < HOLD) { wait.push(q); cells.push(p); ev.push({ e: 'barred', by: v.id, x: p.x, y: p.y, name: q.pilot }); return; }
      if (v || pilotAt(s, p.x, p.y) || isTall(s.tiles[p.y][p.x])) p = nearestFree(s, p.x, p.y)[0];
      const f = side ? p.x === 0 ? 1 : p.x === W - 1 ? 3 : 2 : 0; s.units.push({ ...join(q, side, p.x, p.y, f), late: true, ...(w.k === 'hunter' ? { hunter: q.id === w.who ? 'lead' : 'with' } : {}) }); ev.push({ e: 'arrive', id: q.id, k: w.k });
    });
    if (wait.length) { w.units = wait; w.cells = cells; w.held = (w.held || 0) + 1; w.at = s.round + 1; } else w.done = true;
  }
}
// Once they have called for more, so can you: s.help is whoever stayed with the Tender.
export const canCall = s => !!s.help && !s.called && !s.over && s.side === 0 && s.active == null && (s.waves || []).some(w => w.cells && w.k !== 'ally');
export function call(s) { if (!canCall(s)) return []; const ev = [], w = { k: 'ally', at: s.round + 2, units: [s.help] }; s.called = true; s.waves.push(w); mark(s, w, ev); return ev; }
// Walk a group on beside a point: friends lent to you, or a third party already in the fight.
export function enter(s, list, side, x, y, f) { for (const q of list) s.units.push(join(q, side, ...(p => [p.x, p.y])(nearestFree(s, x, y)[0]), f)); return s; }
export function fieldBattle({ foe, squad, crew, map = 0, tiles, high, first = 0 }) {
  const add = (list, side, at) => list.slice(0, at.length).map((q, i) => join(q, side, ...at[i], side * 2));
  const s = { v: 3, foe, bench: '', camp: true, map, boss: crew[0].id, round: 1, side: first, active: null, withdraw: false, over: null, notes: [],
    tiles: tiles || tilesOf(MAPS[map].map), high: high || MAPS[map].elev.map(r => [...r]), units: [...add(squad, 0, SLOTS), ...add(crew, 1, LINE)], pilots: [] };
  enter(s, squad.slice(SLOTS.length), 0, 3, 13, 0); return enter(s, crew.slice(LINE.length), 1, 5, 1, 2);
}
const SIXTH = { orsk: 'dredger', wick: 'duelist', tully: 'linstock', perrin: 'flare', treble: 'needle' };          // on every other ground the sixth machine turns out instead
// A faction's five regulars, as they stand at the start of a battle.
export const regulars = foe => CREW[foe]().map(u => u.mask == null ? expert(u) : u);
export function newBattle(foe = 'tidewall', bench = 'dov', rigs = ROSTER.map(r => r[1]), crew = ROSTER.map(r => r[0]), { map = 0, goal, sky = null, guests = null } = {}) {
  if (!crew.includes(bench)) bench = crew[4];
  const land = MAPS[map], cap = HANDS.find(h => !crew.includes(h[0]));
  const spare = HANDS.find(h => h[0] === bench), spec = ({ x, y, f, hp, ...u }) => u, ways = Object.keys(FOES).filter(k => k !== foe && !FOES[k].hollow), from = ways[Math.floor(rng() * ways.length)];
  const at = 7 + Math.floor(rng() * 2), extra = guests === 'backup' || (guests === 'hunter' && FOES[foe].hollow) ? [0, 3].map(n => ({ k: 'backup', at: at + n, units: [0, 1, 2].map(i => ({ id: 'late' + (n + i), type: CREW[foe]()[(n + i + 2) % 5].type, pilot: LATE[foe][0].split(' ')[n + i], mask: LATE[foe][1][(n + i) % 2] })) })) : guests === 'hunter' ? (l => [{ k: 'hunter', at, who: l[0].id, units: l.map(u => ({ ...spec(u), foe: from })) }])((l => [expert(l[1 + Math.floor(rng() * 2)]), l[3], l[4]])(CREW[from]())) : null;
  const near = guests === 'choir' && !FOES[foe].hollow;
  return setGoal({
    v: 3, foe, bench, rigs, crew, map, sky, guests, ...(near ? { noise: { n: 0, max: DIN, units: CREW.choir().slice(0, 3).map(u => ({ ...spec(u), foe: 'choir' })) } } : {}), ...(extra || near ? { waves: extra || [], help: spec(expert(mk(bench, 0, rigs[crew.indexOf(bench)], spare[2], spare[3], 0, 0, 0), spare[4], spare[5])) } : {}), round: 1, side: 0, active: null, withdraw: false, over: null, notes: [],
    tiles: tilesOf(land.map),
    high: land.elev.map(r => [...r]),
    units: [
      ...crew.map((id, i) => { const r = HANDS.find(h => h[0] === id); return [id, rigs[i], r]; }).filter(r => r[0] !== bench).map(([id, type, r], i) => { return expert(mk(id, 0, type, r[2], r[3], ...SLOTS[i], 0), r[4], r[5]); }),
      ...regulars(foe).map(u => map % 2 && SIXTH[u.id] ? { ...u, ...mk(u.id, 1, SIXTH[u.id], u.pilot, u.habit, u.x, u.y, u.f) } : u)],
    pilots: [],
  }, goal, { who: goal === 'free' ? [{ id: cap[0], name: cap[2] }] : undefined });
}

// ---------- objectives ----------
// s.goal = { k, done?, lost? } on top of the fight. Emptying the field still wins, unless what you came for is already lost.
export const GOALS = {
  clear: ['Clear the field', 'Bring them down or drive them off.'],
  escort: ['Escort', 'Drive the hauler off the far edge. It is slow, unarmed and loud, and they all want it.'],
  hold: ['Hold the ground', 'Be the only side on the marked tiles as a round ends. You need 3 rounds, they need 5.'],
  free: ['Breakout', 'Stop next to the cage and open it for 1 AP, then carry them off your own edge.'],
  sab: ['Sabotage', 'Set a charge on both fuel dumps, 1 AP each. They blow as the round ends. Then get someone who set one off your own edge.'],
  mark: ['Take one down', 'Only one of them matters. Bring that machine down and the rest scatter.'],
  goliath: ['Goliath', 'One enormous machine and two escorts. It takes two turns every round, and its frame takes half damage until you destroy an arm or a leg. Every part has a plate worth 2.'],
};
// The sky over a battle: s.sky. A storm blows out; a night does not.
export const SIGHT = { storm: 5, night: 4 }, BLOWN = 7;
export const SKIES = {
  storm: ['Salt storm', `Nobody can see past ${SIGHT.storm} tiles until it blows out after round ${BLOWN}.`],
  night: ['Night', `Nobody can see past ${SIGHT.night} tiles. Firing a gun or burning gives a machine away at any distance until its next turn.`],
};
export const lit = u => !!u && (!!u.loud || !!u.fx?.burn);
// Can a make out b through the weather? Hollows never needed the light.
export const sees = (s, a, b) => !s.sky || dist(a, b) <= SIGHT[s.sky] || (s.sky === 'night' && (lit(b) || deaf(s, a)));
export const sight = (s, a, b) => los(s, a, b) && sees(s, a, b);
function walkable(s) {                       // tiles a hauler could reach from your edge, one level at a time
  const seen = new Set(), q = []; for (let x = 0; x < W; x++) if (!isTall(s.tiles[H - 1][x])) { seen.add((H - 1) * W + x); q.push([x, H - 1]); }
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of DIRS) { const a = x + dx, b = y + dy, k = b * W + a; if (inb(a, b) && !seen.has(k) && !isTall(s.tiles[b][a]) && Math.abs(level(s, { x: a, y: b }) - level(s, { x, y })) < 2) { seen.add(k); q.push([a, b]); } } }
  return seen;
}
function nearestFree(s, x, y, n = 1) {
  const ok = walkable(s), l = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (ok.has(j * W + i) && !unitAt(s, i, j) && !pilotAt(s, i, j)) l.push({ x: i, y: j });
  return l.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, n);
}
// who: for a breakout, [{ id, name, face?, ... }]; for a mark, the unit's id. stray: the pilot is trapped in a wreck, not behind bars.
export function setGoal(s, k, { who, stray, driver } = {}) {
  if (!k || k === 'clear') { s.goal = null; return s; } const g = s.goal = { k };
  if (k === 'escort') { const at = nearestFree(s, 4.5, H - 1)[0]; s.units.push({ ...mk('hauler', 0, 'hauler', driver || 'Hauler crew', null, at.x, at.y, 0), mask: 24, cart: true, loud: true }); }
  if (k === 'hold') { const ok = walkable(s), l = s.map ? [3, 4, 5, 6].flatMap(x => [[x, 6], [x, 7]]) : [[1, 6], [2, 6], [1, 7], [2, 7]]; Object.assign(g, { at: l.filter(([x, y]) => ok.has(y * W + x)).map(([x, y]) => ({ x, y })), need: 3, lose: 5, us: 0, them: 0 }); if (!g.at.length) g.at = nearestFree(s, ...l[l.length >> 1], 6); const open = g.at.filter(p => s.tiles[p.y][p.x] === 'open'), p = open[open.length >> 1]; if (p) s.tiles[p.y][p.x] = 'beacon'; }
  if (k === 'free') { g.who = who.map(p => p.id); const at = nearestFree(s, 4.5, stray ? 6 : 4.5, who.length); who.forEach((p, i) => { s.pilots.push({ ...p, side: 0, ...at[i], st: 'field', cage: stray ? 'wreck' : 'bars' }); if (stray) s.tiles[at[i].y][at[i].x] = 'pod'; }); }
  if (k === 'sab') { g.at = [[2, 3], [7, 4]].map(([x, y]) => { const p = nearestFree(s, x, y, 9).find(q => s.tiles[q.y][q.x] !== 'dump'); s.tiles[p.y][p.x] = 'dump'; return p; }); g.hands = []; }
  if (k === 'goliath') { s.units = s.units.filter((u, i, l) => !u.side || l.filter(v => v.side).indexOf(u) < 3); const u = s.units.find(v => v.side), type = goliath(s.foe); Object.assign(u, { type, hp: { ...HUSKS[type].hp }, clad: coat(2) }); delete u.max; }
  if (hunt(g)) g.who = who || s.units.find(u => u.side).id;
  return s;
}
export const hunt = g => g?.k === 'mark' || g?.k === 'goliath';       // one machine is all that counts
export const inZone = (s, p) => s.goal?.k === 'hold' && s.goal.at.some(q => q.x === p.x && q.y === p.y);
export const dumpNear = (s, u) => !u.side && !u.cart && !u.drone && s.goal?.k === 'sab' ? s.goal.at.find(p => !p.set && near(p, u)) : null;
export function plant(s, id) {
  const u = unit(s, id), p = dumpNear(s, u); activate(s, id); if (!p || u.ap < 1) return [];
  u.ap--; arm(s, p, u); return [{ e: 'plant', id, x: p.x, y: p.y }];
}
const arm = (s, p, u) => { p.set = u.id; if (!s.goal.hands.includes(u.id)) s.goal.hands.push(u.id); };
// As the round ends, every set charge goes up and takes its neighbours with it.
function blow(s, ev) {
  for (const p of s.goal.at) if (p.set && !p.gone) {
    p.gone = true; s.tiles[p.y][p.x] = 'open'; ev.push({ e: 'charge', x: p.x, y: p.y }); const by = unit(s, p.set);
    for (const q of blast(p)) { const v = unitAt(s, q.x, q.y), f = pilotAt(s, q.x, q.y); if (f) killPilot(s, f, by, ev); if (v) hurt(s, v, LOC[d6()], 3, by, ev); crack(s, q, ev); } din(s, 4, by);
  }
}
function crack(s, q, ev) { const t = s.tiles[q.y][q.x]; if (isHouse(t)) ev.push({ e: 'crack', x: q.x, y: q.y, k: s.tiles[q.y][q.x] = t === 'house' ? 'shell' : 'rubble' }); }
const live = s => s.goal && !s.goal.done && !s.goal.lost;
const holder = s => { const on = [0, 1].map(k => s.units.some(u => u.side === k && u.st === 'field' && !u.cart && !u.drone && inZone(s, u))); return on[0] === on[1] || s.units.some(u => u.side > 1 && u.st === 'field' && inZone(s, u)) ? null : on[0] ? 0 : 1; };
export const zoneOwner = holder;
// Has the objective been settled? Ends the battle if so: 'held' leaves you the field, 'left' means you got out.
function judge(s, ev) {
  const g = s.goal; if (!live(s) || s.over) return; let over = null;
  const fail = () => { g.lost = true; ev.push({ e: 'goal', lost: true }); };
  if (g.k === 'escort') { const u = s.units.find(z => z.cart); if (u.st === 'out') over = 'held'; else if (u.st === 'down') fail(); }
  else if (hunt(g)) { if (unit(s, g.who).st === 'down') over = 'held'; }
  else if (g.k === 'hold') { if (g.us >= g.need) over = 'held'; else if (g.them >= g.lose) { fail(); over = 'left'; } }
  else if (g.k === 'free') { let out = 0, left = 0; for (const id of g.who) { const p = pilotIn(s, id), by = s.units.find(u => u.carry.includes(id)); if (p.st === 'field' || by?.st === 'field') left++; else if (by?.st === 'out' && by.side === 0) out++; } if (!left) { if (out) over = 'left'; else fail(); } }
  else if (g.k === 'sab' && g.at.every(p => p.set)) { const h = g.hands.map(id => unit(s, id)); if (h.some(u => u.st === 'out')) { blow(s, ev); over = 'left'; } else if (!h.some(u => u.st === 'field')) fail(); }
  if (!over) return; if (!g.lost) { g.done = true; ev.push({ e: 'goal' }); }
  for (const u of s.units) if (u.st === 'field' && (over === 'held' ? u.side > 0 : u.side === 0)) u.st = 'out';
  s.over = over;
}
const pilotIn = (s, id) => s.pilots.find(p => p.id === id);

// ---------- queries ----------
export const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
export const unit = (s, id) => s.units.find(u => u.id === id);
export const unitAt = (s, x, y) => s.units.find(u => u.st === 'field' && u.x === x && u.y === y);
export const pilotAt = (s, x, y) => s.pilots.find(p => p.st === 'field' && p.x === x && p.y === y);
export const level = (s, p) => s.high?.[p.y]?.[p.x] ?? 0;
export const isTall = t => t === 'coral' || t === 'pylon' || t === 'hull' || t === 'block' || isHouse(t);      // hulls and blocks never come down
export const isHouse = t => t === 'house' || t === 'shell';      // whole, then holed: explosions take one down a step at a time
export const isTower = t => t === 'coral' || t === 'pylon';
export const isLow = t => !!t && t !== 'open' && !isTall(t);
export const dist = (a, b) => Math.max(1, Math.round(Math.hypot(a.x - b.x, a.y - b.y)));
const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;
export const alive = (u, p) => u.hp[p] > 0;
export const coat = n => Object.fromEntries(PARTS.map(p => [p, n]));       // n armour on every part
export const maxHp = u => u.max || HUSKS[u.type].hp, moveOf = u => u.mv || HUSKS[u.type].move;
export const has = (u, t) => !!u.tr?.includes(t);                 // skills, scars, refits and moods brought from the campaign
const LEGS = ['ll', 'rl'];
export function maxAp(u) {
  const h = HUSKS[u.type];
  const legs = LEGS.filter(p => alive(u, p)).length, n = h.frameAp + h.legAp * (legs === 1 && knack(u, 'limp') ? 2 : legs) + (has(u, 'ace') && PARTS.some(p => !alive(u, p)) ? 1 : 0);
  return u.stag ? Math.max(1, n - 1) : n;
}
export const canMove = u => alive(u, 'll') || alive(u, 'rl');
export const weaponOk = (u, w) => w.part.every(p => alive(u, p));

function crosses(a, b, x, y) {               // does segment a-b pass through tile x,y?
  const h = .49; let t0 = 0, t1 = 1;
  for (const [p, d, c] of [[a.x, b.x - a.x, x], [a.y, b.y - a.y, y]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p - c) > h) return false; continue; }
    let u = (c - h - p) / d, v = (c + h - p) / d; if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false;
  }
  return true;
}
function between(a, b, fn) {
  for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++)
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) {
      if ((x === a.x && y === a.y) || (x === b.x && y === b.y)) continue;
      if (fn(x, y) && crosses(a, b, x, y)) return true;
    }
  return false;
}
// Towers and hulls always block. Ground blocks when it is higher than both ends.
export const los = (s, a, b) => { const top = Math.max(level(s, a), level(s, b)); return !between(a, b, (x, y) => isTall(s.tiles[y][x]) || level(s, { x, y }) > top); };
export function inCover(s, from, tgt) {
  if (near(from, tgt)) return false;
  if (isLow(s.tiles[tgt.y][tgt.x])) return true;
  return between(from, tgt, (x, y) => near({ x, y }, tgt) && (s.tiles[y][x] !== 'open' || level(s, { x, y }) > level(s, tgt)));
}
export const inArc = (u, t) => { const [dx, dy] = DIRS[u.f]; return (t.x - u.x) * dx + (t.y - u.y) * dy > 0; };
export function faceTo(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
}
// Which side of `t` is `from` on: front / rear / left / right (from the pilot's point of view)
export function sideHit(t, from) {
  const [fx, fy] = DIRS[t.f], dx = from.x - t.x, dy = from.y - t.y;
  const fw = dx * fx + dy * fy, rt = dx * -fy + dy * fx;
  if (fw >= Math.abs(rt)) return 'front';
  if (-fw >= Math.abs(rt)) return 'rear';
  return rt > 0 ? 'right' : 'left';
}
const spotted = (s, side, t) => s.units.some(u => u.side === side && u.st === 'field' && sight(s, u, t));

// Hollows hear a HUSK that has fired since it last activated, at any distance. Quiet ones they only notice within 3 tiles,
// and while a falling tower has their attention (`lured`) that is all they notice.
export const EARSHOT = 3;
export const house = (s, u) => FOES[u.foe || s.foe];                 // a hunter from outside keeps their own ways
export const deaf = (s, u) => u.side > 0 && !!house(s, u).hollow;
export const heard = (s, u, t) => !deaf(s, u) || dist(u, t) <= EARSHOT || (!!t.loud && !u.lured);

// Can u use weapon w on a target {x,y}? Returns null or a short reason it can't.
export function blocked(s, u, w, t) {
  if (!weaponOk(u, w)) return 'Weapon destroyed';
  if (t.x === u.x && t.y === u.y) return 'Pick another tile';
  const d = dist(u, t), far = !w.melee && knack(u, 'zeroed', w);
  if (w.melee ? Math.abs(u.x - t.x) + Math.abs(u.y - t.y) > w.max || (u.x !== t.x && u.y !== t.y) : d > w.max + (far ? 2 : 0)) return 'Out of range';
  if (w.melee && Math.abs(level(s, u) - level(s, t)) > 1) return 'Too steep to reach';
  if (w.min && !far && d < w.min) return 'Too close';
  if (!inArc(u, t)) return 'Behind this HUSK';
  if (deaf(s, u) && !heard(s, u, unitAt(s, t.x, t.y) || t)) return 'It cannot hear that';
  const it = unitAt(s, t.x, t.y) || t; if (!w.indirect && los(s, u, t) && !sees(s, u, it)) return s.sky === 'storm' ? 'Lost in the storm' : 'Too dark to see';
  if (w.indirect ? !spotted(s, u.side, it) : !los(s, u, t)) return w.indirect ? 'No one can see it' : 'No line of sight';
  return null;
}
// How this pilot, weapon and target bend the grades of a die (see `grade`).
function modsOf(u, w, t, moved) {
  const m = {}; if (fits(u, w)) m.sure = true;
  if (knack(u, 'deadeye', w) || (knack(u, 'flank') && sideHit(t, u) === 'rear')) m.crit = 5;
  if (w.melee && knack(u, 'rush') && moved >= 2) m.plus = 1;
  if (u.hot) m.crit = 4;
  if (knack(u, 'overcharge', w)) m.over = 1;
  if (knack(t, 'bulwark')) m.hard = true; if (knack(t, 'shrug')) m.shrug = true;
  return m;
}
export function toHit(s, u, w, t, reaction) {
  const why = [], moved = reaction || s.active === u.id ? u.moved : 0, mods = modsOf(u, w, t, moved); let n = w.melee ? 2 : 3;
  if (!w.melee) {
    if (dist(u, t) > w.opt + (knack(u, 'zeroed', w) ? 2 : 0) && !knack(u, 'steady', w) && !has(u, 'gyros') && !has(u, 'longeye')) { n += has(u, 'oneeye') ? 2 : 1; why.push('long range'); }
    else if (has(u, 'oneeye') && dist(u, t) <= 2) { n--; why.push('close eye'); }
    if (!w.indirect && !w.pierce && !knack(u, 'saturate', w) && inCover(s, u, t)) { n++; why.push('cover'); if (knack(t, 'dug')) { n++; why.push('dug in'); } }
    if (knack(u, 'snap', w) && dist(u, t) <= 3) { n--; why.push('snap shot'); }
    if (knack(u, 'pick', w) && PARTS.some(p => !alive(t, p))) { n--; why.push('picking apart'); }
    if (knack(u, 'crossfire', w) && s.units.some(a => a !== u && a.side === u.side && a.st === 'field' && near(a, t))) { n--; why.push('crossfire'); }
    if (!w.indirect && level(s, u) > level(s, t)) { n--; why.push('high ground'); }
  }
  else if (has(u, 'closer')) { n--; why.push('close work'); }
  if (w.melee && knack(t, 'parry') && armsOf(t).some(q => q.melee && weaponOk(t, q))) { n++; why.push('parried'); }
  if (reaction && knack(t, 'slip')) { n++; why.push('slipstream'); }
  if (knack(u, 'follow') && t.struck?.r === s.round && t.struck.by !== u.id) { n--; why.push('follow up'); }
  if (sideHit(t, u) === 'rear' && !has(t, 'brace')) { n--; why.push('from behind'); }
  if (reaction && has(u, 'watchful')) { n--; why.push('watchful'); }
  if (u.sharp && s.active === u.id) { n -= 2; why.push('dead aim'); }
  if (t.wall >= s.round) { n++; why.push('held line'); }
  if (has(u, 'shaken')) { n++; why.push('shaken'); }
  if (u.grudge === t.id) { n--; why.push(u.side ? 'grudge' : 'vengeance'); }
  if (u.partner && s.units.some(a => a.id === u.partner && a.st === 'field' && near(a, u))) { n--; why.push('partner beside them'); }
  const read = (a, b) => b.knows?.includes(a.id);           // a rival who has studied a pilot takes their habit away
  if (ill(t, 'breach')) { n--; why.push('breached'); }
  if (ill(u, 'pin')) { n++; why.push('suppressed'); }
  const size = HUSKS[t.type].cls[0], fast = canMove(t);
  if (size === 'light' && fast) { n++; why.push('small target'); } else if (size === 'heavy' || size === 'goliath') { n--; why.push('big target'); }
  if (fast && nimble(t) && !t.evade) { n++; why.push('on the move'); }
  if (t.evade && read(t, u)) why.push('knows their habit'); else if (t.evade) { n++; why.push('evading'); }
  if (s.units.some(a => a !== t && a.side === t.side && a.st === 'field' && a.habit === 'bodyguard' && !ill(a, 'shock') && !read(a, u) && near(a, t))) { n++; why.push('bodyguard'); }
  let habit = null; if (read(u, t)) { if (u.habit) why.push('expects their habit'); return { need: Math.min(6, Math.max(2, n)), why, habit, mods }; }
  if (ill(u, 'shock')) return { need: Math.min(6, Math.max(2, n)), why, habit, mods };
  if (u.habit === 'planted' && !moved && !w.melee) { n--; why.push('planted'); habit = 'planted'; }
  if (u.habit === 'opener' && PARTS.every(p => t.hp[p] === maxHp(t)[p]) && !t.chipped) { n--; why.push('opener'); habit = 'opener'; }
  if (u.habit === 'crowder' && dist(u, t) <= 2) { n--; why.push('in your face'); habit = 'crowder'; }
  return { need: Math.min(6, Math.max(2, n)), why, habit, mods };
}
// One d6 per shot, graded: 6 is always critical, the lowest face that connects only grazes.
// mods: sure (never grazes), crit (lowest critical), hard (criticals are hits), shrug (grazes are misses), plus and over (more damage per hit, per critical).
export const grade = (r, need, m = {}) => r < need ? 'miss' : r >= (m.crit || 6) ? (m.hard ? 'hit' : 'critical') : r === need && !m.sure ? (m.shrug ? 'miss' : 'graze') : 'hit';
export const odds = (need, m) => [1, 2, 3, 4, 5, 6].map(r => grade(r, need, m));
export const gradeDmg = (g, dmg, m = {}) => g === 'miss' ? 0 : (g === 'graze' ? Math.ceil(dmg / 2) : g === 'critical' ? Math.ceil(dmg * 1.5) + (m.over || 0) : dmg) + (m.plus || 0);
export const attackCost = (w, aim, u) => w.ap + (aim && !(u && has(u, 'marksman')) ? 1 : 0);

export const aims = (u, w) => !w.noAim && !ill(u, 'shock');

// Zone of control. A HUSK with a real melee weapon controls the tiles in reach to its front and sides, never behind it.
// Stepping into one ends the move there, and stepping out again gives it one free strike before its next turn.
const grips = (s, o) => o.st !== 'field' || o.drone || o.cart || o.big || o.stag || ill(o, 'shock') ? [] : armsOf(o).map((w, i) => [w, i]).filter(([w]) => w.holds && weaponOk(o, w));
const within = (s, o, w, p) => { const dx = p.x - o.x, dy = p.y - o.y, [fx, fy] = DIRS[o.f], n = Math.abs(dx) + Math.abs(dy); return n > 0 && n <= w.max && (!dx || !dy) && dx * fx + dy * fy >= 0 && Math.abs(level(s, o) - level(s, p)) < 2 && los(s, o, p) && sees(s, o, p); };
export const controls = (s, o, p) => grips(s, o).some(([w]) => within(s, o, w, p));
export function zone(s, o) {                 // every tile it controls
  const l = grips(s, o), out = []; if (l.length) for (const [dx, dy] of DIRS) for (let k = 1; k <= 2; k++) { const p = { x: o.x + dx * k, y: o.y + dy * k }; if (inb(p.x, p.y) && !isTall(s.tiles[p.y][p.x]) && l.some(([w]) => within(s, o, w, p))) out.push(p); } return out;
}
// Who gets a free strike if u steps from where it stands to p, and with which weapon.
export const parting = (s, u, p) => s.units.filter(o => o.side !== u.side && !o.parted && controls(s, o, u) && !controls(s, o, p)).map(o => ({ o, wi: grips(s, o).filter(([w]) => within(s, o, w, u)).sort(([a], [b]) => b.dice * b.dmg - a.dice * a.dmg)[0][1] }));

export function reach(s, u, ap = u.ap) {
  const held = new Set(s.units.filter(o => o.side !== u.side).flatMap(o => zone(s, o)).map(p => p.y * W + p.x));
  const easy = has(u, 'saltlegs'), mv = moveOf(u), free = (s.active === u.id && u.moved) || ap <= 0 ? 0 : (u.cls === 'light' && seated(u, u.type) ? 1 : 0) - (ill(u, 'leak') ? 1 : 0) - (u.lag || 0), lim = canMove(u) ? ap * mv + free : 0, leap = knack(u, 'vault') ? 2 : 1, out = new Map(), q = [{ x: u.x, y: u.y, c: 0, prev: null }];
  out.set(u.y * W + u.x, q[0]);
  while (q.length) {
    q.sort((a, b) => a.c - b.c); const n = q.shift();
    if (out.get(n.y * W + n.x) !== n || (n.prev && held.has(n.y * W + n.x))) continue;
    for (const [dx, dy] of DIRS) {
      const x = n.x + dx, y = n.y + dy; if (!inb(x, y)) continue;
      const t = s.tiles[y][x], o = unitAt(s, x, y);
      const up = level(s, { x, y }) - level(s, n);
      if (isTall(t) || (o && o.side !== u.side) || Math.abs(up) > leap) continue;
      const c = n.c + (isLow(t) && !easy ? 2 : 1) + (up > 0 && !easy && !(u.side && house(s, u).climbs) ? 1 : 0), k = y * W + x;
      if (c > lim || (out.has(k) && out.get(k).c <= c)) continue;
      const m = { x, y, c, prev: n }; out.set(k, m); q.push(m);
    }
  }
  for (const n of out.values()) {
    n.ap = n.c ? Math.max(1, Math.ceil((n.c - free) / mv)) : 0;
    if (n.prev && (unitAt(s, n.x, n.y) || pilotAt(s, n.x, n.y))) n.pass = true;
  }
  return out;
}
export function pathTo(n) { const p = []; for (; n; n = n.prev) p.unshift({ x: n.x, y: n.y }); return p; }
export function autoFace(s, u, path) {
  const end = path[path.length - 1], foes = s.units.filter(e => e.side !== u.side && e.st === 'field');
  const seen = foes.filter(e => los(s, end, e)), pool = seen.length ? seen : foes;
  if (!pool.length) return u.f;
  return faceTo(end, pool.reduce((a, b) => dist(end, b) < dist(end, a) ? b : a));
}
export const pilotsNear = (s, u) => u.drone ? [] : s.pilots.filter(p => p.st === 'field' && near(p, u) && !(p.x === u.x && p.y === u.y) && !(p.cage && u.side));
export const exitRow = side => side === 0 ? H - 1 : 0, exitOf = u => u.cart ? 0 : exitRow(u.side);

export function fallPath(s, from, t) {       // tiles a toppled tower lands on
  const dx = t.x - from.x, dy = t.y - from.y;
  const [fx, fy] = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
  const out = [];
  for (let i = 1; i <= 2; i++) {
    const x = t.x + fx * i, y = t.y + fy * i;
    if (!inb(x, y) || s.tiles[y][x] === 'hull' || level(s, { x, y }) > level(s, t)) break;
    out.push({ x, y }); if (isTower(s.tiles[y][x])) break;
  }
  return { dir: [fx, fy], tiles: out };
}
// What a blast on `at` does to v: a light machine catches less of it anywhere but the middle.
export const splash = (u, w, v, at) => Math.max(1, w.dmg + (fits(u, w) ? 1 : 0) - (HUSKS[v.type].cls[0] === 'light' && (v.x !== at.x || v.y !== at.y) ? 1 : 0));
export const blast = t => [[0, 0], ...DIRS].map(([dx, dy]) => ({ x: t.x + dx, y: t.y + dy })).filter(p => inb(p.x, p.y));

// ---------- actions ----------
export function activate(s, id) {
  const u = unit(s, id); if (s.active === id) return;
  s.active = id; u.ap = maxAp(u); u.stag = false; u.moved = 0; u.attacked = u.parted = false; u.ow = null; u.evade = false; u.loud = !!u.cart; u.chained = false; if (u.drone) u.fresh = false; u.twice = u.sharp = u.hot = false;
}

// About how much its plates will stop: on one part they wear down hit by hit, otherwise the hits are spread about.
export const stopped = (u, aim, hits, dmg, breach) => { if (!u.clad) return 0; const at = p => Math.max(0, (u.hp[p] ? u.clad[p] || 0 : 0) - (breach ? 1 : 0)); if (!aim) return hits * LOC.slice(1).reduce((n, p) => n + Math.min(dmg, at(p) || (u.hp[p] ? 0 : at('f'))), 0) / 6; let n = 0; for (let i = 0; i < hits; i++) n += Math.min(1, hits - i) * Math.min(dmg, Math.max(0, at(aim) - i)); return n; };
function hurt(s, u, part, dmg, by, ev, graze, breach) {
  if (u.st !== 'field') return; if (by && by.side !== u.side) u.struck = { r: s.round, by: by.id };
  if (u.drone || !alive(u, part)) part = 'f';
  if (part === 'f' && plated(u)) dmg = Math.ceil(dmg / 2);
  const plate = u.clad?.[part] || 0, soak = Math.min(dmg, Math.max(0, plate - (breach ? 1 : 0))), worn = plate > 0 && dmg > 0; if (worn) { u.clad[part]--; dmg -= soak; u.chipped = true; }      // a plate takes its value off every hit, and 1 off itself. Breach damage finds it worth 1 less
  if (graze) dmg = Math.min(dmg, u.hp[part] - 1);          // a graze never destroys a part
  const held = part === 'f' && dmg >= u.hp.f && has(u, 'diehard') && !u.spent; if (held) { dmg = u.hp.f - 1; u.spent = true; }   // once a battle
  u.hp[part] = Math.max(0, u.hp[part] - dmg);
  const lost = u.hp[part] === 0;
  ev.push({ e: 'hurt', id: u.id, part, dmg, lost, held, ...(worn ? { soak, plate: plate - 1 } : {}) });
  if (!lost) return;
  if (part === 'f') return down(s, u, by, ev);
  if (part === 'll' || part === 'rl') { if (!(knack(u, 'limp') && canMove(u))) u.ap = Math.max(0, u.ap - (knack(u, 'limp') ? 2 : 1)); if (!canMove(u)) u.evade = false; }
  if (u.ow != null && !weaponOk(u, armsOf(u)[u.ow])) u.ow = null;
}
// Bring on a status. One that lands during the victim's own turn also covers the next.
function afflict(s, t, k, ev) {
  if (t.st !== 'field' || (has(t, 'sealed') && (k === 'burn' || k === 'leak')) || (has(t, 'shunt') && (k === 'shock' || k === 'stag')) || (steady(t) && (k === 'stag' || k === 'pin'))) return; const old = ails(t).includes(k);
  if (k === 'stag') { if (old) return; t.stag = true; }
  else { (t.fx ??= {})[k] = (k === 'burn' ? 2 : 1) + (s.active === t.id ? 1 : 0); if (k === 'shock') { t.ow = null; t.evade = false; } if (old) return; }
  ev.push({ e: 'status', id: t.id, k });
}
function wearOff(u, ev) {
  if (u.st !== 'field' || !u.fx) return;
  if (ill(u, 'burn') && u.hp.f > 1) { u.hp.f--; ev.push({ e: 'burn', id: u.id, part: 'f', dmg: 1 }); }
  for (const k of Object.keys(u.fx)) if (--u.fx[k] <= 0) delete u.fx[k];
}
function freeNear(s, x, y) {
  for (let r = 1; r < 5; r++) {
    const c = [];
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const a = x + i, b = y + j;
      if (Math.max(Math.abs(i), Math.abs(j)) === r && inb(a, b) && !isTall(s.tiles[b][a]) && !unitAt(s, a, b) && !pilotAt(s, a, b)) c.push({ x: a, y: b });
    }
    if (c.length) return c[Math.floor(rng() * c.length)];
  }
  return { x, y };
}
function down(s, u, by, ev) {
  u.st = 'down'; u.ap = 0; u.ow = null;
  if (!u.drone) s.tiles[u.y][u.x] = 'wreck';
  if (by?.link) by = unit(s, by.link);                     // a drone's work goes to the pilot who sent it out
  if (by && by.side !== u.side && !u.drone) { by.downs++; s.notes.push({ k: 'down', by: by.id, of: u.id }); }
  ev.push({ e: 'down', id: u.id, x: u.x, y: u.y }); din(s, 2, by);
  const eject = (id, name, side) => {
    const at = freeNear(s, u.x, u.y);
    let p = s.pilots.find(q => q.id === id);
    if (!p) { p = { id, name, side, ...(u.foe && id === u.id ? { foe: u.foe } : {}) }; s.pilots.push(p); }
    Object.assign(p, at, { st: 'field' });
    ev.push({ e: 'eject', id, x: at.x, y: at.y, fx: u.x, fy: u.y });
  };
  if (!deaf(s, u) && !u.cart && !u.drone) eject(u.id, u.pilot, u.side);
  for (const id of u.carry) { const p = s.pilots.find(q => q.id === id); eject(id, p.name, p.side); }
  u.carry = [];
}
function killPilot(s, p, by, ev) {
  if (p.cage) return;                                       // steel on every side
  p.st = 'dead'; if (by) s.notes.push({ k: 'killed', by: by.link || by.id, of: p.id });
  ev.push({ e: 'pilotDead', id: p.id });
}
const mapSide = (part, side) =>
  side === 'left' ? ({ ra: 'la', rl: 'll' })[part] || part : side === 'right' ? ({ la: 'ra', ll: 'rl' })[part] || part : part;
const LOC = [null, 'la', 'ra', 'll', 'rl', 'f', 'f'];

const fixed = u => knack(u, 'rooted') || huge(u);
function shoot(s, u, wi, t, aim, ev, reaction) {
  const w = armsOf(u)[wi], { need, why, habit, mods } = toHit(s, u, w, t, reaction), side = sideHit(t, u); if (!w.melee) { u.loud = true; din(s, w.ap > 1 ? 2 : 1, u); }
  if (habit && !reaction) s.notes.push({ k: 'habit', by: u.id, h: habit });
  if (t.evade && t.habit) s.notes.push({ k: 'habit', by: t.id, h: t.habit });
  const shots = [];
  for (let i = 0; i < w.dice; i++) {
    const r = d6(), g = grade(r, need, mods), hit = g !== 'miss'; let part = null, loc = null;
    if (hit) {
      loc = aim ? null : d6();
      part = mapSide(aim || (w.limbs && loc > 4 ? (loc === 5 ? 'll' : 'rl') : LOC[loc]), side);
      const sh = HUSKS[t.type].shield;
      if (sh && side === 'front' && part === 'f' && alive(t, sh) && !w.indirect) part = sh;
      if (t.drone || !alive(t, part)) part = 'f';
    }
    shots.push({ r, hit, g, loc, part });
  }
  ev.push({ e: 'attack', id: u.id, wi, to: t.id, x: t.x, y: t.y, need, mods, why, side, shots, reaction });
  for (const h of shots) if (h.hit) hurt(s, t, h.part, gradeDmg(h.g, w.dmg, mods), u, ev, h.g === 'graze', w.fx === 'breach');
  const crit = shots.some(h => h.g === 'critical');
  if (w.marks ? shots.some(h => h.hit) : w.fx === 'pin' ? shots.filter(h => h.hit).length > 2 : crit) afflict(s, t, w.fx, ev);
  if (crit && knack(u, 'stagger', w)) afflict(s, t, 'stag', ev);
  if (w.push && !fixed(t) && shots[0].hit && shots[0].g !== 'graze' && t.st === 'field') {
    const x = t.x * 2 - u.x, y = t.y * 2 - u.y;
    const drop = level(s, t) - level(s, { x, y });
    if (!inb(x, y) || drop < 0 || isTall(s.tiles[y][x]) || unitAt(s, x, y) || pilotAt(s, x, y)) hurt(s, t, 'f', 1, u, ev);
    else { t.x = x; t.y = y; ev.push({ e: 'push', id: t.id, x, y, drop }); for (let i = 0; i < drop; i++) hurt(s, t, d6() > 3 ? 'll' : 'rl', 1, u, ev); }
  }
  if (w.pull && !fixed(t) && !t.cart && shots.some(h => h.hit && h.g !== 'graze') && t.st === 'field') {      // gravity: straight in, until something is in the way
    let n = 0;
    for (; n < 2 && Math.abs(u.x - t.x) + Math.abs(u.y - t.y) > 1; n++) { const dx = u.x - t.x, dy = u.y - t.y, x = t.x + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0), y = t.y + (Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy)); if (Math.abs(level(s, t) - level(s, { x, y })) > 1 || isTall(s.tiles[y][x]) || unitAt(s, x, y) || pilotAt(s, x, y)) break; t.x = x; t.y = y; }
    if (n) ev.push({ e: 'push', id: t.id, x: t.x, y: t.y, drop: 0 });
  }
}
function topple(s, by, from, t, ev) {
  const { dir, tiles } = fallPath(s, from, t), kind = s.tiles[t.y][t.x];
  s.tiles[t.y][t.x] = 'stump'; din(s, 3, by);
  ev.push({ e: 'topple', x: t.x, y: t.y, dir, tiles, kind });
  for (const q of tiles) {
    if (isTower(s.tiles[q.y][q.x])) { topple(s, by, t, q, ev); continue; }
    if (s.tiles[q.y][q.x] === 'open') s.tiles[q.y][q.x] = 'rubble';
    const v = unitAt(s, q.x, q.y), p = pilotAt(s, q.x, q.y);
    if (p) killPilot(s, p, by, ev);
    if (v && !knack(v, 'rooted')) for (let i = 0; i < 2; i++) hurt(s, v, LOC[d6()], 2, by, ev);
  }
  const ears = s.units.filter(v => v.st === 'field' && deaf(s, v) && v.side !== by.side); if (ears.length) {   // nothing on the Pan is louder than a tower coming down
    const at = tiles.at(-1) || { x: t.x, y: t.y }; for (const v of ears) v.lured = { x: at.x, y: at.y };
    if (!ev.some(e => e.e === 'lure')) ev.push({ e: 'lure', ...at });
  }
}
// A demolition charge: cover in the blast is gone and the tile it hits sinks a level. A neighbour left standing
// two levels above it slumps too, so no ledge is ever too high to climb. Anyone who drops hurts a leg.
function raze(s, by, at, cover, ev) {
  const sunk = [], q = level(s, at) ? [at] : [];
  while (q.length) {
    const p = q.shift(); s.high[p.y][p.x]--; sunk.push({ x: p.x, y: p.y });
    for (const [dx, dy] of DIRS) { const n = { x: p.x + dx, y: p.y + dy }; if (inb(n.x, n.y) && level(s, n) - level(s, p) > 1 && !q.some(z => z.x === n.x && z.y === n.y)) q.push(n); }
  }
  for (const p of cover) s.tiles[p.y][p.x] = 'open';
  if (!sunk.length && !cover.length) return;
  ev.push({ e: 'raze', sunk, cover, high: s.high.map(r => [...r]) });
  for (const p of sunk) { const v = unitAt(s, p.x, p.y); if (v) hurt(s, v, d6() > 3 ? 'll' : 'rl', 1, by, ev); }
}

export function move(s, id, path, face) {
  const u = unit(s, id), ev = []; activate(s, id);
  const n = reach(s, u).get(path[path.length - 1].y * W + path[path.length - 1].x);
  if (!n || n.pass || !n.ap) return ev;
  u.ap -= n.ap;
  let leg = [{ x: u.x, y: u.y }];
  const flush = () => { if (leg.length > 1) ev.push({ e: 'move', id, path: leg, f: u.f }); leg = [{ x: u.x, y: u.y }]; };
  for (let i = 1; i < path.length; i++) {
    const p = path[i], was = path[i - 1], thrown = () => u.st !== 'field' || !canMove(u) || u.x !== was.x || u.y !== was.y;
    for (const { o, wi } of parting(s, u, p)) { flush(); o.parted = true; shoot(s, o, wi, u, null, ev, 'part'); if (thrown()) break; }
    if (thrown()) break;
    u.f = faceTo(u, p); u.x = p.x; u.y = p.y; u.moved++; leg.push(p);
    if (unitAt(s, p.x, p.y) !== u || pilotAt(s, p.x, p.y)) continue;    // passing over a friend
    for (const o of s.units) {
      if (o.side === u.side || o.st !== 'field' || o.ow == null) continue;
      if (blocked(s, o, armsOf(o)[o.ow], u)) continue;
      flush(); const wi = o.ow; o.ow = null; shoot(s, o, wi, u, null, ev, true);
      if (u.st !== 'field' || u.x !== p.x || u.y !== p.y) break;
    }
    if (u.st !== 'field' || !canMove(u) || u.x !== p.x || u.y !== p.y) break;
  }
  flush();
  if (u.cart && u.st === 'field' && u.y === exitOf(u)) { u.ap = 0; u.st = 'out'; ev.push({ e: 'extract', id }); return ev.concat(check(s)); }
  if (u.st === 'field') {
    u.f = face; ev.push({ e: 'face', id, f: face });
    if (!ill(u, 'shock') && (has(u, 'ghost') || (u.habit === 'runner' && u.moved >= 3))) u.evade = true;
  }
  return ev.concat(check(s));
}
export const turnCost = u => u.cls === 'medium' && seated(u, u.type) ? 0 : 1;
export function pivot(s, id, f) { const u = unit(s, id), n = turnCost(u); activate(s, id); if (u.ap < n || u.f === f) return []; u.ap -= n; u.f = f; return [{ e: 'face', id, f }]; }

// target: {unit:id} | {pilot:id} | {tile:{x,y}} (area weapons and toppling)
export function attack(s, id, wi, target, aim = null) {
  const u = unit(s, id), w = armsOf(u)[wi], ev = []; activate(s, id);
  if (!aims(u, w) || !target.unit || unit(s, target.unit).drone) aim = null;
  const cost = attackCost(w, aim, u); if (u.attacked || u.ap < cost) return ev;
  const t = target.unit ? unit(s, target.unit) : target.pilot ? s.pilots.find(p => p.id === target.pilot) : target.tile;
  if (blocked(s, u, w, t)) return ev;
  const kills = u.downs; u.ap -= cost; u.attacked = !u.twice; u.twice = false; if (!w.melee) u.loud = true;
  if (w.area) { din(s, 3, u);
    const at = { x: t.x, y: t.y }, cover = w.raze ? blast(at).filter(q => ['low', 'rubble', 'stump'].includes(s.tiles[q.y][q.x])) : []; ev.push({ e: 'blast', id, wi, ...at });
    for (const q of blast(at)) {
      const v = unitAt(s, q.x, q.y), p = pilotAt(s, q.x, q.y);
      if (p) killPilot(s, p, u, ev);
      if (v) hurt(s, v, LOC[d6()], splash(u, w, v, at), u, ev);
      if (v && q.x === at.x && q.y === at.y) afflict(s, v, 'burn', ev);
      crack(s, q, ev); const dump = !u.side && s.goal?.k === 'sab' && s.goal.at.find(z => !z.set && z.x === q.x && z.y === q.y); if (dump) { arm(s, dump, u); ev.push({ e: 'plant', id, x: q.x, y: q.y }); }
    }
    if (isTower(s.tiles[at.y][at.x])) topple(s, u, u, at, ev);
    if (w.raze) {
      for (const q of blast(at).slice(1)) if (isTower(s.tiles[q.y][q.x])) topple(s, u, at, q, ev);
      raze(s, u, at, cover, ev);
    }
  } else if (target.unit) shoot(s, u, wi, t, aim, ev);
  else if (target.pilot) {
    const shots = Array.from({ length: w.dice }, () => { const r = d6(); return { r, hit: r >= 4, g: grade(r, 4) }; });
    ev.push({ e: 'attack', id, wi, x: t.x, y: t.y, need: 4, why: ['on foot'], shots });
    if (shots.some(q => q.hit)) killPilot(s, t, u, ev);
  } else if (isTower(s.tiles[t.y][t.x])) {
    s.notes.push({ k: 'topple', by: u.link || id });
    ev.push({ e: 'attack', id, wi, x: t.x, y: t.y, shots: [] }); topple(s, u, u, t, ev);
  }
  if (u.downs > kills && has(u, 'chain') && !u.chained && u.st === 'field') { u.chained = true; u.attacked = false; ev.push({ e: 'chain', id }); }
  return ev.concat(check(s));
}
export function overwatch(s, id, wi) {
  const u = unit(s, id), w = armsOf(u)[wi]; activate(s, id);
  if (u.attacked || u.ap < w.ap || !weaponOk(u, w) || w.area || ill(u, 'shock')) return [];
  u.ap -= w.ap; u.attacked = true; u.ow = wi; return [{ e: 'overwatch', id }];
}
// ---------- drones ----------
export const canDeploy = (s, u) => !!HUSKS[u.type].bay && !u.sent && !s.over && u.st === 'field' && !ill(u, 'shock');
export const berths = (s, u) => { const out = []; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = { x: u.x + i, y: u.y + j }; if (inb(p.x, p.y) && !isTall(s.tiles[p.y][p.x]) && Math.abs(level(s, p) - level(s, u)) < 2 && !unitAt(s, p.x, p.y) && !pilotAt(s, p.x, p.y)) out.push(p); } return out; };
export function deploy(s, id, at) {          // once a battle; the drone is unfolded this round and acts from the next
  const u = unit(s, id); activate(s, id); if (u.ap < 1 || !canDeploy(s, u) || !berths(s, u).some(p => p.x === at.x && p.y === at.y)) return [];
  const type = HUSKS[u.type].bay, d = { ...mk(id + '-d', u.side, type, HUSKS[type].name, null, at.x, at.y, u.f), drone: true, link: id, acted: true, fresh: true, ...(u.foe ? { foe: u.foe } : {}) };
  u.ap--; u.sent = true; s.units.push(d); return [{ e: 'deploy', id, d: d.id }];
}
// Who a repair drone could patch from where it stands, and which part needs it most. A lost part stays lost.
export function worn(u) { const m = maxHp(u), l = (u.drone ? ['f'] : PARTS).filter(p => u.hp[p] > 0 && u.hp[p] < m[p]); return l.sort((a, b) => u.hp[a] / m[a] - u.hp[b] / m[b])[0] || null; }
export const mendable = (s, u) => !HUSKS[u.type].mends ? [] : s.units.filter(t => t !== u && t.side === u.side && t.st === 'field' && !t.cart && near(u, t) && worn(t));
export function mend(s, id, tid) {
  const u = unit(s, id), t = unit(s, tid); activate(s, id); if (u.ap < 1 || u.attacked || !mendable(s, u).includes(t)) return [];
  const part = worn(t), n = Math.min(HUSKS[u.type].mends, maxHp(t)[part] - t.hp[part]); u.ap--; u.attacked = true; t.hp[part] += n; return [{ e: 'mend', id, to: tid, part, n }];
}
function unplug(s, ev) { for (const d of s.units) if (d.drone && d.st === 'field' && unit(s, d.link)?.st !== 'field') { d.st = 'down'; d.ap = 0; d.ow = null; ev.push({ e: 'dark', id: d.id }); } }
export function grab(s, id, pid) {           // rescue a friend or capture an enemy
  const u = unit(s, id), p = s.pilots.find(q => q.id === pid); activate(s, id);
  const cost = has(u, 'quickhands') ? 0 : 1; if (u.ap < cost || !pilotsNear(s, u).includes(p)) return [];
  u.ap -= cost; p.st = 'carried'; if (p.cage === 'bars' && s.tiles[p.y][p.x] === 'open' && !unitAt(s, p.x, p.y)) s.tiles[p.y][p.x] = 'pen'; delete p.cage; u.carry.push(pid);
  return [{ e: 'grab', id, pid, friend: p.side === u.side }];
}
// Wreckers only: drag off an adjacent HUSK that has no legs left, pilot and all. Costs 2 AP.
export const canHaul = (s, u, t) => u.side & 1 && !!house(s, u).hauls && t.side === 0 && !t.cart && t.st === 'field' && !canMove(t) && near(u, t);
export function haul(s, id, tid) {
  const u = unit(s, id), t = unit(s, tid); activate(s, id);
  if (u.ap < 2 || !canHaul(s, u, t)) return [];
  u.ap -= 2; t.st = 'hauled'; t.by = id; t.ow = null; s.notes.push({ k: 'haul', by: id, of: tid });
  for (const pid of t.carry) s.pilots.find(p => p.id === pid).st = 'captured';
  t.carry = [];
  return [{ e: 'haul', id, of: tid }, ...check(s)];
}
export function extract(s, id) {
  const u = unit(s, id); activate(s, id);
  if (u.drone || u.ap < 1 || u.y !== exitOf(u)) return [];
  u.ap = 0; u.st = 'out'; return [{ e: 'extract', id }, ...check(s)];
}
export function concede(s) {                 // give up the field: whoever is still on it is lost
  if (s.over) return []; for (const u of s.units) if (!u.side && u.st === 'field') { u.st = 'down'; if (!u.cart && !u.drone && !s.pilots.some(p => p.id === u.id)) s.pilots.push({ id: u.id, name: u.pilot, side: 0, x: u.x, y: u.y, st: 'field' }); }
  return check(s);
}
export const DUSK = 20;                     // no battle outlasts the light: they break off now, and are gone 5 rounds later
export function endActivation(s) {
  const u = unit(s, s.active), ev = []; if (u) { u.acted = !huge(u) || !!u.again; u.again = true; u.ap = 0; u.lured = null; if (!s.over) wearOff(u, ev); }
  s.active = null; if (s.over) return [];
  const ready = side => s.units.some(v => v.side === side && v.st === 'field' && !v.acted), after = [1, 2, 3, 4].map(n => (s.side + n) % 4).find(ready);
  if (after != null) s.side = after;
  else {
    if (s.units.some(v => v.big)) { strikes(s, ev); ev.push(...check(s)); if (s.over) return ev; }
    if (live(s) && s.goal.k === 'sab') { blow(s, ev); ev.push(...check(s)); if (s.over) return ev; }
    if (live(s) && s.goal.k === 'hold') { const by = holder(s); if (by != null) s.goal[by ? 'them' : 'us']++; ev.push({ e: 'score', by }); ev.push(...check(s)); if (s.over) return ev; }
    s.round++; for (const v of s.units) v.acted = v.again = false;
    s.side = s.round % 2 ? 0 : 1;
    ev.push({ e: 'round', n: s.round }); if (s.sky === 'storm' && s.round > BLOWN) { s.sky = null; ev.push({ e: 'clear' }); } arrivals(s, ev); const left = s.units.filter(v => v.side && v.st === 'field');
    if (s.round >= DUSK && !s.withdraw && left.length) { s.withdraw = true; ev.push({ e: 'withdraw', dusk: true }); }
    if (s.round >= DUSK + 5) { for (const v of left) v.st = 'out'; ev.push(...check(s)); }
    if (!s.over && !ready(s.side)) s.side = [0, 1, 2, 3].find(ready);
  }
  return ev;
}
function check(s) {
  const ev = [];
  if (s.over) return ev;
  unplug(s, ev); lapse(s, ev); judge(s, ev); listen(s, ev); const done = s.over, f = side => s.units.filter(u => u.side === side && u.st === 'field' && !u.cart && !u.drone).length;
  if (!done && !s.withdraw && f(1) && !(live(s) && hunt(s.goal)) && FOES[s.foe].leaves(s)) {
    s.withdraw = true; ev.push({ e: 'withdraw' });
  }
  const none = !f(1) && !f(2) && !f(3); if (done || none || !f(0)) {
    if (!done && none && live(s) && !hunt(s.goal)) s.goal.done = true;      // nobody left to stop you
    s.over = done || (none ? 'held' : s.units.some(u => u.side === 0 && u.st === 'out') ? 'left' : 'lost');
    const mine = s.over === 'held';                          // who picks up whoever is left on foot
    for (const p of s.pilots) if (p.st === 'field') p.st = !p.side === mine ? 'safe' : 'captured';
    for (const u of s.units) for (const id of u.carry) { const p = s.pilots.find(q => q.id === id); p.st = !p.side === !u.side ? 'safe' : 'captured'; }
    if (s.goal?.k === 'free') { s.goal.done = s.goal.who.some(id => pilotIn(s, id).st === 'safe'); s.goal.lost = !s.goal.done; }
    ev.push({ e: 'over' });
  }
  return ev;
}
