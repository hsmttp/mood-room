// The little person: built from the saved look, walks between stations and holds poses.
const LOOKS = {
  hairStyle: ['fringe', 'fluffy', 'short', 'buzz', 'bob', 'long', 'bun', 'curly', 'none'],
  topStyle: ['puffer', 'hoodie', 'tee', 'stripes', 'tank'],
  botStyle: ['baggy', 'pants', 'shorts', 'skirt'],
  hat: ['none', 'headphones', 'cap', 'beanie', 'bunny ears'],
};
const buildChar = C => {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.userData.me = 1;
  const part = (parent, x, y, z, f) => { const g = new THREE.Group(); g.position.set(x, y, z); const b = new Build(); f(b); g.add(b.done()); parent.add(g); return g; };
  const bare = C.topStyle === 'tee' || C.topStyle === 'tank' || C.topStyle === 'stripes', puff = C.topStyle === 'puffer' ? 0.1 : 0;
  const leg = s => part(body, s * 0.17, 0.7, 0, b => {
    if (C.botStyle === 'baggy') {                       // wide legs that stack over the shoes
      b.box(0.33, 0.36, 0.36, s * 0.01, -0.34, 0, C.bottom).box(0.37, 0.3, 0.42, s * 0.03, -0.62, 0.01, C.bottom).box(0.39, 0.06, 0.44, s * 0.03, -0.6, 0.01, shade(C.bottom, 0.1)).box(0.35, 0.04, 0.38, s * 0.02, -0.36, 0, shade(C.bottom, 0.07)).box(0.02, 0.26, 0.02, s * 0.165, -0.28, 0.15, shade(C.bottom, 0.25));
      b.box(0.27, 0.09, 0.2, s * 0.03, -0.7, 0.2, C.shoes).box(0.28, 0.04, 0.5, s * 0.03, -0.71, 0.06, shade(C.shoes, -0.35)); return;
    }
    const cut = C.botStyle === 'pants' ? 0.58 : 0.26;
    b.box(0.2, 0.6, 0.22, 0, -0.62, 0, C.skin).box(0.26, cut, 0.28, 0, -cut, 0, C.bottom).box(0.27, 0.14, 0.4, 0, -0.7, 0.05, C.shoes).box(0.28, 0.05, 0.42, 0, -0.71, 0.05, shade(C.shoes, -0.35));
  });
  const p = { root, body, legL: leg(-1), legR: leg(1) };
  p.torso = part(body, 0, 0.66, 0, b => {
    b.box(0.64 + puff, 0.72, 0.4 + puff, 0, 0, 0, C.top);
    if (C.topStyle === 'puffer') for (let i = 0; i < 3; i++) b.box(0.78, 0.17, 0.54, 0, 0.05 + i * 0.23, 0, shade(C.top, 0.08));
    if (C.topStyle === 'puffer' || C.topStyle === 'hoodie') b.box(0.6, 0.18, 0.5, 0, 0.64, -0.05, shade(C.top, 0.05)).box(0.03, 0.62, 0.02, 0, 0.04, 0.21 + puff * 0.8, shade(C.top, 0.35));
    if (C.topStyle === 'stripes') for (let i = 0; i < 3; i++) b.box(0.66, 0.08, 0.42, 0, 0.1 + i * 0.2, 0, shade(C.top, 0.6));
    if (C.topStyle === 'tank') b.box(0.16, 0.12, 0.42, -0.26, 0.62, 0, C.skin).box(0.16, 0.12, 0.42, 0.26, 0.62, 0, C.skin);
    if (C.topStyle === 'tee') b.box(0.68, 0.16, 0.44, 0, -0.04, 0, C.top).box(0.3, 0.05, 0.42, 0, 0.69, 0.01, shade(C.top, -0.12));     // boxy fit, ribbed collar
    if (C.chain) { const z = 0.215 + puff * 0.55, c = '#c9ced6'; for (const s of [-1, 1]) b.box(0.035, 0.3, 0.02, s * 0.085, 0.42, z, c, { rz: s * 0.5 }); b.box(0.05, 0.13, 0.03, 0, 0.3, z, c).box(0.11, 0.035, 0.03, 0, 0.38, z, c); }
    if (C.botStyle === 'skirt') b.cyl(0.33, 0.48, 0.36, 0, -0.26, 0, C.bottom, { seg: 8 });
  });
  const arm = s => part(p.torso, s * (0.4 + puff * 0.5), 0.64, 0, b => {
    const c = C.topStyle === 'tank' ? C.skin : C.top;
    b.box(0.17, 0.6, 0.19, 0, -0.62, 0, C.skin).box(0.2 + puff, bare ? 0.26 : 0.52, 0.22 + puff, 0, bare ? -0.22 : -0.48, 0, c).ball(0.11, 0, -0.64, 0, C.skin, { det: 0 });
  });
  p.armL = arm(-1); p.armR = arm(1);
  for (const a of [p.armL, p.armR]) { const d = new Build().cyl(0.04, 0.04, 0.36, 0, -0.88, 0, '#999', { rx: Math.PI / 2 }).box(0.2, 0.2, 0.1, 0, -0.8, 0.17, '#3f9f8f').box(0.2, 0.2, 0.1, 0, -0.8, -0.17, '#3f9f8f').done(); d.visible = false; a.add(d); (p.bells = p.bells || []).push(d); }
  p.head = part(p.torso, 0, 0.74, 0, b => {
    const h = C.hair, H = C.hatColor, k = C.hairStyle;
    b.box(0.82, 0.74, 0.74, 0, 0, 0, C.skin).box(0.1, 0.16, 0.14, -0.45, 0.26, 0, C.skin).box(0.1, 0.16, 0.14, 0.45, 0.26, 0, C.skin);
    b.box(0.15, 0.07, 0.02, -0.26, 0.17, 0.37, shade(C.skin, -0.12)).box(0.15, 0.07, 0.02, 0.26, 0.17, 0.37, shade(C.skin, -0.12)).box(0.08, 0.06, 0.04, 0, 0.23, 0.37, shade(C.skin, -0.1));
    for (const s of [-1, 1]) b.box(0.2, 0.05, 0.03, s * 0.2, 0.52, 0.375, shade(h, -0.2), { rz: -s * 0.06 });       // brows
    if (k === 'fringe') {                               // textured mop with choppy bangs
      b.box(0.92, 0.26, 0.84, 0, 0.64, -0.03, h).box(0.92, 0.56, 0.3, 0, 0.2, -0.3, h);
      for (const s of [-1, 1]) b.box(0.08, 0.34, 0.42, s * 0.44, 0.42, -0.02, h).box(0.06, 0.16, 0.12, s * 0.43, 0.34, 0.2, shade(h, 0.012));
      [0.2, 0.25, 0.19, 0.26, 0.2, 0.24, 0.19].forEach((l, i) => b.box(0.135, l, 0.1, -0.39 + i * 0.13, 0.8 - l, 0.4, i % 2 ? shade(h, 0.018) : h, { rz: (i % 3 - 1) * 0.16 }));
      [[-0.3, 0.2], [0, 0.26], [0.28, 0.18], [-0.18, -0.06], [0.16, -0.02], [-0.3, -0.26], [0.04, -0.3], [0.32, -0.24]].forEach(([x, z], i) => b.ball(0.17, x, 0.9 + (i % 3) * 0.03, z, i % 2 ? shade(h, 0.018) : h, { det: 0, sy: 0.7 }));
    } else if (k === 'buzz') b.box(0.84, 0.16, 0.76, 0, 0.62, 0, h).box(0.84, 0.4, 0.3, 0, 0.34, -0.24, h);
    else if (k !== 'none') {
      b.box(0.9, 0.24, 0.84, 0, 0.62, -0.02, h).box(0.9, 0.5, 0.26, 0, 0.26, -0.32, h).box(0.86, 0.14, 0.1, 0, 0.56, 0.38, h);
      if (k === 'fluffy') [[-0.3, 0.86, 0.2], [0.05, 0.92, 0.1], [0.32, 0.84, 0.16], [-0.15, 0.88, -0.2], [0.25, 0.88, -0.2]].forEach(([x, y, z], i) => b.ball(0.2, x, y, z, i % 2 ? shade(h, 0.025) : h, { det: 0 }));
      if (k === 'curly') for (let i = 0; i < 16; i++) { const a = i * 2.4; b.ball(0.19, Math.cos(a) * 0.4, 0.62 + (i % 4) * 0.1, Math.sin(a) * 0.36 - 0.05, i % 3 ? h : shade(h, 0.1), { det: 0 }); }
      if (k === 'bob' || k === 'long') { const l = k === 'bob' ? 0.6 : 1.05; for (const s of [-1, 1]) b.box(0.14, l, 0.6, s * 0.45, 0.74 - l, -0.1, h); b.box(0.96, l, 0.16, 0, 0.74 - l, -0.42, h); }
      if (k === 'bun') b.ball(0.24, 0, 1.0, -0.15, h);
    }
    if (C.hat === 'headphones') { for (const s of [-1, 1]) b.cyl(0.18, 0.18, 0.14, s * 0.5, 0.22, 0, H, { rz: Math.PI / 2 }).box(0.06, 0.5, 0.1, s * 0.5, 0.42, 0, H); b.box(1.06, 0.08, 0.12, 0, 0.92, 0, H); }
    if (C.hat === 'cap') b.box(0.96, 0.3, 0.9, 0, 0.66, -0.02, H).box(0.78, 0.06, 0.4, 0, 0.66, 0.58, shade(H, -0.15));
    if (C.hat === 'beanie') b.box(0.96, 0.2, 0.9, 0, 0.56, 0, shade(H, 0.14)).box(0.88, 0.26, 0.82, 0, 0.74, 0, H).ball(0.13, 0, 1.06, 0, shade(H, 0.3));
    if (C.hat === 'bunny ears') for (const s of [-1, 1]) b.box(0.18, 0.62, 0.12, s * 0.2, 0.82, 0, H, { rz: -s * 0.14 }).box(0.08, 0.44, 0.02, s * 0.2, 0.88, 0.07, '#f5aebf', { rz: -s * 0.14 });
    if (C.glasses) for (const s of [-1, 1]) b.box(0.3, 0.28, 0.01, s * 0.215, 0.18, 0.385, shade(C.skin, 0.3)).box(0.37, 0.06, 0.05, s * 0.215, 0.45, 0.42, '#141318').box(0.32, 0.04, 0.05, s * 0.215, 0.14, 0.42, '#141318').box(0.05, 0.31, 0.05, s * 0.385, 0.16, 0.42, '#141318').box(0.04, 0.28, 0.05, s * 0.05, 0.18, 0.42, '#141318').box(0.05, 0.07, 0.42, s * 0.43, 0.43, 0.2, '#141318');   // chunky black frames
  });
  p.eyes = [-1, 1].map(s => part(p.head, s * 0.2, 0.32, 0.385, b => b.box(0.1, 0.15, 0.03, 0, -0.075, 0, '#1f1512').box(0.035, 0.04, 0.02, 0.025, 0.02, 0.01, '#fff')));
  p.mouth = part(p.head, 0, 0.06, 0.375, b => b.box(0.14, 0.04, 0.02, 0, 0, 0, '#a3584f'));
  return p;
};

const Char = {
  x: 1, z: -0.4, y: 0, ry: 0.8, path: [], pose: 'idle', st: null, state: 'idle', wait: 4, cur: {}, blink: 2, cheer: 0,
  init() { this.rebuild(); },
  rebuild() { if (this.p) { World.scene.remove(this.p.root); this.p.root.traverse(m => m.geometry && m.geometry.dispose()); } this.p = buildChar(S.char); World.scene.add(this.p.root); },
  station(type, key) {
    const t = S.room.items.find(i => i.type === type); if (!t) return null;
    const s = ITEMS[type].st[key], [x, z] = World.toWorld(t, s.x, s.z); return { type, key, x, z, y: s.y, ry: s.ry + t.r * Math.PI / 2, pose: s.pose };
  },
  go(type, key, instant) {
    const s = this.station(type, key); if (!s) return; this.st = s;
    if (instant) { Object.assign(this, { x: s.x, z: s.z, y: s.y, ry: s.ry, pose: s.pose, state: 'at', path: [] }); return; }
    this.path = Nav.path(this.x, this.z, s.x, s.z); this.state = 'walk'; this.pose = 'walk';
  },
  goPet(cat, then) {                          // walk over and crouch down next to the cat
    const i = Nav.near(cat.x, cat.z, i => { const [x, z] = Nav.pos(i), d = Math.hypot(x - cat.x, z - cat.z); return d > 0.75 && d < 1.7; }), [x, z] = Nav.pos(i < 0 ? Nav.near(cat.x, cat.z) : i);
    this.st = { type: null, x, z, y: 0, ry: Math.atan2(cat.x - x, cat.z - z), pose: 'pet', then }; this.path = Nav.path(this.x, this.z, x, z); this.state = 'walk'; this.pose = 'walk';
  },
  wander() { const free = [...Nav.g.keys()].filter(i => !Nav.g[i]), i = free[Math.random() * free.length | 0]; if (i == null) return; const [x, z] = Nav.pos(i); this.st = null; this.path = Nav.path(this.x, this.z, x, z); this.state = 'walk'; this.pose = 'walk'; },
  // decide where to be from the saved state
  follow(instant) {
    if (S.sleeping) return this.go('bed', 'sleep', instant);
    if (S.session) return this.go(CATS[S.session.cat].at, S.session.cat, instant);
    if (this.state !== 'idle' || this.st) { this.st = null; this.path = Nav.path(this.x, this.z, 1, -0.4); this.state = 'walk'; this.pose = 'walk'; }
  },
  refresh() { if (this.st) this.go(this.st.type, this.st.key); else if (Nav.g[Nav.near(this.x, this.z)] === undefined) this.wander(); else this.path = [], this.state = 'walk', this.path = Nav.path(this.x, this.z, this.x, this.z); },
  busy() { return S.session && this.state === 'at'; },
  update(dt, t) {
    const turn = a => { const d = Math.atan2(Math.sin(a - this.ry), Math.cos(a - this.ry)); this.ry += d * (1 - Math.exp(-12 * dt)); };
    if (this.state === 'walk') {
      const n = this.path[0]; this.y = damp(this.y, 0, 12, dt);
      if (n) { const dx = n[0] - this.x, dz = n[1] - this.z, d = Math.hypot(dx, dz), s = 2.6 * dt; if (d <= s) { this.x = n[0]; this.z = n[1]; this.path.shift(); } else { this.x += dx / d * s; this.z += dz / d * s; turn(Math.atan2(dx, dz)); } }
      else if (this.st) { this.state = 'at'; this.pose = this.st.pose; this.wait = this.pose === 'pet' ? 4 : 7 + Math.random() * 10; if (this.st.then) { this.st.then(); this.st.then = null; } }
      else { this.state = 'idle'; this.pose = 'idle'; this.wait = 4 + Math.random() * 9; }
    } else if (this.state === 'at') { const s = this.st; this.x = damp(this.x, s.x, 8, dt); this.z = damp(this.z, s.z, 8, dt); this.y = damp(this.y, s.y, 9, dt); turn(s.ry); }
    if (this.state !== 'walk' && !S.session && !S.sleeping && !World.decor && !UI.open && (this.wait -= dt) < 0) { const r = Math.random(); r < 0.2 ? this.go('bed', 'care') : r < 0.35 ? this.go('mirror', 'look') : r < 0.45 ? this.go('shelf', 'tidy') : r < 0.55 ? this.go('drawers', 'create') : this.wander(); }
    if (UI.open === 'mirror' && !S.session && !S.sleeping) {      // face the player while getting dressed
      if (this.state === 'at') { this.state = 'walk'; this.st = null; this.path = Nav.path(this.x, this.z, this.x, this.z); }
      if (this.state === 'idle') { this.pose = 'idle'; turn(World.theta); }
      World.lookTo.set(this.x, 1.5, this.z);
    }
    this.animate(dt, t);
  },
  animate(dt, t) {
    const w = Math.sin(t * 9), b = Math.sin(t * 2), A = { lie: 0, hop: 0, lean: 0, hx: 0, hy: b * 0.06, aLx: b * 0.04, aRx: -b * 0.04, aLz: -0.1, aRz: 0.1, lL: 0, lR: 0, spread: 0, squat: 0 }; let bells = false;
    switch (this.pose) {
      case 'walk': A.lL = w * 0.7; A.lR = -w * 0.7; A.aLx = -w * 0.6; A.aRx = w * 0.6; A.hop = Math.abs(w) * 0.06; break;
      case 'sit': A.lL = A.lR = -1.5; A.aLx = A.aRx = -0.7; A.hx = 0.1 + b * 0.04; break;
      case 'type': A.lL = A.lR = -1.5; A.aLx = -1.15 + Math.sin(t * 17) * 0.07; A.aRx = -1.15 + Math.sin(t * 19 + 1) * 0.07; A.lean = 0.1; A.hx = 0.06; A.hy = Math.sin(t * 0.5) * 0.12; break;
      case 'keys': A.aLx = -1.1 + Math.sin(t * 7) * 0.12; A.aRx = -1.1 + Math.sin(t * 8.3) * 0.12; A.aLz = Math.sin(t * 1.3) * 0.2; A.hx = 0.2; A.hy = Math.sin(t * 3.5) * 0.15; A.hop = Math.abs(Math.sin(t * 3.5)) * 0.04; break;
      case 'pet': A.squat = 1; A.lean = 0.3; A.hx = 0.25; A.aRx = -1.25 + Math.sin(t * 6) * 0.25; A.aLx = -0.4; break;
      case 'tidy': A.aLx = -1.7 + Math.sin(t * 3) * 0.6; A.aRx = -1.7 - Math.sin(t * 3) * 0.6; A.hx = -0.15; break;
      case 'lie': A.lie = 1; A.hop = Math.sin(t * 1.4) * 0.025; A.hy = 0; break;
      case 'workout': { const m = Math.floor(t / 6) % 3, s = (1 - Math.cos(t * 5)) / 2;
        if (m === 0) { A.hop = s * 0.28; A.aLz = -0.2 - s * 2.5; A.aRz = 0.2 + s * 2.5; A.spread = s * 0.35; }
        else if (m === 1) { A.squat = s; A.aLx = A.aRx = -s * 1.5; }
        else { bells = true; A.aLx = -0.1 - s * 1.7; A.aRx = -0.1 - (1 - s) * 1.7; } } break;
    }
    if (this.cheer > 0) { this.cheer -= dt; if (this.pose !== 'lie') { A.aLz = -2.7; A.aRz = 2.7; A.aLx = A.aRx = 0; if (this.pose !== 'type' && this.pose !== 'sit') A.hop = Math.abs(Math.sin(t * 10)) * 0.35; } }
    const c = this.cur, p = this.p; for (const k in A) c[k] = damp(c[k] ?? A[k], A[k], 16, dt);
    p.root.position.set(this.x, this.y + c.hop - c.squat * 0.22, this.z); p.root.rotation.y = this.ry; p.body.rotation.x = -c.lie * Math.PI / 2;
    p.legL.rotation.set(c.lL - c.squat * 0.7, 0, -c.spread); p.legR.rotation.set(c.lR - c.squat * 0.7, 0, c.spread); p.torso.rotation.x = c.lean + c.squat * 0.35;
    p.armL.rotation.set(c.aLx, 0, c.aLz); p.armR.rotation.set(c.aRx, 0, c.aRz); p.head.rotation.set(c.hx, c.hy, 0); p.bells.forEach(d => d.visible = bells);
    this.blink -= dt; if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 4;
    const shut = this.pose === 'lie' || this.blink < 0; p.eyes.forEach(e => e.scale.y = shut ? 0.2 : 1); p.mouth.scale.set(this.cheer > 0 ? 1.4 : 1, this.cheer > 0 ? 2.5 : 1, 1);
  },
  top() { return V3(this.x, this.y + (this.pose === 'lie' ? 1.1 : 2.75), this.z); },
};
