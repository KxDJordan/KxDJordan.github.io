// One-line tips that appear the first time something matters, then never again.
export function Coach(set, save) {
  const seen = set.tips ||= {}; let now = null, shut = [], all = [];
  return {
    // cues: [id, condition, text] in order of urgency. The first unseen one that applies is shown until the moment passes.
    pick(cues) {
      if (set.quiet) return ''; const on = cues.filter(q => q && q[1]); shut = shut.filter(k => on.some(q => q[0] === k)); const c = on.find(q => !seen[q[0]] && !shut.includes(q[0])); if (now && now !== c?.[0]) { seen[now] = 1; save(); } now = c?.[0] || null;
      all = on.map(q => q[0]); return c ? `<div class="coach" role="note"><p>${c[2]} <button data-tip="off">Turn tips off</button></p><button class="x" data-tip="shut" aria-label="Close this tip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>` : '';
    },
    // Close just this one. Anything else that applies right now waits for the next time it comes up, so closing a tip never opens another.
    close() { if (now) seen[now] = 1; shut = all; now = null; save(); },
    get now() { return now; }, reset() { for (const k in seen) delete seen[k]; set.quiet = false; now = null; save(); }, off() { set.quiet = true; now = null; save(); },
  };
}
