// How every weapon looks and sounds. No rules in here: change anything and no fight plays out differently.
// Shots:  s sprite in flight, or beam the kind of beam   c its colour (left out: the colour of the side that fired)   k size   v milliseconds a tile
//         n rounds for each die, in milliseconds apart   gap milliseconds between dice   wide scatter in tiles   arms 2: left and right barrels in turn
//         flash muzzle and fk its size   wind milliseconds of charging first   brass spent cases   puff smoke left behind   fly how a missile climbs
//         hit what lands on armour   snd [sound, pitch, weight]   kick shove on the gunner   pull draws the target in   bang how a blast goes off
// Blows:  s sprite   move how the machine goes in (see MOVES in board.js)   c, k, snd as above   quake shake on contact   raise height it lands at

// Bullets go by calibre: every gun of a size fires the same round, and its cadence (n, in, gap, wide, arms) is what sets it apart.
const SMALL = { s: 'round', k: .7, flash: 'jet', fk: .6, brass: 1, snd: ['rifle', 1.4, .6] }, MEDIUM = { s: 'round', k: 1.1, flash: 'jet', fk: .9, brass: 1, snd: ['rifle', 1, 1], kick: .08 };
const LARGE = { s: 'slug', k: .95, v: 30, flash: 'brake', fk: .75, brass: 2, snd: ['cannon', 1.3, .75], kick: .18 };         // one big round at a time
const HEAVY = { s: 'shell', k: .75, v: 48, flash: 'brake', fk: .75, brass: 2, snd: ['rifle', .7, 1.1], kick: .12 };         // slow enough to see each one go, and it shoves the gunner back
const BOMB = { s: 'shell', k: 1.25, fly: 'shell', puff: 1, flash: 'brake', fk: 1.2, snd: ['cannon', .7, 1.1], kick: .28 };  // goes off where it lands, on a low arc
const ROCKET = { s: 'rocket', puff: 1, flash: 'jet', fk: .7, back: 1, snd: ['missile', 1, 1], hit: 'warhead' };
export const ARMS = {
  // ---- small calibre ----
  'Carbine': { ...SMALL, gap: 130 },
  'Assault carbine': { ...SMALL, n: 2, in: 45, gap: 125, wide: .16 },
  'Twin machine pistols': { ...SMALL, n: 3, in: 26, gap: 80, wide: .34, arms: 2 },
  // ---- medium calibre ----
  'Rifle': { ...MEDIUM, gap: 260 },
  'Burst rifle': { ...MEDIUM, gap: 60 },
  'Drum gun': { ...MEDIUM, n: 2, in: 70, gap: 140, wide: .22 },
  'Twin machine guns': { ...MEDIUM, n: 2, in: 42, gap: 84, wide: .2, arms: 2 },
  'Shotgun': { ...MEDIUM, s: 'pellet', k: 1.3, n: 6, in: 0, gap: 320, wide: .46, flash: 'fan', fk: 1, brass: 2, snd: ['scatter', 1, 1], kick: .18 },
  // ---- large calibre, single shots ----
  'Hand cannon': { ...LARGE },
  'Arm cannon': { ...LARGE, k: 1.1, fk: 1, kick: .22, snd: ['cannon', 1.1, .85] },
  'Autocannon': { ...LARGE, gap: 210, kick: .12, snd: ['cannon', 1.55, .6] },
  'Anti-materiel rifle': { ...LARGE, s: 'spike', k: 1, v: 9, fk: 1.3, wind: 260, sight: 1, snd: ['crack', 1, 1], hit: 'pierce', kick: .3 },
  // ---- heavy guns ----
  'Rotary cannon': { ...HEAVY, n: 3, in: 34, gap: 102, wide: .26, wind: 420, spin: 1 },
  'Twin belt-fed guns': { ...HEAVY, n: 2, in: 80, gap: 160, wide: .24, arms: 2, snd: ['rifle', .58, 1.2] },
  'Assault cannon': { ...HEAVY, k: 1.2, fk: 1.2, snd: ['cannon', .85, 1.1], kick: .26 },
  // ---- explosive shells and rockets ----
  'Shoulder cannon': { ...BOMB, high: .95, hit: 'pop', hk: .8 },
  'Grenade': { ...BOMB, s: 'grenade', k: 1, puff: 0, flash: 'jet', fk: .5, snd: ['lob', 1, 1], bang: 'frag', kick: .08 },
  'Mortar': { ...BOMB, k: 1, up: 1, flash: 'fan', fk: .9, snd: ['lob', .7, 1.3], bang: 'crater', kick: .18 },
  'Howitzer': { ...BOMB, k: 1.5, up: 1, fk: 1.6, snd: ['cannon', .55, 1.3], bang: 'quake', kick: .34 },
  'Twin siege cannons': { ...BOMB, k: 1.6, n: 2, in: 130, arms: 2, fk: 1.6, high: .95, snd: ['cannon', .62, 1.3], bang: 'twin', kick: .36 },
  'Rocket launcher': { ...ROCKET, k: 1.35, v: 74, fly: 'rocket', puff: 2, fk: 1, snd: ['missile', .75, 1.2], hk: 1.2, kick: .14 },
  'Missile box': { ...ROCKET, k: .85, gap: 170, fly: 'arc', hk: .9 },
  'Missile pods': { ...ROCKET, k: .8, gap: 90, arms: 2, fly: 'weave', snd: ['missile', 1.25, .8], hk: .8 },
  'Missile batteries': { ...ROCKET, k: .95, gap: 125, arms: 2, fly: 'climb', up: 1, flash: 'fan', snd: ['missile', .85, 1], hk: 1 },
  // ---- Choir: violet ----
  'Precision particle rifle': { beam: 'line', k: 1.5, c: '#c36bff', wind: 380, flash: 'ring', snd: ['beam', 1.4, .9], hit: 'pierce', kick: .12 },
  'Particle accelerator': { beam: 'helix', k: 1.3, c: '#a93cff', wind: 460, flash: 'ring', fk: 1.4, snd: ['beam', .7, 1.2], hit: 'zap', hk: 1.2, kick: .26 },
  'Plasma sidearm': { s: 'orb', k: .7, c: '#d050ff', v: 52, gap: 180, flash: 'ring', fk: .6, snd: ['pulse', .8, .9], hit: 'plasma', hk: .65 },
  'Multi-emitter plasma cannon': { s: 'orb', k: .8, c: '#8f5bff', v: 60, n: 3, in: 50, gap: 210, fan: 1, flash: 'ring', fk: .8, wind: 340, snd: ['pulse', .6, 1.1], hit: 'plasma', hk: .95, kick: .1 },
  'Gravity emitter': { s: 'well', k: 1.1, c: '#7a5cff', v: 85, gap: 330, flash: 'charge', fk: .8, snd: ['gravity', 1, 1], hit: 'pull', hk: 1, pull: 1 },
  // ---- Lodestar: gold ----
  'Laser carbine': { beam: 'line', k: .7, c: '#ffc02e', n: 2, in: 60, gap: 130, wide: .1, flash: 'ring', fk: .4, snd: ['pulse', 1.7, .6], hit: 'sizzle', hk: .8 },
  'Dual pulse emitters': { s: 'pulse', c: '#ffd24a', v: 44, gap: 105, arms: 2, flash: 'ring', fk: .6, snd: ['pulse', 1.25, .8], hit: 'zap', hk: .5 },
  'Precision beam rifle': { beam: 'line', k: 1, c: '#ffe07a', n: 3, in: 0, fan: 1, wind: 380, flash: 'ring', fk: 1.1, snd: ['beam', 1.8, .8], hit: 'sizzle', hk: 1.7 },
  'Blaster': { s: 'bolt', k: .9, c: '#ffb01f', flash: 'ring', fk: .8, snd: ['pulse', 1, 1], hit: 'sizzle', hk: 1.3, kick: .1 },
  'Heavy blaster': { s: 'bolt', k: 1.4, c: '#ff9417', v: 42, n: 2, in: 90, flash: 'ring', fk: 1.2, snd: ['pulse', .65, 1.2], hit: 'plasma', hk: .75, kick: .18 },
  'Plasma accelerator': { s: 'orb', k: 1.35, c: '#ffc23a', v: 50, gap: 260, wind: 360, tail: 1, flash: 'ring', fk: 1.4, snd: ['beam', .9, 1], hit: 'plasma', hk: 1.35, kick: .24 },
  'Twin particle cannons': { beam: 'lance', k: 1, c: '#ffb52a', gap: 380, arms: 2, wind: 460, flash: 'ring', fk: 1.5, snd: ['beam', .55, 1.3], hit: 'zap', hk: 1.35, kick: .3 },
  // ---- independents: blue ----
  'Energy rifle': { s: 'spike', k: .95, c: '#35d0ff', v: 16, wind: 300, tail: 1, flash: 'ring', fk: 1.2, snd: ['beam', 1.15, .9], hit: 'pierce', kick: .16 },
  'Coil cannon': { s: 'coil', k: 1.4, c: '#4aa8ff', v: 20, wind: 460, tail: 2, flash: 'ring', fk: 1.6, snd: ['crack', .6, 1.2], hit: 'zap', hk: 1.3, kick: .32 },

  // ---- edges ----
  'Dagger': { s: 'stab', move: 'poke', snd: ['swing', 1.5, .7] },
  'Twin daggers': { s: 'cross', k: .72, move: 'poke', snd: ['swing', 1.7, .7] },
  'Katana': { s: 'cut', k: 1.1, move: 'dash', snd: ['blade', 1.2, .9] },
  'Odachi': { s: 'sweep', k: 1.2, move: 'dash', snd: ['blade', .85, 1.1], quake: .05 },
  'Greatsword': { s: 'cleave', k: 1.25, move: 'heave', snd: ['blade', .6, 1.3], quake: .1, floor: 1 },
  'Bladed spear': { s: 'thrust', k: 1.1, move: 'reach', snd: ['swing', 1.1, 1] },
  'Crescent blade': { s: 'hook', move: 'step', snd: ['blade', 1.4, .8] },
  'Twin crescent blades': { s: 'hook', k: 1.2, two: 1, move: 'spin', snd: ['blade', 1.55, .8] },
  'Twin blades': { s: 'cross', k: 1.1, move: 'dash', snd: ['blade', 1.35, .85] },
  'Rapier': { s: 'flurry', move: 'poke', snd: ['swing', 1.9, .8] },
  'Siege drill': { s: 'drill', k: 1.2, move: 'grind', snd: ['grind', 1, 1], quake: .06 },
  'Twin plasma blades': { s: 'cross', c: '#c45cff', k: 1.05, move: 'step', snd: ['hum', 1.3, .9], hit: 'plasma', hk: .55 },
  'Plasma blade': { s: 'slash', c: '#c45cff', move: 'step', snd: ['hum', 1.1, .9], hit: 'plasma', hk: .55 },
  'Energy lance': { s: 'thrust', c: '#a93cff', k: 1.35, move: 'reach', snd: ['hum', .8, 1.1], hit: 'zap', hk: .9 },
  // ---- weight ----
  'Kick': { s: 'punch', k: 1.15, move: 'step', snd: ['blunt', 1.2, .8], raise: .32 },
  'Stomp': { s: 'stomp', k: 1.15, move: 'leap', snd: ['blunt', .7, 1.2], quake: .12, raise: .2, floor: 1 },
  'Shield bash': { s: 'bash', move: 'step', snd: ['bash', 1, 1], quake: .06 },
  'Buckler punch': { s: 'punch', k: .9, move: 'poke', snd: ['bash', 1.5, .7] },
  'Shoulder charge': { s: 'ram', move: 'rush', snd: ['blunt', .85, 1.1], quake: .1 },
  'Warhammer': { s: 'slam', k: 1.1, move: 'heave', snd: ['blunt', .6, 1.3], quake: .14, floor: 1 },
  'Crushing claw': { s: 'claw', k: 1.15, move: 'grab', snd: ['crush', 1, 1], quake: .08 },
};
const PLAIN = { s: 'round', flash: 'jet', snd: ['rifle', 1, 1] }, BLOW = { s: 'slash', move: 'step', snd: ['swing', 1, 1] };
export const arms = w => ARMS[w.name] || (w.melee ? BLOW : PLAIN);

// What a stray shot sounds and looks like depends on what it runs into. By the scenery's picture name.
export const STUFF = [[/^coral|^ribs/, 'coral'], [/^(crates|sleepers|pallets)/, 'wood'], [/^(ruin|town|works|bricks)/, 'brick'], [/^(boulders|fountain)/, 'stone']];
export const stuff = name => STUFF.find(([re]) => re.test(name))?.[1] || 'metal';
