// Pluto: brown tabby with a white blaze, bib and socks. Wanders, naps, meows, and can be petted, fed and played with.
const FUR = { dark: '#2d2823', tabby: '#85725a', light: '#b39c78', white: '#f6f2ea', pink: '#ec9aa0', eye: '#b5c552', ink: '#15120f' };

const buildCat = () => {
  const F = FUR, root = new THREE.Group(), part = (parent, x, y, z, f) => { const g = new THREE.Group(); g.position.set(x, y, z); const b = new Build(); f(b); g.add(b.done()); parent.add(g); return g; };
  const p = { root };
  p.body = part(root, 0, 0.3, -0.36, b => {                                   // pivots at the hips so the chest can lift to sit
    b.box(0.42, 0.32, 0.8, 0, 0, 0.34, F.dark).box(0.38, 0.1, 0.66, 0, -0.05, 0.36, F.white).box(0.4, 0.3, 0.14, 0, -0.01, 0.76, F.white).box(0.44, 0.2, 0.1, 0, 0, 0.66, F.white);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b.box(0.03, 0.18, 0.05, s * 0.21, 0.08, 0.02 + i * 0.16, F.tabby, { rx: 0.25 });
    for (let i = 0; i < 3; i++) b.box(0.22, 0.02, 0.05, 0, 0.315, 0.1 + i * 0.18, F.tabby);
  });
  p.fl = [-1, 1].map(s => part(root, s * 0.12, 0.34, 0.3, b => b.box(0.13, 0.34, 0.14, 0, -0.34, 0, F.white).box(0.15, 0.08, 0.2, 0, -0.34, 0.03, F.white)));
  p.bl = [-1, 1].map(s => part(root, s * 0.14, 0.34, -0.3, b => b.box(0.15, 0.22, 0.24, 0, -0.2, 0, F.dark).box(0.13, 0.16, 0.14, 0, -0.34, 0, F.white).box(0.15, 0.08, 0.2, 0, -0.34, 0.04, F.white)));
  p.head = part(root, 0, 0.62, 0.48, b => {
    b.box(0.6, 0.44, 0.42, 0, -0.2, 0, F.tabby).box(0.5, 0.06, 0.36, 0, 0.23, -0.02, F.dark).box(0.62, 0.3, 0.16, 0, -0.08, -0.16, F.dark);
    b.box(0.36, 0.17, 0.1, 0, -0.21, 0.21, F.white).box(0.1, 0.36, 0.04, 0, -0.1, 0.21, F.white).box(0.08, 0.05, 0.03, 0, -0.08, 0.27, F.pink).box(0.1, 0.02, 0.02, 0, -0.155, 0.265, '#8a6660').box(0.4, 0.1, 0.3, 0, -0.25, 0.02, F.white);
    for (const s of [-1, 1]) {
      b.box(0.05, 0.12, 0.03, s * 0.09, 0.13, 0.21, F.dark).box(0.05, 0.09, 0.03, s * 0.19, 0.15, 0.21, F.dark).box(0.07, 0.04, 0.12, s * 0.285, 0.0, 0.14, F.dark).box(0.05, 0.04, 0.16, s * 0.29, -0.11, 0.1, F.dark).box(0.17, 0.04, 0.02, s * 0.16, 0.095, 0.21, F.light);
      b.add(new THREE.ConeGeometry(0.15, 0.27, 4), s * 0.2, 0.38, -0.02, F.tabby, { ry: Math.PI / 4, rz: -s * 0.14, sz: 0.6 }).add(new THREE.ConeGeometry(0.08, 0.17, 4), s * 0.2, 0.35, 0.05, '#d3a493', { ry: Math.PI / 4, rz: -s * 0.14, sz: 0.5 });
      b.box(0.22, 0.012, 0.012, s * 0.28, -0.1, 0.25, F.white, { rz: s * 0.12 }).box(0.22, 0.012, 0.012, s * 0.28, -0.15, 0.25, F.white, { rz: -s * 0.1 });
    }
  });
  p.eyes = [-1, 1].map(s => part(p.head, s * 0.155, 0.02, 0.215, b => b.box(0.15, 0.14, 0.02, 0, -0.07, 0, F.ink).box(0.12, 0.11, 0.02, 0, -0.055, 0.008, F.eye).box(0.05, 0.1, 0.02, 0, -0.05, 0.016, F.ink).box(0.03, 0.03, 0.02, 0.025, 0.015, 0.02, '#fff')));
  p.tail = []; let on = root;
  for (let i = 0; i < 4; i++) { const g = part(on, 0, i ? 0 : 0.5, i ? -0.2 : -0.38, b => b.box(0.11 - i * 0.008, 0.11 - i * 0.008, 0.23, 0, -0.05, -0.1, i % 2 ? shade(F.dark, 0.12) : F.dark)); p.tail.push(g); on = g; }
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 1.3), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(0, 0.5, 0); root.add(hit);   // easy to tap
  root.userData.cat = 1; return p;
};

const Cat = {
  x: 0.2, z: 0.6, y: 0, ry: 0.6, mode: 'stay', pose: 'sit', wait: 6, path: [], spot: null, cur: {}, mew: 14, blink: 3, say: null, happy: 0, slept: false, toy: null, rounds: 0,
  init() { this.p = buildCat(); World.scene.add(this.p.root); if (S.sleeping) { const s = this.bedSpot(); if (s) { Object.assign(this, { x: s.x, z: s.z, y: s.y, ry: s.ry }); this.settle(s); } this.slept = true; } },

  // ---- getting around ----
  settle(s) { this.mode = 'stay'; this.pose = s.pose || 'sit'; this.wait = s.wait ?? 10; this.spot = s; if (s.then) { const f = s.then; s.then = null; f(); } },
  go(s, speed = 1.7) {
    this.spot = s; this.speed = speed;
    if (this.y > 0.05) { const [x, z] = Nav.pos(Nav.near(this.x, this.z)); this.hop({ x, z, y: 0 }, () => this.walk()); } else this.walk();
  },
  walk() { this.path = Nav.path(this.x, this.z, this.spot.x, this.spot.z); this.mode = 'walk'; this.pose = 'walk'; },
  hop(to, then) { this.mode = 'hop'; this.pose = 'walk'; this.h = { a: { x: this.x, z: this.z, y: this.y }, b: to, t: 0, then }; },
  bedSpot() {
    const b = S.room.items.find(i => i.type === 'bed'); if (!b) return null;
    for (const lap of [0, 1]) for (const [lx, lz] of [[1.75, 0.5], [0.4, 0.5], [1.9, -0.1], [1.45, 0.6], [-0.5, 0.2], [1.2, -0.2]]) {        // the laptop counts as a bed too, obviously
      if (S.sleeping && lx < 1.4) continue; const [x, z] = World.toWorld(b, lx, lz);
      const near = S.room.items.filter(i => ITEMS[i.type].layer === 'small' && Math.hypot(i.x - x, i.z - z) < 0.62); if (near.some(i => !(lap && i.type === 'laptop'))) continue;
      return { x, z, y: 1.27 + (near.length ? 0.07 : 0), ry: b.r * Math.PI / 2 + 0.5, pose: 'sleep', wait: 40 + Math.random() * 60, perch: 1 };
    }
    return null;
  },
  beside() { const i = Nav.near(Char.x + Math.sin(Char.ry + 1.2) * 1.1, Char.z + Math.cos(Char.ry + 1.2) * 1.1, i => { const [x, z] = Nav.pos(i); return Math.hypot(x - Char.x, z - Char.z) > 0.7; }); const [x, z] = Nav.pos(i); return { x, z, y: 0, look: Char }; },
  decide() {
    const r = Math.random(), sleepy = World.lk.night > 0.5 ? 0.45 : 0.2; let s = null;
    if (S.sleeping) { s = this.bedSpot(); if (s) s.wait = 1e9; } else if (r < sleepy) s = this.bedSpot(); else if (r < sleepy + (S.session ? 0.45 : 0.2)) s = { ...this.beside(), pose: Math.random() < 0.5 ? 'sit' : 'loaf', wait: 15 + Math.random() * 25 };
    if (!s) { const rug = S.room.items.find(i => i.type === 'rug'), free = [...Nav.g.keys()].filter(i => !Nav.g[i]); let [x, z] = Nav.pos(free[Math.random() * free.length | 0] ?? 0); if (rug && Math.random() < 0.35) { x = rug.x + Math.random() - 0.5; z = rug.z + Math.random() - 0.5; } s = { x, z, y: 0, pose: ['sit', 'loaf', 'sit', 'sleep'][Math.random() * 4 | 0], wait: 8 + Math.random() * 18 }; }
    this.go(s);
  },
  refresh() {                                     // furniture moved: get off it, or out from under it
    if (!this.p) return; this.endPlay();
    if (this.y > 0.05 || this.mode === 'hop' || Nav.g[Nav.cell(this.x, this.z)]) { const [x, z] = Nav.pos(Nav.near(this.x, this.z)); this.spot = null; this.hop({ x, z, y: 0 }, () => this.settle({ pose: 'sit', wait: 4 })); } else if (this.mode === 'walk' && this.spot) this.walk();
  },

  // ---- things you can do together ----
  meow(txt) { this.say = { s: txt || ['meow', 'mrrp?', 'mew', 'meeeow', 'mrow'][Math.random() * 5 | 0], t: performance.now() + 2200 }; this.mew = 45 + Math.random() * 80; Sound.meow(); },
  love(n = 4) { this.happy = 4; Sound.purr(); for (let i = 0; i < n; i++) setTimeout(() => UI.heart(), i * 260); },
  pet() {
    this.endPlay(); if (this.mode !== 'stay') this.settle({ pose: 'sit' }); this.y = this.y > 0.6 ? this.y : 0; this.wait = Math.max(this.wait, 9);
    if (S.session || S.sleeping || this.y > 0.05 || World.decor) return this.love();
    if (this.pose === 'sleep') this.pose = 'loaf';
    Char.goPet(this, () => { if (Math.hypot(this.x - Char.x, this.z - Char.z) < 1.8) this.love(5); });
  },
  treat() {
    this.endPlay(); const g = new Build().box(0.22, 0.1, 0.1, 0, 0, 0, '#f08a4a').box(0.08, 0.14, 0.05, -0.15, -0.02, 0, '#f08a4a').box(0.03, 0.03, 0.11, 0.07, 0.05, 0, '#222').done(); World.scene.add(g);
    const i = Nav.near(this.x + Math.sin(this.ry) * 1.3, this.z + Math.cos(this.ry) * 1.3, i => { const [x, z] = Nav.pos(i); return Math.hypot(x - this.x, z - this.z) > 0.7; }), [x, z] = Nav.pos(i); g.position.set(x, 0.06, z); this.toy = { g, kind: 'treat', x, z };
    const p = Nav.path(this.x, this.z, x, z), q = p[p.length - 2] || [this.x, this.z], a = Math.atan2(x - q[0], z - q[1]);
    this.go({ x: x - Math.sin(a) * 0.45, z: z - Math.cos(a) * 0.45, y: 0, ry: a, pose: 'eat', wait: 4, then: () => setTimeout(() => { if (this.toy && this.toy.g === g) { this.endPlay(); this.pose = 'sit'; this.love(3); this.meow('mlem'); } }, 2400) }, 2.6);
  },
  play() {
    this.endPlay(); const g = new Build().ball(0.15, 0, 0.15, 0, '#e5484d').box(0.31, 0.04, 0.06, 0, 0.13, 0, '#ffb3b6').done(); World.scene.add(g); g.position.set(this.x, 0, this.z); this.toy = { g, kind: 'ball', x: this.x, z: this.z }; this.rounds = 6; this.throwBall();
  },
  throwBall() {
    const T = this.toy; if (!T) return; if (this.rounds-- <= 0) { this.endPlay(); this.settle({ pose: 'loaf', wait: 14 }); this.love(3); return; }
    const c = [...Nav.g.keys()].filter(i => { if (Nav.g[i]) return false; const [x, z] = Nav.pos(i), d = Math.hypot(x - this.x, z - this.z); return d > 1.6 && d < 4.5; }), [x, z] = c.length ? Nav.pos(c[Math.random() * c.length | 0]) : [0, 0];
    T.x = x; T.z = z; Sound.blip(); this.go({ x, z, y: 0, pose: 'pounce', wait: 3, then: () => setTimeout(() => this.toy === T && this.throwBall(), 550) }, 3.6);
  },
  endPlay() { if (!this.toy) return; World.scene.remove(this.toy.g); this.toy.g.traverse(m => m.geometry && m.geometry.dispose()); this.toy = null; this.rounds = 0; },
  come() { this.endPlay(); if (S.sleeping) return this.meow('zz...mrp'); const s = this.beside(); this.meow('mrrp!'); this.go({ ...s, pose: 'sit', wait: 14 }, 2.6); },

  update(dt, t) {
    if (!!S.sleeping !== this.slept) { this.slept = !!S.sleeping; this.endPlay(); this.wait = this.slept ? 1.5 : 3; }
    const turn = (a, k = 10) => { const d = Math.atan2(Math.sin(a - this.ry), Math.cos(a - this.ry)); this.ry += d * (1 - Math.exp(-k * dt)); };
    if (UI.catOpen && this.mode === 'walk' && !this.toy) this.settle({ pose: 'sit', wait: 5, ry: World.theta });      // hold still while the menu is open
    if (this.mode === 'hop') {
      const h = this.h; h.t = Math.min(1, h.t + dt / 0.45); const k = h.t; this.x = h.a.x + (h.b.x - h.a.x) * k; this.z = h.a.z + (h.b.z - h.a.z) * k; this.y = h.a.y + (h.b.y - h.a.y) * k + Math.sin(Math.PI * k) * 0.55;
      if (Math.hypot(h.b.x - h.a.x, h.b.z - h.a.z) > 0.1) turn(Math.atan2(h.b.x - h.a.x, h.b.z - h.a.z)); if (k === 1) { this.y = h.b.y; h.then(); }
    } else if (this.mode === 'walk') {
      const n = this.path[0];
      if (n) { const dx = n[0] - this.x, dz = n[1] - this.z, d = Math.hypot(dx, dz), s = this.speed * dt; if (d <= s) { this.x = n[0]; this.z = n[1]; this.path.shift(); } else { this.x += dx / d * s; this.z += dz / d * s; turn(Math.atan2(dx, dz)); } }
      else if (this.spot.perch) { const s = this.spot; this.hop(s, () => this.settle(s)); } else this.settle(this.spot);
    } else {
      const s = this.spot; if (s && s.look) turn(Math.atan2(s.look.x - this.x, s.look.z - this.z), 5); else if (s && s.ry != null) turn(s.ry, 5);
      if (!this.toy && !World.decor && !UI.catOpen && (this.wait -= dt) < 0) this.decide();
    }
    if (this.toy && this.toy.kind === 'ball') { const g = this.toy.g, d = Math.hypot(this.toy.x - g.position.x, this.toy.z - g.position.z); g.position.x = damp(g.position.x, this.toy.x, 4, dt); g.position.z = damp(g.position.z, this.toy.z, 4, dt); g.position.y = REDUCED ? 0 : Math.abs(Math.sin(t * 9)) * Math.min(0.5, d * 0.4); g.rotation.y += d * dt * 6; }
    if (S.cat.meow && !UI.ringing && !S.sleeping && this.pose !== 'sleep' && !$('#enter') && (this.mew -= dt) < 0) this.meow();
    this.animate(dt, t);
  },
  animate(dt, t) {
    const w = Math.sin(t * this.speed * 6.5), b = Math.sin(t * 2.2), sw = Math.sin(t * 1.6), P = this.pose;
    //        body height, chest lift, head height / forward / nod / tilt, front + back leg height, tail lift + curl
    const A = { by: 0.3, bp: 0, hy: 0.64, hz: 0.5, hx: 0, hr: 0, fh: 0.34, fz: 0.3, bh: 0.34, bz: -0.3, tx: 0.75, tc: 0.12, tw: sw * 0.15, ty: 0.5, bo: 0 };
    if (P === 'walk') { A.bo = Math.abs(w) * 0.03; }
    if (P === 'sit') Object.assign(A, { by: 0.13, bp: 0.72, hy: 0.98 + b * 0.008, hz: 0.24, fh: 0.5, fz: 0.2, bh: 0.16, bz: -0.16, tx: -0.05, tc: 0, tw: 0.45 + sw * 0.18, ty: 0.14, hr: this.happy > 0 ? 0.2 : 0 });
    if (P === 'loaf') Object.assign(A, { by: 0.06 + b * 0.006, hy: 0.46 + b * 0.01, hz: 0.46, fh: 0.08, fz: 0.36, bh: 0.1, tx: 0, tc: 0, tw: 0.6 + sw * 0.06, ty: 0.14 });
    if (P === 'sleep') Object.assign(A, { by: 0.05 + b * 0.014, hy: 0.28 + b * 0.008, hz: 0.48, hr: 0.22, hx: 0.12, fh: 0.08, fz: 0.4, bh: 0.1, tx: 0, tc: 0, tw: 0.75, ty: 0.13 });
    if (P === 'eat') Object.assign(A, { bp: -0.22, hy: 0.34 + Math.sin(t * 11) * 0.03, hz: 0.56, hx: 0.5, fh: 0.2, tx: 0.9 });
    if (P === 'pounce') Object.assign(A, { bp: -0.3, hy: 0.4, hz: 0.55, fh: 0.14, fz: 0.42, tx: 0.9, tw: Math.sin(t * 12) * 0.4 });
    const c = this.cur, p = this.p; for (const k in A) c[k] = damp(c[k] ?? A[k], A[k], k === 'tw' ? 6 : 13, dt);
    p.root.position.set(this.x, this.y + c.bo, this.z); p.root.rotation.y = this.ry; p.body.position.y = c.by; p.body.rotation.x = -c.bp;
    const tall = (g, h, z) => { g.position.y = h; g.position.z = z; g.scale.y = Math.max(0.1, h / 0.34); };
    p.fl.forEach((g, i) => { tall(g, c.fh, c.fz); g.rotation.x = P === 'walk' ? (i ? w : -w) * 0.55 : 0; }); p.bl.forEach((g, i) => { tall(g, c.bh, c.bz); g.rotation.x = P === 'walk' ? (i ? -w : w) * 0.55 : 0; });
    p.head.position.set(0, c.hy, c.hz); p.head.rotation.set(c.hx, 0, c.hr); p.tail[0].position.y = c.ty; p.tail.forEach((g, i) => g.rotation.set(i ? c.tc : c.tx, c.tw, 0));
    this.happy = Math.max(0, this.happy - dt); this.blink -= dt; if (this.blink < -0.14) this.blink = 2 + Math.random() * 5;
    const e = P === 'sleep' || this.happy > 0 || this.blink < 0 ? 0.15 : 1; p.eyes.forEach(g => g.scale.y = e);
  },
  top() { return V3(this.x, this.y + (this.pose === 'sit' ? 1.5 : this.pose === 'sleep' || this.pose === 'loaf' ? 0.95 : 1.2), this.z); },
};
window.Cat = Cat;
