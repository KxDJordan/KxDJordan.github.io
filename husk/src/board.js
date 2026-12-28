// Three.js view: the salt board, standing objects, HUSK standees, camera and effects.
import * as T from 'three';
import { W, H, DIRS, HUSKS, isTower, isTall, MAPS, lit } from './rules.js';
import { PROPS, SIZE } from './props.js';
import { FX, SHEET } from './fx.js';
import { arms, stuff } from './arms.js';

const PX = 128, MK = 48, OV = 72, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const grid = t => HUSKS[t].grid || [4, 5];
// A picture that stands upright on a tile: scenery, or for the houses drawn with one, a machine's own wreck ('wreck:deluge').
const pic = n => { if (PROPS[n]) return { p: PROPS[n], cell: cellOf(PROPS[n]), map: 'props', k: PPP }; const h = HUSKS[n.slice(6)], big = h.cls[0] === 'goliath' ? TALL : 1, [w, r] = h.grid; return { p: [0, 0, 256, 296, 128], cell: [4 / w, 1 - (h.row + 1) / r, 1 / w, 1 / r], map: h.sheet, k: PPT * 1.08 / big }; }, TALL = 1.5;       // how far a goliath stands over everyone else
const wx = x => x - (W - 1) / 2, wz = y => y - (H - 1) / 2;
let { map: MAP, elev: ELEV } = MAPS[0], LV = ELEV;                                              // ground levels as drawn now; charges can lower them
const HT = .42, lv = (x, y) => LV[Math.round(y)]?.[Math.round(x)] ?? 0, gy = (x, y) => lv(x, y) * HT;   // height of one level, in tiles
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
function table() {
  const b = new Build();
  b.box(W + .5, .34, H + .5, '#8b7c62', 0, -.19, 0).box(W + .7, .34, H + .7, '#5d4a3b', 0, -.52, 0).box(W + 1.1, .26, H + 1.1, '#262e33', 0, -.82, 0);
  return b.mesh();
}

// ---- lamps: gunfire, blasts and fire light the ground, scenery and machines through one short shared list ----
const LAMPS = 8, UL = { uLP: { value: Array.from({ length: LAMPS }, () => new T.Vector4()) }, uLC: { value: Array.from({ length: LAMPS }, () => new T.Color()) }, uLN: { value: 0 } };
const LIT = `uniform vec4 uLP[${LAMPS}]; uniform vec3 uLC[${LAMPS}]; uniform int uLN;
vec3 lamps(vec3 p){ vec3 s=vec3(0.); for(int i=0;i<${LAMPS};i++){ if(i>=uLN) break; float d=max(0.,1.-distance(p,uLP[i].xyz)/uLP[i].w); s+=uLC[i]*floor(d*d*10.+.6)/10.; } return s; }`;
const underLamps = m => { m.onBeforeCompile = o => {        // the ground is an ordinary lit material: add the lamps at the end
  Object.assign(o.uniforms, UL); o.vertexShader = 'varying vec3 vWP;\n' + o.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
  o.fragmentShader = 'varying vec3 vWP;\n' + LIT + '\n' + o.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*lamps(floor(vWP*20.+.5)/20.);\n#include <opaque_fragment>'); }; return m; };
const GUN = { salvage: '#ff9a35', tidewall: '#35c8ff', marrow: '#ff5236', cordite: '#ffb52a', lodestar: '#ffc02e', choir: '#a93cff' }, HOT = '#ffa347';
// What each effect throws: colour, reach in tiles, strength, and w for a loop that wavers.
const GLOW = { blast: [HOT, 4.4, 2.6], pop: [HOT, 2.3, 1.5], warhead: [HOT, 2.7, 1.8], warhead2: [HOT, 2.7, 1.8], critical: ['#ffc46a', 2.2, 1.5], hit: ['#ffb35a', 1.3, .8], hit2: ['#ffb35a', 1.3, .8], graze: ['#ffd9a0', .9, .5], guard: ['#bfe6ff', 1.4, .8],
  'ail-burn': [HOT, 1.7, .8, 1], 'onset-burn': [HOT, 2.2, 1.4], 'ail-shock': ['#5cb8ff', 1.2, .45, 1], 'onset-shock': ['#5cb8ff', 2, 1.3] };
for (const [k, v] of Object.entries({ pellet: [.7, .4], round: [1, .7], tracer: [1.1, .7], slug: [1.7, 1.3], shell: [1.6, 1], spike: [1.8, 1.4], bolt: [1.7, 1.3], orb: [2, 1.5], pulse: [1.3, .9], coil: [2.2, 1.8], well: [1.6, .8], jet: [2.4, 1.5], fan: [2.7, 1.8], brake: [3.2, 2.1], ring: [2.2, 1.5], charge: [2, 1.1], 'beam-line': [1.4, .8], 'beam-lance': [2.2, 1.4], 'beam-helix': [2, 1.2],
  plasma: [2.2, 1.6], zap: [2.1, 1.5], pierce: [1.9, 1.4], sizzle: [1.2, .9], pull: [1.8, .9], cross: [1.5, .7], slash: [1.5, .7], thrust: [1.5, .7], drill: [1.5, .9], slam: [1.8, 1] })) GLOW[k] = [HOT, ...v];      // these take the colour they are drawn in
Object.assign(GLOW, { rocket: [HOT, 1.6, 1.1], 'chip-metal': ['#ffcf7a', 1.1, .7], 'chip-glass': ['#ff9a40', 1.6, 1.2] });
// ---- how a machine carries a blow in: seconds drawn back, share of the time, reach, hop ----
// back: how far it draws off. to: how far it goes, as a share of the gap. ms: how long. at: when it lands. hold: how long it stays there. up: a leap.
const MOVES = { step: { back: .13, to: .45, ms: 210, at: .47 }, poke: { back: .06, to: .4, ms: 130, at: .4 }, dash: { back: .22, to: .74, ms: 240, at: .46 }, reach: { back: .2, to: .28, ms: 250, at: .46, hold: .1 }, heave: { back: .26, to: .5, ms: 430, at: .62, hold: .08 }, leap: { back: .05, to: .62, ms: 400, at: .56, up: .62 },
  spin: { back: .1, to: .52, ms: 250, at: .42, hold: .08, arc: .34 }, grind: { back: .16, to: .48, ms: 560, at: .24, hold: .46, rattle: 1 }, rush: { back: .32, to: .66, ms: 360, at: .5 }, grab: { back: .1, to: .5, ms: 440, at: .4, hold: .26 } };

// ---- weight: how each class of machine springs, steps and sways ----
const BUILD = { goliath: { k: 60, c: 9, give: .35, step: 300, hop: .03, lean: .05, sway: .009, beat: .8 }, light: { k: 250, c: 13, give: 1.25, step: 130, hop: .1, lean: .15, sway: .014, beat: 2.3 }, medium: { k: 150, c: 11, give: 1, step: 160, hop: .065, lean: .11, sway: .012, beat: 1.6 }, heavy: { k: 80, c: 8.5, give: .72, step: 215, hop: .04, lean: .08, sway: .011, beat: 1.05 } };
const build = c => BUILD[[].concat(c || 'light').at(-1)] || BUILD.medium;

// ---- scenery: upright sprites from assets/props.webp ----
const SUN = [-7, 12, -4], PPP = 235, LOW = ['plate', 'crates', 'boulders', 'anchor', 'barrels', 'ribs'];
const YARD = { stack: ['sleepers', 'signal', 'drum', 'pallets', 'crates', 'barrels'], ruin: ['car', 'bricks', 'lamp', 'fountain', 'car', 'bricks'], town: ['bricks', 'lamp', 'fountain', 'car', 'crates', 'lamp'], works: ['drum', 'pallets', 'crates', 'signal', 'drum', 'plate'] }, ODD = { dump: 'barrels', pen: 'cageOpen', pod: 'cockpit', beacon: 'beacon' }; let BLOCK = null;      // what stands on a built-up map
// Some scenery has four pictures ('car', 'car~1' to 'car~3'). For these they are its four sides, and it shows whichever faces us; for the rest they are four different ones, and each keeps its own.
const SIDES = ['ruin0', 'sleepers', 'signal', 'drum', 'car', 'bricks', 'lamp', 'cockpit'];
const seen = (o, yaw) => { const n = `${o.name}~${((o.turn + (SIDES.includes(o.name) ? yaw : 0)) % 4 + 4) % 4}`; return PROPS[n] ? n : o.name; };
function propName(k, x, y) {
  const n = Math.floor(hash(x, y, 5) * 60); if (ODD[k]) return ODD[k]; if (k === 'house' || k === 'shell') return (BLOCK === 'works' ? 'works' : 'town') + (x + 2 * y + (y >> 1)) % 4 + (k === 'shell' ? 'b' : ''); if (k === 'rubble' && BLOCK) return 'bricks'; if (k === 'block') return (BLOCK || 'stack') + (x + 2 * y + (y >> 1)) % 4;      // no two alike side by side
  if (k === 'low' && BLOCK) return YARD[BLOCK][n % 6]; if (isTower(k)) return k + n % 4; if (k === 'wreck') return k + n % 2; if (k === 'low') return LOW[n % 6];
  let best = 9, was = 'coral';                              // stumps and rubble match the tower that stood nearest
  MAP.forEach((r, j) => [...r].forEach((c, i) => { const d = Math.hypot(i - x, j - y); if ((c === 'T' || c === 'P') && d < best) { best = d; was = c === 'T' ? 'coral' : 'pylon'; } }));
  return was + (k === 'stump' ? 'Stump' : 'Rubble');
}
// uAxis is where the sprite's upright points on screen, so a tower can topple in any direction.
const PROPV = `uniform vec4 uQuad; uniform vec2 uAxis; uniform float uLift; uniform float uNear; varying vec2 vUv; varying vec3 vWP;
void main(){ vUv=uv; vec2 q=uQuad.xy+uv*uQuad.zw, n=normalize(uAxis); q=vec2(n.y,-n.x)*q.x+uAxis*q.y+vec2(0.,uLift);
 vec4 c=modelMatrix*vec4(0.,0.,0.,1.); vec4 v=viewMatrix*c; v.xy+=q; gl_Position=projectionMatrix*v;
 vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vec3 f=normalize(cross(r,vec3(0.,1.,0.)));
 vec3 w=c.xyz+vec3(0.,max(q.y,0.),0.)+f*(max(-q.y,0.)*1.6+.1+uNear); vWP=w+r*q.x+f*.4;
 vec4 d=projectionMatrix*viewMatrix*vec4(w,1.); gl_Position.z=d.z/d.w*gl_Position.w; }`;
const PROPF = LIT + `varying vec3 vWP; uniform sampler2D uMap; uniform vec4 uCell; uniform float uFade; uniform vec3 uSky; varying vec2 vUv;
void main(){ vec4 t=texture2D(uMap,uCell.xy+vUv*uCell.zw); if(t.a<.5) discard; gl_FragColor=vec4(t.rgb*(uSky+lamps(vWP)),uFade);
 #include <colorspace_fragment>
 }`;
const cellOf = p => [p[0] / SIZE[0], 1 - (p[1] + p[3]) / SIZE[1], p[2] / SIZE[0], p[3] / SIZE[1]];

// The board surface: every tile's top at its own height, sharing one flat picture.
function tops(up) {
  const p = [], uv = [], n = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [i, j] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { p.push(wx(x) - .5 + i, gy(x, y) + up, wz(y) - .5 + j); uv.push((x + i) / W, 1 - (y + j) / H); n.push(0, 1, 0); }
  return geo(p, uv, n);
}
function cliffs() {
  const p = [], uv = [], n = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) DIRS.forEach(([dx, dy]) => {
    const a = lv(x, y), b = lv(x + dx, y + dy), sx = dy, sy = -dx;  // sx, sy runs left to right seen from outside
    for (let l = b; l < a; l++) for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      p.push(wx(x) + dx * .5 + sx * (i - .5), (l + j) * HT, wz(y) + dy * .5 + sy * (i - .5)); uv.push(((x + y) % 2 + i) / 2, j); n.push(dx, 0, dy);
    }
  });
  return geo(p, uv, n);
}
function geo(p, uv, n) { const g = new T.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['uv', uv, 2], ['normal', n, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s)); return g; }

// ---- standees ----
// uPose leans the figure (x, y) and stretches it (z). Its feet stay put.
const VERT = `uniform vec2 uSize, uAnchor; uniform float uLift; uniform vec3 uPose; varying vec2 vUv; varying vec3 vWP;
void main(){ vUv=uv; vec2 q=(uv-uAnchor)*uSize; q.y+=uLift*uSize.y; float h=max(0.,uv.y-.2)/.8; q+=uPose.xy*h; q.y+=uPose.z*h*uSize.y;
 vec4 c=modelMatrix*vec4(0.,0.,0.,1.); vec4 v=viewMatrix*c; v.xy+=q; gl_Position=projectionMatrix*v;
 vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vec3 f=normalize(cross(r,vec3(0.,1.,0.)));
 vec3 w=c.xyz+r*q.x*.6+vec3(0.,max(q.y,0.),0.)+f*(max(-q.y,0.)*1.6+.12); vWP=w+r*q.x*.4+f*.4;
 vec4 d=projectionMatrix*viewMatrix*vec4(w,1.); gl_Position.z=d.z/d.w*gl_Position.w; }`;
const FRAG = LIT + `varying vec3 vWP; uniform sampler2D uMap; uniform vec4 uCell; uniform float uGray,uFlash,uLit; uniform vec3 uSky; varying vec2 vUv;
void main(){ vec4 t=texture2D(uMap,uCell.xy+vUv*uCell.zw); if(t.a<.5) discard;
 vec3 c=mix(t.rgb,vec3(dot(t.rgb,vec3(.3,.6,.1)))*.62,uGray)*(mix(uSky,vec3(1.08,1.,.86),uLit)+lamps(vWP)*1.25); gl_FragColor=vec4(mix(c,vec3(1.,.95,.85),uFlash),1.);
 #include <colorspace_fragment>
 }`;
// Effects: an upright quad in view space, turned about its anchor, drawn a little nearer than the machine it lands on.
const FXV = `uniform vec4 uQuad,uTurn; uniform vec2 uLift; varying vec2 vUv;
void main(){ vUv=uv; vec2 q=uQuad.xy+uv*uQuad.zw; q.x*=uTurn.z; q=vec2(q.x*uTurn.x-q.y*uTurn.y,q.x*uTurn.y+q.y*uTurn.x);
 vec4 c=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); vec4 v=c; v.xy+=q+vec2(0.,uTurn.w*uLift.y+uLift.x); gl_Position=projectionMatrix*v;
 vec4 d=projectionMatrix*(viewMatrix*(modelMatrix*vec4(0.,0.,0.,1.)+vec4(0.,.4,0.,0.))+vec4(0.,0.,1.1,0.)); gl_Position.z=d.z/d.w*gl_Position.w; }`;
// Weapon effects are drawn in greys: uTint runs them from its own shade, through the colour, up to white.
const FXF = `uniform sampler2D uMap; uniform vec4 uCell,uTint; varying vec2 vUv;
void main(){ gl_FragColor=texture2D(uMap,uCell.xy+vUv*uCell.zw); if(gl_FragColor.a<.02) discard;
 if(uTint.a>0.){ float l=sqrt(max(gl_FragColor.r,gl_FragColor.g)); gl_FragColor.rgb=l<.78?mix(uTint.rgb*.05,uTint.rgb,l*l*1.64):mix(uTint.rgb,vec3(1.),(l-.78)/.22); }
 #include <colorspace_fragment>
 }`;
const QUAD = new T.PlaneGeometry(1, 1), FXP = 48;          // effect pixels per tile
const HIGH = { f: .66, la: .62, ra: .62, ll: .3, rl: .3 };
const PPT = 215, SALT = '#f0e6d6';                                           // sprite pixels per tile

export class Board {
  constructor(canvas, maps) {
    this.canvas = canvas;
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.shadowMap.autoUpdate = false;
    this.scene = new T.Scene(); this.scene.background = new T.Color('#1c3037');
    this.cam = new T.PerspectiveCamera(32, 1, .5, 160);
    this.maps = maps; Object.values(maps).forEach(m => { m.colorSpace = T.SRGBColorSpace; m.magFilter = T.LinearFilter; m.minFilter = T.LinearMipmapLinearFilter; m.anisotropy = 4; });
    Object.assign(maps.fx, { magFilter: T.NearestFilter, minFilter: T.LinearFilter, generateMipmaps: false }); this.salt = maps.ground.image;
    this.view = { x: 0, z: 0, zoom: 0, yaw: 0 }; this.want = { ...this.view };
    this.pad = { top: 0, bottom: 0 }; this.units = new Map(); this.feet = new Map(); this.objs = new Map(); this.sheets = []; this.fx = []; this.sprites = []; this.lift = { value: new T.Vector2(0, 1) }; this.shake = 0; this.z = 0; this.shot = null; this.close = { k: 0, x: 0, y: 0, z: 0, yaw: 0 }; this.slow = 1; this.hold = 0; this.fine = true; this.embers = [];
    this.tint = { value: new T.Color(1, 1, 1) }; this.scene.add(this.dome = new T.HemisphereLight('#dcebf0', '#8a6d52', 1.55));
    const sun = this.sun = new T.DirectionalLight('#ffe3bd', 2.5); sun.position.set(...SUN); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .03;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); this.scene.add(sun);
    this.scene.add(table()); this.ground(); this.ship = null;
    // Draw order: ground, scorches (-1), ground marks (0), scenery (3), arrow tiles (5), standees (10), see-through scenery (11), effects (12).
    this.under = this.layer(0, true); this.over = this.layer(5, false);
    this.tick = this.tick.bind(this); this.last = performance.now(); requestAnimationFrame(this.tick);
  }
  layer(order, depthTest) {
    const c = document.createElement('canvas'); c.width = W * OV; c.height = H * OV;
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const p = new T.Mesh(tops(.015), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest, toneMapped: false }));
    p.renderOrder = order; this.scene.add(p); this.sheets.push([p, .015]); return { g: c.getContext('2d'), tex };
  }
  paintGround(g) {                                          // the salt sheet laid as overlapping, feathered patches
    const c = g.canvas;
    const t = document.createElement('canvas'); t.width = t.height = 256; const q = t.getContext('2d');
    const patch = (r, n, x, y, size, soft = .3, flip = 0) => {  // sheet row and column, centre in tiles
      q.globalCompositeOperation = 'source-over'; q.setTransform(flip & 1 ? -1 : 1, 0, 0, flip & 2 ? -1 : 1, flip & 1 ? 256 : 0, flip & 2 ? 256 : 0); q.clearRect(0, 0, 256, 256); q.drawImage(this.salt, n * 256, r * 256, 256, 256, 0, 0, 256, 256);
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-in';
      if (soft) for (const [a, b] of [[256, 0], [0, 256]]) { const m = q.createLinearGradient(0, 0, a, b); m.addColorStop(0, 'transparent'); m.addColorStop(soft, '#000'); m.addColorStop(1 - soft, '#000'); m.addColorStop(1, 'transparent'); q.fillStyle = m; q.fillRect(0, 0, 256, 256); }
      g.drawImage(t, (x - size / 2) * PX, (y - size / 2) * PX, size * PX, size * PX);
    };
    g.fillStyle = '#d3c6b1'; g.fillRect(0, 0, c.width, c.height);
    for (let j = 0; j * 1.35 < H + 1.4; j++) for (let i = 0; i * 1.35 < W + 1.4; i++) { const n = hash(i, j); patch(BLOCK === 'stack' || BLOCK === 'works' ? 4 : n < .72 ? 0 : 1, Math.floor(hash(j, i, 1) * 4), i * 1.35, j * 1.35, 2.1, .3, Math.floor(hash(i, j, 2) * 4)); }
    if (BLOCK) this.pave(patch, g);
    else MAP.forEach((r, y) => [...r].forEach((k, x) => {         // a few marks on open salt
      const n = hash(x, y, 7), f = Math.floor(hash(y, x, 8) * 4); if (k !== '.' || DIRS.some(([i, j]) => (ELEV[y + j]?.[x + i] ?? 0) !== ELEV[y][x])) return;
      if (n < .035) patch(2, 0, x + .5, y + .5, 1.7, .12, f); else if (n < .08) patch(2, 1, x + .5, y + .5, 1.5, .12, f); else if (n < .1) patch(2, 2, x + .5, y + .5, 1.2, .16); else if (n < .13) patch(3, 1, x + .5, y + .5, 1.1, .08, f);
    }));
    MAP.forEach((r, y) => [...r].forEach((k, x) => { if (k === 'H') patch(3, 3, x + .5, y + .5, 1, 0); }));
    LV.forEach((r, y) => r.forEach((l, x) => {              // higher shelves are paler; ledges get a bright lip above and a shaded foot below
      if (l) { g.fillStyle = `rgba(255,250,236,${l * .22})`; g.fillRect(x * PX, y * PX, PX, PX); }
      DIRS.forEach(([dx, dy], f) => {
        const d = l - lv(x + dx, y + dy); if (!d) return; const cut = (at, len) => f === 0 ? [x * PX, y * PX + at, PX, len] : f === 1 ? [(x + 1) * PX - at - len, y * PX, len, PX] : f === 2 ? [x * PX, (y + 1) * PX - at - len, PX, len] : [x * PX + at, y * PX, len, PX];
        if (d < 0) { if (LV[y + dy]?.[x + dx] != null) for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(58,42,30,${.44 - i * .08})`; g.fillRect(...cut(i * 6, 6)); } }
        else { g.fillStyle = 'rgba(92,68,46,.85)'; g.fillRect(...cut(0, 4)); g.fillStyle = 'rgba(255,252,240,.75)'; g.fillRect(...cut(4, 5)); }
      });
    }));
    g.fillStyle = 'rgba(62,48,34,.3)';
    for (let i = 0; i <= W; i++) g.fillRect(Math.min(i * PX - 1, c.width - 2), 0, 2, c.height);
    for (let j = 0; j <= H; j++) g.fillRect(0, Math.min(j * PX - 1, c.height - 2), c.width, 2);
  }
  pave(patch, g) {                                          // concrete and track for the yard, cobbles for the street
    const flat = (x, y) => MAP[y]?.[x] === '.' && !DIRS.some(([i, j]) => (ELEV[y + j]?.[x + i] ?? 0) !== ELEV[y][x]), each = f => MAP.forEach((r, y) => [...r].forEach((k, x) => f(x, y, hash(x, y, 7), k)));
    if (BLOCK === 'ruin' || BLOCK === 'town') {
      for (let j = 0; j * 1.1 < H + 1; j++) for (let i = 0; i * 1.1 < W + 1; i++) patch(hash(i, j, 3) < .14 ? 0 : 5, Math.floor(hash(j, i, 4) * 4), i * 1.1, j * 1.1, 1.75, .22, Math.floor(hash(i, j, 5) * 4));
      return each((x, y, n) => { if (flat(x, y) && n < .07) patch(6, 3, x + .5, y + .5, 1.1, .12); else if (flat(x, y) && n < .11) patch(7, 2, x + .5, y + .5, 1.2, .16); });
    }
    const strip = (n, r, x, y, w, h) => {                   // soft at the sides only, so lengths of it join
      const t = document.createElement('canvas'); t.width = t.height = 256; const q = t.getContext('2d'); q.drawImage(this.salt, n * 256, r * 256, 256, 256, 0, 0, 256, 256); q.globalCompositeOperation = 'destination-in';
      const m = q.createLinearGradient(0, 0, 256, 0); for (const [a, c] of [[0, 'transparent'], [.2, '#000'], [.8, '#000'], [1, 'transparent']]) m.addColorStop(a, c); q.fillStyle = m; q.fillRect(0, 0, 256, 256); g.drawImage(t, (x - w / 2) * PX, y * PX, w * PX, h * PX);
    };
    if (BLOCK === 'stack') for (let y = 0; y < 5; y++) { strip(2, 6, 9.5, y, 1.1, 1); strip(2, 6, .5, H - 1 - y, 1.1, 1); }
    if (BLOCK === 'stack') for (let y = 1; y < H; y++) strip(0, 7, 4.5, y, 1.2, 1); strip(1, 7, 4.5, 0, 1.2, 1);
    each((x, y, n) => { if (x > 3 && x < 6 || !flat(x, y)) return; if (n < .16) patch(7, 3, x + .5, y + .5, 1, .02); else if (n < .24) patch(7, 2, x + .5, y + .5, 1.2, .16); });
  }
  ground() {
    const c = document.createElement('canvas'); c.width = W * PX; c.height = H * PX; this.gg = c.getContext('2d'); this.paintGround(this.gg);
    const tex = this.gTex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const e = document.createElement('canvas'); e.width = 256; e.height = 54; const w = e.getContext('2d');   // cliff face: salt beds in section
    w.drawImage(this.salt, 256, 256, 256, 54, 0, 0, 256, 54); w.fillStyle = 'rgba(140,100,66,.5)'; w.fillRect(0, 0, 256, 54);
    for (let x = 0; x < 256; x += 4) {
      const cut = (y, h, c) => { w.fillStyle = c; w.fillRect(x, y, 4, h); }, n = hash(x, 3);
      cut(0, 4 + (hash(x, 1) * 3 | 0) * 2, '#efe5cf'); for (const [y, c] of [[14, 'rgba(84,56,36,.55)'], [27, 'rgba(236,220,190,.5)'], [38, 'rgba(84,56,36,.5)']]) cut(y + (hash(x >> 4, y) * 4 | 0) * 2, 2 + (n * 2 | 0) * 2, c);
      if (n > .9) cut(10 + hash(x, 5) * 16, 24, 'rgba(66,44,30,.5)'); cut(48, 6, 'rgba(58,40,28,.45)');
    }
    const et = new T.CanvasTexture(e); et.colorSpace = T.SRGBColorSpace; et.magFilter = T.NearestFilter; et.anisotropy = 4;
    for (const [ge, map] of [[tops(0), tex], [cliffs(), et]]) { const m = new T.Mesh(ge, underLamps(new T.MeshStandardMaterial({ map, color: SALT, roughness: 1 }))); m.receiveShadow = m.castShadow = true; this.scene.add(m); map === tex ? this.sheets.push([m, 0]) : this.cliff = m; }
    const k = document.createElement('canvas'); k.width = W * MK; k.height = H * MK; this.mg = k.getContext('2d');   // scorches and footprints
    this.mTex = new T.CanvasTexture(k); this.mTex.colorSpace = T.SRGBColorSpace;
    const mm = new T.Mesh(tops(.008), new T.MeshBasicMaterial({ map: this.mTex, transparent: true, depthWrite: false })); mm.renderOrder = -1; this.scene.add(mm); this.sheets.push([mm, .008]);
  }
  // The ground changed (a charge went off, or another battle was loaded): rebuild the shelves and settle everything on them.
  relevel(high, fresh) {
    if (!fresh && high.every((r, y) => r.every((l, x) => l === LV[y][x]))) return;
    LV = high.map(r => [...r]); const swap = (m, geo) => { m.geometry.dispose(); m.geometry = geo; };
    for (const [m, up] of this.sheets) swap(m, tops(up)); swap(this.cliff, cliffs()); this.paintGround(this.gg); this.gTex.needsUpdate = true;
    for (const o of this.objs.values()) { const { p, k } = pic(seen(o, 0)); o.sh.position.y = gy(o.x, o.y) + p[3] / k / 2; }
    this.r.shadowMap.needsUpdate = true;
  }
  async raze(e) {
    this.sound('rubble', e.sunk[0] || e.cover[0]);
    for (const q of e.sunk) this.sprite('dust', q.x, q.y); this.shake = Math.max(this.shake, e.sunk.length ? .14 : .06); await this.anim(140, () => {});
    for (const q of e.cover) { const id = q.x + ',' + q.y, o = this.objs.get(id); if (o) { this.drop(o); this.objs.delete(id); this.sprite('dirt', q.x, q.y); } }
    const drop = [...this.units.values(), ...this.feet.values()].map(v => v.m || v).map(p => ({ p: p.position, from: p.position.y }));
    this.relevel(e.high);
    for (const d of drop) d.to = gy(d.p.x + (W - 1) / 2, d.p.z + (H - 1) / 2);
    await this.anim(260, t => { for (const d of drop) d.p.y = lerp(d.from, d.to, t * t); });
  }
  reset() { for (const s of this.sprites) s.gone = true; this.mg.clearRect(0, 0, W * MK, H * MK); this.mTex.needsUpdate = true; }
  mark(name, x, y, w, turn, alpha) {
    const g = this.mg, p = PROPS[name], h = w * p[3] / p[2]; g.save(); g.globalAlpha = alpha; g.translate((x + .5) * MK, (y + .5) * MK); g.rotate(turn);
    g.drawImage(this.maps.props.image, p[0], p[1], p[2], p[3], -w * MK / 2, -h * MK / 2, w * MK, h * MK); g.restore(); this.mTex.needsUpdate = true;
  }
  track(a, b) {                                             // HUSKs leave prints in the salt
    const dx = b.x - a.x, dy = b.y - a.y;
    for (const [s, t] of [[1, .25], [-1, .75]]) this.mark('print', a.x + dx * t - dy * s * .15, a.y + dy * t + dx * s * .15, .24, Math.atan2(dy, dx) + Math.PI / 2 - .15, .8);
  }
  scorch(x, y) { this.mark('scorch', x, y, 1.5, Math.random() * 7, .9); }

  // ---- state to scene ----
  // Dim or haze the whole table. Effects, markers and lit machines keep their own light.
  weather(k = null) {
    if (this.wx === k) return; this.wx = k; const [tint, dome, sun, back] = { night: [[.45, .57, .86], ["#8fb0e6", .75], ["#a9c4ff", .95], '#080f1c'], storm: [[.96, .87, .74], ['#f3dfc0', 1.7], ['#ffdcaa', 1.1], '#5d5140'] }[k] || [[1, 1, 1], ['#dcebf0', 1.55], ['#ffe3bd', 2.5], '#1c3037'];
    this.tint.value.setRGB(...tint, T.LinearSRGBColorSpace); this.dome.color.set(dome[0]); this.dome.intensity = dome[1]; this.sun.color.set(sun[0]); this.sun.intensity = sun[1]; this.scene.background.set(back);
  }
  clear(x, y) { const id = x + ',' + y, o = this.objs.get(id); if (o) { this.drop(o); this.objs.delete(id); this.r.shadowMap.needsUpdate = true; } }
  sync(s) {
    this.weather(s.sky || null);
    const cast = s.foe + s.units.map(u => u.id + u.type);
    if (this.cast !== cast) { this.cast = cast; for (const v of this.units.values()) { this.scene.remove(v.m); v.mat.dispose(); for (const q of v.worn?.values() || []) q.gone = true; } this.units.clear(); this.foe = s.foe; }
    const land = MAPS[s.map || 0], fresh = land.map !== MAP;
    if (fresh) { ({ map: MAP, elev: ELEV } = land); BLOCK = land.block || null; if (this.ship) { this.drop(this.ship); this.ship = null; } for (const o of this.objs.values()) this.drop(o); this.objs.clear(); }
    this.relevel(s.high, fresh); const seen = new Set();
    s.tiles.forEach((row, y) => row.forEach((k, x) => { if (k !== 'open' && k !== 'hull') { seen.add(x + ',' + y); this.setTile(x, y, k, k === 'wreck' && s.units.findLast(u => u.st === 'down' && !u.drone && u.x === x && u.y === y)?.type); } }));
    for (const [k, o] of this.objs) if (!seen.has(k)) { this.drop(o); this.objs.delete(k); }
    if (MAP.some(r => r.includes('H'))) this.ship ||= Object.assign(this.prop('hull0', 4.5, 6.5, 0), { k: 'hull' });
    for (const u of s.units) {
      let v = this.units.get(u.id); if (!v) this.units.set(u.id, v = this.standee(u));
      v.m.position.set(wx(u.x), gy(u.x, u.y), wz(u.y)); v.f = u.f; v.m.visible = u.st === 'field'; v.gray = u.acted && u.st === 'field' ? .55 : 0; v.mat.uniforms.uLit.value = s.sky === 'night' && lit(u) ? 1 : 0;
    }
    for (const [id, m] of this.feet) if (!s.pilots.some(p => p.id === id && p.st === 'field')) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); this.feet.delete(id); }
    for (const p of s.pilots) if (p.st === 'field') this.foot(p, p.x, p.y);
    this.embers = s.units.filter(u => u.st !== 'field' && s.tiles[u.y]?.[u.x] === 'wreck').map(u => ({ x: u.x, y: u.y }));
    this.pens ||= new Map(); const shut = new Set(s.pilots.filter(p => p.st === 'field' && p.cage === 'bars').map(p => p.id));
    for (const [id, l] of this.pens) if (!shut.has(id)) { l.forEach(o => this.drop(o)); this.pens.delete(id); }
    for (const p of s.pilots) if (shut.has(p.id) && !this.pens.has(p.id)) this.pens.set(p.id, ['cageB', 'cageF'].map(n => this.prop(n, p.x, p.y)));
    this.r.shadowMap.needsUpdate = true;
  }
  setTile(x, y, k, type) {                                  // type: whose wreck it is
    const id = x + ',' + y, o = this.objs.get(id), name = type && HUSKS[type].grid ? 'wreck:' + type : propName(k, x, y); if (o?.k === k && (k !== 'wreck' || o.name === name)) return;
    if (o) this.drop(o);
    this.objs.set(id, Object.assign(this.prop(name, x, y), { k })); this.r.shadowMap.needsUpdate = true;
  }
  prop(name, x, y, turn = Math.atan2(SUN[0], SUN[2])) {
    const way = Math.floor(hash(x, y, 9) * 4), { p, cell, map, k } = pic(seen({ name, turn: way }, 0)), w = p[2] / k, h = p[3] / k, mat = new T.ShaderMaterial({ transparent: true, vertexShader: PROPV, fragmentShader: PROPF, uniforms: { ...UL,
      uMap: { value: this.maps[map] }, uCell: { value: new T.Vector4(...cell) }, uQuad: { value: new T.Vector4() }, uAxis: { value: new T.Vector2(0, 1) }, uLift: { value: 0 }, uNear: { value: 0 }, uFade: { value: 1 }, uSky: this.tint } });
    const m = new T.Mesh(QUAD, mat); m.position.set(wx(x), gy(x, y), wz(y)); m.frustumCulled = false; m.renderOrder = 3; this.scene.add(m);
    const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv;  // never seen: only throws the sprite's shadow
    for (let i = 0; i < 4; i++) uv.setXY(i, cell[0] + uv.getX(i) * cell[2], cell[1] + uv.getY(i) * cell[3]);
    const sh = new T.Mesh(g, new T.MeshBasicMaterial({ map: this.maps[map], alphaTest: .5, colorWrite: false, depthWrite: false, side: T.DoubleSide }));
    sh.position.set(wx(x), gy(x, y) + h / 2, wz(y)); sh.rotation.y = turn; sh.castShadow = true; this.scene.add(sh);
    return { m, mat, sh, name, x, y, duck: 0, turn: way };
  }
  drop(o) { this.scene.remove(o.m, o.sh); o.mat.dispose(); o.sh.geometry.dispose(); o.sh.material.dispose(); }
  drawProps(z, yaw, k) {
    const flat = 1 - z, toCam = new T.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 0); toCam.set(-toCam.z, 0, toCam.x);
    const put = (o, name, scale, lift, fwd) => {
      const { p, cell, k } = pic(name), q = o.mat.uniforms, s = scale / k; q.uCell.value.set(...cell); q.uQuad.value.set(-p[4] * s, 0, p[2] * s, p[3] * s); q.uLift.value = lift;
      o.m.position.set(wx(o.x) + toCam.x * fwd, gy(o.x, o.y), wz(o.y) + toCam.z * fwd);
    };
    for (const o of this.objs.values()) {
      if (isTall(o.k)) put(o, seen(o, yaw), 1 - .42 * flat, -.17 - .27 * flat, 0);
      else {                                                // someone standing here takes cover behind it
        let on = false; for (const u of this.units.values()) if (u.m.visible && Math.abs(u.m.position.x - wx(o.x)) + Math.abs(u.m.position.z - wz(o.y)) < .5) on = true;
        o.duck += ((on ? 1 : 0) - o.duck) * k; put(o, seen(o, yaw), (1 - .15 * flat) * (1 - .25 * o.duck), -.2 - .12 * flat - .16 * o.duck * flat, .3 * o.duck);
      }
      if (o.rock && !o.fall) { const r = o.rock; r.t += k; const a = Math.sin(r.t * 9) * r.a * Math.exp(-r.t * 1.6); o.mat.uniforms.uAxis.value.set(a, 1); if (r.t > 3) { o.rock = null; o.mat.uniforms.uAxis.value.set(0, 1); } }      // struck by a stray round
      if (o.fall) { const v = new T.Vector3(o.fall.dir[0], 0, o.fall.dir[1]).transformDirection(this.cam.matrixWorldInverse), a = o.fall.t * Math.PI / 2; o.mat.uniforms.uAxis.value.set(v.x * Math.sin(a) + 1e-3, v.y * Math.sin(a) + Math.cos(a)); }
    }
    for (const l of this.pens?.values() || []) l.forEach((o, i) => { put(o, o.name, 1 - .15 * flat, -.2 - .12 * flat, 0); o.mat.uniforms.uNear.value = i ? .4 : -.4; });      // whoever is held stands between the two
    if (this.ship) { const f = (yaw % 4 + 4) % 4; put(this.ship, 'hull' + f, .95, -.88 * flat, (f % 2 ? 1.95 : .95) * z); }
  }
  standee(u) {
    const h = HUSKS[u.type], mat = new T.ShaderMaterial({ transparent: true, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...UL, uPose: { value: new T.Vector3() },
      uMap: { value: this.maps[h.sheet] }, uCell: { value: new T.Vector4(0, 0, .25, .2) }, uSize: { value: new T.Vector2(256 / PPT, 296 / PPT) },
      uAnchor: { value: new T.Vector2(.5, 46 / 296) }, uLift: { value: 0 }, uGray: { value: 0 }, uFlash: { value: 0 }, uLit: { value: 0 }, uSky: this.tint } });
    const m = new T.Mesh(QUAD, mat); m.frustumCulled = false; m.renderOrder = 10; this.scene.add(m);
    return { m, mat, w: build(h.cls), o: [0, 0], ov: [0, 0], to: [0, 0], dip: 0, dv: 0, beat: hash(u.id.length, u.id.charCodeAt(u.id.length - 1), h.row) * 7, low: !!h.drone, tall: h.cls[0] === 'goliath' ? TALL : 1, grid: grid(u.type), row: h.row, f: u.f, gray: 0, flash: 0 };
  }
  foot(p, x, y) {
    let m = this.feet.get(p.id);
    if (!m) {
      const c = p.side ? ({ marrow: '#3b4045', cordite: '#d9a21c', lodestar: '#2c2a30' }[p.foe || this.foe] || '#2f7f8c') : '#c2452b', b = new Build();
      b.add(new T.CylinderGeometry(.24, .27, .06, 8), '#39424a', 0, .03, 0).box(.07, .16, .08, '#2b3136', -.05, .14, 0).box(.07, .16, .08, '#2b3136', .05, .14, 0)
        .box(.2, .2, .13, c, 0, .32, 0).box(.13, .13, .13, '#e8d9b8', 0, .49, 0).box(.03, .5, .03, '#39424a', .19, .3, 0).box(.18, .12, .02, '#f0a92c', .27, .5, 0);
      m = b.mesh(); m.scale.setScalar(1.15); this.scene.add(m); this.feet.set(p.id, m);
    }
    m.position.set(wx(x), gy(x, y), wz(y)); return m;
  }

  // ---- animation ----
  anim(ms, fn) { if (still) ms = Math.min(ms, 120); return new Promise(done => this.fx.push({ t: 0, ms, fn, done })); }
  rate = 1;                                                 // playback speed: set by the speed option and by tapping to hurry
  sound() {}                                                // (name, tile, extra), supplied by main.js
  async walk(id, path, move) {
    const v = this.units.get(id);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i]; v.f = b.x > a.x ? 1 : b.x < a.x ? 3 : b.y > a.y ? 2 : 0; this.track(a, b); v.to = [(b.x - a.x) * v.w.lean, (b.y - a.y) * v.w.lean];
      const p = gy(a.x, a.y), q = gy(b.x, b.y), hop = p === q ? v.w.hop : .24;   // hops up or down a ledge
      await this.anim(v.w.step * (p === q ? 1 : 1.5), t => v.m.position.set(lerp(wx(a.x), wx(b.x), t), lerp(p, q, ease(t)) + Math.abs(Math.sin(t * Math.PI)) * hop, lerp(wz(a.y), wz(b.y), t)));
      v.dv -= (p > q ? 1.5 : .7) / v.w.give; if (v.w === BUILD.heavy) { this.shake = Math.max(this.shake, .035); if (!still) this.sprite('dust', b.x, b.y, { k: .45 }); }
      if (p > q) this.sprite('dirt', b.x, b.y); this.sound(p > q ? 'land' : 'step', b, move);
    }
    const e = path.at(-1); v.to = [0, 0]; v.m.position.y = gy(e.x, e.y);
  }
  async lunge(id, to, shots, w) {
    const L = arms(w), M = MOVES[L.move] || MOVES.step, v = this.units.get(id), m = v.m, x = m.position.x, z = m.position.z, y0 = m.position.y, len = Math.hypot(wx(to.x) - x, wz(to.y) - z) || 1, from = { x: x + (W - 1) / 2, y: z + (H - 1) / 2, side: v.side, foe: v.foe }, dx = (wx(to.x) - x) / len, dz = (wz(to.y) - z) / len, ms = M.ms * (.62 + v.w.step / 420), near = Math.min(1, 1.5 / len);
    let n = 0; for (const q of shots.length ? shots : [{ hit: true }]) {
      let struck = false, grit = 0; const turn = n++ % 2 ? -1 : 1, hold = M.hold || 0; if (L.move !== 'heave') this.sound(...L.snd.slice(0, 1), from, L.snd); else this.anim(ms * .4, () => {}).then(() => this.sound(L.snd[0], from, L.snd));
      await this.anim(ms, t => {                            // draw back, strike, stay on it, recover
        const a = M.at * .72, k = near * (t < a ? -M.back * Math.sin(t / a * Math.PI / 2) : t < M.at ? lerp(-M.back, M.to, ease((t - a) / (M.at - a))) : t < M.at + hold ? M.to : M.to * (1 - ease((t - M.at - hold) / (1 - M.at - hold)))), l = t < a ? -.16 : t < M.at + hold + .1 ? .26 : 0, side = M.arc ? Math.sin(t * Math.PI) * M.arc * turn : 0, rat = M.rattle && struck && t < M.at + hold && !still ? (Math.random() - .5) * .07 : 0;
        v.to = [dx * l, dz * l]; m.position.x = x + (wx(to.x) - x) * k - dz * side + rat; m.position.z = z + (wz(to.y) - z) * k + dx * side + rat; if (M.up && !still) m.position.y = y0 + Math.sin(clamp(t / M.at, 0, 1) * Math.PI) * M.up;
        if (L.move === 'rush' && !still && t > a && grit < 3 && t > a + grit * .06) { grit++; this.sprite('dust', m.position.x + (W - 1) / 2, m.position.z + (H - 1) / 2, { k: .5 }); }
        if (struck || t < M.at) return; struck = true; this.strike(from, to, q, w, L, turn);
      });
      m.position.y = y0;
    }
    m.position.x = x; m.position.z = z; v.to = [0, 0];
  }
  strike(from, to, q, w, L, turn = 1) {
    const d = this.aim(from, to), left = Math.cos(d) < -.01, at = [lerp(from.x, to.x, .82), lerp(from.y, to.y, .82)], tint = L.c || null, blunt = /^(punch|bash|slam|ram|stomp|claw)$/.test(L.s), flat = L.s === 'stomp' || L.s === 'slam', o = { h: L.raise ?? .6, k: (L.k || 1) * (w.max && q.hit ? 1.1 : 1), tint: tint || (blunt ? '#ffc877' : '#ffd9a8') };
    this.sprite(L.s, ...at, { ...o, angle: flat ? 0 : left ? d - Math.PI : d, flip: left !== !!(L.two && turn < 0) });
    if (L.two) this.sprite(L.s, ...at, { ...o, k: o.k * .7, angle: (left ? d - Math.PI : d) + 1, flip: left });
    if (L.quake) this.shake = Math.max(this.shake, L.quake * (q.hit ? 1 : .6));
    if (q.hit) { this.impact(from, to, q, w); if (L.floor) { this.sprite('dust', to.x, to.y); this.pock(to.x, to.y, 'crack'); } return; }
    const c = this.stray(from, to, { ...w, reach: L.floor ? .35 : .8 }, .3); if (L.floor || c.o || blunt) this.land(from, c, w, L); else this.sprite('chip-salt', c.x, c.y, { k: .7 });      // a swing that misses still meets something
  }
  // ---- gunfire ----
  // A whole attack: the wind-up, then each die in its own time.
  async volley(from, to, shots, w) {
    const L = arms(w), l = shots.length ? shots : [null], d = Math.hypot(to.x - from.x, to.y - from.y) || 1, ux = (to.x - from.x) / d, uy = (to.y - from.y) / d;
    if (L.wind) {
      const a = { x: from.x + ux * .42, y: from.y + uy * .42, h: L.high || .62, g: gy(from.x, from.y) }; this.sound(L.spin ? 'spin' : L.sight ? 'sight' : 'charge', from);
      if (L.sight) this.beam(a, { x: to.x, y: to.y, h: .62, g: gy(to.x, to.y) }, 'line', '#ff4a3a', .32); else if (!L.spin) for (const s of this.barrels(from, ux, uy, L)) this.sprite('charge', s.x, s.y, { ...a, k: (L.fk || 1) * .9, tint: this.hue(from, L) });
      await this.anim(L.wind, t => { if (L.spin && !still) this.jolt(from.x, from.y, (Math.random() - .5) * t, 0, .02); });
    }
    await Promise.all(l.map(async (q, i) => { if (i) await this.anim(i * (L.gap || 110), () => {}); await this.tracer(from, to, q, w, i); }));
  }
  hue(from, L) { return L.c || GUN[from.side ? from.foe || this.foe : 'salvage'] || GUN.salvage; }
  barrels(from, ux, uy, L, i = null) { const s = L.arms ? .2 : 0, l = s ? [-s, s] : [0]; return (i == null ? l : [l[i % l.length]]).map(o => ({ x: from.x + ux * .42 - uy * o, y: from.y + uy * .42 + ux * o })); }
  // One die, which may be several rounds: the last of them is the one that counts. q is one graded shot, or null when nothing is rolled (blasts, towers).
  async tracer(from, to, q, w, i = 0) {
    const L = arms(w), n = w.area && !L.bang ? 1 : L.n || 1; if (n === 1) return this.shoot(from, to, q, w, L, i, true, 0);
    await Promise.all(Array.from({ length: n }, async (_, j) => { if (j && L.in) await this.anim(j * L.in, () => {}); await this.shoot(from, to, q, w, L, L.arms ? i * n + j : i, j === n - 1, n > 1 ? j - (n - 1) / 2 : 0); }));
  }
  async shoot(from, to, q, w, L, i, main, fan) {
    const len = Math.hypot(to.x - from.x, to.y - from.y) || 1, ux = (to.x - from.x) / len, uy = (to.y - from.y) / len, miss = q && !q.hit, rnd = () => Math.random() - .5, tint = this.hue(from, L), fly = L.fly, up = L.up ? .5 : 0, wide = L.wide || 0, area = w.area;
    const [b] = this.barrels(from, ux, uy, L, i), a = { ...b, h: (L.high || (L.back ? .9 : .62)) + up * .5 }, c = { x: to.x, y: to.y, h: q ? HIGH[q.part] || .62 : area ? .1 : .6 }; let end = null;
    if (L.fan) { a.x -= uy * fan * .34; a.y += ux * fan * .34; a.h += .16 - Math.abs(fan) * .16; }
    if (!main && !miss) { c.x += rnd() * (.2 + wide * .5) - uy * wide * rnd() * .6; c.y += rnd() * (.2 + wide * .5) + ux * wide * rnd() * .6; c.h += rnd() * .4; }
    if (miss) { end = this.stray(from, to, w, wide); Object.assign(c, end); }
    const ga = gy(from.x, from.y), gc = miss ? end.g : gy(c.x, c.y), arc = { shell: .45 + len * .1, arc: 1.5 + len * .12 + rnd() * .5, weave: .7 + len * .06, climb: 2.8 + len * .08, rocket: .12 }[fly] || 0, sway = fly === 'arc' ? rnd() * 1.6 : 0, cork = fly === 'weave' ? rnd() * 6 : 0;
    a.g = ga; c.g = gc;
    const at = t => {
      const u = fly === 'climb' ? t * t * (3 - 2 * t) * .55 + t * t * .45 : fly === 'rocket' ? t ** 1.7 : t, k = Math.sin(t * Math.PI), s = k * sway + (cork ? Math.sin(t * 13 + cork) * .3 * k : 0) + (L.fan && !L.beam ? fan * .3 * k : 0);
      return { x: lerp(a.x, c.x, u) - uy * s, y: lerp(a.y, c.y, u) + ux * s, h: lerp(a.h, c.h, u) + (fly === 'climb' ? Math.sin(Math.min(1, t * 1.25) * Math.PI * .8) * arc * (t > .8 ? (1 - t) * 5 : 1) : k * arc) + (cork ? Math.cos(t * 13 + cork) * .22 * k : 0), g: lerp(ga, gc, u) };
    };
    const face = this.aim(at(0), at(.05)); this.sprite(L.flash, a.x, a.y, { h: a.h, g: ga, angle: face, tint, k: (L.fk || 1) * (.9 + Math.random() * .2), flip: false });
    if (L.back) this.sprite('puff', from.x - ux * .3, from.y - uy * .3, { h: a.h, g: ga, k: 1.8 }); if (L.up) this.sprite('dust', from.x, from.y, { g: ga, k: .5 });
    if (L.brass && !still) this.sprite(L.brass > 1 ? 'brassBig' : 'brass', from.x + ux * .1, from.y + uy * .1, { h: .55, g: ga, k: .9 + Math.random() * .3, flip: Math.cos(face) < 0 });
    this.jolt(from.x, from.y, -ux, -uy, L.kick ?? .07); if (L.kick >= .2) this.shake = Math.max(this.shake, L.kick * .16); this.sound(L.snd[0], from, L.snd);
    if (L.beam) { this.beam(a, c, L.beam, tint, (L.k || 1) * (L.fan ? .8 : 1)); await this.anim(L.beam === 'line' ? 50 : 90, () => {}); }
    else {
      const m = this.sprite(L.s, a.x, a.y, { ...at(0), tint: /^(rocket|grenade)$/.test(L.s) ? null : tint, k: L.k || 1 }), v = L.v || 34, smoke = L.puff && !still ? L.puff * (3 + len) : L.tail && !still ? L.tail * (2 + len) : 0; let puffs = 0;
      const trip = Math.hypot(c.x - a.x, c.y - a.y);
      await this.anim({ shell: 260 + len * 52, arc: 380 + len * 40, weave: 340 + len * 55, climb: 620 + len * 40 }[fly] || 50 + trip * v, t => {
        Object.assign(m, at(t)); m.angle = this.aim(at(Math.min(t, .98)), at(Math.min(t, .98) + .02));
        for (; puffs < t * smoke; puffs++) { const p = at(puffs / smoke); if (L.puff) this.sprite('puff', p.x, p.y, { ...p, k: .7 + .3 * L.puff }); else this.sprite(L.tail > 1 ? 'zap' : 'prick', p.x, p.y, { ...p, tint, k: L.tail > 1 ? .3 : 1.1 }); }
      });
      m.gone = true;
    }
    if (miss) return this.land(from, c, w, L, main); if (area) return;
    if (main) return this.impact(from, to, q, w); this.sprite(L.c ? 'sizzle' : 'prick', c.x, c.y, { h: c.h, k: L.c ? .6 : 1.1, tint: L.c || '#ffc46a', flip: Math.cos(face) < 0 }); this.jolt(to.x, to.y, ux, uy, .02);
  }
  beam(a, c, kind, tint, k) {                               // laid end to end in lengths of 64 pixels
    const [angle, len] = this.line(a, c), one = 64 / FXP * k * this.lift.value.y ** -1.2, n = clamp(Math.round(len / one), 1, 40), sx = len / n / one * 1.02;
    for (let i = 0; i < n; i++) { const t = i / n; this.sprite('beam-' + kind, lerp(a.x, c.x, t), lerp(a.y, c.y, t), { h: lerp(a.h, c.h, t), g: lerp(a.g, c.g, t), angle, sx, k, tint }); }
  }
  // Where a shot that misses ends up: the first thing in its way past the target, or cover just in front of it, or the ground.
  stray(from, to, w, wide = 0) {
    const L = arms(w), len = Math.hypot(to.x - from.x, to.y - from.y) || 1, ux = (to.x - from.x) / len, uy = (to.y - from.y) / len, lob = w.indirect, off = (Math.random() < .5 ? -1 : 1) * (.32 + Math.random() * (.3 + wide)), on = w.reach ?? (lob ? (Math.random() - .3) * .7 : 1 + Math.random() * 2.4), g0 = gy(from.x, from.y) + .62, g1 = gy(to.x, to.y) + .5, seen = new Set([from.x + ',' + from.y, to.x + ',' + to.y]);
    const spot = d => { const s = off * Math.min(1.5, d / len); return { x: to.x + ux * (d - len) - uy * s, y: to.y + uy * (d - len) + ux * s }; }, end = len + on;
    if (!lob) for (let d = Math.max(.8, len - 1.3); d < end; d += .1) {
      const p = spot(d), x = Math.round(p.x), y = Math.round(p.y), id = x + ',' + y; if (p.x < -.45 || p.y < -.45 || p.x > W - .55 || p.y > H - .55) break;
      const hull = MAP[y]?.[x] === 'H', o = this.objs.get(id), high = d < len ? lerp(g0, g1, d / len) : lerp(g1, gy(to.x, to.y), (d - len) / on);
      if (gy(x, y) > high + .02 && !seen.has(id)) return { x: p.x - ux * .1, y: p.y - uy * .1, h: Math.max(.05, high - gy(x - Math.round(ux), y - Math.round(uy))), g: gy(clamp(x - Math.round(ux), 0, W - 1), clamp(y - Math.round(uy), 0, H - 1)), of: 'stone' };      // a ledge
      if (hull && d > len) return { x: p.x, y: p.y, h: .3 + Math.random() * .4, g: gy(x, y), of: 'metal' };
      if (o && !seen.has(id) && Math.hypot(p.x - x, p.y - y) < .42) { seen.add(id); if (isTall(o.k) ? d > len : Math.random() < .65) return { x: lerp(p.x, x, .5) - ux * .25, y: lerp(p.y, y, .5) - uy * .25, h: isTall(o.k) ? .35 + Math.random() * .6 : .2 + Math.random() * .15, g: gy(x, y), of: stuff(o.name), o }; }
    }
    const p = spot(end), x = clamp(p.x, -.4, W - .6), y = clamp(p.y, -.4, H - .6); return { x, y, h: .02, g: gy(x, y), of: 'salt' };
  }
  // A shot, or a swing, meeting the scenery.
  land(from, c, w, L, main = true) {
    const ground = c.of === 'salt', hot = !!L.c, big = L.hit === 'warhead' || L.hit === 'pop' || L.kick >= .2, at = { h: c.h, g: c.g }, k = main ? big ? 1.35 : 1 : .7, kind = ground ? hot ? 'glass' : 'salt' : c.of;
    if (L.hit === 'pull') { this.sprite('pull', c.x, c.y, { ...at, h: c.h + .3, k: .7, tint: L.c }); this.sprite('dust', c.x, c.y, { ...at, k: .6 }); return this.sound('dirt', c); }
    if (L.hit === 'warhead' || L.hit === 'pop') { this.sprite(L.hit === 'pop' ? 'pop' : 'warhead', c.x, c.y, { ...at, h: L.hit === 'pop' ? c.h : c.h + .25, k: L.hk || 1 }); this.sprite('dust', c.x, c.y, { ...at, h: 0, k: .7 }); if (ground) this.mark('scorch', c.x, c.y, .8 * (L.hk || 1), Math.random() * 7, .8); this.sound('burst', c, 'graze'); this.shake = Math.max(this.shake, .03); }
    this.sprite('chip-' + kind, c.x, c.y, { ...at, k, flip: Math.random() < .5 });
    if (hot && !ground) this.sprite(w.melee ? 'sizzle' : L.hit === 'plasma' || L.hit === 'zap' ? L.hit : 'sizzle', c.x, c.y, { ...at, tint: L.c, k: .6 * (L.hk || 1) });
    if (ground) { this.pock(c.x, c.y, hot ? 'glass' : L.floor ? 'crack' : 'hole', big ? 1.5 : 1); if (big && !hot) this.sprite('dirt', c.x, c.y, at); }
    if (c.o) c.o.rock = { t: 0, a: (main ? .05 : .025) * (big ? 1.8 : 1) * (c.x > c.o.x ? -1 : 1) };
    if (!hot && !w.melee && !big && /metal|stone/.test(c.of) && Math.random() < .5 && !still) {      // and off it goes again
      const a = { x: c.x, y: c.y, ...at }, g = Math.atan2(c.y - from.y, c.x - from.x) + (Math.random() - .5) * 2.4, b = { x: c.x + Math.cos(g) * 1.8, y: c.y + Math.sin(g) * 1.8, h: c.h + .7 + Math.random(), g: c.g }, s = this.sprite('pellet', a.x, a.y, { ...a, angle: this.aim(a, b), tint: '#ffd08a' });
      this.anim(170, t => { s.x = lerp(a.x, b.x, t); s.y = lerp(a.y, b.y, t); s.h = lerp(a.h, b.h, t); }).then(() => { s.gone = true; }); this.sound('whine', c);
    } else this.sound(ground ? hot ? 'fizz' : 'dirt' : { metal: 'clank', wood: 'crack2', brick: 'chip', stone: 'chip', coral: 'chip' }[c.of], c);
  }
  pock(x, y, kind, k = 1) {                                 // marks that stay for the rest of the fight
    const g = this.mg, X = Math.round((x + .5) * MK), Y = Math.round((y + .5) * MK), dot = (dx, dy, w, h, c) => { g.fillStyle = c; g.fillRect(X + dx, Y + dy, w, h); };
    if (kind === 'crack') for (let i = 0; i < 7; i++) { let a = i / 7 * 6.28 + Math.random() * .6; for (let j = 0; j < 9; j++) { a += (Math.random() - .5) * .7; dot(Math.round(Math.cos(a) * (4 + j * 2)), Math.round(Math.sin(a) * (4 + j * 2)), 2, 2, `rgba(58,40,28,${.7 - j * .06})`); } }
    else if (kind === 'glass') { const r = Math.round(5 * k); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j) / r + Math.random() * .2; if (d < 1.05) dot(i, j, 1, 1, d < .45 ? 'rgba(48,66,74,.8)' : d < .8 ? 'rgba(74,58,50,.7)' : 'rgba(60,40,28,.4)'); } dot(-1, -2, 2, 1, 'rgba(210,235,240,.8)'); }
    else { const r = Math.round(1.6 * k); dot(-r, -r, r * 2, r * 2, 'rgba(60,42,30,.75)'); dot(-r - 1, r, r * 2 + 2, 1, 'rgba(255,248,228,.7)'); dot(-r - 1, -r + 1, 1, r, 'rgba(60,42,30,.4)'); }
    this.mTex.needsUpdate = true;
  }
  // Something that goes off over an area, in the manner of whatever fired it.
  burst(w, x, y) {
    const kind = arms(w).bang, off = (i, r) => [x + Math.cos(i) * r, y + Math.sin(i) * r], after = (ms, fn) => this.anim(ms, () => {}).then(fn);
    if (kind === 'frag') { this.boom(x, y, false); this.sprite('blast', x, y, { k: .72 }); for (let i = 0; i < 7; i++) { const a = Math.random() * 6.28, [u, v] = off(a, .7 + Math.random() * .7), s = this.sprite('pellet', x, y, { h: .2, angle: this.aim({ x, y }, { x: u, y: v, h: .4 }), tint: '#ffd08a', k: 1.3 }); this.anim(110, t => { s.x = lerp(x, u, t); s.y = lerp(y, v, t); s.h = .2 + .3 * Math.sin(t * 3.14); }).then(() => { s.gone = true; if (u > -.4 && v > -.4 && u < W - .6 && v < H - .6) { this.sprite('chip-salt', u, v); this.pock(u, v, 'hole'); } }); } return; }
    if (kind === 'crater') { this.boom(x, y); this.sprite('dirt', x, y, { k: 2.4 }); this.sprite('dirt', x + .2, y, { k: 1.8, flip: true }); this.sprite('dust', x, y, { k: 1.3 }); this.pock(x, y, 'crack'); return; }
    if (kind === 'quake') { this.boom(x, y); this.sprite('stomp', x, y, { k: 1.9, tint: '#ffcf8a' }); this.pock(x, y, 'crack'); for (let i = 0; i < 4; i++) after(90 + i * 70, () => { const [u, v] = off(i * 1.57 + .6, .85); this.sprite('pop', u, v, { k: .75 }); this.sprite('dust', u, v, { k: .7 }); }); this.shake = Math.max(this.shake, .24); return; }
    if (kind === 'twin') { this.boom(x - .3, y - .15); after(150, () => { this.boom(x + .35, y + .2); this.sprite('slam', x, y, { k: 1.3, h: .3, tint: '#ffb84a' }); this.pock(x, y, 'crack'); this.shake = Math.max(this.shake, .26); }); return; }
    this.boom(x, y);
  }
  impact(from, to, q, w) {                                  // what the strike looks like follows how it was graded
    const L = arms(w), g = q?.g || 'hit', d = this.aim(from, to), flip = Math.abs(Math.cos(d)) < .2 ? Math.random() < .5 : Math.cos(d) < 0, h = (HIGH[q?.part] || .62) - .62, size = g === 'critical' ? 1.35 : g === 'graze' ? .65 : 1;
    const s = q?.part === 'la' || q?.part === 'll' ? -1 : q?.part ? 1 : 0, x = to.x + (q?.part && q.part !== 'f' ? s * .16 : 0) + (Math.random() - .5) * .12;
    if (to.shield && to.shield === q?.part) this.sprite('guard', to.x, to.y, { h: .62, angle: d });
    const ring = to.shield && to.shield === q?.part, far = Math.hypot(to.x - from.x, to.y - from.y) || 1, way = L.pull ? -1.6 : 1;
    this.jolt(to.x, to.y, (to.x - from.x) / far * way, (to.y - from.y) / far * way, (g === 'critical' ? .3 : g === 'graze' ? .06 : .1 + .025 * Math.min(4, w.dmg || 1)) * (ring ? .5 : 1)); if (g === 'critical') this.stop(110); else if (this.shot) this.stop(50);
    if (L.hit === 'warhead' || L.hit === 'pop') {           // a warhead goes off where it strikes: bigger for a critical, smaller for a graze
      if (ring) this.sound('guard', to);
      this.sprite(Math.random() < .5 ? 'warhead' : 'warhead2', x, to.y, { h: h + .62, flip: Math.random() < .5, k: size * (L.hk || 1) }); if (L.hit === 'pop' && g !== 'graze') this.sprite('hit', x, to.y, { h, flip, k: 1.2 });
      this.shake = Math.max(this.shake, g === 'critical' ? .1 : g === 'graze' ? .02 : .05); return this.sound('burst', to, g);
    }
    this.sound(ring ? 'guard' : g, to);
    if (L.hit) { this.sprite(L.hit, x, to.y, { h: h + .62, k: size * (L.hk || 1), tint: this.hue(from, L), angle: L.hit === 'pierce' ? d : 0 }); if (g !== 'graze') this.sound({ zap: 'shock2', plasma: 'splash', sizzle: 'fizz', pull: 'gravity', pierce: 'clank' }[L.hit], to); if (g === 'hit') return; }
    this.sprite(g === 'critical' ? 'critical' : g === 'graze' ? 'graze' : Math.random() < .5 ? 'hit' : 'hit2', x, to.y, { h, flip, k: w.dmg >= 4 && g === 'hit' ? 1.3 : 1 });
    if (g === 'critical') this.shake = Math.max(this.shake, .06);
  }
  // Knock the machine on a tile off balance: a push along (dx, dy) that its springs then settle.
  jolt(x, y, dx, dy, a) { for (const v of this.units.values()) if (v.m.visible && Math.abs(v.m.position.x - wx(x)) + Math.abs(v.m.position.z - wz(y)) < .6) { const f = a * v.w.give * Math.sqrt(v.w.k) * 1.7; v.ov[0] += dx * f; v.ov[1] += dy * f; v.dv -= a * 3; } }
  stop(ms) { if (!still && this.rate < 4) this.hold = Math.max(this.hold, ms / Math.max(1, this.rate)); }      // a held breath on contact
  sag(id) { const v = this.units.get(id); if (v) v.sag = -.4; }
  sway(dt) {
    const e = this.cam.matrixWorld.elements, s = Math.min(dt, 60) / 1000, n = Math.ceil(s / .01) || 1, h = s / n;
    for (const v of this.units.values()) {
      if (!v.m.visible) { v.o[0] = v.o[1] = v.ov[0] = v.ov[1] = v.dip = v.dv = 0; v.sag = 0; continue; }
      const p = v.mat.uniforms.uPose.value; if (still) continue; const { k, c, sway, beat } = v.w, ill = v.worn?.has('ail-stag') ? 3 : v.gray ? .4 : 1;
      for (let i = 0; i < n; i++) { for (const a of [0, 1]) { v.ov[a] += (k * (v.to[a] - v.o[a]) - c * v.ov[a]) * h; v.o[a] += v.ov[a] * h; } v.dv += (k * 1.6 * ((v.sag || 0) - v.dip) - c * 1.5 * v.dv) * h; v.dip += v.dv * h; }
      v.beat += dt / 1000 * beat; const x = clamp(v.o[0], -.42, .42), z = clamp(v.o[1], -.42, .42), a = Math.sin(v.beat * .63) * sway * ill, b = Math.sin(v.beat) * sway * (v.low ? 3 : .8);
      p.set(x * e[0] + z * e[2] + a, x * e[4] + z * e[6], clamp(v.dip, -.45, .12) + b);
    }
  }
  // Gather whatever is giving off light this frame. The brightest few win.
  lamps() {
    const l = [], now = this.last / 1000, day = { night: 1.7, storm: .9 }[this.wx] || .6, waver = n => still ? 1 : .82 + .12 * Math.sin(now * 11 + n * 5) + .08 * Math.sin(now * 27 + n * 9);
    if (this.fine) {
      for (const s of this.sprites) { const g = GLOW[s.n]; if (!g || !s.m.visible) continue; const t = s.t * s.d.fps / 1000 / s.d.f.length; if (still && !g[3]) continue;
        const a = g[2] * (g[3] ? waver(s.x + s.y) : s.d.loop ? 1 : Math.max(0, 1 - t / .55) ** 1.4); if (a > .03) l.push([wx(s.x), s.g + Math.max(.45, s.h), wz(s.y), g[1] * (s.d.loop ? 1 : Math.sqrt(s.k)), s.tint || g[0], a * day]); }
      for (const q of this.embers) l.push([wx(q.x), gy(q.x, q.y) + .35, wz(q.y), 1.25, '#ff8a30', .4 * waver(q.x * 3 + q.y) * day]);
      l.sort((a, b) => b[5] - a[5]); l.length = Math.min(l.length, LAMPS);
    }
    UL.uLN.value = l.length; l.forEach((q, i) => { UL.uLP.value[i].set(q[0], q[1], q[2], q[3]); UL.uLC.value[i].set(q[4]).multiplyScalar(q[5]); });
  }
  boom(x, y, big = true, scorch = true) {
    for (const v of this.units.values()) { const dx = v.m.position.x - wx(x), dz = v.m.position.z - wz(y), d = Math.hypot(dx, dz), far = big ? 2.6 : 1.4; if (d > .3 && d < far) this.jolt(v.m.position.x + (W - 1) / 2, v.m.position.z + (H - 1) / 2, dx / d, dz / d, (big ? .3 : .12) * (1 - d / far)); }
    this.shake = Math.max(this.shake, big ? .16 : .07); if (scorch) this.scorch(x, y); this.sprite(big ? 'blast' : 'pop', x, y); this.sound(big ? 'boom' : 'pop', { x, y }); }

  // ---- baked pixel effects (fx/, made with the Pixel FX forge) ----
  sprite(name, x, y, { h = 0, g = gy(x, y), angle = 0, flip = false, k = 1, tint = null, sx = 1 } = {}) {
    const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide /* mirrored sprites face away */, vertexShader: FXV, fragmentShader: FXF, uniforms: { uMap: { value: this.maps.fx }, uLift: this.lift, uCell: { value: new T.Vector4() }, uQuad: { value: new T.Vector4() }, uTurn: { value: new T.Vector4() }, uTint: { value: new T.Vector4(0, 0, 0, 0) } } }); if (tint) { const c = new T.Color(tint); mat.uniforms.uTint.value.set(c.r, c.g, c.b, 1); }
    const m = new T.Mesh(QUAD, mat), s = { m, mat, n: name, d: FX[name], t: 0, x, y, h, g, angle, flip, k, sx, tint, gone: false }; m.frustumCulled = false; m.renderOrder = 12; m.visible = false;
    this.scene.add(m); this.sprites.push(s); return s;
  }
  // Effects a machine wears: smoke from each lost part and one loop per status. They ride along as it moves.
  dress(id, lost, ails) {
    const v = this.units.get(id); if (!v) return; const worn = v.worn ??= new Map(), want = [...lost.map(p => 'smoke' + p), ...ails.map(k => 'ail-' + k)];
    for (const [k, q] of worn) if (q.gone || !want.includes(k)) { q.gone = true; worn.delete(k); }
    for (const k of want) if (!worn.has(k)) {
      const part = k.startsWith('smoke') && k.slice(5), q = this.sprite(part ? part === 'la' || part === 'rl' ? 'smoke2' : 'smoke' : k, 0, 0); q.part = part; q.t = Math.random() * 1500; worn.set(k, q);
    }
  }
  wear() {
    const right = new T.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 0), z = this.z;
    for (const v of this.units.values()) if (v.worn?.size) for (const q of v.worn.values()) {
      const p = v.m.position, [dx, dy] = DIRS[v.f], leg = q.part && q.part[1] === 'l', side = !q.part ? 0 : q.part[0] === 'l' ? -1 : 1, o = side * (leg ? .13 : .25);   // parts are la, ra, ll, rl
      q.x = p.x - dy * o + (W - 1) / 2; q.y = p.z + dx * o + (H - 1) / 2;
      q.g = p.y; q.h = q.part ? (leg ? .3 : .68) * lerp(.72, 1, z) : 0; q.k = q.part ? .9 : 1; q.hide = !v.m.visible;
      if (q.part) { const across = side * (-dy * right.x + dx * right.z), back = side * (-dy * -right.z + dx * right.x) < -.5; q.flip = across < -.5; q.m.renderOrder = back ? 9 : 12; }   // smoke off the far side rises behind the machine
    }
  }
  drawSprites(dt) {
    this.sprites = this.sprites.filter(s => {
      const { d, mat: { uniforms: q }, m } = s, n = d.f.length; s.t += dt * Math.min(2, this.rate) * this.slow;
      let i = Math.floor(s.t * d.fps / 1000), end = s.gone || (!d.loop && i >= n);
      if (still) { end = s.gone || (!d.loop && s.t > 260); i = d.loop ? 0 : Math.min(n - 1, 3); }   // reduced motion: one held frame
      if (end) { this.scene.remove(m); s.mat.dispose(); return false; }
      const f = d.f[i % n]; m.visible = !!f && !s.hide; if (!m.visible) return true;
      m.position.set(wx(s.x), s.g, wz(s.y)); q.uCell.value.set(f[0] / SHEET[0], 1 - (f[1] + f[3]) / SHEET[1], f[2] / SHEET[0], f[3] / SHEET[1]);
      q.uQuad.value.set(f[4], f[5], f[2], f[3]).multiplyScalar(s.k * this.lift.value.y ** -1.2 / FXP); q.uQuad.value.x *= s.sx; q.uQuad.value.z *= s.sx; q.uTurn.value.set(Math.cos(s.angle), Math.sin(s.angle), s.flip ? -1 : 1, s.h); return true;
    });
  }
  aim(a, b) { return this.line(a, b)[0]; }                  // angle on screen of a line across the board
  line(a, b) {                                              // and its length, in tiles as drawn
    const v = new T.Vector3(b.x - a.x, (b.g ?? gy(b.x, b.y)) - (a.g ?? gy(a.x, a.y)), b.y - a.y), len = v.length() || 1; v.transformDirection(this.cam.matrixWorldInverse).multiplyScalar(len);
    const y = v.y + ((b.h ?? 0) - (a.h ?? 0)) * this.lift.value.y; return [Math.atan2(y, v.x), Math.hypot(v.x, y)];
  }
  onset(id, k, size = 1) { const m = this.units.get(id).m.position; this.sprite('onset-' + k, m.x + (W - 1) / 2, m.z + (H - 1) / 2, { g: m.y, k: 1.15 * size }); if (k === 'stag' || k === 'breach') this.shake = Math.max(this.shake, .06); }
  // Walk on from outside the board.
  async enter(id, ground) {
    const v = this.units.get(id), p = v.m.position, x = p.x, z = p.z, dx = [0, 1, 0, -1][v.f], dz = [-1, 0, 1, 0][v.f]; v.m.visible = true; let step = 0;
    await this.anim(620, t => { const k = 1.7 * (1 - t) ** 1.6; p.x = x - dx * k; p.z = z - dz * k; if (!still && t > step / 4) { step++; this.sprite('dust', p.x + (W - 1) / 2, p.z + (H - 1) / 2, { g: p.y, k: .7 }); } });
    this.sound('land', ground); this.shake = Math.max(this.shake, .08);
  }
  flash(id) { const v = this.units.get(id); v.flash = .7; }
  async topple(e) {
    const id = e.x + ',' + e.y, o = this.objs.get(id); if (!o) return;
    this.sound('crash', e); this.scene.remove(o.sh); this.r.shadowMap.needsUpdate = true; o.fall = { dir: e.dir, t: 0 };
    await this.anim(620, t => { o.fall.t = t * t; });
    this.shake = .1; for (const q of e.tiles) { this.sprite('dust', q.x, q.y); this.scorch(q.x, q.y); }
    this.drop(o); this.objs.delete(id); this.setTile(e.x, e.y, 'stump');
    for (const q of e.tiles) if (!isTower(this.objs.get(q.x + ',' + q.y)?.k) && !this.objs.has(q.x + ',' + q.y)) this.setTile(q.x, q.y, 'rubble');
  }
  async eject(e) {
    const m = this.foot({ id: e.id, side: e.side, foe: e.foe }, e.fx, e.fy); let puffs = 0; this.sound('eject', { x: e.fx, y: e.fy });
    await this.anim(520, t => {
      const h = Math.sin(t * Math.PI) * 1.6, g = lerp(gy(e.fx, e.fy), gy(e.x, e.y), t); m.position.set(lerp(wx(e.fx), wx(e.x), t), g + h, lerp(wz(e.fy), wz(e.y), t));
      if (!still) for (; puffs < t * 7; puffs++) this.sprite('puff', lerp(e.fx, e.x, t), lerp(e.fy, e.y, t), { h, g });
    });
    m.position.y = gy(e.x, e.y); this.sprite('dirt', e.x, e.y);
  }
  async slide(id, x, y) { this.sound('land', { x, y }); const m = this.units.get(id).m, a = m.position.x, b = m.position.z, p = m.position.y, q = gy(x, y); await this.anim(q < p ? 320 : 180, t => m.position.set(lerp(a, wx(x), Math.min(1, t * 1.5)), lerp(p, q, clamp(t * 2 - 1, 0, 1) ** 2), lerp(b, wz(y), Math.min(1, t * 1.5)))); if (q < p) { this.sprite('dust', x, y); this.shake = Math.max(this.shake, .07); } }

  // ---- overlay drawing (2D canvas laid on the salt) ----
  overlay(fn) {
    for (const { g, tex } of [this.under, this.over]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W * OV, H * OV); g.setTransform(OV, 0, 0, OV, 0, 0); tex.needsUpdate = true; }
    fn(this.under.g, this.over.g);
  }

  // ---- camera ----
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.size = { w, h };
    const free = Math.max(120, h - this.pad.top - this.pad.bottom), across = Math.max(200, w - (this.pad.right || 0)), tan = Math.tan(this.cam.fov * Math.PI / 360);
    const side = this.want.yaw % 2 ? [H, W] : [W, H];
    this.far = Math.max((side[0] + .8) / 2 / (tan * across / h), (side[1] + 1.4) / 2 / (tan * free / h)); this.near = Math.min(this.far * .66, clamp(6.4 / 2 / (tan * Math.min(across, h) / h), 10, 19));
    this.cam.setViewOffset(w, h, (this.pad.right || 0) / 2, (this.pad.bottom - this.pad.top) / 2, w, h);
  }
  setPad(top, bottom, right = 0) { if (Math.abs(top - this.pad.top) + Math.abs(bottom - this.pad.bottom) + Math.abs(right - (this.pad.right || 0)) > 3) { this.pad = { top, bottom, right }; this.resize(); } }
  place(v) {
    const c = this.close; this.z = lerp(ease(clamp(v.zoom, 0, 1)), 1, c.k); const pitch = lerp(lerp(87, 40, ease(clamp(v.zoom, 0, 1))), 25, c.k) * Math.PI / 180;
    const d = lerp(lerp(this.far, this.near, clamp(v.zoom, 0, 1)), this.near * .62, c.k), a = v.yaw * Math.PI / 2 + c.yaw * c.k, x = lerp(v.x, c.x, c.k), y = (c.y + .45) * c.k, w = lerp(v.z, c.z, c.k);
    this.cam.position.set(x + Math.sin(a) * Math.cos(pitch) * d, y + Math.sin(pitch) * d, w + Math.cos(a) * Math.cos(pitch) * d);
    this.cam.lookAt(x, y, w); this.cam.updateMatrixWorld();
  }
  // Close-up: swing in low on a tile. k is how far to go (1 is all the way). The player's own view is kept underneath.
  closeUp(x, y, k = 1, yaw = 0) { if (still) return; const c = this.close, q = { x: wx(x), y: gy(x, y), z: wz(y), k, yaw }; if (c.k < .02) Object.assign(c, { x: lerp(this.view.x, q.x, .5), y: q.y, z: lerp(this.view.z, q.z, .5), yaw }); this.shot = q; }
  release() { this.shot = null; this.slow = 1; this.hold = 0; }
  detail(on) { this.fine = on; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, on ? 2 : 1.25)); if (this.size) this.resize(); }
  limit() { const k = clamp(this.want.zoom, 0, 1), v = this.want; v.zoom = k; const mx = (W / 2 - 1.8) * k, mz = (H / 2 - 2.4) * k; v.x = clamp(v.x, -mx, mx); v.z = clamp(v.z, -mz, mz); }
  focus(x, y, force) { if (this.want.zoom < .15 && !force) return; this.want.x = wx(x); this.want.z = wz(y); this.limit(); }
  ground3(px, py, at = 0) {
    const n = new T.Vector2(px / this.size.w * 2 - 1, 1 - py / this.size.h * 2), rc = new T.Raycaster(); rc.setFromCamera(n, this.cam);
    const k = (at - rc.ray.origin.y) / rc.ray.direction.y; return rc.ray.at(k, new T.Vector3());
  }
  pick(px, py) {                                            // highest ground first, so a shelf hides what is behind it
    let q; for (let l = 2; l >= 0; l--) { const p = this.ground3(px, py, l * HT); q = { x: Math.round(p.x + (W - 1) / 2), y: Math.round(p.z + (H - 1) / 2) }; if (lv(q.x, q.y) === l) break; }
    return q;
  }
  screen(x, y, up = 0) { const v = new T.Vector3(wx(x), gy(x, y) + up, wz(y)).project(this.cam); return { x: (v.x + 1) / 2 * this.size.w, y: (1 - v.y) / 2 * this.size.h }; }
  headOf(id) { const m = this.units.get(id).m.position, z = this.z, v = m.clone().applyMatrix4(this.cam.matrixWorldInverse); v.y += lerp(.6, 1.18, z) * (this.units.get(id).low ? .72 : this.units.get(id).tall); v.applyMatrix4(this.cam.projectionMatrix); return { x: (v.x + 1) / 2 * this.size.w, y: (1 - v.y) / 2 * this.size.h }; }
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
    let dt = Math.min(50, now - this.last); const real = dt; this.last = now; if (!this.size) return; if (document.body.classList.contains('camping') && !this.fx.length) return;      // nothing to see behind the Tender: let the phone rest
    const k = still ? 1 : 1 - Math.exp(-dt / 90), v = this.view;
    for (const q of ['x', 'z', 'zoom', 'yaw']) v[q] += (this.want[q] - v[q]) * k;
    const c = this.close, sh = this.shot, ck = 1 - Math.exp(-dt * Math.max(1, this.rate) / 130); if (sh) for (const q of ['x', 'y', 'z', 'yaw']) c[q] += (sh[q] - c[q]) * ck; c.k += ((sh ? sh.k : 0) - c.k) * ck; if (!sh && c.k < .002) c.k = 0;
    this.place(v);
    if (this.shake > .002 && !still) { this.cam.position.x += (Math.random() - .5) * this.shake; this.cam.position.z += (Math.random() - .5) * this.shake; this.shake *= .88; this.cam.updateMatrixWorld(); }
    if (this.hold > 0) { this.hold -= dt; dt = 0; }      // everything on the table hangs for a beat
    for (const f of [...this.fx]) { f.t += dt * this.rate * this.slow; const t = Math.min(1, f.t / f.ms); f.fn(t); if (t === 1) { this.fx.splice(this.fx.indexOf(f), 1); f.done(); } }
    const z = this.z, yaw = Math.round(v.yaw), flat = 1 - z; this.lift.value.set(-.33 * flat, 1 - .2 * flat); this.wear(); this.drawSprites(dt); this.lamps(); this.sway(dt * Math.min(4, this.rate) * this.slow); this.drawProps(z, yaw, k);
    for (const u of this.units.values()) {
      const col = [2, 1, 0, 3][((u.f + yaw) % 4 + 4) % 4], q = u.mat.uniforms, sc = (1 - .2 * flat) * u.tall; // atlas columns face S E N W
      { const [w, n] = u.grid; q.uCell.value.set(col / w, 1 - (u.row + 1) / n, 1 / w, 1 / n); } q.uSize.value.set(256 / PPT * sc, 296 / PPT * sc); q.uLift.value = -.3 * flat;
      q.uGray.value += (u.gray - q.uGray.value) * k; u.flash *= Math.exp(-real / 90); q.uFlash.value = u.flash;
    }
    this.fade(); this.onframe?.(); this.r.render(this.scene, this.cam);
  }
  fade() {                                                  // see through scenery only where its picture covers something that matters
    if (!this.solid) { const c = document.createElement('canvas'); c.width = SIZE[0] >> 3; c.height = SIZE[1] >> 3; const g = c.getContext('2d'); g.drawImage(this.maps.props.image, 0, 0, c.width, c.height); this.solid = g.getImageData(0, 0, c.width, c.height); }
    const inv = this.cam.matrixWorldInverse, us = [...this.units.values()].filter(u => u.m.visible).map(u => [u.m.position.clone().applyMatrix4(inv), u.mat.uniforms.uLift.value * u.mat.uniforms.uSize.value.y]);
    for (const m of [...this.feet.values(), ...[...this.objs.values()].filter(o => ODD[o.k]).map(o => o.m)]) us.push([m.position.clone().applyMatrix4(inv), 0]);      // nor hide anyone on foot, or what you came for
    for (const o of [...(this.ship ? [this.ship] : []), ...this.objs.values()]) {
      if (!o || !isTall(o.k)) continue;
      const v = o.m.position.clone().applyMatrix4(inv), q = o.mat.uniforms, d = q.uQuad.value, c = q.uCell.value; let on = false;
      for (const [p, up] of us) {
        if (p.z > v.z) continue; let n = 0; const k = v.z / p.z;
        for (const h of [0, .15, .3, .45, .6, .8]) for (const w of [-.2, -.07, .07, .2]) {
          const a = ((p.x + w) * k - v.x - d.x) / d.z, b = ((p.y + up + h) * k - v.y - q.uLift.value - d.y) / d.w; if (a < 0 || a > 1 || b < 0 || b > 1) continue;
          const x = Math.floor((c.x + a * c.z) * this.solid.width), y = Math.floor((1 - c.y - b * c.w) * this.solid.height); if (this.solid.data[(y * this.solid.width + x) * 4 + 3] > 127) n++;
        }
        if (n > 3) on = true;
      }
      const f = q.uFade; f.value += ((on ? .4 : 1) - f.value) * .2; if (f.value > .97 && !on) f.value = 1;
      const full = f.value === 1; o.mat.depthWrite = full; o.m.renderOrder = full ? 3 : 11;   // solid scenery goes under the arrow tiles
    }
  }
}
export const loadTextures = async art => Object.fromEntries(await Promise.all(Object.entries(art).map(async ([k, u]) => [k, await new T.TextureLoader().loadAsync(URL.createObjectURL(await (await fetch(u)).blob()))])));
export { DIRS };
