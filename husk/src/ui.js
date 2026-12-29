// Pieces every screen shares: icons, portraits, machine sprites, buttons.
import * as R from './rules.js';
import { FACES, known, words } from './people.js';

export const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
export const ART = { free: 'assets/free.webp', tidewall: 'assets/tidewall.webp', marrow: 'assets/marrow.webp', cordite: 'assets/cordite.webp', choir: 'assets/choir.webp', lodestar: 'assets/lodestar.webp', drones: 'assets/drones.webp', hauler: 'assets/hauler.webp' };
export const HUE = { tidewall: '#4cc3d3', marrow: '#c9ced1', cordite: '#ff6573', lodestar: '#e9c25e', drones: '#e9c25e', choir: '#c79bff' };
export const DEEP = { tidewall: '#14505e', marrow: '#5d6a70', cordite: '#7c1f30', lodestar: '#75602c', drones: '#3b3222', choir: '#4b2c74' };
const PATH = {
  w1: '<path d="M8 20h8l-1.5-5h-5z" class="solid"/><path d="M7 11h10M8 6h8" opacity=".45"/>', w2: '<path d="M7 20h10l-1.2-4H8.2zM6.500 14h11l-1-4h-9z" class="solid"/><path d="M8 6h8" opacity=".45"/>', w3: '<path d="M6 21h12l-1-4.200H7zM5.500 15.200h13l-.8-4.200H6.300zM5 9.400h14L18 5H6z" class="solid"/>',
  rifle: '<path d="M2 10h13V8h7v3h-4v2h-7l-1 2H8l-2 4H2l2-5z"/>', shell: '<path d="M8 21V11c0-4 2-7 4-8 2 1 4 4 4 8v10zM8 17h8"/>',
  cargo: '<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9"/>', near: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="2.500"/>', bed: '<path d="M3 18v-8M3 14h18v4M21 14c0-3-2-4-5-4h-6v4"/><circle cx="6.500" cy="11.500" r="1.500"/>',
  sun: '<circle cx="12" cy="12" r="4.500" class="solid"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', tender: '<path d="M3 14h18l-2-5h-4V5H9v4H5zM5 19a2 2 0 1 0 0-.1M12 19a2 2 0 1 0 0-.1M19 19a2 2 0 1 0 0-.1"/>', chart: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>', crew: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',
  bay: '<path d="M9 3h6v4h-6zM5 8h14v7H5zM7 15l-1 6M17 15l1 6M2 9v5M22 9v5"/>', hold: '<path d="M3 8l9-4 9 4v9l-9 4-9-4zM3 8l9 4 9-4M12 12v9"/>',
  fuel: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>', salvage: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="3"/>', watch: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>', AP: '<path d="M13 2L5 14h6l-1 8 8-12h-6z" class="solid"/>',
  burn: '<path class="solid" d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 1-6 1-10z"/>', shock: '<path class="solid" d="M14 1L4 14h6l-2 9L20 9h-7z"/>', leak: '<path class="solid" d="M8 2c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9zM18 11c2 3 3.500 4.500 3.500 7a3.500 3.500 0 0 1-7 0c0-2.500 1.500-4 3.500-7z"/>',
  stag: '<path class="solid" d="M12 1l2.500 7L22 6l-5 6 5 6-7.500-2L12 23l-2.500-7L2 18l5-6-5-6 7.500 2z"/>', breach: '<path d="M4 3h16v8c0 6-4 9-8 11-4-2-8-5-8-11z"/><path d="M13 3l-3 7 4 2-3 9"/>', pin: '<path d="M4 3l4 9M12 2v11M20 3l-4 9M3 21h18M8 17l-2-2M12 18v-2M16 17l2-2"/>',
  gun: '<path d="M2 9h13l2-2h5v4h-6l-1 3h-4l-1 5H6l1-6H2z"/>', cannon: '<path d="M2 10h12V7h4v3h4v4h-4v3h-4v-3H2z"/>', missile: '<path d="M4 20l3-1 11-11c2-2 2-4 2-4s-2 0-4 2L5 17zM8 13l-4 1 3 3M11 16l-1 4-3-3"/>', blade: '<path d="M4 20l4-4M6 14l4 4M9 16L20 5V3h-2L7 14z"/>', bomb: '<circle cx="10" cy="14" r="7"/><path d="M15 9l3-3M18 6c1-3 3-1 4-3"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', turn: '<path d="M19 12a7 7 0 1 1-2.5-5.4M17 3v4h-4"/>', squad: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', end: '<path d="M5 5l8 7-8 7zM17 5v14"/>', hand: '<path d="M12 20s-8-5-8-11a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z"/>', out: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', back: '<path d="M15 5l-7 7 7 7"/>', aim: '<circle cx="12" cy="12" r="6"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
  tune: '<path d="M4 7h9M19 7h1M4 17h2M12 17h8"/><circle cx="16" cy="7" r="2.6"/><circle cx="9" cy="17" r="2.6"/>',
  repair: '<path d="M15 6a4.5 4.5 0 0 0-6 5.5L3 17.5 6.5 21l6-6A4.5 4.5 0 0 0 18 9l-3 3-3-3z"/>', plus: '<path d="M12 5v14M5 12h14"/>', pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', trail: '<path d="M7 4v5M10 4v5M6 12h5M15 11v5M18 11v5M14 19h5"/>', storm: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.500 2.500 0 1 1-2 4"/>', moon: '<path d="M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z"/>', rest: '<path d="M3 18V7M3 14h18v4M21 14a4 4 0 0 0-4-4h-6v4M7 11.5a1.5 1.5 0 1 0 0-.1"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>', fast: '<path d="M4 6l7 6-7 6zM12 6l7 6-7 6z"/>', tip: '<path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0l-1 2H9z"/>', scout: '<path d="M5 20l5-10M19 20l-5-10M12 20V10M8 6h8v4H8zM12 6V3"/>', trap: '<path d="M3 17a9 9 0 0 1 18 0zM6 17l2-4 2 4 2-4 2 4 2-4 2 4"/>', book: '<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6"/>',
};
PATH.drone = '<path class="solid" d="M7 8h10l2 5H5z"/><path d="M7 13l-4 3v5M17 13l4 3v5M9 13v6M15 13v6M12 8V3"/>';
export const I = (k, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${PATH[k]}</svg>`;
// A pilot's two specialties. `type`: the machine they sit in, so what is at work there lights up.
export const GOAL = { clear: 'gun', escort: 'cargo', hold: 'chart', free: 'hand', mark: 'aim', goliath: 'w3', sab: 'bomb' }, SKY = { storm: 'storm', night: 'moon' };
// How a battle ended: banner colour, headline.
export function verdict(s) {
  const g = s.goal; if (g?.done) return ['held', { escort: 'The load got through', hold: 'The ground is yours', free: s.over === 'held' ? 'The salt is yours' : 'You got them out', mark: 'Target down', sab: 'Their fuel is burning' }[g.k]];
  if (g?.k === 'hold' && g.lost && s.over === 'left') return ['left', 'They took the ground'];
  return [s.over, s.over === 'held' ? 'The salt is yours' : s.over === 'left' ? 'You broke contact' : 'The squad is lost'];
}
export const CLS = { light: 'w1', medium: 'w2', heavy: 'w3' }, ARM = { melee: 'blade', light: 'gun', medium: 'rifle', heavy: 'shell' };
export const weigh = type => { const k = R.HUSKS[type].cls[0]; return !k || k === 'goliath' ? '' : `, ${k}`; };
export const duty = type => { const r = R.HUSKS[type].role, k = R.HUSKS[type].cls[0]; return r.toLowerCase().includes(k) ? r : `${k[0].toUpperCase()}${k.slice(1)} ${r.toLowerCase()}`; };      // its weight and its role, said once
export const spec = (p, type, c = '', guns) => !p.cls ? '' : `<i class="spec ${c}" role="img" aria-label="Specialties: ${R.CLASS[p.cls][0].toLowerCase()} machines, ${R.ARMS[p.arm][0].toLowerCase()}">${I(CLS[p.cls], !type || R.seated(p, type) ? 'on' : '')}${I(ARM[p.arm], !type || R.armed(p, type, guns) ? 'on' : '')}</i>`;
export const reach = w => w.melee ? w.max > 1 ? `Reaches ${w.max} tiles` : 'Adjacent' : `Range ${w.min ? w.min + ' to ' : ''}${w.max}`;
export const weaponIcon = w => w.melee ? 'blade' : w.area ? 'bomb' : w.indirect ? 'missile' : w.dice === 1 ? 'cannon' : 'gun';

// "1 watch, 4 salvage" reads as two small tokens: a number and the thing it costs.
const tokens = t => t.replace(/([+]?\d+) (watch(?:es)?|salvage|fuel|AP)\b,? ?/g, (m, n, k) => `<i class="cost" role="img" aria-label="${m}">${n}${I(k.startsWith('watch') ? 'watch' : k)}</i>`);
export const btn = (act, label, sub = '', o = {}) => `<button class="btn ${o.c || ''} ${o.i ? 'ic' : ''}" data-${o.k || 'do'}="${act}" ${o.v != null ? `data-v="${o.v}"` : ''} ${o.on != null ? `aria-pressed="${o.on}"` : ''} ${o.off ? 'disabled' : ''}>${o.i ? I(o.i) : ''}<span>${label}${sub ? `<small>${tokens(sub)}</small>` : ''}</span></button>`;

// Each pilot stands against a colour that sets off their suit. Enemies stand against their faction's.
const FIELD = { o: '#5fb4b3', r: '#e9b950', n: '#f08a5d', g: '#edb457', w: '#ef7c5c', d: '#e2a35a', y: '#6fb1cf', t: '#f2a068', s: '#ec8a5a', b: '#ef9350', v: '#e0a24a' };
export const field = p => p.foe || p.side ? HUE[p.foe || R.HUSKS[p.type]?.sheet] || HUE.marrow : FIELD[FACES[p.face ?? 0]?.suit];
const mask = p => p.face != null ? null : p.mask ?? (R.HUSKS[p.type]?.sheet === 'choir' ? [3, 11, 22, 28, 37][[...String(p.id)].reduce((n, k) => n + k.charCodeAt(0), 0) % 5] : null);
const identity = p => p.face != null ? p : mask(p) != null ? null : known(p.id) || null;
export const nation = p => { const q = identity(p); return q?.nat ? `${q.nat}, ${words(q).both}` : ''; };
// A person's portrait, or the helmet if that is all anyone has seen of them.
export function mug(p, c = '') {
  const q = identity(p), name = esc(p.pilot || p.name || '');
  if (!q && !p.drone && mask(p) != null) return `<span class="mug helm ${c}" style="--f:${field(p)};--x:${(mask(p) % 8) / 7 * 100}%;--y:${(mask(p) >> 3) / 5 * 100}%" role="img" aria-label="${name}"><i></i></span>`;
  if (p.drone) return `<span class="mug hollow dr ${c}" style="--f:${p.side ? HUE[p.foe] || HUE.drones : '#f08a5d'}" role="img" aria-label="${name}">${mech(p.type)}</span>`;
  if (!q) return `<span class="mug hollow ${c}" style="--f:${HUE[R.HUSKS[p.type]?.sheet] || '#8fa3a6'}" role="img" aria-label="${name || 'Nobody'}">${p.type ? mech(p.type).replace('based', '') : ''}</span>`;
  return `<span class="mug ${p.echo ? 'echo' : ''} ${c}" style="--f:${field({ ...p, face: q.face })};--x:${(q.face % 8) / 7 * 100}%;--y:${(q.face >> 3) / 19 * 100}%" role="img" aria-label="${name}"><i></i></span>`;
}
// A machine sprite; col 0 to 3 is front, left, back, right.
export const mech = (type, col = 0, c = '') => { const h = R.HUSKS[type], [w, n] = h.grid || [4, 5]; return `<i class="mech ${h.grid && col < 4 ? 'based' : ''} ${c}" style="--s:${h.sheet === 'free' ? 'var(--free)' : `url(${ART[h.sheet]})`};--g:${w}00% ${n}00%;--x:${col / (w - 1) * 100}%;--y:${h.row / (n - 1) * 100}%" role="img" aria-label="${h.name}"></i>`; };
export const pips = (n, of, c = '') => `<i class="pips ${c}">${Array.from({ length: of }, (_, i) => `<b class="${i < n ? 'on' : ''}"></b>`).join('')}</i>`;
