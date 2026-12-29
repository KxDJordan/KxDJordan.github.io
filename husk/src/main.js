import * as R from './rules.js';
import { pickUnit, plan, perform } from './ai.js';
import { Board, loadTextures } from './board.js';
import { mix, paint as coat } from './paint.js';
import { Tender } from './tender.js';
import { Sound } from './sound.js';
import { Coach } from './coach.js';
import { COAT, DAY, HALF, LEVELS, COUNT, SUITS, GEAR, BASIC, BUILD, HOUSE, POSTS, UPGRADES, RACK, SQUAD } from './camp.js';
import { poster } from './poster.js';
import { known } from './people.js';
import { chatter, recall } from './radio.js';
import { esc, ART as SHEETS, HUE, DEEP, I, btn, mug, mech, field, weaponIcon, reach, spec, weigh, CLS, ARM, GOAL, SKY, verdict } from './ui.js';

const $ = id => document.getElementById(id), KEY = 'husk-battle', ART = { ...SHEETS, fx: 'assets/fx.webp', props: 'assets/props.webp', ground: 'assets/ground.webp' };
const set = (() => { try { return { sound: true, fast: false, cine: true, fx: true, ...JSON.parse(localStorage.getItem('husk-set')) }; } catch { return { sound: true, fast: false, cine: true, fx: true }; } })(), keep = () => { try { localStorage.setItem('husk-set', JSON.stringify(set)); } catch {} };
const snd = Sound(set), coach = Coach(set, keep); let hurry = false;
const pace = () => { b.rate = (set.fast ? 2 : 1) * (hurry ? 4 : 1) * (s?.side ? 1.4 : 1); }, wait = async ms => { for (; ms > 0; ms -= 40 * b.rate) await new Promise(r => setTimeout(r, Math.min(40, ms / b.rate))); };      // checked often, so a tap hurries a wait already running
let s, b, camp, busy = false, game = 0;
const ui = { sel: null, mode: 'move', wi: 0, aim: null, pend: null, look: null };
const H = u => u.guns ? { ...R.HUSKS[u.type], weapons: u.guns } : R.HUSKS[u.type], first = n => n.split(' ').find(w => !w.endsWith('.'));
const F = () => R.FOES[s.foe], foeOf = u => u.foe || s.foe, foeAt = k => k === 1 ? s.foe : k === 2 ? 'choir' : foeOf(s.units.find(u => u.side === k) || {}), hollows = () => F().hollow || s.units.some(u => u.side === 2 && u.st === 'field'), ears = () => hollows() || (s.noise && !s.noise.heard);
const TINT = { tidewall: { ring: 'rgba(24,104,120,.9)', arrow: '#3fa9b9', watch: 'rgba(31,120,140,.26)' }, marrow: { ring: 'rgba(24,27,30,.95)', arrow: '#d5d9dc', watch: 'rgba(30,32,36,.32)' }, cordite: { ring: 'rgba(104,16,26,.95)', arrow: '#ffd23e', watch: 'rgba(120,20,34,.28)' }, lodestar: { ring: 'rgba(28,24,18,.95)', arrow: '#f0c65a', watch: 'rgba(60,46,14,.32)' }, choir: { ring: 'rgba(74,34,116,.95)', arrow: '#c79bff', watch: 'rgba(90,40,140,.28)' } };
const save = () => { try { s.over && !s.camp ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, JSON.stringify({ ...s, cast: R.CAST })); } catch {} };
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) d.high ??= R.ELEV.map(r => [...r]); if (d && d.cast !== R.CAST) R.recast(d, d.cast); return d?.v === 3 && (!d.over || d.camp) ? d : null; } catch { return null; } };

// ---------- drawing helpers ----------
const partsOf = u => u.drone ? ['f'] : R.PARTS;
const SHORT = { f: 'Frame', la: 'Arm', ra: 'Arm', ll: 'Leg', rl: 'Leg' };
const bodyMap = (u, pick) => `<div class="body ${pick ? 'pick' : ''} ${u.drone ? 'solo' : ''}" ${pick ? 'role="group" aria-label="Aim for a part"' : ''}>` + partsOf(u).map(p => {
  const hp = u.hp[p], mx = R.maxHp(u)[p], c = hp === 0 ? 'gone' : hp <= mx * .4 ? 'bad' : hp < mx ? 'hurt' : '', name = R.partName(u, p), ar = hp && u.clad?.[p] || 0, num = (hp || '×') + (ar ? `<em>${ar}</em>` : '');
  return pick ? `<button class="${p} ${c}" data-do="aim" data-v="${p}" aria-pressed="${ui.aim === p}" aria-label="${name}, ${hp ? `${hp} HP${ar ? `, plate worth ${ar}` : ''}` : 'gone'}" ${hp && pick !== 'no' ? '' : 'disabled'}><small>${H(u).shield === p ? 'Shield' : SHORT[p]}</small><span>${num}</span></button>`
    : `<span class="${p} ${c}" title="${name}${ar ? `, plate worth ${ar}` : ''}"><span>${num}</span></span>`;
}).join('') + '</div>';
const apOf = u => s.active === u.id ? u.ap : R.maxAp(u);

const bayLine = v => { const d = R.DRONES[H(v).bay]; return d ? `<li>${I('drone')}<div><b>${d.name}, ${d.role.toLowerCase()}</b><span>${v.sent ? 'Already sent out.' : 'Not sent out yet. Costs 1 AP, once a battle.'}</span></div></li>` : ''; };
function panel() {
  const p = $('panel'), u = ui.sel && R.unit(s, ui.sel);
  if (s.over) p.innerHTML = `<div class="row">${btn('report', 'Read the debrief', '', { c: 'go' })}</div>`;
  else if (ui.look) { const v = R.unit(s, ui.look); p.innerHTML = `<div class="look" style="--f:${HUE[foeOf(v)]};--d:${DEEP[foeOf(v)]}">${card(v)}<div class="guns n${H(v).weapons.length}">${H(v).weapons.map((w, i) => gunCard(v, w, i, false, 'div')).join('')}</div><ul class="arms">${v.drone ? `<li>${I('drone')}<div><b>${v.type === 'chandler' ? 'Patches armour. ' : ''}${s.units.some(z => z.id === v.link) ? `Sent out by ${first(R.unit(s, v.link).pilot)}` : 'Drone'}</b><span>${v.type === 'chandler' ? 'Restores 2 HP to a damaged part next to it. ' : ''}Bring down ${first(R.unit(s, v.link).pilot)} and it stops working.</span></div></li>` : bayLine(v)}${R.BIG[v.type] ? `<li>${I('aim')}<div><b>${R.BIG[v.type].name}</b><span>Marks its tiles a round early, then hits ${R.BIG[v.type].text}. ${R.BIG[v.type].dmg} damage.</span></div></li>` : ''}</ul>${v.big ? `<p class="soon hot"><b>${R.BIG[v.type].name} lands as round ${v.big.at} ends.</b> Stop it by taking ${R.BIG[v.type].parts.length > 1 ? 'either arm' : `the ${R.PART_NAME[R.BIG[v.type].parts[0]].toLowerCase()}`}, shocking it, or shoving it off its tile.</p>` : ''}${last(v)}<div class="row">${shots(v)}${btn('back', 'Close', '', { i: 'back' })}</div></div>`; }
  else if (s.side) { const v = s.active && R.unit(s, s.active); p.innerHTML = `<div class="acting" style="--f:${HUE[v ? foeOf(v) : s.foe]};--d:${DEEP[v ? foeOf(v) : s.foe]}">${v ? mug(v, 'out') : ''}<div><b>${v ? v.pilot : F().name}</b><p>${s.withdraw && !v?.hunter ? F().out + '.' : v?.big ? `Holding steady: ${R.BIG[v.type].name.toLowerCase()} next` : v ? `${H(v).name}, ${H(v).role.toLowerCase()}` : 'Choosing a machine'}</p></div><span>${I('fast')}Tap the board to hurry</span></div>`; }
  else if (!u) p.innerHTML = `<p class="tip">Choose a pilot to activate.</p><div class="squad ${(n => n === 5 ? 'five' : n === 6 ? 'many six' : n > 6 ? 'many' : '')(squad().length)}">${squad().map(v => { const gone = v.st !== 'field';
    return `<button data-do="pick" data-v="${v.id}" style="--f:${field(v)}" ${v.acted || gone ? 'disabled' : ''}>${mug(v, `out ${v.st === 'down' || v.st === 'hauled' ? 'gone' : ''}`)}${v.drone ? '' : mech(v.type, 2)}<b>${first(v.pilot)}</b><small>${v.st === 'down' ? 'Down' : v.st === 'hauled' ? 'Hauled off' : v.st === 'out' ? 'Extracted' : R.danger(s, v) ? '<em class="hot">In danger</em>' : !v.acted && R.canStand(s, v) ? '<em class="hot">Last stand</em>' : v.acted ? v.drone && v.fresh ? 'Unfolding' : 'Done' : v.drone ? 'Drone' : H(v).name}</small>${gone ? '' : small(v)}</button>`; }).join('')}</div>${R.canCall(s) ? `<div class="row callrow">${btn('call', `Call ${first(s.help.pilot)}`, `Here in 2 rounds${s.camp ? ', 1 fuel' : ''}`, { i: 'plus' })}</div>` : ''}`;
  else p.innerHTML = ui.pend?.k === 'unit' ? duel(u, R.unit(s, ui.pend.id)) : ui.pend ? card(u) + preview(u) : crewbar(u) + card(u) + actions(u);
  if (camp && $('modal').hidden && $('camp').hidden && !s.over && !ui.look && !s.side && !busy) { const t = coach.pick(cues(u)); if (t) { p.querySelector('.tip')?.remove(); p.insertAdjacentHTML('afterbegin', t); } }
  requestAnimationFrame(pad);
}
// Your side, each drone next to whoever sent it.
const squad = () => s.units.filter(v => !v.side && !v.drone).flatMap(v => [v, ...s.units.filter(d => d.link === v.id && d.st === 'field')]);
// The rest of the squad along the top, so changing your mind is one tap.
const crewbar = u => `<nav class="crewbar" aria-label="Your squad">${squad().filter(v => v.st === 'field').map(v => `<button data-do="pick" data-v="${v.id}" class="${v.drone ? 'd' : ''} ${v.acted ? 'done' : ''}" aria-pressed="${v === u}" aria-label="${first(v.pilot)}${v.acted ? ', done' : ''}${R.danger(s, v) ? ', in danger' : ''}${!v.acted && R.canStand(s, v) ? ', last stand ready' : ''}" ${v.acted || (s.active && s.active !== v.id) ? 'disabled' : ''}>${mug(v)}${!v.acted && R.canStand(s, v) ? `<i class="flame">${I('burn')}</i>` : R.danger(s, v) ? '<i class="hotdot"></i>' : ''}<i class="mini" style="--k:${partsOf(v).reduce((n, p) => n + v.hp[p], 0) / partsOf(v).reduce((n, p) => n + R.maxHp(v)[p], 0) * 100}%"></i></button>`).join('')}</nav>`;
// Looking at an enemy you could hit right now: one tap from here to the odds.
const shots = v => { const u = ui.sel && R.unit(s, ui.sel); return !u || !v.side || u.acted || (s.active === u.id && u.attacked) ? '' : H(u).weapons.map((w, i) => R.weaponOk(u, w) && apOf(u) >= w.ap && !R.blocked(s, u, w, v) ? btn('hit', w.name, `${w.ap} AP`, { v: i, i: weaponIcon(w), c: 'warm' }) : '').join(''); };
// What a new player needs to hear, most pressing first.
function cues(u) {
  const q = ui.pend, ap = u && apOf(u), mine = u && s.active === u.id, free = mine && !u.attacked, foot = s.pilots.find(p => !p.side && p.st === 'field');
  const reach = u && H(u).weapons.some(w => ap >= w.ap && foes().some(f => !R.blocked(s, u, w, f)));
  return [
    ['drone', !u && s.units.some(v => v.drone && v.side && v.st === 'field'), 'That is a <b>drone</b>. It is weak, but it stops for good if the machine that sent it out goes down. Tap it to see whose it is.'],
    ['launch', u && !q && R.canDeploy(s, u), u && H(u).bay && `This machine carries a drone. <b>Send it out</b> for 1 AP. It acts from next round, and you move it like any other machine.`],
    ['pick', !u, 'You move one HUSK, then they move one. <b>Pick a pilot</b> to start.'],
    ['sky-' + s.sky, s.sky && !u, s.sky && `<b>${R.SKIES[s.sky][0]}.</b> ${R.SKIES[s.sky][1]}${s.sky === 'night' && F().hollow ? ' Hollows do not need the light.' : ''}`],
    ['big', !u && s.units.some(v => v.big && v.st === 'field'), '<b>Hatched red tiles are about to be hit.</b> It lands as the next round ends, so move off them, or stop the machine lining it up: take the arm it needs.'],
    ['stand', u && !q && R.canStand(s, u), u && R.canStand(s, u) ? `<b>${first(u.pilot)} is nearly finished.</b> The red button is their last stand. It costs nothing now, works once a battle, and leaves them 1 AP short next turn.` : ''],
    ['din', !u && s.noise && !s.noise.heard && s.noise.n > 0, '<b>A Choir patrol is near.</b> Guns, blasts and falling towers fill the noise bar, yours most of all. Blades are quiet. When it fills, they come, and they attack everyone.'],
    ['walk', !u && R.due(s).some(w => w.k === 'choir'), 'The Choir is nobody\u2019s friend. <b>Let them find the enemy first</b>: they go for whoever is loudest.'],
    ['due', !u && R.due(s).some(w => w.k === 'backup' || w.k === 'hunter'), '<b>Finish this fast or get out.</b> You are not meant to beat what is coming. Your own edge is marked: any HUSK there can leave for 1 AP.'],
    ['goal-' + s.goal?.k, s.goal && !u, s.goal && `<b>${R.GOALS[s.goal.k][0]}.</b> ${R.GOALS[s.goal.k][1]}`],
    ['face', q?.k === 'move', 'The arrows are <b>facings</b>. Tap one, then Move. You can only attack what is in front of you, and hits from behind land more easily.'],
    ['zone', u && !q && ui.mode === 'move' && s.units.some(o => o.side && R.zone(s, o).length && R.dist(o, u) < 8), 'Red outlines are ground an enemy blade <b>controls</b>. A move stops when it enters one, and leaving gives them a free strike. Their back is open.'],
    ['hold', !u && s.units.some(o => !o.side && R.zone(s, o).length), 'Your melee machines <b>control the outlined tiles</b>. Stand next to a gunner to pin it: if it walks away, you strike for free.'],
    ['odds', q?.k === 'unit', 'The bar shows your chances on each die. <b>Tap a part</b> of the target to aim at it for 1 AP more: legs slow them, arms disarm them.'],
    ['tower', q?.k === 'topple', 'It falls <b>away from you</b>. Anyone underneath takes two hits.'],
    ['foot', foot && !foot.cage, `<b>${foot && first(foot.name)} is on foot.</b> Stop next to them and tap Rescue before the enemy gets there.`],
    ['move', u && !q && ui.mode === 'move' && !mine, 'Tap a coloured tile to move. <b>Gold costs 1 AP, orange 2, red 3.</b> Attacks need AP too, so save some.'],
    ['loud', u && hollows() && ui.mode === 'weapon', 'The Choir goes by sound. <b>Guns are loud</b> and draw all of them. Blades are quiet.'],
    ['weapon', ui.mode === 'weapon' && !q, 'Shaded tiles are in reach. Tap a <b>red enemy</b>, or a <b>gold tower</b> to knock it over.'],
    ['attack', free && !q && reach && ui.mode === 'move', 'You have a target. <b>Pick a weapon.</b> Each HUSK attacks once per turn.'],
    ['watch', free && !q && !reach && ap > 0, 'No target? <b>Overwatch</b> shoots the first enemy to cross your front.'],
    ['ill', u && !q && R.ails(u).length, u && R.ails(u).length ? `<b>${first(u.pilot)}'s machine is ${R.STATUS[R.ails(u)[0]][0].toLowerCase()}.</b> ${R.STATUS[R.ails(u)[0]][1]}` : ''],
    ['body', u && !q && s.units.some(v => R.PARTS.some(p => !v.hp[p]) && v.st === 'field'), 'The marker over each HUSK is its body. A <b>red outline</b> is a lost part. Tap any enemy to see what it carries and how far it can move.'],
    ['height', u && !q && ui.mode === 'move' && s.round > 1, 'Pale shelves are <b>higher ground</b>. Shooting down from one improves your odds.'],
  ];
}
// Five little bars, laid out like the marker over the machine.
const small = u => `<i class="frame">${partsOf(u).map(p => `<i class="${p}" style="--k:${u.hp[p] / R.maxHp(u)[p] * 100}%"></i>`).join('')}</i>`;
// Action points as a row of cells. `use`: what the move or attack being weighed up would spend.
const power = (u, use = 0) => { const ap = apOf(u), mx = Math.max(3, ap, R.maxAp(u)); return `<div class="ap" role="img" aria-label="${ap} action points${use ? `, this uses ${use}` : ''}">${Array.from({ length: mx }, (_, i) => `<i class="${i >= ap ? 'o' : i >= ap - use ? 'use' : ''}"></i>`).join('')}<b>${use ? `${ap} → ${ap - use}` : ap} AP</b></div>`; };
const spend = u => { const q = ui.pend; return !q ? 0 : q.k === 'move' ? q.ap : q.k === 'turn' ? R.turnCost(u) ? 1 : 0 : R.attackCost(H(u).weapons[ui.wi], q.k === 'unit' && ui.aim, u); };
// What ails a machine, in place of its habit line while it lasts.
const ailing = u => { const a = R.ails(u); return a.length ? `<p class="ails">${a.map(k => `<span class="x-${k}">${I(k)}<b>${R.STATUS[k][0]}:</b> ${R.STATUS[k][2]}</span>`).join('')}</p>` : ''; };
function card(u) {
  const hab = u.habit && R.HABITS[u.habit];
  return `<div class="head" style="--f:${field(u)}">${mug(u, 'out big')}<div class="t"><h2>${esc(first(u.pilot) === u.pilot || u.side ? u.pilot : first(u.pilot))}${spec(u, u.type, "", u.guns)}</h2><p class="mk">${u.nick ? esc(u.nick) : u.drone ? H(u).role : H(u).name}${weigh(u.type)}, moves ${R.moveOf(u)} per AP</p>${R.huge(u) ? `<p class="mk">${R.plated(u) ? 'Frame takes half damage until an arm or a leg is gone' : 'Opened up: its frame takes full damage'}. ${u.again && !u.acted ? 'One more turn this round.' : 'Two turns a round.'}</p>` : ''}${power(u, spend(u))}</div>${bodyMap(u)}
  ${ailing(u) || (hab ? `<p class="more"><b>${hab.name}:</b> ${hab.text}</p>` : u.drone ? `<p class="more">Sent out by ${first(R.unit(s, u.link)?.pilot || '')}.</p>` : '')}</div>`;
}
// The last stand, in every state it can be in: what it does, and what it is waiting for.
function last(u) {
  const way = R.standOf(u); if (!way || u.drone || u.cart || (u.side && u.mask != null) || R.deaf(s, u)) return '';
  const [name, does, , when] = R.STANDS[way], live = s.active === u.id, late = live && u.attacked && /before you attack/.test(when);
  if (u.stood) return `<p class="laststand used">${I('burn')}<span><b>${name}${live && u.stag ? ', in effect' : ', used'}.</b> ${live && u.stag ? does : 'One last stand a battle.'}</span></p>`;
  if (!u.side && R.canStand(s, u) && !u.acted) return `<button class="laststand ready" data-do="stand">${I('burn')}<span><em>Last stand ready</em><b>${name}</b>${does} <u>${late ? 'Already attacked, so only the AP helps now.' : when}</u><small>Free. Once a battle. 1 AP less next turn.</small></span></button>`;
  if (R.desperate(u)) return `<p class="laststand near">${I('burn')}<span><b>Last stand ready: ${name}.</b> ${R.ill(u, 'shock') ? 'Not while shocked.' : u.side ? `${does} Finish ${first(u.pilot)} before that turn comes.` : 'You can use it next turn.'}</span></p>`;
  return `<button class="laststand" data-do="standinfo" aria-expanded="${!!ui.stand}">${I('burn')}<span><b>Last stand: ${name}</b>${ui.stand ? `${does}${u.side ? '' : ' ' + when}<small>Unlocks when the frame is at ${R.brink(u)} or less. It has ${u.hp.f} now. Free, once a battle, 1 AP less next turn.</small>` : ''}</span>${ui.stand ? '' : `<i>Frame at ${R.brink(u)}</i>`}${I('back', ui.stand ? 'shut' : 'open')}</button>`;
}
// The odds, on one card: who is shooting whom, what helps, what does not, and a body you can tap to aim at.
const WORSE = new Set(['small target', 'on the move', 'long range', 'cover', 'dug in', 'parried', 'slipstream', 'held line', 'shaken', 'suppressed', 'evading', 'bodyguard', 'expects their habit']);
function duel(u, v) {
  const w = H(u).weapons[ui.wi], h = R.toHit(s, u, w, v), side = R.sideHit(v, u), cost = R.attackCost(w, ui.aim, u), o = R.odds(h.need, h.mods), mean = w.dice * o.reduce((n, g) => n + R.gradeDmg(g, w.dmg, h.mods), 0) / 6, steel = R.stopped(v, ui.aim, w.dice * o.filter(g => g !== 'miss').length / 6, w.dmg, w.fx === 'breach'), top = Math.max(0, ...(ui.aim ? [ui.aim] : R.PARTS).map(p => v.hp[p] && v.clad?.[p] || 0));
  const can = R.aims(u, w) && !v.drone, rich = can && apOf(u) >= R.attackCost(w, true, u), chip = (t, c = '') => `<li class="${c}">${t}</li>`, d = R.dist(u, v);
  const chips = [...(h.mods.sure ? [chip('no grazes', 'gain')] : []), ...h.why.map(t => chip(t, WORSE.has(t) ? 'loss' : 'gain')), ...(side === 'left' || side === 'right' ? [chip(`hits their ${side} side`)] : []), ...(H(v).shield && v.hp.la > 0 && side === 'front' && !w.indirect ? [chip('shield guards the frame', 'loss')] : []), ...(top ? [w.fx === 'breach' ? chip(top > 1 ? `breach: ${ui.aim ? 'plate blocks' : 'plates block up to'} ${top - 1}, not ${top}` : `breach ignores the ${ui.aim ? 'plate' : 'plates'}`, 'gain') : chip(ui.aim ? `plate blocks ${top}` : `plates block up to ${top}`, 'loss')] : []), ...(R.plated(v) ? [chip('frame takes half damage', 'loss')] : [])].join('');
  return `<div class="duel" style="--f:${field(u)};--g:${HUE[foeOf(v)]}"><div class="us">${mug(u, 'out')}<p><b>${w.name}</b>${w.melee && d === 1 ? 'Adjacent' : `${d} ${d === 1 ? 'tile' : 'tiles'}`}</p></div><i class="vs">${I(weaponIcon(w))}</i><div class="them"><p><b>${first(v.pilot)}</b>${H(v).name}</p>${mug(v, 'out')}</div></div>
  <div class="shot"><div class="target">${bodyMap(v, rich ? 'yes' : 'no')}<p>${!can ? v.drone ? 'One body, nothing to aim for' : 'This one cannot be aimed' : ui.aim ? `Aimed: ${R.partName(v, ui.aim).toLowerCase()}` : rich ? `Tap a part to aim${R.has(u, 'marksman') ? '' : ', +1 AP'}` : 'No AP to aim'}</p></div>
  <div class="chance">${oddsBar(h.need, h.mods)}<p><b>About ${Math.max(top ? 0 : 1, Math.round(mean - steel))} damage.</b> ${w.dice > 1 ? `${w.dice} dice, each` : 'One die:'} ${dmgText(w.dmg, h).replace(' damage', '')}. ${effect(w)}</p>${chips ? `<ul class="chips">${chips}</ul>` : ''}</div></div>
  <div class="pre"><div class="row foe">${power(u, cost)}${btn('back', 'Back', '', { i: 'back' })}${btn('go', 'Attack', `${cost} AP`, { c: 'go' })}</div></div>`;
}
// One weapon: what it costs, what it does, how far it reaches, and what it leaves behind.
function gunCard(u, w, i, off, as = 'button') {
  const ok = R.weaponOk(u, w), fx = w.area ? 'burn' : w.fx, din = u.side ? '' : ears() ? w.melee ? 'Quiet' : 'Loud' : s.sky === 'night' && !w.melee ? 'Bright' : '';
  return `<${as} class="gun" ${as === 'div' ? 'role="img"' : `data-do="weapon" data-v="${i}" aria-pressed="${ui.mode === 'weapon' && ui.wi === i}" ${off ? 'disabled' : ''}`} aria-label="${w.name}, ${ok ? `${w.ap} AP, ${w.dice > 1 ? `${w.dice} dice, ${w.dmg} damage each` : `${w.dmg} damage`}, ${reach(w)}${fx ? `, ${R.STATUS[fx]?.[0] || ''}` : ''}${din ? ', ' + din : ''}` : 'destroyed'}"><b>${I(weaponIcon(w))}${w.name}</b>${ok ? `<span><i class="cost">${w.ap}${I('AP')}</i><i class="dmg">${w.dice > 1 ? w.dice + '×' : ''}${w.dmg}</i><i>${I(w.melee ? 'near' : 'aim')}${w.min > 1 ? w.min + '–' : ''}${w.max}</i>${fx && R.STATUS[fx] ? `<i class="x-${fx}">${I(fx)}</i>` : ''}${din ? `<em class="${din.toLowerCase()}">${din}</em>` : ''}</span>` : '<span class="hot">Destroyed</span>'}</${as}>`;
}
function actions(u) {
  const ap = apOf(u), at = s.active === u.id && u.attacked, ws = H(u).weapons;
  const ow = ws.findIndex(w => !w.melee && !w.indirect), w = ws[ow];
  const near = R.pilotsNear(s, u)[0], dump = R.dumpNear(s, u), out = !u.drone && u.y === R.exitOf(u) && (R.pressed(s) || (s.active === u.id && u.moved));
  // what this spot or this moment allows, ahead of everything that is always there
  const now = [dump ? btn('plant', 'Set charge', '1 AP', { i: 'bomb', c: 'go', off: ap < 1 }) : near && btn('grab', near.side ? 'Capture' : near.cage === 'bars' ? 'Open cage' : near.cage ? 'Dig out' : 'Rescue', `1 AP, ${first(near.name)}`, { v: near.id, i: 'hand', c: 'go', off: ap < 1 && !R.has(u, 'quickhands') }),
    out && btn('extract', 'Extract', '1 AP, leave', { i: 'out', off: ap < 1 }),
    R.canDeploy(s, u) && btn('launch', `Send ${R.DRONES[H(u).bay].name}`, `1 AP, ${R.DRONES[H(u).bay].role.toLowerCase()}`, { i: 'drone', c: ui.mode === 'launch' ? 'on' : '', off: ap < 1 || !R.berths(s, u).length }),
    ...R.mendable(s, u).slice(0, 2).map(t => btn('mend', `Repair ${first(t.pilot)}`, `1 AP, ${R.partName(t, R.worn(t)).toLowerCase()} +${Math.min(H(u).mends, R.maxHp(t)[R.worn(t)] - t.hp[R.worn(t)])}`, { v: t.id, i: 'repair', c: 'go', off: ap < 1 || at }))].filter(Boolean).join('');
  return `${last(u)}${now ? `<div class="acts onspot">${now}</div>` : ''}<div class="guns n${ws.length} ${at ? 'spent' : ''}">${ws.map((w, i) => gunCard(u, w, i, !R.weaponOk(u, w) || at || ap < w.ap)).join('')}</div>${at ? '<p class="spentnote">Attacked this turn. You can still move.</p>' : ''}
  <div class="acts tools">${ui.mode === 'weapon' || ui.mode === 'launch' ? btn('back', 'Cancel', '', { i: 'back' }) : btn('turn', 'Turn', R.turnCost(u) ? '1 AP' : 'Free', { i: 'turn', off: ap < 1 })}${w ? btn('ow', 'Overwatch', `${w.ap} AP`, { v: ow, i: 'eye', off: !R.weaponOk(u, w) || at || ap < w.ap || R.ill(u, 'shock') }) : ''}${btn('end', 'End turn', s.active === u.id && ap ? `${ap} AP left` : '', { c: 'end', i: 'end' })}</div>`;
}
function preview(u) {
  const q = ui.pend, w = H(u).weapons[ui.wi]; let t, go, bar = '';
  if (q.k === 'move') {
    const me = { ...q.at, loud: s.active === u.id && u.loud, fx: u.fx }, seen = foes().filter(e => R.sight(s, e, me)), hid = foes().length - seen.length;
    t = `<strong>Move ${q.path.length - 1} ${q.path.length === 2 ? 'tile' : 'tiles'} for ${q.ap} AP.</strong> ${seen.length ? `${seen.length} ${seen.length === 1 ? 'enemy' : 'enemies'} will have line of sight` : 'Out of sight'}${hid && seen.length ? `, ${hid} won't` : ''}. ${foes().some(e => e.ow != null) ? 'Watch for overwatch.' : ''}`;
    { const stop = foes().filter(e => R.controls(s, e, q.at)); if (stop.length) t = `<strong>${stop.map(e => first(e.pilot)).join(' and ')} ${stop.length > 1 ? 'control' : 'controls'} this tile.</strong> Leaving it means a free strike at you. ` + t; }
    { const l = R.parting(s, u, q.path[1]); if (l.length) t = `<strong class="hot">${l.map(({ o, wi }) => { const w = H(o).weapons[wi]; return `${first(o.pilot)} strikes as you leave: ${w.name}, ${w.dice > 1 ? w.dice + '×' : ''}${w.dmg} damage.`; }).join(' ')}</strong> ` + t; }
    const up = R.level(s, q.at); if (up) t += ` Level ${up} ground${foes().some(e => R.level(s, e) < up) ? ': better odds against anyone lower' : ''}.`;
    { const hot = R.danger(s, q.at); if (hot) t = `<strong class="hot">${R.BIG[hot.type].name} will land here.</strong> ` + t; }
    t += ' <strong>Tap an arrow tile to choose facing.</strong>'; go = 'Move';
  } else if (q.k === 'turn') { t = `<strong>Turn in place ${R.turnCost(u) ? 'for 1 AP' : 'for free'}.</strong> Tap an arrow tile to choose facing. You can only attack what is in front of you.`; go = 'Turn'; }
  else if (q.k === 'topple') {
    const hit = R.fallPath(s, u, q.at).tiles.map(p => R.unitAt(s, p.x, p.y)).filter(Boolean);
    t = `<strong>Topple the ${s.tiles[q.at.y][q.at.x] === 'coral' ? 'coral tower' : 'pylon'} for ${w.ap} AP.</strong> It opens this sightline and leaves rubble. ${hit.length ? 'Lands on ' + hit.map(v => first(v.pilot)).join(' and ') + ': 2 hits, 2 damage each.' : R.fallPath(s, u, q.at).tiles.length ? 'It lands on open ground.' : 'It has no room to fall on anyone.'}${hollows() ? ' Every Hollow will turn toward the noise.' : ''}`; go = 'Topple';
  } else if (q.k === 'area') { const n = R.blast(q.at).map(p => R.unitAt(s, p.x, p.y)).filter(Boolean); t = `<strong>${w.name} for ${w.ap} AP.</strong> ${n.length ? `Hits ${n.map(v => `${first(v.pilot)} for ${R.splash(u, w, v, q.at)}`).join(', ')}, no roll needed.` : 'No HUSK is in the blast.'} ${effect(w)}`; go = 'Fire'; }
  else if (q.k === 'pilot') { const p = s.pilots.find(z => z.id === q.id); t = `<strong>Fire on ${p.name}, on foot?</strong> Anything but a miss kills. Capturing costs 1 AP from an adjacent tile.`; bar = oddsBar(4); go = 'Fire'; }
  return `<div class="pre ${q.k}">${bar}<p>${t}</p><div class="row">${btn('back', 'Back', '', { i: 'back' })}${btn('go', go, '', { c: 'go', off: q.k === 'turn' && q.f === u.f })}</div></div>`;
}
const effect = w => `${cap(R.causes(w))} ${w.area ? 'is set burning' : w.fx === 'pin' ? 'suppress' : { burn: 'sets fires', shock: 'shocks', leak: 'starts a leak', stag: 'staggers', breach: 'breaches the hull' }[w.fx]}.`;
const cap = t => t[0].toUpperCase() + t.slice(1);
const foes = () => s.units.filter(v => v.side > 0 && v.st === 'field');

// The objective, in a few words, for the strip under the round count.
function aimLine() {
  const g = s.goal; if (!g || s.over) return ''; const cart = g.k === 'escort' && s.units.find(u => u.cart), who = g.k === 'free' && g.who.map(id => s.pilots.find(p => p.id === id)), n = who && who.filter(p => p.st === 'field').length;
  return I(GOAL[g.k]) + (g.lost ? `${g.k === 'escort' ? 'Hauler lost' : g.k === 'sab' ? 'Your crew is down' : 'They are gone'}. Clear the field` : g.k === 'escort' ? `Hauler: ${cart.y} ${cart.y === 1 ? 'row' : 'rows'} to the far edge` : g.k === 'hold' ? `Held ${g.us} of ${g.need}, enemy ${g.them} of ${g.lose}` : g.k === 'free' ? n ? `${n > 1 ? n + ' to reach' : `Reach ${esc(who.find(p => p.st === 'field').name.replace(/^The /, 'the '))}`}` : 'Carry them off your edge' : g.k === 'sab' ? (n => n < 2 ? `Charges: ${n} of 2` : 'Out by your edge')(g.at.filter(p => p.set).length) : R.hunt(g) ? `Target: ${esc(R.unit(s, g.who).pilot)}` : '');
}
function header() {
  const q = s.noise; $('due').innerHTML = s.over ? '' : s.units.filter(u => u.big && u.st === 'field').map(u => `<span class="big" style="--f:${HUE[foeOf(u)]}">${mug(u)}<span><b>${R.BIG[u.type].name}</b>${u.big.at > s.round ? 'end of next round' : 'end of this round'}</span></span>`).join('') + (q && !q.heard ? `<span class="din ${q.n > q.max * .7 ? 'near' : ''}" style="--f:${HUE.choir};--n:${q.n / q.max * 100}%" role="img" aria-label="Noise: ${Math.round(q.n / q.max * 100)} percent. A Choir patrol is near">${I('sound')}<span><b>Noise</b><i class="meter"></i></span></span>` : '') + R.due(s).map(w => { const n = w.at - s.round, q = w.units[0]; return `<span class="${w.k}" style="--f:${w.k === 'ally' ? 'var(--flare)' : HUE[q.foe || s.foe]}">${mug({ ...q, side: w.k === 'ally' ? 0 : 1 })}<span><b>${w.k === 'backup' ? 'Enemy backup' : w.k === 'choir' ? 'The Choir' : first(q.pilot)}</b>${w.units.length > 1 ? `${w.units.length} HUSKs, ` : ''}${n < 2 ? 'next round' : `${n} rounds`}</span></span>`; }).join('');
  $('goal').innerHTML = aimLine(); $('goal').hidden = !$('goal').innerHTML;
  document.body.classList.toggle('theirs', !!s.side && !s.over); $('who').textContent = s.over ? 'Battle over' : s.side ? R.FOES[foeAt(s.side)].name : 'Your squad';
  $('sub').innerHTML = `Round ${s.round}${s.withdraw && !s.over ? ', leaving' : ''}${s.sky ? `<span class="cond">${I(SKY[s.sky])}<span>${s.sky === 'night' ? 'Night' : 'Storm'}</span></span>` : ''}`; document.body.dataset.sky = s.sky || '';
  document.body.classList.toggle('crowded', s.units.filter(u => u.st === 'field').length > 11); $('order').innerHTML = [0, 1, 2, 3].filter(k => k < 2 || s.units.some(u => u.side === k && u.st === 'field')).map(k => `<span class="${k ? 't' : ''}" ${k > 1 ? `data-foe="${foeAt(k)}"` : ''}>${s.units.filter(u => u.side === k && u.st === 'field').map(u => `<i class="${u.drone ? 'd' : ''} ${u.acted ? 'x' : ''} ${u.id === (s.active || ui.sel) ? 'now' : ''}">${mug(u)}</i>`).join('')}</span>`).join('');
}

// ---------- board overlay ----------
const sq = (g, p, fill, inset = .04) => { g.fillStyle = fill; g.fillRect(p.x + inset, p.y + inset, 1 - inset * 2, 1 - inset * 2); };
const ring = (g, p, col, w = .07, inset = .05) => { g.strokeStyle = col; g.lineWidth = w; g.strokeRect(p.x + inset, p.y + inset, 1 - inset * 2, 1 - inset * 2); };
function arrow(g, p, f, col) {
  g.save(); g.translate(p.x + .5, p.y + .5); g.rotate(f * Math.PI / 2); g.fillStyle = col; g.strokeStyle = '#14191c'; g.lineWidth = .035;
  g.beginPath(); g.moveTo(0, -.7); g.lineTo(.22, -.44); g.lineTo(-.22, -.44); g.closePath(); g.fill(); g.stroke(); g.restore();
}
// Facing choice: one arrow tile per direction around the pending spot. Off-board directions are left out.
const facings = q => q && (q.k === 'move' || q.k === 'turn') ? R.DIRS.map(([dx, dy], f) => ({ x: q.at.x + dx, y: q.at.y + dy, f })).filter(p => R.inb(p.x, p.y)) : [];
const facingAt = p => p && facings(ui.pend).find(d => d.x === p.x && d.y === p.y);
function chevron(g, p, f, on) {
  sq(g, p, on ? 'rgba(31,42,48,.92)' : 'rgba(255,248,226,.86)', .06); ring(g, p, on ? '#eda628' : '#1f2a30', .05, .08);
  g.save(); g.translate(p.x + .5, p.y + .5); g.rotate(f * Math.PI / 2); g.fillStyle = on ? '#eda628' : '#1f2a30';
  g.beginPath(); g.moveTo(0, -.27); g.lineTo(.27, .06); g.lineTo(.1, .06); g.lineTo(.1, .25); g.lineTo(-.1, .25); g.lineTo(-.1, .06); g.lineTo(-.27, .06); g.closePath(); g.fill(); g.restore();
}
function sight(g, a, c, col, dash) { g.strokeStyle = col; g.lineWidth = .055; g.setLineDash(dash); g.beginPath(); g.moveTo(a.x + .5, a.y + .5); g.lineTo(c.x + .5, c.y + .5); g.stroke(); g.setLineDash([]); }
// Marked ground: the tiles to hold, or the edge somebody has to leave by.
function edge(g, y, col) { for (let x = 0; x < R.W; x++) if (!R.isTall(s.tiles[y][x])) { sq(g, { x, y }, col + '55', 0); g.fillStyle = col; const up = y === 0 ? 1 : -1; g.beginPath(); g.moveTo(x + .5, y + .5 - .2 * up); g.lineTo(x + .72, y + .5 + .08 * up); g.lineTo(x + .28, y + .5 + .08 * up); g.fill(); } }
// Trace the sides of a tile that border ground outside the group.
const SIDES = [[0, -1, 0, 0, 1, 0], [1, 0, 1, 0, 1, 1], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1]];
function rim(g, p, has) { for (const [dx, dy, a, c, d, e] of SIDES) if (!has(p.x + dx, p.y + dy)) { g.moveTo(p.x + a, p.y + c); g.lineTo(p.x + d, p.y + e); } }
// One dot for each round still to go.
function dots(g, p, n, r, gap, w) { g.fillStyle = '#fff6df'; g.strokeStyle = '#14191c'; g.lineWidth = w; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(p.x + .5 + (i - (n - 1) / 2) * gap, p.y + .5, r, 0, 7); g.fill(); g.stroke(); } }
function ground(g) {
  const o = s.goal; if (!o || o.done || o.lost || s.over) return;
  if (o.k === 'escort') edge(g, 0, '#1f8f7a');
  if (o.k === 'free' && s.units.some(u => !u.side && u.st === 'field' && u.carry.some(id => o.who.includes(id)))) edge(g, R.H - 1, '#1f8f7a');
  if (o.k === 'free') for (const p of s.pilots) if (p.cage && p.st === 'field') { sq(g, p, 'rgba(237,166,40,.4)', 0); ring(g, p, '#1f2a30', .06, .04); }
  if (o.k === 'sab') {
    if (o.at.every(p => p.set)) edge(g, R.H - 1, '#1f8f7a');
    for (const p of o.at) if (!p.gone) { if (p.set) for (const q of R.blast(p)) sq(g, q, 'rgba(210,50,28,.4)', 0); else sq(g, p, 'rgba(237,166,40,.55)', 0); ring(g, p, p.set ? '#d2321c' : '#1f2a30', .07, .04); }
  }
  if (o.k === 'hold') {
    const by = R.zoneOwner(s), col = by === 0 ? '#e2583a' : by === 1 ? TINT[s.foe].arrow : '#eda628', has = (x, y) => o.at.some(q => q.x === x && q.y === y);
    for (const p of o.at) { sq(g, p, col + '66', 0); g.strokeStyle = '#1f2a30'; g.lineWidth = .1; g.beginPath(); rim(g, p, has); g.stroke(); }
  }
}
// Where late arrivals will walk on. One pip for each round still to go.
function inbound(g) {
  if (R.pressed(s)) edge(g, R.H - 1, '#1f8f7a');
  if (!s.over) for (const w of R.due(s)) for (const p of w.cells) {
    const col = w.k === 'ally' ? '#e2583a' : HUE[w.units[0].foe || s.foe], n = Math.max(1, w.at - s.round); sq(g, p, col + '77', 0); g.strokeStyle = '#14191c'; g.lineWidth = .07; g.setLineDash([.18, .12]); g.strokeRect(p.x + .06, p.y + .06, .88, .88); g.setLineDash([]);
    dots(g, p, n, .11, .3, .05);
  }
}
// Ground that is about to be hit: hatched, with a dot for each round end still to go.
function doomed(g) {
  if (!s.over) for (const u of s.units) if (u.big && u.st === 'field') {
    const has = (x, y) => u.big.cells.some(q => q.x === x && q.y === y), n = u.big.at - s.round + 1;
    for (const p of u.big.cells) {
      if (R.isTall(s.tiles[p.y][p.x]) && !R.isTower(s.tiles[p.y][p.x])) continue; sq(g, p, 'rgba(196,30,14,.62)', 0); g.save(); g.beginPath(); g.rect(p.x, p.y, 1, 1); g.clip(); g.strokeStyle = 'rgba(20,10,8,.55)'; g.lineWidth = .11; g.beginPath(); for (let i = -1; i < 1; i += .33) { g.moveTo(p.x + i, p.y + 1); g.lineTo(p.x + i + 1, p.y); } g.stroke(); g.restore();
      g.strokeStyle = '#ffd23e'; g.lineWidth = .08; g.beginPath(); rim(g, p, has); g.stroke();
      dots(g, p, n, .09, .28, .04);
    }
  }
}
// How far this machine can see in the dark or the salt.
function range(g, at) {
  const on = (x, y) => R.inb(x, y) && ((x === at.x && y === at.y) || R.dist(at, { x, y }) <= R.SIGHT[s.sky]), night = s.sky === 'night'; if (night && s.units.some(o => o.id === ui.sel && R.deaf(s, o))) return;
  g.strokeStyle = night ? 'rgba(255,226,150,.85)' : 'rgba(255,250,236,.95)'; g.lineWidth = .06; g.beginPath();
  for (let y = 0; y < R.H; y++) for (let x = 0; x < R.W; x++) if (on(x, y)) { if (night) sq(g, { x, y }, 'rgba(255,214,130,.17)', 0); rim(g, { x, y }, (i, j) => !R.inb(i, j) || on(i, j)); }
  g.stroke();
}
// Ground controlled by melee weapons: theirs while you plan a move, yours while you look around. The open side is the back.
function guard(g, u) {
  for (const o of s.units) if (o.st === 'field' && (u ? o.side || o === u : !o.side || o.id === ui.look)) {
    const z = R.zone(s, o); if (!z.length) continue; const on = (x, y) => z.some(p => p.x === x && p.y === y) || (o.x === x && o.y === y);
    g.beginPath(); for (const p of z) { sq(g, p, o.side ? 'rgba(214,40,24,.16)' : 'rgba(255,214,130,.16)', 0); rim(g, p, on); } g.strokeStyle = 'rgba(20,24,28,.75)'; g.lineWidth = .11; g.stroke(); g.strokeStyle = o.side ? '#ff5a3c' : '#ffd982'; g.lineWidth = .055; g.stroke();
  }
}
function paint() {
  b.overlay((g, top) => {
    const u = ui.sel && R.unit(s, ui.sel), q = ui.pend; if (s.sky && u && u.st === 'field' && !s.over) range(g, q?.k === 'move' ? q.at : u); ground(g); inbound(g); doomed(g); if (!busy && !s.over) guard(g, u);
    for (const o of s.units) if (o.st === 'field' && o.ow != null) for (let y = 0; y < R.H; y++) for (let x = 0; x < R.W; x++)
      if (!R.isTall(s.tiles[y][x]) && !R.blocked(s, o, H(o).weapons[o.ow], { x, y })) sq(g, { x, y }, o.side ? TINT[foeOf(o)].watch : 'rgba(200,70,40,.2)', 0);
    const eyed = ui.look && !busy && !s.over && R.unit(s, ui.look); if (eyed && eyed.st === 'field') { const l = [...R.reach(s, eyed, R.maxAp(eyed)).values()].filter(n => !n.pass), has = (x, y) => l.some(n => n.x === x && n.y === y); g.beginPath(); for (const n of l) { sq(g, n, TINT[foeOf(eyed)].arrow + '59', 0); rim(g, n, has); } g.strokeStyle = '#14191c'; g.lineWidth = .1; g.stroke(); g.strokeStyle = TINT[foeOf(eyed)].arrow; g.lineWidth = .055; g.stroke(); }
    if (u && u.st === 'field' && !busy && !s.over && !eyed) {
      const ap = apOf(u);
      g.globalAlpha = (q ? .5 : 1) * (s.sky === 'night' ? .7 : 1);
      if (ui.mode === 'move' && (!q || q.k === 'move')) for (const n of R.reach(s, u, ap).values()) if (n.ap && !n.pass) sq(g, n, ['', 'rgba(255,196,60,.5)', 'rgba(238,126,40,.46)', 'rgba(196,60,34,.42)', 'rgba(150,40,30,.4)', 'rgba(110,30,30,.4)', 'rgba(80,24,30,.4)'][n.ap]);
      g.globalAlpha = 1;
      if (ui.mode === 'weapon') {
        const w = H(u).weapons[ui.wi];
        for (let y = 0; y < R.H; y++) for (let x = 0; x < R.W; x++) {
          const p = { x, y }; if (R.blocked(s, u, w, p)) continue; const t = s.tiles[y][x], v = R.unitAt(s, x, y);
          if (R.isTall(t) && !R.isTower(t) && !w.area) continue;
          sq(g, p, v?.side ? 'rgba(210,50,28,.7)' : R.isTower(t) ? 'rgba(237,166,40,.75)' : 'rgba(210,50,28,.17)', .03);
        }
      }
      if (ui.mode === 'launch') for (const p of R.berths(s, u)) { sq(g, p, 'rgba(240,198,90,.72)', .04); ring(g, p, '#1f2a30', .05, .08); }
      ring(g, u, '#fff3d0', .08);
      if (q?.k === 'move') {
        g.strokeStyle = '#1f2a30'; g.lineWidth = .1; g.beginPath(); q.path.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x + .5, p.y + .5)); g.stroke();
        for (const e of foes()) if (R.sight(s, { ...u, ...q.at }, e)) R.inArc({ ...q.at, f: q.f }, e) ? sight(g, q.at, e, '#c22f18', []) : sight(g, q.at, e, 'rgba(31,42,48,.55)', [.12, .12]);
        sq(g, q.at, 'rgba(31,42,48,.75)'); ring(g, q.at, '#fff3d0'); for (const d of facings(q)) chevron(top, d, d.f, d.f === q.f);
      } else if (q?.k === 'turn') for (const d of facings(q)) chevron(top, d, d.f, d.f === q.f);
      else if (q?.k === 'topple') { sq(g, q.at, 'rgba(237,166,40,.9)'); for (const p of R.fallPath(s, u, q.at).tiles) { sq(g, p, 'rgba(178,58,34,.65)'); ring(g, p, '#fff3d0'); } }
      else if (q?.k === 'area') for (const p of R.blast(q.at)) sq(g, p, 'rgba(178,58,34,.7)');
      else if (q) { const t = q.k === 'unit' ? R.unit(s, q.id) : s.pilots.find(z => z.id === q.id); sight(g, u, t, '#c22f18', [.16, .1]); ring(g, t, '#c22f18', .1); }
    }
    for (const o of s.units) if (o.st === 'field') {
      if (o.id !== ui.sel) ring(g, o, o.side ? TINT[foeOf(o)].ring : 'rgba(178,58,34,.9)', .05, .03);
      if (!(q?.k === 'turn' && o.id === ui.sel)) arrow(g, o, o.f, o.side ? TINT[foeOf(o)].arrow : '#e2583a');
    }
  });
}

// ---------- health tags and pop-ups ----------
const tags = new Map(), shown = new Map(), sick = new Map(), pops = [];
// Each tag is a small body: arms either side of the frame, legs below. Every bar drains on its own; a lost part is outlined.
function bars(u, hit, shed) {                     // shed: this hit broke the part's plate
  const t = tags.get(u.id), hp = shown.get(u.id), ill = sick.get(u.id); b.dress(u.id, partsOf(u).filter(p => p !== 'f' && !hp[p]), ill);
  const now = R.hunt(s.goal) && s.goal.who === u.id ? '<u class="loud">Target</u>' : u.big ? '<u class="loud">Lining up</u>' : hp.f <= R.brink(u) && R.desperate(u) && !(u.side && u.mask != null) && !R.deaf(s, u) ? '<u class="loud">Last stand</u>' : u.ow != null ? '<u>Watch</u>' : u.evade ? '<u>Evading</u>' : hollows() && u.loud && !R.deaf(s, u) ? '<u class="loud">Loud</u>' : s.sky === 'night' && R.lit(u) ? '<u class="loud">Lit up</u>' : u.lured ? '<u>Distracted</u>' : u.carry.length ? '<u>Carrying</u>' : u.hunter === 'lead' ? '<u class="loud">Hunter</u>' : '';
  t.innerHTML = partsOf(u).map(p => `<i class="p ${p}${hp[p] ? '' : ' gone'}${H(u).shield === p ? ' sh' : ''}${hit === p ? ' hit' : ''}" style="--k:${hp[p] / R.maxHp(u)[p] * 100}%;--n:${R.maxHp(u)[p] > 14 ? Math.round(R.maxHp(u)[p] / 4) : R.maxHp(u)[p]}">${hp[p] && hp.clad?.[p] ? `<em>${hp.clad[p]}</em>` : hit === p && shed ? '<em class="shed">0</em>' : ''}</i>`).join('') + (now || ill.length ? `<b>${ill.map(k => `<s class="x-${k}" title="${R.STATUS[k][0]}">${I(k)}</s>`).join('')}${now}</b>` : '');
}
function drawTags() {
  for (const u of s.units) {
    let t = tags.get(u.id); if (!t) { t = document.createElement('div'); $('tags').append(t); tags.set(u.id, t); }
    t.className = 'hpbar' + (u.side ? ' them' : '') + (u.drone ? ' onepart' : ''); if (u.side) t.dataset.foe = foeOf(u); t.hidden = u.st !== 'field';
    shown.set(u.id, { ...u.hp, clad: { ...u.clad } }); sick.set(u.id, R.ails(u)); bars(u);
  }
}
function pop(id, text, big, k) {
  const el = document.createElement('div'); el.className = 'pop' + (big ? ' big' : '') + (k ? ' x-' + k : ''); el.innerHTML = (k ? I(k) : '') + esc(text); $('tags').append(el);
  pops.push({ el, id, big, t: performance.now() + pops.filter(p => p.id === id).length * 160 });
}
function frame() {
  if (!s) return; const now = performance.now();
  $('tags').classList.toggle('far', b.z < .35); const yaw = Math.round(b.view.yaw);
  for (const [id, t] of tags) if (!t.hidden) { t.classList.toggle('mirror', (((b.units.get(id).f + yaw) % 4) + 4) % 4 === 2); const p = b.headOf(id); t.style.transform = `translate(${p.x}px,${p.y}px)`; }
  const top = new Map();                                    // newest at the bottom; older ones are pushed up clear of it
  for (const q of [...pops].reverse()) {
    const k = (now - q.t) / 1250; if (k > 1) { q.el.remove(); pops.splice(pops.indexOf(q), 1); continue; }
    if (k < 0) { q.el.style.opacity = 0; continue; }
    const p = b.headOf(q.id), up = Math.max(30 + k * 30, top.get(q.id) ?? 0); top.set(q.id, up + (q.big ? 31 : 25));
    q.el.style.opacity = Math.min(1, (1 - k) * 3); q.el.style.transform = `translate(${p.x}px,${p.y - up}px) translate(-50%,-100%)`;
  }
}
const pad = () => { const side = matchMedia('(min-width:700px) and (min-aspect-ratio:1/1)').matches; b.setPad($('top').offsetHeight + (!side && $('due').children.length ? $('due').offsetHeight + 6 : 0), side ? 0 : $('panel').offsetHeight, side ? $('panel').offsetWidth + 24 : 0); document.body.style.setProperty('--pan', side ? '0px' : $('panel').offsetHeight + 'px'); };
function refresh() { header(); panel(); paint(); drawTags(); }

// ---------- dice ----------
const GRADE = {
  miss: ['Miss', '<path d="M6 6l12 12M18 6L6 18"/>'], graze: ['Graze', '<path d="M4 17L17 4M9 20L20 9"/>'],
  hit: ['Hit', '<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>'],
  critical: ['Critical', '<path class="solid" d="M12 1l2.7 6.5L21 4.500l-3 6.3 5.5 2.7-6.5 1.5L18.5 22 12 17.5 5.5 22 7 15 .5 13.5 6 10.8 3 4.500l6.3 3z"/>'] };
const die = g => `<div class="die g ${g}"><svg viewBox="0 0 24 24" aria-hidden="true">${GRADE[g][1]}</svg>${GRADE[g][0]}</div>`;
const oddsBar = (need, mods) => { const o = R.odds(need, mods); return `<div class="odds">${Object.keys(GRADE).map(g => [g, o.filter(x => x === g).length]).filter(x => x[1]).map(([g, n]) => `<span class="${g}" style="flex:${n}">${g === 'critical' ? 'Crit' : GRADE[g][0]}<small>${Math.round(n / 6 * 100)}%</small></span>`).join('')}</div>`; };
const dmgText = (d, h) => { const o = R.odds(h.need, h.mods); return ['graze', 'hit', 'critical'].filter(g => o.includes(g)).map(g => `${g} ${R.gradeDmg(g, d, h.mods)}`).join(', ') + ' damage'; };
const SHAPE = { f: 'M9 1h6v4h2.5v9.5h-11V5H9z', la: 'M1.5 5H5.5v10.5H1.5z', ra: 'M18.5 5h4v10.5h-4z', ll: 'M6.5 15.5h4.5V23H5.5z', rl: 'M13 15.5h4.5l1 7.5H13z' };
// A HUSK seen from behind, with one part lit, so left on the icon is the machine's left.
const icon = part => `<svg class="part" viewBox="0 0 24 24" role="img" aria-label="${R.PART_NAME[part]}">${R.PARTS.map(p => `<path d="${SHAPE[p]}" class="${p === part ? 'on' : ''}"/>`).join('')}</svg>`;
const partDie = (p, c = '') => `<div class="die loc ${c}">${icon(p)}</div>`;
async function dice(e, w, u) {
  const el = $('dice'), foe = e.to && R.unit(s, e.to), title = `<div class="who">${mug(u)}<span><b>${first(u.pilot)}</b>${I(weaponIcon(w))}${w.name}</span>${foe ? mug(foe) : ''}</div>`, faces = R.odds(e.need, e.mods), brisk = u.side ? .5 : 1; el.classList.add('on');      // their rolls play quicker than yours
  for (let i = 0; i < 5; i++) { el.innerHTML = `${title}<div class="d">${e.shots.map(() => `<div class="one">${die(faces[Math.random() * 6 | 0])}</div>`).join('')}</div>`; snd.play('tick'); await wait(70 * brisk); }
  const n = e.shots.filter(q => q.hit).length, tgt = e.to && R.unit(s, e.to), any = e.shots.some(q => q.part);
  const show = f => { el.innerHTML = `${title}<div class="d">${e.shots.map(q => `<div class="one">${die(q.g)}${any ? (q.part ? f(q) : '<div class="die none"></div>') : ''}</div>`).join('')}</div>`; };
  const name = q => tgt && H(tgt).shield === q.part ? 'Shield' : R.partName(tgt, q.part);
  if (any) {                                               // hits roll a part die; aimed shots (no roll) go straight to the part
    show(() => '<div class="die loc wait"></div>'); snd.play('settle'); await wait(320 * brisk);
    for (let i = 0; i < 5; i++) { show(q => partDie(q.loc ? R.PARTS[Math.random() * 5 | 0] : q.part)); snd.play('tick'); await wait(70 * brisk); }
  }
  show(q => partDie(q.part, 'set') + `<span>${name(q)}</span>`);
  snd.play('settle'); await wait(n ? (u.side ? 700 : 850) : 480);
}
// A strip across the board. With a person in it, their face comes too.
// Radio talk sits above the panel and never holds up the fight.
let mem = recall(), radioT; function hear(e) {
  const q = chatter(s, e, mem); if (!q) return; const n = $('radio'), w = q.who; n.style.setProperty('--f', w.side ? HUE[foeOf(w)] : field(w)); n.innerHTML = `${mug(w)}<p><b>${q.echo ? 'Playing back on your channel' : first(w.pilot)}</b>${esc(q.t)}</p>`; n.className = `on ${q.echo ? 'echo' : ''}`;
  clearTimeout(radioT); radioT = setTimeout(() => n.className = q.echo ? 'echo' : '', (1700 + q.t.length * 45) / Math.min(b.rate, 2));
}
let noteT; function note(t, side, u, bad) {
  const n = $('note'); if (side && u) n.dataset.foe = foeOf(u); else n.dataset.foe = s.foe; n.innerHTML = `<div style="--f:${u ? field(u) : 'transparent'}">${u ? mug(u, `out ${bad ? 'gone' : ''}`) : ''}<b>${esc(t)}</b></div>`; const c = `${side ? 't' : ''} ${u ? 'face' : ''}`; n.className = c; void n.offsetWidth; n.className = 'on ' + c;
  clearTimeout(noteT); noteT = setTimeout(() => n.className = c, 1300 / b.rate);
}

// ---------- close-ups ----------
// Saved for what decides a fight: a kill, a critical, a big attack. A tap skips one, and the manual can turn them off.
function moment(evs, i) {
  const e = evs[i], n = evs.findIndex((v, j) => j > i && /^(attack|blast|move|strike)$/.test(v.e)), l = evs.slice(i + 1, n < 0 ? evs.length : n), down = l.find(v => v.e === 'down');
  return down ? { k: 'kill', id: down.id } : e.e === 'strike' ? { k: 'big' } : e.shots?.some(q => q.g === 'critical') ? { k: 'crit' } : null;
}
const calm = () => !set.cine || hurry || matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = () => { b.release(); document.body.classList.remove('cine'); $('glare').className = ''; };
async function cutIn(u) {                                   // whoever is about to land it looks out across the screen
  const n = $('glare'); n.style.setProperty('--f', field(u)); n.innerHTML = `<div>${mug(u)}</div>`; n.className = u.side ? 't' : ''; void n.offsetWidth; n.className += ' on'; snd.play('stag');
  await wait(780); n.className = '';
}
async function zoomIn(m, u, at) {
  if (!m || calm()) return false; for (const [id, t] of tags) t.classList.toggle('infocus', id === u.id || id === m.id || (at.id && id === at.id));
  if (m.k !== 'crit' && !u.drone) { await cutIn(u); if (calm()) return false; }
  const near = b.want.zoom > .5, k = m.k === 'crit' ? near ? .55 : .3 : 1, len = Math.hypot(at.x - u.x, at.y - u.y), t = len > 3 && m.k !== 'crit' ? .25 : .5, yaw = (at.x + at.y < u.x + u.y ? 1 : -1) * .3; if (k === 1) document.body.classList.add('cine');
  b.closeUp(u.x + (at.x - u.x) * t, u.y + (at.y - u.y) * t, k, yaw); await wait(k === 1 ? 420 : 200); if (calm()) { wide(); return false; }
  if (len > 3) b.closeUp(at.x, at.y, k, yaw); b.slow = k === 1 ? .5 : .75; return true;
}

// ---------- play back rule events ----------
async function play(evs) {
  const g = game;
  for (let i = 0; i < evs.length; i++) {
    const e = evs[i], u = e.id && R.unit(s, e.id); if (g !== game) return wide(); hear(e); if (b.shot && !/^(hurt|down|status|eject|burn|crack|topple|raze|push)$/.test(e.e)) wide();
    if (e.e === 'move') { b.focus(e.path.at(-1).x, e.path.at(-1).y); await b.walk(e.id, e.path, H(u).move); }
    else if (e.e === 'face') b.units.get(e.id).f = e.f;
    else if (e.e === 'attack') {
      const w = H(u).weapons[e.wi]; b.focus((u.x + e.x) / 2, (u.y + e.y) / 2);
      if (e.reaction) { note(e.reaction === 'part' ? 'Opportunity attack!' : 'Overwatch!', u.side, u); snd.play(u.side ? 'alarm' : 'watch'); await wait(450); }
      if (e.shots.length) { await dice(e, w, u); $('dice').classList.remove('on'); await wait(120); }      // the roll clears off before anything flies
      const tv = e.to && R.unit(s, e.to), at = { x: e.x, y: e.y, shield: tv && H(tv).shield };
      await zoomIn(moment(evs, i), u, { ...at, id: e.to }); if (g !== game) return wide();
      if (w.melee) await b.lunge(u.id, at, e.shots, w);
      else await b.volley(u, at, e.shots, w); b.slow = 1;
      if (e.to && !e.shots.some(q => q.hit)) pop(e.to, 'Miss');
    } else if (e.e === 'blast') { const w = H(u).weapons[e.wi]; b.focus(e.x, e.y); await zoomIn(moment(evs, i), u, e); if (g !== game) return wide(); await b.volley(u, e, [], w); b.burst(w, e.x, e.y); if (b.shot) b.stop(90); b.slow = 1; await wait(200); }
    else if (e.e === 'hurt') { b.flash(e.id); const h = shown.get(e.id), was = h.f; h[e.part] = Math.max(0, h[e.part] - e.dmg); if (e.plate != null) h.clad[e.part] = e.plate; bars(u, e.part, e.plate === 0); if (e.lost && e.part !== 'f') b.boom(u.x, u.y, false, false); if (e.plate != null) pop(e.id, (e.soak ? `Blocked ${e.soak}` : 'Plate breached') + (e.plate ? '' : e.soak ? ', plate broken' : ' and broken'), false, 'breach'); if (e.dmg || e.held || !e.soak) pop(e.id, e.held ? 'Held together!' : e.dmg ? `${R.partName(u, e.part)} −${e.dmg}` : 'No damage'); if (e.lost && e.part !== 'f') pop(e.id, `${R.partName(u, e.part)} lost!`, true); if (!u.side && was > R.brink(u) && h.f <= R.brink(u) && R.desperate(u)) pop(e.id, 'Last stand ready', true, 'burn'); await wait(evs[i + 1]?.e !== 'hurt' ? 420 : e.plate != null ? 260 : 120); }
    else if (e.e === 'down') { b.focus(e.x, e.y); b.sag(e.id); b.boom(e.x, e.y); if (b.shot) { b.stop(120); b.slow = .6; } await wait(180); b.units.get(e.id).m.visible = false; tags.get(e.id).hidden = true; if (!u.drone) b.setTile(e.x, e.y, 'wreck', u.type); if (b.shot) await wait(620); b.slow = 1; { const by = s.notes.filter(n => n.of === e.id).at(-1)?.by, k = by && R.unit(s, by); note(k && k !== u ? `${first(k.pilot)} brings down ${first(u.pilot)}` : `${H(u).name} destroyed`, k && k !== u ? k.side : u.side, k && k !== u ? k : u, !(k && k !== u)); } await wait(500); }
    else if (e.e === 'eject') { await b.eject({ ...e, side: s.pilots.find(p => p.id === e.id).side, foe: s.pilots.find(p => p.id === e.id).foe }); }
    else if (e.e === 'topple') { b.focus(e.x, e.y); await b.topple(e); await wait(200); }
    else if (e.e === 'raze') { await b.raze(e); await wait(200); }
    else if (e.e === 'lure') { b.focus(e.x, e.y); drawTags(); note('Every Hollow turns toward the noise'); snd.play('hollow'); await wait(1100); }
    else if (e.e === 'aim') { const p = u.big?.cells[u.big.cells.length >> 1] || u; b.focus(p.x, p.y); header(); drawTags(); paint(); note(`${R.BIG[u.type].name}: get off the marked tiles`, u.side, u); snd.play('alarm'); await wait(1900); }
    else if (e.e === 'lapse') { header(); drawTags(); paint(); note(`${R.BIG[u.type].name} called off`, 0); snd.play('aboard'); await wait(1000); }
    else if (e.e === 'strike') await strike(e, u, moment(evs, i));
    else if (e.e === 'stand') { b.focus(u.x, u.y); drawTags(); header(); note(R.STANDS[e.h][0], u.side, u); b.onset(e.id, 'burn', .8); snd.play('stag'); await wait(1400); }
    else if (e.e === 'deploy') { b.sync(s); drawTags(); header(); paint(); const d = R.unit(s, e.d); b.focus(d.x, d.y); b.sprite('dust', d.x, d.y, { k: .8 }); note(`${first(u.pilot)} sends out ${H(d).role[0] === 'A' ? 'an' : 'a'} ${H(d).role.toLowerCase()}`, u.side, u); snd.play('arrive'); await wait(1100); }
    else if (e.e === 'mend') { const t = R.unit(s, e.to); b.focus(t.x, t.y); const h = shown.get(e.to); h[e.part] += e.n; bars(t, null); pop(e.to, `${R.partName(t, e.part)} +${e.n}`, true, 'mend'); snd.play('mend'); await wait(800); }
    else if (e.e === 'dark') { b.sprite('pop', u.x, u.y, { k: .7 }); b.units.get(e.id).m.visible = false; tags.get(e.id).hidden = true; note(`${H(u).name} stops: nobody left to guide it`, u.side); snd.play('dark'); await wait(800); }
    else if (e.e === 'chain') { pop(e.id, 'Attack again', true); note('Follow through', u.side, u); await wait(400); }
    else if (e.e === 'status') { sick.set(e.id, [...new Set([...sick.get(e.id), e.k])]); bars(u); b.onset(e.id, e.k); snd.play(e.k); await wait(120); pop(e.id, R.STATUS[e.k][0], true, e.k); await wait(620); }
    else if (e.e === 'burn') { b.focus(u.x, u.y); b.onset(e.id, 'burn', .75); b.flash(e.id); snd.play('burn'); pop(e.id, 'Fire −1', false, 'burn'); await wait(520); }
    else if (e.e === 'push') await b.slide(e.id, e.x, e.y);
    else if (e.e === 'pilotDead') { const p = s.pilots.find(z => z.id === e.id); b.scene.remove(b.feet.get(e.id)); b.feet.delete(e.id); note(`${p.name} is dead`, p.side, { ...(R.unit(s, p.id) || p), pilot: p.name }, true); snd.play('dead'); await wait(1200); }
    else if (e.e === 'overwatch') { pop(e.id, 'On watch', true); snd.play('watch'); await wait(400); }
    else if (e.e === 'grab') { const p = s.pilots.find(z => z.id === e.pid); note(e.friend ? `${first(p.name)} is aboard` : `${first(p.name)} captured`, u.side, { ...(R.unit(s, p.id) || p), pilot: p.name }); snd.play(e.friend || !u.side ? 'aboard' : 'hunted'); b.sync(s); await wait(900); }
    else if (e.e === 'extract') { note(`${first(u.pilot)} has left the field`, u.side, u); b.sync(s); await wait(800); }
    else if (e.e === 'haul') { const v = R.unit(s, e.of); b.focus(v.x, v.y); note(`${first(u.pilot)} hauls ${first(v.pilot)} away`, 1, u); b.sync(s); drawTags(); await wait(1500); }
    else if (e.e === 'withdraw') { note(e.dusk ? s.sky === 'night' ? 'It is getting light. They are breaking off' : 'The light is going. They are breaking off' : F().out, 1); await wait(1400); }
    else if (e.e === 'score') { const z = s.goal.at[0]; if (z) b.focus(z.x, z.y); header(); note(e.by == null ? 'Nobody holds the ground' : e.by ? `${F().name} holds the ground, ${s.goal.them} of ${s.goal.lose}` : `You hold the ground, ${s.goal.us} of ${s.goal.need}`, e.by || 0); snd.play(e.by ? 'alarm' : e.by === 0 ? 'aboard' : 'tick'); await wait(1300); }
    else if (e.e === 'goal') { header(); const k = s.goal.k; note(e.lost ? { escort: 'The hauler is lost. Finish them', hold: 'They have the ground', free: 'Nobody left to bring home', sab: 'Nobody left to slip away. Finish them' }[k] : { escort: 'The hauler is through', hold: 'The ground is yours', free: 'They are out', mark: 'Target down. The rest scatter', sab: 'Away clean, and their fuel is burning' }[k], e.lost ? 1 : 0); snd.play(e.lost ? 'hunted' : 'aboard'); await wait(1400); }
    else if (e.e === 'signal') { const w = s.waves.find(z => z.k === e.k && z.units.some(q => q.id === e.id)), q = w?.units[0]; b.focus(e.x, e.y); header(); paint(); if (q) note(e.k === 'ally' ? `${first(q.pilot)} is on the way` : e.k === 'hunter' ? R.sideOf(s, w) > 1 ? `${first(q.pilot)} has found you, and will fight everyone here` : `${first(q.pilot)} has found you, and is not alone` : e.k === 'choir' ? 'The Choir heard that. Hollows in 2 rounds' : `Backup in ${e.at - s.round} rounds. Finish it or get out`, e.k === 'ally' ? 0 : 1, e.k === 'backup' ? null : { ...q, side: e.k === 'ally' ? 0 : 1 }); snd.play(e.k === 'ally' ? 'aboard' : e.k === 'choir' ? 'hollow' : e.k === 'hunter' ? 'hunted' : 'alarm'); await wait(1700); }
    else if (e.e === 'barred') { b.focus(e.x, e.y); header(); paint(); pop(e.by, 'Holding the way', true); note(`${e.name.split(' ')[0]} cannot get in`, R.unit(s, e.by).side); snd.play('guard'); await wait(1200); }
    else if (e.e === 'arrive') { b.focus(u.x, u.y); header(); drawTags(); paint(); note(e.k === 'hunter' ? u.side > 1 ? `${first(u.pilot)} is here, and on nobody\u2019s side but their own` : `${first(u.pilot)} joins the fight` : e.k === 'ally' ? `${first(u.pilot)} is here` : e.k === 'choir' ? 'The Choir walks in' : 'Enemy backup is here', u.side, u); snd.play(e.k === 'ally' ? 'aboard' : 'alarm'); await b.enter(e.id, { x: u.x, y: u.y }); await wait(evs[i + 1]?.e === 'arrive' ? 150 : 900); }
    else if (e.e === 'plant') { b.focus(e.x, e.y); header(); paint(); note('Charge set. It blows as the round ends', 0, u); snd.play('watch'); await wait(1000); }
    else if (e.e === 'charge') { b.focus(e.x, e.y); await wait(200); b.clear(e.x, e.y); b.boom(e.x, e.y); for (const [dx, dy] of R.DIRS) if (R.inb(e.x + dx, e.y + dy)) b.sprite('blast', e.x + dx * .6, e.y + dy * .6, { k: .7 }); note('The fuel goes up', 0); await wait(700); }
    else if (e.e === 'crack') { b.setTile(e.x, e.y, e.k); b.sprite('dust', e.x, e.y); b.sound('rubble', e); await wait(200); }
    else if (e.e === 'clear') { b.weather(null); header(); bed(); note('The storm blows itself out', 0); await wait(1200); }
    else if (e.e === 'round') { note(`Round ${e.n}`, s.side); snd.play('round'); await wait(700); }
  }
  wide();
}
// Something lined up a round ago arrives.
async function strike(e, u, m) {
  const B = R.BIG[u.type], w = H(u).weapons[0], end = e.mid || e.cells.at(-1), hit = (p, k) => { b.sprite(k, p.x, p.y); }; header(); drawTags(); b.focus(end?.x ?? u.x, end?.y ?? u.y); note(B.name, u.side, u); snd.play('alarm'); await wait(800); if (!end) return paint(); await zoomIn(m, u, end);
  if (e.k === 'rush') { const n = e.to ? e.cells.findIndex(p => p.x === e.to.x && p.y === e.to.y) + 1 : 0; if (n) await b.walk(u.id, [{ x: e.x, y: e.y }, ...e.cells.slice(0, n)], 3); for (const p of e.cells) hit(p, 'dust'); b.boom(end.x, end.y, false, false); }
  else if (e.k === 'sweep') { await Promise.all(e.cells.map((p, i) => wait(i * 45).then(() => b.tracer(u, p, null, { ...w, area: true })).then(() => hit(p, 'dirt')))); }
  else if (e.k === 'lance') { await b.tracer(u, end, null, { ...w, area: true }); for (const p of e.cells) { hit(p, 'warhead'); b.sound('burst', p, 'hit'); await wait(35); } b.shake = Math.max(b.shake, .14); }
  else { await b.tracer(u, end, null, { ...w, indirect: true }); b.boom(end.x, end.y); for (const p of e.cells) if (p.x !== end.x || p.y !== end.y) { hit(p, 'blast'); await wait(50); } }
  b.slow = 1; paint(); await wait(250);
}
async function act(evs) {
  if (!evs.length) return; const g = game;
  busy = true; ui.pend = null; ui.mode = 'move'; ui.aim = null; save(); header(); paint();
  $('panel').style.pointerEvents = 'none'; await play(evs); if (g !== game) return;
  $('panel').style.pointerEvents = ''; busy = false; if (!s.side) { hurry = false; pace(); } b.sync(s);
  const u = s.active && R.unit(s, s.active);
  if (s.over) { ui.sel = null; refresh(); return wrap(g); }
  if (u && u.side === 0 && (u.st !== 'field' || (u.ap <= 0))) return end();
  refresh();
}
async function end() {
  const g = game; if (!s.active) R.activate(s, ui.sel);
  const ev = R.endActivation(s); ui.sel = null; ui.pend = null; ui.mode = 'move'; save(); b.sync(s); refresh();
  busy = true; await play(ev); if (g !== game) return; busy = false; if (!s.side) hurry = false; pace(); b.sync(s); refresh(); if (s.over) return wrap(g); if (s.side) enemy();
}
async function enemy() {
  const g = game; busy = true; pace(); refresh(); await wait(220);
  while (s.side && !s.over && g === game) {
    const u = s.active ? R.unit(s, s.active) : pickUnit(s, s.side); R.activate(s, u.id); b.focus(u.x, u.y); header(); panel(); paint(); drawTags(); await wait(220);
    for (let i = 0; i < 6 && u.st === 'field' && u.ap > 0 && !s.over; i++) {
      const p = plan(s, u, s.units.filter(v => v.side !== u.side && v.st === 'field'), u.ap), ap = u.ap; if (!p.acts.length) break;
      for (const a of p.acts) { const ev = perform(s, u, a); await play(ev); if (g !== game) return; b.sync(s); paint(); drawTags(); header(); }
      if (u.ap === ap) break;
    }
    const ev = R.endActivation(s); save(); b.sync(s); header(); drawTags(); paint(); if (s.over) break; await play(ev); await wait(120);
  }
  if (g !== game) return; busy = false; hurry = false; pace(); if (!s.over) snd.play('ready'); refresh(); if (s.over) wrap(g);
}

// ---------- input ----------
function pickSel(id) {
  if (s.active && s.active !== id) return note(`${first(R.unit(s, s.active).pilot)} is still acting`);
  const u = R.unit(s, id); if (u.acted) return note(`${first(u.pilot)} has already acted`);
  Object.assign(ui, { sel: id, mode: 'move', pend: null, look: null, aim: null }); b.focus(u.x, u.y); refresh();
}
function tapTile(p, over) {
  if (busy || s.over || s.side) { if (!s.over && busy) { hurry = true; pace(); wide(); } return; }
  const u = ui.sel && R.unit(s, ui.sel), v = over || (R.inb(p.x, p.y) ? R.unitAt(s, p.x, p.y) : null); ui.look = null;
  const turnTo = u && facingAt(v || p);
  if (turnTo) { ui.pend.f = turnTo.f; return refresh(); }
  if (u && ui.mode === 'weapon') {
    const w = H(u).weapons[ui.wi], at = v || p; if (!R.inb(at.x, at.y)) return;
    const tw = R.isTower(s.tiles[at.y][at.x]), foot = R.pilotAt(s, at.x, at.y), why = R.blocked(s, u, w, at);
    if (v?.side === 0 && !w.area) return pickSel(v.id);
    if (!w.area && !v && !tw && foot?.side !== 1) { ui.pend = null; return refresh(); }
    if (why) return note(why);
    if (ui.pend && ui.pend.x === at.x && ui.pend.y === at.y) return go();
    ui.pend = { x: at.x, y: at.y, at: { x: at.x, y: at.y }, id: v?.id || foot?.id, k: w.area ? 'area' : v ? 'unit' : tw ? 'topple' : 'pilot' }; ui.aim = null; return refresh();
  }
  if (u && ui.mode === 'launch') { if (R.berths(s, u).some(q => q.x === p.x && q.y === p.y)) return act(R.deploy(s, u.id, { x: p.x, y: p.y })); ui.mode = 'move'; return refresh(); }
  if (v) { if (v.side === 0) return v.id === ui.sel ? (ui.pend?.k === 'move' || apOf(v) < 1 ? null : DO.turn()) : pickSel(v.id); ui.look = v.id; ui.pend = null; return refresh(); }
  if (!u || !R.inb(p.x, p.y)) return;
  const n = R.reach(s, u, apOf(u)).get(p.y * R.W + p.x);
  if (!n || !n.ap || n.pass) { ui.pend = null; return refresh(); }
  if (ui.pend?.k === 'move' && ui.pend.at.x === p.x && ui.pend.at.y === p.y) return go();
  const path = R.pathTo(n); ui.pend = { k: 'move', at: p, path, ap: n.ap, f: R.autoFace(s, u, path) }; refresh();
}
function go() {
  const q = ui.pend, id = ui.sel, wi = ui.wi;
  if (q.k === 'move') act(R.move(s, id, q.path, q.f));
  else if (q.k === 'turn') act(R.pivot(s, id, q.f));
  else act(R.attack(s, id, wi, q.k === 'unit' ? { unit: q.id } : q.k === 'pilot' ? { pilot: q.id } : { tile: q.at }, ui.aim));
}
const DO = {
  pick: v => pickSel(v), stand: () => act(R.stand(s, ui.sel)), standinfo: () => { ui.stand = !ui.stand; refresh(); $('panel').querySelector('.laststand')?.scrollIntoView({ block: 'nearest' }); }, unpick: () => { ui.sel = null; refresh(); }, report: () => debrief(),
  back: () => { ui.look = null; if (ui.pend) ui.pend = null; else ui.mode = 'move'; ui.aim = null; refresh(); },
  weapon: v => { const on = ui.mode === 'weapon' && ui.wi === +v; ui.mode = on ? 'move' : 'weapon'; ui.wi = +v; ui.pend = null; refresh(); },
  call: async () => { if (busy) return; const ev = R.call(s), g = game; if (!ev.length) return; busy = true; save(); panel(); $('panel').style.pointerEvents = 'none'; await play(ev); if (g !== game) return; $('panel').style.pointerEvents = ''; busy = false; refresh(); }, plant: () => act(R.plant(s, ui.sel)), ow: v => act(R.overwatch(s, ui.sel, +v)), grab: v => act(R.grab(s, ui.sel, v)), extract: () => act(R.extract(s, ui.sel)),
  launch: () => { ui.mode = ui.mode === 'launch' ? 'move' : 'launch'; ui.pend = null; if (ui.mode === 'launch') { const u = R.unit(s, ui.sel); b.focus(u.x, u.y); } refresh(); }, mend: v => act(R.mend(s, ui.sel, v)),
  turn: () => { const u = R.unit(s, ui.sel); ui.mode = 'move'; ui.pend = { k: 'turn', at: { x: u.x, y: u.y }, f: u.f }; refresh(); },
  aim: v => { ui.aim = ui.aim === v ? null : v; refresh(); }, hit: v => { const o = R.unit(s, ui.look), w = H(R.unit(s, ui.sel)).weapons[+v]; Object.assign(ui, { look: null, mode: 'weapon', wi: +v, aim: null, pend: { x: o.x, y: o.y, at: { x: o.x, y: o.y }, id: o.id, k: w.area ? 'area' : 'unit' } }); refresh(); },
  go: () => go(), end: () => { if (!busy) end(); },
  start: () => { $('modal').hidden = true; refresh(); if (s.side && !busy && !s.over) enemy(); }, again: () => begin(R.newBattle(s.foe, s.bench, s.rigs, s.crew, plot()), true),
  choose: () => { const crew = R.hire(); begin(R.newBattle(s.foe, '', R.deal(undefined, crew), crew, plot())); brief(); }, deal: () => { const crew = R.hire(); rebrief(s.foe, '', R.deal(undefined, crew), crew); }, foe: v => rebrief(v, s.bench), bench: v => rebrief(s.foe, v), mission: v => rebrief(s.foe, s.bench, s.rigs, s.crew, { ...plot(), goal: v }), land: v => rebrief(s.foe, s.bench, s.rigs, s.crew, { ...plot(), map: +v }), sky: v => rebrief(s.foe, s.bench, s.rigs, s.crew, { ...plot(), sky: v || null }), guests: v => rebrief(s.foe, s.bench, s.rigs, s.crew, { ...plot(), guests: v || null }),
  title: () => title(), single: () => { const crew = R.hire(); begin(R.newBattle('tidewall', '', R.deal(undefined, crew), crew)); brief(); }, company: () => { $('modal').hidden = true; camp.open(); }, fresh: () => { $('modal').hidden = true; camp.fresh(); },
  sure: () => title(true), concede: () => sheet(`<header class="banner lost"><h1>Give up the field?</h1></header><p>Every HUSK still out there is lost. About half the pilots will slip away on foot; the rest will be taken.</p><div class="row">${btn('start', 'Fight on', '', { c: 'go' })}${btn('yield', 'Give it up')}</div>`),
  yield: () => { $('modal').hidden = true; act(R.concede(s)); },
  cine: () => { set.cine = !set.cine; keep(); menu(); }, glow: () => { set.fx = !set.fx; b.detail(set.fx); keep(); menu(); },
  speed: () => { set.fast = !set.fast; pace(); keep(); menu(); }, sound: () => { snd.toggle(); keep(); menu(); }, tips: () => { set.quiet ? coach.reset() : coach.off(); keep(); menu(); }, rules: () => menu(1), half: v => { half = v; menu(); },
};
document.addEventListener('click', e => { const t = e.target.closest('[data-do]'); if (t && !t.disabled) DO[t.dataset.do](t.dataset.v); });
document.addEventListener('click', e => { const t = e.target.closest('button'); if (!t || t.disabled) return; if (t.dataset.tip) { t.dataset.tip === 'shut' ? coach.close() : coach.off(); return $('camp').hidden ? refresh() : camp.show(); } if (!t.dataset.c) snd.play(t.classList.contains('go') ? 'confirm' : 'tap'); });
$('menu').onclick = () => menu(1);
$('zoom').onclick = () => {
  if (b.want.zoom > .4) return b.zoomBy(-1);
  b.zoomBy(1); const u = R.unit(s, ui.sel || s.active) || s.units.find(v => !v.side && v.st === 'field'); if (u) b.focus(u.x, u.y - 1, true);
};
 $('rot').onclick = () => b.turn();
addEventListener('keydown', e => {
  if (!$('modal').hidden || busy) return;
  const k = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key), d = k >= 0 && facings(ui.pend).find(z => z.f === (((k - b.want.yaw) % 4) + 4) % 4);
  if (d) { e.preventDefault(); ui.pend.f = d.f; return refresh(); }
  if (e.key === 'Escape' && s.side === 0) DO.back(); else if (e.key === 'Enter' && ui.pend && document.activeElement?.tagName !== 'BUTTON') go(); else if (e.key === 'r') b.turn(); else if (e.key === '+' || e.key === '=') b.zoomBy(.25); else if (e.key === '-') b.zoomBy(-.25);
});
function gestures(c) {
  const pts = new Map(); let moved = 0, span = 0, multi = false;
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { moved = 0; multi = false; } else { multi = true; span = 0; } });
  c.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) { moved += Math.hypot(dx, dy); if (moved > 9 && !multi) b.panBy(dx, dy); return; }
    const [m, n] = [...pts.values()], d = Math.hypot(m.x - n.x, m.y - n.y), cx = (m.x + n.x) / 2, cy = (m.y + n.y) / 2;
    if (span) b.zoomBy(Math.log(d / span) * .95, cx, cy); span = d; b.panBy(dx / 2, dy / 2);
  });
  const up = e => { const had = pts.delete(e.pointerId); if (e.type === 'pointerup' && had && !pts.size && !multi && moved <= 9) tap(e.clientX, e.clientY); span = 0; };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); b.zoomBy(-e.deltaY * .0014, e.clientX, e.clientY); }, { passive: false });
}
function tap(x, y) {
  const p = b.pick(x, y); let over = null;
  const u = ui.sel && R.unit(s, ui.sel), n = u && ui.mode === 'move' && !busy && R.reach(s, u, apOf(u)).get(p.y * R.W + p.x);
  const canStep = facingAt(p) || (R.inb(p.x, p.y) && n && n.ap && !n.pass);             // a legal move behind a standee beats the standee
  if (b.view.zoom > .35 && !canStep && !(R.inb(p.x, p.y) && R.unitAt(s, p.x, p.y))) {   // tapping a standee's body counts as tapping its tile
    const one = b.screen(1, 5).x - b.screen(0, 5).x;
    for (const u of s.units) if (u.st === 'field') { const a = b.screen(u.x, u.y), h = b.headOf(u.id); if (Math.abs(x - a.x) < Math.abs(one || 60) * .27 && y < a.y && y > lerpTop(a.y, h.y)) if (!over || u.y > over.y) over = u; }
  }
  tapTile(p, over);
}
const lerpTop = (a, h) => a + (h - a) * .8;

// ---------- sheets ----------
const sheet = (html, c = '') => { const m = $('modal'); m.className = c; m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; m.scrollTop = 0; { const d = m.querySelector('.sheet'); d.tabIndex = -1; d.focus({ preventScroll: true }); }; };
function brief(resume) {
  const em = s.units.filter(u => u.side === 1 && !u.drone), us = s.units.filter(u => !u.side && !u.cart && !u.drone);
  sheet(`<header class="banner foe" style="--f:${HUE[s.foe]};--d:${DEEP[s.foe]}"><p>${resume ? `Round ${s.round}` : { family: 'One of the families', state: 'The military', choir: 'Origin unknown' }[F().of]}</p><h1>${F().name}</h1><div class="line">${em.map(u => `<span>${mech(u.type)}${mug(u)}<small>${first(u.pilot)}</small></span>`).join('')}</div></header>
  ${resume ? '' : `<div class="houses" role="group" aria-label="Choose your enemy">${Object.entries(R.FOES).map(([k, f]) => `<button data-do="foe" data-v="${k}" aria-pressed="${k === s.foe}" class="${k === s.foe ? 'on' : ''}" style="--f:${HUE[k]};--d:${DEEP[k]}">${mech(R.regulars(k)[0].type)}<b>${f.name.replace('House ', '').replace(' Authority', '').replace('The ', '')}</b></button>`).join('')}</div>`}<p>${s.goal?.k === 'goliath' ? F().brief.split(/(?<=\.)(?<!Capt\.) /).filter(q => !/^Five|withdraw|^They (do not )?run/.test(q)).join(' ') : F().brief}</p>
  ${resume ? s.goal ? `<p class="goal">${I(GOAL[s.goal.k])}<span><b>${R.GOALS[s.goal.k][0]}.</b> ${R.GOALS[s.goal.k][1]}</span></p>` : '' : `<h2>Mission</h2><div class="opts" role="group" aria-label="Choose a mission">${Object.entries(R.GOALS).map(([k, t]) => `<button data-do="mission" data-v="${k}" aria-pressed="${k === plot().goal}">${I(GOAL[k])}${t[0]}</button>`).join('')}</div><p>${R.GOALS[plot().goal][1]}</p><h2>Battlefield</h2><div class="opts" role="group" aria-label="Choose a battlefield">${R.MAPS.map((m, i) => `<button data-do="land" data-v="${i}" aria-pressed="${i === plot().map}">${m.name}</button>`).join('')}</div><h2>Conditions</h2><div class="opts" role="group" aria-label="Choose the conditions">${[['', 'eye', 'Clear day'], ...Object.entries(R.SKIES).map(([k, t]) => [k, SKY[k], t[0]])].map(([k, i, t]) => `<button data-do="sky" data-v="${k}" aria-pressed="${k === (s.sky || '')}">${I(i)}${t}</button>`).join('')}</div>${s.sky ? `<p>${R.SKIES[s.sky][1]}</p>` : ''}<h2>Late arrivals</h2><div class="opts" role="group" aria-label="Choose who turns up late">${[['', 'squad', 'Nobody'], ['backup', 'plus', 'Enemy backup'], ...(F().hollow ? [] : [['hunter', 'trail', 'A hunter'], ['choir', 'sound', 'A Choir patrol']])].map(([k, i, t]) => `<button data-do="guests" data-v="${k}" aria-pressed="${k === (s.guests || '')}">${I(i)}${t}</button>`).join('')}</div>${s.guests === 'choir' ? F().hollow ? '' : '<p>A patrol is walking close by. Make enough noise and three Hollows come in and attack both sides. Blades are quiet.</p>' : s.guests ? `<p>${s.guests === 'hunter' && !F().hollow ? 'Somebody from elsewhere turns up with two more behind them. If they are at war with your enemy, all three sides fight.' : 'Three more arrive partway through, then another three.'} Win before then, or leave by your own edge.</p>` : ''}`}
  ${resume ? `<h2>Your squad</h2><div class="roll small">${us.map(u => `<div class="${u.st === 'field' || u.st === 'out' ? 'home' : 'dead'}">${mug(u, u.st === 'field' || u.st === 'out' ? 'out' : 'gone')}<h3>${first(u.pilot)}</h3><span>${u.st === 'field' ? H(u).name : u.st === 'out' ? 'Extracted' : 'Down'}</span></div>`).join('')}</div>` : `<h2>Your squad</h2><p>Four go, one minds the Tender. Tap who stays behind.</p><div class="squad five">${(s.crew || R.ROSTER.map(r => r[0])).map(id => R.HANDS.find(r => r[0] === id)).map(([id, was, name], i) => { const type = s.rigs?.[i] || was, off = id === s.bench, p = { id, type, pilot: name, side: 0, ...known(id), cls: R.HANDS.find(r => r[0] === id)[4], arm: R.HANDS.find(r => r[0] === id)[5] }; return `<button data-do="bench" data-v="${id}" aria-pressed="${off}" class="${off ? 'off' : ''}" style="--f:${field(p)}">${mug(p, 'out')}${mech(type)}<b>${first(name)}</b><small>${off ? 'Staying' : R.HUSKS[type].name}</small>${spec(p, type)}</button>`; }).join('')}</div><div class="row">${btn('deal', 'Deal a new squad', 'Five more pilots and machines', { i: 'turn' })}</div>`}
  <details ${resume ? '' : 'open'}><summary>Orders</summary><ul class="orders"><li>${I('squad')}<span>You activate one HUSK, then they do. Each has <b>3 AP</b>: one from the frame, one from each leg.</span></li><li>${I('aim')}<span>Move as far as your AP allows, but attack <b>once</b> per turn.</span></li><li>${I('eye')}<span>Tall objects block sight. Shoot a tower to drop it on someone.</span></li><li>${I('chart')}<span>Climb the salt shelves. Shooting down from <b>higher ground</b> improves your odds.</span></li><li>${I('hand')}<span>If a frame dies, reach the pilot before the enemy does.</span></li></ul></details>
  <div class="row">${s.camp ? '' : resume ? btn('choose', 'New battle') : btn('title', 'Back', '', { i: 'back' })}${btn('start', resume ? 'Resume battle' : 'Deploy', '', { c: 'go' })}</div>`, 'report');
}
const plot = () => ({ map: s.map || 0, goal: s.goal?.k || 'clear', sky: s.sky || null, guests: s.guests || null });
function rebrief(foe, bench, rigs = s.rigs, crew = s.crew, on = plot()) { const y = document.querySelector('.sheet')?.scrollTop; begin(R.newBattle(foe, bench, rigs, crew, on)); brief(); document.querySelector('.sheet').scrollTop = y || 0; }
const FROM = { burn: 'Missile criticals, and the middle of any blast.', shock: 'Criticals from beams and energy weapons.', leak: 'Criticals from blades.', stag: 'Criticals from hammers, fists, shields and kicks.', breach: 'Criticals from rifles, pistols and cannon.', pin: '3 or more hits from one burst.' };
let half = 'set';              // which page of the menu is open
function menu(from) {
  const ashore = !$('camp').hidden; if (from) half = from === 1 ? 'set' : ashore ? 'pan' : 'battle';
  const sw = (act, i, t, on, d) => `<button class="switch" data-do="${act}" role="switch" aria-checked="${on}">${I(i)}<span><b>${t}</b>${d}</span><i></i></button>`, page = (t, i, body, open) => `<details name="manual" ${open ? 'open' : ''}><summary>${I(i)}${t}</summary>${body}</details>`;
  sheet(`<header class="banner plain"><h1>${half === 'set' ? 'Options' : 'Field manual'}</h1></header>
  <div class="halves three" role="group" aria-label="Pages">${[['set', 'tune', 'Options'], ['battle', 'gun', 'In battle'], ['pan', 'chart', 'On the Pan']].map(([k, i, t]) => `<button data-do="half" data-v="${k}" aria-pressed="${half === k}">${I(i)}${t}</button>`).join('')}</div>
  ${half === 'set' ? `<div class="switches">${sw('sound', 'sound', 'Sound', set.sound, 'Guns, wind, engines')}${sw('speed', 'fast', 'Double speed', set.fast, 'Everything plays twice as fast')}${sw('cine', 'aim', 'Close-ups', set.cine, 'On kills, criticals and big attacks. Tap to skip one')}${sw('glow', 'burn', 'Full detail', set.fx, 'Light from gunfire and flames. Turn off if the game runs slowly')}${sw('tips', 'tip', 'Tips', !set.quiet, 'Shown once, when they matter')}</div>${ashore ? '' : `<div class="row">${s.camp ? btn('concede', 'Give up the field') : btn('again', 'Restart battle') + btn('title', 'Main menu')}</div>`}` : half === 'battle' ? `
  ${page('Missions', 'chart', `<ul class="orders">${Object.entries(R.GOALS).map(([k, t]) => `<li>${I(GOAL[k])}<span><b>${t[0]}.</b> ${t[1]}</span></li>`).join('')}</ul><p>Emptying the field always counts, unless what you came for is already lost.</p>`)}
  ${page('Action points', 'AP', '<p>Frame 1, each leg 1. Lose a leg and you lose its AP; lose both and you can only turn, attack or watch. Weapons cost 1 AP or more. Aiming at a part costs 1 extra.</p>', 1)}
  ${page('Hitting', 'aim', `<p>Each shot rolls one die. These are the usual odds at range; melee is one step better.</p>${oddsBar(3)}<p>A graze does half damage, rounded up, and can never destroy a part. A critical does half again as much. Cover, long range, evading targets and bodyguards each make the odds one step worse; attacking from behind or shooting from higher ground makes them one step better. Anything but a miss then rolls a part die, with one side for each arm and leg and two for the frame.</p><div class="faces">${['la', 'ra', 'll', 'rl', 'f', 'f'].map(p => partDie(p, 'set')).join('')}</div><p>Hits from the side strike the near limb. Hits on a missing part go to the frame.</p>`)}
  ${page('Zone of control', 'blade', `<p>A HUSK with a melee weapon controls the tiles in its reach, in <b>front</b> and to <b>both sides</b>. The ground is outlined in red for theirs and gold for yours.</p><ul class="orders"><li>${I('end')}<span><b>Stepping in stops you.</b> The move ends there. You can go on with another move if you have the AP.</span></li><li>${I('blade')}<span><b>Stepping out costs you.</b> The machine gets an <b>opportunity attack</b>: one free strike, no AP, once until its own next turn.</span></li><li>${I('trail')}<span><b>The back is open.</b> Come from behind and nobody stops you.</span></li></ul><p>Kicks, stomps, plain fists, palms, charges and shield bashes do not control ground, and neither do drones. Shock, a stagger, lining up a big attack or losing the weapon’s arm all let go of it. Being shoved out does not give a free strike.</p>`)}
  ${page('Status effects', 'burn', `<p>Hit hard enough and a weapon leaves something behind. Unless it says otherwise, a status lasts to the end of the machine’s next turn.</p><ul class="orders ills">${Object.entries(R.STATUS).map(([k, t]) => `<li class="x-${k}">${I(k)}<span><b>${t[0]}.</b> ${t[1]} <em>${FROM[k]}</em></span></li>`).join('')}</ul><p>Smoke marks a part that is gone.</p>`)}
  ${page('Weight', 'w3', `<p>Every machine is one of three weights. Goliaths are something else.</p><ul class="orders">${Object.entries(R.SIZE).map(([k, t]) => `<li>${I(CLS[k] || 'w3')}<span><b>${t[0]}.</b> ${t[1]}</span></li>`).join('')}</ul>`)}
  ${page('Specialties', 'crew', `<p>Every pilot knows one weight of machine and one kind of weapon best. The marks by their name light up when their machine suits them.</p><ul class="orders">${Object.entries(R.CLASS).map(([k, t]) => `<li>${I(CLS[k])}<span><b>${t[0]} machines.</b> ${t[1]}</span></li>`).join('')}${Object.entries(R.ARMS).map(([k, t]) => `<li>${I(ARM[k])}<span><b>${t[0]}.</b> ${t[1]}</span></li>`).join('')}</ul>`)}
  ${page('Ground', 'trail', '<p>Low rubble costs 2 movement and gives cover. Tall objects block sight. Any ranged or melee attack topples a coral tower or pylon away from you, up to 2 tiles. Hulls and containers never come down. Houses and sheds take two explosions: the first tears them open, the second leaves rubble.</p>')}
  ${page('Height', 'chart', '<p>Salt shelves stand one or two levels up. Climbing a level costs 1 extra movement, stepping down is free (House Marrow climbs free too), and nobody can climb or drop two levels at once. Ground higher than both HUSKs blocks sight, and a ledge right in front of the target gives cover. Melee reaches one level up or down. Shoving someone off a ledge does 1 damage to a leg per level.</p>')}
  ${page('Health', 'repair', '<p>The marker over each HUSK is its body: frame in the middle, arms either side, legs below. Each bar drains as that part is hit, and a lost part is an empty red outline. A shield arm is pale. </p><p>A <b>steel plate</b> on a part takes its number off the damage of every hit there, then drops by 1. A plate worth 3 stops 3, then 2, then 1. At 0 it is destroyed until you repair the machine. Weapons marked <b>Breach</b> treat a plate as worth 1 less, and still wear it down by 1. Lots of small hits wear plates down fastest. Zoom in to read the numbers on the field. Fire gets past them. The arms swap sides when the HUSK faces you, so each bar sits over the arm you see.</p>')}
  ${page('Big attacks', 'aim', `<p>Some heavy machines line up one huge attack instead of a normal one. The tiles it will hit are hatched in red, and it lands <b>as the next round ends</b>. Everything on them is hit, theirs included.</p><ul class="orders">${Object.entries(R.BIG).map(([k, q]) => `<li>${I('aim')}<span><b>${q.name}</b> (${R.HUSKS[k].name}). Hits ${q.text}, for ${q.dmg}.</span></li>`).join('')}</ul><p>Move off, or stop it: destroy the machine, take off the arm it needs, shock it, or shove it off its tile.</p>`)}
  ${page('Last stands', 'burn', `<p>When a frame is down to about a third, its pilot can make one last stand. The pilot\u2019s panel gives the exact number. It is free, works once a battle, and leaves the machine 1 AP short next turn. What it does depends on the pilot’s habit. Named enemies do it too.</p><ul class="orders">${Object.entries(R.STANDS).map(([k, t]) => `<li>${I('burn')}<span><b>${t[0]}</b> (${R.HABITS[k].name}). ${t[1]} ${t[3]}</span></li>`).join('')}</ul>`)}
  ${page('Drones', 'drone', `<p>Every House Lodestar machine carries one drone, and so does any you capture. Sending it out costs <b>1 AP, once a battle</b>. It is ready from the next round, has 2 AP, and takes its own turn like any machine.</p><ul class="orders">${Object.entries(R.DRONES).map(([k, d]) => `<li>${I(k === 'chandler' ? 'repair' : weaponIcon(d.weapons[0]))}<span><b>${d.name}</b>, ${d.role.toLowerCase()} (${R.HUSKS[Object.keys(R.HUSKS).find(h => R.HUSKS[h].bay === k)].name}). ${k === 'chandler' ? 'Restores 2 HP to a damaged part next to it. It cannot bring back a lost one.' : `${d.weapons[0].name}. ${d.weapons[0].note}.`}</span></li>`).join('')}</ul><p>A drone has one body and no limbs. <b>Bring down the machine that sent it and it stops.</b> Drones cannot hold ground, carry pilots or set charges. Yours come back rebuilt after every battle.</p>`)}
  ${page('Noise', 'sound', '<p>When a Choir patrol is close by, a <b>noise bar</b> shows under the round count. Guns, blasts, wrecks and falling towers fill it, and your own noise counts double. When it is full, three Hollows arrive 2 rounds later and attack <b>both sides</b>. They have to be beaten too, or you can leave by your own edge. In a campaign, patrols show on the map as violet marks, and turn toward gunfire at night.</p><p>Hollows go by sound. Firing any gun, overwatch included, marks a HUSK <b>Loud</b> until its next turn, and Hollows can strike it at any range. Everyone else they only notice within 3 tiles. A falling tower distracts every Hollow for its next turn.</p>')}
  ${page('Late arrivals', 'plus', `<p>Enemies can call for backup, and anyone tracking you may turn up mid-fight. The closer they are on your trail, the likelier it is. A family hunter sides with any family. An Authority hunter who walks in on a family, or the other way round, <b>fights everyone</b>, you first.</p><p>They come in threes, and backup comes twice. <b>Finish the job before they land, or get out:</b> any HUSK on your own edge can leave for 1 AP.</p><p>You get ${R.LEAD} rounds of warning. The tiles they will arrive on are marked, with a dot for each round left. <b>Stand on a marked tile</b> to hold that machine off for a round, ${R.HOLD} rounds at most.</p><p>Once they signal, you can call one pilot from the Tender. A hunter stays to fight even when the others break off.</p>`)}
  ${page('Night and storms', 'moon', `<ul class="orders">${Object.entries(R.SKIES).map(([k, t]) => `<li>${I(SKY[k])}<span><b>${t[0]}.</b> ${t[1]}</span></li>`).join('')}</ul><p>The bright outline is how far the machine you have picked can see. Hollows go by sound, so night does not slow them, but a storm does.</p>`)}
  ${page('Dusk', 'trail', `<p>At round ${R.DUSK} the light goes and the enemy breaks off; at night, it is the sunrise that sends them home. By round ${R.DUSK + 5} any still standing have slipped away.</p>`)}
  ${page('Pilots', 'crew', '<p>A destroyed HUSK ejects its pilot. Rescue or capture from an adjacent tile for 1 AP. Blasts and falling towers kill anyone on foot. Move a HUSK to your bottom row to extract it.</p>')}
  ${page('Camera', 'eye', '<p>Drag to pan, pinch or scroll to zoom and tilt. Tap an enemy to inspect it. Tap your selected HUSK to turn it in place.</p>')}
  ` : `
  ${page('Who is who', 'crew', `<ul class="orders">${Object.entries(R.SIDES).map(([k, t]) => `<li>${I({ family: 'squad', state: 'aim', choir: 'sound' }[k])}<span><b>${t[0]}.</b> ${t[1]}</span></li>`).join('')}</ul><p>On the Pan, ground changes hands at night as they fight each other. A fight over open salt leaves a wreck behind.</p>`)}
  ${page('Territory and standing', 'trail', `<p>When two sides fight over ground near you, it shows on the chart in both their colours. You have until it is settled to get there.</p><ul class="orders"><li>${I('squad')}<span><b>Take a side.</b> They put two machines under your orders. Win and they get the ground, you get paid, and they think better of you. The other side does not.</span></li><li>${I('aim')}<span><b>Fight them both.</b> More loot, and nobody thanks you.</span></li><li>${I('cargo')}<span><b>Salvage the edges.</b> No fight if nobody sees you. Each trip is riskier than the last.</span></li></ul><p><b>Strength</b> is separate from what they think of you. It rises and falls as the war goes on, and as you beat them. A strong side\u2019s missions are a step harder, and the strongest one that is not your friend meets you at the tide.</p><p><b>Friends</b> sell cheap, open their armouries, call off their hunters and raiders, and answer when you call for help. <b>Enemies</b> charge more and send more machines. The families stand together against the Authority, so helping it costs you with all of them.</p>`)}
  ${page('High tide', 'storm', `<p>When the sea comes back, everyone wants the same high ground. Who you meet there depends on what you did.</p><ul class="orders"><li>${I('aim')}<span><b>The strongest side</b> that is not your friend is always there.</span></li><li>${I('trail')}<span><b>Sworn enemies</b> bring 2 more machines, and up to two of your hunters turn up among the rest.</span></li><li>${I('hand')}<span><b>Friends</b> send up to 2 machines, under your orders. Hold the ground together and they think better of you.</span></li></ul><p><b>The war</b>, on the chart, shows who would come if the tide were tonight.</p>`)}
  ${page('Days and nights', 'moon', `<p>A day is ${DAY} watches: ${HALF} of daylight, then ${HALF} of night. Most jobs take one.</p><ul class="orders"><li>${I('sun')}<span><b>By day</b> you can rest the crew, and driving leaves tracks for hunters to follow.</span></li><li>${I('moon')}<span><b>By night</b> fights are in the dark, raiders are bolder, and driving leaves no tracks. Every watch you leave unspent is slept through and eases 1 strain. Work until dawn and nobody sleeps.</span></li></ul>`)}
  ${page('Difficulty', 'aim', `<p>Every mission has its own difficulty and its own number of machines, shown before you go. <b>Neither changes with who you bring.</b> You can take up to ${SQUAD}.</p><ul class="orders">${LEVELS.map((t, i) => i ? `<li>${I('squad')}<span><b>${t}.</b> ${COUNT[i]} HUSKs. Bring ${SUITS[i]}${i > 4 ? ' of your best' : ''}.</span></li>` : '').join('')}</ul><p>Harder ones have tougher frames and better pilots, and leave more behind. From ${LEVELS[4]} up, some of them come <b>shielded</b>, with a steel plate on every part. You are told who, and beating one can win you its plating. Each mission says why it is as hard as it is. The usual reasons are how well known you are, how <b>strong</b> that side is, whether it counts you an enemy, and the tide.</p>`)}
  ${page('Teams', 'squad', '<p>Anyone with a machine can be sent out without the Tender. <b>Errands</b> always come off and are done by morning. <b>Missions</b> show the odds before you send anyone: more pilots, higher ranks, sound machines and the right specialties all help. <b>A team earns the salvage, fuel and parts you would</b>, and its wins count the same with everyone who hears about them. Only a squad you lead brings back prisoners and whole machines. A team that fails comes home damaged, and one of them may be captured. Nobody dies on an away job.</p><p>Teams can also guard a load, stand picket against hunters, scout signals from afar, and salvage the edges of a dispute.</p><p>While they are out you cannot use them, and one machine always has to stay.</p>')}
  ${page('Loot and parts', 'repair', `<p>Win a fight and your crew may cut a weapon or a part off what is left. The rack in the Hold takes ${RACK}. Fit them in the Bay.</p><p><b>Weapons</b> replace one held the same way: one hand for one hand, two for two. Light machines cannot carry heavy arms. Each machine also takes <b>two parts</b>, never two the same.</p>${[[1, `Built in the workshop, ${BUILD} salvage each`], [0, 'Found in wreckage, or sold in the city of whoever makes them']].map(([own, t]) => `<h3>${t}</h3><ul class="orders">${Object.entries(GEAR).filter(([k]) => BASIC.includes(k) == own).map(([k, t]) => `<li>${I('plus')}<span><b>${t[0]}.</b> ${t[1]}${own ? '' : ` ${R.FOES[Object.keys(HOUSE).find(f => HOUSE[f].includes(k))].name}.`}</span></li>`).join('')}</ul>`).join('')}`)}
  ${page('Who is coming', 'trail', `<p>The Tender lists everyone who might turn up tonight.</p><ul class="orders"><li>${I('trail')}<span><b>Hunters</b> follow your trail and gain steps every night, more if you drove by day or fought. Every three steps they are a stage closer, one stage a night at most. At nine they ambush you. Cover your tracks, stand picket, sleep behind a town\u2019s walls, or trap them first.</span></li><li>${I('cargo')}<span><b>Raiders</b> want a load worth stealing. A team guarding it halves the odds, two machines halve them again, and with guards or scouts out, nobody can surprise you.</span></li><li>${I('sound')}<span><b>Choir patrols</b> within 2 moves walk into any loud fight. Fight quietly, or fight somewhere else.</span></li></ul>`)}
  ${page('Rooms and Aces', 'tender', `<p>Every room of the Tender can be built up twice. An <b>Ace</b> who leaves the cockpit takes one over for good, and gets more out of it the further it is built.</p><ul class="orders">${Object.values(POSTS).map(t => `<li>${I(UPGRADES[t[2]][1])}<span><b>${UPGRADES[t[2]][0]}, ${t[0].toLowerCase()}.</b> ${t[1]} Once built: ${t[3][0].toLowerCase() + t[3].slice(1)}</span></li>`).join('')}</ul>`)}
  `}
  <div class="row">${ashore ? btn('shut', 'Close', '', { c: 'go', k: 'c' }) : btn('start', 'Close', '', { c: 'go' })}</div>`, 'manual');
}
let told = null; const wrap = async g => { await wait(700); if (g === game && told !== s) debrief(); };      // once per battle, even if the button was quicker
function debrief() {
  told = s;
  snd.play(verdict(s)[0] === 'lost' || (s.goal?.lost && s.over !== 'held') ? 'lost' : 'won'); snd.ambient(null);
  if (s.camp) return camp.after(s);
  const P = id => s.pilots.find(p => p.id === id), esc = s.units.filter(u => u.side === 1 && !u.drone && (u.st === 'out' || u.st === 'field')), us = s.units.filter(u => !u.side && !u.cart && !u.drone);
  const n = {}; for (const q of s.notes) if (q.k === 'habit') { const o = R.unit(s, q.by); if (!o.side) n[o.id] = (n[o.id] || 0) + 1; } const top = Object.entries(n).sort((a, c) => c[1] - a[1])[0];
  const falls = s.notes.filter(q => q.k === 'topple' && !R.unit(s, q.by).side).length;
  const learned = [top && `${R.unit(s, top[0]).pilot}'s habit: ${R.HABITS[R.unit(s, top[0]).habit].name.toLowerCase()}`, falls > 1 && 'that you drop towers on people'].filter(Boolean);
  const fate = u => u.st === 'hauled' ? `HUSK and pilot hauled off by ${R.unit(s, u.by).pilot}. Expect to see that machine again.` : u.st === 'down' ? { dead: 'Killed. Their bunk stays empty.', captured: `Taken by ${F().name}.`, safe: 'HUSK lost, pilot recovered.' }[P(u.id).st] : `${u.st === 'out' ? 'Extracted' : 'Walked home'}. ${(n => `${n || 'No'} ${n === 1 ? 'part' : 'parts'} lost`)(R.PARTS.filter(p => !u.hp[p]).length)}${u.downs ? `, ${u.downs} ${u.downs > 1 ? 'kills' : 'kill'}` : ''}.`;
  const grudge = (u, i) => {
    const mates = s.notes.filter(q => (q.k === 'killed' || q.k === 'down') && !R.unit(s, q.by).side && R.unit(s, q.of)?.side === 1 && q.of !== u.id).sort((a, c) => (c.k === 'killed') - (a.k === 'killed')), m = mates[i % Math.max(1, mates.length)];
    const scar = R.PARTS.find(p => !u.hp[p]);
    const stole = s.notes.find(q => q.k === 'haul' && q.by === u.id);
    return `${stole ? `Now owns ${R.unit(s, stole.of).pilot}'s ${H(R.unit(s, stole.of)).name}.` : m ? (m.k === 'killed' ? `Saw ${R.unit(s, m.by).pilot} kill ${R.unit(s, m.of).pilot}.` : `Wants ${R.unit(s, m.by).pilot} for downing ${R.unit(s, m.of).pilot}.`) : 'Reported your position.'} ${scar ? `Left a ${R.PART_NAME[scar].toLowerCase()} in the salt.` : ''} ${learned.length ? `Learned ${learned[i % learned.length]}.` : ''}`; };
  const caps = s.pilots.filter(p => p.side && p.st === 'captured');
  const row = (u, t) => `<div class="file">${mug({ ...u, foe: u.side ? foeOf(u) : null })}<p><b>${u.pilot}</b>${t}</p></div>`, state = u => u.st === 'hauled' ? 'held' : u.st === 'down' ? { dead: 'dead', captured: 'held', safe: 'home' }[P(u.id).st] : 'home';
  sheet(`<header class="banner ${verdict(s)[0]}"><p>${s.round === 1 ? 'One round' : s.round + ' rounds'} against ${F().name}</p><h1>${verdict(s)[1]}</h1></header><p>${s.goal?.k === 'escort' && s.goal.lost ? 'The hauler never made it. ' : ''}${s.over === 'held' ? 'You hold the field, its wrecks and anyone left on foot.' : `${F().name} holds the field.`}</p>
  <div class="roll">${us.map(u => { const k = state(u); return `<div class="${k}">${mug(u, k === 'dead' ? 'gone' : k === 'held' ? 'barred' : 'out')}<h3>${u.pilot}</h3><span>${{ dead: 'Killed', held: 'Captured', home: 'Came back' }[k]}</span><p>${fate(u)}</p></div>`; }).join('')}</div>
  ${caps.length ? `<h2>In your hold</h2><p>${caps.map(p => p.name).join(', ')}.</p>` : ''}
  ${F().hollow && esc.length ? `<h2>Still walking</h2><p>${esc.length} ${esc.length === 1 ? 'Hollow stands' : 'Hollows stand'} where the guns stopped, facing the last sound they heard.</p>` : esc.length ? `<h2>${s.over === 'held' ? 'They got away' : 'They will be looking for you'}</h2>${esc.map((u, i) => row(u, grudge(u, i))).join('')}` : ''}
  <div class="row">${btn('choose', 'Change enemy')}${btn('again', 'Fight again', '', { c: 'go' })}</div>`, 'report');
}

function title(sure) {
  snd.ambient('salt'); const old = camp.saved(), gone = camp.past();
  sheet(`<h1 class="sr">HUSK</h1><div class="menu">${sure ? `<h2>Start over?</h2><p>This retires ${esc(old?.name || 'your company')} for good. Its pilots, machines and rivals are gone.</p>${btn('title', 'Keep them', '', { c: 'go' })}${btn('fresh', 'Start over')}`
    : `${old ? '' : '<p>The sea has been held back for sixty years, and it is coming home. Run a company of salvaged war machines, and stay ahead of the water and the people you leave alive.</p>'}
    ${old ? `<button class="btn go cont" data-do="company"><span class="busts">${old.pilots.filter(p => !p.away).slice(0, 3).map(p => mug(p)).join('')}</span><span>Continue<small>${esc(old.name)}, day ${old.day}</small></span></button>` : btn('fresh', 'Start a company', 'Five pilots and a crawler', { c: 'go' })}
    <div class="row">${old ? btn('sure', 'New company') : ''}${btn('single', 'Single battle')}${gone.length ? `<button class="btn" data-c="page" data-v="0"><span>Past companies<small>${esc(gone[0].name)}</small></span></button>` : ''}</div>`}</div>`, 'title');
  const cv = document.createElement('canvas'); cv.id = 'poster'; cv.setAttribute('aria-hidden', 'true'); $('modal').prepend(cv); const draw = () => { if (cv.isConnected) poster(cv, b.maps); else removeEventListener('resize', draw); }; draw(); document.fonts.load('80px Stencil').then(draw); addEventListener('resize', draw);
}

// ---------- boot ----------
const bed = () => snd.ambient(s.sky === 'storm' ? 'storm' : F().hollow ? 'choir' : 'salt');
function begin(st, skip) {
  game++; s = st; mem = recall(); $('radio').className = ''; busy = false; Object.assign(ui, { sel: null, mode: 'move', pend: null, look: null, aim: null });
  $('panel').style.pointerEvents = ''; $('dice').classList.remove('on'); for (const t of tags.values()) t.remove(); tags.clear(); for (const q of pops.splice(0)) q.el.remove(); document.body.dataset.foe = s.foe; b.reset(); b.sync(s); refresh(); save();
  bed(); if (skip) DO.start();
}
try {
  const maps = await loadTextures(ART); mix(maps.free); b = new Board($('stage'), maps); b.onframe = frame; if (!set.fx) b.detail(false); pace(); b.sound = (n, p, x) => snd.play(n, p ? b.screen(p.x, p.y).x / innerWidth : null, x); gestures($('stage'));
  const old = load(); begin(old || R.newBattle());
  camp = Tender({ snd, coach, $, sheet, title, maps: b.maps, begin: st => { begin(st); DO.start(); }, drop: () => localStorage.removeItem(KEY), manual: () => menu(1) }); coat(camp.saved()?.coat || COAT); b.resize(); addEventListener('resize', () => { b.resize(); pad(); });
  document.fonts?.ready.then(pad); 
  if (old?.camp && camp.saved()?.contact) old.over ? debrief() : brief(true); else if (old && !old.camp && (old.round > 1 || old.active || old.units.some(u => u.acted))) brief(true); else title();
  if (location.hash === '#debug') window.husk = { get s() { return s; }, play, tap: () => { hurry = true; pace(); wide(); }, b, ui, R, camp, debrief, refresh, snd, set, coach, demo: () => { const u = s.units[0]; note(`${first(u.pilot)} brings down Oda`, 0, u); dice({ need: 3, to: s.units.find(v => v.side).id, shots: ['hit', 'miss', 'critical', 'graze'].map((g, i) => ({ g, hit: g !== 'miss', part: g === 'miss' ? null : R.PARTS[i], loc: 1 })) }, H(u).weapons[0], u); }, get busy() { return busy; } };
} catch (err) {
  $('who').textContent = 'The board could not load'; $('sub').textContent = 'This game needs WebGL. Try another browser.'; console.error(err);
}
