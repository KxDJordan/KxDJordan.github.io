// The chart you can push around: a window on the Pan that follows the Tender, can be dragged anywhere, and folds out to show the whole world.
import * as C from './camp.js';
import { painter, spot, berth, behind, MW, MH, TOP, CW, CH, BIT } from './chart.js';
import { HUE, DEEP, esc, mug, I } from './ui.js';

const line = l => l.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '), pc = p => `left:${p.x / MW * 100}%;top:${p.y / MH * 100}%`, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// look(): what the Tender's screens know: { c, at, way, today, pin(z), name(f), cargo }.
export function Chart({ maps, crawler, look, pick, still }) {
  const pan = document.createElement('div'), art = painter(maps); let cam = null, live = null, all = false, drag = null, skip = false, timer = 0;
  pan.className = 'pan'; pan.innerHTML = `<div class="world"><div class="lands"></div><div class="sea"><span></span></div><div class="live"></div><div class="tender">${crawler}</div></div><div class="edges"></div><p class="sky"></p><div class="mapbtns"></div>`;
  const $ = q => pan.querySelector(q), world = $('.world'), lands = $('.lands'), box = $('.live'), edges = $('.edges'), tender = $('.tender');
  const size = () => { const w = pan.clientWidth, h = pan.clientHeight; return { w, h, s: all ? Math.min(w / MW, h / MH) : w < 560 ? w / 530 : Math.min(1.12, w / 540) }; };
  const eye = () => { const { c } = look(), { w, h, s } = size(), p = cam || spot(C.here(c)); return all ? { x: MW / 2, y: MH / 2 } : { x: clamp(p.x, w / 2 / s, MW - w / 2 / s), y: clamp(p.y, h / 2 / s, MH - h / 2 / s) }; };
  // Put the camera where it belongs, and hang a marker on the edge for everything worth knowing about that is out of sight.
  function aim() {
    const { w, h, s } = size(); if (!w) return; const e = eye(), tx = w / 2 - e.x * s, ty = h / 2 - e.y * s; world.style.width = MW * s + 'px'; world.style.height = MH * s + 'px'; world.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0)`;
    const used = [], c = look().c, me = spot(C.here(c)); for (const el of edges.children) { const X = +el.dataset.x * s + tx, Y = +el.dataset.y * s + ty, out = !all && (X < 6 || X > w - 6 || Y < 12 || Y > h - 6); el.hidden = !out; if (!out) continue; const top = Y < 12; let x = clamp(X, 36, w - 36), y = clamp(Y, 26, h - (X > w - 230 ? 82 : 26)); const low = y > h / 2, side = X < 6 || X > w - 6;
      for (let i = 0; i < 6 && used.some(u => Math.abs(u[0] - x) < 66 && Math.abs(u[1] - y) < 36); i++) if (side && !top) y += low ? -38 : 38; else x = x > w / 2 ? x - 68 : x + 68;
      used.push([x, y]); el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.setProperty('--a', Math.atan2(Y - y, X - x) + 'rad'); }
    const lost = !all && (Math.abs(me.x - e.x) * s > w / 2 - 20 || Math.abs(me.y - e.y) * s > h / 2 - 20); $('[data-map=home]')?.toggleAttribute('hidden', !lost);
  }
  const squares = (e, pad) => { const { w, h, s } = size(), l = [], a = Math.floor((e.x - w / 2 / s - pad) / BIT), b = Math.floor((e.x + w / 2 / s + pad) / BIT), t = Math.floor((e.y - h / 2 / s - pad) / BIT), u = Math.floor((e.y + h / 2 / s + pad) / BIT); for (let y = Math.max(0, t); y <= Math.min(Math.ceil(MH / BIT) - 1, u); y++) for (let x = Math.max(0, a); x <= Math.min(Math.ceil(MW / BIT) - 1, b); x++) l.push([x, y]); return l; };
  function ground(e = eye()) {
    const { c } = look(); if (all) { const w = art.whole(c); if (w.parentNode !== lands) lands.append(w); return; } lands.querySelector('.whole')?.remove(); for (const [x, y] of squares(e, 0)) { const cv = art.bit(c, x, y); if (cv.parentNode !== lands) lands.append(cv); }
    // the squares next door are painted while nothing else is going on
    clearTimeout(timer); const more = () => { if (all || drag || !pan.isConnected) return; const n = squares(eye(), 170).find(([x, y]) => !art.has(x, y)); if (!n) return; const cv = art.bit(look().c, ...n); lands.append(cv); timer = setTimeout(more, 60); }; timer = setTimeout(more, 160);
  }
  const cell = (z, v) => { const { c, at, pin, name, cargo } = v, zs = c.signals.filter(k => k.x === z.x && k.y === z.y), mine = z.x === c.x && z.y === c.y, far = C.far(z, c), town = C.SETTLED[z.kind], load = cargo && cargo.x === z.x && cargo.y === z.y;
    return `<button class="sec ${town ? z.kind : ''} ${at.x === z.x && at.y === z.y ? 'sel' : ''}" style="${pc(spot(z))};--o:${HUE[z.owner] || '#e9a93a'}" data-c="sec" data-v="${z.x},${z.y}" aria-label="${z.name}, ${C.PLACES[z.kind]}${z.owner ? `, ${name(z.owner)}` : ''}${mine ? ', the Tender is here' : `, ${far} ${far === 1 ? 'move' : 'moves'}`}${load ? ', your cargo goes here' : ''}${zs.map(k => `, ${C.SIGNALS[k.kind][0]}, ${k.days} ${k.days === 1 ? 'day' : 'days'} left`).join('')}">${zs.map(pin).join('')}${load ? `<em class="load">${I('cargo')}<u>${cargo.by - c.day}d</u></em>` : ''}<b>${z.name}</b></button>`; };
  // Everything that can change between two taps, for the part of the world in view.
  function draw() {
    const v = look(), { c, way, today } = v, e = eye(), here = spot(C.here(c)), see = C.sight(c); live = e; pan.classList.toggle('all', all); pan.classList.toggle('fogged', c.wx === 'fog');
    const cx = Math.floor(e.x / CW), cy = Math.floor((e.y - TOP) / CH), near = all ? c.chart.filter(z => C.SETTLED[z.kind] || c.signals.some(k => k.x === z.x && k.y === z.y)) : c.chart.filter(z => Math.abs(z.x - cx) <= 5 && Math.abs(z.y - cy) <= 5);
    const X = all ? 0 : e.x - 6 * CW, Y = all ? 0 : e.y - 6 * CH, W = all ? MW : 12 * CW, H = all ? MH : 12 * CH, old = (c.path || []).map(([x, y]) => spot(C.place(c, x, y))), ringed = `x="${(c.x - see) * CW - 4}" y="${TOP + (c.y - see) * CH - 4}" width="${(see * 2 + 1) * CW + 8}" height="${(see * 2 + 1) * CH + 8}" rx="60"`;
    const lands2 = all ? ['tidewall', 'marrow', 'cordite', 'lodestar'].filter(f => c.chart.some(z => z.kind === 'city' && z.home === f)).map(f => { const p = spot(c.chart.find(z => z.kind === 'city' && z.home === f)); return `<text class="land" x="${clamp(p.x, 340, MW - 340)}" y="${f === 'tidewall' ? p.y + 330 : p.y - 170}" fill="${DEEP[f]}">${v.name(f).replace('House ', '').replace(' Authority', '')}</text>`; }).join('') : '';
    box.innerHTML = `<svg class="over" style="${pc({ x: X, y: Y })};width:${W / MW * 100}%;height:${H / MH * 100}%" viewBox="${X} ${Y} ${W} ${H}" aria-hidden="true">${lands2}
      ${c.wx === 'fog' && !all ? `<defs><radialGradient id="haze" gradientUnits="userSpaceOnUse" cx="${here.x}" cy="${here.y}" r="330"><stop offset=".42" stop-color="#e4eceb" stop-opacity="0"/><stop offset=".78" stop-color="#e4eceb" stop-opacity=".7"/></radialGradient></defs><rect x="${X}" y="${Y}" width="${W}" height="${H}" fill="url(#haze)"/>` : ''}
      ${!all && c.signals.some(z => !z.seen && C.far(z, c) <= see) ? `<rect class="see" ${ringed}/>` : ''}${c.event || all || !c.watch ? '' : near.filter(z => C.far(z, c) === 1).map(z => { const p = spot(z); return `<ellipse class="ring" cx="${p.x}" cy="${p.y + 22}" rx="38" ry="15"/>`; }).join('')}
      ${old.length ? `<polyline class="ruts" points="${line([...old, here])}"/>` : ''}${way.length ? `<polyline class="way under" points="${line([here, ...way.map(spot)])}"/><polyline class="way" points="${line([here, ...way.map(spot)])}"/>${all ? '' : way.map((z, i) => { const p = spot(z); return `<circle class="${i < today ? 'now' : 'later'}" cx="${p.x}" cy="${p.y}" r="${i === way.length - 1 ? 0 : 8}"/>`; }).join('')}` : ''}</svg>${near.map(z => cell(z, v)).join('')}${C.patrols(c).map(p => `<i class="prowl" style="${pc(spot(C.place(c, p.x, p.y)))}" role="img" aria-label="Choir patrol at ${C.place(c, p.x, p.y).name}">${I('sound')}</i>`).join('')}${all ? '' : C.rivals(c).filter(r => r.rival.trail > 0).map((r, i) => { const p = behind(c, r, C.stage(r)), z = spot(C.place(c, p.x, p.y)); return `<button class="tail s${C.stage(r)}" style="${pc({ x: clamp(z.x + 34 - i * 12, 26, MW - 26), y: z.y + 20 - i * 26 })}" data-c="view" data-v="hunters" aria-label="${esc(r.name)} is hunting you: ${C.STAGES[C.stage(r)]}">${mug(r)}</button>`; }).join('')}`;
    const go = c.cargo, marks = [...c.signals.map(z => [z, v.pin(z), C.SIGNALS[z.kind][0]]), ...(go ? [[go, `<em class="load">${I('cargo')}<u>${go.by - c.day}d</u></em>`, 'Your cargo']] : [])];
    edges.innerHTML = marks.map(([z, html, t]) => { const q = C.place(c, z.x, z.y), p = spot(q); return `<button class="edge" data-c="find" data-v="${z.x},${z.y}" data-x="${p.x}" data-y="${p.y}" aria-label="${t} at ${q.name}">${html}<i></i></button>`; }).join('');
    const park = berth(C.here(c)); tender.style.left = park.x / MW * 100 + '%'; tender.style.top = park.y / MH * 100 + '%'; $('.sea').style.height = (70 + 62 * Math.max(0, 1 - c.left / C.TIDE)) / MH * 100 + '%'; const wx = c.wx && C.TIDES[c.wx]; $('.sky').innerHTML = c.left < 4 ? `<b class="hot">The sea is ${c.left} ${c.left === 1 ? 'day' : 'days'} away</b>` : wx ? wx[0] : ''; $('.sky').hidden = !$('.sky').innerHTML;
    $('.mapbtns').innerHTML = `<button data-map="home" hidden aria-label="Find the Tender">${I('tender')}</button><button data-map="all" aria-pressed="${all}">${I(all ? 'near' : 'chart')}<span>${all ? 'Close up' : 'Whole map'}</span></button>`;
  }
  // The element outlives every redraw of the screen around it, so the ground is never painted twice.
  function mount(slot) { slot.replaceWith(pan); const c = look().c; pan.className = `pan w${[0, 0, 0, 1, 2, 3, 3][c.watch]} ${c.wx || ''}`; world.classList.remove('glide'); draw(); ground(); aim(); }
  const glide = () => { if (still) return; pan.offsetWidth; world.classList.add('glide'); };
  function show(p, always) { const { w, h, s } = size(), e = eye(); if (!always && Math.abs(p.x - e.x) * s < w / 2 - 34 && Math.abs(p.y - e.y) * s < h / 2 - 34) return; cam = p; ground(); draw(); glide(); aim(); }
  // One leg of a journey: the Tender drives and the world slides past underneath it.
  async function drive(from, to) {
    cam = null; all = false; const p = spot(to), was = spot(from); ground(p); if (still) return; pan.classList.remove('all'); tender.classList.add('go'); tender.classList.toggle('west', p.x < was.x); pan.offsetWidth; world.classList.add('glide', 'steady'); const park = berth(to); tender.style.left = park.x / MW * 100 + '%'; tender.style.top = park.y / MH * 100 + '%'; aim(); await new Promise(z => setTimeout(z, 620)); tender.classList.remove('go'); world.classList.remove('steady');
  }
  pan.addEventListener('pointerdown', ev => { if (all || (ev.button && ev.pointerType === 'mouse') || drag) return; const e = eye(); drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, e, on: false }; skip = false; });
  pan.addEventListener('pointermove', ev => { if (ev.pointerId !== drag?.id) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; if (!drag.on) { if (Math.hypot(dx, dy) < 9) return; drag.on = true; try { pan.setPointerCapture(ev.pointerId); } catch {} world.classList.remove('glide'); pan.classList.add('held'); }
    const { s } = size(); cam = { x: drag.e.x - dx / s, y: drag.e.y - dy / s }; cam = eye(); if (Math.abs(cam.x - live.x) > CW * 1.5 || Math.abs(cam.y - live.y) > CH * 1.5) draw(); ground(); aim(); });
  const up = ev => { if (ev.pointerId !== drag?.id) return; skip = drag.on; drag = null; pan.classList.remove('held'); if (skip) { draw(); ground(); aim(); setTimeout(() => skip = false, 60); } }; pan.addEventListener('pointerup', up); pan.addEventListener('pointercancel', up);
  pan.addEventListener('click', ev => {
    if (skip) { skip = false; ev.stopPropagation(); ev.preventDefault(); return; } const b = ev.target.closest('[data-map]')?.dataset.map;
    if (b) { ev.stopPropagation(); if (b === 'home') show(spot(C.here(look().c)), true), cam = null; else { all = !all; world.classList.remove('glide'); draw(); ground(); aim(); } return; }
    if (!all) return; ev.stopPropagation(); const on = ev.target.closest('.sec')?.dataset.v.split(',').map(Number), r = world.getBoundingClientRect(), x = on ? on[0] : clamp(Math.floor((ev.clientX - r.left) / r.width * MW / CW), 0, C.WW - 1), y = on ? on[1] : clamp(Math.floor(((ev.clientY - r.top) / r.height * MH - TOP) / CH), 0, C.WH - 1); all = false; cam = spot(C.place(look().c, x, y)); pick(x, y);
  }, true);
  pan.addEventListener('focusin', ev => { const v = ev.target.matches('.sec:focus-visible') && ev.target.dataset.v; if (v && !all && !drag) { const [x, y] = v.split(',').map(Number), p = spot(C.place(look().c, x, y)), { w, h, s } = size(), e = eye(); if (Math.abs(p.x - e.x) * s > w / 2 - 30 || Math.abs(p.y - e.y) * s > h / 2 - 30) { cam = p; ground(); glide(); aim(); } } });
  addEventListener('resize', () => { if (pan.isConnected) { draw(); ground(); aim(); } });
  return { mount, drive, reveal: q => show(spot(q)), centre: q => show(spot(q), true), follow: () => { cam = null; all = false; } };
}
