// Every object in the room. Local space: the back faces -z, the front faces +z, y = 0 is the floor.
// To add furniture: add an entry to ITEMS with a footprint (w, d), a height (h) and a build function.
const ROOM = { w: 9, d: 10, h: 4.7 };

// ---- mesh builder: merges coloured primitives into one flat-shaded mesh per item ----
class Build {
  constructor() { this.solid = []; this.glow = []; this.extra = []; }
  add(geo, x, y, z, col, o = {}) {
    if (geo.index) geo = geo.toNonIndexed();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)),
      new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
    geo.applyMatrix4(m); geo.computeVertexNormals();
    const c = new THREE.Color(col), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (o.glow ? this.glow : this.solid).push(geo); return this;
  }
  box(w, h, d, x, y, z, c, o) { return this.add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, c, o); }       // y = bottom
  cyl(rt, rb, h, x, y, z, c, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 8), x, y + h / 2, z, c, o); }
  ball(r, x, y, z, c, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.det ?? 1), x, y, z, c, o); }   // y = centre
  plane(w, h, x, y, z, tex, o = {}) {
    const M = o.lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new M({ map: tex, transparent: !!o.alpha }));
    m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    m.receiveShadow = !!o.lit; this.extra.push(m); return this;
  }
  static merge(list) {
    const n = list.reduce((s, g) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) {
      const a = new Float32Array(n * 3); let o = 0;
      for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
      out.setAttribute(k, new THREE.BufferAttribute(a, 3));
    }
    return out;
  }
  done() {
    const g = new THREE.Group();
    if (this.solid.length) { const m = new THREE.Mesh(Build.merge(this.solid), MAT.solid); m.castShadow = m.receiveShadow = true; g.add(m); }
    if (this.glow.length) g.add(new THREE.Mesh(Build.merge(this.glow), MAT.glow));
    this.extra.forEach(m => g.add(m));
    return g;
  }
}
const MAT = {
  solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  ghost: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false }),
};
const shade = (hex, k) => { const c = new THREE.Color(hex); k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new THREE.Color('#fff'), k); return '#' + c.getHexString(); };

// ---- pixel textures ----
const TEX = {};
function tex(key, w, h, draw) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace; draw(c.getContext('2d'), w, h); return TEX[key] = t;
}
const R = (g, c, ...r) => { g.fillStyle = c; for (let i = 0; i < r.length; i += 4) g.fillRect(r[i], r[i + 1], r[i + 2], r[i + 3]); };
const O = (g, c, x, y, rx, ry = rx) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
const PG = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
const TX = (g, c, s, x, y, px) => { g.fillStyle = c; g.font = `700 ${px}px Pixelify, monospace`; g.textAlign = 'center'; g.fillText(s, x, y); };

// Twelve little posters, redrawn as doodles of the ones on the real wall (32 x 42 px each)
const POSTERS = [
  ['street car', g => { R(g, '#c9c8cc', 0, 0, 32, 42); TX(g, '#1b1a20', 'DRIFT', 16, 13, 10); R(g, '#e5484d', 3, 15, 26, 1); PG(g, '#1b1a20', 4, 31, 8, 25, 13, 21, 21, 21, 26, 25, 29, 31); R(g, '#8a8d99', 12, 23, 9, 2); R(g, '#e5484d', 5, 27, 3, 2, 25, 27, 3, 2); O(g, '#000', 8, 32, 3); O(g, '#000', 25, 32, 3); }],
  ['bear club', g => { R(g, '#dcdcdc', 0, 0, 32, 42); TX(g, '#222', 'THE', 10, 8, 7); TX(g, '#222', 'DROP', 16, 16, 11); O(g, '#222', 16, 29, 8); O(g, '#222', 10, 22, 3); O(g, '#222', 22, 22, 3); O(g, '#f4f4f4', 16, 29, 7); R(g, '#222', 13, 27, 2, 2, 18, 27, 2, 2, 15, 31, 3, 2); }],
  ['lucky dice', g => { R(g, '#1c1b22', 0, 0, 32, 42); TX(g, '#fff', 'ROLL', 16, 10, 10); O(g, '#c22f43', 22, 30, 7); R(g, '#fff', 5, 18, 12, 12, 17, 15, 11, 11); R(g, '#1c1b22', 7, 20, 2, 2, 13, 26, 2, 2, 10, 23, 2, 2, 19, 17, 2, 2, 24, 22, 2, 2); }],
  ['seven of cats', g => { R(g, '#efe3cd', 0, 0, 32, 42); TX(g, '#b3263a', '7', 5, 10, 10); [[11, 10], [23, 12], [9, 25], [22, 27], [15, 36]].forEach(([x, y]) => { O(g, '#b3263a', x, y, 4, 3); R(g, '#b3263a', x - 4, y - 5, 2, 3, x + 2, y - 5, 2, 3); R(g, '#efe3cd', x - 2, y - 1, 1, 1, x + 1, y - 1, 1, 1); }); }],
  ["grand prix '88", g => { R(g, '#f1ece2', 0, 0, 32, 42); TX(g, '#d7263d', "GP '88", 16, 14, 10); R(g, '#7d9b62', 0, 32, 32, 10); R(g, '#d7263d', 4, 26, 24, 4); R(g, '#fff', 11, 23, 9, 4); R(g, '#222', 24, 20, 4, 5); O(g, '#222', 9, 31, 4); O(g, '#222', 24, 31, 4); }],
  ['the sneaker', g => { R(g, '#3b3b40', 0, 0, 32, 42); R(g, '#b9b9bd', 2, 2, 28, 1, 2, 38, 28, 1); PG(g, '#e8e8ea', 5, 15, 13, 13, 19, 22, 28, 26, 28, 30, 5, 30); R(g, '#111', 5, 30, 23, 2); R(g, '#777', 12, 17, 6, 1, 14, 20, 6, 1, 9, 24, 12, 2); }],
  ['charcoal study', g => { R(g, '#b9a489', 0, 0, 32, 42); O(g, '#3a3433', 16, 14, 9, 8); R(g, '#a56f4e', 9, 13, 14, 14); O(g, '#a56f4e', 16, 27, 7, 5); R(g, '#2c2624', 7, 10, 18, 5, 11, 18, 4, 1, 18, 18, 4, 1, 13, 27, 6, 2); PG(g, '#4c4642', 3, 42, 8, 32, 24, 32, 29, 42); }],
  ['green beanie', g => { R(g, '#ece0c6', 0, 0, 32, 42); R(g, '#d99067', 10, 12, 12, 15); O(g, '#2f8a56', 16, 11, 8, 7); R(g, '#24703f', 8, 12, 16, 3); R(g, '#222', 12, 18, 3, 1, 18, 18, 3, 1, 14, 24, 5, 1); PG(g, '#1f5b46', 5, 42, 9, 30, 23, 30, 27, 42); R(g, '#e8632f', 25, 5, 5, 1, 25, 8, 4, 1, 25, 11, 5, 1); }],
  ['burger ufo', g => { R(g, '#14142a', 0, 0, 32, 42); R(g, '#fff', 4, 4, 1, 1, 27, 8, 1, 1, 8, 13, 1, 1, 24, 3, 1, 1); O(g, '#6cb8ff', 16, 17, 6); O(g, '#3f6fe0', 16, 21, 13, 4); R(g, '#ffd23f', 7, 21, 2, 2, 15, 22, 2, 2, 23, 21, 2, 2); PG(g, '#ff6b3d', 11, 25, 21, 25, 27, 36, 5, 36); TX(g, '#ffd23f', 'YUM', 16, 41, 7); }],
  ['racer 44', g => { R(g, '#f1ece2', 0, 0, 32, 42); TX(g, '#222', 'No.44', 16, 8, 8); R(g, '#c9313f', 3, 11, 26, 27); O(g, '#23232b', 16, 20, 6); R(g, '#b9c3d0', 12, 19, 9, 3); PG(g, '#23232b', 7, 38, 9, 28, 23, 28, 25, 38); R(g, '#fff', 12, 31, 8, 1); }],
  ['eight ball', g => { R(g, '#e9e9e9', 0, 0, 32, 42); O(g, '#18181c', 16, 9, 11, 4); O(g, '#9a9aa0', 16, 6, 5, 3); PG(g, '#bdbdc4', 12, 12, 20, 12, 26, 40, 6, 40); O(g, '#18181c', 16, 26, 8); O(g, '#fff', 16, 24, 4); TX(g, '#18181c', '8', 16, 27, 8); }],
  ['hot import', g => { R(g, '#f3f0ea', 0, 0, 32, 42); TX(g, '#d63a4a', 'hfm', 16, 8, 9); R(g, '#3656c9', 3, 10, 26, 28); PG(g, '#ff6b3d', 3, 38, 3, 24, 14, 16, 29, 20, 29, 30, 18, 38); O(g, '#ffd23f', 13, 31, 6); O(g, '#3fb96b', 13, 31, 3); }],
];

// 3x5 digits for the monitor clock
const DIG = ['757' + '5' + '7', '26227', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717'];
const digits = (g, str, x, y, s, c) => { for (const ch of str) {
  if (ch === ':') { R(g, c, x, y + s, s, s, x, y + 3 * s, s, s); x += 2 * s; continue; }
  const rows = ch === '0' ? ['7', '5', '5', '5', '7'] : [...DIG[+ch]];
  rows.forEach((r, j) => { for (let i = 0; i < 3; i++) if (+r & (4 >> i)) R(g, c, x + i * s, y + j * s, s, s); });
  x += 4 * s;
} };
const screenTex = () => tex('screen', 48, 28, g => R(g, '#2d4a86', 0, 0, 48, 28));
function drawScreen(busy, t) {
  const T = screenTex(), g = T.image.getContext('2d');
  if (!busy) { R(g, '#33529a', 0, 0, 48, 28); R(g, '#27407d', 0, 18, 48, 10); const s = hhmm(new Date()); digits(g, s, 7, 6, 2, '#bfeaff'); R(g, '#7fb4ff', 18, 21, 12, 4); }
  else {
    R(g, '#1d1c2b', 0, 0, 48, 28, 0, 0, 48, 3); R(g, '#4a4866', 0, 0, 48, 3); R(g, '#ff6b6b', 2, 1, 1, 1); R(g, '#ffd23f', 4, 1, 1, 1);
    const C = ['#8be9c0', '#ffb3d1', '#9ec5ff', '#ffe08a'], o = Math.floor(t * 2);
    for (let i = 0; i < 8; i++) { const n = i + o, w = (n * 7919) % 23 + 6; R(g, C[n % 4], 3 + (n * 31 % 3) * 4, 5 + i * 3, i === 7 ? (w * (t * 2 % 1)) | 0 : w, 1); }
  }
  T.needsUpdate = true;
}

const rugTex = () => tex('road', 112, 70, (g, w, h) => {
  R(g, '#3d9a63', 0, 0, w, h);
  const road = '#9a9792', L = '#efeadb';
  R(g, road, 0, 10, w, 9, 0, 50, w, 9, 22, 0, 9, h, 76, 0, 9, h, 48, 10, 8, 48);
  O(g, road, 26, 15, 13); O(g, '#3d9a63', 26, 15, 6); O(g, '#2d7a4c', 26, 15, 3);
  for (let x = 2; x < w; x += 6) R(g, L, x, 54, 3, 1, x > 40 ? x : -9, 14, 3, 1);
  for (let y = 22; y < h; y += 6) R(g, L, 26, y, 1, 3, 80, y, 1, 3);
  R(g, '#3b6fc9', 35, 24, 10, 9); O(g, '#e5484d', 40, 28, 4); R(g, '#ffd23f', 60, 24, 10, 6); R(g, '#e5483d', 92, 24, 16, 12); R(g, '#f6d04d', 95, 28, 10, 3);
  R(g, '#7fc4e8', 60, 36, 11, 8); R(g, '#e5484d', 4, 32, 9, 8); R(g, '#f3efe4', 6, 34, 5, 1, 8, 33, 1, 4); R(g, '#3b6fc9', 92, 62, 12, 6); R(g, '#ffd23f', 38, 62, 8, 5);
  for (let i = 0; i < 260; i++) R(g, i % 2 ? '#ffffff18' : '#00000018', (i * 37) % w, (i * 53) % h, 1, 1);
});
const pegTex = () => tex('peg', 44, 32, (g, w, h) => { R(g, '#201f26', 0, 0, w, h); for (let y = 2; y < h; y += 3) for (let x = 2 + (y % 2) * 2; x < w; x += 4) R(g, '#08080b', x, y, 1, 2); });
const mirrorTex = () => tex('mirror', 16, 48, (g, w, h) => { for (let y = 0; y < h; y++) R(g, y < 30 ? '#c8d8da' : '#a9b4b5', 0, y, w, 1); PG(g, '#e6f1f2', 0, 20, 12, 4, 16, 4, 16, 8, 0, 30); PG(g, '#e6f1f2', 0, 36, 16, 14, 16, 17, 0, 40); });

// ---- shared bits ----
const foam = (b, x, y, vert, c) => { b.box(0.98, 0.98, 0.08, x, y, 0.04, shade(c, -0.35)); for (let i = 0; i < 6; i++) { const o = -0.4 + i * 0.16; vert ? b.box(0.09, 0.98, 0.09, x + o, y, 0.12, c) : b.box(0.98, 0.09, 0.09, x, y + 0.045 + i * 0.16, 0.12, c); } };
const fold = (b, x, y, z, cols, w = 0.8) => cols.forEach((c, i) => b.box(w - (i * 37 % 10) / 70, 0.13, 0.6, x + (i % 2) * 0.03, y + i * 0.13, z, c));
const chairBase = (b, c) => { for (let i = 0; i < 5; i++) { const a = i * 1.257; b.box(0.5, 0.07, 0.1, Math.cos(a) * 0.25, 0.1, Math.sin(a) * 0.25, c, { ry: -a }); b.ball(0.08, Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5, '#111', { det: 0 }); } b.cyl(0.06, 0.06, 0.7, 0, 0.15, 0, '#555560'); };
const toyCar = (b, x, y, z, c, k = 1) => { b.box(0.7 * k, 0.12 * k, 0.3 * k, x, y + 0.05 * k, z, c); b.box(0.34 * k, 0.1 * k, 0.26 * k, x - 0.03, y + 0.17 * k, z, '#1a1a22'); for (const i of [-1, 1]) b.box(0.13 * k, 0.12 * k, 0.33 * k, x + i * 0.2 * k, y, z, '#111'); };

/* layer: floor | rug | small (sits on surfaces) | wall
   solids: rects that block walking [x0,z0,x1,z1] (default: whole footprint)     surf: rects small things can sit on [x0,z0,x1,z1,y]
   st: where the character goes, and how it poses      ess: needed by the app, so it can move but not be put away */
const ITEMS = {
  bed: { name: 'bed', layer: 'floor', w: 5, d: 2.5, h: 1.6, ess: true, act: 'sleep', tag: 'bed: sleep diary', icon: 'moon', col: '#2b2932',
    surf: [[-2.4, -1.2, 2.4, 1.2, 1.28]],
    st: { sleep: { x: 0.5, z: 0.5, y: 1.5, ry: Math.PI / 2, pose: 'lie' }, care: { x: 0.9, z: 0.95, y: 0.62, ry: 0, pose: 'sit' } },
    build(b, it) {
      const w = '#f0eee8', q = it.col;
      b.box(0.14, 1.65, 2.4, -2.42, 0, 0, w).box(0.14, 1.25, 2.4, 2.42, 0, 0, w).box(4.8, 0.3, 0.1, 0, 0.55, 1.16, w).box(4.8, 0.3, 0.1, 0, 0.55, -1.16, w);
      b.box(4.7, 0.3, 2.3, 0, 0.75, 0, '#e2ddd0');
      b.box(0.85, 0.22, 1.7, -1.85, 1.04, 0, '#d9d3e6');
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.box(0.92, 0.24, 0.78, -0.85 + i * 0.94, 1.0 + ((i + j) % 2) * 0.03, -0.78 + j * 0.78, shade(q, (i + j) % 2 ? 0.02 : 0.07));
      for (let i = 0; i < 4; i++) b.box(0.92, 0.5 + (i % 2) * 0.08, 0.1, -0.85 + i * 0.94, 0.62 - (i % 2) * 0.08, 1.24, shade(q, 0.04));
      b.box(0.8, 0.5, 0.9, -1.3, 0, 0.2, '#27495a').box(0.7, 0.45, 0.8, 0.3, 0, 0.3, '#b08a5a').box(0.8, 0.5, 0.8, 1.4, 0, 0.2, '#25242c');
      if (S && S.sleeping) b.box(2.0, 0.68, 1.46, -0.1, 1.22, 0.5, shade(q, 0.14)).box(0.3, 0.72, 1.48, -0.98, 1.22, 0.5, '#d9d3e6');
    } },
  shelf: { name: 'big shelf', layer: 'floor', w: 2.5, d: 1, h: 4.3, tall: true, ess: true, act: 'station', cat: 'tidy', tag: 'shelf: chores', icon: 'broom', col: '#f2f0ea',
    surf: [[-1.2, -0.45, 1.2, 0.45, 4.3]],
    st: { tidy: { x: 0, z: 1, y: 0, ry: Math.PI, pose: 'tidy' } },
    build(b, it) {
      const c = it.col; b.box(0.1, 4.3, 0.95, -1.2, 0, 0, c).box(0.1, 4.3, 0.95, 1.2, 0, 0, c).box(2.4, 4.3, 0.06, 0, 0, -0.45, shade(c, -0.12));
      const ys = [0.1, 0.85, 1.65, 2.4, 3.3, 4.22]; ys.forEach(y => b.box(2.35, 0.08, 0.92, 0, y, 0, c));
      ['#3f74d8', '#f08db5', '#5bb8e8', '#e5e7ee', '#f2cf4b'].forEach((k, i) => b.cyl(0.07, 0.07, 0.3, -1.02 + i * 0.16, 3.38, -0.2, k));
      toyCar(b, -0.45, 3.38, 0.22, '#2f63d6'); toyCar(b, 0.75, 3.38, 0.22, '#33333c');
      b.ball(0.3, 0.2, 3.66, -0.1, '#f2642e').add(new THREE.ConeGeometry(0.16, 0.34, 4), 0.2, 4.02, -0.1, '#f8cf3d').box(0.1, 0.1, 0.06, 0.1, 3.7, 0.18, '#fff').box(0.24, 0.26, 0.08, 0.55, 3.6, -0.1, '#f7b9a8', { rz: 0.5 });
      b.cyl(0.11, 0.11, 0.42, -0.98, 2.48, 0.1, '#e07a2c').cyl(0.12, 0.12, 0.06, -0.98, 2.9, 0.1, '#f1e3b4').cyl(0.07, 0.09, 0.46, -0.72, 2.48, 0.15, '#5a1d1d').cyl(0.1, 0.1, 0.42, -0.48, 2.48, 0.12, '#d9e04a').cyl(0.06, 0.06, 0.1, -0.48, 2.9, 0.12, '#f08a2c');
      b.cyl(0.25, 0.25, 0.6, 0, 2.48, 0, '#1b1a20').cyl(0.26, 0.26, 0.1, 0, 3.08, 0, '#2c2b33').box(0.3, 0.12, 0.05, 0, 2.7, 0.24, '#e8d9a0');
      for (let i = 0; i < 4; i++) b.box(0.6, 0.12, 0.5, 0.7 + (i % 2) * 0.05, 2.48 + i * 0.13, 0, i % 2 ? '#c5282f' : '#e2453f', { ry: i * 0.1 });
      fold(b, -0.8, 1.73, 0, ['#e8e8ea', '#2a2930', '#c23a3f', '#23222a'], 0.6);
      b.ball(0.23, -0.3, 1.95, 0, '#2f6f86').ball(0.17, -0.3, 1.93, 0.13, '#efe0bd').ball(0.17, -0.3, 2.2, 0, '#2f6f86').box(0.2, 0.28, 0.14, 0.1, 1.73, 0.15, '#f3b9cf').cyl(0.06, 0.06, 0.1, 0.1, 2.01, 0.15, '#222');
      b.cyl(0.1, 0.1, 0.3, 0.42, 1.73, 0.1, '#3a1714').cyl(0.1, 0.1, 0.14, 0.42, 1.9, 0.1, '#e23b3b').cyl(0.05, 0.05, 0.12, 0.42, 2.14, 0.1, '#e23b3b');
      fold(b, 0.82, 1.73, 0, ['#f0ece0', '#57593c', '#3d4030'], 0.6);
      fold(b, -0.65, 0.93, 0, ['#3b3f4d', '#2a2930', '#6d5a44', '#23222a', '#a08056'], 0.95); fold(b, 0.5, 0.93, 0, ['#23222a', '#5f7796', '#2a2930', '#1c1b22', '#2f2e38'], 1);
      b.cyl(0.13, 0.13, 0.45, -0.1, 0.18, 0, '#f6f4ee').box(0.7, 0.3, 0.4, 0.65, 0.18, 0, '#4a4650').box(0.1, 0.55, 0.1, 0.35, 0.18, 0.1, '#d8342f').box(0.35, 0.1, 0.02, 0.7, 0.3, 0.21, '#ffe9a0', { glow: 1 }).box(0.5, 0.35, 0.5, -0.75, 0.18, 0, '#5b4a8e');
    } },
  desk: { name: 'L desk + chair', layer: 'floor', w: 5, d: 3, h: 2.9, ess: true, act: 'station', cat: 'work', tag: 'desk: work + study', icon: 'monitor', col: '#2b2930',
    solids: [[-2.5, -1.5, 2.5, 0], [1, 0, 2.5, 1.5]], surf: [[-2.4, -1.4, 2.4, -0.05, 1.5], [1.05, -0.1, 2.4, 1.4, 1.5]],
    st: { work: { x: -0.6, z: 0.62, y: 0.3, ry: Math.PI, pose: 'type' }, study: { x: -0.6, z: 0.62, y: 0.3, ry: Math.PI, pose: 'type' } },
    build(b, it) {
      const c = it.col, k = '#1a191f';
      b.box(5, 0.12, 1.5, 0, 1.38, -0.75, c).box(1.5, 0.12, 1.5, 1.75, 1.38, 0.75, c);
      [[-2.4, -1.4], [-2.4, -0.1], [0.95, -0.1], [2.4, -1.4], [1.1, 1.4], [2.4, 1.4]].forEach(([x, z]) => b.box(0.12, 1.38, 0.12, x, 0, z, k));
      b.box(2.2, 0.05, 0.7, -0.9, 0.3, -0.95, k).box(2.2, 0.05, 0.7, -0.9, 0.7, -0.95, k);
      [['#8c8a86', -1.6], ['#6f6a4e', -0.9], ['#f0f0f2', -0.2]].forEach(([s, x]) => { for (const o of [0, 0.22]) b.box(0.17, 0.16, 0.45, x + o, 0.35, -0.85, s).box(0.18, 0.05, 0.47, x + o, 0.33, -0.85, '#e9dfc6'); });
      b.box(1.75, 1.02, 0.08, -0.6, 1.85, -0.95, '#16151b').box(0.12, 0.4, 0.1, -0.6, 1.5, -1.02, '#8f9098').box(0.8, 0.04, 0.4, -0.6, 1.5, -0.95, '#8f9098');
      b.plane(1.62, 0.9, -0.6, 2.36, -0.9, screenTex());
      b.box(0.8, 1.5, 0.08, -1.95, 1.68, -0.72, '#16151b', { ry: 0.5 }).box(0.5, 0.04, 0.35, -1.95, 1.5, -0.75, '#55555f', { ry: 0.5 }).box(0.7, 1.4, 0.02, -1.925, 1.73, -0.672, '#3a4c93', { ry: 0.5, glow: 1 });
      b.box(1.05, 0.08, 0.36, -0.75, 1.5, -0.32, '#e9e6f2'); for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) b.box(0.1, 0.05, 0.08, -1.19 + i * 0.125, 1.57, -0.43 + r * 0.11, r === 2 && i > 1 && i < 6 ? '#cfc9ec' : '#fff');
      b.box(0.5, 0.02, 0.45, 0.15, 1.5, -0.32, '#17161b').box(0.14, 0.09, 0.22, 0.12, 1.52, -0.32, '#f6f4f0');
      b.box(0.65, 1.1, 1.0, 0.85, 1.5, -0.9, '#24232a').box(0.66, 0.3, 1.01, 0.85, 1.5, -0.9, '#efeeea').box(0.67, 0.06, 1.02, 0.85, 2.58, -0.9, '#dddcd8').box(0.5, 0.06, 0.02, 0.85, 1.95, -0.385, '#8fd0ff', { glow: 1 }).box(0.45, 0.12, 0.02, 0.85, 2.1, -0.385, '#5c5b66');
      b.box(0.3, 0.1, 0.3, 1.5, 1.5, -1.1, '#f4f2ee').box(0.3, 0.1, 0.16, 1.5, 1.6, -1.1, '#1d1c22');
      b.box(0.24, 0.09, 0.18, 2.0, 1.5, -0.35, '#f8f8f8').box(0.07, 0.07, 0.2, 1.88, 1.48, -0.26, '#f8f8f8').box(0.07, 0.07, 0.2, 2.12, 1.48, -0.26, '#f8f8f8');
      // the well-loved leather chair
      const X = -0.6, Z = 0.78, B = '#23222a';
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; b.box(0.6, 0.08, 0.12, X + Math.cos(a) * 0.28, 0.08, Z + Math.sin(a) * 0.28, '#111', { ry: -a }); }
      b.cyl(0.07, 0.07, 0.65, X, 0.12, Z, '#555').box(1.1, 0.2, 1.0, X, 0.78, Z, B).box(0.4, 0.02, 0.5, X + 0.2, 0.98, Z - 0.1, '#45424a').box(1.0, 1.35, 0.18, X, 0.95, Z + 0.52, B, { rx: 0.1 }).box(0.5, 0.5, 0.04, X, 1.4, Z + 0.4, '#34323b', { rx: 0.1 });
      for (const s of [-1, 1]) b.box(0.14, 0.1, 0.75, X + s * 0.6, 1.28, Z, '#2f2d36').box(0.08, 0.4, 0.08, X + s * 0.6, 0.9, Z + 0.2, '#111');
    } },
  drawers: { name: 'drawers + keyboard', layer: 'floor', w: 2, d: 1, h: 1.9, ess: true, act: 'station', cat: 'create', tag: 'keyboard: creative', icon: 'note', col: '#7c9a3c',
    st: { create: { x: 0, z: 0.95, y: 0, ry: Math.PI, pose: 'keys' } },
    build(b, it) {
      for (const [x, c] of [[-0.48, it.col], [0.48, '#2a2930']]) { b.box(0.9, 1.5, 0.85, x, 0, 0, '#b9c6cd'); for (let i = 0; i < 4; i++) b.box(0.94, 0.07, 0.9, x, i * 0.48, 0, c); for (let i = 0; i < 3; i++) b.box(0.4, 0.06, 0.06, x, 0.36 + i * 0.48, 0.45, '#e6edf0').box(0.5, 0.18, 0.02, x + 0.05, 0.12 + i * 0.48, 0.43, ['#a0604a', '#596070', '#d8a0a8'][i]); }
      b.box(2.05, 0.18, 0.9, 0, 1.53, 0, '#a9aaae').box(1.9, 0.06, 0.4, 0, 1.7, -0.2, '#8b8c92').box(0.4, 0.02, 0.2, -0.3, 1.76, -0.2, '#a8c9a0').box(1.9, 0.07, 0.38, 0, 1.69, 0.22, '#faf8f2');
      for (let i = 0; i < 15; i++) if (![2, 6, 9, 13].includes(i)) b.box(0.06, 0.06, 0.22, -0.85 + i * 0.125, 1.75, 0.14, '#1b1a20');
    } },
  mat: { name: 'workout corner', layer: 'rug', w: 2.5, d: 2, h: 0.6, ess: true, act: 'station', cat: 'workout', tag: 'mat: workout', icon: 'dumbbell', col: '#8e7cc3', solids: [], y: 0.03,
    st: { workout: { x: 0, z: 0.1, y: 0.06, ry: 0, pose: 'workout' } },
    build(b, it) {
      b.box(2.4, 0.05, 1.4, 0, 0, 0.2, it.col).box(2.2, 0.02, 0.06, 0, 0.05, 0.75, shade(it.col, 0.3)).box(2.2, 0.02, 0.06, 0, 0.05, -0.35, shade(it.col, 0.3));
      b.ball(0.22, -0.85, 0.24, -0.75, '#e2574c').box(0.1, 0.1, 0.1, -0.98, 0.42, -0.75, '#23222a').box(0.1, 0.1, 0.1, -0.72, 0.42, -0.75, '#23222a').box(0.36, 0.08, 0.1, -0.85, 0.52, -0.75, '#23222a');
      for (const [x, c] of [[0, '#3f9f8f'], [0.75, '#3f9f8f']]) { b.cyl(0.04, 0.04, 0.5, x, -0.1, -0.75, '#888', { rz: Math.PI / 2 }); for (const s of [-1, 1]) b.cyl(0.15, 0.15, 0.14, x + s * 0.2, 0.08, -0.75, c, { rz: Math.PI / 2, seg: 6 }); }
    } },
  mirror: { name: 'tall mirror', layer: 'floor', w: 1.5, d: 0.5, h: 3.2, tall: true, ess: true, act: 'mirror', tag: 'mirror: your look', icon: 'face', col: '#1b1a20',
    st: { look: { x: 0, z: 1.1, y: 0, ry: Math.PI, pose: 'idle' } },
    build(b, it) { b.box(1.4, 3.2, 0.1, 0, 0, 0, it.col, { rx: -0.08 }); b.plane(1.2, 3, 0, 1.6, 0.06, mirrorTex(), { rx: -0.08 }); } },
  rack: { name: 'clothes rack', layer: 'floor', w: 3, d: 1, h: 3, tall: true, act: 'mirror', tag: 'rack: wardrobe', icon: 'hanger', col: '#f4f3ef',
    build(b, it) {
      const c = it.col; for (const x of [-1.4, 1.4]) b.box(0.1, 2.9, 0.1, x, 0.05, 0, c).box(0.1, 0.1, 0.95, x, 0, 0, c);
      b.box(2.9, 0.1, 0.1, 0, 2.85, 0, c).box(2.8, 0.07, 0.07, 0, 0.4, 0, c);
      ['#8d7348', '#4b3530', '#f3f1ea', '#c9c7c4', '#cdb27c', '#b5542c', '#27304e', '#b9bac0', '#23222a', '#1b1a20', '#a36a2c', '#2b2a32', '#f2a2bd', '#a39c82'].forEach((k, i) => {
        const x = -1.2 + i * 0.185, l = 1.1 + (i * 37 % 5) * 0.1; b.box(0.13, l, 0.62, x, 2.55 - l, 0, k, { rz: (i % 3 - 1) * 0.03 }).box(0.11, 0.8, 0.14, x, 1.75, 0.38, shade(k, -0.12), { rx: -0.12 }).box(0.03, 0.26, 0.03, x, 2.55, 0, '#fff'); });
      b.box(0.9, 1.0, 0.35, -0.75, 0, 0, '#d5292f').box(0.6, 0.12, 0.02, -0.75, 0.5, 0.18, '#fff').box(1.0, 0.9, 0.4, 0.5, 0, 0, '#b98d55').box(0.4, 0.06, 0.02, 0.5, 0.35, 0.21, '#6b4a28').ball(0.16, -1.15, 0.16, 0.36, '#5a3fae');
    } },
  lamp: { name: 'floor lamp', layer: 'floor', w: 1, d: 1, h: 4, act: 'toggle', tag: 'lamp on/off', icon: 'bulb', col: '#1b1a20', light: { x: 0, y: 3.6, z: 0.4, c: '#ffcf94', i: 13, r: 9 },
    solids: [[-0.35, -0.35, 0.35, 0.35]],
    build(b, it) {
      b.cyl(0.4, 0.45, 0.1, 0, 0, 0, it.col, { seg: 10 }).cyl(0.05, 0.05, 3.4, 0, 0.1, 0, it.col).cyl(0.16, 0.07, 0.25, 0, 3.4, 0, it.col);
      const g = it.on ? { glow: 1 } : {}; b.cyl(0.48, 0.22, 0.4, 0, 3.6, 0, it.on ? '#fff1cf' : '#dcd8ce', { ...g, seg: 10 });
      b.box(0.5, 0.05, 0.05, 0.25, 2.5, 0.1, it.col, { rz: 0.2 }).cyl(0.24, 0.13, 0.26, 0.5, 2.62, 0.1, it.on ? '#ffffff' : '#dcd8ce', g);
      b.box(0.24, 1.3, 0.16, -0.08, 1.25, 0.12, '#a89f86').box(0.25, 0.1, 0.17, -0.08, 1.5, 0.12, '#6f6a58').box(0.25, 0.1, 0.17, -0.08, 1.95, 0.12, '#6f6a58').box(0.3, 0.25, 0.3, 0.12, 2.1, -0.15, '#2e6db8');
    } },
  bunnychair: { name: 'bunny chair', layer: 'floor', w: 1.5, d: 1.5, h: 2.1, col: '#2a2930',
    build(b, it) {
      chairBase(b, '#1b1a20'); b.box(1, 0.16, 0.95, 0, 0.85, 0, it.col).box(0.95, 0.85, 0.14, 0, 1.25, -0.5, it.col, { rx: -0.1 }).box(0.6, 0.6, 0.2, 0.1, 1.5, -0.46, '#27304e');
      const f = '#f7f4ee'; b.ball(0.36, 0, 1.3, 0.12, f, { sx: 1.1 }).box(0.16, 0.6, 0.14, -0.17, 1.55, 0.1, f, { rz: 0.12 }).box(0.16, 0.6, 0.14, 0.17, 1.55, 0.1, f, { rz: -0.12 }).box(0.05, 0.06, 0.03, -0.15, 1.28, 0.46, '#222').box(0.05, 0.06, 0.03, 0.15, 1.28, 0.46, '#222').box(0.1, 0.03, 0.03, 0, 1.18, 0.46, '#222');
    } },
  bin: { name: 'bin', layer: 'floor', w: 1, d: 1, h: 1, col: '#3a3942', solids: [[-0.35, -0.3, 0.35, 0.3]], build(b, it) { b.cyl(0.36, 0.28, 0.8, 0, 0, 0, it.col, { seg: 6 }).cyl(0.2, 0.38, 0.16, 0, 0.8, 0, '#9a9ba2', { seg: 6 }).box(0.25, 0.35, 0.03, 0, 0.25, 0.3, '#5fc04a'); } },
  rug: { name: 'road rug', layer: 'rug', w: 4, d: 2.5, h: 0.05, solids: [], y: 0.015, build(b) { b.box(4, 0.03, 2.5, 0, 0, 0, '#2f7a4d').plane(4, 2.5, 0, 0.036, 0, rugTex(), { rx: -Math.PI / 2, lit: 1 }); } },
  mat2: { name: 'fluffy rug', layer: 'rug', w: 2, d: 1.5, h: 0.05, solids: [], y: 0.01, col: '#26252d', build(b, it) { b.box(2, 0.06, 1.5, 0, 0, 0, it.col); for (let i = 0; i < 26; i++) b.box(0.12, 0.04, 0.12, -0.9 + (i * 0.37) % 1.8, 0.05, -0.65 + (i * 0.23) % 1.3, shade(it.col, 0.08), { ry: i }); } },
  beanbag: { name: 'bean bag', layer: 'floor', w: 1.5, d: 1.5, h: 1.1, col: '#e0743f', build(b, it) { b.ball(0.72, 0, 0.42, 0, it.col, { sy: 0.62 }).ball(0.5, 0, 0.8, -0.25, shade(it.col, 0.08), { sy: 0.7 }); } },
  table: { name: 'side table', layer: 'floor', w: 1, d: 1, h: 1.1, col: '#8a6244', surf: [[-0.45, -0.45, 0.45, 0.45, 1.1]], build(b, it) { b.cyl(0.48, 0.48, 0.1, 0, 1, 0, it.col, { seg: 10 }).cyl(0.06, 0.06, 1, 0, 0, 0, shade(it.col, -0.3)).cyl(0.3, 0.34, 0.08, 0, 0, 0, shade(it.col, -0.3)); } },
  arcade: { name: 'arcade box', layer: 'floor', w: 1, d: 1, h: 2.8, col: '#4b4fc0', build(b, it) { b.box(0.95, 1.2, 0.95, 0, 0, 0, it.col).box(0.95, 1.6, 0.6, 0, 1.2, -0.17, it.col).box(0.75, 0.6, 0.03, 0, 1.55, 0.14, '#1b1a2c').box(0.12, 0.1, 0.02, -0.15, 1.85, 0.16, '#8be9c0', { glow: 1 }).box(0.12, 0.1, 0.02, 0.15, 1.7, 0.16, '#ff8fab', { glow: 1 }).box(0.85, 0.3, 0.05, 0, 2.4, 0.14, '#ffd86b', { glow: 1 }).box(0.06, 0.2, 0.06, -0.2, 1.2, 0.3, '#222').ball(0.07, -0.2, 1.43, 0.3, '#e5484d').box(0.1, 0.05, 0.1, 0.15, 1.2, 0.3, '#ffd23f'); } },

  // ---- small things ----
  notepad: { name: 'notepad', layer: 'small', w: 0.75, d: 0.75, h: 0.15, ess: true, act: 'notes', tag: 'notepad: to-dos', icon: 'list', col: '#ffe27a', build(b, it) { b.box(0.5, 0.07, 0.66, 0, 0, 0, it.col, { ry: 0.2 }).box(0.5, 0.09, 0.1, -0.06, 0, -0.29, '#b3263a', { ry: 0.2 }); for (let i = 0; i < 4; i++) b.box(0.34, 0.01, 0.03, 0, 0.07, -0.14 + i * 0.11, '#5d7fc4', { ry: 0.2 }); b.box(0.05, 0.05, 0.5, 0.34, 0.01, 0.05, '#f08a2c', { ry: -0.3 }); } },
  clock: { name: 'alarm clock', layer: 'small', w: 0.5, d: 0.5, h: 0.7, ess: true, act: 'alarms', tag: 'alarm clock', icon: 'clock', col: '#e5574c',
    build(b, it) {
      b.cyl(0.26, 0.26, 0.2, 0, 0.22, 0, it.col, { rx: Math.PI / 2, seg: 10 }).cyl(0.21, 0.21, 0.03, 0, 0.305, 0.1, '#fffaf0', { rx: Math.PI / 2, seg: 10 });
      for (const s of [-1, 1]) b.ball(0.1, s * 0.16, 0.62, 0, '#f4c542', { det: 0 }).box(0.06, 0.14, 0.06, s * 0.15, 0, 0, '#3a3942', { rz: s * 0.4 });
      const d = new Date(), h = -(d.getHours() % 12 + d.getMinutes() / 60) / 12 * 6.283, m = -d.getMinutes() / 60 * 6.283;
      b.add(new THREE.BoxGeometry(0.05, 0.12, 0.02), -Math.sin(h) * 0.05, 0.32 + Math.cos(h) * 0.05, 0.13, '#222', { rz: h }).add(new THREE.BoxGeometry(0.035, 0.18, 0.02), -Math.sin(m) * 0.08, 0.32 + Math.cos(m) * 0.08, 0.14, '#222', { rz: m });
    } },
  jar: { name: 'mood jar', layer: 'small', w: 0.5, d: 0.5, h: 0.8, ess: true, act: 'jar', tag: 'mood jar', icon: 'star', col: '#8fd3d9',
    build(b, it) {
      const n = Math.min(34, Math.ceil(((S && S.mood) || 0) / 10)), C = ['#ffd23f', '#ff8fab', '#8be9c0', '#9ec5ff', '#ffb066'];
      b.cyl(0.25, 0.25, 0.04, 0, 0, 0, it.col, { seg: 8 });
      for (let i = 0; i < n; i++) { const a = i * 2.4, r = i % 6 ? 0.14 : 0; b.ball(0.075, Math.cos(a) * r, 0.1 + Math.floor(i / 6) * 0.095, Math.sin(a) * r, C[i % 5], { det: 0, glow: 1 }); }
      for (let i = 0; i < 8; i++) if (i % 2) { const a = i * 0.785; b.box(0.03, 0.62, 0.03, Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25, it.col); }
      b.cyl(0.26, 0.26, 0.04, 0, 0.6, 0, it.col).cyl(0.2, 0.2, 0.1, 0, 0.64, 0, '#b98d55');
    } },
  desklamp: { name: 'desk lamp', layer: 'small', w: 0.5, d: 0.5, h: 1.5, act: 'toggle', tag: 'desk lamp on/off', icon: 'bulb', col: '#26252d', light: { x: 0, y: 1.05, z: 0.5, c: '#ffc987', i: 9, r: 5 },
    build(b, it) { const c = it.col; b.cyl(0.18, 0.2, 0.06, 0, 0, 0, c).box(0.05, 0.9, 0.05, 0, 0.05, -0.1, c, { rx: -0.25 }).box(0.05, 0.6, 0.05, 0, 0.95, 0.05, c, { rx: 1.1 }).cyl(0.1, 0.26, 0.28, 0, 1.05, 0.42, c, { rx: -0.35 }).cyl(0.2, 0.2, 0.03, 0, 1.03, 0.46, it.on ? '#fff0c4' : '#999', { rx: -0.35, ...(it.on ? { glow: 1 } : {}) }); } },
  bear: { name: 'big bear', layer: 'small', w: 1, d: 1, h: 1.3, col: '#6b4a2c',
    build(b, it) {
      const c = it.col, t = '#d6a868', k = '#1d1c22';
      b.ball(0.4, 0, 0.4, 0, k).ball(0.32, 0, 0.92, 0.02, c).ball(0.13, 0, 0.86, 0.3, t).box(0.07, 0.05, 0.04, 0, 0.88, 0.42, '#222').box(0.05, 0.05, 0.03, -0.12, 0.98, 0.31, '#111').box(0.05, 0.05, 0.03, 0.12, 0.98, 0.31, '#111');
      for (const s of [-1, 1]) b.ball(0.11, s * 0.28, 1.12, 0, c).ball(0.17, s * 0.32, 0.17, 0.4, c).cyl(0.12, 0.12, 0.04, s * 0.32, 0.15, 0.56, t, { rx: Math.PI / 2 }).ball(0.15, s * 0.42, 0.48, 0.12, c);
      b.cyl(0.24, 0.3, 0.18, 0, 1.1, 0, k).box(0.4, 0.04, 0.26, 0, 1.1, 0.32, k).box(0.1, 0.09, 0.02, 0, 1.17, 0.28, '#fff').box(0.3, 0.08, 0.02, 0, 0.5, 0.39, '#fff');
    } },
  plant: { name: 'monstera', layer: 'small', w: 0.5, d: 0.5, h: 1.1, col: '#1f6b52', build(b, it) { b.cyl(0.24, 0.19, 0.4, 0, 0, 0, it.col, { seg: 10 }); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.12 + (i % 3) * 0.1; b.box(0.26, 0.03, 0.22, Math.cos(a) * r, 0.5 + (i % 5) * 0.12, Math.sin(a) * r, i % 2 ? '#3f9b57' : '#2e8049', { ry: -a, rz: -0.4 }); } } },
  ballplush: { name: 'ball plush', layer: 'small', w: 0.5, d: 0.5, h: 0.5, col: '#e23b3b', build(b, it) { b.add(new THREE.SphereGeometry(0.26, 8, 4, 0, 7, 0, Math.PI / 2), 0, 0.26, 0, it.col).add(new THREE.SphereGeometry(0.26, 8, 4, 0, 7, Math.PI / 2, Math.PI / 2), 0, 0.26, 0, '#f4f1ea').cyl(0.27, 0.27, 0.06, 0, 0.23, 0, '#1b1a20').box(0.12, 0.12, 0.06, 0, 0.2, 0.25, '#fff'); } },
  catplush: { name: 'cat head', layer: 'small', w: 0.5, d: 0.5, h: 0.4, col: '#b98a5a', build(b, it) { b.ball(0.18, 0, 0.17, 0, it.col, { sx: 1.2 }); for (const s of [-1, 1]) b.add(new THREE.ConeGeometry(0.08, 0.14, 4), s * 0.13, 0.35, 0, it.col).box(0.06, 0.07, 0.02, s * 0.08, 0.17, 0.17, '#5d8f5a').box(0.03, 0.12, 0.2, s * 0.05, 0.27, 0.02, '#4b3322'); } },
  duffel: { name: 'gym bag', layer: 'small', w: 1, d: 0.75, h: 0.6, col: '#a3212f', build(b, it) { b.box(1.1, 0.5, 0.5, 0, 0, 0, it.col).box(0.2, 0.52, 0.52, -0.47, 0, 0, '#1b1a20').box(0.2, 0.52, 0.52, 0.47, 0, 0, '#1b1a20').box(0.5, 0.06, 0.1, 0, 0.5, 0, '#1b1a20').box(0.4, 0.12, 0.02, 0, 0.15, 0.26, '#fff'); } },
  sling: { name: 'mustard bag', layer: 'small', w: 0.75, d: 0.5, h: 0.6, col: '#c8892f', build(b, it) { b.ball(0.32, 0, 0.27, 0, it.col, { det: 0, sz: 0.7 }).box(0.08, 0.5, 0.1, 0.25, 0.1, 0, shade(it.col, -0.2), { rz: -0.3 }); } },
  backpack: { name: 'backpack', layer: 'small', w: 0.75, d: 0.5, h: 0.95, col: '#2b2d3a', build(b, it) { b.box(0.6, 0.7, 0.38, 0, 0.12, 0, it.col).box(0.5, 0.15, 0.34, 0, 0.8, 0, it.col).box(0.62, 0.16, 0.4, 0, 0, 0, '#9a5f35').box(0.45, 0.3, 0.1, 0, 0.2, 0.22, shade(it.col, 0.08)); } },
  laptop: { name: 'laptop', layer: 'small', w: 0.75, d: 0.5, h: 0.1, col: '#3b4160', build(b, it) { b.box(0.85, 0.06, 0.55, 0, 0, 0, it.col).box(0.1, 0.01, 0.1, 0, 0.06, 0, '#8d94b5'); } },
  mug: { name: 'mug', layer: 'small', w: 0.25, d: 0.25, h: 0.3, col: '#bfe0d8', build(b, it) { b.cyl(0.11, 0.1, 0.24, 0, 0, 0, it.col).box(0.08, 0.12, 0.04, 0.13, 0.06, 0, it.col).cyl(0.09, 0.09, 0.01, 0, 0.235, 0, '#5a3826'); } },
  bottle: { name: 'water bottle', layer: 'small', w: 0.25, d: 0.25, h: 0.6, col: '#1d1c22', build(b, it) { b.cyl(0.11, 0.11, 0.45, 0, 0, 0, it.col).cyl(0.07, 0.07, 0.12, 0, 0.45, 0, '#3a3942'); } },
  candle: { name: 'candle', layer: 'small', w: 0.25, d: 0.25, h: 0.3, col: '#55565f', build(b, it) { b.cyl(0.22, 0.22, 0.03, 0, 0, 0, '#b98d55').cyl(0.14, 0.14, 0.22, 0, 0.03, 0, it.col).box(0.04, 0.09, 0.04, 0, 0.26, 0, '#ffcf6b', { glow: 1 }); } },
  racecar: { name: 'toy car', layer: 'small', w: 0.75, d: 0.5, h: 0.3, col: '#f4f2ee', build(b, it) { toyCar(b, 0, 0, 0, it.col, 1.1); } },

  // ---- wall things: x is along the wall, y = 0 is the middle ----
  pegboard: { name: 'pegboard', layer: 'wall', w: 2.25, h: 1.6, ess: true, act: 'decor', tag: 'pegboard: decorate', icon: 'hammer', col: '#26252d', build(b, it) { b.box(2.25, 1.6, 0.08, 0, -0.8, 0.06, it.col).plane(2.15, 1.5, 0, 0, 0.105, pegTex(), { lit: 1 }).box(0.7, 0.5, 0.2, -0.6, 0.05, 0.2, '#33323b').box(0.9, 0.08, 0.2, 0.25, 0, 0.2, '#33323b').box(0.1, 0.35, 0.1, -0.15, 0.15, 0.25, '#f08a2c', { rz: 0.5 }).box(0.3, 0.12, 0.12, 0.55, -0.45, 0.16, '#b9bac0').box(0.07, 0.5, 0.07, 0.55, -0.75, 0.16, '#b07a45'); } },
  poster: { name: 'poster', layer: 'wall', w: 0.8, h: 1.05, variants: POSTERS.map(p => p[0]), build(b, it) { const v = (it.k || 0) % POSTERS.length; b.plane(0.8, 1.05, 0, 0, 0.03, tex('poster' + v, 32, 42, POSTERS[v][1]), { lit: 1, rz: ((v * 7) % 5 - 2) * 0.012 }); } },
  foam: { name: 'foam tiles', layer: 'wall', w: 2, h: 2, col: '#2a2930', build(b, it) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) foam(b, i - 0.5, j - 0.99, (i + j) % 2, it.col); } },
  lights: { name: 'string lights', layer: 'wall', w: 3, h: 0.5, act: 'toggle', tag: 'string lights', icon: 'bulb', light: { x: 0, y: 0, z: 0.6, c: '#ff9fb8', i: 5, r: 5 }, build(b, it) { const C = ['#ffd23f', '#ff8fab', '#8be9c0', '#9ec5ff']; for (let i = 0; i < 13; i++) { const x = -1.45 + i * 0.242, y = -0.18 * Math.sin(i / 12 * Math.PI * 3) ** 2; b.box(0.25, 0.02, 0.02, x, y + 0.08, 0.05, '#33323b').ball(0.06, x, y, 0.08, it.on ? C[i % 4] : '#8a8790', { det: 0, ...(it.on ? { glow: 1 } : {}) }); } } },
  wallshelf: { name: 'wall shelf', layer: 'wall', w: 1.5, h: 0.6, col: '#8a6244', build(b, it) { b.box(1.5, 0.08, 0.4, 0, -0.25, 0.22, it.col); ['#e5574c', '#5f8fd6', '#f2cf4b', '#3f9b62', '#f2a2bd'].forEach((c, i) => b.box(0.11, 0.38 + (i % 3) * 0.05, 0.28, -0.55 + i * 0.13, -0.17, 0.2, c)); b.cyl(0.12, 0.09, 0.18, 0.45, -0.17, 0.2, '#e9e4d8').ball(0.16, 0.45, 0.12, 0.2, '#3f9b57', { det: 0 }); } },
};

const it = (type, x, z, r = 0, o = {}) => ({ id: uid(), type, x, z, r, ...(ITEMS[type].col ? { col: ITEMS[type].col } : {}), ...o });
const onWall = (type, wall, u, v, o = {}) => ({ id: uid(), type, wall, u, v, ...(ITEMS[type].col ? { col: ITEMS[type].col } : {}), ...o });
// walls: 0 north (window), 1 west (posters), 2 south (desk + door), 3 east (rack + mirror)
function defaultItems() {
  return [
    it('bed', -2, -3.75), it('shelf', 3.25, -4.5), it('drawers', -4, -1.5, 1), it('desk', -2, 3.5, 2), it('mat', 1.75, 1.25),
    it('lamp', 4, -3, 3, { on: true }), it('mirror', 4.25, -1.5, 3), it('rack', 4, 1.5, 3), it('bunnychair', -3.75, 0.75, 1), it('bin', 1, 4.5, 2),
    it('rug', -0.5, -1.25), it('mat2', 2, -3),
    it('bear', -3.9, -4.4), it('sling', -1.5, -4.5), it('duffel', -0.6, -4.5), it('laptop', -0.6, -3.3),  it('backpack', 0.05, -4.2, 1),
    it('notepad', -3.75, 3.4, 1), it('clock', -4.1, 2.35, 1), it('plant', -3.35, 2.35), it('jar', -4.1, 2.9, 1), it('desklamp', -4.2, 4.65, 1, { on: true }),
    it('mug', -3.3, 4.0), it('bottle', -3.65, 4.15), it('ballplush', -2.85, 4.65, 2), it('catplush', -2.0, 3.85, 2), it('candle', -3.3, 2.95),
    onWall('pegboard', 0, -2.75, 3.05),
    ...[0, 1, 2, 3, 4, 5].flatMap(i => [onWall('poster', 1, -0.75 + i, 3.6, { k: i }), onWall('poster', 1, -0.75 + i, 2.4, { k: i + 6 })]),
    onWall('foam', 1, -3.5, 2.75), onWall('foam', 2, 3.5, 2.75), onWall('foam', 2, 1.5, 2.75),
    onWall('foam', 3, -3, 1.6), onWall('foam', 3, -3, 3.6), onWall('foam', 3, 1.5, 3.6),
  ];
}
