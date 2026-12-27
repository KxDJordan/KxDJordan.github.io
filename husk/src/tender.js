// The Tender: every screen between battles. Draws the campaign in src/camp.js and turns taps into its actions.
import * as R from './rules.js';
import * as C from './camp.js';
import { PROPS, SIZE } from './props.js';

const KEY = 'husk-camp', BOOK = 'husk-legacy', esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
const plural = (n, a, b = a + 's') => `${n} ${n === 1 ? a : b}`, N = h => R.HUSKS[h.type].name, F = f => R.FOES[f].name, low = t => t[0].toLowerCase() + t.slice(1);
const HUE = { tidewall: '#2f8796', marrow: '#4a5157', cordite: '#a8283a', choir: '#8a55d0' }, ICON = { salt: null, wreck: 'plate', depot: 'barrels', market: 'crates', coral: 'coral1', ridge: 'boulders' };
const GLYPH = { cache: 'M5 9h14v10H5zM5 13h14M12 9v4M8 9V6h8v3', hull: 'M3 12h18l-3 7H6zM9 12V6h5v6', convoy: 'M4 8h9v8H4zM13 11h4l3 3v2h-7M7 18h.01M16 18h.01', distress: 'M12 13v7M12 9h.01M7 14a7 7 0 0 1 0-9M17 5a7 7 0 0 1 0 9', rescue: 'M8 20V8a4 4 0 0 1 8 0v12M5 20h14M12 12v8' };

export function Tender({ snd, coach, $, face, bodyMap, btn, sheet, title, maps, begin, drop }) {
  const root = $('camp'); let c = null, view = 'home', at = null, note = '', open = null, picks = [];
  const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d?.v === 1 ? C.upgrade(d) : null; } catch { return null; } };
  const past = () => { try { return JSON.parse(localStorage.getItem(BOOK)) || []; } catch { return []; } };
  const The = h => esc(h.nick || `the ${N(h)}`), staffed = k => C.post(c, k);
  const unsigned = p => C.rank(p) === 3 && !p.sig && !p.away;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
  const b = (act, label, sub, o = {}) => btn(act, label, sub, o).replace('data-do=', 'data-c=');
  const watchBtn = (act, label, sub, o = {}) => b(act, label, sub, { ...o, off: o.off || !c.watch || !!c.contact });

  // ---------- pieces ----------
  const prop = (name, h) => { const p = PROPS[name], k = h / p[3]; return `<i class="prop" style="width:${p[2] * k}px;height:${h}px;background-size:${SIZE[0] * k}px ${SIZE[1] * k}px;background-position:${-p[0] * k}px ${-p[1] * k}px"></i>`; };
  const glyph = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPH[k]}"/></svg>`;
  const bar = () => `<header class="cbar"><div><b>Day ${c.day}</b><span class="${c.left < 4 ? 'hot' : ''}">Tide in ${plural(c.left, 'day')}</span></div><dl><div><dt>Fuel</dt><dd class="${c.fuel < 2 ? 'hot' : ''}">${c.fuel}</dd></div><div><dt>Salvage</dt><dd>${c.salvage}</dd></div></dl>
    <div class="watch" role="img" aria-label="${c.watch} of 3 watches left">${[0, 1, 2].map(i => `<i class="${i < c.watch ? 'on' : ''}"></i>`).join('')}<span>${c.watch === 1 ? 'watch' : 'watches'}</span></div></header>`;
  const tabs = () => `<nav class="ctabs">${[['home', 'Tender'], ['chart', 'Chart'], ['crew', 'Bunks'], ['bay', 'Bay'], ['hold', 'Hold']].map(([k, t]) => `<button data-c="view" data-v="${k}" ${view === k ? 'aria-current="page"' : ''}>${t}${k === 'crew' && c.pilots.some(p => p.offer || unsigned(p)) ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav>`;
  const strain = p => { const lim = p.scar === 'stubborn' ? 11 : p.scar === 'burned' ? 5 : 7; return `<div class="strain" role="img" aria-label="Strain ${p.strain} of 10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < p.strain ? (p.strain >= lim ? 'hot' : 'on') : ''}"></i>`).join('')}</div>`; };
  const hunted = () => { const v = C.rivals(c).sort((a, z) => z.rival.trail - a.rival.trail); return v.length ? `<button class="hunt" data-c="view" data-v="hunters">${v.map(e => `<span class="s${C.stage(e)}">${face(e)}<b>${esc(e.name.split(' ')[0] === 'Capt.' || e.name.split(' ')[0] === 'Sgt.' ? e.name.split(' ').slice(-1)[0] : e.name.split(' ')[0])}</b><small>${C.STAGES[C.stage(e)]}</small></span>`).join('')}</button>` : ''; };

  const book = log => { const li = log.map(([d, t]) => `<li><b>Day ${d}</b> ${esc(t)}</li>`).reverse(); return `<ul class="log">${li.slice(0, 5).join('')}</ul>${li.length > 5 ? `<details><summary>${li.length - 5} earlier entries</summary><ul class="log">${li.slice(5).join('')}</ul></details>` : ''}`; };

  // ---------- screens ----------
  const screens = {
    home() {
      const hurt = c.husks.filter(h => C.repairCost(c, h)).length, worn = C.alivePilots(c).filter(C.shaken).length, sig = c.signals.length, offers = c.pilots.some(p => p.offer), sigs = c.pilots.some(unsigned);
      const deck = (k, t, sub, cls) => `<button class="deck ${cls}" data-c="view" data-v="${k}"><b>${t}</b><span>${sub}</span></button>`;
      return `<div class="cut"><div class="rig"><canvas id="cut" width="720" height="800" aria-hidden="true"></canvas>
        ${deck('chart', 'Bridge', plural(sig, 'signal'), 'd1')}${deck('crew', 'Bunks', sigs ? 'A new Ace' : offers ? 'New skill to choose' : worn ? `${plural(worn, 'pilot')} shaken` : `${C.alivePilots(c).length} aboard`, 'd2')}
        ${deck('bay', 'Bay', hurt ? `${hurt} of ${c.husks.length} damaged` : `${plural(c.husks.length, 'HUSK')} ready`, 'd3')}${deck('hold', 'Hold', c.brig.length ? plural(c.brig.length, 'captive') : `${c.salvage} salvage`, 'd4')}</div></div>${hunted()}
        <div class="row foot">${watchBtn('rest', 'Rest the crew', '1 watch', { off: !C.alivePilots(c).some(p => p.strain) })}${b('end', 'End day', c.watch ? `${plural(c.watch, 'watch', 'watches')} unspent` : 'Nightfall', { c: 'go' })}</div>`;
    },
    chart() {
      at ||= { x: c.x, y: c.y }; const q = C.place(c, at.x, at.y), sigs = c.signals.filter(z => z.x === at.x && z.y === at.y), me = at.x === c.x && at.y === c.y, d = C.far(at, c), grave = c.graves.filter(g => g.at === q.name && !g.lost);
      const wx = c.wx && C.TIDES[c.wx];
      const cell = z => { const zs = c.signals.filter(k => k.x === z.x && k.y === z.y), mine = z.x === c.x && z.y === c.y;
        return `<button class="sec ${z.kind} ${at.x === z.x && at.y === z.y ? 'sel' : ''} ${C.canMove(c, z.x, z.y) ? 'can' : ''}" style="--o:${HUE[z.owner] || 'transparent'}" data-c="sec" data-v="${z.x},${z.y}" aria-label="${z.name}, ${C.PLACES[z.kind]}${zs.map(k => ', ' + C.SIGNALS[k.kind][0]).join('')}${mine ? ', the Tender is here' : ''}">${ICON[z.kind] ? prop(ICON[z.kind], z.kind === 'coral' ? 44 : 34) : ''}${zs.map(k => `<em class="${k.kind}">${glyph(k.kind)}<u>${k.days}</u></em>`).join('')}${mine ? '<strong></strong>' : ''}</button>`; };
      const sig = z => { const known = z.seen, name = C.SIGNALS[z.kind], held = C.captives(c, z), r = z.with && C.people(c).find(e => e.id === z.with);
        return `<div class="sig"><em class="${z.kind}">${glyph(z.kind)}</em><p><b>${name[0]}</b>, ${plural(z.days, 'day')} left. ${held.length ? `${held.map(p => esc(p.name)).join(' and ')}, ${z.foe === 'choir' ? 'walking with the Choir' : `marched by ${F(z.foe)}`}.` : name[1]} ${z.kind === 'cache' ? '' : known ? `${F(z.foe)}, about ${z.n} HUSKs.${r ? ` <b>${esc(r.name)} is with them.</b>` : ''} You move first.` : 'Unscouted: they will move first.'}</p></div>
          ${me ? `<div class="row">${watchBtn('answer', z.kind === 'cache' ? 'Dig it up' : 'Go in', '1 watch', { v: z.id, c: 'go', off: z.kind !== 'cache' && !C.ready(c).length })}${C.ransomCost(c, z) ? b('ransom', 'Pay them off', `${C.ransomCost(c, z)} salvage`, { v: z.id, off: c.salvage < C.ransomCost(c, z) }) : ''}</div>` : ''}`; };
      const unread = c.signals.some(z => C.far(z, c) <= C.sight(c) && !z.seen);
      return `${wx ? `<p class="wx"><b>${wx[0]}.</b> ${wx[1]}</p>` : ''}<div class="pan">${c.chart.map(cell).join('')}</div><section class="where"><h2>${q.name}</h2><p>${C.PLACES[q.kind]}${q.owner ? `, ${F(q.owner)} ground` : ', nobody\u2019s ground'}.${q.land ? ' You have fought here, and it shows.' : ''}${grave.length ? ` ${grave.map(g => esc(g.name)).join(' and ')} ${grave.length > 1 ? 'are' : 'is'} buried here.` : ''}</p>
        ${sigs.map(sig).join('')}${me && (C.atMarket(c) || C.atDepot(c)) ? `<div class="row">${Object.entries(C.GOODS).filter(([k]) => k === 'fuel' || C.atMarket(c)).map(([k, [t]]) => { const cost = C.price(c, k); return b('buy', t, `${cost} salvage`, { v: k, off: c.salvage < cost || (k === 'pilot' && c.pilots.length >= C.CREW_MAX) || (k === 'husk' && c.husks.length >= C.BAY_MAX) }); }).join('')}</div>` : ''}
        ${me ? '' : d === 1 ? `<div class="row">${watchBtn('go', 'Move here', c.fuel ? '1 watch, 1 fuel' : 'No fuel: takes the rest of the day', { c: 'go' })}</div>` : `<p>${d} moves away.</p>`}
        <div class="row">${watchBtn('scout', 'Scout', '1 watch, reads signals within ' + C.sight(c), { off: !unread })}${watchBtn('cover', 'Cover tracks', '1 watch', { off: !C.tracked(c).length })}</div></section>`;
    },
    crew() {
      const seat = p => c.husks.find(h => h.pilot === p.id);
      return `<section><h1>Bunks</h1><p>Strain builds in battle and fades with rest. A shaken pilot shoots a step worse.</p>${c.staff.length ? `<h2>Below decks</h2><ul>${c.staff.map(e => `<li><b>${esc(e.name)}, ${low(C.POSTS[e.post][0])}</b> ${C.POSTS[e.post][1]}</li>`).join('')}</ul>` : ''}${c.pilots.map(p => { const h = seat(p), e = p.venge && C.people(c).find(z => z.id === p.venge), mate = p.partner && c.pilots.find(z => z.id === p.partner), next = C.RANK_XP[C.rank(p) + 1];
        return `<article class="${p.away ? 'away' : ''}">${h ? face(h) : '<div class="face none"></div>'}<div class="who"><h2>${esc(p.name)}</h2><p>${C.RANKS[C.rank(p)]}${next ? `, ${next - p.xp} from ${C.RANKS[C.rank(p) + 1]}` : ''}. ${p.away ? `Held by ${F(p.by)}.` : h ? `Drives ${The(h)}.` : 'No machine.'} ${plural(p.sorties, 'sortie')}, ${plural(p.kills, 'kill')}.</p>${p.away ? '' : strain(p)}
          <ul><li><b>${R.HABITS[p.habit].name}</b> ${R.HABITS[p.habit].text}</li>${C.rank(p) === 3 && p.sig ? `<li class="sigm"><b>${C.SIGS[p.sig][0]}</b> ${C.SIGS[p.sig][1]}</li>` : ''}${p.skills.map(k => `<li><b>${C.SKILLS[k][0]}</b> ${C.SKILLS[k][1]}</li>`).join('')}${p.scar ? `<li class="scar"><b>${C.SCARS[p.scar][0]}</b> ${C.SCARS[p.scar][1]}</li>` : ''}${mate ? `<li><b>Partner: ${esc(mate.name)}</b> Better odds side by side.</li>` : ''}${e ? `<li class="scar"><b>Vengeance</b> Better odds against ${esc(e.name)}.</li>` : ''}</ul>
          ${C.rank(p) === 3 && !p.sig && !p.away ? `<div class="offer"><p><b>An Ace now. Choose a signature.</b> Hunters move faster on days an Ace fights.</p><div class="row wrap">${Object.entries(C.SIGS).map(([k, t]) => b('sign', t[0], t[1], { v: p.id + ',' + k })).join('')}</div></div>` : ''}
          ${p.offer && !p.away ? `<div class="offer"><p><b>Choose a skill.</b></p><div class="row">${p.offer.map(k => b('learn', C.SKILLS[k][0], C.SKILLS[k][1], { v: p.id + ',' + k })).join('')}</div></div>` : ''}
          ${p.away ? '' : open === 'r' + p.id ? `<p>${esc(p.name)} leaves the cockpit for good and takes a post aboard.${(o => o ? ` They teach ${esc(o.name)} a skill first.` : '')(C.heir(c, p))}</p><div class="row wrap">${Object.entries(C.POSTS).filter(([k]) => !staffed(k)).map(([k, t]) => b('retire', t[0], t[1], { v: p.id + ',' + k })).join('')}${b('open', 'Not yet', 'One more sortie', { v: '' })}</div>` : open === p.id ? `<p>Changing habit wipes out whatever rivals have learned about this pilot.</p><div class="row wrap">${Object.entries(R.HABITS).filter(([k]) => k !== p.habit).map(([k, t]) => watchBtn('habit', t.name, t.text, { v: p.id + ',' + k })).join('')}</div>` : `<div class="row">${C.rank(p) < 2 ? watchBtn('train', 'Train', '1 watch', { v: p.id }) : ''}${b('open', 'Change habit', '1 watch', { v: p.id, off: !c.watch })}${C.canRetire(c, p) && c.staff.length < 5 ? b('open', 'Retire', 'Take a post aboard', { v: 'r' + p.id }) : ''}</div>`}</div></article>`; }).join('')}</section>`;
    },
    bay() {
      return `<section><h1>Bay</h1><p>Every night the crew patches ${staffed('mechanic') ? 2 : 1} HP on each part that still works. Lost parts and wrecks need a proper repair.</p>${c.husks.map(h => { const n = C.repairCost(c, h), ok = C.works(h), p = C.pilotOf(c, h);
        return `<article>${face(h)}<div class="who"><div class="split"><div><h2>${esc(h.nick || N(h))}</h2><p>${h.nick ? N(h) + ', ' + low(R.HUSKS[h.type].role) : R.HUSKS[h.type].role}. ${ok ? '' : '<b class="hot">Wrecked.</b> '}${h.mod ? C.MODS[h.mod][0] + '. ' : ''}${h.wear ? `Worn: frame −${h.wear}. ` : ''}${plural(h.sorties, 'sortie')}.</p>${h.kills ? `<div class="marks" role="img" aria-label="${plural(h.kills, 'kill')}">${'<i></i>'.repeat(Math.min(h.kills, 20))}</div>` : ''}</div>${bodyMap({ type: h.type, hp: h.hp, max: C.huskMax(c, h) })}</div>
          ${h.quirk ? `<ul><li class="sigm"><b>${C.QUIRKS[h.quirk][0]}</b> ${C.QUIRKS[h.quirk][1]}</li></ul>` : ''}
          <label>Name <input data-name="${h.id}" maxlength="18" value="${esc(h.nick || '')}" placeholder="${N(h)}" autocomplete="off" enterkeyhint="done"></label>
          <label>Pilot <select data-seat="${h.id}"><option value="">Nobody</option>${C.alivePilots(c).map(z => `<option value="${z.id}" ${z === p ? 'selected' : ''}>${esc(z.name)}${C.shaken(z) ? ' (shaken)' : ''}</option>`).join('')}</select></label>
          ${open === h.id ? `<p>One refit at a time. Each costs 4 salvage and a watch.</p><div class="row wrap">${Object.entries(C.MODS).filter(([k]) => C.canFit(h, k)).map(([k, t]) => watchBtn('refit', t[0], t[1], { v: h.id + ',' + k, off: c.salvage < 4 })).join('')}</div>` : `<div class="row">${n ? watchBtn('repair', ok ? 'Repair' : 'Rebuild', `1 watch, ${n} salvage`, { v: h.id, c: 'go', off: c.salvage < n }) : ''}${ok ? b('open', 'Refit', '1 watch, 4 salvage', { v: h.id, off: !c.watch || c.salvage < 4 }) : ''}${ok && open !== 'x' + h.id ? '' : b('scrap', 'Scrap it', '+3 salvage', { v: h.id, off: c.husks.length < 2 })}</div>`}</div></article>`; }).join('')}</section>`;
    },
    hold() {
      return `<section><h1>Hold</h1><label>Company <input data-company maxlength="32" value="${esc(c.name)}" autocomplete="off" enterkeyhint="done"></label><p>${c.fuel} fuel and ${c.salvage} salvage. ${staffed('quartermaster') ? 'The quartermaster keeps everyone fed.' : C.alivePilots(c).length > 5 ? `A crew of ${C.alivePilots(c).length} eats ${C.alivePilots(c).length - 5} salvage a night.` : 'A crew of up to 5 feeds itself.'}</p>
        <h2>Brig</h2>${c.brig.length ? c.brig.map(e => `<article>${face(e)}<div class="who"><h2>${esc(e.name)}</h2><p>${F(e.foe)}.${e.was ? ' They hunted you once.' : ''}</p><div class="row wrap">${b('ransom2', 'Ransom', `+${5 + (e.was ? 3 : 0)} salvage`, { v: e.id })}${watchBtn('recruit', 'Recruit', !e.held ? 'Ask after a night in the brig' : c.pilots.length >= C.CREW_MAX ? 'No bunk free' : '1 watch', { v: e.id, off: !e.held || c.pilots.length >= C.CREW_MAX })}${b('release', 'Let them go', 'Calls off their hunters', { v: e.id })}</div></div></article>`).join('') : '<p>Empty.</p>'}
        <h2>Remembered</h2>${c.graves.length ? `<ul class="graves">${c.graves.map(g => `<li><b>${esc(g.name)}</b>, ${g.rank}. ${plural(g.sorties, 'sortie')}. ${g.lost ? `Last seen near ${g.at}, day ${g.day}.` : `Fell at ${g.at}, day ${g.day}.`}${g.rest ? ' Laid to rest.' : g.echo ? ' Heard with the Choir since.' : ''}</li>`).join('')}</ul>` : '<p>Nobody yet.</p>'}
        <h2>Log</h2>${book(c.log)}
        ${open === 'fold' ? `<p>Close the book on ${esc(c.name)}? The company ends here, with its log kept on the main menu. ${c.staff.length ? 'One of its crew will sign on with your next company.' : 'With no retired Aces aboard, nobody will follow you to the next company.'}</p><div class="row">${b('open', 'Sail on', '', { v: '', c: 'go' })}${b('fold', 'Retire the company')}</div>`
          : `<div class="row">${b('quit', 'Main menu', 'Your company is saved')}${b('open', 'Retire the company', C.canFold(c) ? 'Close the book' : 'After your first tide', { v: 'fold', off: !C.canFold(c) })}</div>`}</section>`;
    },
    hunters() {
      return `<section><h1>Hunting you</h1><p>These people got away, and they remember. Moving and fighting leave a trail. Let one close all the way in and they choose the ground.</p>${C.rivals(c).map(e => { const v = e.rival, knows = v.knows.map(k => c.pilots.find(p => p.id === k)).filter(Boolean);
        return `<article>${face(e)}<div class="who"><h2>${esc(e.name)}</h2><p>${e.echo ? `The Choir, in ${e.type === 'antiphon' ? 'an' : 'a'} ${N(e)}. It follows gunfire, not prints: a day without a fight keeps it no closer.` : `${F(e.foe)}, drives a ${N(e)}. Met ${v.met === 1 ? 'once' : v.met + ' times'}.`}${v.sated ? ' Lying low after beating you.' : ''}</p><div class="trail">${C.STAGES.map((t, i) => `<span class="${i <= C.stage(e) ? 'on' : ''}">${t}</span>`).join('')}</div><p>${esc(v.why)}</p>
          <ul>${e.habit ? `<li class="scar"><b>${R.HABITS[e.habit].name}</b> ${R.HABITS[e.habit].text}</li>` : ''}${v.target && c.pilots.some(p => p.id === v.target) ? `<li class="scar"><b>Grudge</b> Better odds against ${esc(c.pilots.find(p => p.id === v.target).name)}.</li>` : ''}${knows.map(p => `<li class="scar"><b>Has studied ${esc(p.name)}</b> ${R.HABITS[p.habit].name} does nothing against them.</li>`).join('')}${v.scar ? `<li><b>Weak ${low(R.PART_NAME[v.scar])}</b> 2 HP less since last time.</li>` : ''}${v.level ? `<li><b>Hardened</b> Frame +${v.level} HP.</li>` : ''}</ul>
          <div class="row">${b('trap', 'Set a trap', C.stage(e) ? '1 watch, 1 fuel. You move first' : 'They must be tailing you first', { v: e.id, off: !C.canTrap(c, e) })}</div></div></article>`; }).join('') || '<p>Nobody is on your trail.</p>'}<div class="row">${watchBtn('cover', 'Cover tracks', '1 watch', { off: !C.tracked(c).length })}</div></section>`;
    },
    muster() {
      const q = c.contact, ok = C.ready(c), lead = C.people(c).find(e => e.id === q.crew[0].id), seen = q.k !== 'ambush' && !q.first; picks = picks.filter(id => ok.some(h => h.id === id));
      const n = Math.max(2, Math.min(q.crew.length, picks.length + 1));
      const head = { signal: ['Contact', `${F(q.foe)} is holding ${C.place(c, q.x, q.y).name}.`], ambush: ['Ambush', `${esc(lead?.name || 'Your hunter')} has run you down. You fight with whatever is ready.`], trap: ['The trap is set', `${esc(lead?.name || 'Your hunter')} followed your ${lead?.echo ? 'gunfire' : 'prints'} right to you.`], tide: ['Landfall', `The sea is back. ${F(q.foe)} wants the same high ground, and there is not room for both of you.`] }[q.k];
      return `<section class="muster"><h1>${head[0]}</h1><p>${head[1]} ${q.foe === 'choir' ? 'Hollows go by sound: guns draw them, blades do not. ' : ''}${q.first ? '<b>They move first.</b>' : 'You move first.'}</p><div class="line">${seen ? q.crew.slice(0, n).map(u => `<span>${face(u)}<small>${esc(u.pilot.split(' ').slice(-2, -1)[0] || u.pilot)}</small></span>`).join('') : `<p>${n} or so machines. You will know them when you see them.</p>`}</div>
        <h2>Who goes</h2><p>${picks.length} of 4 chosen. A smaller squad draws a smaller fight.</p>${ok.map(h => { const p = C.pilotOf(c, h), on = picks.includes(h.id); return `<button class="pickh ${on ? 'on' : ''}" data-c="toggle" data-v="${h.id}" aria-pressed="${on}">${face(h)}<span><b>${esc(p.name)}</b>${esc(h.nick || N(h))}${C.shaken(p) ? ', <b class="hot">shaken</b>' : ''}</span>${bodyMap({ type: h.type, hp: h.hp, max: C.huskMax(c, h) })}</button>`; }).join('') || '<p>Nothing in the bay can fight.</p>'}
        <div class="row foot">${q.k === 'signal' && !q.first ? b('backoff', 'Leave them to it') : ''}${ok.length ? b('deploy', 'Deploy', '', { c: 'go', off: !picks.length }) : b('overrun', 'Cut and run', 'Lose half your salvage', { c: 'go' })}</div></section>`;
    },
  };
  function show(top) {
    if (c.contact) view = 'muster'; else if (view === 'muster') view = 'home';
    snd.ambient('tender'); const y = root.scrollTop; root.hidden = false; document.body.classList.add('camping');
    root.innerHTML = `${bar()}${note ? `<p class="said" role="status">${esc(note)}</p>` : ''}${$('modal').hidden ? coach.pick(cues()) : ''}<div class="view ${view}">${screens[view]()}</div>${c.contact ? '' : tabs()}`;
    const nudge = { bridge: '.d1', leave: '.ctabs [data-v=home]', night: '[data-c=end]', hunted: '.hunt', skill: '.d2', hurt: '.d3' }[coach.now]; if (nudge) root.querySelector(nudge)?.classList.add('nudge');
    root.scrollTop = top ? 0 : y; if (view === 'home') cutaway(root.querySelector('#cut')); save();
  }
  // A guided first few days: each line shows once, when it first matters.
  function cues() {
    const home = view === 'home', here = C.signalsHere(c), sel = at && c.signals.find(q => q.x === at.x && q.y === at.y), hurt = c.husks.some(h => C.repairCost(c, h) > 1);
    return [
      ['muster', c.contact, 'Pick who fights. A <b>smaller squad draws a smaller fight</b>, and anyone left behind stays rested.'],
      ['hunted', home && C.rivals(c).length, '<b>Someone who got away is coming after you.</b> Tap their name to see what they know and how close they are.'],
      ['skill', home && c.pilots.some(p => p.offer), 'A pilot has earned a skill. Choose it in the <b>Bunks</b>.'],
      ['bridge', home && c.watch, 'You have <b>3 watches</b> a day, and most jobs take one. Tap the <b>Bridge</b> to see what is out there.'],
      ['hurt', home && hurt && c.watch, 'Small dents mend overnight. Lost parts do not: repair those in the <b>Bay</b>.'],
      ['night', home && !c.watch, 'Out of watches. <b>End the day</b>, and everyone else gets their turn.'],
      ['leave', view === 'chart' && !c.watch, 'Out of watches for today. Go back to the <b>Tender</b> to end the day.'],
      ['answer', view === 'chart' && here.length && at && at.x === c.x && at.y === c.y, here[0]?.kind === 'cache' ? 'Nobody guards a cache. <b>Dig it up</b> for salvage and fuel.' : 'You are on top of it. <b>Scout first</b> and your squad gets the first move.'],
      ['travel', view === 'chart' && sel && !here.includes(sel), 'Tap a dashed square next to the Tender, then <b>Move here</b>. Each move costs a watch and a fuel.'],
      ['chart', view === 'chart' && c.signals.length, 'Badges are signals, with the days each has left. <b>Tap one</b> to read it. You cannot reach them all.'],
      ['bunks', view === 'crew', '<b>Strain</b> builds with every fight and fades with rest. At 7 a pilot is shaken and shoots worse.'],
      ['bay', view === 'bay', 'Any pilot can drive any HUSK. Swapping seats is free.'],
    ];
  }
  const done = t => { if (t) note = t; show(); };
  const pickAll = () => { picks = C.ready(c).sort((a, z) => C.shaken(C.pilotOf(c, a)) - C.shaken(C.pilotOf(c, z)) || z.hp.f - a.hp.f).slice(0, 4).map(h => h.id); };
  const pair = v => v.split(',');
  const DO = {
    view: v => { view = v; at = null; open = null; note = ''; show(true); }, sec: v => { const [x, y] = pair(v).map(Number); at = { x, y }; note = ''; show(); }, open: v => { open = v; show(); },
    go: () => { const t = C.travel(c, at.x, at.y); done(t); }, scout: () => done(C.scout(c)), cover: () => done(C.cover(c)), rest: () => done(C.rest(c)), answer: v => { const t = C.answer(c, v); if (c.contact) pickAll(); note = ''; show(); if (!c.contact) done(t); else root.scrollTop = 0; },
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
    if (id) { C.christen(c, id, e.target.value); const m = c.husks.find(z => z.id === id); e.target.value = m.nick || ''; e.target.closest('article').querySelector('h2').textContent = m.nick || N(m); return save(); }
    if ('company' in e.target.dataset) { C.rename(c, e.target.value); e.target.value = c.name; return save(); }
     const h = e.target.dataset.seat; if (!h) return; note = ''; if (e.target.value) done(C.assign(c, h, e.target.value)); else { c.husks.find(z => z.id === h).pilot = null; show(); } });
  const CUE = { go: 'move', repair: 'work', refit: 'work', scrap: 'work', buy: 'coin', ransom: 'coin', ransom2: 'coin', learn: 'aboard', sign: 'aboard', retire: 'aboard', recruit: 'aboard', deploy: 'confirm', answer: 'confirm', trap: 'hunted', view: 'paper', page: 'paper', sec: 'tap', toggle: 'tap' };
  document.addEventListener('click', e => { const t = e.target.closest('[data-c]'); if (t && !t.disabled && t.dataset.c !== 'end') snd.play(CUE[t.dataset.c] || 'tap'); if (t && !t.disabled) DO[t.dataset.c](t.dataset.v); });
  const close = () => { root.hidden = true; root.innerHTML = ''; document.body.classList.remove('camping'); };

  function night() {
    const r = C.endDay(c); if (!r) return; note = ''; view = 'home'; if (c.contact) pickAll(); snd.play(c.contact || r.warn.length ? 'hunted' : 'night');
    show(true); sheet(`<h1>Night ${r.day}</h1>${r.warn.map(w => { const e = C.people(c).find(z => z.id === w.id); return `<div class="file warn">${face(e)}<p><b>${C.STAGES[C.stage(e)]}: ${esc(e.name)}</b><br>${esc(w.t)}</p></div>`; }).join('')}${r.lines.map(l => `<p class="n ${l.k}">${esc(l.t)}</p>`).join('') || (r.warn.length ? '' : '<p>A quiet night. The salt ticks as it cools.</p>')}
      <div class="row">${b('shut', c.contact ? 'To your machines' : `Day ${c.day}`, '', { c: 'go' })}</div>`);
  }
  // The battle is over: write it into the campaign, then tell the story once.
  function after(s) {
    c ||= load(); if (!c?.contact) { drop(); return open_(); } const o = C.settle(c, s), wx = o.tide && C.TIDES[c.wx]; drop(); save(); view = 'home'; show(true);
    const head = o.over === 'held' ? 'The salt is yours' : o.over === 'left' ? 'You broke contact' : 'The squad is lost';
    sheet(`<h1>${head}</h1>${o.won.map(t => `<p class="n good">${esc(t)}</p>`).join('')}<h2>Your pilots</h2>${o.crew.map(p => `<p class="n ${p.dead || p.held ? 'bad' : ''}"><b>${esc(p.name)}</b> ${p.dead ? 'is dead' : p.held ? 'was captured' : 'came back'}${p.text ? `: ${esc(p.text)}` : ''}.</p>`).join('')}
      ${o.foes.length ? `<h2>Theirs</h2>${o.foes.map(t => `<p class="n">${esc(t)}</p>`).join('')}` : ''}${o.claim?.length ? `<h2>Drag one home?</h2><p>A hull costs 2 of the salvage you just stripped, and needs a rebuild before it fights.</p><div class="row wrap">${o.claim.map(t => b('claim', R.HUSKS[t].name, R.HUSKS[t].role, { v: t })).join('')}</div>` : ''}
      ${wx ? `<h2>Tide ${o.tide}: ${wx[0]}</h2><p>The water draws back off a Pan you do not recognise. ${wx[1]}</p>` : ''}<div class="row">${b('shut', c.contact ? 'Continue' : 'Back to the Tender', '', { c: 'go' })}</div>`);
  }
  const open_ = () => { c = load() || c || C.newCampaign(); view = 'home'; if (c.contact) pickAll(); show(true); };
  // One retired company, start to finish.
  function page(i) {
    const all = past(), e = all[i]; if (!e) return title();
    sheet(`<h1>${esc(e.name)}</h1><p>${plural(e.days, 'day')}, ${plural(e.tides, 'tide')}, ${e.wins} of ${plural(e.fights, 'fight')} won.</p>${e.staff.length ? `<h2>Aces ashore</h2><p>${e.staff.map(z => `${esc(z.name)}, ${low(C.POSTS[z.post][0])}`).join('. ')}.</p>` : ''}<h2>Came home</h2><p>${e.crew.map(z => `${esc(z.name)}, ${z.rank}`).join('. ')}.</p>${e.graves.length ? `<h2>Did not</h2><p>${e.graves.map(esc).join(', ')}.</p>` : ''}<h2>Log</h2>${book(e.log)}
      <div class="row">${all[i + 1] ? b('page', 'Earlier company', esc(all[i + 1].name), { v: i + 1 }) : ''}${b('menu', 'Main menu', '', { c: 'go' })}</div>`);
  }
  function fresh() {
    c = C.newCampaign(past()[0]); note = ''; drop(); view = 'home'; show(true);
    sheet(`<h1>Day 1</h1><p>This is the Tender: five pilots, five machines and enough fuel for two days. Tips will point the way as you go.</p><ul>${c.staff.length ? `<li><b>${esc(c.staff[0].name)}</b>, of your last company, has signed on as ${low(C.POSTS[c.staff[0].post][0])}.</li>` : ''}<li>The sea returns every ${C.TIDE} days. Be ready to fight for high ground.</li></ul><div class="row">${b('shut', 'Begin', '', { c: 'go' })}</div>`);
  }

  // ---------- the cutaway ----------
  function cutaway(cv) {
    const g = cv.getContext('2d'), P = maps.props.image, box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, seed = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
    const put = (name, x, y, h) => { const p = PROPS[name], w = p[2] * h / p[3]; g.drawImage(P, p[0], p[1], p[2], p[3], x, y - h, w, h); return w; };
    const sky = g.createLinearGradient(0, 0, 0, 700); sky.addColorStop(0, '#24505c'); sky.addColorStop(.55, '#6fa09c'); sky.addColorStop(1, '#e8cf9f'); g.fillStyle = sky; g.fillRect(0, 0, 720, 800);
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
    for (let i = 0; i < 4; i++) { box(210 + i * 46, 122, 40, 34, edge); box(213 + i * 46, 125, 34, 28, '#a9cdc4'); box(213 + i * 46, 143, 34, 10, '#e5d3a8'); } box(440, 128, 62, 49, iron); box(444, 132, 54, 24, '#0f2a2e'); for (const q of c.signals) box(448 + q.x * 9, 135 + q.y * 3, 4, 4, '#ff8a3a'); box(448 + c.x * 9, 135 + c.y * 3, 4, 4, '#8ff3ff');
    // people: one small figure each, sagging as strain builds
    const dude = (p, x, y, pose) => { const suit = ['#c2452b', '#6f7a45', '#3e6a8a', '#c98a1e', '#7a4a6a', '#4d7f6d', '#8a6a4a', '#5a6470'][+p.id.slice(1) % 8], skin = ['#e3b58f', '#b97f55', '#8a5a3b', '#5f3d29'][Math.floor(seed(+p.id.slice(1)) * 4)], hair = ['#1f1a18', '#5a3a22', '#a8743a', '#cfc6b2'][Math.floor(seed(+p.id.slice(1) + 9) * 4)], u = 4;
      if (pose === 'bed') { box(x + 4, y - 4 * u, 4 * u, 3 * u, skin); box(x + 4, y - 4 * u, 2 * u, 3 * u, hair); box(x + 5 * u, y - 4 * u, 13 * u, 4 * u, suit); return; }
      const sag = C.shaken(p) ? u : 0, legs = pose === 'sit' ? 2 : 4; box(x, y - legs * u, 2 * u, legs * u, '#2b3136'); box(x + 3 * u, y - legs * u, 2 * u, legs * u, '#2b3136'); if (pose === 'sit') box(x + 3 * u, y - 2 * u, 4 * u, 2 * u, '#2b3136');
      const t = y - legs * u; box(x - u / 2, t - 5 * u, 6 * u, 5 * u, suit); box(x - u / 2, t - 5 * u, 6 * u, u, '#f0d9a8'); box(x + u / 2 + sag, t - 9 * u + sag, 4 * u, 4 * u, skin); box(x + u / 2 + sag, t - 9.5 * u + sag, 4 * u, 1.5 * u, hair); };
    const crew = C.alivePilots(c); if (crew[0]) dude(crew[0], 402, 177, 'stand');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 108 + i * 84, y = 278 + j * 48, p = crew[1 + i * 2 + j]; box(x, y, 74, 7, '#2b3136'); box(x, y - 4, 74, 5, '#b9ae95'); box(x, y - 34, 4, 48, '#2b3136'); if (p && (C.shaken(p) || p.strain > 3 && j)) dude(p, x + 4, y - 4, 'bed'); }
    let sx = 462; for (const [i, p] of crew.entries()) if (i && !(C.shaken(p) || (p.strain > 3 && i % 2 === 0))) { dude(p, sx, 333, seed(i + c.day) < .5 ? 'sit' : 'stand'); sx += 36; if (sx > (c.staff.length ? 540 : 600)) break; }
    // retired Aces, each at their post
    const SPOT = { lookout: [236, 68], instructor: [560, 333], medic: [600, 333], mechanic: [650, 533], quartermaster: [330, 657] }; for (const e of c.staff) dude({ id: e.id, strain: 0 }, ...SPOT[e.post], 'stand');
    // bay: the actual machines
    const step = Math.min(108, 620 / Math.max(1, c.husks.length)); c.husks.forEach((h, i) => { const im = maps[R.HUSKS[h.type].sheet].image, k = .56, x = 52 + i * step, ok = C.works(h); g.save(); if (!ok) g.filter = 'grayscale(1) brightness(.55)'; g.drawImage(im, 0, R.HUSKS[h.type].row * 296, 256, 296, x - 18, 536 - 292 * k, 256 * k, 296 * k); g.restore();
      if (C.repairCost(c, h)) { box(x + 34, 384, 10, 10, ok ? '#eda628' : '#e0452c'); box(x + 34, 384, 10, 2, '#fff3d0'); } });
    // hold: stores you can count
    let hx = 56; for (let i = 0; i < Math.min(6, Math.ceil(c.salvage / 4)); i++) hx += put(i % 3 === 2 ? 'boulders' : 'crates', hx, 660, 62) - 6; hx = 640; for (let i = 0; i < Math.min(4, Math.ceil(c.fuel / 3)); i++) { hx -= 58; put('barrels', hx, 660, 60); }
    if (c.brig.length) { const x = 420; box(x, 580, 10 + 40 * c.brig.length, 77, '#1b2226'); c.brig.forEach((e, i) => dude({ id: 'p' + (i + 3), strain: 0 }, x + 12 + i * 40, 656, 'sit')); for (let i = 0; i <= 10 + 40 * c.brig.length; i += 12) box(x + i, 580, 4, 77, '#7d8a8c'); }
  }
  return { past, page, open: open_, fresh, after, saved: load, get c() { return c; }, show };
}
