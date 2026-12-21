// Real sun position, sunrise/sunset, moon phase and weather -> colours and light for the room.
const Sky = {
  preview: null,                                       // hour 0-24 while peeking with the slider
  wx: { kind: 'clear', temp: null, cover: 0.2 },
  loc() {                                              // until a city is set, guess from the time zone only
    return S.loc || { lat: 42, lon: -new Date(new Date().getFullYear(), 0, 1).getTimezoneOffset() / 4, guess: true };
  },
  now() {
    const d = new Date();
    if (this.preview != null) d.setHours(Math.floor(this.preview), (this.preview % 1) * 60, 0, 0);
    return d;
  },
  alt(date, { lat, lon }) {
    const r = Math.PI / 180, d = date / 864e5 - 10957.5, M = r * (357.5291 + 0.98560028 * d);
    const L = M + r * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M)) + r * 282.9372, e = r * 23.4397;
    const dec = Math.asin(Math.sin(L) * Math.sin(e)), ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));
    const H = r * (280.16 + 360.9856235 * d + lon) - ra;
    return Math.asin(Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(H)) / r;
  },
  times(date = new Date()) {
    const k = dayKey(date) + JSON.stringify(this.loc());
    if (this._k === k) return this._t;
    const l = this.loc(), d = new Date(date); d.setHours(0, 0, 0, 0);
    const out = { rise: null, set: null }; let p = this.alt(d, l);
    for (let m = 4; m <= 1440; m += 4) {
      const t = new Date(+d + m * 60000), a = this.alt(t, l);
      if (p < -0.833 && a >= -0.833) out.rise = t;
      if (p >= -0.833 && a < -0.833) out.set = t;
      p = a;
    }
    this._k = k; return this._t = out;
  },
  moon: d => ((d / 864e5 - 10962.76) / 29.530588 % 1 + 1) % 1,   // 0 new, .5 full

  // [sun altitude, sky top, sky bottom, sun colour, sun strength, ambient colour, ambient strength]
  keys: [
    [-18, '#141433', '#2b2858', '#8fa2ff', 0.45, '#6a6fc0', 0.75],
    [-8,  '#2a2b63', '#7a5290', '#9aa0ff', 0.45, '#8078c4', 0.9],
    [-2,  '#4b4f96', '#f2879a', '#ff9a86', 0.8,  '#b48fc0', 1.15],
    [4,   '#7fa0d8', '#ffc08a', '#ffb070', 1.8,  '#e0bcc0', 1.4],
    [14,  '#7cc0ea', '#d9efe8', '#ffe6bd', 2.5,  '#d9e2ee', 1.7],
    [40,  '#5fb2ea', '#cdeef2', '#fff4dc', 2.8,  '#e2ecf5', 1.8],
  ],
  look() {
    const d = this.now(), a = this.alt(d, this.loc()), K = this.keys;
    let i = 0; while (i < K.length - 2 && a > K[i + 1][0]) i++;
    const A = K[i], B = K[i + 1], f = clamp((a - A[0]) / (B[0] - A[0]), 0, 1);
    const mix = n => new THREE.Color(A[n]).lerp(new THREE.Color(B[n]), f), num = n => A[n] + (B[n] - A[n]) * f;
    const o = { d, alt: a, top: mix(1), bot: mix(2), sun: mix(3), sunI: num(4), amb: mix(5), ambI: num(6), night: clamp((-a - 3) / 8, 0, 1) };
    const w = this.wx.kind, dull = { clear: 0, cloudy: 0.45, rain: 0.7, snow: 0.55, storm: 0.85, fog: 0.8 }[w] || 0;
    const grey = new THREE.Color(w === 'snow' || w === 'fog' ? '#c3cad6' : '#77839a').multiplyScalar(0.12 + 0.88 * (1 - o.night));
    o.top.lerp(grey, dull); o.bot.lerp(grey, dull * 0.8); o.sunI *= 1 - dull * 0.6; o.cover = Math.max(this.wx.cover, dull);
    const h = d.getHours() + d.getMinutes() / 60, t = this.times(d);
    const r = t.rise ? t.rise.getHours() + t.rise.getMinutes() / 60 : 6, s = t.set ? t.set.getHours() + t.set.getMinutes() / 60 : 18;
    o.day = a > -0.833;
    o.arc = o.day ? (h - r) / (((s - r) + 24) % 24 || 12) : ((h - s + 24) % 24) / (((r - s) + 24) % 24 || 12);
    return o;
  },
  kindOf(c) {
    if (c >= 95) return 'storm';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
    if (c >= 51) return 'rain';
    if (c === 45 || c === 48) return 'fog';
    return c >= 2 ? 'cloudy' : 'clear';
  },
  async refresh() {
    if (S.weather !== 'live') { this.wx = { kind: S.weather, temp: null, cover: S.weather === 'clear' ? 0.15 : 0.6 }; return; }
    if (!S.loc) { this.wx = { kind: 'clear', temp: null, cover: 0.25 }; return; }
    const loc = S.loc;
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code,cloud_cover`);
      if (!r.ok) throw new Error(r.status);
      const c = (await r.json()).current;
      if (S.loc !== loc || S.weather !== 'live') return;
      this.wx = { kind: this.kindOf(c.weather_code), temp: Math.round(c.temperature_2m), cover: c.cloud_cover / 100 };
      S.lastWeather = { ...this.wx, t: Date.now() }; save();
    } catch (e) {
      const l = S.lastWeather;                       // offline: reuse recent weather, else clear
      this.wx = l && Date.now() - l.t < 3 * 36e5 ? { ...l, stale: true } : { kind: 'clear', temp: null, cover: 0.25, stale: true };
    }
  },
  async findCity(q) {
    const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&name=' + encodeURIComponent(q));
    if (!r.ok) throw new Error(r.status);
    return ((await r.json()).results || []).map(c => ({ name: c.name, full: [c.name, c.admin1, c.country_code].filter(Boolean).join(', '),
      lat: Math.round(c.latitude * 100) / 100, lon: Math.round(c.longitude * 100) / 100 }));
  },
};
