// pfxgen engine: load an effect file written against pixelfx's core, render it, check it, export it.
// Plain script: defines globalThis.PFXGEN. Uses globalThis.PFX (pfxcore.js).
(function () {
  const G = globalThis;

  /** The first ```js block of a reply, or the whole reply if it has none. */
  function extractCode(text) {
    const m = text.match(/```(?:js|javascript|mjs)?\s*\n([\s\S]*?)```/);
    if (m) return m[1].trim() + "\n";
    const open = text.match(/```(?:js|javascript|mjs)?\s*\n([\s\S]*)$/); // cut off mid-block
    return (open ? open[1] : text).trim() + "\n";
  }

  /** Turn an ES module that imports from the core into a function body that takes PFX. */
  function toBody(src) {
    let s = src;
    const bad = [];
    s = s.replace(/^\s*import\s*\{([\s\S]*?)\}\s*from\s*["']([^"']+)["'];?/gm, (m, names, from) => {
      if (!/core\/index\.js$|^pixelfx$/.test(from)) bad.push(from);
      return `const {${names.replace(/\s+as\s+/g, ": ")}} = PFX;`;
    });
    s = s.replace(/^\s*import\s+\*\s+as\s+(\w+)\s+from\s*["']([^"']+)["'];?/gm, (m, name, from) => {
      if (!/core\/index\.js$|^pixelfx$/.test(from)) bad.push(from);
      return `const ${name} = PFX;`;
    });
    if (bad.length) throw new Error(`Effects may only import from "../../core/index.js"; this one imports ${bad.join(", ")}.`);
    s = s.replace(/^export\s+default\s+/gm, "const __default = ");
    s = s.replace(/^export\s+(?=(const|let|var|function|class|async\s+function)\s)/gm, "");
    const names = ["meta", "create", "draw", "drawBack", "act", "actorAlpha"];
    return `"use strict";\n${s}\n;return {${names.map((n) => `${n}: typeof ${n} === "undefined" ? undefined : ${n}`).join(", ")}};`;
  }

  let evalWorks = null;
  /** Load effect source as a module object { meta, create?, draw?, drawBack?, act?, actorAlpha? }. */
  function loadEffect(src) {
    const body = toBody(src);
    let mod;
    if (evalWorks !== false) {
      try {
        mod = new Function("PFX", body)(G.PFX);
        evalWorks = true;
      } catch (e) {
        if (!(e instanceof EvalError) && !/unsafe-eval|Content Security/i.test(String(e))) throw e;
        evalWorks = false;
      }
    }
    if (!mod) mod = loadViaScript(body);
    validate(mod);
    return mod;
  }
  // where eval is blocked, an inline script element still runs
  function loadViaScript(body) {
    const id = "__pfx" + Math.random().toString(36).slice(2);
    let err = null;
    const onErr = (ev) => { err = ev.error || new Error(ev.message); ev.preventDefault(); };
    G.addEventListener("error", onErr);
    const el = document.createElement("script");
    el.textContent = `window.${id} = (function (PFX) {\n${body}\n})(window.PFX);`;
    document.head.appendChild(el);
    el.remove();
    G.removeEventListener("error", onErr);
    const mod = G[id];
    delete G[id];
    if (err) throw err;
    if (!mod) throw new Error("The effect did not load.");
    return mod;
  }

  function validate(mod) {
    const m = mod.meta;
    if (!m) throw new Error("The effect has no `export const meta`.");
    if (!mod.create && !mod.draw) throw new Error("The effect exports neither create(o) nor draw(p, t, o).");
    if (!Array.isArray(m.size) || m.size.length !== 2) throw new Error("meta.size must be [w, h].");
    if (!Array.isArray(m.origin) || m.origin.length !== 2) throw new Error("meta.origin must be [x, y].");
    if (!(m.duration > 0)) throw new Error("meta.duration must be a positive number of seconds.");
    m.fps = m.fps || 30;
    if (m.size[0] * m.size[1] > 640 * 400) throw new Error("meta.size is too big (keep it under 640 x 400).");
  }

  const isScreen = (m) => m.size[0] >= 320 && Math.abs(m.size[0] / m.size[1] - 16 / 9) < 0.05;

  function edgeFade(f, E = 8) {
    const { w, h, light: L } = f;
    for (let y = 0; y < h; y++) {
      const ey = Math.min(y, h - 1 - y);
      for (let x = 0; x < w; x++) {
        const e = Math.min(ey, x, w - 1 - x);
        if (e >= E) { x = w - 1 - E; continue; }
        const i = y * w + x, l = L[i];
        if (!(l & 0xffffff)) continue;
        const u = (e + 0.5) / E, k = u * u * (3 - 2 * u);
        L[i] = (l & 0xff000000) | Math.round((l & 255) * k) | (Math.round(((l >>> 8) & 255) * k) << 8) | (Math.round(((l >>> 16) & 255) * k) << 16);
      }
    }
  }
  function shifted(rgba, w, h, sx, sy) {
    const out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const X = Math.max(0, Math.min(w - 1, x - sx)), Y = Math.max(0, Math.min(h - 1, y - sy)), d = (y * w + x) * 4, s = (Y * w + X) * 4;
        out[d] = rgba[s]; out[d + 1] = rgba[s + 1]; out[d + 2] = rgba[s + 2]; out[d + 3] = rgba[s + 3];
      }
    return out;
  }

  /**
   * Render every frame. opts: { bg: backdrop kind or "none", options: effect options (seed, palette, flip...),
   * actor: show the stand-in character / play the act (default true) }.
   * Returns { w, h, fps, n, frames: [{ t, color, clear, ms }], pivot, acted }.
   */
  function render(mod, opts = {}) {
    const P = G.PFX, meta = mod.meta, fps = meta.fps, options = opts.options ?? {};
    const acted = !!mod.act && opts.actor !== false;
    if (acted) return renderAct(mod, opts);
    const [W, H] = opts.frame ?? meta.size, dx = Math.floor((W - meta.size[0]) / 2), dy = Math.floor((H - meta.size[1]) / 2);
    const OX = meta.origin[0] + dx, OY = meta.origin[1] + dy;
    const n = Math.max(1, Math.round(meta.duration * fps) + (meta.loop ? 0 : 1));
    const shown = P.createFrame(W, H), bare = P.createFrame(W, H);
    const bgKind = opts.bg ?? meta.bg ?? "dark";
    const bg = bgKind === "none" ? null : P.backdrop(bgKind, W, H, OY);
    const inst = P.createFx(mod, { x: OX, y: OY, ...options });
    const actor = meta.actor && opts.actor !== false ? inst.options.actor ?? P.stockActor(meta.actor === 2 ? 2 : 1) : null;
    const fade = !isScreen(meta) && (!opts.frame || (W === meta.size[0] && H === meta.size[1])), frames = [];
    for (let i = 0; i < n; i++) {
      const t0 = performance.now();
      if (i > 0) inst.update(1 / fps);
      P.clearFrame(shown);
      P.clearFrame(bare);
      inst.draw(bare);
      inst.draw(shown, "back");
      if (actor) {
        const tt = meta.loop ? inst.t % meta.duration : Math.min(inst.t, meta.duration);
        P.drawActor(P.painterFor(shown).place(OX, OY, !!options.flip), actor, P.actorAlphaOf(mod, tt, inst.options));
      }
      inst.draw(shown, "front");
      const ms = performance.now() - t0;
      if (fade) (edgeFade(bare), edgeFade(shown));
      frames.push({ t: i / fps, ms, color: P.composite(shown, new Uint8ClampedArray(W * H * 4), bg), clear: P.composite(bare, new Uint8ClampedArray(W * H * 4), null) });
    }
    return { w: W, h: H, fps, n, frames, pivot: [OX, OY], acted: false, loop: !!meta.loop };
  }

  function renderAct(mod, opts) {
    const P = G.PFX, meta = mod.meta, fps = meta.fps, b = P.actBounds(mod), pad = 6, options = opts.options ?? {};
    const w0 = Math.ceil(b.x1 - b.x0 + pad * 2), h0 = Math.ceil(b.y1 - b.y0 + pad * 2), [w, h] = opts.frame ?? [w0, h0];
    const X = Math.round(pad - b.x0) + Math.floor((w - w0) / 2), Y = Math.round(pad - b.y0) + Math.floor((h - h0) / 2);
    const frame = P.createFrame(w, h), bgKind = opts.bg ?? meta.bg ?? "ground";
    const bg = bgKind === "none" ? null : P.backdrop(bgKind, w, h, Y);
    const act = P.createAct(mod, { x: X, y: Y, ...options });
    const frames = [], max = Math.round((meta.loop ? meta.duration * 2 - act.t : 8) * fps);
    const show = (ms) => {
      P.clearFrame(frame);
      act.draw(frame, { body: true, target: true });
      const rgba = P.composite(frame, new Uint8ClampedArray(w * h * 4), bg), [sx, sy] = act.shake;
      const clear = P.composite(frame, new Uint8ClampedArray(w * h * 4), null);
      frames.push({ t: act.t, ms, color: sx || sy ? shifted(rgba, w, h, sx, sy) : rgba, clear });
    };
    show(0);
    for (let i = 0; i < max && !act.done(); i++) {
      const t0 = performance.now();
      act.update(1 / fps);
      show(performance.now() - t0);
    }
    if (!meta.loop) for (let i = 0; i < fps * 0.3; i++) { act.update(1 / fps); show(0); }
    return { w, h, fps, n: frames.length, frames, pivot: [X, Y], acted: true, loop: !!meta.loop };
  }

  /** Problems a reviewer would flag: errors are thrown by render(); these are warnings. */
  function check(mod, r) {
    const out = [], m = mod.meta, F = r.frames;
    const ink = (f) => { let s = 0; for (let i = 3; i < f.length; i += 4) if (f[i] > 8) s++; return s; };
    const inks = F.map((f) => ink(f.clear));
    if (Math.max(...inks) === 0) out.push("Nothing is drawn in any frame (check coordinates: (0,0) is the anchor at meta.origin, y up is negative).");
    if (!r.acted && !m.loop && inks[inks.length - 1] > 0) out.push(`The last frame still has ${inks[inks.length - 1]} pixels: a one-shot must draw nothing at t = duration (lengthen duration or end everything sooner).`);
    if (!r.acted && m.loop && F.length > 2) {
      // a loop's frame after the last should equal the first: compare last->first jump with a typical step
      const diff = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 40) d++; return d; };
      const seam = diff(F[F.length - 1].clear, F[0].clear);
      let typical = 0;
      for (let i = 1; i < F.length; i++) typical += diff(F[i - 1].clear, F[i].clear);
      typical /= F.length - 1;
      if (seam > typical * 2.5 + 20) out.push(`The loop jumps at the seam (${seam} pixels change from the last frame to the first, against about ${Math.round(typical)} between other frames). Make everything a function of t that matches at 0 and duration.`);
    }
    // edges: pixels touching the border mean the canvas is too small
    let edge = 0;
    const { w, h } = r;
    for (const f of F) {
      const c = f.clear;
      for (let x = 0; x < w; x++) { if (c[x * 4 + 3] > 60) edge++; if (c[((h - 1) * w + x) * 4 + 3] > 60) edge++; }
      for (let y = 0; y < h; y++) { if (c[(y * w) * 4 + 3] > 60) edge++; if (c[(y * w + w - 1) * 4 + 3] > 60) edge++; }
    }
    if (!isScreen(m) && edge > F.length * 3) out.push(`It spills off its canvas (${edge} solid pixels on the border across all frames): enlarge meta.size or move meta.origin.`);
    const slow = F.filter((f) => f.ms > 4).length;
    if (slow > F.length * 0.2) out.push(`${slow} of ${F.length} frames took over 4 ms to draw (target under 2 ms).`);
    return out;
  }

  // ---- pictures (browser only)

  function frameCanvas(r, rgba, k = 1) {
    const c = document.createElement("canvas");
    c.width = r.w * k; c.height = r.h * k;
    const x = c.getContext("2d");
    const tmp = document.createElement("canvas");
    tmp.width = r.w; tmp.height = r.h;
    tmp.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(rgba), r.w, r.h), 0, 0);
    x.imageSmoothingEnabled = false;
    x.drawImage(tmp, 0, 0, r.w * k, r.h * k);
    return c;
  }

  /** Up to `max` evenly spaced frames on one canvas, labelled with their times: what Claude looks at. */
  function contactSheet(r, { max = 12, maxWidth = 1400 } = {}) {
    const n = r.frames.length, picks = [];
    const count = Math.min(n, max);
    for (let i = 0; i < count; i++) picks.push(Math.round((i * (n - 1)) / Math.max(1, count - 1)));
    const cols = Math.min(count, 4), rows = Math.ceil(count / cols);
    const k = Math.max(1, Math.min(4, Math.floor(maxWidth / cols / (r.w + 4))));
    const cw = r.w * k + 8, ch = r.h * k + 22;
    const c = document.createElement("canvas");
    c.width = cols * cw; c.height = rows * ch;
    const x = c.getContext("2d");
    x.fillStyle = "#0c0b10"; x.fillRect(0, 0, c.width, c.height);
    x.font = "12px monospace"; x.fillStyle = "#c9c3d6";
    picks.forEach((fi, j) => {
      const cx = (j % cols) * cw + 4, cy = Math.floor(j / cols) * ch + 4;
      x.drawImage(frameCanvas(r, r.frames[fi].color, k), cx, cy);
      x.fillText(`#${fi}  t=${r.frames[fi].t.toFixed(2)}s`, cx, cy + r.h * k + 14);
    });
    return c;
  }

  /** Transparent frames in a grid + Aseprite-style JSON (same layout as pixelfx's tools/render.mjs --sheet). */
  function spriteSheet(r, name, mod) {
    const n = r.frames.length, { w, h, fps } = r;
    const cols = Math.min(n, Math.max(1, Math.ceil(Math.sqrt((n * h) / w)))), rows = Math.ceil(n / cols);
    const c = document.createElement("canvas");
    c.width = cols * w; c.height = rows * h;
    const x = c.getContext("2d"), json = { frames: [], meta: {} };
    r.frames.forEach((f, i) => {
      const fx = (i % cols) * w, fy = Math.floor(i / cols) * h;
      x.putImageData(new ImageData(new Uint8ClampedArray(f.clear), w, h), fx, fy);
      json.frames.push({ filename: `${name} ${i}`, frame: { x: fx, y: fy, w, h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h }, duration: Math.round(1000 / fps) });
    });
    const m = mod.meta;
    json.meta = {
      app: "pixelfx generator (pixelfx core, https://github.com/patch-gg/pixelfx)", version: "1", image: `${name}.png`, format: "RGBA8888",
      size: { w: cols * w, h: rows * h }, scale: "1", frameTags: [{ name, from: 0, to: n - 1, direction: "forward" }],
      pixelfx: { name: m.name, fps, loop: !!m.loop, frames: n, frameSize: [w, h], pivot: r.pivot, columns: cols, acted: r.acted },
    };
    return { canvas: c, json };
  }

  /** An animated GIF of the frames with their backdrop (or transparent), scaled by k. Needs gifenc. */
  function gif(r, gifenc, { k = 3, transparent = false } = {}) {
    const { GIFEncoder, quantize, applyPalette } = gifenc;
    const enc = GIFEncoder(), W = r.w * k, H = r.h * k, delay = Math.round(1000 / r.fps);
    for (const f of r.frames) {
      const src = transparent ? f.clear : f.color, big = new Uint8ClampedArray(W * H * 4);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const s = ((Math.floor(y / k) * r.w) + Math.floor(x / k)) * 4, d = (y * W + x) * 4;
          big[d] = src[s]; big[d + 1] = src[s + 1]; big[d + 2] = src[s + 2]; big[d + 3] = src[s + 3];
        }
      if (transparent) {
        const palette = quantize(big, 256, { format: "rgba4444", oneBitAlpha: true });
        const ti = palette.findIndex((p) => p[3] === 0);
        enc.writeFrame(applyPalette(big, palette, "rgba4444"), W, H, { palette, delay, transparent: ti >= 0, transparentIndex: Math.max(0, ti), dispose: 2 });
      } else {
        const palette = quantize(big, 256);
        enc.writeFrame(applyPalette(big, palette), W, H, { palette, delay });
      }
    }
    enc.finish();
    return enc.bytes();
  }

  G.PFXGEN = { extractCode, toBody, loadEffect, render, check, contactSheet, spriteSheet, gif, frameCanvas, isScreen };
})();
