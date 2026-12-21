// Scene, camera, pixel post-processing, weather particles, picking and decorating.
ITEMS.desk.surf.push([0.52, -1.4, 1.18, -0.4, 2.64]);      // the top of the PC is a shelf too
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

const World = {
  groups: new Map(), k: 0, theta: Math.PI / 4, zoom: 1, zoomTo: 1, look: V3(0, 1.1, 0), lookTo: V3(0, 1.1, 0), shift: [0, 0], shiftTo: [0, 0],
  decor: false, sel: null, hover: null, parts: null, flash: 0,

  init(canvas) {
    this.canvas = canvas;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
    r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; r.autoClear = false;
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-8, 8, 6, -6, 1, 60);
    this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.normalBias = 0.05;
    this.hemi = new THREE.HemisphereLight('#fff', '#8a6a5a', 1.5);
    this.ceil = new THREE.PointLight('#fff0d8', 0, 16, 1.4); this.ceil.position.set(0, 4.2, 0);
    this.scene.add(this.sun, this.sun.target, this.hemi, this.ceil);
    this.buildRoom(); this.initPost(); this.initWeather();
    this.ray = new THREE.Raycaster(); this.ray.layers.enable(1);
    this.resize(); addEventListener('resize', () => this.resize());
    this.bindPointer();
  },

  // ---- architecture ----
  buildRoom() {
    if (this.shell) { this.scene.remove(this.shell); this.shell.traverse(m => m.geometry && m.geometry.dispose()); }
    const { w, d, h } = ROOM, g = this.shell = new THREE.Group(), fc = S.room.floor, b = new Build();
    b.box(w + 0.5, 0.5, d + 0.5, 0, -0.52, 0, shade(fc, -0.45)).box(w + 0.1, 0.9, d + 0.1, 0, -1.4, 0, '#4a3a44').box(w - 1, 0.6, d - 1, 0, -2, 0, '#382c3a');
    const wd = 0.5; let n = 0;
    for (let x = -w / 2; x < w / 2 - 0.01; x += wd) { let z = -d / 2 - (n % 3) * 0.9; while (z < d / 2) { const a = Math.max(z, -d / 2), e = Math.min(z + 2.8, d / 2); if (e > a + 0.02) b.box(wd - 0.02, 0.04, e - a - 0.02, x + wd / 2, -0.04, (a + e) / 2, shade(fc, ((n * 37) % 7 - 3) * 0.035)); z += 2.8; n++; } n++; }
    const fl = b.done(); fl.children[0].castShadow = false; fl.children[0].userData.floor = true; g.add(fl);
    this.walls = [0, 1, 2, 3].map(i => {
      const len = i % 2 ? d : w, half = i % 2 ? w / 2 : d / 2, q = new Build(), c = S.room.wall, trim = shade(c, 0.45);
      q.box(len + 0.5, h, 0.25, 0, 0, -half - 0.125, c).box(len + 0.5, 0.08, 0.27, 0, h, -half - 0.125, shade(c, -0.3));
      if (i === 2) q.box(1.44, 0.26, 0.08, -3.74, 0, -half + 0.04, trim).box(3.4, 0.26, 0.08, 2.8, 0, -half + 0.04, trim).box(1.7, 0.26, 0.08, 0.3, 0, -half + 0.04, trim);
      else q.box(len, 0.26, 0.08, 0, 0, -half + 0.04, trim).box(len, 0.06, 0.12, 0, 0.26, -half + 0.04, trim);
      const W = new THREE.Group(); W.rotation.y = i * Math.PI / 2;
      if (i === 0) {            // window + blind + vent
        const x = 0.75, y = 2.95, z = -half; this.winTex = tex('win', 40, 22, () => {});
        q.box(2.4, 0.14, 0.2, x, y - 0.14, z + 0.06, '#fbfaf5').box(2.4, 0.12, 0.2, x, y + 1.2, z + 0.06, '#fbfaf5').box(0.14, 1.3, 0.2, x - 1.16, y - 0.05, z + 0.06, '#fbfaf5').box(0.14, 1.3, 0.2, x + 1.16, y - 0.05, z + 0.06, '#fbfaf5').box(0.1, 1.2, 0.14, x, y, z + 0.06, '#fbfaf5').box(2.5, 0.2, 0.28, x, y + 1.28, z + 0.12, '#9a9da6');
        q.plane(2.2, 1.2, x, y + 0.6, z + 0.02, this.winTex);
        const m = q.done(); m.userData.arch = 'window'; W.add(m);
      } else if (i === 2) {     // door (world x = 2.5), soffit beam, light switch
        const x = -2.3, z = -half;
        q.box(1.7, 3.45, 0.1, x, 0, z + 0.05, trim).box(1.45, 3.3, 0.12, x, 0, z + 0.07, '#f4f1ea').ball(0.1, x + 0.55, 1.6, z + 0.2, '#a9a6a0').box(0.5, 0.06, 0.02, x, 0.02, z + 0.15, '#555');
        q.box(w, 0.75, 0.8, 0, h - 0.75, z + 0.4, shade(c, -0.05));
        W.add(q.done());
        const dr = new Build().box(1.45, 3.3, 0.06, x, 0, z + 0.13, '#f4f1ea').done(); dr.userData.arch = 'door'; W.add(dr);
        const sw = new Build().box(0.22, 0.34, 0.05, -1.1, 2, z + 0.03, '#fffdf6').box(0.08, 0.16, 0.05, -1.1, S.room.ceil ? 2.12 : 2.02, z + 0.07, '#d9d4c6').done(); sw.userData.arch = 'switch'; W.add(sw);
      } else W.add(q.done());
      W.children[0].children[0].castShadow = false;
      W.items = new THREE.Group(); W.add(W.items); g.add(W);
      return W;
    });
    this.scene.add(g);
    for (const [id, G] of this.groups) { const t = S.room.items.find(i => i.id === id); if (t && t.wall != null) this.walls[t.wall].items.add(G); }
    this.archTags = [
      { type: 'window', tag: 'window: sky + weather', icon: 'cloud', wall: 0, pos: V3(0.75, 4.2, -d / 2) },
      { type: 'door', tag: 'door: settings + backup', icon: 'gear', wall: 2, pos: V3(2.3, 3.3, d / 2) },
      { type: 'switch', tag: 'ceiling light', icon: 'bulb', wall: 2, pos: V3(1.1, 2.4, d / 2) },
    ];
    this.paintWindow();
  },
  paintWindow() {
    if (!this.winTex || !this.lk) return;
    const g = this.winTex.image.getContext('2d'), l = this.lk, H = c => '#' + c.getHexString();
    const fence = new THREE.Color('#8fa0ae').multiplyScalar(0.18 + 0.82 * (1 - l.night)).lerp(l.bot, 0.25);
    R(g, H(l.top), 0, 0, 40, 5); R(g, H(l.bot), 0, 3, 40, 3);
    for (let i = 0; i < 9; i++) { R(g, H(fence.clone().multiplyScalar(0.85 + (i * 7 % 4) * 0.07)), i * 5 - 1, 5, 4, 17); R(g, H(fence.clone().multiplyScalar(0.6)), i * 5 + 3, 5, 1, 17); }
    R(g, H(fence.clone().multiplyScalar(0.7)), 0, 14, 40, 2);
    if (Sky.wx.kind === 'snow') R(g, '#eef3fa', 0, 4, 40, 2, 0, 20, 40, 2);
    this.winTex.needsUpdate = true;
  },

  // ---- items ----
  byId: id => S.room.items.find(i => i.id === id),
  frontOf: t => V3(0, 0, 1).applyAxisAngle(V3(0, 1, 0), (t.wall ?? t.r ?? 0) * Math.PI / 2),
  toWorld(t, x, z) { const a = t.r * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); return [t.x + x * c + z * s, t.z - x * s + z * c]; },
  toLocal(t, x, z) { const a = t.r * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); x -= t.x; z -= t.z; return [x * c - z * s, x * s + z * c]; },
  size(t) { const D = ITEMS[t.type]; return t.r % 2 ? [D.d, D.w] : [D.w, D.d]; },
  surfaceAt(x, z, skip) {
    let y = 0, on = null;
    for (const t of S.room.items) {
      const D = ITEMS[t.type]; if (!D.surf || t === skip) continue;
      const [lx, lz] = this.toLocal(t, x, z);
      for (const s of D.surf) if (lx >= s[0] && lx <= s[2] && lz >= s[1] && lz <= s[3] && s[4] > y) { y = s[4]; on = t; }
    }
    return { y, on };
  },
  riders(t) { return ITEMS[t.type].surf ? S.room.items.filter(i => ITEMS[i.type].layer === 'small' && this.surfaceAt(i.x, i.z).on === t) : []; },
  place(t) {
    const G = this.groups.get(t.id), D = ITEMS[t.type]; if (!G) return;
    if (D.layer === 'wall') {
      const half = t.wall % 2 ? ROOM.w / 2 : ROOM.d / 2;
      G.position.set(t.u, t.v, -half); this.walls[t.wall].items.add(G);
    } else {
      G.position.set(t.x, D.layer === 'small' ? this.surfaceAt(t.x, t.z).y : D.y || 0, t.z);
      G.rotation.y = t.r * Math.PI / 2; if (G.parent !== this.scene) this.scene.add(G);
    }
  },
  sync(t) {                                   // (re)build one item's mesh from its data
    this.drop(t.id);
    const D = ITEMS[t.type], b = new Build(); D.build(b, t);
    const G = b.done(); G.userData.id = t.id; G.ghost = false;
    if (D.light && t.on) { const L = D.light, p = new THREE.PointLight(L.c, L.i, L.r, 1.6); p.position.set(L.x, L.y, L.z); p.baseI = L.i; G.add(p); G.lamp = p; }
    this.groups.set(t.id, G); this.place(t); return G;
  },
  drop(id) { const G = this.groups.get(id); if (!G) return; G.parent && G.parent.remove(G); G.traverse(m => m.geometry && m.geometry.dispose()); this.groups.delete(id); },
  syncAll() { for (const id of [...this.groups.keys()]) this.drop(id); S.room.items.forEach(t => this.sync(t)); Nav.build(); },
  syncType(type) { S.room.items.filter(t => t.type === type).forEach(t => this.sync(t)); },

  valid(t) {
    const D = ITEMS[t.type];
    if (D.layer === 'wall') {
      const len = t.wall % 2 ? ROOM.d : ROOM.w;
      if (Math.abs(t.u) + D.w / 2 > len / 2 + 0.01 || t.v - D.h / 2 < 0.3 || t.v + D.h / 2 > ROOM.h + 0.01) return false;
      if (t.wall === 0 && Math.abs(t.u - 0.75) < D.w / 2 + 1.2 && t.v + D.h / 2 > 2.85 && t.type !== 'lights') return false;
      return !(t.wall === 2 && Math.abs(t.u + 2.3) < D.w / 2 + 0.8 && t.v - D.h / 2 < 3.4);
    }
    const [w, d] = this.size(t), e = 0.01, box = [t.x - w / 2, t.z - d / 2, t.x + w / 2, t.z + d / 2];
    const inset = D.layer === 'small' ? 0.35 : 0;
    if (box[0] < -ROOM.w / 2 - e - inset * 0.5 || box[2] > ROOM.w / 2 + e + inset * 0.5 || box[1] < -ROOM.d / 2 - e - inset * 0.5 || box[3] > ROOM.d / 2 + e + inset * 0.5) return false;
    if (D.layer === 'small') { const s = this.surfaceAt(t.x, t.z); return s.on || !this.floorHit(t, box); }
    if (D.layer === 'rug') return true;
    if (box[0] < 3.2 && box[2] > 1.4 && box[3] > ROOM.d / 2 - 0.9 && t.type !== 'bin') return false;   // keep the doorway clear
    return !this.floorHit(t, box);
  },
  floorHit(t, b) {
    return S.room.items.some(o => {
      if (o === t || ITEMS[o.type].layer !== 'floor') return false;
      const [w, d] = this.size(o), e = 0.02;
      return b[0] < o.x + w / 2 - e && b[2] > o.x - w / 2 + e && b[1] < o.z + d / 2 - e && b[3] > o.z - d / 2 + e;
    });
  },

  // ---- camera ----
  camDir() { return V3(Math.sin(this.theta), 0.78, Math.cos(this.theta)); },
  turn(n) { this.k += n; },
  faceItem(t) {                               // turn the least amount that shows an item's front
    const f = this.frontOf(t); let best = null;
    for (const n of [0, 1, -1, 2]) { const a = Math.PI / 4 + (this.k + n) * Math.PI / 2; if (f.x * Math.sin(a) + f.z * Math.cos(a) > 0.1) { best = n; break; } }
    if (best) this.k += best;
  },
  focus(t, zoom = 1.45) { const [w] = this.walls ? [0] : [0]; const G = this.groups.get(t.id); if (!G) return; const p = G.getWorldPosition(V3(w, 0, 0)); this.lookTo.set(p.x * 0.75, clamp(p.y + 0.9, 1, 2.4), p.z * 0.75); this.zoomTo = zoom; },
  unfocus() { this.lookTo.set(0, 1.1, 0); this.zoomTo = 1; },
  resize() {
    const w = innerWidth, h = innerHeight, px = this.px = w < 760 ? Math.max(2, S.set.px - 1) : S.set.px; this.W = Math.max(64, Math.ceil(w / px)); this.H = Math.max(64, Math.ceil(h / px));
    this.r.setSize(this.W, this.H, false);
    this.canvas.style.width = this.W * px + 'px'; this.canvas.style.height = this.H * px + 'px';
    this.rtC.setSize(this.W, this.H); this.rtN.setSize(this.W, this.H);
  },
  unitsHigh() { return Math.max(15.2, 14.6 / (this.W / this.H)); },
  updateCam(dt) {
    this.theta = damp(this.theta, Math.PI / 4 + this.k * Math.PI / 2, 7, dt);
    this.zoom = damp(this.zoom, this.zoomTo, 6, dt); this.look.lerp(this.lookTo, 1 - Math.exp(-6 * dt));
    this.shift = this.shift.map((s, i) => damp(s, this.shiftTo[i], 7, dt));
    const u = this.unitsHigh() / this.zoom, hh = u / 2, hw = hh * this.W / this.H, pp = u / this.H / this.px, sx = this.shift[0] * pp, sy = this.shift[1] * pp;
    Object.assign(this.cam, { left: -hw + sx, right: hw + sx, top: hh + sy, bottom: -hh + sy }); this.cam.updateProjectionMatrix();
    const dir = this.camDir(); this.cam.position.copy(this.look).addScaledVector(dir.clone().normalize(), 28); this.cam.lookAt(this.look); this.cam.updateMatrixWorld();
    this.walls.forEach((W, i) => { const a = i * Math.PI / 2; W.visible = Math.sin(a) * dir.x + Math.cos(a) * dir.z > 0.02; });
    for (const t of S.room.items) if (ITEMS[t.type].tall) this.setGhost(this.groups.get(t.id), this.nearCam(t, dir));
  },
  nearCam(t, dir) { const f = this.frontOf(t); return f.x * dir.x + f.z * dir.z < -0.05; },
  setGhost(G, on) {                           // tall furniture seen from behind fades so it never hides the room
    if (!G || G.ghost === on) return; G.ghost = on;
    G.traverse(m => { if (!m.isMesh) return; if (m.material === MAT.solid || m.material === MAT.ghost) { m.material = on ? MAT.ghost : MAT.solid; m.layers.set(on ? 1 : 0); m.castShadow = !on; } else m.visible = !on; });
  },
  toScreen(v) { const p = v.clone().project(this.cam), px = this.px; return [(p.x + 1) / 2 * this.W * px, (1 - p.y) / 2 * this.H * px]; },

  // ---- pixel post pass ----
  initPost() {
    const o = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.rtC = new THREE.WebGLRenderTarget(4, 4, { ...o, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.rtN = new THREE.WebGLRenderTarget(4, 4, o); this.nMat = new THREE.MeshNormalMaterial({ flatShading: true });
    this.U = { tC: { value: this.rtC.texture }, tD: { value: this.rtC.depthTexture }, tN: { value: this.rtN.texture }, res: { value: new THREE.Vector2() }, top: { value: new THREE.Color() }, bot: { value: new THREE.Color() },
      night: { value: 0 }, cover: { value: 0 }, time: { value: 0 }, orb: { value: new THREE.Vector3() }, phase: { value: 0.5 }, day: { value: 1 }, flash: { value: 0 }, fog: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: this.U, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
        varying vec2 v; uniform sampler2D tC, tD, tN; uniform vec2 res; uniform vec3 top, bot, orb; uniform float night, cover, time, phase, day, flash, fog;
        float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
        float b2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); } float bayer(vec2 p){ return b2(p * .5) * .25 + b2(p); }
        vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c, vec3(1e-5)), vec3(1./2.4)) - .055, step(.0031308, c)); }
        float D(vec2 o){ return texture2D(tD, v + o / res).r * 59.; }
        vec3 N(vec2 o){ return texture2D(tN, v + o / res).rgb * 2. - 1.; }
        vec3 sky(vec2 p){
          vec3 c = mix(bot, top, smoothstep(.05, .95, v.y));
          float s = h2(floor(p)); c += night * (1. - cover) * step(.9972, s) * (.45 + .4 * sin(time * 2. + s * 9000.));
          vec2 q = p - orb.xy; float r = orb.z, d = length(q);
          if (day > .5) { c += vec3(1., .75, .4) * .3 * smoothstep(r * 4., r, d) * (1. - cover * .8); if (d < r) c = mix(vec3(1., .86, .5), c, cover * .6); }
          else if (d < r) { float k = phase * 2.; float edge = cos(phase * 6.2832) * sqrt(max(0., r*r - q.y*q.y)); float lit = phase < .5 ? step(edge, q.x) : step(q.x, -edge); c = mix(c, vec3(.93, .9, .78), (.12 + .88 * lit) * (1. - cover * .7)); }
          float n = vn(p * vec2(.022, .05) + vec2(time * .02, 0.)) * .65 + vn(p * vec2(.06, .12) + vec2(time * .035, 4.)) * .35;
          float cl = smoothstep(.78 - cover * .42, .86 - cover * .42, n + bayer(p) * .08);
          return mix(c, mix(bot, vec3(1.), .45 * (1. - night * .85)), cl * .6);
        }
        void main(){
          vec2 p = gl_FragCoord.xy; float d = texture2D(tD, v).r * 59.; vec4 t = texture2D(tC, v); vec3 c;
          if (d > 58.9) c = sky(p) * (1. - t.a) + t.rgb;
          else {
            c = t.rgb; vec3 n = N(vec2(0)); float far = 0., crease = 0.;
            for (int i = 0; i < 4; i++) { vec2 o = i == 0 ? vec2(1,0) : i == 1 ? vec2(-1,0) : i == 2 ? vec2(0,1) : vec2(0,-1);
              float dd = D(o) - d; far = max(far, smoothstep(.32, .5, dd)); vec3 m = N(o);
              if (abs(dd) < .3) crease += smoothstep(.25, .9, length(n - m)) * step(0., dot(n - m, vec3(1., 1., 1.))); }
            c *= 1. + .22 * min(crease, 1.); c = mix(c, c * vec3(.34, .28, .42), far * .85);
            c = mix(c, bot, fog * .14);
          }
          c += flash; c = srgb(min(c, vec3(1.)));
          float l = dot(c, vec3(.3, .6, .1)); c = mix(vec3(l), c, 1.14);
          c = floor(c * 17. + bayer(p) * .95) / 17.;
          gl_FragColor = vec4(c, 1.);
        }` });
    this.post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); this.post.frustumCulled = false; this.postScene = new THREE.Scene(); this.postScene.add(this.post); this.postCam = new THREE.Camera();
  },

  // ---- weather ----
  initWeather() {
    const n = this.nP = 520, s = this.parts = [];
    for (let i = 0; i < n; i++) { let x, z; do { x = (Math.random() - 0.5) * 26; z = (Math.random() - 0.5) * 26; } while (Math.abs(x) < ROOM.w / 2 + 0.6 && Math.abs(z) < ROOM.d / 2 + 0.6); s.push({ x, z, y: Math.random() * 16 - 6, v: 0.7 + Math.random() * 0.6 }); }
    const mk = (C, M, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3 * k), 3)); const o = new C(g, M); o.frustumCulled = false; o.layers.set(1); o.visible = false; this.scene.add(o); return o; };
    this.rain = mk(THREE.LineSegments, new THREE.LineBasicMaterial({ color: '#a9c8f0', transparent: true, opacity: 0.6, depthWrite: false }), 2);
    this.snow = mk(THREE.Points, new THREE.PointsMaterial({ color: '#ffffff', size: 1.5, sizeAttenuation: false, transparent: true, depthWrite: false }), 1);
  },
  updateWeather(dt, t) {
    const k = Sky.wx.kind, wet = k === 'rain' || k === 'storm', sn = k === 'snow'; this.rain.visible = wet; this.snow.visible = sn;
    if (k === 'storm' && !REDUCED && Math.random() < dt / 9) this.flash = 0.3;
    this.flash = Math.max(0, this.flash - dt * 1.2);
    if (!wet && !sn) return;
    const a = (wet ? this.rain : this.snow).geometry.attributes.position, A = a.array;
    this.parts.forEach((p, i) => {
      p.y -= p.v * dt * (wet ? 17 : 1.7); if (p.y < -6) p.y += 16;
      if (wet) A.set([p.x, p.y, p.z, p.x + 0.05, p.y + 0.5, p.z], i * 6); else A.set([p.x + Math.sin(t + i) * 0.3, p.y, p.z], i * 3);
    });
    a.needsUpdate = true;
  },
  applySky() {
    const l = this.lk = Sky.look(), U = this.U; U.top.value.copy(l.top); U.bot.value.copy(l.bot); U.night.value = l.night; U.cover.value = l.cover; U.phase.value = Sky.moon(l.d); U.day.value = +l.day; U.fog.value = Sky.wx.kind === 'fog' ? 1 : 0;
    this.sun.color.copy(l.sun); this.sun.intensity = l.sunI; this.hemi.color.copy(l.amb); this.hemi.intensity = l.ambI;
    this.ceil.intensity = S.room.ceil ? 4 + 13 * l.night : 0;
    for (const G of this.groups.values()) if (G.lamp) G.lamp.intensity = G.lamp.baseI * (0.3 + 0.7 * l.night);
    this.paintWindow();
  },

  render(dt, t) {
    this.updateCam(dt); this.updateWeather(dt, t);
    const a = this.theta + 0.55 + ((this.lk.arc || 0.5) - 0.5) * 1.1; this.sun.position.set(Math.sin(a) * 12, 15, Math.cos(a) * 12);
    const U = this.U, W = this.W, H = this.H; U.res.value.set(W, H); U.time.value = REDUCED ? 0 : t; U.flash.value = this.flash;
    U.orb.value.set(W * (0.06 + 0.88 * clamp(this.lk.arc, 0, 1)), H * (0.6 + 0.3 * Math.sin(Math.PI * clamp(this.lk.arc, 0, 1))), H * 0.045);
    const r = this.r; r.setClearColor(0, 0);
    this.cam.layers.enable(1); r.setRenderTarget(this.rtC); r.clear(); r.render(this.scene, this.cam);
    this.cam.layers.disable(1); this.scene.overrideMaterial = this.nMat; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rtN); r.clear(); r.render(this.scene, this.cam);
    this.scene.overrideMaterial = null; r.shadowMap.autoUpdate = true; r.setRenderTarget(null); r.render(this.postScene, this.postCam);
  },

  // ---- pointer: click things, or drag them in decorate mode ----
  cast(e) { const px = this.px, v = new THREE.Vector2(e.clientX / (this.W * px) * 2 - 1, 1 - e.clientY / (this.H * px) * 2); this.ray.setFromCamera(v, this.cam); return this.ray; },
  pick(e) {
    for (const h of this.cast(e).intersectObject(this.scene, true)) {
      let o = h.object, vis = true, hit = null; if (!o.isMesh) continue;
      for (let q = o; q; q = q.parent) { if (!q.visible || q.ghost) vis = false; if (!hit && q.userData.id) hit = { id: q.userData.id }; if (!hit && q.userData.arch) hit = { arch: q.userData.arch }; if (!hit && q.userData.me) hit = { me: 1 }; if (!hit && q.userData.cat) hit = { cat: 1 }; }
      if (!vis || (this.decor && hit && (hit.me || hit.cat))) continue;
      return hit;
    }
    return null;
  },
  bindPointer() {
    const c = this.canvas, pts = new Map(); let drag = null, down = null, pinch = 0;
    c.addEventListener('pointerdown', e => {
      pts.set(e.pointerId, e); c.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, hit: this.pick(e), moved: false };
      if (pts.size > 1) { if (drag) this.endDrag(drag); drag = null; return; }
      if (this.decor) {
        const t = down.hit && down.hit.id && this.byId(down.hit.id); this.select(t || null);
        if (t) { UI.snapshot(); drag = { t, from: { ...t }, riders: this.riders(t).map(r => ({ r, dx: r.x - t.x, dz: r.z - t.z, o: { x: r.x, z: r.z } })), off: null }; }
      }
    });
    c.addEventListener('pointermove', e => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, e);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) this.zoomTo = clamp(this.zoomTo * d / pinch, 0.7, 2.6); pinch = d; down && (down.moved = true); return; }
      pinch = 0;
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
      if (drag && down.moved) { this.dragTo(drag, e); return; }
      if (down && down.moved && !drag) {      // drag empty space to look around
        const s = (e.clientX - (down.lx ?? down.x)); down.lx = e.clientX; down.turn = (down.turn || 0) + s; if (Math.abs(down.turn) > 110) { this.turn(down.turn > 0 ? -1 : 1); down.turn = 0; } return;
      }
      if (e.pointerType === 'mouse' && !down) { const h = this.pick(e); this.hover = h; c.style.cursor = h && UI.canClick(h) ? 'pointer' : ''; UI.hover(h); }
    });
    const up = e => {
      pts.delete(e.pointerId); pinch = 0; if (!down) return; const d = down; down = null;
      if (drag) { this.endDrag(drag, d.moved); drag = null; return; }
      if (!d.moved && e.type === 'pointerup' && !this.decor && d.hit) UI.click(d.hit);
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('pointerleave', () => { this.hover = null; UI.hover(null); });
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoomTo = clamp(this.zoomTo * Math.exp(-e.deltaY * 0.0012), 0.7, 2.6); }, { passive: false });
  },
  planeAt(e, n, k) { return this.cast(e).ray.intersectPlane(new THREE.Plane(n, k), V3(0, 0, 0)); },
  dragTo(dr, e) {
    const t = dr.t, D = ITEMS[t.type], sn = (v, s) => Math.round(v / s) * s;
    if (D.layer === 'wall') {
      for (let i = 0; i < 4; i++) {
        if (!this.walls[i].visible) continue;
        const a = i * Math.PI / 2, p = this.planeAt(e, V3(Math.sin(a), 0, Math.cos(a)), i % 2 ? ROOM.w / 2 : ROOM.d / 2); if (!p) continue;
        const u = [p.x, -p.z, -p.x, p.z][i], len = i % 2 ? ROOM.d : ROOM.w;
        if (Math.abs(u) <= len / 2 && p.y > -0.5 && p.y < ROOM.h + 1) { t.wall = i; t.u = clamp(sn(u, 0.25), -len / 2 + D.w / 2, len / 2 - D.w / 2); t.v = clamp(sn(p.y, 0.1), 0.3 + D.h / 2, ROOM.h - D.h / 2); break; }
      }
    } else {
      let p = null;
      if (D.layer === 'small') for (const y of [...new Set(S.room.items.flatMap(i => (ITEMS[i.type].surf || []).map(s => s[4])))].sort((a, b) => b - a)) { const q = this.planeAt(e, V3(0, 1, 0), -y); if (q && Math.abs(this.surfaceAt(q.x, q.z, t).y - y) < 0.01) { p = q; break; } }
      p = p || this.planeAt(e, V3(0, 1, 0), 0); if (!p) return;
      if (D.layer !== 'small') { dr.off = dr.off || { x: t.x - p.x, z: t.z - p.z }; p.x += dr.off.x; p.z += dr.off.z; }
      this.moveTo(t, p.x, p.z, dr.riders);
    }
    this.place(t); this.tint(t, !this.valid(t)); UI.placeTools();
  },
  moveTo(t, x, z, riders = []) {
    const D = ITEMS[t.type], s = D.layer === 'small' ? 0.05 : 0.5, [w, d] = this.size(t);
    const fit = (v, len, half) => { const lo = -half + len / 2, hi = half - len / 2; return clamp(lo + Math.round((v - lo) / s) * s, lo, hi); };
    t.x = fit(x, w, ROOM.w / 2); t.z = fit(z, d, ROOM.d / 2);
    riders.forEach(q => { q.r.x = t.x + q.dx; q.r.z = t.z + q.dz; }); this.place(t); riders.forEach(q => this.place(q.r));
  },
  endDrag(dr, moved = true) {
    const t = dr.t;
    if (moved && !this.valid(t)) { Object.assign(t, dr.from); dr.riders.forEach(q => Object.assign(q.r, q.o)); Sound.thud(); UI.toast("doesn't fit there"); UI.history.pop(); }
    else if (moved) Sound.blip(); else UI.history.pop();
    this.place(t); dr.riders.forEach(q => this.place(q.r)); this.tint(t, false); Nav.build(); Char.refresh(); save(); UI.render();
  },
  tint(t, bad) { const G = this.groups.get(t.id); if (!G) return; G.traverse(m => { if (m.isMesh && m.material === (bad ? MAT.solid : MAT.bad)) m.material = bad ? MAT.bad : MAT.solid; }); },
  select(t) { this.sel = t; UI.placeTools(); },
};
MAT.bad = new THREE.MeshLambertMaterial({ vertexColors: true, color: '#ff5a5a', emissive: '#7a1010' });

// ---- walking: breadth-first search on a half-unit grid ----
const Nav = {
  nx: ROOM.w * 2, nz: ROOM.d * 2,
  build() {
    const g = this.g = new Uint8Array(this.nx * this.nz), m = 0.12;
    for (const t of S.room.items) {
      const D = ITEMS[t.type]; if (D.layer !== 'floor') continue;
      for (const s of D.solids || [[-D.w / 2, -D.d / 2, D.w / 2, D.d / 2]]) for (let i = 0; i < g.length; i++) {
        const [x, z] = this.pos(i), [lx, lz] = World.toLocal(t, x, z); if (lx > s[0] - m && lx < s[2] + m && lz > s[1] - m && lz < s[3] + m) g[i] = 1;
      }
    }
    if (window.Cat) Cat.refresh();
  },
  cell(x, z) { return clamp(Math.floor((z + ROOM.d / 2) * 2), 0, this.nz - 1) * this.nx + clamp(Math.floor((x + ROOM.w / 2) * 2), 0, this.nx - 1); },
  pos(i) { return [(i % this.nx) * 0.5 - ROOM.w / 2 + 0.25, Math.floor(i / this.nx) * 0.5 - ROOM.d / 2 + 0.25]; },
  near(x, z, ok = () => true) { let b = -1, bd = 1e9; for (let i = 0; i < this.g.length; i++) if (!this.g[i] && ok(i)) { const [a, c] = this.pos(i), d = (a - x) ** 2 + (c - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; },
  path(x, z, tx, tz) {                        // walks to the closest reachable spot
    const s = this.near(x, z); if (s < 0) return [];
    const prev = new Int32Array(this.g.length).fill(-2), q = [s]; prev[s] = -1;
    for (let h = 0; h < q.length; h++) { const i = q[h], cx = i % this.nx, cz = (i / this.nx) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const a = cx + dx, b = cz + dz, j = b * this.nx + a; if (a < 0 || b < 0 || a >= this.nx || b >= this.nz || this.g[j] || prev[j] !== -2) continue;
        if (dx && dz && (this.g[cz * this.nx + a] || this.g[b * this.nx + cx])) continue; prev[j] = i; q.push(j); } }
    let e = this.near(tx, tz, i => prev[i] !== -2); const out = []; while (e >= 0) { out.unshift(this.pos(e)); e = prev[e]; }
    const line = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12); for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (this.g[clamp(Math.floor((z + ROOM.d / 2) * 2), 0, this.nz - 1) * this.nx + clamp(Math.floor((x + ROOM.w / 2) * 2), 0, this.nx - 1)]) return false; } return true; };
    const sm = out.slice(0, 1); for (let i = 1; i < out.length; i++) if (i === out.length - 1 || !line(sm[sm.length - 1], out[i + 1])) sm.push(out[i]);
    return sm;
  },
};
