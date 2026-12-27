// Every sound in the game, synthesised on the spot: no audio files to download.
// Sound(ctx) builds the kit on any audio context, so tools/sound.test.mjs can render and measure each one.
export function kit(ctx, out) {
  const rnd = (a, b) => a + Math.random() * (b - a), noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  let to = out;
  const env = (t, dur, vol, hit = .003) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + hit); g.gain.exponentialRampToValueAtTime(.0001, t + hit + dur); g.connect(to); return g; };
  // filtered noise, swept from f0 to f1
  const hiss = (t, dur, f0, f1, vol, type = 'lowpass', q = .8, hit) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); s.connect(f).connect(env(t, dur, vol, hit)); s.start(t, rnd(0, 1.2)); s.stop(t + dur + .1); };
  const tone = (t, dur, f0, f1, vol, wave = 'sine', hit) => { const o = ctx.createOscillator(); o.type = wave; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); o.connect(env(t, dur, vol, hit)); o.start(t); o.stop(t + dur + .1); };
  const clang = (t, f, vol, dur = .28) => { for (const [m, v] of [[1, 1], [2.76, .55], [5.4, .3], [8.9, .16]]) tone(t, dur / Math.sqrt(m), f * m, f * m * .995, vol * v, m > 1 ? 'sine' : 'triangle', .001); };
  const S = {
    tap: t => { tone(t, .05, 620, 420, .22, 'triangle'); }, confirm: t => { tone(t, .06, 420, 440, .12, 'triangle'); tone(t + .06, .1, 640, 650, .12, 'triangle'); }, deny: t => tone(t, .14, 170, 130, .16, 'square'),
    tick: t => { hiss(t, .022, rnd(2200, 3400), 1500, .75, 'bandpass', 1.5); }, settle: t => { hiss(t, .05, 1500, 500, .3, 'bandpass', 1.5); tone(t, .05, 240, 150, .14, 'triangle'); },
    // the slower the machine, the heavier the tread
    step: (t, move = 2) => { const w = move > 2 ? .6 : move < 2 ? 1.25 : 1; tone(t, .1 * w, 105 / w, 42, .3 * w); hiss(t, .06 * w, 900, 180, .15 * w); hiss(t + .05, .05, 2600, 1800, .035, 'bandpass', 4); }, land: t => { tone(t, .22, 90, 32, .6); hiss(t, .2, 1200, 160, .35); },
    rifle: t => { const p = rnd(.9, 1.1); hiss(t, .1, 5200 * p, 500, .75); tone(t, .08, 330 * p, 70, .6, 'triangle'); hiss(t + .02, .25, 900, 200, .08); }, cannon: t => { hiss(t, .32, 3600, 120, .75); tone(t, .3, 150, 34, .8); hiss(t + .05, .6, 500, 90, .16); },
    beam: t => { tone(t, .34, 1250, 190, .2, 'sawtooth', .01); tone(t, .38, 630, 90, .25, 'square', .01); hiss(t, .4, 6000, 900, .2, 'bandpass', 2); }, pulse: t => { const p = rnd(.92, 1.08); tone(t, .1, 1500 * p, 260, .2, 'square'); hiss(t, .07, 5000, 1500, .16); },
    missile: t => { hiss(t, .5, 700, 3400, .32, 'bandpass', 1.1, .05); tone(t, .12, 180, 60, .3); }, lob: t => { tone(t, .13, 210, 75, .5); hiss(t, .1, 1100, 250, .3); }, swing: t => hiss(t, .16, 700, 3000, .7, 'bandpass', 1.6, .05),
    graze: t => { tone(t, .13, rnd(1900, 2500), 900, .09, 'triangle', .001); hiss(t, .06, 6000, 2800, .16, 'highpass'); }, hit: t => { clang(t, rnd(250, 330), .16, .2); hiss(t, .09, 3400, 400, .36); }, critical: t => { clang(t, rnd(150, 180), .3, .5); hiss(t, .24, 5200, 200, .6); tone(t, .24, 120, 36, .6); },
    guard: t => { clang(t, rnd(480, 540), .2, .55); hiss(t, .05, 5200, 2200, .22, 'highpass'); }, dirt: t => hiss(t, .12, 1500, 300, .4), blunt: t => { tone(t, .18, 120, 38, .7); clang(t, 130, .16, .22); hiss(t, .1, 1500, 200, .35); },
    burst: (t, g) => { const p = rnd(.88, 1.12), v = g === 'critical' ? 1.25 : g === 'graze' ? .6 : 1; hiss(t, .34, 2900 * p, 110, .6 * v); tone(t, .26, 125 * p, 32, .55 * v); hiss(t + .04, .4, 520, 90, .16 * v); },
    pop: t => { hiss(t, .3, 3000, 150, .6); tone(t, .24, 130, 36, .5); clang(t + .03, 210, .12, .35); }, boom: t => { hiss(t, 1.1, 2600, 60, .95); tone(t, .8, 95, 24, .95); hiss(t + .12, 1.3, 420, 60, .35); for (let i = 0; i < 4; i++) clang(t + rnd(.25, .9), rnd(300, 900), .035, .2); },
    crash: t => { hiss(t, .5, 260, 900, .2, 'bandpass', 1.4, .3); tone(t + .55, .5, 80, 26, .95); hiss(t + .55, .9, 2000, 80, .8); for (let i = 0; i < 5; i++) hiss(t + .6 + rnd(0, .5), .08, rnd(800, 2400), 300, .16); }, rubble: t => { tone(t, .6, 60, 24, .75); hiss(t, .8, 900, 70, .6); for (let i = 0; i < 6; i++) hiss(t + rnd(.05, .6), .06, rnd(700, 2000), 300, .16); },
    eject: t => { hiss(t, .5, 900, 4200, .3, 'bandpass', 1, .02); tone(t, .12, 200, 80, .35); }, watch: t => { tone(t, .06, 880, 880, .13, 'square'); tone(t + .1, .06, 1180, 1180, .13, 'square'); }, alarm: t => { for (const k of [0, .13, .26]) tone(t + k, .09, 990, 940, .13, 'square'); },
    arrive: t => { hiss(t, .18, 900, 2600, .3, 'bandpass', 2); [523, 784, 1047].forEach((f, i) => tone(t + .1 + i * .06, .1, f, f, .12, 'square')); }, mend: t => { [0, .09, .18].forEach(d => hiss(t + d, .05, 4200, 2600, .28, 'bandpass', 3)); tone(t + .28, .22, 660, 880, .16, 'triangle'); }, dark: t => { tone(t, .7, 620, 90, .16, 'square'); hiss(t + .1, .3, 1800, 400, .16); },
    aboard: t => [392, 523, 659].forEach((f, i) => tone(t + i * .08, .2, f, f, .15, 'triangle')), dead: t => { tone(t, 1.6, 196, 185, .22, 'triangle', .02); tone(t + .35, 1.8, 147, 139, .22, 'triangle', .02); }, round: t => { tone(t, .7, 98, 96, .3, 'triangle', .01); tone(t, .5, 294, 292, .07); }, ready: t => { tone(t, .1, 523, 523, .16, 'triangle'); tone(t + .09, .18, 784, 784, .16, 'triangle'); },
    hollow: t => [110, 164.8, 220.6, 277].forEach((f, i) => tone(t + i * .05, 1.7, f, f * .985, .13, 'sine', .3)), won: t => [262, 330, 392, 523].forEach((f, i) => { tone(t + i * .13, .6, f, f, .16, 'triangle', .01); tone(t + i * .13, .6, f / 2, f / 2, .1); }), lost: t => [294, 262, 220, 165].forEach((f, i) => tone(t + i * .22, .8, f, f * .985, .18, 'triangle', .02)),
    night: t => { tone(t, 1.6, 220, 218, .12, 'sine', .25); tone(t + .3, 1.7, 330, 327, .09, 'sine', .3); hiss(t, 1.5, 300, 180, .12, 'lowpass', .8, .5); }, hunted: t => { tone(t, .9, 73, 70, .4, 'triangle', .04); tone(t + .2, 1, 77.8, 74, .3, 'triangle', .04); }, move: t => { tone(t, 1, 62, 84, .3, 'sawtooth', .2); hiss(t, 1.1, 260, 420, .4, 'lowpass', .8, .25); }, work: t => { for (const k of [0, .16, .34]) clang(t + k, rnd(420, 560), .13, .16); }, coin: t => { clang(t, 1150, .11, .16); clang(t + .07, 1420, .11, .2); },
    burn: t => { hiss(t, .7, 500, 1900, .5, 'bandpass', .8, .08); tone(t, .3, 90, 50, .35); for (let i = 0; i < 7; i++) hiss(t + rnd(.1, .7), .02, 3200, 2000, .3, 'bandpass', 2); },
    shock: t => { for (let i = 0; i < 6; i++) { tone(t + i * .05, .04, rnd(700, 1900), rnd(200, 600), .14, 'sawtooth'); hiss(t + i * .05, .04, 6000, 3000, .25, 'highpass'); } tone(t, .45, 100, 98, .2, 'sawtooth'); },
    leak: t => { hiss(t, .7, 5200, 2400, .32, 'bandpass', 1.2, .02); tone(t + .1, .3, 420, 210, .08, 'sine'); }, stag: t => { clang(t, 190, .3, .8); tone(t, .5, 70, 40, .4); tone(t + .12, .5, 330, 300, .08, 'triangle'); },
    breach: t => { hiss(t, .2, 4200, 300, .6); clang(t, 260, .22, .3); clang(t + .09, 180, .16, .3); tone(t, .25, 150, 45, .4); }, pin: t => { for (let i = 0; i < 7; i++) { hiss(t + i * .055, .045, rnd(1800, 3200), 500, .4); if (i % 3 === 0) tone(t + i * .055, .12, 2600, 1300, .05, 'triangle'); } },
    paper: t => { hiss(t, .1, 2400, 4200, .4, 'bandpass', 1, .03); },
  };
  return { S, at: node => { to = node; }, noise };
}

export function Sound(set) {
  let ctx, k, master, bed = null, bedName = null, want = null; const last = {};
  const wake = () => {                       // browsers only allow audio after a tap
    if (!set.sound) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!ctx) { try { ctx = new A(); } catch { return; } const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; master = ctx.createGain(); master.gain.value = .55; master.connect(c).connect(ctx.destination); k = kit(ctx, master); }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); if (want !== bedName) ambient(want);
  };
  // A quiet bed under each place: wind on the salt, the Tender's engines, and a held chord when the Choir is near.
  function ambient(name) {
    want = name; if (!ctx || !set.sound || name === bedName) return; bedName = name; const t = ctx.currentTime;
    if (bed) { const o = bed; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, .4); setTimeout(() => o.stop.forEach(n => { try { n.stop(); } catch {} }), 2500); bed = null; } if (!name) return;
    const g = ctx.createGain(), stop = []; g.gain.value = 0; g.gain.setTargetAtTime(1, t, 1.2); g.connect(master);
    const air = (f, vol, rate, sway) => { const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), v = ctx.createGain(), l = ctx.createOscillator(), d = ctx.createGain(); s.buffer = k.noise; s.loop = true; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .7; v.gain.value = vol; l.frequency.value = rate; d.gain.value = sway; l.connect(d).connect(q.frequency); s.connect(q).connect(v).connect(g); s.start(); l.start(); stop.push(s, l); };
    const hum = (f, vol, wave, rate) => { const o = ctx.createOscillator(), v = ctx.createGain(), l = ctx.createOscillator(), d = ctx.createGain(); o.type = wave; o.frequency.value = f; v.gain.value = vol; l.frequency.value = rate; d.gain.value = vol * .5; l.connect(d).connect(v.gain); o.connect(v).connect(g); o.start(); l.start(); stop.push(o, l); };
    if (name === 'tender') { hum(55, .05, 'triangle', 2.1); hum(82.6, .018, 'sine', .7); air(170, .05, .13, 50); } else if (name === 'storm') { air(520, .13, .19, 300); air(1500, .05, .31, 800); air(240, .07, .11, 90); } else { air(420, .05, .07, 220); air(1100, .012, .11, 500); if (name === 'choir') for (const [f, r] of [[110, .11], [164.8, .07], [220.7, .13]]) hum(f, .02, 'sine', r); }
    bed = { g, stop };
  }
  function play(name, x = null, arg) {       // x: 0 (left edge of the screen) to 1
    if (!ctx || !set.sound || ctx.state !== 'running' || !k.S[name]) return; const now = ctx.currentTime; if (now - (last[name] ?? -1) < .025) return; last[name] = now;      // volleys do not stack on one instant
    if (x == null || !ctx.createStereoPanner) k.at(master); else { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-.7, Math.min(.7, (x - .5) * 1.4)); p.connect(master); k.at(p); setTimeout(() => p.disconnect(), 4000); }
    k.S[name](now + .005, arg);
  }
  for (const e of ['pointerup', 'click', 'keydown']) addEventListener(e, wake, true);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : set.sound && ctx.resume().catch(() => {}); });
  return { play, ambient, toggle() { set.sound = !set.sound; if (set.sound) { bedName = null; wake(); } else if (ctx) { const w = want; ambient(null); want = w; bedName = null; ctx.suspend(); } }, get state() { return ctx?.state; }, get bed() { return bedName; } };
}
