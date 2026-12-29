// The Pan: one large seabed that lasts for the whole campaign. Laid out once per company; the tides only stir what lies loose on it.
export const WW = 24, WH = 22;                 // places across, places down
export const NAMES = ['Long Quiet', 'Gull Bones', 'Anchor Rest', 'The Shelf', 'Brine Street', 'Dead Reckoning', 'Kettle Bank', 'Low Lantern', 'Nine Hulls', 'Old Mooring', 'Pale Reach', 'Rust Shoal', 'Salt Chapel', 'Sinker Field', 'The Drain', 'Tidewatch', 'Whale Road', 'Widow Flats',
  'Bitter End', 'Cold Harbour', 'Barnacle Row', 'The Narrows', 'Drowned Mile', 'Ember Tanks', 'Flotsam', 'Hook Point', 'Keelbreak', 'Lost Ferry', 'Mirror Pan', 'Slack Water'];
const FIRST = 'Ash Black Blind Bone Broken Burnt Chalk Copper Crab Crooked Diver\u2019s Dry Eel False Far Ghost Glass Green Grey Heron Hollow Iron Lantern Lead Little Lost Mercy Mute Pilot\u2019s Quiet Red Rope Salt Silver Split Storm Tin White Winter Wreckers\u2019'.split(' '),
  LAST = 'Bank Basin Bar Bight Channel Cross Deep Drift Edge Fathom Flats Floor Gap Grave Gutter Hole Knoll Ledge Mark Mile Pan Pass Reach Rise Road Run Sands Shoal Sill Sound Spit Step Trench Turn Wash'.split(' ');
const TOWNS = ['Halyard', 'Bellwether', 'Tarpaulin', 'Saltmarket', 'Port Mercy', 'Tallow', 'Ballast', 'Cinderquay', 'Oakum', 'Windlass', 'Little Lagos', 'New Leith', 'Capstan', 'Ferrytown', 'Gannet', 'Bosun\u2019s Cross', 'Plimsoll', 'Dredger\u2019s End', 'Marlinspike', 'Upper Bilge', 'Sternway', 'Lampblack'];
// Each city: name, whose it is, and roughly where. The free cities take anyone's money.
const CITIES = [['Highwater', 'tidewall', 9, 2], ['Marrowgate', 'marrow', 3, 10], ['Fuseworks', 'cordite', 20, 10], ['Truenorth', 'lodestar', 19, 18], ['Fathom', null, 12, 11], ['Last Harbour', null, 11, 19]];
export const SETTLED = { town: 1, city: 1 };
const DIRS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
const far = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const railed = (a, b) => !!((a.rail || 0) & 1 << DIRS.findIndex(([x, y]) => x === Math.sign(b.x - a.x) && y === Math.sign(b.y - a.y)));

// old: a small chart from an earlier version, set down whole in the middle of the new one with nothing on it lost.
export function lay(rng, old) {
  const rnd = n => Math.floor(rng() * n), take = a => a.splice(rnd(a.length), 1)[0], box = old && { x: 10, y: 5, w: 5, h: 6 };
  const inBox = q => box && q.x >= box.x && q.x < box.x + box.w && q.y >= box.y && q.y < box.y + box.h;
  const field = step => { const l = Array.from({ length: 200 }, rng), f = (i, j) => l[i + j * 14]; return (x, y) => { x /= step; y /= step; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return (f(i, j) * (1 - u) + f(i + 1, j) * u) * (1 - v) + (f(i, j + 1) * (1 - u) + f(i + 1, j + 1) * u) * v; }; };
  const names = [...(old ? [] : NAMES), ...FIRST.flatMap(a => LAST.map(b => `${a} ${b}`))], wide = field(3), wob = field(4), reef = field(2.4), hulk = field(2.2), rock = field(2);
  const chart = Array.from({ length: WW * WH }, (_, i) => { const x = i % WW, y = Math.floor(i / WW); const a = (wide(x, y) - .5) * 6, b = (wob(x, y) - .5) * 6;
    return { x, y, name: take(names), kind: 'salt', home: y + a < 5 ? 'tidewall' : x + b < 7 && y < 18 + a ? 'marrow' : x + b > 16.5 && y < 18 + a ? 'cordite' : y + a > 16 && x + b > 12 ? 'lodestar' : null, owner: null, land: null }; });
  const at = (x, y) => chart[y * WW + x], spread = (kind, n, f) => { for (const q of chart.filter(q => q.kind === 'salt').map(q => [f(q.x, q.y) + rng() * .3 + (kind === 'coral' && q.y > 15 ? .12 : 0), q]).sort((a, b) => b[0] - a[0]).slice(0, n)) q[1].kind = kind; };
  spread('ridge', 24, rock); spread('coral', 96, reef); spread('wreck', 118, hulk);
  // Settlements: cities near their marks, towns wherever there is room between them.
  const set = [], settle = (q, kind, name, home) => { Object.assign(q, { kind, name, look: rnd(1000) }); if (home !== undefined) q.home = home; set.push(q); };
  for (const [name, home, x, y] of CITIES) { let q; do q = at(x + rnd(3) - 1, y + rnd(3) - 1); while (inBox(q)); settle(q, 'city', name, home); }
  const towns = [...TOWNS]; for (let i = 0; i < 4000 && set.length < 24; i++) { const q = at(1 + rnd(WW - 2), 1 + rnd(WH - 2)); if (!inBox(q) && set.every(z => far(z, q) > (i < 2500 ? 3 : 2))) settle(q, 'town', take(towns)); }
  // Haul lines: every settlement joined to the nearest of the rest, then a few more to close the loops.
  const link = (a, b) => { let p = a; while (p !== b) { const dx = Math.sign(b.x - p.x), dy = Math.sign(b.y - p.y), l = Math.abs(b.x - p.x), m = Math.abs(b.y - p.y), n = at(p.x + (l >= m || rng() < .3 ? dx : 0), p.y + (m >= l || rng() < .3 ? dy : 0)); if (n === p) continue;
    const bit = (u, v) => { u.rail = (u.rail || 0) | 1 << DIRS.findIndex(([x, y]) => x === v.x - u.x && y === v.y - u.y); }; bit(p, n); bit(n, p); p = n; } };
  const inn = [set[0]], out = set.slice(1); while (out.length) { let top = null; for (const a of inn) for (const b of out) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (!top || d < top[0]) top = [d, a, b]; } link(top[1], top[2]); inn.push(top[2]); out.splice(out.indexOf(top[2]), 1); }
  for (let i = 0, n = 0; i < 200 && n < 5; i++) { const a = set[rnd(set.length)], b = set[rnd(set.length)], d = far(a, b); if (d > 3 && d < 7 && !DIRS.some(([x, y], k) => a.rail & 1 << k && far({ x: a.x + x, y: a.y + y }, b) < d)) { link(a, b); n++; } }
  // Fuel and drift markets fill the gaps the towns leave.
  const shops = [...set]; for (const kind of [...Array(15).fill('depot'), ...Array(9).fill('market')]) for (let i = 0; i < 300; i++) { const q = at(rnd(WW), rnd(WH)); if (!SETTLED[q.kind] && !inBox(q) && shops.every(z => far(z, q) > (i < 150 ? 2 : 1))) { q.kind = kind; shops.push(q); break; } }
  if (old) for (const o of old) Object.assign(at(o.x + box.x, o.y + box.y), { name: o.name, kind: o.kind, home: o.owner === 'choir' ? null : o.owner, land: o.land, picked: o.picked });
  for (const q of chart) q.owner = q.home = q.kind === 'coral' ? 'choir' : q.home; return { chart, dx: box?.x || 0, dy: box?.y || 0 };
}
// The sea has been and gone: new wrecks settle, old battlefields are wiped, and the Choir may have wandered.
export function stir(chart, rng, song) {
  const loose = k => chart.filter(q => q.kind === k).sort(() => rng() - .5), n = 40, w = loose('wreck').slice(0, n), s = loose('salt').slice(0, n);
  for (const q of w) q.kind = 'salt'; for (const q of s) q.kind = 'wreck'; for (const q of chart) { q.owner = q.home; q.land = null; delete q.picked; delete q.been; }
  if (song) for (const q of chart) if (!SETTLED[q.kind] && rng() < .24) q.owner = 'choir';
}
