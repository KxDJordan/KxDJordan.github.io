// One-line tips that appear the first time something matters, then never again.
export function Coach(set, save) {
  const seen = set.tips ||= {}; let now = null;
  return {
    // cues: [id, condition, text] in order of urgency. The first unseen one that applies is shown until the moment passes.
    pick(cues) {
      if (set.quiet) return ''; const c = cues.find(q => q && q[1] && !seen[q[0]]); if (now && now !== c?.[0]) { seen[now] = 1; save(); } now = c?.[0] || null;
      return c ? `<div class="coach" role="note"><p>${c[2]}</p><button data-tip="off" aria-label="Turn tips off">Skip tips</button></div>` : '';
    },
    get now() { return now; }, reset() { for (const k in seen) delete seen[k]; set.quiet = false; now = null; save(); }, off() { set.quiet = true; now = null; save(); },
  };
}
