// Saved data + the rules for tasks, mood, alarms and sleep. No drawing in here.
const SAVE_KEY = 'moodroom.v1';
const uid = () => Math.random().toString(36).slice(2, 9);
const pad = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hhmm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// task category -> which station the character uses (see `st` in items.js)
const CATS = {
  work:    { name: 'work',     icon: 'monitor',  at: 'desk' },
  study:   { name: 'study',    icon: 'book',     at: 'desk' },
  workout: { name: 'workout',  icon: 'dumbbell', at: 'mat' },
  tidy:    { name: 'chores',   icon: 'broom',    at: 'shelf' },
  create:  { name: 'creative', icon: 'note',     at: 'drawers' },
  care:    { name: 'self care', icon: 'heart',   at: 'bed' },
};

function freshState() {
  return {
    v: 1, rev: 2, seen: false, mood: 0, ledger: [],
    char: { name: '', skin: '#c98d62', hair: '#1c1618', hairStyle: 'fringe', topStyle: 'tee', top: '#ffffff',
            botStyle: 'baggy', bottom: '#202027', shoes: '#e9e4d8', hat: 'none', hatColor: '#1d1c22', glasses: true, chain: true },
    cat: { name: 'Pluto', meow: true },
    tasks: [
      { id: uid(), text: 'one good focus block', cat: 'work', rep: 'once', days: [], mins: 25, done: {} },
      { id: uid(), text: 'move around a bit', cat: 'workout', rep: 'daily', days: [], mins: 10, done: {} },
      { id: uid(), text: 'put the clothes away', cat: 'tidy', rep: 'once', days: [], mins: 0, done: {} },
    ],
    alarms: [
      { id: uid(), kind: 'clock', time: '08:00', days: [1, 2, 3, 4, 5], label: 'wake up', sound: 'bells', on: false },
      { id: uid(), kind: 'every', every: 45, from: '09:00', to: '22:00', days: [], label: 'stand up + drink water', sound: 'chirp', on: false, next: 0 },
    ],
    sleep: [], sleepPaid: {}, sleeping: null, session: null, snoozes: [], lastTick: Date.now(),
    room: { wall: '#efe8d6', floor: '#7a5a45', ceil: true, items: defaultItems() },
    loc: null, weather: 'live', lastWeather: null,
    set: { vol: 0.6, px: 3, tags: 'icons' },
  };
}

let S;
function normalise(d) {               // fill anything missing so older saves keep loading
  if (!d || typeof d !== 'object' || d.v !== 1 || !Array.isArray(d.tasks)) throw new Error('not a mood room save');
  const f = freshState(), out = { ...f, ...d };
  for (const k of ['char', 'cat', 'room', 'set']) out[k] = { ...f[k], ...(d[k] || {}) };
  for (const k of ['ledger', 'alarms', 'sleep', 'snoozes']) if (!Array.isArray(out[k])) out[k] = f[k];
  if (!d.rev) { out.char = { ...f.char, name: out.char.name }; out.rev = 2; }       // older saves switch to the new default look once
  const col = (o, k, fb) => { if (!/^#[0-9a-f]{6}$/i.test(o[k])) o[k] = fb; };
  for (const k of ['skin', 'hair', 'top', 'bottom', 'shoes', 'hatColor']) col(out.char, k, f.char[k]);
  col(out.room, 'wall', f.room.wall); col(out.room, 'floor', f.room.floor);
  out.mood = +out.mood || 0;
  out.tasks = out.tasks.filter(t => t && t.id && CATS[t.cat]).map(t => ({ rep: 'once', days: [], mins: 0, ...t, text: String(t.text || ''), done: t.done || {} }));
  let items = Array.isArray(out.room.items) ? out.room.items.filter(i => i && ITEMS[i.type]) : [];
  for (const n of f.room.items) if (ITEMS[n.type].ess && !items.some(i => i.type === n.type)) items.push(n);
  out.room.items = items;
  return out;
}
function load() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); S = raw ? normalise(JSON.parse(raw)) : freshState(); }
  catch (e) {
    console.warn('save could not be read, keeping a copy', e);
    try { if (raw) localStorage.setItem(SAVE_KEY + '.broken', raw); } catch (_) {}
    S = freshState();
  }
}
let saveFailed = false;
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); saveFailed = false; }
  catch (e) { if (!saveFailed && window.UI) UI.toast('could not save! export a backup from the door'); saveFailed = true; }
}

// ---- tasks ----
const Tasks = {
  get: id => S.tasks.find(t => t.id === id),
  dueOn(t, d) { return t.rep === 'daily' || (t.rep === 'days' && t.days.includes(d.getDay())); },
  isDone(t, d = new Date()) { return t.rep === 'once' ? Object.keys(t.done).length > 0 : !!t.done[dayKey(d)]; },
  today() {
    const now = new Date(), k = dayKey(now);
    return S.tasks.filter(t => t.rep === 'once' ? (!Tasks.isDone(t) || t.done[k]) : Tasks.dueOn(t, now));
  },
  streak(t) {
    if (t.rep === 'once') return 0;
    let n = 0; const d = new Date(); d.setHours(12, 0, 0, 0);
    for (let i = 0; i < 1000; i++) {
      if (Tasks.dueOn(t, d)) { if (t.done[dayKey(d)]) n++; else if (i > 0) break; }
      d.setDate(d.getDate() - 1);
    }
    return n;
  },
  complete(t, mins = 0) {
    if (Tasks.isDone(t)) return 0;
    const k = dayKey();
    t.done[k] = { t: Date.now(), amt: 0 };
    const amt = 10 + Math.min(10, Math.floor(mins / 5)) + Math.min(5, Math.max(0, Tasks.streak(t) - 1));
    t.done[k].amt = amt;
    addMood(amt, t.text, t.id + k);
    return amt;
  },
  undo(t) {
    const k = t.rep === 'once' ? Object.keys(t.done)[0] : dayKey(), d = t.done[k];
    if (!d) return;
    delete t.done[k];
    S.mood = Math.max(0, S.mood - d.amt);
    S.ledger = S.ledger.filter(l => l.ref !== t.id + k);
  },
};
function addMood(amt, why, ref) {
  S.mood += amt;
  S.ledger.unshift({ t: Date.now(), why, amt, ref });
  S.ledger.length = Math.min(S.ledger.length, 60);
}

// ---- alarms ----
const Alarms = {
  at(str, base) { const [h, m] = str.split(':').map(Number), d = new Date(base); d.setHours(h, m, 0, 0); return d; },
  inWindow(a, d) {                     // windows may cross midnight, e.g. 22:00 to 02:00
    const n = hhmm(d);
    return a.from === a.to || (a.from < a.to ? n >= a.from && n <= a.to : n >= a.from || n <= a.to);
  },
  arm(a) { if (a.kind === 'every') a.next = Date.now() + a.every * 60000; },
  // Returns what should ring now. Rings up to 10 min late (laptop asleep), otherwise reports it as missed.
  check(now = Date.now()) {
    const due = [], last = Math.min(S.lastTick || now, now), LATE = 10 * 60000;
    for (const a of S.alarms) {
      if (!a.on) continue;
      if (a.kind === 'clock') {
        for (const off of [0, -1]) {
          const base = new Date(now); base.setDate(base.getDate() + off);
          const t = Alarms.at(a.time, base);
          if (a.days.length && !a.days.includes(t.getDay())) continue;
          if (t > last && t <= now) {
            due.push({ a, missed: now - t > LATE, t: +t });
            if (!a.days.length) a.on = false;         // a one-off alarm switches itself off
            break;
          }
        }
      } else {
        if (!a.next) Alarms.arm(a);
        if (now >= a.next) {
          const late = now - a.next > LATE;
          a.next = now + a.every * 60000;
          if (!late && Alarms.inWindow(a, new Date(now))) due.push({ a, t: now });
        }
      }
    }
    S.snoozes = S.snoozes.filter(s => {
      if (s.t > now) return true;
      due.push({ a: { label: s.label, sound: s.sound, kind: 'clock' }, t: s.t, missed: now - s.t > LATE });
      return false;
    });
    S.lastTick = now;
    return due;
  },
};

// ---- sleep ----
const Sleep = {
  add(bed, wake, q) {
    const e = { id: uid(), bed, wake, q };
    S.sleep.push(e); S.sleep.sort((a, b) => b.wake - a.wake);
    const k = dayKey(new Date(wake));
    if (!S.sleepPaid[k]) { S.sleepPaid[k] = 1; addMood(5, 'logged sleep', 'sleep' + k); }
    return e;
  },
  week() {
    return [...Array(7)].map((_, i) => {
      const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - 6 + i);
      const k = dayKey(d), es = S.sleep.filter(e => dayKey(new Date(e.wake)) === k);
      return { d, hrs: es.reduce((s, e) => s + (e.wake - e.bed) / 36e5, 0) };
    });
  },
};
