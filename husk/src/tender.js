// The Tender: every screen between battles. Draws the campaign in src/camp.js and turns taps into its actions.
import * as R from './rules.js';
import * as C from './camp.js';
import { PROPS, SIZE } from './props.js';
import { ROAD } from './road.js';
import { Chart } from './map.js';
import { words, FACES } from './people.js';
import { esc, I, btn, mug, mech, pips, field, nation, weaponIcon, reach, spec, CLS, ARM, HUE, DEEP, GOAL, verdict } from './ui.js';

const KEY = 'husk-camp', BOOK = 'husk-legacy';
const plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`, N = h => R.HUSKS[h.type].name, F = f => R.FOES[f].name, low = t => t[0].toLowerCase() + t.slice(1);
const ICON = { salt: null, wreck: 'plate', depot: 'barrels', market: 'crates', coral: 'coral1', ridge: 'boulders' };
const GLYPH = { cache: 'M5 9h14v10H5zM5 13h14M12 9v4M8 9V6h8v3', hull: 'M3 12h18l-3 7H6zM9 12V6h5v6', convoy: 'M4 8h9v8H4zM13 11h4l3 3v2h-7M7 18h.01M16 18h.01', distress: 'M12 13v7M12 9h.01M7 14a7 7 0 0 1 0-9M17 5a7 7 0 0 1 0 9', rescue: 'M8 20V8a4 4 0 0 1 8 0v12M5 20h14M12 12v8' };

const CRAWLER = '<svg viewBox="0 0 64 56" shape-rendering="crispEdges" aria-hidden="true"><path d="M31 0h2v9h-2zM27 4h10v2H27z" fill="#2a1a14"/><path d="M30 0h4v3h-4z" fill="#ff5a3c"/><path d="M45 6h7v14h-7z" fill="#23323a"/><path d="M45 9h7v3h-7z" fill="#ffc845"/><path d="M19 9h24v11H19z" fill="#2a1a14"/><path d="M21 11h20v8H21z" fill="#ffc845"/><path d="M23 13h4v4h-4zM29 13h4v4h-4zM35 13h4v4h-4z" fill="#153039"/><path d="M11 19h42v13H11z" fill="#2a1a14"/><path d="M13 21h38v10H13z" fill="#ff6b3d"/><path d="M13 21h38v2H13z" fill="#ff9a6b"/><path d="M16 25h5v3h-5zM24 25h5v3h-5zM32 25h5v3h-5zM40 25h7v6h-7z" fill="#ffe9a8"/><path d="M4 31h56v12H4z" fill="#2a1a14"/><path d="M6 33h52v9H6z" fill="#c7431f"/><path d="M6 33h52v2H6z" fill="#ee6f45"/><path d="M10 37h6v3h-6zM20 37h6v3h-6zM38 37h6v3h-6zM48 37h6v3h-6z" fill="#6f2414"/><path d="M1 43h62v12H1z" fill="#0b1a1e"/><path class="tread" d="M3 45h58M3 53h58" stroke="#a9c3c4" stroke-width="2" stroke-dasharray="4 3" fill="none"/><path d="M6 47h5v4H6zM17 47h5v4h-5zM28 47h5v4h-5zM39 47h5v4h-5zM50 47h5v4h-5z" fill="#6d868a"/></svg>';

const SUIT = { o: '#e8722c', r: '#c93a34', n: '#33598c', g: '#66763e', w: '#dfe3e6', d: '#3a4148', y: '#eeae2c', t: '#2f8a8a', s: '#6d8096' }, SKIN = [0, '#f0c3a0', '#cf9468', '#96613f', '#6a432d'], HAIR = { k: '#1d1b26', b: '#5b3a24', y: '#e5bb58', r: '#c9302f', g: '#b9bec6', t: '#2fa59a', i: '#46408f', n: '#2f8a4e', p: '#ef8fa8', l: '#a98be0', u: '#3d8bef', o: '#d9742c' };
const SKY = [['#0d2230', '#27405a', '#7a5a68'], ['#4a4a78', '#c96a5c', '#ffb072'], ['#2f7f9a', '#8fc3bd', '#f3deac'], ['#3a6f8c', '#e0a58a', '#ffdf9f']];      // dusk, last watch, midday, morning
export function Tender({ snd, coach, $, sheet, title, maps, begin, drop }) {
  const root = $('camp'); let c = null, view = 'home', at = null, note = '', open = null, picks = [], who = null, rig = null, moving = false;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d?.v === 1 ? C.upgrade(d) : null; } catch { return null; } };
  const past = () => { try { return JSON.parse(localStorage.getItem(BOOK)) || []; } catch { return []; } };
  const The = h => esc(h.nick || `the ${N(h)}`), staffed = k => C.post(c, k);
  const unsigned = p => C.rank(p) === 3 && !p.sig && !p.away;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
  const b = (act, label, sub, o = {}) => btn(act, label, sub, { ...o, k: 'c' });
  const watchBtn = (act, label, sub, o = {}) => b(act, label, sub, { ...o, off: o.off || !c.watch || !!c.contact });

  // ---------- pieces ----------
  const pin = z => `<em class="${z.kind} ${z.days < 2 ? 'last' : ''}" ${z.seen && z.kind !== 'cache' ? `style="--o:${HUE[z.foe]}"` : ''}>${glyph(z.kind)}<u>${z.days}d</u>${z.kind === 'cache' ? '' : z.seen ? '<i class="read"></i>' : '<i class="ask">?</i>'}</em>`;
  let chart = null; const world = () => chart ||= Chart({ maps, crawler: CRAWLER, still, pick: (x, y) => DO.sec(`${x},${y}`), look: () => { const to = at || { x: c.x, y: c.y }, way = c.event ? [] : C.route(c, to.x, to.y); return { c, at: to, way, today: C.today(c, way), pin, name: F, cargo: c.cargo }; } });
  const prop = (name, h) => { const p = PROPS[name], k = h / p[3]; return `<i class="prop" style="width:${p[2] * k}px;height:${h}px;background-size:${SIZE[0] * k}px ${SIZE[1] * k}px;background-position:${-p[0] * k}px ${-p[1] * k}px"></i>`; };
  const glyph = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPH[k]}"/></svg>`;
  const limit = p => p.scar === 'stubborn' ? 11 : p.scar === 'burned' ? 5 : 7, seat = p => c.husks.find(h => h.pilot === p.id), short = e => esc(e.name.replace(/^(Capt\.|Sgt\.|Echo of) /, '').split(' ')[0]);
  const person = (p, more = '') => mug(p, `${p.away ? 'gone' : ''} ${C.shaken(p) ? 'worn' : ''} ${more}`), life = (c0, h) => { const m = C.huskMax(c0, h); return R.PARTS.reduce((n, p) => n + h.hp[p], 0) / R.PARTS.reduce((n, p) => n + m[p], 0); };
  const bar = () => { const full = c.left > C.TIDE ? c.left : C.TIDE;
    return `<header class="cbar"><div class="day"><b>Day ${c.day}</b><span class="${c.left < 4 ? 'hot' : ''}">Tide in ${plural(c.left, 'day')}</span><i class="tide" style="--t:${Math.round((1 - c.left / full) * 100)}%"></i></div>
    <dl><div title="Fuel">${I('fuel')}<dt>Fuel</dt><dd class="${c.fuel < 2 ? 'hot' : ''}">${c.fuel}</dd></div><div title="Salvage">${I('salvage')}<dt>Salvage</dt><dd>${c.salvage}</dd></div></dl>
    <div class="watch" role="img" aria-label="${c.watch} of 3 watches left">${[0, 1, 2].map(i => `<i class="${i < c.watch ? 'on' : ''}"></i>`).join('')}<span>${c.watch === 1 ? 'watch' : 'watches'}</span></div></header>`; };
  const tabs = () => `<nav class="ctabs">${[['home', 'Tender', 'tender'], ['chart', 'Chart', 'chart'], ['crew', 'Crew', 'crew'], ['bay', 'Bay', 'bay'], ['hold', 'Hold', 'hold']].map(([k, t, i]) => `<button data-c="view" data-v="${k}" ${view === k || (k === 'home' && view === 'hunters') ? 'aria-current="page"' : ''}>${I(i)}<span>${t}</span>${k === 'crew' && c.pilots.some(p => p.offer || unsigned(p)) || k === 'bay' && c.watch && c.husks.some(h => C.repairCost(c, h) > 1) ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav>`;
  const strain = p => { const lim = limit(p); return `<div class="strain" role="img" aria-label="Strain ${p.strain} of 10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < p.strain ? (p.strain >= lim ? 'hot' : 'on') : ''} ${i + 1 === lim ? 'lim' : ''}"></i>`).join('')}</div>`; };
  const book = log => { const li = log.map(([d, t]) => `<li><b>Day ${d}</b><span>${esc(t)}</span></li>`).reverse(); return `<ul class="log">${li.slice(0, 5).join('')}</ul>${li.length > 5 ? `<details><summary>${li.length - 5} earlier entries</summary><ul class="log">${li.slice(5).join('')}</ul></details>` : ''}`; };
  const trait = (t, d, cls = '') => `<div class="${cls}"><dt>${t}</dt><dd>${d}</dd></div>`;
  const swayed = e => { const { n, why } = C.sway(c, e), out = C.rescuers(c, e);
    return `<div class="sway" style="--k:${n}%;--mc:${n < 30 ? 'var(--bad)' : n < 60 ? 'var(--brass)' : 'var(--good)'}"><p><b>${n}%</b> likely to join${n >= C.SURE ? ', as sure as it gets' : ''}</p><i class="meter"></i><ul>${why.map(([t, v], i) => `<li><span>${t}</span><b class="${v < 0 ? 'hot' : ''}">${i ? (v < 0 ? '−' : '+') : ''}${Math.abs(v)}</b></li>`).join('')}</ul>${C.grade(e) > 1 ? `<p>Would arrive a Veteran.</p>` : ''}${out.length ? `<p class="hot">${out.map(v => esc(v.name)).join(' and ')} ${out.length > 1 ? 'are' : 'is'} coming for ${words(e).them}. Win that fight for +${C.BEATEN}; lose it and ${words(e).they} ${words(e).they === 'they' ? 'go' : 'goes'} free.</p>` : ''}</div>`; };
  const know = (p, type) => { const t = (k, i, [n, d], on) => `<div class="${on ? 'on' : ''}">${I(i)}<p><b>${n}</b>${d}</p></div>`;
    return `<section class="know"><h2>Specialties</h2>${t('c', CLS[p.cls], [`${R.CLASS[p.cls][0]} machines`, R.CLASS[p.cls][1]], type && R.seated(p, type))}${t('a', ARM[p.arm], R.ARMS[p.arm], type && R.armed(p, type))}${!type || (R.seated(p, type) && R.armed(p, type)) ? '' : `<p class="fine">${R.seated(p, type) || R.armed(p, type) ? 'The dim one does' : 'Neither does'} nothing in the ${R.HUSKS[type].name}.</p>`}</section>`; };
  const crewStrip = act => `<nav class="strip" aria-label="Pilots">${c.pilots.map(p => `<button data-c="${act}" data-v="${p.id}" class="${view === 'crew' && who === p.id ? 'on' : ''}" ${view === 'crew' ? `aria-pressed="${who === p.id}"` : ''} aria-label="${esc(p.name)}${C.shaken(p) ? ', shaken' : ''}">${person(p, 'out')}<b>${short(p)}</b><i class="mini" style="--k:${p.strain * 10}%;--mc:${C.shaken(p) ? 'var(--bad)' : 'var(--brass)'}"></i>${p.offer || unsigned(p) ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav>`;
  const weapons = type => `<ul class="arms">${R.HUSKS[type].weapons.map(w => `<li>${I(weaponIcon(w))}<div><b>${w.name}</b><span>${R.ARMS[w.cls][0]}, ${w.ap} AP. ${w.dice > 1 ? `${w.dice} dice, ${w.dmg} damage each` : `${w.dmg} damage`}. ${reach(w)}${w.area ? ', blast' : ''}.</span></div></li>`).join('')}</ul>`;

  // ---------- screens ----------
  const screens = {
    home() {
      const hurt = c.husks.filter(h => C.repairCost(c, h)).length, worn = C.alivePilots(c).filter(C.shaken).length, sig = c.signals.length, offers = c.pilots.some(p => p.offer), sigs = c.pilots.some(unsigned), hunt = C.rivals(c).sort((a, z) => z.rival.trail - a.rival.trail);
      const deck = (k, t, sub, cls) => `<button class="deck ${cls}" data-c="view" data-v="${k}"><b>${t}</b><span>${sub}</span></button>`;
      return `<div class="cut w${c.watch}"><div class="rig"><canvas id="cut" width="720" height="800" aria-hidden="true"></canvas>
        ${deck('chart', 'Bridge', plural(sig, 'signal'), 'd1')}${deck('crew', 'Bunks', sigs ? 'A new Ace' : offers ? 'New skill to choose' : worn ? `${plural(worn, 'pilot')} shaken` : `${C.alivePilots(c).length} aboard`, 'd2')}
        ${deck('bay', 'Bay', hurt ? `${hurt} of ${c.husks.length} damaged` : `${plural(c.husks.length, 'HUSK')} ready`, 'd3')}${deck('hold', 'Hold', c.brig.length ? plural(c.brig.length, 'captive') : `${c.salvage} salvage`, 'd4')}</div></div>
        <aside class="desk">${hunt.length ? `<button class="hunt" data-c="view" data-v="hunters" aria-label="See who is hunting you">${hunt.map(e => `<span class="s${C.stage(e)}">${mug(e)}<b>${short(e)}</b><small>${C.STAGES[C.stage(e)]}</small></span>`).join('')}</button>` : ''}
          <h2>Crew</h2>${crewStrip('who')}
          <h2>On the radio</h2><ul class="radio">${c.signals.map(z => `<li><button data-c="find" data-v="${z.x},${z.y}"><em class="${z.kind}">${glyph(z.kind)}</em><span><b>${C.SIGNALS[z.kind][0]}</b>${C.place(c, z.x, z.y).name}, ${C.far(z, c) ? plural(C.far(z, c), 'move') + ' away' : 'right here'}</span><u>${plural(z.days, 'day')}</u></button></li>`).join('')}</ul></aside>
        <div class="row foot">${watchBtn('rest', 'Rest the crew', '1 watch', { i: 'rest', off: !C.alivePilots(c).some(p => p.strain) })}${b('end', 'End day', c.watch ? `${plural(c.watch, 'watch', 'watches')} unspent` : 'Nightfall', { i: 'moon', c: 'go' })}</div>`;
    },
    chart() {
      if (c.event) at = null; at ||= c.course ? { ...c.course } : { x: c.x, y: c.y }; const q = C.place(c, at.x, at.y), me = at.x === c.x && at.y === c.y, d = C.far(at, c), way = me ? [] : C.route(c, at.x, at.y), today = C.today(c, way), sigs = c.signals.filter(z => z.x === at.x && z.y === at.y);
      const map = '<div class="map"><div class="pan"></div></div>', j = c.cargo, dest = j && C.place(c, j.x, j.y), blurb = C.SETTLED[q.kind] && ['Built from shipping containers, stacked four high.', 'Everybody here is related, or says so.', 'The whole place hums: pumps, day and night.', 'Laundry on every mast, and children on every roof.', 'It grew up around one good well.', 'They ring a bell when a Tender comes in. They are ringing it now.'][(q.look || 0) % 6];
      if (c.event) { const e = c.event, E = ROAD[e.id], w = e.who; return `${map}<section class="road"><div class="scene" style="--f:${e.foe ? HUE[e.foe] : '#e2a35a'}">${w ? mug(w, 'big') : prop(E.art, 104)}<div><p>On the road to ${q.name}</p><h1>${E.title}</h1></div></div><p>${esc(E.text(e, F))}</p><div class="row wrap">${C.choices(c).map((z, i) => b('choose', z.t, z.sub, { v: i, off: !z.ok, c: i ? '' : 'go' })).join('')}</div></section>`; }
      const grave = c.graves.filter(g => g.at === q.name && !g.lost), late = z => !me && C.nights(c, d, 1) >= z.days;
      const sig = z => { const known = z.seen, name = C.SIGNALS[z.kind], held = C.captives(c, z), r = z.with && C.people(c).find(e => e.id === z.with);
        return `<div class="sig">${pin(z)}<p><b>${name[0]}</b>, ${plural(z.days, 'day')} left. ${held.length ? `${held.map(p => esc(p.name)).join(' and ')}, ${z.foe === 'choir' ? 'walking with the Choir' : `marched by ${F(z.foe)}`}.` : name[1]} ${z.kind === 'cache' ? '' : known ? `${F(z.foe)}, about ${z.n} HUSKs.${r ? ` <b>${esc(r.name)} is with them.</b>` : ''} You move first.` : '<b class="hot">Unscouted: they will move first.</b>'}${late(z) ? ' <b class="hot">It will be gone before you arrive.</b>' : ''}</p>${held.map(p => mug(p)).join('')}${r ? mug(r) : ''}</div>
          ${me ? `<div class="row">${watchBtn('answer', z.kind === 'cache' ? 'Dig it up' : 'Go in', '1 watch', { v: z.id, c: 'go', off: z.kind !== 'cache' && !C.ready(c).length })}${C.ransomCost(c, z) ? b('ransom', 'Pay them off', `${C.ransomCost(c, z)} salvage`, { v: z.id, off: c.salvage < C.ransomCost(c, z) }) : ''}</div>` : ''}`; };
      const see = C.sight(c), wx = c.wx && C.TIDES[c.wx], unread = c.signals.filter(z => C.far(z, c) <= see && !z.seen).length, nights = C.nights(c, d), away = [...c.signals].filter(z => z.x !== at.x || z.y !== at.y).sort((a, z) => C.far(a, c) - C.far(z, c) || a.days - z.days);
      const gains = way.slice(0, -1).map(z => ({ wreck: !z.picked && '1 salvage', coral: C.tracked(c).length && 'cover for your tracks', ridge: 'a look at the signals', town: `a stop in ${z.name}`, city: `a stop in ${z.name}` })[z.kind]).filter(Boolean), fuel = C.fuelFor(c, way), now = C.fuelFor(c, way.slice(0, today)), town = me && C.inTown(c), sells = me ? C.sells(c) : [], jobs = town ? C.work(c) : [], dock = town && q.kind === 'city' ? C.dockCost(c) : 0;
      const ports = c.chart.filter(z => C.SETTLED[z.kind] && (z.x !== at.x || z.y !== at.y) && (z.x !== c.x || z.y !== c.y)).sort((a, z) => C.far(a, c) - C.far(z, c)).slice(0, 3), carry = j && !(j.x === at.x && j.y === at.y);
      const load = (z, more) => { const p = C.place(c, z.x, z.y), n = C.far(p, c); return `<em class="load">${I('cargo')}<u>${z.by - c.day}d</u></em><span><b>${z.what[0].toUpperCase() + z.what.slice(1)}</b>To ${p.name}, ${plural(n, 'move')}. ${more} <i class="risk r${z.risk || 0}">${C.RISKS[z.risk || 0]}${z.risk ? `: ${F(z.foe).replace('House ', '').replace(' Authority', '')} wants it` : ''}</i></span>`; };
      return `${map}<section class="where"><div class="ttl"><h1>${q.name}</h1><span style="--o:${HUE[q.owner] || '#d9c7a0'}">${q.owner ? F(q.owner) : C.SETTLED[q.kind] ? 'Free port' : 'Nobody\u2019s ground'}</span></div><p><b>${C.PLACES[q.kind]}.</b> ${q.kind === 'wreck' && q.picked ? 'You have already picked it over.' : blurb && me ? blurb : C.GROUND[q.kind]}${q.land ? ' You have fought here, and it shows.' : ''}${grave.length ? ` ${grave.map(g => esc(g.name)).join(' and ')} ${grave.length > 1 ? 'are' : 'is'} buried here.` : ''}</p>
        ${sigs.map(sig).join('')}${sells.length ? `<div class="row wrap">${sells.map(k => { const cost = C.price(c, k); return b('buy', C.GOODS[k][0], `${cost} salvage`, { v: k, off: c.salvage < cost || (k === 'pilot' && c.pilots.length >= C.CREW_MAX) || (k === 'husk' && c.husks.length >= C.BAY_MAX) }); }).join('')}</div>` : ''}
        ${town ? `<div class="row wrap">${b('room', 'Rooms ashore', c.roomed === c.day ? 'Beds are made up' : `${C.ROOMS} salvage, safe tonight`, { i: 'bed', off: !C.canRoom(c) })}${q.kind === 'city' ? watchBtn('dock', 'Dry dock', dock ? `1 watch, ${dock} salvage, mends all` : 'Nothing to mend', { i: 'bay', off: !dock || c.salvage < dock }) : ''}</div>
          ${jobs.length ? `<h2>Work going</h2><div class="radio">${jobs.map((z, i) => `<button data-c="haul" data-v="${i}" ${j ? 'disabled' : ''}>${load(z, `${z.fuel} fuel now`)}<small class="pay">${z.pay} salvage</small></button>`).join('')}</div>${j ? '<p class="fine">The hold takes one load at a time.</p>' : ''}` : ''}` : ''}
        ${me ? '' : `<div class="row set">${watchBtn('go', !c.watch ? 'Out of watches' : today < d ? `Set out: ${today} of ${d} today` : 'Set out', !c.watch ? 'End the day, then carry on' : now > c.fuel ? 'No fuel: takes the rest of the day' : `${plural(today, 'watch', 'watches')}, ${now} fuel`, { c: 'go' })}</div><p class="fine">${nights ? `Arrives around day ${c.day + nights}.` : 'You can be there today.'}${fuel < d ? ` Haul lines pull you ${fuel ? `for ${d - fuel} of ${d} moves` : 'all the way'}.` : ''}${c.fuel < fuel ? ` It takes ${fuel} fuel, and you have ${c.fuel}.` : ''}${gains.length ? ` On the way: ${[...new Set(gains)].slice(0, 4).join(', ')}.` : ''}</p>`}
        ${carry ? `<h2>In the hold</h2><div class="radio"><button data-c="find" data-v="${j.x},${j.y}">${load(j, '')}<small class="${C.nights(c, C.far(dest, c)) > j.by - c.day ? 'hot' : 'pay'}">${C.nights(c, C.far(dest, c)) > j.by - c.day ? 'Too far' : `${j.pay} salvage`}</small></button></div>` : ''}
        <div class="row">${watchBtn('scout', 'Scout', C.canEye(c) ? '1 watch, guards your cargo' : unread ? `1 watch, reads ${unread} in range` : 'Nothing unread in range', { i: 'scout', off: !unread && !C.canEye(c) })}${watchBtn('cover', 'Cover tracks', C.tracked(c).length ? '1 watch' : 'Nobody is following', { i: 'trail', off: !C.tracked(c).length })}</div>
        ${away.length ? `<h2>${sigs.length ? 'Also on' : 'On'} the radio</h2><div class="radio">${away.map(z => { const p = C.place(c, z.x, z.y), n = C.far(z, c); return `<button data-c="find" data-v="${z.x},${z.y}">${pin(z)}<span><b>${C.SIGNALS[z.kind][0]}</b>${p.name}, ${n ? plural(n, 'move') : 'right here'}</span><small class="${C.nights(c, n, 1) >= z.days ? 'hot' : ''}">${C.nights(c, n, 1) >= z.days ? 'Too far' : z.days < 2 ? 'Last day' : `${z.days} days`}</small></button>`; }).join('')}</div>` : ''}
        <h2>Nearest towns</h2><div class="radio">${ports.map(z => `<button data-c="find" data-v="${z.x},${z.y}"><i class="port ${z.kind}" style="--o:${HUE[z.owner] || '#e9a93a'}"></i><span><b>${z.name}</b>${C.PLACES[z.kind]}, ${z.owner ? F(z.owner) : 'free port'}</span><small>${plural(C.far(z, c), 'move')}</small></button>`).join('')}</div>${wx ? `<p class="wx"><b>${wx[0]}.</b> ${wx[1]}</p>` : ''}</section>`;
    },
    crew() {
      const p = c.pilots.find(z => z.id === who) || c.pilots.find(z => z.offer || unsigned(z)) || c.pilots[0]; who = p.id;
      const h = seat(p), e = p.venge && C.people(c).find(z => z.id === p.venge), mate = p.partner && c.pilots.find(z => z.id === p.partner), r = C.rank(p), next = C.RANK_XP[r + 1], w = words(p);
      return `${crewStrip('who')}<article class="dossier" style="--f:${field(p)}"><header class="bill">${person(p, 'big')}<div><p>${nation(p)}</p><h1>${esc(p.name).replace(' ', '<br>')}</h1><p class="rank">${pips(r + 1, 4)} ${C.RANKS[r]}</p></div></header>
        <div class="stats"><div><dt>Sorties</dt><dd>${p.sorties}</dd></div><div><dt>Kills</dt><dd>${p.kills}</dd></div><div class="wide"><dt>${next ? `${next - p.xp} to ${C.RANKS[r + 1]}` : 'Top rank'}</dt><dd><i class="meter" style="--k:${next ? (p.xp - C.RANK_XP[r]) / (next - C.RANK_XP[r]) * 100 : 100}%"></i></dd></div></div>
        ${p.away ? `<p class="flag">Held by ${F(p.by)}. Watch the chart for a prison march.</p>` : `<div class="gauge"><span>Strain</span>${strain(p)}<span class="${C.shaken(p) ? 'hot' : ''}">${C.shaken(p) ? 'Shaken: shoots a step worse' : limit(p) > 10 ? 'Never shaken' : `Shaken at ${limit(p)}`}</span></div>
        <button class="link" data-c="rig" data-v="${h?.id || ''}">${h ? mech(h.type) : ''}<span><b>${h ? esc(h.nick || N(h)) : 'No machine'}</b>${h ? `${w.They} ${w.v('drive')} this one. ${C.works(h) ? R.HUSKS[h.type].role : 'Wrecked'}` : `Find ${w.them} a seat in the bay`}</span>${I('back', 'fwd')}</button>`}
        ${know(p, h?.type)}
        ${C.rank(p) === 3 && !p.sig && !p.away ? `<div class="offer"><h2>An Ace now. Choose a signature</h2><p>Hunters move faster on days an Ace fights.</p><div class="row wrap">${Object.entries(C.SIGS).map(([k, t]) => b('sign', t[0], t[1], { v: p.id + ',' + k })).join('')}</div></div>` : ''}
        ${p.offer && !p.away ? `<div class="offer"><h2>${short(p)} has earned a skill</h2><div class="row wrap">${p.offer.map(k => b('learn', C.SKILLS[k][0], C.SKILLS[k][1], { v: p.id + ',' + k })).join('')}</div></div>` : ''}
        <dl class="traits">${trait(R.HABITS[p.habit].name, R.HABITS[p.habit].text)}${r === 3 && p.sig ? trait(...C.SIGS[p.sig], 'sigm') : ''}${p.skills.map(k => trait(...C.SKILLS[k], h && !R.usable(k, h.type) ? 'idle' : '')).join('')}${mate ? trait(`Partner: ${esc(mate.name)}`, 'Better odds side by side.', 'sigm') : ''}${p.scar ? trait(...C.SCARS[p.scar], 'scar') : ''}${e ? trait('Vengeance', `Better odds against ${esc(e.name)}.`, 'scar') : ''}</dl>
        ${p.away ? '' : open === 'r' + p.id ? `<div class="offer"><h2>Leave the cockpit for good?</h2><p>${esc(p.name)} takes a post aboard.${(o => o ? ` ${w.They} ${w.they === 'they' ? 'teach' : 'teaches'} ${esc(o.name)} a skill first.` : '')(C.heir(c, p))}</p><div class="row wrap">${Object.entries(C.POSTS).filter(([k]) => !staffed(k)).map(([k, t]) => b('retire', t[0], t[1], { v: p.id + ',' + k })).join('')}${b('open', 'Not yet', 'One more sortie', { v: '' })}</div></div>` : open === p.id ? `<div class="offer"><h2>Pick a new habit</h2><p>This wipes out whatever rivals have learned about ${w.them}.</p><div class="row wrap">${Object.entries(R.HABITS).filter(([k]) => k !== p.habit).map(([k, t]) => watchBtn('habit', t.name, t.text, { v: p.id + ',' + k })).join('')}${b('open', 'Keep it', '', { v: '' })}</div></div>` : `<div class="row">${C.rank(p) < 2 ? watchBtn('train', 'Train', '1 watch', { v: p.id, i: 'plus' }) : ''}${b('open', 'Change habit', '1 watch', { v: p.id, off: !c.watch })}${C.canRetire(c, p) && c.staff.length < 5 ? b('open', 'Retire', 'Take a post aboard', { v: 'r' + p.id }) : ''}</div>`}</article>
        ${c.staff.length ? `<section class="below"><h2>Below decks</h2><div class="staff">${c.staff.map(z => `<div>${mug(z)}<p><b>${esc(z.name)}, ${low(C.POSTS[z.post][0])}</b>${C.POSTS[z.post][1]}</p></div>`).join('')}</div></section>` : ''}`;
    },
    bay() {
      const h = c.husks.find(z => z.id === rig) || c.husks.find(z => C.repairCost(c, z) && c.salvage >= C.repairCost(c, z)) || c.husks[0]; rig = h.id;
      const n = C.repairCost(c, h), ok = C.works(h), p = C.pilotOf(c, h), max = C.huskMax(c, h), H = R.HUSKS[h.type];
      const part = k => { const v = h.hp[k], m = max[k]; return `<div class="part-${k} ${!v ? 'gone' : v < m ? 'hurt' : ''}"><span>${R.PART_NAME[k]}</span><b>${v ? `${v}<small>/${m}</small>` : 'Lost'}</b><i class="meter" style="--k:${v / m * 100}%"></i></div>`; };
      return `<nav class="strip rigs" aria-label="Machines">${c.husks.map(z => `<button data-c="rig" data-v="${z.id}" class="${z === h ? 'on' : ''} ${C.works(z) ? '' : 'wreck'}" aria-pressed="${z === h}" aria-label="${esc(z.nick || N(z))}">${mech(z.type)}<b>${esc(z.nick || N(z))}</b><i class="mini" style="--k:${life(c, z) * 100}%;--mc:${life(c, z) < .5 ? 'var(--bad)' : life(c, z) < 1 ? 'var(--brass)' : 'var(--good)'}"></i></button>`).join('')}</nav>
        <article class="works"><header class="stall ${ok ? '' : 'wreck'}"><label class="name">${I('pen')}<input data-name="${h.id}" aria-label="Name this machine" maxlength="18" value="${esc(h.nick || '')}" placeholder="${N(h)}" autocomplete="off" enterkeyhint="done"></label><p>${N(h)}, ${low(H.role)}. ${plural(h.sorties, 'sortie')}.${h.wear ? ` Worn: frame −${h.wear}.` : ''}</p>${h.kills ? `<div class="marks" role="img" aria-label="${plural(h.kills, 'kill')}">${'<i></i>'.repeat(Math.min(h.kills, 20))}</div>` : ''}
          <div class="stand">${mech(h.type, 0, 'hero')}${R.PARTS.map(part).join('')}</div></header>
        <div class="tune">${n ? `<div class="row">${watchBtn('repair', ok ? 'Repair' : 'Rebuild', `1 watch, ${n} salvage`, { v: h.id, c: 'go', i: 'repair', off: c.salvage < n })}</div>` : ''}
          <h2>In the seat</h2><p class="fine">Lit marks are specialties that suit this machine: ${H.cls.map(k => k).join(' or ')}, with ${[...new Set(H.weapons.map(w => low(R.ARMS[w.cls][0])))].join(' and ')}.</p><div class="seats" role="group" aria-label="Pilot">${C.alivePilots(c).map(z => `<button data-c="seat" data-v="${h.id},${z.id}" class="${z === p ? 'on' : ''}" aria-pressed="${z === p}" aria-label="${esc(z.name)}">${person(z)}<b>${short(z)}</b>${spec(z, h.type)}</button>`).join('')}</div>
          <h2>Weapons</h2>${weapons(h.type)}${h.quirk || h.mod ? `<dl class="traits">${h.quirk ? trait(...C.QUIRKS[h.quirk], 'sigm') : ''}${h.mod ? trait(...C.MODS[h.mod]) : ''}</dl>` : ''}
          ${open === h.id ? `<div class="offer"><h2>Refit</h2><p>One at a time. Each costs 4 salvage and a watch.</p><div class="row wrap">${Object.entries(C.MODS).filter(([k]) => C.canFit(h, k)).map(([k, t]) => watchBtn('refit', t[0], t[1], { v: h.id + ',' + k, off: c.salvage < 4 })).join('')}${b('open', 'Leave it', '', { v: '' })}</div></div>` : `<div class="row">${ok ? b('open', 'Refit', '1 watch, 4 salvage', { v: h.id, off: !c.watch || c.salvage < 4 }) : ''}${ok ? '' : b('scrap', 'Scrap it', '+3 salvage', { v: h.id, off: c.husks.length < 2 })}</div>`}
          <p class="fine">Every night the crew patches ${staffed('mechanic') ? 2 : 1} HP on each part that still works.</p></div></article>`;
    },
    hold() {
      const n = C.alivePilots(c).length;
      return `<section class="holdtop"><label class="name">${I('pen')}<input data-company aria-label="Company name" maxlength="32" value="${esc(c.name)}" autocomplete="off" enterkeyhint="done"></label>
        <div class="stats"><div><dt>Fuel</dt><dd>${c.fuel}</dd></div><div><dt>Salvage</dt><dd>${c.salvage}</dd></div><div><dt>Fights won</dt><dd>${c.wins}<small>/${c.fights || 0}</small></dd></div><div><dt>Tides</dt><dd>${c.tide - 1}</dd></div></div><p>${staffed('quartermaster') ? 'The quartermaster keeps everyone fed.' : n > 5 ? `A crew of ${n} eats ${n - 5} salvage a night.` : 'A crew of up to 5 feeds itself.'}</p></section>
        <section><h2>Brig</h2>${c.brig.length ? c.brig.map(e => `<article class="held">${mug(e, 'barred')}<div><h3>${esc(e.name)}</h3><p>${F(e.foe)}. ${nation(e)}. Knows ${(t => `${t.cls} machines and ${low(R.ARMS[t.arm][0])}`)(C.trade(e))}.</p>${swayed(e)}<div class="row wrap">${b('ransom2', 'Ransom', `+${5 + (e.was ? 3 : 0)} salvage`, { v: e.id })}${watchBtn('recruit', 'Recruit', !e.held ? 'After a night in the brig' : c.pilots.length >= C.CREW_MAX ? 'No bunk free' : e.asked === c.day ? 'Asked today' : `1 watch, ${C.sway(c, e).n}% chance`, { v: e.id, off: !C.canAsk(c, e) })}${b('release', 'Let go', 'Calls off their hunters', { v: e.id })}</div></div></article>`).join('') : '<p>Empty.</p>'}</section>
        <section><h2>Remembered</h2>${c.graves.length ? `<ul class="graves">${c.graves.map(g => `<li>${mug(g, g.rest ? 'rest' : 'gone')}<p><b>${esc(g.name)}</b>${g.rank}, ${plural(g.sorties, 'sortie')}. ${g.lost ? `Last seen near ${g.at}, day ${g.day}.` : `Fell at ${g.at}, day ${g.day}.`}${g.rest ? ' Laid to rest.' : g.echo ? ' Heard with the Choir since.' : ''}</p></li>`).join('')}</ul>` : '<p>Nobody yet.</p>'}</section>
        <section><h2>Log</h2>${book(c.log)}</section>
        <section>${open === 'fold' ? `<div class="offer"><h2>Close the book on ${esc(c.name)}?</h2><p>The company ends here, with its log kept on the main menu. ${c.staff.length ? 'One of its crew will sign on with your next company.' : 'With no retired Aces aboard, nobody will follow you to the next company.'}</p><div class="row">${b('open', 'Sail on', '', { v: '', c: 'go' })}${b('fold', 'Retire the company')}</div></div>`
          : `<div class="row">${b('quit', 'Main menu', 'Your company is saved')}${b('open', 'Retire the company', C.canFold(c) ? 'Close the book' : 'After your first tide', { v: 'fold', off: !C.canFold(c) })}</div>`}</section>`;
    },
    hunters() {
      return `<section><button class="up" data-c="view" data-v="home">${I('back')}Tender</button><h1>Hunting you</h1><p>These people got away from you, or want back someone who did not. Moving and fighting leave a trail. Let one close all the way in and they choose the ground.</p></section>${C.rivals(c).map(e => { const v = e.rival, knows = v.knows.map(k => c.pilots.find(p => p.id === k)).filter(Boolean), prey = v.target && c.pilots.find(p => p.id === v.target), w = words(e);
        return `<article class="wanted" style="--f:${HUE[e.foe]};--d:${DEEP[e.foe]}"><header class="bill">${mug(e, 'big')}<div><p>${e.echo ? 'The Choir' : `${F(e.foe)}<br>${nation(e)}`}</p><h1>${esc(e.name)}</h1></div>${mech(e.type, 3)}</header><div class="trail">${C.STAGES.map((t, i) => `<span class="${i <= C.stage(e) ? 'on' : ''}">${t}</span>`).join('')}</div>
          <p><b>${esc(v.why)}</b> ${e.echo ? `It walks ${e.type === 'antiphon' ? 'an' : 'a'} ${N(e)}, and follows gunfire, not prints: a day without a fight keeps it no closer.` : `${w.They} ${w.v('drive')} a ${N(e)}. ${v.met ? `Met ${v.met === 1 ? 'once' : v.met + ' times'}.` : 'You have not met yet.'}`}${(l => l.length ? ` Wants ${l.map(z => esc(z.name)).join(' and ')} back.` : '')(c.brig.filter(z => z.foe === e.foe && z.id !== v.save))}${v.sated ? ' Lying low after beating you.' : ''}</p>
          <dl class="traits">${e.habit ? trait(R.HABITS[e.habit].name, R.HABITS[e.habit].text, 'scar') : ''}${prey ? trait(`${mug(prey)}Grudge: ${esc(prey.name)}`, 'Better odds against them.', 'scar') : ''}${knows.map(p => trait(`${mug(p)}Has studied ${esc(p.name)}`, `${R.HABITS[p.habit].name} does nothing here.`, 'scar')).join('')}${v.scar ? trait(`Weak ${low(R.PART_NAME[v.scar])}`, '2 HP less since last time.', 'sigm') : ''}${v.level ? trait('Hardened', `Frame +${v.level} HP.`) : ''}</dl>
          <div class="row">${b('trap', 'Set a trap', C.stage(e) ? '1 watch, 1 fuel, move first' : 'They must be tailing you first', { v: e.id, i: 'trap', off: !C.canTrap(c, e) })}</div></article>`; }).join('') || '<section><p>Nobody is on your trail.</p></section>'}<section><div class="row">${watchBtn('cover', 'Cover tracks', '1 watch', { i: 'trail', off: !C.tracked(c).length })}</div></section>`;
    },
    muster() {
      const q = c.contact, ok = C.ready(c), lead = C.people(c).find(e => e.id === q.crew[0].id), seen = q.k !== 'ambush' && !q.first; picks = picks.filter(id => ok.some(h => h.id === id));
      const n = Math.max(2, Math.min(q.crew.length, picks.length + 1));
      const head = { signal: ['Contact', `${F(q.foe)} is holding ${C.place(c, q.x, q.y).name}.`], ambush: ['Ambush', `${esc(lead?.name || 'Your hunter')} has run you down. You fight with whatever is ready.`], trap: ['The trap is set', `${esc(lead?.name || 'Your hunter')} followed your ${lead?.echo ? 'gunfire' : 'prints'} right to you.`], raid: ['Ambush', `${F(q.foe)} wants ${c.cargo?.what || 'the cargo'}. Lose the field and you lose the load.`], toll: ['A toll', `${F(q.foe)} would rather fight you than let you by.`], tide: ['Landfall', `The sea is back. ${F(q.foe)} wants the same high ground, and there is not room for both of you.`] }[q.k], cells = ['ambush', 'trap'].includes(q.k) ? c.brig.filter(e => e.foe === q.foe) : [];
      const slot = i => { const h = c.husks.find(z => z.id === picks[i]), p = h && C.pilotOf(c, h); return h ? `<button data-c="toggle" data-v="${h.id}" style="--f:${field(p)}" aria-label="Stand ${esc(p.name)} down">${mech(h.type, 2)}${person(p)}<b>${short(p)}</b></button>` : `<span class="empty">${I('plus')}</span>`; };
      return `<div class="versus" style="--f:${HUE[q.foe]};--d:${DEEP[q.foe]}"><h1>${head[0]}</h1><p>${head[1]} ${q.foe === 'choir' ? 'Hollows go by sound: guns draw them, blades do not. ' : ''}${cells.length ? `They want ${cells.map(e => esc(e.name)).join(' and ')} back: lose the field and the brig is empty.` : ''}</p>${q.goal ? `<p class="goal">${I(GOAL[q.goal])}<span><b>${R.GOALS[q.goal][0]}.</b> ${R.GOALS[q.goal][1]}</span></p>` : ''}<div class="line">${q.crew.slice(0, n).map(u => seen ? `<span>${mech(u.type)}${mug({ ...u, foe: q.foe })}<small>${short({ name: u.pilot })}</small></span>` : '<span class="veil"><i>?</i><small>Unseen</small></span>').join('')}</div></div>
        <div class="first ${q.first ? 'them' : ''}">${q.first ? 'They move first' : 'You move first'}</div>
        <div class="slots">${[0, 1, 2, 3].map(slot).join('')}</div><section><h2>Who goes</h2><p>${picks.length} of 4 chosen. A smaller squad draws a smaller fight.</p><div class="picks">${ok.map(h => { const p = C.pilotOf(c, h), on = picks.includes(h.id); return `<button class="pickh ${on ? 'on' : ''}" data-c="toggle" data-v="${h.id}" aria-pressed="${on}">${person(p, 'out')}<span><b>${esc(p.name)}${spec(p, h.type)}</b>${esc(h.nick || N(h))}${C.shaken(p) ? ', <b class="hot">shaken</b>' : ''}<i class="mini" style="--k:${life(c, h) * 100}%;--mc:${life(c, h) < .5 ? 'var(--bad)' : life(c, h) < 1 ? 'var(--brass)' : 'var(--good)'}"></i></span>${mech(h.type)}</button>`; }).join('') || '<p>Nothing in the bay can fight.</p>'}</div></section>
        <div class="row foot">${q.k === 'signal' && !q.first ? b('backoff', 'Leave them to it') : ''}${ok.length ? b('deploy', 'Deploy', `${picks.length} against ${seen ? n : 'about ' + n}`, { c: 'go', off: !picks.length }) : b('overrun', 'Cut and run', 'Lose half your salvage', { c: 'go' })}</div>`;
    },
  };
  function show(top) {
    if (c.contact) view = 'muster'; else if (c.event) view = 'chart'; else if (view === 'muster') view = 'home';
    snd.ambient('tender'); const y = root.scrollTop, sx = root.querySelector('.strip')?.scrollLeft || 0; root.hidden = false; document.body.classList.add('camping');
    root.innerHTML = `${bar()}${c.contact ? '' : tabs()}<div class="view ${view} ${top ? 'in' : ''}">${$('modal').hidden ? coach.pick(cues()) : ''}${screens[view]()}</div>${note ? `<p class="said" role="status">${esc(note)}</p>` : ''}`; note = '';
    if (view === 'chart') world().mount(root.querySelector('.pan'));
    const nudge = { bridge: '.d1', leave: '.ctabs [data-v=home]', night: '[data-c=end]', hunted: '.hunt', skill: '.strip .dot', hurt: '.d3' }[coach.now]; if (nudge) root.querySelector(nudge)?.classList.add('nudge');
    root.scrollTop = top ? 0 : y; const st = root.querySelector('.strip'); if (st) { st.scrollLeft = sx; if (top) { const on = st.querySelector('.on'); if (on) st.scrollLeft = on.offsetLeft - st.clientWidth / 2 + on.clientWidth / 2; } } if (view === 'home') cutaway(root.querySelector('#cut')); save();
  }
  // A guided first few days: each line shows once, when it first matters.
  function cues() {
    const home = view === 'home', here = C.signalsHere(c), sel = at && c.signals.find(q => q.x === at.x && q.y === at.y), hurt = c.husks.some(h => C.repairCost(c, h) > 1);
    return [
      ['muster', c.contact, 'Pick who fights. A <b>smaller squad draws a smaller fight</b>, and anyone left behind stays rested.'],
      ['hunted', home && C.rivals(c).length, '<b>Someone who got away is coming after you.</b> Tap their face to see what they know and how close they are.'],
      ['skill', home && c.pilots.some(p => p.offer), 'A pilot has earned a skill. Tap the pilot with the <b>orange light</b>.'],
      ['bridge', home && c.watch, 'You have <b>3 watches</b> a day, and most jobs take one. Tap the <b>Bridge</b> to see what is out there.'],
      ['brig', view === 'hold' && c.brig.length, 'Captives can be talked round. <b>Nights aboard</b>, a <b>beaten rescue party</b> and <b>their own machine</b> in your bay all help. You can ask once a day.'],
      ['hurt', home && hurt && c.watch, 'Small dents mend overnight. Lost parts do not: repair those in the <b>Bay</b>.'],
      ['night', home && !c.watch, 'Out of watches. <b>End the day</b>, and everyone else gets their turn.'],
      ['leave', view === 'chart' && !c.watch, 'Out of watches for today. Go back to the <b>Tender</b> to end the day.'],
      ['answer', view === 'chart' && here.length && at && at.x === c.x && at.y === c.y, here[0]?.kind === 'cache' ? 'Nobody guards a cache. <b>Dig it up</b> for salvage and fuel.' : 'You are on top of it. <b>Scout first</b> and your squad gets the first move.'],
      ['cargo', view === 'chart' && C.canEye(c), 'Somebody wants what you are carrying. <b>Scout</b> before you set out, and an ambush that day cannot surprise you. Haul lines are free, but they are watched.'],
      ['town', view === 'chart' && C.inTown(c), 'Towns will <b>sell you fuel</b>, <b>put you up for the night</b> where no hunter can follow, and <b>pay you to carry things</b> to other towns.'],
      ['travel', view === 'chart' && sel && !here.includes(sel), 'The dotted line is your route. <b>Set out</b> to drive it: each place along it costs a watch and a fuel. The <b>haul lines</b> between towns pull you along for free.'],
      ['chart', view === 'chart' && c.signals.length, 'Flags are signals, with the days each has left. <b>Tap one</b> to plot a route, or <b>drag the map</b> to look further afield.'],
      ['bunks', view === 'crew', '<b>Strain</b> builds with every fight and fades with rest. At 7 a pilot is shaken and shoots worse.'],
      ['bay', view === 'bay', 'Any pilot can drive any HUSK. Swapping seats is free.'],
    ];
  }
  const done = t => { if (t) note = t; show(); };
  const pickAll = () => { picks = C.ready(c).sort((a, z) => C.shaken(C.pilotOf(c, a)) - C.shaken(C.pilotOf(c, z)) || z.hp.f - a.hp.f).slice(0, 4).map(h => h.id); };
  const pair = v => v.split(',');
  const DO = {
    view: v => { view = v; at = null; if (v === 'chart') world().follow(); open = null; note = c.event && v !== 'chart' ? 'The Tender is stopped. Decide what to do here first.' : ''; show(true); }, sec: v => { const [x, y] = pair(v).map(Number); at = { x, y }; note = ''; show(); world().reveal(C.place(c, x, y)); }, open: v => { open = v; show(); }, who: v => { who = v; open = null; const go = view !== 'crew'; view = 'crew'; show(go); }, rig: v => { if (v) rig = v; open = null; const go = view !== 'bay'; view = 'bay'; show(go); }, find: v => { const [x, y] = pair(v).map(Number); if (c.event) return; const was = view; at = { x, y }; view = 'chart'; open = null; if (was !== 'chart') world().follow(); show(true); world().reveal(C.place(c, x, y)); },
    seat: v => { const [h, p] = pair(v), m = c.husks.find(z => z.id === h); if (m.pilot === p) { m.pilot = null; return show(); } done(C.assign(c, h, p)); },
    // The Tender drives the plotted line a place at a time, and stops for whatever it meets.
    go: async () => {
      if (moving || !c.watch) return; const to = { ...at }; moving = true; root.classList.add('moving'); c.course = to; let t = ''; const from = view;
      for (const q of C.route(c, to.x, to.y)) {
        const was = C.here(c), had = c.cargo, r = C.travel(c, q.x, q.y); if (!r) break; t = r; save(); snd.play('land'); await world().drive(was, q);
        if (view !== from || root.hidden) break; if (c.event || c.contact || (had && !c.cargo)) break; at = to; show();
      }
      moving = false; root.classList.remove('moving'); if (c.event) { t = ''; snd.play('hunted'); at = null; } const left = C.far(c, to); if (left && !c.event) t += ` ${plural(left, 'more move')} to ${C.place(c, to.x, to.y).name}.`; else if (!left) at = null; done(t);
    },
    choose: v => { const t = C.choose(c, +v); if (c.contact) { pickAll(); } done(t); root.scrollTop = 0; }, scout: () => done(C.scout(c)), haul: v => done(C.haul(c, +v)), room: () => done(C.room(c)), dock: () => done(C.dock(c)), cover: () => done(C.cover(c)), rest: () => done(C.rest(c)), answer: v => { const t = C.answer(c, v); if (c.contact) pickAll(); note = ''; show(); if (!c.contact) done(t); else root.scrollTop = 0; },
    ransom: v => done(C.ransom(c, v)), buy: v => done(C.buy(c, v)), learn: v => done(C.learn(c, ...pair(v))), train: v => done(C.train(c, v)), habit: v => { open = null; done(C.relearn(c, ...pair(v))); },
    repair: v => done(C.repair(c, v)), refit: v => { open = null; done(C.refit(c, ...pair(v))); }, scrap: v => done(C.scrap(c, v)),
    sign: v => done(C.sign(c, ...pair(v))), retire: v => { open = null; done(C.retire(c, ...pair(v))); root.scrollTop = 0; },
    fold: () => { const e = C.fold(c); if (!e) return; try { localStorage.setItem(BOOK, JSON.stringify([e, ...past()].slice(0, 10))); } catch {} localStorage.removeItem(KEY); c = null; open = null; close(); page(0); },
    page: v => page(+v), menu: () => title(),
    ransom2: v => done(C.captive(c, v, 'ransom')), recruit: v => done(C.captive(c, v, 'recruit')), release: v => done(C.captive(c, v, 'release')), trap: v => { const t = C.trap(c, v); if (c.contact) pickAll(); done(t); root.scrollTop = 0; },
    toggle: v => { picks = picks.includes(v) ? picks.filter(z => z !== v) : picks.length < 4 ? [...picks, v] : picks; show(); }, backoff: () => done(C.backOff(c)), overrun: () => done(C.overrun(c)),
    deploy: () => { const s = C.deploy(c, picks); note = ''; save(); close(); begin(s); }, end: () => night(), quit: () => { close(); title(); },
    shut: () => { $('modal').hidden = true; show(true); }, claim: v => { const t = C.claim(c, v); save(); $('modal').hidden = true; note = t || ''; view = 'bay'; show(true); },
  };
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
  root.addEventListener('change', e => { const id = e.target.dataset.name;      // names save without redrawing, so the tap that ends the typing still lands
    if (id) { C.christen(c, id, e.target.value); const m = c.husks.find(z => z.id === id); e.target.value = m.nick || ''; return save(); }
    if ('company' in e.target.dataset) { C.rename(c, e.target.value); e.target.value = c.name; return save(); }
  });
  const CUE = { go: 'move', repair: 'work', refit: 'work', scrap: 'work', buy: 'coin', ransom: 'coin', ransom2: 'coin', learn: 'aboard', sign: 'aboard', retire: 'aboard', recruit: 'aboard', deploy: 'confirm', answer: 'confirm', trap: 'hunted', view: 'paper', page: 'paper', find: 'paper', who: 'paper', rig: 'paper', seat: 'confirm', sec: 'tap', toggle: 'tap' };
  document.addEventListener('click', e => { const t = e.target.closest('[data-c]'); if (t && !t.disabled && t.dataset.c !== 'end') snd.play(CUE[t.dataset.c] || 'tap'); if (t && !t.disabled) DO[t.dataset.c](t.dataset.v); });
  const close = () => { root.hidden = true; root.innerHTML = ''; document.body.classList.remove('camping'); };

  function night() {
    const r = C.endDay(c); if (!r) return; note = ''; view = 'home'; if (c.contact) pickAll(); snd.play(c.contact || r.warn.length ? 'hunted' : 'night');
    show(true); sheet(`<header class="banner night"><p>${esc(c.name)}</p><h1>Night ${r.day}</h1></header>${r.warn.map(w => { const e = C.people(c).find(z => z.id === w.id); return `<div class="alert" style="--f:${HUE[e.foe]};--d:${DEEP[e.foe]}">${mug(e, 'big')}<p><b>${C.STAGES[C.stage(e)]}: ${esc(e.name)}</b>${esc(w.t)}</p></div>`; }).join('')}${r.lines.map(l => `<p class="n ${l.k}">${esc(l.t)}</p>`).join('') || (r.warn.length ? '' : '<p>A quiet night. The salt ticks as it cools.</p>')}
      <div class="row">${b('shut', c.contact ? 'To your machines' : `Day ${c.day}`, '', { c: 'go' })}</div>`, 'report');
  }
  // The battle is over: write it into the campaign, then tell the story once.
  function after(s) {
    c ||= load(); if (!c?.contact) { drop(); return open_(); } const o = C.settle(c, s), wx = o.tide && C.TIDES[c.wx]; drop(); save(); view = 'home'; show(true);
    const head = verdict(s)[1], good = verdict(s)[0] === 'held';
    const face = t => { const u = s.units.find(z => z.side && t.startsWith(z.pilot)); if (!u) return ''; const e = u.mask != null && [...c.brig, ...C.people(c)].find(z => z.id === u.id && z.face != null); return mug({ ...u, foe: s.foe }) + (e ? mug({ ...e, foe: s.foe }) : ''); };
    sheet(`<header class="banner ${verdict(s)[0]}"><p>${s.round === 1 ? 'One round' : s.round + ' rounds'} against ${F(s.foe)}</p><h1>${head}</h1></header><div class="roll">${o.crew.map(p => { const st = p.dead ? 'dead' : p.held ? 'held' : 'home', w = words(p); return `<div class="${st}">${mug(p, p.dead ? 'gone' : p.held ? 'barred' : 'out')}<h3>${esc(p.name)}</h3><span>${p.dead ? 'Killed' : p.held ? 'Captured' : 'Came back'}</span>${p.text ? `<p>${esc(p.text[0].toUpperCase() + p.text.slice(1))}.</p>` : ''}</div>`; }).join('')}</div>
      ${o.won.length ? `<h2>What you carry home</h2>${o.won.map(t => `<p class="n ${good ? 'good' : 'bad'}">${esc(t)}</p>`).join('')}` : ''}
      ${o.foes.length ? `<h2>Theirs</h2>${o.foes.map(t => `<div class="file">${face(t)}<p>${esc(t)}</p></div>`).join('')}` : ''}${o.claim?.length ? `<h2>Drag one home?</h2><p>A hull costs 2 of the salvage you just stripped, and needs a rebuild before it fights.${(l => l.length ? ` ${l.map(z => `${esc(z.name)} would sooner join you with ${words(z).their} ${N(z)} in your bay`).join(', and ')}.` : '')(c.brig.filter(z => z.fight === c.fights && o.claim.includes(z.type)))}</p><div class="hulls">${o.claim.map(t => `<button data-c="claim" data-v="${t}">${mech(t)}<b>${R.HUSKS[t].name}</b><small>${R.HUSKS[t].role}</small></button>`).join('')}</div>` : ''}
      ${wx ? `<div class="offer"><h2>Tide ${o.tide}: ${wx[0]}</h2><p>The water draws back and leaves new wrecks behind. ${wx[1]}</p></div>` : ''}<div class="row">${b('shut', c.contact ? 'Continue' : 'Back to the Tender', '', { c: 'go' })}</div>`, 'report');
  }
  const open_ = () => { c = load() || c || C.newCampaign(); view = 'home'; if (c.contact) pickAll(); show(true); };
  // One retired company, start to finish.
  function page(i) {
    const all = past(), e = all[i]; if (!e) return title();
    const wall = (l, cls) => `<div class="roll small">${l.map(z => typeof z === 'string' ? `<div><h3>${esc(z)}</h3></div>` : `<div class="${cls}">${z.face != null ? mug(z, cls === 'dead' ? 'gone' : 'out') : ''}<h3>${esc(z.name)}</h3><span>${z.rank || (z.post ? C.POSTS[z.post][0] : '')}</span></div>`).join('')}</div>`;
    sheet(`<header class="banner held"><p>${plural(e.days, 'day')}, ${plural(e.tides, 'tide')}, ${e.wins} of ${plural(e.fights, 'fight')} won</p><h1>${esc(e.name)}</h1></header>${e.staff.length ? `<h2>Aces ashore</h2>${wall(e.staff, 'home')}` : ''}<h2>Came home</h2>${wall(e.crew, 'home')}${e.graves.length ? `<h2>Did not</h2>${wall(e.graves, 'dead')}` : ''}<h2>Log</h2>${book(e.log)}
      <div class="row">${all[i + 1] ? b('page', 'Earlier company', esc(all[i + 1].name), { v: i + 1 }) : ''}${b('menu', 'Main menu', '', { c: 'go' })}</div>`, 'report');
  }
  function fresh() {
    c = C.newCampaign(past()[0]); note = ''; drop(); view = 'home'; who = rig = at = open = null; show(true);
    const n = c.staff[0];
    sheet(`<header class="banner held"><p>${esc(c.name)}</p><h1>Meet your crew</h1></header><div class="meet">${c.pilots.map(p => { const h = seat(p); return `<div style="--f:${field(p)}">${mug(p, 'big')}<div><h3>${esc(p.name)}</h3><p>${nation(p)}</p><p>Drives the <b>${N(h)}</b></p><p class="best">${spec(p, h.type)}${R.CLASS[p.cls][0]}, ${low(R.ARMS[p.arm][0])}</p></div>${mech(h.type)}</div>`; }).join('')}</div>${n ? `<div class="file">${mug(n)}<p><b>${esc(n.name)}</b>, of your last company, has signed on as ${low(C.POSTS[n.post][0])}.</p></div>` : ''}
      <p>Five machines, and fuel for two days. The sea returns every ${C.TIDE} days: be ready to fight for high ground.</p><div class="row">${b('shut', 'Begin', '', { c: 'go' })}</div>`, 'report');
  }

  // ---------- the cutaway ----------
  function cutaway(cv) {
    const g = cv.getContext('2d'), P = maps.props.image, box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, seed = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
    const put = (name, x, y, h) => { const p = PROPS[name], w = p[2] * h / p[3]; g.drawImage(P, p[0], p[1], p[2], p[3], x, y - h, w, h); return w; };
    const hue = SKY[c.watch], sky = g.createLinearGradient(0, 0, 0, 660); hue.forEach((h, i) => sky.addColorStop(i / 2, h)); g.fillStyle = sky; g.fillRect(0, 0, 720, 800); if (!c.watch) for (let i = 0; i < 46; i++) box(seed(i) * 720, seed(i + 50) * 420, 3, 3, i % 5 ? '#f7f0df88' : '#f7f0df'); else { g.fillStyle = c.watch === 1 ? '#ffb46b' : '#fff1c9'; g.beginPath(); g.arc([0, 652, 640, 92][c.watch], [0, 560, 150, 330][c.watch], c.watch === 1 ? 74 : 46, 0, 7); g.fill(); }
    const rise = Math.max(0, 1 - c.left / C.TIDE); box(0, 640 - rise * 26, 720, 30 + rise * 26, '#4b8f98'); box(0, 640 - rise * 26, 720, 4, '#d8efe6');        // the sea, closer every day
    put('coral3', 640, 662, 70); put('pylon2', 8, 664, 96); g.drawImage(maps.ground.image, 0, 0, 1024, 256, 0, 656, 720, 180); box(0, 656, 720, 5, '#fff3d6');
    const iron = '#2b363b', edge = '#141c20', plate = '#8a4a34', plate2 = '#6f3a2b';
    // mast, stack, tracks
    box(352, 8, 6, 60, edge); box(330, 22, 50, 5, edge); box(338, 36, 34, 4, edge); box(350, 4, 10, 8, '#ff6a3a'); box(540, 60, 44, 130, edge); box(546, 66, 32, 124, '#59463c'); box(546, 78, 32, 14, '#eda628'); for (let i = 0; i < 4; i++) { g.globalAlpha = .34 - i * .07; box(556 + i * 26, 38 - i * 12, 30 + i * 12, 22 + i * 4, '#d9d3c4'); } g.globalAlpha = 1;
    box(26, 684, 668, 74, edge); for (let i = 0; i < 28; i++) { box(30 + i * 24, 686, 18, 10, '#4c5a60'); box(30 + i * 24, 746, 18, 10, '#4c5a60'); } for (let i = 0; i < 9; i++) { g.fillStyle = '#3a474d'; g.beginPath(); g.arc(70 + i * 73, 721, 25, 0, 7); g.fill(); g.fillStyle = '#7d8a8c'; g.beginPath(); g.arc(70 + i * 73, 721, 9, 0, 7); g.fill(); }
    const room = (x, y, w, h, wall, lit) => {
      box(x - 14, y - 14, w + 28, h + 28, edge); box(x - 10, y - 10, w + 20, h + 20, plate); box(x - 10, y + h, w + 20, 10, plate2); for (let i = x - 4; i < x + w; i += 34) { box(i, y - 7, 4, 4, '#c98a62'); box(i, y + h + 3, 4, 4, '#b0714f'); }
      box(x, y, w, h, wall); for (let i = x; i < x + w; i += 60) box(i, y, 3, h, 'rgba(0,0,0,.18)'); box(x, y + h - 9, w, 9, iron); box(x, y + h - 9, w, 2, '#6d7c80'); box(x, y, w, 5, edge);
      for (let i = x + 60; i < x + w - 20; i += 170) { const l = g.createRadialGradient(i, y + 6, 2, i, y + 10, h); l.addColorStop(0, `rgba(255,214,130,${lit})`); l.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = l; g.fillRect(x, y, w, h - 9); box(i - 9, y + 4, 18, 5, '#ffe2a0'); }
    };
    room(190, 82, 330, 104, '#3d5c62', .5); room(90, 214, 540, 128, '#55524a', .42); room(40, 370, 640, 172, '#3a4648', .34); room(40, 570, 640, 96, '#4a4034', .3);
    // bridge: windows onto the pan, a chart table
    for (let i = 0; i < 4; i++) { box(210 + i * 46, 122, 40, 34, edge); box(213 + i * 46, 125, 34, 28, '#a9cdc4'); box(213 + i * 46, 143, 34, 10, '#e5d3a8'); } box(440, 128, 62, 49, iron); box(444, 132, 54, 24, '#0f2a2e'); for (const q of c.signals) if (C.far(q, c) < 5) box(469 + (q.x - c.x) * 5, 142 + (q.y - c.y) * 2, 4, 4, '#ff8a3a'); box(469, 142, 4, 4, '#8ff3ff');
    // people: one small figure each, sagging as strain builds
    const dude = (p, x, y, pose) => { const look = FACES[p.face ?? 0], suit = SUIT[look.suit], skin = SKIN[look.skin], hair = HAIR[look.hair], u = 4;
      if (pose === 'bed') { box(x + 4, y - 4 * u, 4 * u, 3 * u, skin); box(x + 4, y - 4 * u, 2 * u, 3 * u, hair); box(x + 5 * u, y - 4 * u, 13 * u, 4 * u, suit); return; }
      const sag = C.shaken(p) ? u : 0, legs = pose === 'sit' ? 2 : 4; box(x, y - legs * u, 2 * u, legs * u, '#2b3136'); box(x + 3 * u, y - legs * u, 2 * u, legs * u, '#2b3136'); if (pose === 'sit') box(x + 3 * u, y - 2 * u, 4 * u, 2 * u, '#2b3136');
      const t = y - legs * u; box(x - u / 2, t - 5 * u, 6 * u, 5 * u, suit); box(x - u / 2, t - 5 * u, 6 * u, u, '#f0d9a8'); box(x + u / 2 + sag, t - 9 * u + sag, 4 * u, 4 * u, skin); box(x + u / 2 + sag, t - 9.5 * u + sag, 4 * u, 1.5 * u, hair); };
    const crew = C.alivePilots(c); if (crew[0]) dude(crew[0], 402, 177, 'stand');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 108 + i * 84, y = 278 + j * 48, p = crew[1 + i * 2 + j]; box(x, y, 74, 7, '#2b3136'); box(x, y - 4, 74, 5, '#b9ae95'); box(x, y - 34, 4, 48, '#2b3136'); if (p && (C.shaken(p) || p.strain > 3 && j)) dude(p, x + 4, y - 4, 'bed'); }
    let sx = 462; for (const [i, p] of crew.entries()) if (i && !(C.shaken(p) || (p.strain > 3 && i % 2 === 0))) { dude(p, sx, 333, seed(i + c.day) < .5 ? 'sit' : 'stand'); sx += 36; if (sx > (c.staff.length ? 540 : 600)) break; }
    // retired Aces, each at their post
    const SPOT = { lookout: [236, 68], instructor: [560, 333], medic: [600, 333], mechanic: [650, 533], quartermaster: [330, 657] }; for (const e of c.staff) dude({ ...e, strain: 0 }, ...SPOT[e.post], 'stand');
    // bay: the actual machines
    const step = Math.min(108, 620 / Math.max(1, c.husks.length)); c.husks.forEach((h, i) => { const im = maps[R.HUSKS[h.type].sheet].image, k = .56, x = 52 + i * step, ok = C.works(h); g.save(); if (!ok) g.filter = 'grayscale(1) brightness(.55)'; g.drawImage(im, 0, R.HUSKS[h.type].row * 296, 256, 296, x - 18, 536 - 292 * k, 256 * k, 296 * k); g.restore();
      if (C.repairCost(c, h)) { box(x + 34, 384, 10, 10, ok ? '#eda628' : '#e0452c'); box(x + 34, 384, 10, 2, '#fff3d0'); } });
    // hold: stores you can count
    let hx = 56; for (let i = 0; i < Math.min(6, Math.ceil(c.salvage / 4)); i++) hx += put(i % 3 === 2 ? 'boulders' : 'crates', hx, 660, 62) - 6; hx = 640; for (let i = 0; i < Math.min(4, Math.ceil(c.fuel / 3)); i++) { hx -= 58; put('barrels', hx, 660, 60); }
    if (c.brig.length) { const x = 420; box(x, 580, 10 + 40 * c.brig.length, 77, '#1b2226'); c.brig.forEach((e, i) => dude({ ...e, strain: 0 }, x + 12 + i * 40, 656, 'sit')); for (let i = 0; i <= 10 + 40 * c.brig.length; i += 12) box(x + i, 580, 4, 77, '#7d8a8c'); }
  }
  return { past, page, open: open_, fresh, after, saved: load, get c() { return c; }, show };
}
