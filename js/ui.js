// Panels (each one is an object in the room), tags, speech bubble, toasts and the decorate tools.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAYS = ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'], DAYN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clockStr = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const localDT = d => `${dayKey(d)}T${hhmm(d)}`;
const btn = (go, ic, label, cls = '', extra = '') => `<button type="button" class="ibtn ${cls}" data-do="${go}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${icon(ic)}</button>`;
const blankTask = () => ({ id: null, text: '', cat: 'work', rep: 'once', days: [], mins: 0 });
const PAL = ['#f2f0ea', '#2a2930', '#e5574c', '#f08a2c', '#ffd23f', '#3f9b62', '#4fb3b0', '#3f6fd8', '#8e7cc3', '#f2a2bd', '#8a6244', '#c9c7c4'];
const WALLS = ['#efe8d6', '#f3c9c4', '#bfd9c5', '#b9d3ea', '#d5c6ea', '#f3d58a', '#59607f', '#8f4f4a'], FLOORS = ['#7a5a45', '#a87f58', '#d1b48c', '#5b4a52', '#8b8f98', '#4d6b5c'];
const SKINS = ['#f6d3b8', '#e8b48f', '#c98d62', '#a86b45', '#7d4b30', '#543222'], HAIRS = ['#1c1618', '#2a1d1a', '#5a3524', '#96592f', '#d9a44f', '#e8dfd0', '#c8452f', '#f08db5', '#4f7fd8', '#54a37a'];

const UI = {
  open: null, draft: blankTask(), adraft: null, edit: false, history: [], tagEls: [], ringing: null, station: null, cities: null, cityMsg: '', thumbs: {},

  init() {
    const on = (ev, f) => document.addEventListener(ev, f);
    on('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; const [f, ...a] = b.dataset.do.split(':'); if (this.do[f]) { Sound.unlock(); Sound.blip(); this.do[f](...a, b); } });
    on('submit', e => { e.preventDefault(); const f = this.forms[e.target.dataset.form]; f && f(new FormData(e.target), e.target); });
    on('input', e => { const f = e.target.dataset.in; if (f) this.inputs[f](e.target.value, e.target); });
    on('change', e => { const f = e.target.dataset.ch; if (f) this.inputs[f](e.target.value, e.target); });
    on('keydown', e => {
      if (e.key === 'Escape') { if (this.ringing) this.do.dismiss(); else if (this.catOpen) this.catOpen = 0; else if (this.open) this.close(); return; }
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (World.decor) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); this.do.undo(); return; }
        if (World.sel) { const k = e.key.toLowerCase(); if (k === 'r') this.do.rot(); if (k === 'delete' || k === 'backspace') this.do.stash(); if (k.startsWith('arrow')) { e.preventDefault(); this.nudge(k); } return; }
      }
      if (e.key === 'ArrowLeft' || e.key === 'q') this.do.turn('-1'); if (e.key === 'ArrowRight' || e.key === 'e') this.do.turn('1'); if (e.key === 't') this.do.tags();
    });
    this.buildTags();
  },

  // ---- clicking the room ----
  canClick(h) { return !!(h.arch || h.me || h.cat || (h.id && (ITEMS[(World.byId(h.id) || {}).type] || {}).act)); },
  click(h) {
    if (h.cat) return this.catMenu(); this.catOpen = 0;
    if (h.me) return this.chat();
    if (h.arch) return this.arch(h.arch);
    const t = World.byId(h.id), D = t && ITEMS[t.type]; if (!D || !D.act) return; Sound.blip();
    if (D.act === 'toggle') { t.on = !t.on; World.sync(t); World.applySky(); save(); return; }
    if (D.act === 'station') this.station = D.cat;
    World.faceItem(t); World.focus(t, D.act === 'decor' ? 1 : D.act === 'mirror' ? 2.1 : 1.45); this.show(D.act);
  },
  arch(a) { Sound.blip(); if (a === 'switch') { S.room.ceil = !S.room.ceil; World.buildRoom(); World.applySky(); save(); } else this.show(a); },
  chat() {
    const n = Tasks.today().filter(t => !Tasks.isDone(t)).length, nm = S.char.name;
    if (S.sleeping) return this.say('zzz...'); if (S.session) return this.say('shh, in the zone');
    this.say([nm ? `hi, i'm ${nm}!` : 'give me a name in the mirror?', n ? `${n} thing${n > 1 ? 's' : ''} left on the notepad` : 'notepad is all clear!', `jar says ${S.mood} mood`, 'i like it in here'][Math.random() * 4 | 0]);
  },
  say(s) { this.saying = { s, t: performance.now() + 3200 }; },
  hover(h) { this.hov = h; },

  // ---- tags floating over things: little icons, full names, or hidden ----
  tagMode() { $('#tags').className = S.set.tags; $('#b-tags').setAttribute('aria-pressed', S.set.tags !== 'off'); },
  buildTags() {
    const box = $('#tags'); box.innerHTML = '';
    const mk = (tag, ic, fn, key, data) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tag'; b.setAttribute('aria-label', tag); b.innerHTML = icon(ic) + `<span>${esc(tag)}</span>`; b.onclick = () => { Sound.unlock(); fn(); }; box.append(b); return { b, key, ...data }; };
    this.tagEls = S.room.items.filter(t => ITEMS[t.type].tag).map(t => mk(ITEMS[t.type].tag, ITEMS[t.type].icon, () => this.click({ id: t.id }), t.id, { t }))
      .concat(World.archTags.map(a => mk(a.tag, a.icon, () => this.arch(a.type), a.type, { a })), mk(S.cat.name, 'paw', () => this.catMenu(true), 'cat', { c: 1 }));
  },
  frame() {
    const hide = this.open || World.decor, placed = [];
    for (const g of this.tagEls) {
      const hov = this.hov && (this.hov.id === g.key || this.hov.arch === g.key || (g.c && this.hov.cat));
      const quiet = g.c ? false : g.t ? ITEMS[g.t.type].act === 'toggle' || g.t.type === 'rack' : g.a.type === 'switch';
      let show = !hide && (hov || (S.set.tags !== 'off' && !quiet)), p;
      if (show) {
        if (g.c) { if (this.catOpen || Cat.say) show = false; p = Cat.top(); }
        else if (g.t) { const G = World.groups.get(g.t.id), D = ITEMS[g.t.type]; if (!G || (g.t.wall != null && !World.walls[g.t.wall].visible)) show = false; else { p = G.getWorldPosition(V3(0, 0, 0)); p.y += (D.layer === 'wall' ? D.h / 2 : g.t.type === 'desk' ? 2.9 : D.h) + 0.15; } }
        else { if (!World.walls[g.a.wall].visible) show = false; p = g.a.pos.clone(); }
      }
      g.b.hidden = !show; if (!show) continue; g.b.classList.toggle('full', !!hov);
      let [x, y] = World.toScreen(p); const w = g.b.offsetWidth, h = g.b.offsetHeight; x = clamp(x, w / 2 + 6, innerWidth - w / 2 - 6); y = clamp(y, h + 6, innerHeight - 70);
      for (let i = 0; i < 6; i++) { const q = placed.find(r => Math.abs(r.x - x) < (r.w + w) / 2 + 3 && Math.abs(r.y - y) < h + 2); if (!q) break; y = q.y - h - 3; }
      placed.push({ x, y, w }); g.b.style.transform = `translate(${Math.round(x - w / 2)}px,${Math.round(y - h)}px)`;
    }
    this.bubble(); this.catFrame(); this.placeTools();
  },

  // ---- Pluto ----
  catMenu(focus) { Sound.unlock(); if (!this.catOpen && !S.sleeping) Cat.meow(); Cat.say = null; this.catOpen = performance.now() + 9000; this.catFrame(); if (focus) $('#catbub button').focus(); },
  catFrame() {
    const el = $('#catbub'), now = performance.now(); if (this.catOpen && (el.contains(document.activeElement) || el.matches(':hover'))) this.catOpen = Math.max(this.catOpen, now + 2500);
    if (now > this.catOpen || this.open || World.decor) this.catOpen = 0; if (Cat.say && now > Cat.say.t) Cat.say = null;
    const key = this.catOpen ? 'menu' : Cat.say ? Cat.say.s : ''; el.hidden = !key || (this.open && innerWidth < 760); if (el.hidden) { this.ck = ''; return; }
    if (this.ck !== key) { this.ck = key; el.className = this.catOpen ? 'menu' : ''; el.innerHTML = this.catOpen ? `<b>${esc(S.cat.name)}</b><div class="row">${[['petcat', 'heart', 'pet'], ['treatcat', 'fish', 'treat'], ['playcat', 'ball', 'play'], ['herecat', 'paw', 'come here']].map(([d, i, n]) => `<button type="button" class="cat" data-do="${d}">${icon(i)}<span>${n}</span></button>`).join('')}</div>` : `<span>${esc(key)}</span>`; }
    const [x, y] = World.toScreen(Cat.top()), w = el.offsetWidth, h = el.offsetHeight; el.style.transform = `translate(${Math.round(clamp(x - w / 2, 8, innerWidth - (this.open ? 430 : 0) - w - 8))}px,${Math.round(clamp(y - h - 12, 8, innerHeight - h - 70))}px)`;
  },
  heart() { const [x, y] = World.toScreen(Cat.top()), e = document.createElement('i'); e.className = 'love'; e.innerHTML = icon('heart'); e.style.left = x - 12 + (Math.random() - 0.5) * 50 + 'px'; e.style.top = y - 10 + 'px'; document.body.append(e); setTimeout(() => e.remove(), 1300); },

  // ---- speech bubble: session timer, sleep, small talk ----
  bubble() {
    const el = $('#bubble'), s = S.session, now = Date.now(); let key = '', html = '';
    if (this.saying && performance.now() > this.saying.t) this.saying = null;
    if (s) {
      const t = Tasks.get(s.taskId), over = s.mins && now >= s.start + s.mins * 60000; key = 's' + s.start + over;
      html = `<b>${icon(CATS[s.cat].icon)}<span>${esc(t ? t.text : CATS[s.cat].name)}</span></b><output id="timer"></output><div class="row"><button class="pill go" data-do="finish">${over ? "time's up! done" : 'done'}</button><button class="pill" data-do="stop">stop</button></div>`;
    } else if (S.sleeping) { key = 'z'; html = `<b>${icon('moon')}<span>asleep since ${clockStr(new Date(S.sleeping))}</span></b><div class="row"><button class="pill go" data-do="wake">good morning</button></div>`; }
    if (this.saying) { key = 'say' + this.saying.s; html = `<span>${esc(this.saying.s)}</span>`; }
    const hide = !key || (World.decor && !s) || (this.open && innerWidth < 760); el.hidden = hide; if (hide) { this.bk = ''; return; }
    if (this.bk !== key) { el.innerHTML = html; this.bk = key; }
    const tm = $('#timer'); if (tm && s) { const e = (now - s.start) / 1000, r = s.mins ? s.mins * 60 - e : e, a = Math.abs(r); const tx = `${r < 0 ? '+' : ''}${a >= 3600 ? Math.floor(a / 3600) + ':' : ''}${pad(Math.floor(a / 60) % 60)}:${pad(Math.floor(a % 60))}`; if (tm.textContent !== tx) tm.textContent = tx; }
    const [x, y] = World.toScreen(Char.top()), w = el.offsetWidth, h = el.offsetHeight, right = this.open && innerWidth >= 760 ? 430 : 0;
    el.style.transform = `translate(${Math.round(clamp(x - w / 2, 8, innerWidth - right - w - 8))}px,${Math.round(clamp(y - h - 14, 8, innerHeight - h - 70))}px)`;
  },
  toast(msg, undo) {
    const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = `<span>${esc(msg)}</span>`;
    if (undo) { const b = document.createElement('button'); b.className = 'pill'; b.textContent = 'undo'; b.onclick = () => { undo(); el.remove(); }; el.append(b); }
    $('#toasts').append(el); setTimeout(() => el.remove(), undo ? 7000 : 3200);
  },
  reward(n) { if (!n) return; Sound.yay(); Char.cheer = 1.8; this.toast(`+${n} mood in the jar`); World.syncType('jar'); },

  // ---- panels ----
  show(name) {
    this.back = this.back || (this.open ? this.back : document.activeElement); this.open = name; World.decor = name === 'decor';
    if (name === 'decor') { World.unfocus(); this.makeThumbs(); } else World.select(null);
    if (name === 'window') World.unfocus();
    this.render(); const p = $('#panel'); p.hidden = false; p.scrollTop = 0; this.shiftView(); p.focus({ preventScroll: true });
  },
  shiftView() { World.shiftTo = !this.open ? [0, 0] : innerWidth >= 760 ? [205, 0] : [0, -innerHeight * 0.26]; },
  close() {
    if (!this.open) return; this.open = null; World.decor = false; World.select(null); $('#panel').hidden = true; World.unfocus(); this.shiftView(); this.draft = blankTask(); this.adraft = null; this.history = [];
    if (Sky.preview != null) { Sky.preview = null; World.applySky(); } this.buildTags(); if (this.back && this.back.focus && this.back.isConnected) this.back.focus({ preventScroll: true }); this.back = null;
  },
  render() {
    if (!this.open) return; const p = $('#panel'), a = document.activeElement, keep = p.contains(a) && (a.id ? '#' + a.id : a.dataset.do ? `[data-do="${a.dataset.do}"]` : null), st = p.scrollTop;
    const [title, html] = this.views[this.open].call(this); p.className = 'p-' + this.open; p.setAttribute('aria-label', title);
    p.innerHTML = `<header><h2>${esc(title)}</h2>${btn('close', 'x', 'close', 'x')}</header><div class="in">${html}</div>`; p.scrollTop = st;
    if (keep) { const e = p.querySelector(keep); e && e.focus({ preventScroll: true }); }
  },
  days(sel, go) { return `<div class="days" role="group" aria-label="days">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="day" aria-label="${DAYN[d]}" aria-pressed="${sel.includes(d)}" data-do="${go}:${d}">${DAYS[d]}</button>`).join('')}</div>`; },
  taskRow(t) {
    const d = Tasks.isDone(t), st = Tasks.streak(t), C = CATS[t.cat], bits = [C.name, t.mins ? t.mins + ' min' : '', t.rep === 'daily' ? 'every day' : t.rep === 'days' ? t.days.map(x => DAYS[x]).join(' ') : '', st > 1 ? st + ' in a row!' : ''].filter(Boolean);
    return `<li class="${d ? 'done' : ''}"><button type="button" class="tick" role="checkbox" aria-checked="${d}" aria-label="${esc(t.text)}" data-do="tick:${t.id}">${d ? icon('check') : ''}</button>
      <div class="tx"><span>${esc(t.text)}</span><small>${icon(C.icon)} ${esc(bits.join(' · '))}</small></div>
      ${d ? '' : btn('start:' + t.id, 'play', 'start: ' + t.text, 'go')}${btn('edit:' + t.id, 'pencil', 'edit ' + t.text)}${btn('del:' + t.id, 'trash', 'delete ' + t.text)}</li>`;
  },

  views: {
    notes() {
      const D = this.draft, L = Tasks.today(), open = L.filter(t => !Tasks.isDone(t)), done = L.filter(t => Tasks.isDone(t)), later = S.tasks.filter(t => t.rep === 'days' && !L.includes(t)), ul = a => `<ul class="tasks">${a.map(t => this.taskRow(t)).join('')}</ul>`;
      return [new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' }), `
        <form data-form="task" class="add"><input id="t-text" name="text" data-in="dtext" maxlength="120" autocomplete="off" aria-label="task" placeholder="${D.id ? 'rename it...' : 'write something down...'}" value="${esc(D.text)}">
          <div class="cats" role="group" aria-label="kind">${Object.entries(CATS).map(([k, c]) => `<button type="button" class="cat" aria-pressed="${D.cat === k}" data-do="cat:${k}">${icon(c.icon)}<span>${c.name}</span></button>`).join('')}</div>
          <div class="row"><select id="t-rep" data-ch="drep" aria-label="repeat">${[['once', 'just once'], ['daily', 'every day'], ['days', 'some days']].map(([v, n]) => `<option value="${v}" ${D.rep === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <select id="t-min" data-ch="dmin" aria-label="timer">${[...new Set([0, 5, 10, 15, 25, 45, 60, 90, D.mins])].sort((a, b) => a - b).map(m => `<option value="${m}" ${D.mins === m ? 'selected' : ''}>${m ? m + ' min' : 'no timer'}</option>`).join('')}</select>
          <button class="pill go">${D.id ? 'save' : 'add'}</button>${D.id ? '<button type="button" class="pill" data-do="canceledit">cancel</button>' : ''}</div>${D.rep === 'days' ? this.days(D.days, 'dday') : ''}</form>
        ${open.length ? ul(open) : `<p class="empty">${L.length ? 'all done. go lie on the rug.' : 'blank page. write the first thing above.'}</p>`}
        ${done.length ? `<h3>crossed off (${done.length})</h3>${ul(done)}` : ''}${later.length ? `<h3>other days</h3>${ul(later)}` : ''}`];
    },
    station() {
      const c = this.station, set = c === 'work' ? ['work', 'study'] : [c], L = Tasks.today().filter(t => set.includes(t.cat) && !Tasks.isDone(t));
      return [{ work: 'sit down to...', workout: 'on the mat', tidy: 'tidy up time', create: 'make something' }[c] || CATS[c].name, `
        ${L.length ? `<ul class="tasks">${L.map(t => this.taskRow(t)).join('')}</ul>` : '<p class="empty">nothing on the notepad for this spot.</p>'}
        <h3>or just start</h3>${set.map(k => `<div class="row free">${icon(CATS[k].icon)}<span>${CATS[k].name}</span>${[0, 10, 25, 45].map(m => `<button class="pill" data-do="free:${k}:${m}" aria-label="${CATS[k].name} ${m ? m + ' minutes' : 'no timer'}">${m ? m + 'm' : 'open'}</button>`).join('')}</div>`).join('')}
        <p class="hint">free sessions earn 1 mood per 5 minutes, up to 10.</p><button class="pill" data-do="show:notes">open the notepad</button>`];
    },
    alarms() {
      const A = this.adraft, opt = (o, v) => o.map(([a, n]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${n}</option>`).join('');
      const list = S.alarms.map(a => `<li class="${a.on ? '' : 'off'}"><div class="tx"><span class="big">${a.kind === 'clock' ? esc(clockStr(Alarms.at(a.time, new Date()))) : 'every ' + a.every + ' min'}</span><small>${esc([a.label, a.kind === 'clock' ? (a.days.length ? (a.days.length === 7 ? 'every day' : a.days.map(d => DAYS[d]).join(' ')) : 'one time') : a.from === a.to ? 'all day' : `${a.from} to ${a.to}`, a.kind === 'every' && a.on && a.next ? 'next ' + clockStr(new Date(a.next)) : ''].filter(Boolean).join(' · '))}</small></div>
        <button type="button" class="sw" role="switch" aria-checked="${a.on}" aria-label="${esc(a.label || 'alarm')}" data-do="aon:${a.id}"><i></i></button>${btn('aedit:' + a.id, 'pencil', 'edit alarm')}${btn('adel:' + a.id, 'trash', 'delete alarm')}</li>`).join('');
      const form = A ? `<form data-form="alarm" class="add"><div class="row">${[['clock', 'at a time'], ['every', 'every so often']].map(([k, n]) => `<button type="button" class="pill" aria-pressed="${A.kind === k}" data-do="akind:${k}">${n}</button>`).join('')}</div>
          ${A.kind === 'clock' ? `<label>ring at <input id="a-time" type="time" required data-in="atime" value="${A.time}"></label>${this.days(A.days, 'aday')}<p class="hint">no days picked = rings once</p>`
          : `<label>every <input id="a-every" type="number" min="1" max="720" required data-in="aevery" value="${A.every}"> minutes</label><div class="row"><label>from <input id="a-from" type="time" required data-in="afrom" value="${A.from}"></label><label>to <input id="a-to" type="time" required data-in="ato" value="${A.to}"></label></div>`}
          <label>note <input id="a-label" data-in="alabel" maxlength="60" value="${esc(A.label)}" placeholder="drink water"></label>
          <div class="row"><label>sound <select id="a-sound" data-ch="asound">${opt([['bells', 'twin bells'], ['chirp', 'bird chirp'], ['musicbox', 'music box'], ['beep', 'boring beep']], A.sound)}</select></label><button type="button" class="pill" data-do="atest">hear it</button></div>
          <div class="row"><button class="pill go">set it</button><button type="button" class="pill" data-do="acancel">never mind</button></div></form>` : '<button class="pill go wide" data-do="anew">+ new alarm</button>';
      return ['alarm clock', `<div class="face">${esc(clockStr(new Date()))}</div>${form}<ul class="tasks">${list}</ul><p class="hint">keep this tab open (in the background is fine) and your speakers on.</p>`];
    },
    sleep() {
      const W = Sleep.week(), n = W.filter(w => w.hrs), avg = n.length ? n.reduce((s, w) => s + w.hrs, 0) / n.length : 0, hm = h => `${Math.floor(h + 1e-6)}h ${pad(Math.round((h % 1) * 60) % 60)}`;
      const y = new Date(); y.setDate(y.getDate() - 1); y.setHours(23, 30, 0, 0); const m = new Date(); m.setHours(7, 30, 0, 0); if (m > new Date()) m.setTime(Math.floor(Date.now() / 6e4) * 6e4);
      return ['sleep diary', `
        ${S.sleeping ? `<p class="lead">asleep since ${clockStr(new Date(S.sleeping))}.</p><button class="pill go wide" data-do="wake">good morning</button>` : `<button class="pill go wide" data-do="bed">${icon('moon')} going to sleep now</button>`}
        <div class="week" role="img" aria-label="hours slept, last seven days: ${W.map(w => DAYS[w.d.getDay()] + ' ' + w.hrs.toFixed(1)).join(', ')}">${W.map(w => `<div><em>${w.hrs ? w.hrs.toFixed(1) : ''}</em><i style="height:${Math.min(100, w.hrs / 12 * 100)}%"></i><b>${DAYS[w.d.getDay()]}</b></div>`).join('')}</div>
        <p class="lead">${n.length ? `about ${hm(avg)} a night this week` : 'no nights written down yet'}</p>
        <form data-form="sleep" class="add"><h3>write in a night</h3><label>fell asleep <input id="s-bed" name="bed" type="datetime-local" required value="${localDT(y)}"></label><label>woke up <input id="s-wake" name="wake" type="datetime-local" required value="${localDT(m)}"></label>
          <fieldset class="faces"><legend>how was it?</legend>${[1, 2, 3, 4, 5].map(q => `<label title="${q} of 5"><input type="radio" name="q" value="${q}" ${q === 3 ? 'checked' : ''} aria-label="${q} of 5">${icon('f' + q)}</label>`).join('')}</fieldset><button class="pill go">write it down</button><p class="err" id="s-err" role="alert"></p></form>
        <ul class="tasks">${S.sleep.slice(0, 14).map(e => `<li><span class="q">${icon('f' + e.q)}</span><div class="tx"><span>${hm((e.wake - e.bed) / 36e5)}</span><small>${new Date(e.wake).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} · ${clockStr(new Date(e.bed))} to ${clockStr(new Date(e.wake))}</small></div>${btn('sdel:' + e.id, 'trash', 'delete night')}</li>`).join('')}</ul>`];
    },
    mirror() {
      const C = S.char, sw = (k, P, n) => `<div class="sws" role="group" aria-label="${n}">${P.map(c => `<button type="button" class="sw2" style="--c:${c}" aria-label="${n} ${c}" aria-pressed="${C[k] === c}" data-do="look:${k}:${c}"></button>`).join('')}<label class="sw2 any" title="any colour"><input type="color" id="c-${k}" data-in="lookc" data-k="${k}" value="${C[k]}" aria-label="${n}, any colour"></label></div>`;
      const ch = (k, n) => `<div class="cyc"><span>${n}</span>${btn(`cyc:${k}:-1`, 'left', 'previous ' + n)}<b>${C[k]}</b>${btn(`cyc:${k}:1`, 'right', 'next ' + n)}</div>`;
      return ['looking good', `<label>name <input id="c-name" data-in="cname" maxlength="20" value="${esc(C.name)}" placeholder="who's this?"></label>
        <h3>skin</h3>${sw('skin', SKINS, 'skin')}${ch('hairStyle', 'hair')}${sw('hair', HAIRS, 'hair')}${ch('topStyle', 'top')}${sw('top', PAL, 'top')}${ch('botStyle', 'bottom')}${sw('bottom', PAL, 'bottom')}${ch('hat', 'on head')}${sw('hatColor', PAL, 'headwear')}<h3>shoes</h3>${sw('shoes', PAL, 'shoes')}
        <div class="row"><button class="pill" aria-pressed="${C.glasses}" data-do="glasses">glasses</button><button class="pill" aria-pressed="${!!C.chain}" data-do="chain">chain</button><button class="pill go" data-do="shuffle">surprise me</button></div>`];
    },
    decor() {
      const g = (k, P, n) => `<h3>${n}</h3><div class="sws" role="group" aria-label="${n}">${P.map(c => `<button type="button" class="sw2" style="--c:${c}" aria-label="${n} ${c}" aria-pressed="${S.room[k] === c}" data-do="paint:${k}:${c}"></button>`).join('')}<label class="sw2 any" title="any colour"><input type="color" id="r-${k}" data-ch="paintc" data-k="${k}" value="${S.room[k]}" aria-label="${n}, any colour"></label></div>`;
      const cell = (type, v, n) => `<button type="button" class="cell" data-do="add:${type}:${v}"><img alt="" src="${this.thumbs[type + v] || ''}"><span>${esc(n)}</span></button>`;
      const cells = L => Object.entries(ITEMS).filter(([, D]) => !D.ess && L.includes(D.layer)).flatMap(([k, D]) => D.variants ? D.variants.map((n, i) => cell(k, i, n)) : [cell(k, 0, D.name)]).join('');
      return ['box of stuff', `<p class="hint">drag things around the room. tap one to turn, recolour or put it away. arrow keys nudge, R turns.</p><div class="row"><button class="pill" data-do="undo" ${this.history.length ? '' : 'disabled'}>${icon('undo')} undo</button><button class="pill" data-do="resetroom">original layout</button></div>
        ${g('wall', WALLS, 'walls')}${g('floor', FLOORS, 'floor')}<h3>furniture</h3><div class="cells">${cells(['floor', 'rug'])}</div><h3>little things</h3><div class="cells">${cells(['small'])}</div><h3>for the walls</h3><div class="cells">${cells(['wall'])}</div>`];
    },
    window() {
      const t = Sky.times(), l = Sky.loc(), w = Sky.wx, f = d => d ? clockStr(d) : 'none today', h = Sky.preview ?? new Date().getHours() + new Date().getMinutes() / 60, names = { clear: 'clear', cloudy: 'cloudy', rain: 'raining', snow: 'snowing', fog: 'foggy', storm: 'stormy' };
      return ['out the window', `<p class="lead">${icon({ clear: World.lk.day ? 'sun' : 'moon', cloudy: 'cloud' }[w.kind] || w.kind)} ${names[w.kind]}${w.temp != null ? `, ${w.temp}°C` : ''}${S.loc ? ' in ' + esc(S.loc.name) : ''}</p>${w.stale ? '<p class="err">could not reach the weather service. trying again soon.</p>' : ''}
        <dl><dt>sunrise</dt><dd>${f(t.rise)}</dd><dt>sunset</dt><dd>${f(t.set)}</dd></dl>${l.guess ? '<p class="hint">guessing from your time zone. set a city for real sunrise, sunset and weather.</p>' : ''}
        <form data-form="city" class="add"><label>city <input id="w-city" name="q" required maxlength="80" autocomplete="off" placeholder="type your city"></label><div class="row"><button class="pill go">look it up</button>${S.loc ? '<button type="button" class="pill" data-do="noloc">forget city</button>' : ''}</div><p class="hint" role="status">${esc(this.cityMsg) || 'the city goes to open-meteo.com to fetch the forecast. nothing else leaves this computer.'}</p>${(this.cities || []).map((c, i) => `<button type="button" class="pill wide" data-do="city:${i}">${esc(c.full)}</button>`).join('')}</form>
        <h3>weather</h3><div class="cats">${[['live', 'eye', 'live'], ['clear', 'sun', 'clear'], ['cloudy', 'cloud', 'cloudy'], ['rain', 'rain', 'rain'], ['snow', 'snow', 'snow'], ['fog', 'fog', 'fog'], ['storm', 'storm', 'storm']].map(([k, i, n]) => `<button type="button" class="cat" aria-pressed="${S.weather === k}" data-do="wx:${k}">${icon(i)}<span>${n}</span></button>`).join('')}</div>
        <h3>peek at another hour</h3><input id="w-hour" type="range" min="0" max="23.9" step="0.1" value="${h}" data-in="hour" aria-label="hour of day"><p class="hint" id="w-lbl">slide to look. it goes back to now when you leave.</p>`];
    },
    jar() {
      return ['mood jar', `<div class="count">${icon('star')}<b>${S.mood}</b><span>mood</span></div><p class="lead">finishing things drops mood in here. nothing to spend it on yet, so just watch it pile up.</p>
        <ul class="tasks">${S.ledger.slice(0, 25).map(l => `<li><b class="amt">+${l.amt}</b><div class="tx"><span>${esc(l.why)}</span><small>${new Date(l.t).toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${clockStr(new Date(l.t))}</small></div></li>`).join('') || '<li class="empty">empty for now</li>'}</ul>`];
    },
    door() {
      return ['by the door', `<label>volume <input id="v-vol" type="range" min="0" max="1" step="0.05" value="${S.set.vol}" data-in="vol"></label><label>pixel crunch <input id="v-px" type="range" min="2" max="6" step="1" value="${S.set.px}" data-in="px"></label>
        <div class="row"><span style="flex:1">${esc(S.cat.name)} meows now and then</span><button type="button" class="sw" role="switch" aria-checked="${S.cat.meow}" aria-label="random meows" data-do="meows"><i></i></button></div>
        <h3>backup</h3><p class="hint">everything is saved in this browser only. clearing browser data erases it, so keep a copy now and then.</p><div class="row"><button class="pill go" data-do="export">save a copy</button><label class="pill file">load a copy<input type="file" id="v-file" accept=".json,application/json" data-ch="import"></label></div>
        <h3>keys</h3><p class="hint">arrows or Q / E: turn the room. scroll: zoom. T: name tags. Esc: close.</p>`];
    },
  },

  // ---- buttons ----
  do: {
    petcat() { UI.catOpen = 0; Cat.pet(); }, treatcat() { UI.catOpen = 0; Cat.treat(); }, playcat() { UI.catOpen = 0; Cat.play(); }, herecat() { UI.catOpen = 0; Cat.come(); }, meows() { S.cat.meow = !S.cat.meow; save(); UI.render(); },
    close: () => UI.close(), show: n => UI.show(n), turn: n => World.turn(+n), tags() { S.set.tags = { icons: 'names', names: 'off', off: 'icons' }[S.set.tags] || 'icons'; UI.tagMode(); UI.toast({ icons: 'little icons', names: 'name tags on', off: 'tags hidden' }[S.set.tags]); save(); },
    cat(k) { UI.draft.cat = k; UI.render(); }, dday(d) { UI.flip(UI.draft.days, +d); UI.render(); }, canceledit() { UI.draft = blankTask(); UI.render(); },
    edit(id) { const t = Tasks.get(id); UI.draft = { id, text: t.text, cat: t.cat, rep: t.rep, days: [...t.days], mins: t.mins }; UI.open === 'notes' ? UI.render() : UI.show('notes'); $('#panel').scrollTop = 0; $('#t-text').focus(); },
    tick(id) { const t = Tasks.get(id); if (Tasks.isDone(t)) { Tasks.undo(t); World.syncType('jar'); } else { const s = S.session && S.session.taskId === id; if (s) return UI.do.finish(); UI.reward(Tasks.complete(t)); } save(); UI.render(); },
    del(id) { const i = S.tasks.findIndex(t => t.id === id), [t] = S.tasks.splice(i, 1); if (S.session && S.session.taskId === id) UI.do.stop(); if (UI.draft.id === id) UI.draft = blankTask(); save(); UI.render(); UI.toast('torn off the page', () => { S.tasks.splice(i, 0, t); save(); UI.render(); }); },
    start(id) { const t = Tasks.get(id); UI.begin({ taskId: id, cat: t.cat, mins: t.mins }); }, free(cat, m) { UI.begin({ taskId: null, cat, mins: +m }); },
    finish() {
      const s = S.session; if (!s) return; const mins = Math.floor((Date.now() - s.start) / 60000), t = Tasks.get(s.taskId); S.session = null; let n = 0;
      if (t) n = Tasks.complete(t, mins); else { n = Math.min(10, Math.floor(mins / 5)); if (n) addMood(n, CATS[s.cat].name + ' session'); else UI.toast('done! (under 5 minutes, so no mood)'); }
      UI.reward(n); save(); Char.follow(); World.unfocus(); UI.render();
    },
    stop() { if (!S.session) return; S.session = null; save(); Char.follow(); World.unfocus(); UI.render(); },
    anew() { UI.adraft = { id: null, kind: 'clock', time: '08:00', days: [], every: 30, from: '09:00', to: '21:00', label: '', sound: 'bells' }; UI.render(); }, acancel() { UI.adraft = null; UI.render(); },
    akind(k) { UI.adraft.kind = k; UI.render(); }, aday(d) { UI.flip(UI.adraft.days, +d); UI.render(); }, atest() { Sound.play(UI.adraft.sound); },
    aon(id) { const a = S.alarms.find(a => a.id === id); a.on = !a.on; if (a.on) Alarms.arm(a); save(); UI.render(); },
    aedit(id) { UI.adraft = { every: 30, from: '09:00', to: '21:00', time: '08:00', ...JSON.parse(JSON.stringify(S.alarms.find(a => a.id === id))) }; UI.render(); $('#panel').scrollTop = 0; },
    adel(id) { const i = S.alarms.findIndex(a => a.id === id), [a] = S.alarms.splice(i, 1); if (UI.adraft && UI.adraft.id === id) UI.adraft = null; save(); UI.render(); UI.toast('alarm removed', () => { S.alarms.splice(i, 0, a); save(); UI.render(); }); },
    dismiss() { UI.ringing = null; Sound.stop(); $('#ring').hidden = true; UI.ringNext(); },
    snooze() { const r = UI.ringing; if (r) { S.snoozes.push({ t: Date.now() + 5 * 60000, label: r.label, sound: r.sound }); save(); UI.toast('five more minutes...'); } UI.do.dismiss(); },
    bed() { if (S.session) UI.do.stop(); S.sleeping = Date.now(); save(); World.syncType('bed'); UI.close(); Char.follow(); },
    wake() { const b = S.sleeping; S.sleeping = null; World.syncType('bed'); if (b && Date.now() - b > 60000) { const m0 = S.mood; Sleep.add(b, Date.now(), 3); UI.reward(S.mood - m0); UI.askSleep(); } else UI.toast('that was barely a blink, not written down'); save(); Char.follow(); },
    sq(q) { if (S.sleep[0]) S.sleep[0].q = +q; save(); $('#ask').hidden = true; UI.render(); }, sdel(id) { const e = S.sleep.find(s => s.id === id); S.sleep = S.sleep.filter(s => s !== e); save(); UI.render(); UI.toast('night removed', () => { S.sleep.push(e); S.sleep.sort((a, b) => b.wake - a.wake); save(); UI.render(); }); },
    look(k, c) { S.char[k] = c; UI.relook(); }, glasses() { S.char.glasses = !S.char.glasses; UI.relook(); }, chain() { S.char.chain = !S.char.chain; UI.relook(); },
    cyc(k, n) { const L = LOOKS[k]; S.char[k] = L[(L.indexOf(S.char[k]) + +n + L.length) % L.length]; UI.relook(); },
    shuffle() { const r = a => a[Math.random() * a.length | 0], C = S.char; for (const k in LOOKS) C[k] = r(LOOKS[k]); Object.assign(C, { skin: r(SKINS), hair: r(HAIRS), top: r(PAL), bottom: r(PAL), shoes: r(PAL), hatColor: r(PAL), glasses: Math.random() < 0.3, chain: Math.random() < 0.3 }); UI.relook(); },
    paint(k, c) { UI.snapshot(); S.room[k] = c; World.buildRoom(); save(); UI.render(); },
    add(type, v) { UI.addItem(type, +v); }, rot() { UI.rotate(); }, stash() { UI.stash(); }, recol(c) { const t = World.sel; if (!t) return; UI.snapshot(); t.col = c; World.sync(t); save(); UI.render(); },
    undo() { const h = UI.history.pop(); if (!h) return; S.room = JSON.parse(h); World.select(null); World.buildRoom(); World.syncAll(); Char.refresh(); World.applySky(); save(); UI.render(); },
    resetroom() { UI.snapshot(); S.room = { ...freshState().room }; World.select(null); World.buildRoom(); World.syncAll(); Char.refresh(); World.applySky(); save(); UI.render(); UI.toast('back to how it was', () => UI.do.undo()); },
    async city(i) { S.loc = UI.cities[+i]; S.weather = 'live'; UI.cities = null; UI.cityMsg = ''; save(); await Sky.refresh(); World.applySky(); UI.render(); },
    noloc() { S.loc = null; S.lastWeather = null; save(); Sky.refresh(); World.applySky(); UI.render(); }, async wx(k) { S.weather = k; save(); await Sky.refresh(); World.applySky(); UI.render(); },
    export() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' })); a.download = `mood-room-${dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  },
  inputs: {
    dtext: v => { UI.draft.text = v; }, drep: v => { UI.draft.rep = v; UI.render(); }, dmin: v => { UI.draft.mins = +v; },
    atime: v => { UI.adraft.time = v; }, aevery: v => { UI.adraft.every = +v; }, afrom: v => { UI.adraft.from = v; }, ato: v => { UI.adraft.to = v; }, alabel: v => { UI.adraft.label = v; }, asound: v => { UI.adraft.sound = v; Sound.unlock(); Sound.play(v); },
    cname: v => { S.char.name = v; save(); }, lookc: (v, e) => { S.char[e.dataset.k] = v; Char.rebuild(); save(); }, paintc: (v, e) => UI.do.paint(e.dataset.k, v),
    hour: v => { Sky.preview = +v; World.applySky(); $('#w-lbl').textContent = 'peeking at ' + clockStr(Sky.now()); }, vol: v => { S.set.vol = +v; save(); Sound.unlock(); Sound.blip(); }, px: v => { S.set.px = +v; World.resize(); save(); },
    async import(v, e) { const f = e.files[0]; if (!f) return; try { const d = normalise(JSON.parse(await f.text())), old = S; S = d; S.lastTick = Date.now(); save(); UI.reload(); UI.toast('loaded!', () => { S = old; save(); UI.reload(); }); } catch (err) { console.warn(err); UI.toast("that file isn't a mood room backup"); } },
  },
  forms: {
    task() { const D = UI.draft, text = D.text.trim(); if (!text) { $('#t-text').focus(); return; } if (D.rep === 'days' && !D.days.length) return UI.toast('pick at least one day');
      const v = { text, cat: D.cat, rep: D.rep, days: [...D.days].sort(), mins: D.mins }; if (D.id) Object.assign(Tasks.get(D.id), v); else S.tasks.push({ id: uid(), ...v, done: {} }); UI.draft = { ...blankTask(), cat: D.cat }; Sound.blip(); save(); UI.render(); $('#t-text').focus(); },
    alarm() { const A = UI.adraft; A.every = clamp(Math.round(A.every) || 1, 1, 720); A.on = true; A.label = A.label.trim(); Alarms.arm(A); const i = S.alarms.findIndex(a => a.id === A.id); if (i >= 0) S.alarms[i] = A; else S.alarms.push({ ...A, id: uid() }); UI.adraft = null; save(); UI.render(); },
    sleep(f) { const b = +new Date(f.get('bed')), w = +new Date(f.get('wake')), err = !b || !w ? 'fill in both times' : w <= b ? 'woke up before falling asleep?' : w - b > 24 * 36e5 ? "that's over 24 hours" : w > Date.now() + 6e4 ? "that's in the future" : S.sleep.some(e => b < e.wake && w > e.bed) ? 'that overlaps a night already written down' : ''; if (err) { $('#s-err').textContent = err; return; } const m = S.mood; Sleep.add(b, w, +f.get('q')); UI.reward(S.mood - m); save(); UI.render(); },
    async city(f) { UI.cityMsg = 'looking...'; UI.cities = null; UI.render(); try { UI.cities = await Sky.findCity(f.get('q').trim()); UI.cityMsg = UI.cities.length ? 'which one?' : 'no city by that name'; } catch (e) { UI.cityMsg = 'could not look that up. are you online?'; } UI.render(); },
  },
  flip(a, v) { const i = a.indexOf(v); i < 0 ? a.push(v) : a.splice(i, 1); },
  relook() { Char.rebuild(); save(); this.render(); },
  begin(s) { if (S.sleeping) return this.toast('wake up first!'); S.session = { ...s, start: Date.now(), rang: false }; save(); this.close(); Char.follow(); const t = S.room.items.find(i => i.type === CATS[s.cat].at); if (t) { World.faceItem(t); World.focus(t, 1.3); } },
  askSleep() { const a = $('#ask'); a.innerHTML = `<p>how did you sleep?</p><div class="row">${[1, 2, 3, 4, 5].map(q => btn('sq:' + q, 'f' + q, q + ' of 5')).join('')}</div>`; a.hidden = false; },
  reload() { this.close(); World.resize(); World.buildRoom(); World.syncAll(); Char.rebuild(); Char.follow(true); Sky.refresh().then(() => World.applySky()); World.applySky(); this.buildTags(); },

  // ---- ringing ----
  queue: [],
  ring(due) {
    for (const d of due) { if (d.missed) { this.toast(`missed ${clockStr(new Date(d.t))} ${d.a.label || 'alarm'}`); continue; } this.queue.push({ label: d.a.label || 'ring ring!', sound: d.a.sound, times: d.a.kind === 'every' ? 3 : Infinity }); }
    if (!this.ringing) this.ringNext();
  },
  ringNext() {
    const r = this.queue.shift(); if (!r) { document.title = 'mood room'; return; } this.ringing = r; Sound.ring(r.sound, r.times); document.title = '⏰ ' + r.label;
    const el = $('#ring'); el.innerHTML = `${icon('clock', 'shake')}<p>${esc(r.label)}</p><small>${clockStr(new Date())}</small><div class="row"><button class="pill go" data-do="dismiss">got it</button><button class="pill" data-do="snooze">5 more min</button></div>`; el.hidden = false; el.querySelector('button').focus();
  },

  // ---- decorate tools ----
  snapshot() { this.history.push(JSON.stringify(S.room)); if (this.history.length > 40) this.history.shift(); },
  placeTools() {
    const el = $('#tools'), t = World.sel; if (!World.decor || !t) { el.hidden = true; this.tk = ''; return; }
    const D = ITEMS[t.type], key = t.id + t.col; if (this.tk !== key) { this.tk = key; el.innerHTML = `<b>${esc(D.variants ? D.variants[t.k || 0] : D.name)}</b><div class="row">${D.layer === 'wall' ? '' : btn('rot', 'right', 'turn')}${D.ess ? '' : btn('stash', 'box', 'put away')}</div>${t.col ? `<div class="sws">${PAL.map(c => `<button type="button" class="sw2" style="--c:${c}" aria-label="colour ${c}" aria-pressed="${t.col === c}" data-do="recol:${c}"></button>`).join('')}</div>` : ''}`; }
    el.hidden = false; const G = World.groups.get(t.id); if (!G) return; const p = G.getWorldPosition(V3(0, 0, 0)); p.y += D.layer === 'wall' ? D.h / 2 : D.h; const [x, y] = World.toScreen(p), w = el.offsetWidth, h = el.offsetHeight;
    el.style.transform = `translate(${Math.round(clamp(x - w / 2, 8, innerWidth - (innerWidth >= 760 ? 430 : 0) - w - 8))}px,${Math.round(clamp(y - h - 16, 8, innerHeight - h - 8))}px)`;
  },
  after(t) { World.place(t); Nav.build(); Char.refresh(); save(); this.render(); },
  rotate() {
    const t = World.sel; if (!t || t.wall != null) return; const old = JSON.stringify(S.room), rid = World.riders(t).map(r => ({ r, l: World.toLocal(t, r.x, r.z) })), b = { ...t }, o = rid.map(q => ({ ...q.r }));
    for (let i = 1; i < 4; i++) { t.r = (b.r + i) % 4; World.moveTo(t, b.x, b.z); if (World.valid(t)) { rid.forEach(q => { [q.r.x, q.r.z] = World.toWorld(t, ...q.l); q.r.r = (q.r.r + i) % 4; World.place(q.r); }); this.history.push(old); return this.after(t); } }
    Object.assign(t, b); rid.forEach((q, i) => Object.assign(q.r, o[i])); World.place(t); this.toast('no room to turn it here');
  },
  stash() { const t = World.sel; if (!t) return; if (ITEMS[t.type].ess) return this.toast('the room needs that one'); this.snapshot(); const rid = World.riders(t); S.room.items = S.room.items.filter(i => i !== t && !rid.includes(i)); [t, ...rid].forEach(i => World.drop(i.id)); World.select(null); Nav.build(); save(); this.render(); },
  nudge(k) {
    const t = World.sel, D = ITEMS[t.type], b = { ...t }, old = JSON.stringify(S.room), rid = World.riders(t).map(r => ({ r, dx: r.x - t.x, dz: r.z - t.z })), q = ((World.k % 4) + 4) % 4; let [dx, dz] = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[k];
    if (D.layer === 'wall') { t.u += dx * 0.25; t.v -= dz * 0.1; World.place(t); } else { for (let i = 0; i < q; i++) [dx, dz] = [dz, -dx]; const s = D.layer === 'small' ? 0.1 : 0.5; World.moveTo(t, t.x + dx * s, t.z + dz * s, rid); }
    if (World.valid(t)) { this.history.push(old); this.after(t); } else { Object.assign(t, b); rid.forEach(r => { r.r.x = t.x + r.dx; r.r.z = t.z + r.dz; World.place(r.r); }); World.place(t); Sound.thud(); }
  },
  addItem(type, v) {
    const D = ITEMS[type]; let t = null; const vis = [0, 1, 2, 3].filter(i => World.walls[i].visible);
    if (D.layer === 'wall') { const hit = c => S.room.items.some(o => o.wall === c.wall && Math.abs(o.u - c.u) < (ITEMS[o.type].w + D.w) / 2 - 0.02 && Math.abs(o.v - c.v) < (ITEMS[o.type].h + D.h) / 2 - 0.02); let any = null;
      out: for (const w of vis) for (const y of [2.9, 2.2, 3.6, 4.2, 1.4]) for (let u = 0; u <= 4.5; u += 0.25) for (const s of [1, -1]) { const c = onWall(type, w, u * s, y, { k: v }); if (World.valid(c)) { any = any || c; if (!hit(c)) { t = c; break out; } } } t = t || any; }
    else { const c = it(type, 0, 0, 0, { k: v }); let bd = 1e9, best = null; const s = 0.25; for (let r = 0; r < (D.w === D.d ? 1 : 2); r++) for (let x = -4.5; x <= 4.5; x += s) for (let z = -5; z <= 5; z += s) { c.x = x; c.z = z; c.r = r; const [w, d] = World.size(c); if (D.layer !== 'small' && (((x - w / 2) * 2) % 1 || ((z - d / 2) * 2) % 1)) continue; const q = x * x + z * z; if (q < bd && World.valid(c)) { bd = q; best = { x, z, r }; } } if (best) t = Object.assign(c, best); }
    if (!t) return this.toast('no space! move something first'); if (D.light) t.on = true; this.snapshot(); S.room.items.push(t); World.sync(t); World.applySky(); World.select(t); Sound.thud(); this.after(t);
  },
  makeThumbs() {
    if (Object.keys(this.thumbs).length) return;
    try {
      const c = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: false, preserveDrawingBuffer: true }); r.setSize(48, 48, false); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50), sc = new THREE.Scene(), L = new THREE.DirectionalLight('#fff', 2.4); L.position.set(2, 5, 4); sc.add(L, new THREE.HemisphereLight('#fff', '#aa8f80', 2));
      for (const [k, D] of Object.entries(ITEMS)) { if (D.ess) continue; (D.variants || [0]).forEach((_, v) => { const b = new Build(); D.build(b, { type: k, col: D.col, k: v, on: true }); const G = b.done(); sc.add(G); const B = new THREE.Box3().setFromObject(G), m = B.getCenter(V3(0, 0, 0)), s = B.getSize(V3(0, 0, 0)).length() / 2 * 0.92; Object.assign(cam, { left: -s, right: s, top: s, bottom: -s }); cam.updateProjectionMatrix(); cam.position.copy(m).add(D.layer === 'wall' ? V3(3, 2, 14) : V3(8, 8, 11)); cam.lookAt(m); r.render(sc, cam); this.thumbs[k + v] = c.toDataURL(); sc.remove(G); G.traverse(q => q.geometry && q.geometry.dispose()); }); }
      r.dispose(); r.forceContextLoss();
    } catch (e) { console.warn('no thumbnails', e); }
  },
};
window.UI = UI;
