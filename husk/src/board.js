// Three.js view: the salt board, standing objects, HUSK standees, camera and effects.
import * as T from 'three';
import { W, H, DIRS, HUSKS, isTower, isTall } from './rules.js';
import { FX, SHEET } from './fx.js';

const PX = 32, OV = 72, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wx = x => x - (W - 1) / 2, wz = y => y - (H - 1) / 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const hash = (x, y, k = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); };

// ---- tiny mesh builder: many coloured primitives merged into one draw call ----
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)));
    g.computeVertexNormals();
    const c = new T.Color(color), pos = g.attributes.position;
    this.p.push(...pos.array); this.n.push(...g.attributes.normal.array);
    for (let i = 0; i < pos.count; i += 3) { const k = .88 + .24 * hash(i, pos.count, this.p.length % 97); for (let j = 0; j < 3; j++) this.c.push(c.r * k, c.g * k, c.b * k); }
    return this;
  }
  box(w, h, d, color, ...at) { return this.add(new T.BoxGeometry(w, h, d), color, ...at); }
  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, transparent: false }));
    m.castShadow = m.receiveShadow = true; m.renderOrder = 11; return m;
  }
}
const CORAL = ['#b9583f', '#a94a39', '#c96f50', '#d58a66'], STEEL = ['#5b646b', '#48515a', '#6d5a4c'], RUST = '#8a4a30';

function coral(x, y) {
  const b = new Build(); let h = 0, r = .36;
  for (let i = 0; i < 6; i++) {
    const k = .28 + .16 * hash(x, y, i);
    b.add(new T.CylinderGeometry(r * .8, r, k, 7), CORAL[i % 4], (hash(x, i) - .5) * .07, h + k / 2, (hash(y, i) - .5) * .07, 0, i, 0);
    if (i > 0) for (let j = 0; j < 2; j++) {
      const a = hash(x + i, y, j) * 6.3, l = .2 + .12 * hash(i, j, x);
      b.add(new T.CylinderGeometry(.045, .08, l, 5), '#e2a47c', Math.cos(a) * r * .95, h + k * .6, Math.sin(a) * r * .95, Math.sin(a) * .9, 0, -Math.cos(a) * .9);
    }
    h += k; r *= .87;
  }
  return b.mesh();
}
function pylon() {
  const b = new Build();
  b.box(.8, .12, .8, '#4a5157', 0, .06, 0);
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box(.09, 2.3, .09, STEEL[1], i * .24, 1.2, j * .24, -j * .06, 0, i * .06);
  for (const h of [.55, 1.15, 1.75]) {
    const w = .58 - h * .1; for (const s of [1, -1]) { b.box(w, .06, .05, RUST, 0, h, s * w / 2); b.box(.05, .06, w, RUST, s * w / 2, h, 0); }
    b.box(w * 1.2, .04, .04, STEEL[2], 0, h - .28, w / 2, 0, 0, .8);
  }
  b.box(.7, .1, .5, '#c98a24', 0, 2.36, 0).box(.2, .24, .2, '#39424a', 0, 2.5, 0).box(1.1, .06, .08, STEEL[1], 0, 2.2, 0);
  return b.mesh();
}
function low(x, y, kind) {
  const b = new Build(), n = kind === 'stump' ? 4 : 6;
  if (kind === 'low' && hash(x, y, 3) > .5) {            // buckled hull plate barricade
    for (let i = 0; i < 4; i++) { const t = .3 + .2 * hash(x, y, i); b.box(.21, t, .1, i % 2 ? '#7a4a38' : '#54636a', -.33 + i * .22, t / 2, (hash(i, x) - .5) * .12, -.12, (hash(i, y) - .5) * .3); }
    b.box(.9, .07, .13, '#c98a24', 0, .17, .07, 0, .05, .03);
    for (let i = 0; i < 4; i++) { const s = .13 + .12 * hash(y, x, i); b.box(s * 1.4, s, s, '#d8cdb4', (hash(x, i) - .5) * .7, s * .4, .1 + hash(y, i) * .22, i, i, 0); }
    return b.mesh();
  }
  const pal = kind === 'rubble' || kind === 'stump' ? [...CORAL.slice(0, 3), ...STEEL] : kind === 'wreck' ? ['#2c3238', '#3b434a', '#59402f'] : ['#d8cdb4', '#c4b799', '#e4dbc6'];
  for (let i = 0; i < n; i++) {
    const s = .16 + .2 * hash(x, y, i + 9);
    b.box(s * 1.3, s, s * 1.1, pal[i % pal.length], (hash(x, y, i) - .5) * .62, s * .42, (hash(y, x, i) - .5) * .62, hash(i, x) * .6, hash(i, y) * 3, hash(i, 4) * .6);
  }
  return b.mesh();
}
function hull() {                                          // wreck lying across a 4x2 block
  const b = new Build(), sh = new T.Shape();
  sh.moveTo(-1.95, -.8); sh.lineTo(1.1, -.93); sh.lineTo(1.97, 0); sh.lineTo(1.1, .93); sh.lineTo(-1.95, .8);
  const ex = d => new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false });
  b.add(ex(.5), '#7c3426', 0, 0, 0, -Math.PI / 2).add(ex(.5), '#3d4d55', 0, .5, 0, -Math.PI / 2).add(ex(.08), '#8c7a60', 0, 1, 0, -Math.PI / 2);
  b.box(.9, .62, 1.05, '#b8ae98', -1.1, 1.38, 0).box(.92, .16, 1.07, '#27343b', -1.1, 1.46, 0).box(1, .08, 1.2, '#5a656b', -1.1, 1.72, 0);
  b.add(new T.CylinderGeometry(.16, .2, .6, 8), '#a63f2a', -1.25, 2.02, .1, 0, 0, .12);
  for (let i = 0; i < 3; i++) b.box(.5, .3, .6, ['#c98a24', '#3f6f78', '#8a4a30'][i], -.2 + i * .56, 1.2, (i % 2 - .5) * .5, 0, i * .2);
  b.box(.05, 1.1, .05, STEEL[1], 1.05, 1.6, 0, 0, 0, -.2);
  return b.mesh();
}
function table() {
  const b = new Build();
  b.box(W + .5, .34, H + .5, '#8b7c62', 0, -.19, 0).box(W + .7, .34, H + .7, '#5d4a3b', 0, -.52, 0).box(W + 1.1, .26, H + 1.1, '#262e33', 0, -.82, 0);
  return b.mesh();
}

// ---- standees ----
const VERT = `uniform vec2 uSize, uAnchor; uniform float uLift; varying vec2 vUv;
void main(){ vUv=uv; vec2 q=(uv-uAnchor)*uSize; q.y+=uLift*uSize.y;
 vec4 c=modelMatrix*vec4(0.,0.,0.,1.); vec4 v=viewMatrix*c; v.xy+=q; gl_Position=projectionMatrix*v;
 vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vec3 f=normalize(cross(r,vec3(0.,1.,0.)));
 vec3 w=c.xyz+r*q.x*.6+vec3(0.,max(q.y,0.),0.)+f*(max(-q.y,0.)*1.6+.12);
 vec4 d=projectionMatrix*viewMatrix*vec4(w,1.); gl_Position.z=d.z/d.w*gl_Position.w; }`;
const FRAG = `uniform sampler2D uMap; uniform vec4 uCell; uniform float uGray,uFlash; varying vec2 vUv;
void main(){ vec4 t=texture2D(uMap,uCell.xy+vUv*uCell.zw); if(t.a<.5) discard;
 vec3 c=mix(t.rgb,vec3(dot(t.rgb,vec3(.3,.6,.1)))*.62,uGray); gl_FragColor=vec4(mix(c,vec3(1.,.95,.85),uFlash),1.);
 #include <colorspace_fragment>
 }`;
// Effects: an upright quad in view space, turned about its anchor, drawn a little nearer than the machine it lands on.
const FXV = `uniform vec4 uQuad,uTurn; uniform vec2 uLift; varying vec2 vUv;
void main(){ vUv=uv; vec2 q=uQuad.xy+uv*uQuad.zw; q.x*=uTurn.z; q=vec2(q.x*uTurn.x-q.y*uTurn.y,q.x*uTurn.y+q.y*uTurn.x);
 vec4 c=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); vec4 v=c; v.xy+=q+vec2(0.,uTurn.w*uLift.y+uLift.x); gl_Position=projectionMatrix*v;
 vec4 d=projectionMatrix*(viewMatrix*(modelMatrix*vec4(0.,0.,0.,1.)+vec4(0.,.4,0.,0.))+vec4(0.,0.,1.1,0.)); gl_Position.z=d.z/d.w*gl_Position.w; }`;
const FXF = `uniform sampler2D uMap; uniform vec4 uCell; varying vec2 vUv;
void main(){ gl_FragColor=texture2D(uMap,uCell.xy+vUv*uCell.zw); if(gl_FragColor.a<.02) discard;
 #include <colorspace_fragment>
 }`;
const QUAD = new T.PlaneGeometry(1, 1), FXP = 48;          // effect pixels per tile
const HIGH = { f: .66, la: .62, ra: .62, ll: .3, rl: .3 }, BLUNT = /bash|stomp|maul|kick|claw/i;
const PPT = 215;                                           // sprite pixels per tile

export class Board {
  constructor(canvas, maps) {
    this.canvas = canvas;
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.shadowMap.autoUpdate = false;
    this.scene = new T.Scene(); this.scene.background = new T.Color('#1c3037');
    this.cam = new T.PerspectiveCamera(32, 1, .5, 90);
    this.maps = maps; Object.values(maps).forEach(m => { m.colorSpace = T.SRGBColorSpace; m.magFilter = T.LinearFilter; m.minFilter = T.LinearMipmapLinearFilter; m.anisotropy = 4; });
    Object.assign(maps.fx, { magFilter: T.NearestFilter, minFilter: T.LinearFilter, generateMipmaps: false });
    this.view = { x: 0, z: 0, zoom: 0, yaw: 0 }; this.want = { ...this.view };
    this.pad = { top: 0, bottom: 0 }; this.units = new Map(); this.feet = new Map(); this.objs = new Map(); this.fx = []; this.sprites = []; this.lift = { value: new T.Vector2(0, 1) }; this.shake = 0;
    this.scene.add(new T.HemisphereLight('#dcebf0', '#8a6d52', 1.55));
    const sun = new T.DirectionalLight('#ffe3bd', 2.5); sun.position.set(-7, 12, -4); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); this.scene.add(sun);
    this.scene.add(table()); this.ground(); this.hullMesh = null;
    // Draw order: scenery, ground marks (0), arrow tiles over scenery (5), standees (10), see-through scenery (11).
    this.under = this.layer(0, true); this.over = this.layer(5, false);
    this.tick = this.tick.bind(this); this.last = performance.now(); requestAnimationFrame(this.tick);
  }
  layer(order, depthTest) {
    const c = document.createElement('canvas'); c.width = W * OV; c.height = H * OV;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const p = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest, toneMapped: false }));
    p.rotation.x = -Math.PI / 2; p.position.y = .015; p.renderOrder = order; this.scene.add(p); return { g: c.getContext('2d'), tex };
  }
  ground() {
    const c = this.gc = document.createElement('canvas'); c.width = W * PX; c.height = H * PX; const g = this.gg = c.getContext('2d');
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) {
      const n = hash(x, y) * 12 + 13 * Math.sin(x * .021 + Math.sin(y * .03) * 2) + 9 * Math.sin(y * .045 + x * .012);
      g.fillStyle = `rgb(${188 + n | 0},${174 + n | 0},${146 + n * .8 | 0})`; g.fillRect(x, y, 2, 2);
    }
    const pts = []; for (let j = -1; j <= H; j++) for (let i = -1; i <= W; i++) pts.push([(i + hash(i, j)) * PX, (j + hash(j, i, 2)) * PX]);
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) {   // cracked salt plates
      let a = 1e9, b = 1e9;
      const ci = Math.floor(x / PX) + 1, cj = Math.floor(y / PX) + 1;
      for (let j = Math.max(0, cj - 1); j <= Math.min(H + 1, cj + 1); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(W + 1, ci + 1); i++) {
        const p = pts[j * (W + 2) + i], d = Math.hypot(p[0] - x, p[1] - y); if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      if (b - a < 1.6) { g.fillStyle = 'rgba(112,92,68,.42)'; g.fillRect(x, y, 2, 2); }
      else if (b - a < 4) { g.fillStyle = 'rgba(255,248,228,.3)'; g.fillRect(x, y, 2, 2); }
    }
    g.fillStyle = 'rgba(52,44,34,.34)';
    for (let i = 0; i <= W; i++) g.fillRect(Math.min(i * PX, c.width - 1), 0, 1, c.height);
    for (let j = 0; j <= H; j++) g.fillRect(0, Math.min(j * PX, c.height - 1), c.width, 1);
    this.clean = g.getImageData(0, 0, c.width, c.height);
    this.gTex = new T.CanvasTexture(c); this.gTex.colorSpace = T.SRGBColorSpace; this.gTex.magFilter = T.NearestFilter; this.gTex.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ map: this.gTex, roughness: 1 }));
    m.rotation.x = -Math.PI / 2; m.receiveShadow = true; this.scene.add(m);
  }
  reset() { for (const s of this.sprites) s.gone = true; this.gg.putImageData(this.clean, 0, 0); this.gTex.needsUpdate = true; }
  track(a, b) {                                             // HUSKs leave prints in the salt
    const g = this.gg, dx = b.x - a.x, dy = b.y - a.y; g.fillStyle = 'rgba(84,66,46,.42)';
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1, t = (i + .5) / 4, x = (a.x + .5 + dx * t - dy * s * .17) * PX, y = (a.y + .5 + dy * t + dx * s * .17) * PX;
      g.fillRect(x - 2 | 0, y - 2 | 0, 5, 5);
    }
    this.gTex.needsUpdate = true;
  }
  scorch(x, y) { const g = this.gg; for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(40,30,24,${.1 + .3 * Math.random()})`; const a = Math.random() * 7, r = Math.random() * 15; g.fillRect((x + .5) * PX + Math.cos(a) * r | 0, (y + .5) * PX + Math.sin(a) * r | 0, 3, 3); } this.gTex.needsUpdate = true; }

  // ---- state to scene ----
  sync(s) {
    const cast = s.foe + s.bench;
    if (this.cast !== cast) { this.cast = cast; for (const v of this.units.values()) this.scene.remove(v.m); this.units.clear(); this.foe = s.foe; }
    const seen = new Set();
    s.tiles.forEach((row, y) => row.forEach((k, x) => { if (k !== 'open' && k !== 'hull') { seen.add(x + ',' + y); this.setTile(x, y, k); } }));
    for (const [k, o] of this.objs) if (!seen.has(k)) { this.scene.remove(o.m); this.objs.delete(k); }
    if (!this.hullMesh) { this.hullMesh = hull(); this.hullMesh.position.set(wx(4.5), 0, wz(6.5)); this.scene.add(this.hullMesh); }
    for (const u of s.units) {
      let v = this.units.get(u.id); if (!v) this.units.set(u.id, v = this.standee(u));
      v.m.position.set(wx(u.x), 0, wz(u.y)); v.f = u.f; v.m.visible = u.st === 'field'; v.gray = u.acted && u.st === 'field' ? .55 : 0;
    }
    for (const [id, m] of this.feet) if (!s.pilots.some(p => p.id === id && p.st === 'field')) { this.scene.remove(m); this.feet.delete(id); }
    for (const p of s.pilots) if (p.st === 'field') this.foot(p, p.x, p.y);
    this.r.shadowMap.needsUpdate = true;
  }
  setTile(x, y, k) {
    const id = x + ',' + y, o = this.objs.get(id); if (o?.k === k) return;
    if (o) this.scene.remove(o.m);
    const m = k === 'coral' ? coral(x, y) : k === 'pylon' ? pylon() : low(x, y, k);
    m.position.set(wx(x), 0, wz(y)); this.scene.add(m); this.objs.set(id, { m, k, x, y }); this.r.shadowMap.needsUpdate = true;
  }
  standee(u) {
    const h = HUSKS[u.type], mat = new T.ShaderMaterial({ transparent: true, vertexShader: VERT, fragmentShader: FRAG, uniforms: {
      uMap: { value: this.maps[u.side ? this.foe : 'salvage'] }, uCell: { value: new T.Vector4(0, 0, .25, .2) }, uSize: { value: new T.Vector2(256 / PPT, 296 / PPT) },
      uAnchor: { value: new T.Vector2(.5, 46 / 296) }, uLift: { value: 0 }, uGray: { value: 0 }, uFlash: { value: 0 } } });
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), mat); m.frustumCulled = false; m.renderOrder = 10; this.scene.add(m);
    return { m, mat, row: h.row, f: u.f, gray: 0, flash: 0 };
  }
  foot(p, x, y) {
    let m = this.feet.get(p.id);
    if (!m) {
      const c = p.side ? (this.foe === 'marrow' ? '#3b4045' : '#2f7f8c') : '#c2452b', b = new Build();
      b.add(new T.CylinderGeometry(.24, .27, .06, 8), '#39424a', 0, .03, 0).box(.07, .16, .08, '#2b3136', -.05, .14, 0).box(.07, .16, .08, '#2b3136', .05, .14, 0)
        .box(.2, .2, .13, c, 0, .32, 0).box(.13, .13, .13, '#e8d9b8', 0, .49, 0).box(.03, .5, .03, '#39424a', .19, .3, 0).box(.18, .12, .02, '#f0a92c', .27, .5, 0);
      m = b.mesh(); m.scale.setScalar(1.15); this.scene.add(m); this.feet.set(p.id, m);
    }
    m.position.set(wx(x), 0, wz(y)); return m;
  }

  // ---- animation ----
  anim(ms, fn) { if (still) ms = Math.min(ms, 120); return new Promise(done => this.fx.push({ t: 0, ms: this.fast ? ms / 2 : ms, fn, done })); }
  async walk(id, path) {
    const v = this.units.get(id);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i]; v.f = b.x > a.x ? 1 : b.x < a.x ? 3 : b.y > a.y ? 2 : 0; this.track(a, b);
      await this.anim(150, t => v.m.position.set(lerp(wx(a.x), wx(b.x), t), Math.abs(Math.sin(t * Math.PI)) * .07, lerp(wz(a.y), wz(b.y), t)));
    }
    v.m.position.y = 0;
  }
  async lunge(id, to, shots, w) {
    const m = this.units.get(id).m, x = m.position.x, z = m.position.z, from = { x: x + (W - 1) / 2, y: z + (H - 1) / 2 }, blunt = BLUNT.test(w.name);
    for (const q of shots.length ? shots : [{ hit: true }]) {
      let struck = false;
      await this.anim(260, t => {
        const k = Math.sin(t * Math.PI) * .45; m.position.x = lerp(x, wx(to.x), k); m.position.z = lerp(z, wz(to.y), k);
        if (t < .4 || struck) return; struck = true;
        const d = this.aim(from, to), left = Math.cos(d) < -.01;
        if (!blunt) this.sprite('slash', lerp(from.x, to.x, .8), lerp(from.y, to.y, .8), { h: .6, angle: left ? d - Math.PI : d, flip: left });
        if (q.hit) { this.impact(from, to, q, w); if (blunt) { this.sprite('dust', to.x, to.y); this.shake = Math.max(this.shake, .07); } }
        else if (blunt) this.sprite('dirt', to.x, to.y, { h: .1 });
      });
    }
    m.position.x = x; m.position.z = z;
  }
  // q is one graded shot, or null when nothing is rolled (blasts, towers)
  async tracer(from, to, q, w) {
    const side = from.side ? this.foe : 'salvage', heavy = w.dice === 1, rocket = w.indirect && !w.area, kind = w.area ? 'grenade' : (rocket ? 'missile-' : heavy ? 'slug-' : 'round-') + side;
    const len = Math.hypot(to.x - from.x, to.y - from.y) || 1, ux = (to.x - from.x) / len, uy = (to.y - from.y) / len, miss = q && !q.hit, rnd = () => Math.random() - .5;
    const a = { x: from.x + ux * .36, y: from.y + uy * .36, h: rocket ? .95 : .62 }, c = { x: to.x, y: to.y, h: q ? HIGH[q.part] || .62 : w.area ? .1 : .6 };
    if (miss) {                                             // goes wide and lands in the salt behind
      const on = w.indirect ? 0 : .7 + Math.random() * .9, off = (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .4);
      c.x = clamp(to.x + ux * on - uy * off, -.4, W - .6); c.y = clamp(to.y + uy * on + ux * off, -.4, H - .6); c.h = .05;
    }
    const arc = w.indirect ? 1.5 + len * .12 + rnd() * .5 : 0, sway = rocket ? rnd() * 1.6 : 0;
    const at = t => { const k = Math.sin(t * Math.PI); return { x: lerp(a.x, c.x, t) - uy * k * sway, y: lerp(a.y, c.y, t) + ux * k * sway, h: lerp(a.h, c.h, t) + k * arc }; };
    this.sprite((heavy && !w.area ? 'muzzleBig-' : 'muzzle-') + side, a.x, a.y, { h: a.h, angle: this.aim(at(0), at(.05)) });
    const m = this.sprite(kind, a.x, a.y, a); let puffs = 0;
    await this.anim(w.indirect ? 380 + len * 40 : 60 + len * 34, t => {
      Object.assign(m, at(t)); m.angle = this.aim(at(t), at(t + .02));
      if (rocket && !still) for (const n = t * (5 + len); puffs < n; puffs++) { const p = at(puffs / (5 + len)); this.sprite('puff', p.x, p.y, { h: p.h }); }
    });
    m.gone = true;
    if (miss) this.sprite('dirt', c.x, c.y); else if (!w.area) this.impact(from, to, q, w);
  }
  impact(from, to, q, w) {                                  // what the strike looks like follows how it was graded
    const g = q?.g || 'hit', d = this.aim(from, to), flip = Math.abs(Math.cos(d)) < .2 ? Math.random() < .5 : Math.cos(d) < 0, h = (HIGH[q?.part] || .62) - .62;
    const s = q?.part === 'la' || q?.part === 'll' ? -1 : q?.part ? 1 : 0, x = to.x + (q?.part && q.part !== 'f' ? s * .16 : 0) + (Math.random() - .5) * .12;
    if (to.shield && to.shield === q?.part) this.sprite('guard', to.x, to.y, { h: .62, angle: d });
    this.sprite(g === 'critical' ? 'critical' : g === 'graze' ? 'graze' : Math.random() < .5 ? 'hit' : 'hit2', x, to.y, { h, flip, k: w.dmg >= 4 && g === 'hit' ? 1.3 : 1 });
    if (g === 'critical') this.shake = Math.max(this.shake, .06);
  }
  boom(x, y, big = true, scorch = true) { this.shake = Math.max(this.shake, big ? .16 : .07); if (scorch) this.scorch(x, y); this.sprite(big ? 'blast' : 'pop', x, y); }

  // ---- baked pixel effects (fx/, made with the Pixel FX forge) ----
  sprite(name, x, y, { h = 0, angle = 0, flip = false, k = 1 } = {}) {
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: FXV, fragmentShader: FXF, uniforms: { uMap: { value: this.maps.fx }, uLift: this.lift, uCell: { value: new T.Vector4() }, uQuad: { value: new T.Vector4() }, uTurn: { value: new T.Vector4() } } });
    const m = new T.Mesh(QUAD, mat), s = { m, mat, d: FX[name], t: 0, x, y, h, angle, flip, k, gone: false }; m.frustumCulled = false; m.renderOrder = 12; m.visible = false;
    this.scene.add(m); this.sprites.push(s); return s;
  }
  drawSprites(dt) {
    this.sprites = this.sprites.filter(s => {
      const { d, mat: { uniforms: q }, m } = s, n = d.f.length; s.t += dt * (this.fast ? 1.5 : 1);
      let i = Math.floor(s.t * d.fps / 1000), end = s.gone || (!d.loop && i >= n);
      if (still) { end = s.gone || (!d.loop && s.t > 260); i = d.loop ? 0 : Math.min(n - 1, 3); }   // reduced motion: one held frame
      if (end) { this.scene.remove(m); s.mat.dispose(); return false; }
      const f = d.f[i % n]; m.visible = !!f; if (!f) return true;
      m.position.set(wx(s.x), 0, wz(s.y)); q.uCell.value.set(f[0] / SHEET[0], 1 - (f[1] + f[3]) / SHEET[1], f[2] / SHEET[0], f[3] / SHEET[1]);
      q.uQuad.value.set(f[4], f[5], f[2], f[3]).multiplyScalar(s.k * this.lift.value.y ** -1.2 / FXP); q.uTurn.value.set(Math.cos(s.angle), Math.sin(s.angle), s.flip ? -1 : 1, s.h); return true;
    });
  }
  aim(a, b) {                                               // angle on screen of a line across the board
    const v = new T.Vector3(b.x - a.x, 0, b.y - a.y).transformDirection(this.cam.matrixWorldInverse).multiplyScalar(Math.hypot(b.x - a.x, b.y - a.y));
    return Math.atan2(v.y + (b.h ?? 0) - (a.h ?? 0), v.x);
  }
  flash(id) { const v = this.units.get(id); v.flash = 1; }
  async topple(e) {
    const id = e.x + ',' + e.y, o = this.objs.get(id); if (!o) return;
    const ax = new T.Vector3(e.dir[1], 0, -e.dir[0]);
    await this.anim(620, t => { o.m.quaternion.setFromAxisAngle(ax, t * t * Math.PI / 2); this.r.shadowMap.needsUpdate = true; });
    this.shake = .1; for (const q of e.tiles) { this.sprite('dust', q.x, q.y); this.scorch(q.x, q.y); }
    this.scene.remove(o.m); this.objs.delete(id); this.setTile(e.x, e.y, 'stump');
    for (const q of e.tiles) if (!isTower(this.objs.get(q.x + ',' + q.y)?.k) && !this.objs.has(q.x + ',' + q.y)) this.setTile(q.x, q.y, 'rubble');
  }
  async eject(e) {
    const m = this.foot({ id: e.id, side: e.side }, e.fx, e.fy); let puffs = 0;
    await this.anim(520, t => {
      const h = Math.sin(t * Math.PI) * 1.6; m.position.set(lerp(wx(e.fx), wx(e.x), t), h, lerp(wz(e.fy), wz(e.y), t));
      if (!still) for (; puffs < t * 7; puffs++) this.sprite('puff', lerp(e.fx, e.x, t), lerp(e.fy, e.y, t), { h });
    });
    m.position.y = 0; this.sprite('dirt', e.x, e.y);
  }
  async slide(id, x, y) { const m = this.units.get(id).m, a = m.position.x, b = m.position.z; await this.anim(180, t => m.position.set(lerp(a, wx(x), t), 0, lerp(b, wz(y), t))); }

  // ---- overlay drawing (2D canvas laid on the salt) ----
  overlay(fn) {
    for (const { g, tex } of [this.under, this.over]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W * OV, H * OV); g.setTransform(OV, 0, 0, OV, 0, 0); tex.needsUpdate = true; }
    fn(this.under.g, this.over.g);
  }

  // ---- camera ----
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.size = { w, h };
    const free = Math.max(120, h - this.pad.top - this.pad.bottom), tan = Math.tan(this.cam.fov * Math.PI / 360);
    const side = this.want.yaw % 2 ? [H, W] : [W, H];
    this.far = Math.max((side[0] + .8) / 2 / (tan * w / h), (side[1] + 1.4) / 2 / (tan * free / h)); this.near = Math.min(this.far * .66, clamp(6.4 / 2 / (tan * w / h), 10, 19));
    this.cam.setViewOffset(w, h, 0, (this.pad.bottom - this.pad.top) / 2, w, h);
  }
  setPad(top, bottom) { if (Math.abs(top - this.pad.top) + Math.abs(bottom - this.pad.bottom) > 3) { this.pad = { top, bottom }; this.resize(); } }
  place(v) {
    const z = ease(clamp(v.zoom, 0, 1)), pitch = lerp(87, 40, z) * Math.PI / 180, d = lerp(this.far, this.near, clamp(v.zoom, 0, 1)), a = v.yaw * Math.PI / 2;
    this.cam.position.set(v.x + Math.sin(a) * Math.cos(pitch) * d, Math.sin(pitch) * d, v.z + Math.cos(a) * Math.cos(pitch) * d);
    this.cam.lookAt(v.x, 0, v.z); this.cam.updateMatrixWorld();
  }
  limit() { const k = clamp(this.want.zoom, 0, 1), v = this.want; v.zoom = k; const mx = (W / 2 - 1.8) * k, mz = (H / 2 - 2.4) * k; v.x = clamp(v.x, -mx, mx); v.z = clamp(v.z, -mz, mz); }
  focus(x, y, force) { if (this.want.zoom < .15 && !force) return; this.want.x = wx(x); this.want.z = wz(y); this.limit(); }
  ground3(px, py) {
    const n = new T.Vector2(px / this.size.w * 2 - 1, 1 - py / this.size.h * 2), rc = new T.Raycaster(); rc.setFromCamera(n, this.cam);
    const k = -rc.ray.origin.y / rc.ray.direction.y; return rc.ray.at(k, new T.Vector3());
  }
  pick(px, py) { const p = this.ground3(px, py); return { x: Math.round(p.x + (W - 1) / 2), y: Math.round(p.z + (H - 1) / 2) }; }
  screen(x, y, up = 0) { const v = new T.Vector3(wx(x), up, wz(y)).project(this.cam); return { x: (v.x + 1) / 2 * this.size.w, y: (1 - v.y) / 2 * this.size.h }; }
  headOf(id) { const m = this.units.get(id).m.position, z = clamp(this.view.zoom, 0, 1), v = new T.Vector3(m.x, 0, m.z).applyMatrix4(this.cam.matrixWorldInverse); v.y += lerp(.6, 1.18, z); v.applyMatrix4(this.cam.projectionMatrix); return { x: (v.x + 1) / 2 * this.size.w, y: (1 - v.y) / 2 * this.size.h }; }
  zoomBy(k, px, py) {
    const a = px == null ? null : this.ground3(px, py); this.want.zoom = clamp(this.want.zoom + k, 0, 1);
    if (a && k > 0) { this.want.x += (a.x - this.want.x) * Math.min(1, k * 1.6); this.want.z += (a.z - this.want.z) * Math.min(1, k * 1.6); } this.limit();
  }
  panBy(dx, dy) {
    const c = { x: this.size.w / 2, y: this.size.h / 2 }, a = this.ground3(c.x, c.y), b = this.ground3(c.x - dx, c.y - dy);
    this.want.x += b.x - a.x; this.want.z += b.z - a.z; this.limit(); this.view.x = this.want.x; this.view.z = this.want.z;
  }
  turn() { this.want.yaw++; this.resize(); }

  tick(now) {
    requestAnimationFrame(this.tick);
    const dt = Math.min(50, now - this.last); this.last = now; if (!this.size) return;
    const k = still ? 1 : 1 - Math.exp(-dt / 90), v = this.view;
    for (const q of ['x', 'z', 'zoom', 'yaw']) v[q] += (this.want[q] - v[q]) * k;
    this.place(v);
    if (this.shake > .002 && !still) { this.cam.position.x += (Math.random() - .5) * this.shake; this.cam.position.z += (Math.random() - .5) * this.shake; this.shake *= .88; this.cam.updateMatrixWorld(); }
    for (const f of [...this.fx]) { f.t += dt; const t = Math.min(1, f.t / f.ms); f.fn(t); if (t === 1) { this.fx.splice(this.fx.indexOf(f), 1); f.done(); } }
    const z = ease(clamp(v.zoom, 0, 1)), yaw = Math.round(v.yaw), flat = 1 - z; this.lift.value.set(-.33 * flat, 1 - .2 * flat); this.drawSprites(dt);
    for (const u of this.units.values()) {
      const col = [2, 1, 0, 3][((u.f - yaw) % 4 + 4) % 4], q = u.mat.uniforms, sc = 1 - .2 * flat; // atlas columns face S E N W
      q.uCell.value.set(col / 4, 1 - (u.row + 1) / 5, .25, .2); q.uSize.value.set(256 / PPT * sc, 296 / PPT * sc); q.uLift.value = -.3 * flat;
      q.uGray.value += (u.gray - q.uGray.value) * k; u.flash *= Math.exp(-dt / 110); q.uFlash.value = u.flash;
    }
    this.fade(); this.onframe?.(); this.r.render(this.scene, this.cam);
  }
  fade() {                                                  // see through anything standing in front of a HUSK
    const c = this.cam.position, box = new T.Box3(), ray = new T.Ray(), hit = new T.Vector3();
    const test = (m, cx, cz, hx, hz, h) => {
      box.min.set(cx - hx, .05, cz - hz); box.max.set(cx + hx, h, cz + hz); let on = false;
      for (const u of this.units.values()) {
        if (!u.m.visible) continue;
        for (const up of [.15, .75]) { const to = u.m.position.clone().setY(up), len = to.distanceTo(c); ray.set(c, to.sub(c).normalize()); if (ray.intersectBox(box, hit) && hit.distanceTo(c) < len - .3) on = true; }
      }
      const want = on ? .32 : 1, a = m.material; a.opacity += (want - a.opacity) * .2; const tr = a.opacity < .97;
      if (a.transparent !== tr) { a.transparent = tr; a.depthWrite = !tr; a.needsUpdate = true; } if (!tr) a.opacity = 1;
    };
    if (this.hullMesh) test(this.hullMesh, this.hullMesh.position.x, this.hullMesh.position.z, 1.9, .9, 1.6);
    for (const o of this.objs.values()) if (isTall(o.k)) test(o.m, o.m.position.x, o.m.position.z, .34, .34, 2.2);
  }
}
export const loadTextures = async art => Object.fromEntries(await Promise.all(Object.entries(art).map(async ([k, u]) => [k, await new T.TextureLoader().loadAsync(URL.createObjectURL(await (await fetch(u)).blob()))])));
export { DIRS };
