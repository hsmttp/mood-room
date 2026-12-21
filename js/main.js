const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

(async function boot() {
  load();
  try { await Promise.all(['700 10px Pixelify', '700 16px Gaegu'].map(f => document.fonts.load(f, 'A8'))); } catch (_) {}   // posters draw with the pixel font
  try { World.init($('#room')); }
  catch (e) { console.error(e); $('#enter').innerHTML = '<h1>mood room</h1><p>this browser could not start 3D graphics. turn on hardware acceleration, or try Chrome or Edge.</p>'; return; }
  if (S.lastWeather && S.weather === 'live' && S.loc) Sky.wx = { ...S.lastWeather };
  World.applySky(); World.syncAll(); World.applySky(); Char.init(); Cat.init(); UI.init(); drawScreen(false, 0);
  Sky.refresh().then(() => World.applySky());          // never make the door wait for the network
  UI.tagMode();
  $('#enter p').textContent = S.seen ? `welcome back${S.char.name ? ', ' + S.char.name : ''}` : 'a tiny bedroom that does your to-do list with you';
  if (S.session || S.sleeping) Char.follow(true);
  if (S.session) { const t = S.room.items.find(i => i.type === CATS[S.session.cat].at); if (t) { World.faceItem(t); World.focus(t, 1.3); } }

  // Opening the door is also the click browsers need before they allow sound.
  $('#knock').onclick = () => {
    Sound.unlock(); Sound.thud(); setTimeout(() => Sound.thud(), 160); $('#enter').classList.add('gone'); setTimeout(() => $('#enter').remove(), 500);
    if (!S.seen) { S.seen = true; save(); setTimeout(() => UI.say('hi! tap things in the room'), 700); }
    started = true;
  };
  $('#knock').focus();

  let started = false, last = performance.now(), acc = 0, scr = 0, busy = null;
  function loop(now) {                              // 30 fps is plenty for chunky pixels, and kinder to batteries
    requestAnimationFrame(loop);
    const el = now - last; if (el < 31) return; last = now;
    const dt = Math.min(el / 1000, 0.1), t = now / 1000;
    Char.update(dt, t); Cat.update(dt, t); World.render(dt, t); UI.frame();
    const b = !!S.session && Char.state === 'at' && Char.pose === 'type'; scr += dt;
    if (b !== busy || (b && scr > 0.2) || scr > 20) { drawScreen(b, t); busy = b; scr = 0; }
    if (UI.ringing && !REDUCED) { const c = S.room.items.find(i => i.type === 'clock'), G = c && World.groups.get(c.id); if (G) G.rotation.z = Math.sin(now / 25) * 0.15; }
    else if (UI.wasRing) World.syncType('clock'); UI.wasRing = !!UI.ringing;
  }
  requestAnimationFrame(loop);

  // Timers in a worker keep alarms on time while the tab is in the background.
  let today = dayKey(), minute = -1;
  function tick() {
    const due = Alarms.check(); if (due.length) { UI.ring(due); save(); if (UI.open === 'alarms' && !UI.adraft) UI.render(); }
    const s = S.session;
    if (s && s.mins && !s.rang && Date.now() >= s.start + s.mins * 60000) { s.rang = true; save(); Sound.unlock(); Sound.play('musicbox'); setTimeout(() => Sound.play('musicbox'), 1300); Char.cheer = 2; }
    const m = new Date().getMinutes();
    if (m !== minute) {
      minute = m; save(); World.applySky(); World.syncType('clock');
      if (m % 15 === 0) Sky.refresh().then(() => World.applySky());
      if (dayKey() !== today) { today = dayKey(); UI.render(); }
      const f = $('.face'); if (f) f.textContent = clockStr(new Date());
    }
  }
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000)'], { type: 'text/javascript' }))); w.onmessage = tick; w.onerror = () => setInterval(tick, 1000); }
  catch (_) { setInterval(tick, 1000); }
  addEventListener('resize', () => UI.shiftView());
  addEventListener('pagehide', save);
  addEventListener('online', () => Sky.refresh().then(() => World.applySky()));
  // Two open tabs would overwrite each other, so the older one steps aside.
  addEventListener('storage', e => { if (e.key === SAVE_KEY && e.newValue && document.hidden) { try { S = normalise(JSON.parse(e.newValue)); UI.reload(); } catch (_) {} } });
})();
