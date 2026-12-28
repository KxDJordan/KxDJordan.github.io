// The health bars over the machines have twice been broken by another part of the interface using the same class name.
// Every bar must be whole, sit centred over its machine from all four sides, near and far, and take no style but its own.
// Serve this folder on localhost:8123 first, then: node tools/bars.test.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), br = await chromium.launch({ args: ['--use-gl=swiftshader'] }), bad = new Set(); let n = 0, turned = 0;
for (const [width, height] of [[390, 780], [844, 390], [1280, 800]]) {
  const p = await br.newPage({ viewport: { width, height } }); p.on('pageerror', e => bad.add(e.message));
  await p.goto('http://localhost:8123/#debug'); await p.click('[data-do=single]'); await p.click('#modal [data-do=start]'); await p.waitForTimeout(500);
  await p.evaluate(() => { const [a, , c] = husk.s.units.filter(u => u.side); a.clad = husk.R.coat(2); c.clad = husk.R.coat(1); a.hp.la = 0; a.hp.f = 2; c.hp.rl = 1; husk.b.sync(husk.s); husk.refresh(); });
  for (const zoom of [0, .8]) for (let yaw = 0; yaw < 4; yaw++) {
    await p.evaluate(([zoom, yaw]) => { for (const v of [husk.b.want, husk.b.view]) Object.assign(v, { zoom, yaw }); husk.b.resize(); return new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(ok)))); }, [zoom, yaw]);
    const r = await p.evaluate(() => {
      const out = [], plates = [], bars = [...document.querySelectorAll('#tags > .hpbar:not([hidden])')], rules = [];
      const walk = l => { for (const q of l) q.selectorText ? rules.push(...q.selectorText.split(/,(?![^(]*\))/).map(t => t.trim())) : q.cssRules && walk(q.cssRules); }; for (const f of document.styleSheets) walk(f.cssRules);
      const foreign = rules.filter(q => !q.includes('.hpbar') && /[.#]/.test(q));
      for (const t of bars) {
        const box = t.getBoundingClientRect(), at = t.style.transform.match(/-?[\d.]+/g).map(Number), parts = [...t.querySelectorAll('.p')];
        if (Math.abs(box.x + box.width / 2 - at[0]) > 1.5) out.push(`a bar sits ${Math.round(box.x + box.width / 2 - at[0])}px off its machine`);
        if (parts.length !== 5) out.push(`${parts.length} parts of 5`);
        for (const q of parts) { const c = q.getBoundingClientRect(); if (c.width < 2.5 || c.height < 2.5 || c.left < box.left || c.right > box.right + .1 || c.bottom > box.bottom + .1) out.push(`${q.className} is cut off`); }
        for (const e of t.querySelectorAll('em')) {      // each part's own plate: on its part, hiding at most half of it, and clear of the others
          plates.push(e.textContent); const c = e.getBoundingClientRect(), over = q => { const r = q.getBoundingClientRect(); return Math.max(0, Math.min(c.right, r.right) - Math.max(c.left, r.left)) * Math.max(0, Math.min(c.bottom, r.bottom) - Math.max(c.top, r.top)) / (r.width * r.height); };
          for (const q of parts) { const o = over(q); if (q === e.parentNode ? !o || o > .5 : o) out.push(`the plate on ${e.parentNode.className} covers ${Math.round(o * 100)}% of ${q.className}`); }
          for (const q of t.querySelectorAll('em, :scope > b')) if (q !== e && over(q) > .001) out.push(`the plate on ${e.parentNode.className} runs into another plate or label`);
        }
        for (const e of [t, ...t.querySelectorAll('*')]) for (const q of foreign) { let hit; try { hit = e.matches(q); } catch { hit = false; } if (hit && !/^\.i\b/.test(q)) out.push(`another style reaches the bars: ${q}`); }
      }
      if (plates.sort().join() !== '1,1,1,1,1,2,2,2,2') out.push(`armour plates read ${plates}`);
      return [bars.length, out, bars.filter(t => t.classList.contains('mirror')).length];
    });
    n += r[0]; turned += r[2]; for (const m of r[1]) bad.add(`${width}x${height}: ${m}`);
  } await p.close();
}
if (!turned) bad.add('no bar was mirrored, so that went untested');
await br.close(); if (bad.size) { console.log('FAIL\n' + [...bad].join('\n')); process.exit(1); } console.log(`ok  ${n} health bars whole, in place, and styled only by their own rules`);
