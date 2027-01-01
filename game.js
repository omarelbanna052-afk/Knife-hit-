/* Blade King — ملك السكاكين */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- translations ---------- */
  const T = {
    ar: { title: 'ملك السكاكين', tag: 'صوّب.. ارمي.. وكسّر الخشب', play: 'العب', shop: 'السكاكين', best: 'أعلى نتيجة', bestStage: 'أبعد مرحلة', score: 'النقاط', fruit: 'البرتقال', stage: 'المرحلة', boss: 'الزعيم', paused: 'إيقاف مؤقت', resume: 'كمّل', home: 'القائمة الرئيسية', back: 'رجوع', over: 'خسرت!', again: 'العب تاني', revive: 'كمّل المرحلة', bossReward: 'مكافأة الزعيم', use: 'استخدم', used: 'مختار', unlocked: 'سكينة جديدة', bossName: ['البطيخة', 'الترس الحديدي', 'درع المحارب', 'حجر القمر'] },
    en: { title: 'Blade King', tag: 'Aim. Throw. Split the wood.', play: 'PLAY', shop: 'KNIVES', best: 'Best score', bestStage: 'Best stage', score: 'SCORE', fruit: 'ORANGES', stage: 'STAGE', boss: 'BOSS', paused: 'PAUSED', resume: 'RESUME', home: 'MAIN MENU', back: 'BACK', over: 'GAME OVER', again: 'PLAY AGAIN', revive: 'CONTINUE', bossReward: 'Boss reward', use: 'USE', used: 'SELECTED', unlocked: 'New knife', bossName: ['Watermelon', 'Iron Gear', 'War Shield', 'Moon Rock'] },
  };

  /* ---------- save ---------- */
  const save = { lang: /^ar/i.test(navigator.language || 'ar') ? 'ar' : 'en', sound: true, fruit: 0, best: 0, bestStage: 1, owned: ['classic'], knife: 'classic' };
  try { Object.assign(save, JSON.parse(localStorage.getItem('bladeking') || '{}')); } catch (e) { /* storage unavailable */ }
  const persist = () => { try { localStorage.setItem('bladeking', JSON.stringify(save)); } catch (e) { /* ignore */ } };
  const t = k => T[save.lang][k];
  const knifeIndex = () => Math.max(0, KNIVES.findIndex(k => k.id === save.knife));

  /* ---------- audio (synthesized) ---------- */
  let ac;
  function tone(freq, dur, type, vol, slide) {
    if (!save.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime;
      o.type = type; o.frequency.setValueAtTime(freq, n);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, n + dur);
      g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.001, n + dur);
      o.connect(g); g.connect(ac.destination); o.start(n); o.stop(n + dur);
    } catch (e) { /* no audio */ }
  }
  function noise(dur, vol, cutoff) {
    if (!save.sound || !ac) return;
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'lowpass'; f.frequency.value = cutoff; g.gain.value = vol;
    src.buffer = buf; src.connect(f); f.connect(g); g.connect(ac.destination); src.start();
  }
  const sfx = {
    throw: () => tone(520, 0.08, 'triangle', 0.08, 180),
    hit: () => { tone(150, 0.12, 'square', 0.12, 60); noise(0.09, 0.5, 1800); },
    clang: () => { tone(2100, 0.35, 'square', 0.1, 900); tone(3150, 0.25, 'sine', 0.1); },
    fruit: () => { tone(660, 0.1, 'sine', 0.15, 990); noise(0.15, 0.25, 5000); },
    break: () => { noise(0.6, 0.9, 1200); tone(90, 0.4, 'sawtooth', 0.15, 35); },
    win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.14), i * 90)),
  };
  const buzz = p => { if (save.sound && navigator.vibrate) navigator.vibrate(p); };

  /* ---------- canvas ---------- */
  const canvas = $('#game'), ctx = canvas.getContext('2d');
  const W = 400, R = 98, KLEN = 150, MIN_GAP = 0.17;
  let H = 720, scale = 1, offX = 0, dpr = 1, bgCache;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cw = innerWidth, ch = innerHeight;
    canvas.width = cw * dpr; canvas.height = ch * dpr;
    scale = Math.min(cw / 444, ch / 700);
    H = ch / scale; offX = (cw / scale - W) / 2;
    bgCache = null;
  }
  addEventListener('resize', resize); resize();
  const logY = () => H * 0.37;
  const restY = () => H - 140;

  /* ---------- background ---------- */
  function background() {
    if (!bgCache) {
      bgCache = document.createElement('canvas');
      bgCache.width = canvas.width; bgCache.height = canvas.height;
      const c = bgCache.getContext('2d'), w = bgCache.width, h = bgCache.height;
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1d1238'); g.addColorStop(0.5, '#2a1846'); g.addColorStop(1, '#0d0818');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      // dim plank wall
      const pw = w / 7;
      for (let i = 0; i < 7; i++) {
        c.fillStyle = `rgba(0,0,0,${0.05 + (i % 3) * 0.05})`; c.fillRect(i * pw, 0, pw, h);
        c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(i * pw, 0, 2, h);
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect((i + 1) * pw - 3, 0, 3, h);
      }
      const ly = h * 0.37, l = c.createRadialGradient(w / 2, ly, 0, w / 2, ly, h * 0.55);
      l.addColorStop(0, 'rgba(255,170,80,.28)'); l.addColorStop(1, 'rgba(255,170,80,0)');
      c.fillStyle = l; c.fillRect(0, 0, w, h);
      const v = c.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.65)');
      c.fillStyle = v; c.fillRect(0, 0, w, h);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(bgCache, 0, 0);
  }

  /* ---------- targets (log and bosses) ---------- */
  const WOODS = [ // [light, mid, dark, bark, barkDark]
    ['#f2c98a', '#d89a55', '#9a5f2a', '#7a4a22', '#3b210d'],
    ['#e8a877', '#c06a3e', '#7c3418', '#5e2a14', '#2c1107'],
    ['#f6e0b0', '#dcb878', '#a8824a', '#8d8a80', '#45423a'],
    ['#b98a66', '#8a5636', '#54301c', '#3d2416', '#1a0d06'],
  ];
  function disc(c, r, fill) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = fill; c.fill(); }
  function radial(c, r, a, b) { const g = c.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function paintWood(c, w) {
    const [light, mid, dark, bark, barkDark] = w;
    c.beginPath();
    for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = R + (i % 90 ? rand(-2.5, 2.5) : 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.fillStyle = bark; c.fill();
    for (let i = 0; i < 260; i++) {
      const a = rand(0, TAU), r = rand(R - 12, R - 2);
      c.strokeStyle = Math.random() < 0.6 ? barkDark : mid; c.lineWidth = rand(1, 3);
      c.beginPath(); c.arc(0, 0, r, a, a + rand(0.03, 0.14)); c.stroke();
    }
    disc(c, R - 12, radial(c, R, light, mid));
    let x = 0, y = 0;
    for (let r = R - 16; r > 5; r -= rand(5, 10)) {
      x += rand(-1.2, 1.2); y += rand(-1.2, 1.2);
      c.beginPath();
      const p = rand(0, TAU);
      for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, q = r + Math.sin(a * 3 + p) * 1.4; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      c.strokeStyle = dark; c.globalAlpha = rand(0.25, 0.65); c.lineWidth = rand(0.8, 2.6); c.stroke();
    }
    c.globalAlpha = 0.28; c.strokeStyle = dark;
    for (let i = 0; i < 700; i++) { const a = rand(0, TAU), r = rand(4, R - 14); c.lineWidth = 0.7; c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + rand(1, 5)), Math.sin(a) * (r + rand(1, 5))); c.stroke(); }
    c.globalAlpha = 1; c.fillStyle = barkDark;
    for (let i = 0; i < 4; i++) { const a = rand(0, TAU), s = rand(0.025, 0.05); c.beginPath(); c.moveTo(Math.cos(a - s) * (R - 12), Math.sin(a - s) * (R - 12)); c.lineTo(rand(-8, 8), rand(-8, 8)); c.lineTo(Math.cos(a + s) * (R - 12), Math.sin(a + s) * (R - 12)); c.globalAlpha = 0.45; c.fill(); }
    c.globalAlpha = 1; disc(c, 5, dark);
  }
  const BOSSES = [
    c => { // watermelon
      disc(c, R, '#1f6b25'); disc(c, R - 8, '#a9d98a'); disc(c, R - 15, radial(c, R, '#ff7a72', '#d51f35'));
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = i % 2 ? 62 : 38; c.save(); c.rotate(a); c.translate(r, 0); c.beginPath(); c.ellipse(0, 0, 6, 3.4, 0, 0, TAU); c.fillStyle = '#24100c'; c.fill(); c.restore(); }
    },
    c => { // iron gear
      c.beginPath();
      for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, r = i % 4 < 2 ? R + 6 : R - 7; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.fillStyle = radial(c, R, '#dfe5ee', '#59616f'); c.fill(); disc(c, 68, '#3a404c'); disc(c, 60, radial(c, 60, '#b9c1cd', '#646d7c'));
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.save(); c.translate(Math.cos(a) * 36, Math.sin(a) * 36); disc(c, 11, '#2a2f39'); c.restore(); }
      disc(c, 15, '#ffc63d'); disc(c, 6, '#5a3a00');
    },
    c => { // shield
      disc(c, R, '#6b4a12'); disc(c, R - 6, '#e8b53a'); disc(c, R - 18, radial(c, R, '#3f6fe0', '#14245e'));
      for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * TAU); c.beginPath(); c.moveTo(0, -74); c.lineTo(10, -20); c.lineTo(-10, -20); c.fillStyle = i % 2 ? '#c9d3e6' : '#ffd457'; c.fill(); c.translate(0, -(R - 12)); disc(c, 4, '#fff1b0'); c.restore(); }
      disc(c, 22, radial(c, 22, '#ff8a8a', '#90101f'));
    },
    c => { // moon rock
      disc(c, R, radial(c, R, '#e6e3f2', '#5c587a'));
      for (let i = 0; i < 24; i++) { const a = rand(0, TAU), d = rand(0, R - 18); c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); const r = rand(4, 15); disc(c, r, 'rgba(45,40,70,.35)'); c.translate(1.5, 1.5); disc(c, r * 0.75, 'rgba(255,255,255,.14)'); c.restore(); }
    },
  ];
  const BOSS_JUICE = ['#e0293d', '#aab4c4', '#f2c14a', '#b9b4d6'];
  function makeTarget(stage, boss) {
    const s = 3, cv = document.createElement('canvas'), size = (R + 12) * 2;
    cv.width = cv.height = size * s;
    const c = cv.getContext('2d'); c.scale(s, s); c.translate(size / 2, size / 2);
    if (boss >= 0) BOSSES[boss](c); else paintWood(c, WOODS[Math.floor((stage - 1) / 5) % WOODS.length]);
    return cv;
  }

  function paintOrange(c) {
    disc(c, 14, radial(c, 14, '#ffd27a', '#e56a00'));
    c.fillStyle = '#3f9b2f'; c.beginPath(); c.ellipse(5, -14, 8, 3.5, -0.5, 0, TAU); c.fill();
    c.fillStyle = '#5a3a10'; c.fillRect(-1, -16, 2.5, 4);
  }

  /* ---------- state ---------- */
  let mode = 'menu', stage = 1, score = 0, st = null, fly = null, queued = false, shake = 0, flash = 0, revived = false, timer = 0;
  let parts = [], debris = [];

  const isBoss = n => n % 5 === 0;
  const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  /* Rotation program: a list of [duration, speed rad/s]; harder each stage. */
  function program(n) {
    const base = Math.min(1.5 + n * 0.09, 3.2), d = Math.random() < 0.5 ? -1 : 1;
    if (n <= 2) return [[9, base * d]];
    if (n <= 4) return [[2.4, base * d], [1.2, base * 0.45 * d]];
    if (n <= 7) return [[2.2, base * d], [0.5, 0], [2.2, -base * d], [0.5, 0]];
    const p = [];
    for (let i = 0; i < 6; i++) p.push([rand(0.6, 1.9), base * rand(0.35, 1.35) * (Math.random() < 0.45 ? -1 : 1)]);
    if (n > 12) p.push([0.35, 0], [0.5, base * 1.8 * d]);
    return p;
  }

  function freeAngle(taken, gap) {
    for (let i = 0; i < 80; i++) { const a = rand(0, TAU); if (taken.every(b => angDist(a, b) > gap)) return a; }
    return null;
  }

  function startStage(n) {
    const boss = isBoss(n) ? (n / 5 - 1) % BOSSES.length : -1;
    const need = Math.min(6 + Math.floor(n / 3) + (boss >= 0 ? 2 : 0), 12);
    const preset = n === 1 ? 0 : Math.min(1 + Math.floor(n / 4) + (boss >= 0 ? 1 : 0), 6);
    const stuck = [], taken = [];
    for (let i = 0; i < preset; i++) { const a = freeAngle(taken, 0.5); if (a === null) break; taken.push(a); stuck.push({ a, k: -1 }); }
    const fruits = [];
    const nf = boss >= 0 ? 3 : (Math.random() < 0.75 ? 1 + (Math.random() < 0.3) : 0);
    for (let i = 0; i < nf; i++) { const a = freeAngle(taken, 0.4); if (a === null) break; taken.push(a); fruits.push(a); }
    st = { boss, need, left: need, stuck, fruits, rot: 0, prog: program(n), pi: 0, pt: 0, speed: 0, img: makeTarget(n, boss), broken: false, enter: 0, bump: 0 };
    fly = null; queued = false;
    if (boss >= 0) { banner(`${t('boss')}: ${t('bossName')[boss]}`); sfx.clang(); }
    hud();
  }

  function hud() {
    $('#score').textContent = score;
    $('#fruit').textContent = save.fruit;
    const name = $('#stageName');
    name.textContent = st.boss >= 0 ? `${t('boss')}: ${t('bossName')[st.boss]}` : `${t('stage')} ${stage}`;
    name.classList.toggle('boss', st.boss >= 0);
    const pos = (stage - 1) % 5;
    $('#dots').innerHTML = [0, 1, 2, 3, 4].map(i => `<i class="${i === 4 ? 'b ' : ''}${i <= pos ? 'on' : ''}"></i>`).join('');
    $('#ammo').innerHTML = Array.from({ length: st.need }, (_, i) => `<i class="${i < st.need - st.left ? 'used' : ''}"></i>`).reverse().join('');
  }

  let bannerTimer;
  function banner(text, good) {
    const b = $('#banner'); b.textContent = text; b.className = 'show' + (good ? ' good' : '');
    clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.className = good ? 'good' : '', 1200);
  }

  /* ---------- actions ---------- */
  function show(id) {
    ['menu', 'shop', 'pause', 'over'].forEach(s => $('#' + s).hidden = s !== id);
    $('#hud').hidden = !(mode === 'play' || mode === 'break' || mode === 'fail');
  }
  function play() { mode = 'play'; stage = 1; score = 0; revived = false; parts = []; debris = []; show(); startStage(1); }
  function throwKnife() {
    if (mode !== 'play' || !st || st.broken || st.enter < 1) return;
    if (fly) { queued = true; return; }
    if (st.left <= 0) return;
    st.left--; fly = { y: restY() }; sfx.throw(); hud();
  }

  function chips(x, y, color, n, power) {
    for (let i = 0; i < n; i++) parts.push({ x, y, vx: rand(-1, 1) * power, vy: rand(-0.2, 1) * power, s: rand(2, 6), r: rand(0, TAU), vr: rand(-12, 12), life: rand(0.4, 1), color });
  }

  function impact() {
    const local = Math.PI / 2 - st.rot;
    const y = logY() + R;
    if (st.stuck.some(k => angDist(k.a, local) < MIN_GAP)) {
      // hit another knife: ricochet
      debris.push({ type: 'knife', k: knifeIndex(), x: W / 2, y: y + KLEN / 2 - 20, vx: rand(-220, 220), vy: 300, r: 0, vr: rand(10, 18) * (Math.random() < 0.5 ? -1 : 1) });
      chips(W / 2, y + 20, '#ffe9a0', 18, 260);
      sfx.clang(); buzz([60, 40, 120]); shake = 12; flash = 0.5; fly = null; queued = false; mode = 'fail'; timer = 0.9;
      return;
    }
    const fi = st.fruits.findIndex(a => angDist(a, local) < 0.2);
    if (fi >= 0) {
      st.fruits.splice(fi, 1); save.fruit++; persist(); sfx.fruit();
      chips(W / 2, y + 16, '#ff9a14', 22, 220);
      [-1, 1].forEach(d => debris.push({ type: 'half', side: d, x: W / 2, y: y + 14, vx: d * rand(70, 150), vy: -rand(80, 180), r: 0, vr: d * 6 }));
    }
    st.stuck.push({ a: local, k: knifeIndex() });
    score++; fly = null; st.bump = 1; sfx.hit(); buzz(20);
    chips(W / 2, y, st.boss >= 0 ? BOSS_JUICE[st.boss] : '#e2aa64', 10, 170);
    hud();
    if (st.left === 0) breakTarget();
    else if (queued) { queued = false; throwKnife(); }
  }

  function breakTarget() {
    const cy = logY();
    st.broken = true; mode = 'break'; timer = 1.25; shake = 16; flash = 0.8; sfx.break(); buzz(180);
    const n = 5, a0 = rand(0, TAU);
    for (let i = 0; i < n; i++) {
      const from = a0 + i * TAU / n, mid = from + TAU / n / 2;
      debris.push({ type: 'wedge', img: st.img, from, to: from + TAU / n, rot: st.rot, x: W / 2, y: cy, vx: Math.cos(mid + st.rot) * rand(160, 320), vy: Math.sin(mid + st.rot) * rand(160, 320) - 220, r: 0, vr: rand(-6, 6) });
    }
    st.stuck.forEach(k => {
      const a = k.a + st.rot, d = R + 40;
      debris.push({ type: 'knife', k: k.k, x: W / 2 + Math.cos(a) * d, y: cy + Math.sin(a) * d, vx: Math.cos(a) * rand(120, 330), vy: Math.sin(a) * rand(120, 330) - 200, r: a - Math.PI / 2, vr: rand(-9, 9) });
    });
    chips(W / 2, cy, st.boss >= 0 ? BOSS_JUICE[st.boss] : '#d79b58', 60, 360);
    st.stuck = []; st.fruits = [];
    if (st.boss >= 0) {
      sfx.win(); save.fruit += 10;
      const reward = KNIVES.filter(k => k.boss).find(k => !save.owned.includes(k.id));
      if (reward) { save.owned.push(reward.id); banner(`${t('bossReward')}: ${reward[save.lang]}`, true); }
      persist(); timer = 2;
    }
  }

  function gameOver() {
    mode = 'over';
    save.best = Math.max(save.best, score); save.bestStage = Math.max(save.bestStage, stage); persist();
    $('#finalScore').textContent = score;
    $('#finalStage').textContent = `${t('stage')} ${stage}`;
    const b = $('#reviveBtn');
    b.hidden = revived || save.fruit < 20;
    b.innerHTML = `${t('revive')} — <span class="orange"></span>20`;
    show('over');
  }

  /* ---------- update ---------- */
  function update(dt) {
    if (mode === 'pause') return;
    shake = Math.max(0, shake - dt * 45); flash = Math.max(0, flash - dt * 2.5);
    if (st && !st.broken) {
      st.enter = Math.min(1, st.enter + dt * 4); st.bump = Math.max(0, st.bump - dt * 10);
      const [dur, target] = st.prog[st.pi];
      st.speed += (target - st.speed) * Math.min(1, dt * 5);
      st.rot += st.speed * dt;
      if ((st.pt += dt) > dur) { st.pt = 0; st.pi = (st.pi + 1) % st.prog.length; }
    }
    if (fly && mode === 'play') {
      fly.y -= 2600 * dt;
      if (fly.y - KLEN / 2 <= logY() + R - 22) impact();
    }
    if (mode === 'break' && (timer -= dt) <= 0) { stage++; mode = 'play'; save.bestStage = Math.max(save.bestStage, stage); persist(); startStage(stage); }
    if (mode === 'fail' && (timer -= dt) <= 0) gameOver();
    parts = parts.filter(p => (p.life -= dt) > 0);
    parts.forEach(p => { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; });
    debris = debris.filter(d => d.y < H + 200);
    debris.forEach(d => { d.vy += 1300 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.vr * dt; });
  }

  /* ---------- draw ---------- */
  function drawKnife(i, x, y, r) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(r);
    // obstacle knives already in the log (i = -1) are plain classic ones
    ctx.drawImage(knifeSprite(i < 0 ? 0 : i), -35 * 0.94, -95 * 0.94, 70 * 0.94, 190 * 0.94);
    ctx.restore();
  }
  const imgSize = (R + 12) * 2;
  function draw() {
    background();
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offX * scale * dpr, 0);
    if (shake) ctx.translate(rand(-shake, shake) / 2, rand(-shake, shake) / 2);
    const inGame = mode !== 'menu';
    if (inGame && st) {
      const cx = W / 2, cy = logY() - st.bump * 7;
      if (!st.broken) {
        const sc = 0.4 + 0.6 * st.enter;
        ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
        ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 16;
        disc(ctx, R - 3, '#2a1708'); ctx.shadowColor = 'transparent';
        ctx.rotate(st.rot);
        // knives first, so the log hides the embedded tips
        st.stuck.forEach(k => { const d = R + KLEN / 2 - 30; drawKnife(k.k, Math.cos(k.a) * d, Math.sin(k.a) * d, k.a - Math.PI / 2); });
        ctx.drawImage(st.img, -imgSize / 2, -imgSize / 2, imgSize, imgSize);
        st.stuck.forEach(k => { ctx.save(); ctx.rotate(k.a); ctx.fillStyle = 'rgba(30,12,0,.75)'; ctx.beginPath(); ctx.ellipse(R - 4, 0, 4, 10, 0, 0, TAU); ctx.fill(); ctx.restore(); });
        st.fruits.forEach(a => { ctx.save(); ctx.rotate(a); ctx.translate(R + 13, 0); ctx.rotate(Math.PI / 2); paintOrange(ctx); ctx.restore(); });
        ctx.restore();
        // fixed light over the rotating log
        const g = ctx.createRadialGradient(cx - 35, cy - 45, 10, cx, cy, R);
        g.addColorStop(0, 'rgba(255,240,200,.18)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
        ctx.save(); ctx.translate(0, 0); ctx.beginPath(); ctx.arc(cx, cy, R * sc, 0, TAU); ctx.fillStyle = g; ctx.fill(); ctx.restore();
      }
      if (mode === 'play' || mode === 'pause') {
        if (fly) drawKnife(knifeIndex(), cx, fly.y, 0);
        else if (st.left > 0) drawKnife(knifeIndex(), cx, restY(), 0);
      }
    }
    debris.forEach(d => {
      if (d.type === 'knife') return drawKnife(d.k, d.x, d.y, d.r);
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.r);
      if (d.type === 'wedge') {
        ctx.rotate(d.rot); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R + 10, d.from, d.to); ctx.closePath(); ctx.clip();
        ctx.drawImage(d.img, -imgSize / 2, -imgSize / 2, imgSize, imgSize);
      } else {
        ctx.beginPath(); ctx.arc(0, 0, 14, Math.PI / 2, Math.PI * 1.5, d.side > 0); ctx.closePath();
        ctx.fillStyle = '#ffb02e'; ctx.fill(); ctx.strokeStyle = '#e56a00'; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.restore();
    });
    parts.forEach(p => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.color; ctx.fillRect(-p.s, -p.s / 3, p.s * 2, p.s * 0.7); ctx.restore(); });
    ctx.globalAlpha = 1;
    if (flash > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,255,255,${flash * 0.35})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  }

  /* ---------- menu & shop ---------- */
  const preview = $('#preview').getContext('2d');
  function drawPreview(time) {
    preview.clearRect(0, 0, 240, 300);
    preview.save(); preview.translate(120, 150 + Math.sin(time / 500) * 8); preview.rotate(0.6 + Math.sin(time / 900) * 0.12);
    preview.drawImage(knifeSprite(knifeIndex()), -55, -150, 110, 299);
    preview.restore();
  }
  function renderShop() {
    $('#shopFruit').textContent = save.fruit;
    const grid = $('#grid'); grid.innerHTML = '';
    KNIVES.forEach((k, i) => {
      const owned = save.owned.includes(k.id), el = document.createElement('button');
      el.className = 'card' + (save.knife === k.id ? ' sel' : '') + (owned ? '' : ' locked');
      el.dataset.id = k.id;
      const cv = document.createElement('canvas'); cv.width = 140; cv.height = 180;
      const c = cv.getContext('2d'); c.translate(70, 90); c.rotate(0.65); c.drawImage(knifeSprite(i), -35, -95, 70, 190);
      const price = owned ? (save.knife === k.id ? t('used') : t('use')) : k.boss ? `${t('boss')} ${k.boss}` : `<span class="orange"></span>${k.price}`;
      el.append(cv);
      el.insertAdjacentHTML('beforeend', `<span>${k[save.lang]}</span><em>${price}</em>`);
      el.onclick = () => {
        if (!save.owned.includes(k.id)) {
          if (k.boss || save.fruit < k.price) { tone(160, 0.15, 'square', 0.08); return; }
          save.fruit -= k.price; save.owned.push(k.id); sfx.win();
        }
        save.knife = k.id; persist(); renderShop();
      };
      grid.append(el);
    });
  }

  function applyLang() {
    const h = document.documentElement;
    h.lang = save.lang; h.dir = save.lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
    $('.lang').textContent = save.lang === 'ar' ? 'EN' : 'ع';
    $('.sound').textContent = save.sound ? '🔊' : '🔇';
    $('#bestScore').textContent = save.best; $('#bestStage').textContent = save.bestStage;
    renderShop();
  }

  const actions = {
    play,
    lang: () => { save.lang = save.lang === 'ar' ? 'en' : 'ar'; persist(); applyLang(); },
    sound: () => { save.sound = !save.sound; persist(); applyLang(); },
    shop: () => { mode = 'menu'; renderShop(); show('shop'); },
    menu: () => { mode = 'menu'; debris = []; parts = []; st = null; applyLang(); show('menu'); },
    resume: () => { mode = resumeMode; show(); },
    revive: () => {
      if (save.fruit < 20 || revived) return;
      save.fruit -= 20; revived = true; persist(); mode = 'play'; st.left = Math.min(st.need, st.left + 1); debris = []; show(); hud();
    },
  };
  let resumeMode = 'play';
  function pause() { if (mode === 'play' || mode === 'break') { resumeMode = mode; mode = 'pause'; show('pause'); } }

  document.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a) actions[a.dataset.act](); });
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); throwKnife(); });
  addEventListener('keydown', e => { if (e.code === 'Space' && mode === 'play') { e.preventDefault(); throwKnife(); } if (e.code === 'Escape') pause(); });
  $('#pauseBtn').onclick = pause;
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  /* Android back button (called by the app wrapper). Returns false to exit. */
  window.onBack = () => {
    if (mode === 'play' || mode === 'break') { pause(); return true; }
    if (mode === 'pause') { actions.resume(); return true; }
    if (!$('#menu').hidden) return false;
    actions.menu(); return true;
  };

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    update(dt); draw();
    if (!$('#menu').hidden) drawPreview(now);
    requestAnimationFrame(loop);
  }
  applyLang(); show('menu'); requestAnimationFrame(loop);

  window.__debug = () => ({ mode, stage, score, fly: !!fly, st });
})();
