/* Diva ile Çirkin — oyun: durum, odalar, bakım, konuşma, kenardan bakma, buluşma, kayıt ve sesler. */
(function () {
  'use strict';
  const C = window.CIZ, SOZ = window.SOZ, GAMES = window.OYUNLAR;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 100 : b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const now = () => performance.now();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const motion = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // aynı lafı üst üste söylemesin
  const lastPick = new WeakMap();
  function pick(list) {
    if (!list || !list.length) return '';
    if (list.length === 1) return list[0];
    const prev = lastPick.get(list);
    let i;
    do { i = Math.floor(Math.random() * list.length); } while (i === prev);
    lastPick.set(list, i);
    return list[i];
  }

  // ------------------------------------------------------------------ sabitler
  const KEY = 'diva-cirkin-v1';
  const KINDS = ['diva', 'cirkin'];
  const NAME = { diva: 'Diva', cirkin: 'Çirkin' };
  const OTHER = { diva: 'cirkin', cirkin: 'diva' };
  const STATS = [
    { id: 'tok', name: 'Tokluk' }, { id: 'temiz', name: 'Temizlik' },
    { id: 'enerji', name: 'Enerji' }, { id: 'keyif', name: 'Keyif' }
  ];
  const ROOMS = [
    { id: 'mutfak', name: 'Mutfak' }, { id: 'banyo', name: 'Banyo' }, { id: 'yatak', name: 'Yatak' },
    { id: 'oyun', name: 'Oyun' }, { id: 'dolap', name: 'Dolap' }, { id: 'bulusma', name: 'Buluşma' }
  ];
  const HINT = {
    mutfak: 'Yiyeceği basılı tutup ağzına sürükle ya da dokun.',
    banyo: 'Sabunu seç, parmağınla böceği köpürt, sonra duş.',
    yatak: 'Işığı kapatınca uyur, enerjisi dolar.',
    oyun: 'Oyna, altın kazan. Altınla yemek ve aksesuar alırsın.',
    dolap: 'Aksesuar al ve tak. Diva her şeyi takmaz.',
    bulusma: 'Çirkin, Diva\'nın gönlünü çalmaya çalışıyor. Bir hamle seç.'
  };
  // fiyat altın; tok, keyif artışı; kir: temizlikten düşer
  const FOODS = [
    { id: 'cay', name: 'Çay', price: 3, tok: 8, keyif: 6, diva: true },
    { id: 'makaron', name: 'Makaron', price: 8, tok: 14, keyif: 5, diva: true },
    { id: 'kebap', name: 'Kebap', price: 12, tok: 24, keyif: 5, diva: true },
    { id: 'baklava', name: 'Baklava', price: 10, tok: 16, keyif: 8, diva: true },
    { id: 'cilek', name: 'Çilek', price: 5, tok: 10, keyif: 3, diva: true },
    { id: 'smoothie', name: 'Smoothie', price: 9, tok: 14, keyif: 4, diva: true, cirkin: false },
    { id: 'latte', name: 'Latte', price: 7, tok: 8, keyif: 8, diva: true },
    { id: 'ayran', name: 'Ayran', price: 4, tok: 10, keyif: 4 },
    { id: 'kirinti', name: 'Kırıntı', price: 1, tok: 6, keyif: 2, junk: true },
    { id: 'simit', name: 'Bayat simit', price: 2, tok: 14, keyif: 2, junk: true },
    { id: 'pizza', name: 'Çöp pizza', price: 3, tok: 22, keyif: 4, junk: true, kir: 4 },
    { id: 'lahmacun', name: 'Lahmacun', price: 6, tok: 26, keyif: 5, junk: true },
    { id: 'kokorec', name: 'Kokoreç', price: 7, tok: 28, keyif: 5, junk: true, kir: 3 },
    { id: 'muz', name: 'Muz kabuğu', price: 0, tok: 4, keyif: 1, junk: true, kir: 2 }
  ];
  const ITEMS = ['fiyonk', 'tac', 'cicek', 'parti', 'kasket', 'gunes', 'kalp', 'inek', 'inci', 'papyon', 'fular', 'zincir'];
  const DIVA_NO = ['kasket', 'zincir', 'inek', 'parti'];
  const NICE = ['tac', 'papyon', 'fular', 'cicek', 'inci', 'fiyonk', 'kalp'];
  const ACTS = [
    { id: 'iltifat', name: 'İltifat et', price: 0, gain: 2, pose: 'wave' },
    { id: 'cicek', name: 'Çiçek ver', price: 10, gain: 6, pose: 'flower' },
    { id: 'cay', name: 'Çay ısmarla', price: 5, gain: 4, pose: 'wave' },
    { id: 'sarki', name: 'Şarkı söyle', price: 0, gain: null, pose: 'up' },
    { id: 'mesaj', name: 'Mesaj at', price: 0, gain: 0, pose: 'rest' },
    { id: 'goz', name: 'Göz kırp', price: 0, gain: -2, pose: 'rest' }
  ];
  const MILESTONES = [10, 25, 50, 75, 100];
  const GAME_NAME = { terlik: 'Terlik Yağmuru', cay: 'Çay Doldur', esle: 'Eşini Bul' };
  // seviye için gereken puan; her seviyede biraz artar
  const needXp = (lv) => 30 + (lv - 1) * 15;
  const lvReward = (lv) => 10 + lv * 5;
  // günlük hediye: art arda gelinen güne göre (7. gün en büyüğü)
  const GIFTS = [10, 15, 20, 25, 30, 40, 60];
  // saniyede düşüş
  const RATE = { tok: 0.016, temiz: 0.01, enerji: 0.012, keyif: 0.014 };

  // ------------------------------------------------------------------ durum
  function fresh() {
    return {
      v: 1, coins: 60, active: 'diva', room: 'mutfak', love: 0, ms: [], owned: ['fiyonk'], sound: true, vib: true,
      best: { terlik: 0, cay: 0, esle: 0 }, hints: [], daily: { last: '', streak: 0 }, t: Date.now(),
      bugs: {
        diva: { tok: 56, temiz: 74, enerji: 82, keyif: 62, asleep: false, lv: 1, xp: 0, wear: { bas: 'fiyonk', goz: null, boyun: null } },
        cirkin: { tok: 40, temiz: 22, enerji: 66, keyif: 86, asleep: false, lv: 1, xp: 0, wear: { bas: null, goz: null, boyun: null } }
      }
    };
  }
  let S = fresh();
  const num = (v) => typeof v === 'number' && isFinite(v);
  function merge(d) {
    const s = fresh();
    if (!d || typeof d !== 'object' || d.v !== 1) return s;
    if (num(d.coins)) s.coins = Math.max(0, Math.floor(d.coins));
    if (KINDS.includes(d.active)) s.active = d.active;
    if (ROOMS.some((r) => r.id === d.room)) s.room = d.room;
    if (num(d.love)) s.love = clamp(d.love);
    if (Array.isArray(d.ms)) s.ms = d.ms.filter((n) => MILESTONES.includes(n));
    if (Array.isArray(d.owned)) s.owned = d.owned.filter((id) => typeof id === 'string' && C.ACC[id]);
    if (!s.owned.includes('fiyonk')) s.owned.push('fiyonk');
    s.sound = d.sound !== false;
    s.vib = d.vib !== false;
    if (d.best) for (const g of ['terlik', 'cay', 'esle']) if (num(d.best[g])) s.best[g] = Math.max(0, d.best[g]);
    if (Array.isArray(d.hints)) s.hints = d.hints.filter((x) => typeof x === 'string');
    if (d.daily && typeof d.daily.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.daily.last)) s.daily.last = d.daily.last;
    if (d.daily && num(d.daily.streak)) s.daily.streak = clamp(Math.floor(d.daily.streak), 0, 7);
    if (num(d.t)) s.t = d.t;
    for (const k of KINDS) {
      const src = d.bugs && d.bugs[k];
      if (!src) continue;
      const dst = s.bugs[k];
      for (const st of STATS) if (num(src[st.id])) dst[st.id] = clamp(src[st.id]);
      dst.asleep = !!src.asleep;
      if (num(src.lv)) dst.lv = clamp(Math.floor(src.lv), 1, 999);
      if (num(src.xp)) dst.xp = clamp(src.xp, 0, needXp(dst.lv) - 1);
      if (src.wear) {
        for (const slot of ['bas', 'goz', 'boyun']) {
          const id = src.wear[slot];
          dst.wear[slot] = id && C.ACC[id] && C.ACC[id].slot === slot && s.owned.includes(id) ? id : null;
        }
      }
    }
    return s;
  }
  // sayfa kapalıyken geçen zaman: yavaş düşer, 8'in altına inmez; uyuyan dinlenir
  function offline(s) {
    const sec = clamp((Date.now() - s.t) / 1000, 0, 3 * 86400);
    if (sec < 5) return;
    for (const k of KINDS) {
      const b = s.bugs[k];
      if (b.asleep) { b.enerji = clamp(b.enerji + 2.4 * sec); if (b.enerji >= 100) b.asleep = false; }
      for (const st of ['tok', 'temiz', 'keyif', 'enerji']) {
        if (st === 'enerji' && b.asleep) continue;
        b[st] = Math.max(Math.min(b[st], 8), b[st] - RATE[st] * 0.35 * sec);
      }
    }
  }
  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 300);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    S.t = Date.now();
    const str = JSON.stringify(S);
    try { localStorage.setItem(KEY, str); } catch (e) { /* tarayıcı izin vermiyor */ }
    // Android uygulamasında kayıt ayrıca telefona yazılır (uygulama aniden kapansa da kaybolmasın)
    try { if (window.DivaApp && window.DivaApp.yaz) window.DivaApp.yaz(str); } catch (e) { /* uygulama yok */ }
  }
  // iki kayıttan yenisini seçer: tarayıcıdaki ve (varsa) Android uygulamasındaki
  function loadSaved() {
    const ok = (x) => x && typeof x === 'object' && x.v === 1;
    let a = null, b = null;
    try { a = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { a = null; }
    try { if (window.DivaApp && window.DivaApp.oku) b = JSON.parse(window.DivaApp.oku() || 'null'); } catch (e) { b = null; }
    if (ok(a) && ok(b)) return (num(b.t) ? b.t : 0) > (num(a.t) ? a.t : 0) ? b : a;
    return ok(a) ? a : ok(b) ? b : null;
  }
  // titreşim (telefonda; ayarlardan kapatılabilir)
  function vib(p) {
    if (!S.vib || !navigator.vibrate) return;
    try { navigator.vibrate(p); } catch (e) { /* desteklemiyor */ }
  }

  // ------------------------------------------------------------------ sesler (Web Audio ile üretilir)
  const SND = {
    ctx: null, out: null, on: true, pour: null,
    init() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try {
          this.ctx = new AC();
          this.out = this.ctx.createGain();
          this.out.gain.value = 0.55;
          this.out.connect(this.ctx.destination);
        } catch (e) { this.ctx = null; return; }
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    },
    ok() { return this.on && this.ctx && this.ctx.state === 'running'; },
    tone(freq, dur, type, vol, to, delay) {
      if (!this.ok()) return;
      const c = this.ctx, t = c.currentTime + (delay || 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.out);
      o.start(t); o.stop(t + dur + 0.03);
    },
    noiseBuf() {
      if (this._nb) return this._nb;
      const c = this.ctx, b = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return (this._nb = b);
    },
    noise(dur, vol, freq, type, delay, q) {
      if (!this.ok()) return;
      const c = this.ctx, t = c.currentTime + (delay || 0);
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noiseBuf(); s.loop = true;
      f.type = type || 'lowpass'; f.frequency.value = freq || 1000; f.Q.value = q || 0.8;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.out);
      s.start(t); s.stop(t + dur + 0.05);
    },
    babble(k, n) {
      for (let i = 0; i < n; i++) {
        if (k === 'diva') this.tone(rand(560, 860), 0.075, 'triangle', 0.06, null, i * 0.085);
        else this.tone(rand(150, 260), 0.08, 'square', 0.035, null, i * 0.09);
      }
    },
    chomp() { for (let i = 0; i < 3; i++) this.noise(0.08, 0.22, 700, 'lowpass', i * 0.2); },
    yuck() { this.tone(330, 0.38, 'sawtooth', 0.05, 130); },
    pop() { this.tone(rand(480, 760), 0.07, 'sine', 0.1, 1300); },
    coin() { this.tone(988, 0.08, 'square', 0.045); this.tone(1319, 0.22, 'square', 0.045, null, 0.07); },
    click() { this.tone(700, 0.04, 'triangle', 0.06); },
    hit() { this.noise(0.16, 0.4, 420, 'lowpass'); this.tone(150, 0.2, 'sine', 0.25, 60); },
    splash() { this.noise(1.6, 0.12, 2600, 'highpass'); },
    spray() { this.noise(0.45, 0.1, 5200, 'highpass'); },
    snore() { this.noise(0.9, 0.06, 240, 'bandpass', 0, 3); },
    love() { this.tone(784, 0.14, 'sine', 0.09); this.tone(988, 0.14, 'sine', 0.09, null, 0.12); this.tone(1175, 0.32, 'sine', 0.09, null, 0.24); },
    fail() { this.tone(240, 0.28, 'square', 0.04, 150); },
    levelUp() { [523, 659, 784, 1047].forEach((fq, i) => this.tone(fq, i === 3 ? 0.36 : 0.14, 'triangle', 0.08, null, i * 0.1)); },
    suspend() { this.pourOff(); if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); },
    resume() { if (this.on && this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); },
    pourOn() {
      if (!this.ok() || this.pour) return;
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noiseBuf(); s.loop = true;
      f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.2;
      g.gain.value = 0.12;
      s.connect(f); f.connect(g); g.connect(this.out); s.start();
      this.pour = { s, g };
    },
    pourOff() {
      if (!this.pour) return;
      const p = this.pour;
      this.pour = null;
      try { p.g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05); p.s.stop(this.ctx.currentTime + 0.3); } catch (e) { /* zaten durdu */ }
    }
  };

  // ------------------------------------------------------------------ DOM
  const el = {};
  const statEls = {};
  function buildStatic() {
    Object.assign(el, {
      app: $('#app'), stage: $('#stage'), room: $('#room'), shadow: $('#shadow'), bugs: $('#bugs'), peek: $('#peek'), peekIn: $('#peekIn'),
      fx: $('#fx'), night: $('#night'), fx2: $('#fx2'), wrap: $('#wrap'), tray: $('#tray'), nav: $('#rooms'), coins: $('#coins'),
      stats: $('#stats'), toast: $('#toast'), menu: $('#btnMenu'), modal: $('#modal'), sheet: $('#modal .sheet'), mTitle: $('#mTitle'), mBody: $('#mBody'), mClose: $('#mClose'),
      bub: { diva: $('#bubDiva'), cirkin: $('#bubCirkin') }, who: { diva: $('#whoDiva'), cirkin: $('#whoCirkin') }
    });
    $('#gdefs').innerHTML = C.defs();
    el.stats.innerHTML = STATS.map((s) => '<div class="stat st-' + s.id + '" role="meter" aria-label="' + s.name + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="si">' + C.icon(s.id) + '</span><span class="sbar"><i></i></span><span class="sl">' + s.name + '</span></div>').join('');
    for (const s of STATS) {
      const root = el.stats.querySelector('.st-' + s.id);
      statEls[s.id] = { root, bar: root.querySelector('i') };
    }
    el.nav.innerHTML = ROOMS.map((r, i) => '<button type="button" data-room="' + r.id + '" title="' + r.name + ' (' + (i + 1) + ')">' + C.icon(r.id) + '<span>' + r.name + '</span></button>').join('');
    el.menu.innerHTML = C.icon('menu');
    $('#coinIcon').innerHTML = C.coin(22);
    el.mClose.innerHTML = C.icon('kapat');
  }

  // ------------------------------------------------------------------ yüz ve çizim
  const tf = { diva: null, cirkin: null }; // geçici yüz ifadesi
  const bugEls = {};
  const peek = { on: false, kind: null, side: 'r', x: 0, y: 290, rot: 0 };
  function faceOf(k) {
    const b = S.bugs[k];
    const o = { wear: b.wear, dirt: b.temiz < 70 ? Math.round((70 - b.temiz) / 7) / 10 : 0 };
    if (b.asleep) {
      o.mouth = 'sleep';
      if (k === 'diva') o.mask = true; else o.eyes = { L: 1 };
      o.pose = 'rest';
      return o;
    }
    const low = Math.min(b.tok, b.temiz, b.enerji, b.keyif);
    if (k === 'diva') {
      const phone = S.room === 'bulusma' || (S.room !== 'banyo' && b.keyif >= 35 && low >= 20);
      o.pose = phone ? 'phone' : 'hip';
      o.eyes = phone ? { gx: -6, gy: -3 } : { gx: 5, gy: -2 };
    } else {
      o.pose = 'rest';
      o.eyes = { gx: 0, gy: 2 };
      if (S.room === 'bulusma' && !S.bugs.diva.asleep) { o.eyes = { mode: 'heart' }; o.blush = true; o.mouth = 'smile'; }
    }
    if (b.enerji < 20) o.eyes = Object.assign({}, o.eyes, { L: 0.62 });
    if (low < 20 && S.room !== 'bulusma') { o.mouth = 'sad'; o.eyes = Object.assign({}, o.eyes, { brow: 'sad' }); }
    const t = tf[k];
    if (t) for (const key in t.o) o[key] = t.o[key];
    return o;
  }
  const FACE = {
    happy: (k) => k === 'diva' ? { eyes: { mode: 'happy' }, mouth: 'smile', pose: 'hip' } : { eyes: { mode: 'happy' }, mouth: 'smile' },
    roll: (k) => k === 'diva' ? { eyes: { L: 0.16, gx: 2, gy: -10, brow: 'up' }, mouth: 'pout', pose: 'hip' } : { eyes: { L: 0.5, brow: 'angry' }, mouth: 'yuck' },
    angry: (k) => k === 'diva' ? { eyes: { L: 0.45, gx: 0, gy: 0, brow: 'angry' }, mouth: 'pout', pose: 'hip' } : { eyes: { L: 0.45, brow: 'angry' }, mouth: 'sad' },
    look: (k) => k === 'diva' ? { eyes: { L: 0.3, gx: 0, gy: 0, brow: 'up' }, mouth: 'idle', pose: 'hip' } : { eyes: { gx: 0, gy: 0, mode: 'wide' }, mouth: 'smile' },
    love: () => ({ eyes: { mode: 'heart' }, mouth: 'smile', blush: true }),
    chew: (k) => k === 'diva' ? { eyes: { mode: 'happy' }, mouth: 'chew', pose: 'hip' } : { eyes: { mode: 'happy' }, mouth: 'chew' },
    open: (k) => k === 'diva' ? { eyes: { L: 0.1, gx: 0, gy: 4, brow: 'up' }, mouth: 'open', pose: 'hip' } : { eyes: { mode: 'wide', gy: 6 }, mouth: 'open' }
  };
  function setFace(k, o, ms) {
    if (tf[k]) clearTimeout(tf[k].timer);
    tf[k] = { o, timer: setTimeout(() => { tf[k] = null; drawBug(k); drawPeek(); }, ms || 1600) };
    drawBug(k);
    drawPeek();
  }
  function placeOf(k) {
    if (S.room === 'bulusma') return k === 'diva' ? { x: 328, y: 412, s: 0.5 } : { x: S.ms.includes(75) ? 200 : 72, y: 412, s: 0.5 };
    return { x: 200, y: 488, s: 0.82 };
  }
  const shown = (k) => S.room === 'bulusma' || S.active === k;
  // kokusu ve sinekleri: böceğin üstüne eklenir
  function stinkMarkup(b) {
    let s = '';
    if (b.temiz < 35) {
      s += '<g class="stink">' + [-118, 110, -80].map((x, i) => '<path style="animation-delay:' + (i * 0.7) + 's" d="M' + x + ',-120 q-10,-14 0,-28 q10,-14 0,-28 q-10,-14 0,-28" stroke="#86b33a" stroke-width="5" fill="none" stroke-linecap="round"/>').join('') + '</g>';
    }
    if (b.temiz < 20 && motion) {
      s += [0, 1].map((i) => '<g><animateMotion dur="' + (2.4 + i * 0.9) + 's" repeatCount="indefinite" path="M' + (i ? -150 : 150) + ',-330 C' + (i ? -150 : 150) + ',-420 ' + (i ? 120 : -120) + ',-420 ' + (i ? 120 : -120) + ',-330 C' + (i ? 120 : -120) + ',-240 ' + (i ? -150 : 150) + ',-240 ' + (i ? -150 : 150) + ',-330Z"/><ellipse cx="-5" cy="-6" rx="7" ry="4.5" fill="#d9f2ff" opacity=".85"/><ellipse cx="5" cy="-6" rx="7" ry="4.5" fill="#d9f2ff" opacity=".85"/><circle r="6" fill="#222"/></g>').join('');
    }
    return s;
  }
  function renderBugs() {
    el.bugs.textContent = '';
    el.shadow.textContent = '';
    for (const k of ['cirkin', 'diva']) {
      delete bugEls[k];
      if (!shown(k)) continue;
      const p = placeOf(k);
      if (S.room !== 'bulusma') el.shadow.innerHTML = '<ellipse cx="' + p.x + '" cy="' + (p.y + 2) + '" rx="' + Math.round(150 * p.s) + '" ry="' + Math.round(16 * p.s) + '" fill="#000" opacity=".16"/>';
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'bugwrap');
      g.setAttribute('transform', 'translate(' + p.x + ',' + p.y + ') scale(' + p.s + ')');
      const tw = document.createElementNS(NS, 'g');
      tw.setAttribute('class', 'tw');
      g.appendChild(tw);
      el.bugs.appendChild(g);
      bugEls[k] = { wrap: g, tw, key: '', p };
      drawBug(k);
    }
  }
  function drawBug(k) {
    const b = bugEls[k];
    if (!b) return;
    const o = faceOf(k), bug = S.bugs[k];
    const key = JSON.stringify(o) + (bug.temiz < 20 ? 2 : bug.temiz < 35 ? 1 : 0);
    if (key === b.key) return;
    b.key = key;
    b.tw.innerHTML = C.bug(k, o) + stinkMarkup(bug);
  }

  // ------------------------------------------------------------------ küçük canlandırmalar
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  function tween(ms, fn) {
    return new Promise((res) => {
      const t0 = now();
      const step = () => {
        const t = Math.min(1, (now() - t0) / ms);
        fn(t);
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }
  function anim(k, type) {
    const b = bugEls[k];
    if (!b || !motion) return Promise.resolve();
    const tw = b.tw;
    const done = () => tw.removeAttribute('transform');
    if (type === 'hop') return tween(560, (t) => tw.setAttribute('transform', 'translate(0,' + (-Math.sin(t * Math.PI) * 46).toFixed(1) + ')')).then(done);
    if (type === 'squish') return tween(380, (t) => { const s = Math.sin(t * Math.PI); tw.setAttribute('transform', 'scale(' + (1 + s * 0.07).toFixed(3) + ',' + (1 - s * 0.09).toFixed(3) + ')'); }).then(done);
    if (type === 'shake') return tween(560, (t) => tw.setAttribute('transform', 'rotate(' + (Math.sin(t * Math.PI * 6) * (1 - t) * 6).toFixed(2) + ' 0 -300)')).then(done);
    if (type === 'faint') {
      return tween(520, (t) => tw.setAttribute('transform', 'rotate(' + (-78 * ease(t)).toFixed(1) + ' -60 0)'))
        .then(() => sleep(1500))
        .then(() => tween(520, (t) => tw.setAttribute('transform', 'rotate(' + (-78 * (1 - ease(t))).toFixed(1) + ' -60 0)')))
        .then(done);
    }
    return Promise.resolve();
  }
  function fxAdd(markup, life, layer) {
    const g = document.createElementNS(NS, 'g');
    g.innerHTML = markup;
    (layer || el.fx).appendChild(g);
    setTimeout(() => g.remove(), life || 1500);
    return g;
  }
  function headTop(k) {
    const b = bugEls[k];
    return b ? { x: b.p.x, y: b.p.y - 438 * b.p.s, s: b.p.s } : { x: 200, y: 130, s: 0.82 };
  }
  function mouthAt(k) {
    const b = bugEls[k];
    if (!b) return { x: 200, y: 260 };
    return { x: b.p.x, y: b.p.y - (k === 'diva' ? 278 : 282) * b.p.s };
  }
  function hearts(k, n) {
    const h = headTop(k);
    let s = '';
    for (let i = 0; i < (n || 5); i++) {
      const x = h.x + rand(-70, 70) * h.s / 0.82, y = h.y + rand(10, 60);
      s += '<g class="rise" style="animation-delay:' + (i * 0.12).toFixed(2) + 's">' + C.heart(x, y, rand(7, 12), '#ff4f7b', '#b3123f') + '</g>';
    }
    fxAdd(s, 2200);
  }
  function sparkle(k, n, color) {
    const b = bugEls[k];
    if (!b) return;
    let s = '';
    for (let i = 0; i < (n || 7); i++) {
      const x = b.p.x + rand(-130, 130) * b.p.s, y = b.p.y - rand(40, 430) * b.p.s, r = rand(5, 10);
      s += '<path class="twinkle" style="animation-delay:' + (i * 0.08).toFixed(2) + 's;transform-origin:' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px" d="M' + x.toFixed(1) + ',' + (y - r).toFixed(1) + ' L' + (x + r * 0.28).toFixed(1) + ',' + (y - r * 0.28).toFixed(1) + ' L' + (x + r).toFixed(1) + ',' + y.toFixed(1) + ' L' + (x + r * 0.28).toFixed(1) + ',' + (y + r * 0.28).toFixed(1) + ' L' + x.toFixed(1) + ',' + (y + r).toFixed(1) + ' L' + (x - r * 0.28).toFixed(1) + ',' + (y + r * 0.28).toFixed(1) + ' L' + (x - r).toFixed(1) + ',' + y.toFixed(1) + ' L' + (x - r * 0.28).toFixed(1) + ',' + (y - r * 0.28).toFixed(1) + 'Z" fill="' + (color || '#fff6b0') + '" stroke="#e0a31a" stroke-width="1.2"/>';
    }
    fxAdd(s, 1400);
  }
  function crumbs(k, color) {
    const m = mouthAt(k);
    let s = '';
    for (let i = 0; i < 7; i++) s += '<circle class="crumb" style="animation-delay:' + (i * 0.1).toFixed(2) + 's;--dx:' + rand(-30, 30).toFixed(0) + 'px" cx="' + (m.x + rand(-14, 14)).toFixed(1) + '" cy="' + (m.y + 6).toFixed(1) + '" r="' + rand(2, 3.6).toFixed(1) + '" fill="' + (color || '#d49a5a') + '"/>';
    fxAdd(s, 1600);
  }

  // ------------------------------------------------------------------ konuşma balonları
  let lastTalk = 0, talkEnd = 0;
  const talkTimer = { diva: 0, cirkin: 0 };
  function speakerEl(k) {
    if (peek.on && peek.kind === k) return el.peek;
    return bugEls[k] ? bugEls[k].wrap : null;
  }
  function anchor(k) {
    if (peek.on && peek.kind === k) return { x: peek.x + (peek.side === 'r' ? -24 : 24), y: peek.y - 112 };
    const b = bugEls[k];
    return b ? headTop(k) : null;
  }
  function toWrap(x, y) {
    const m = el.stage.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = el.stage.createSVGPoint();
    p.x = x; p.y = y;
    const q = p.matrixTransform(m), r = el.wrap.getBoundingClientRect();
    return { x: q.x - r.left, y: q.y - r.top };
  }
  function position(k) {
    const bub = el.bub[k];
    if (!bub.classList.contains('show')) return;
    const a = anchor(k);
    if (!a) { bub.classList.remove('show'); return; }
    const p = toWrap(a.x, a.y);
    const W = el.wrap.clientWidth, w = bub.offsetWidth, h = bub.offsetHeight;
    const left = clamp(p.x - w / 2, 8, Math.max(8, W - w - 8));
    const top = Math.max(8, p.y - h - 14);
    bub.style.left = left.toFixed(0) + 'px';
    bub.style.top = top.toFixed(0) + 'px';
    bub.style.setProperty('--tail', clamp(p.x - left, 24, w - 24).toFixed(0) + 'px');
  }
  function say(k, text, opt) {
    opt = opt || {};
    return new Promise((done) => {
      if (!text) { done(); return; }
      const bub = el.bub[k], other = el.bub[OTHER[k]];
      if (!opt.keep) { other.classList.remove('show'); }
      bub.querySelector('p').textContent = text;
      bub.classList.remove('show');
      void bub.offsetWidth; // canlandırma baştan başlasın
      bub.classList.add('show');
      position(k);
      const dur = clamp(1000 + text.length * 52, 1900, 5600);
      talkEnd = Math.max(talkEnd, now() + dur);
      const sp = speakerEl(k);
      if (sp) {
        sp.classList.add('talk');
        clearTimeout(talkTimer[k]);
        talkTimer[k] = setTimeout(() => { const e = speakerEl(k); if (e) e.classList.remove('talk'); if (sp) sp.classList.remove('talk'); }, clamp(text.length * 48, 700, 3600));
      }
      SND.babble(k, Math.min(9, 2 + Math.floor(text.length / 9)));
      if (opt.face) setFace(k, opt.face, Math.max(dur, opt.faceMs || 0));
      clearTimeout(bub._t);
      bub._t = setTimeout(() => bub.classList.remove('show'), dur + 700);
      lastTalk = now();
      setTimeout(done, dur);
    });
  }
  function hideBubbles() { for (const k of KINDS) el.bub[k].classList.remove('show'); }
  let toastT = 0;
  function toast(text, ms) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.toast.classList.remove('show'), ms || 2600);
  }

  // ------------------------------------------------------------------ seviye
  // altın hemen verilir; kutlama, böcek o an konuşmuyorsa gösterilir
  let lvQueue = [];
  function gainXp(k, n) {
    const b = S.bugs[k];
    b.xp += n;
    while (b.xp >= needXp(b.lv)) {
      b.xp -= needXp(b.lv);
      b.lv++;
      const reward = lvReward(b.lv);
      S.coins += reward;
      lvQueue.push({ k, lv: b.lv, reward });
    }
    updateWho();
  }
  function announceLevel() {
    const e = lvQueue.shift();
    if (!e) return;
    toast(NAME[e.k] + ' ' + e.lv + '. seviyeye çıktı! +' + e.reward + ' altın', 3800);
    SND.levelUp();
    vib([40, 60, 80]);
    const btn = el.who[e.k];
    btn.classList.remove('lvup');
    void btn.offsetWidth;
    btn.classList.add('lvup');
    if (bugEls[e.k] && !S.bugs[e.k].asleep) {
      sparkle(e.k, 12);
      hearts(e.k, 4);
      anim(e.k, 'hop');
      say(e.k, pick(SOZ[e.k].seviye), { face: FACE.happy(e.k) });
    }
    updateStats();
  }

  // ------------------------------------------------------------------ oda, ışık, menüler
  function renderRoom() {
    el.room.innerHTML = C.room(S.room, { close: S.ms.includes(75) });
    el.stage.setAttribute('aria-label', NAME[S.active] + ', ' + ROOMS.find((r) => r.id === S.room).name.toLowerCase());
  }
  function renderLights() {
    const off = S.room === 'yatak' && S.bugs[S.active].asleep;
    el.stage.classList.toggle('off', off);
  }
  function renderNav() {
    for (const b of el.nav.querySelectorAll('button')) {
      if (b.dataset.room === S.room) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
  }
  function renderAvatars() {
    for (const k of KINDS) {
      const w = S.bugs[k].wear;
      el.who[k].querySelector('.av').innerHTML = '<svg viewBox="-104 -432 208 196" aria-hidden="true">' + C.head(k, { wear: { bas: w.bas, goz: w.goz }, eyes: k === 'diva' ? { gx: 2 } : { gy: 0 }, mouth: 'idle' }) + '</svg>';
    }
  }
  const whoCache = { diva: '', cirkin: '' };
  function updateWho() {
    for (const k of KINDS) {
      const b = S.bugs[k], btn = el.who[k];
      btn.setAttribute('aria-pressed', S.active === k ? 'true' : 'false');
      const need = Math.min(b.tok, b.temiz, b.enerji, b.keyif) < 25 && !b.asleep;
      btn.classList.toggle('need', need);
      btn.classList.toggle('sleeping', b.asleep);
      const pct = Math.round(b.xp / needXp(b.lv) * 100);
      const key = b.lv + '|' + pct + '|' + need + '|' + b.asleep;
      if (whoCache[k] === key) continue;
      whoCache[k] = key;
      btn.querySelector('.lv').textContent = b.lv;
      btn.querySelector('.xpb i').style.width = pct + '%';
      btn.setAttribute('aria-label', NAME[k] + ', ' + b.lv + '. seviye' + (b.asleep ? ', uyuyor' : need ? ', bakım istiyor' : ''));
    }
  }
  function updateStats() {
    const b = S.bugs[S.active];
    for (const s of STATS) {
      const v = Math.round(b[s.id]), e = statEls[s.id];
      e.bar.style.width = v + '%';
      e.root.classList.toggle('low', v < 25);
      e.root.setAttribute('aria-valuenow', v);
    }
    if (el.coins.textContent !== String(S.coins)) {
      const up = Number(el.coins.textContent) < S.coins;
      el.coins.textContent = S.coins;
      if (up) { const p = el.coins.parentNode; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
    }
    el.app.dataset.who = S.active;
  }
  const priceTag = (p) => p ? '<span class="pr">' + C.coin(16) + p + '</span>' : '<span class="pr free">Bedava</span>';
  function renderTray() {
    const k = S.active, b = S.bugs[k];
    let h = '';
    el.tray.dataset.room = S.room;
    if (S.room === 'mutfak') {
      h = '<div class="scroller" id="foods">' + FOODS.map((f) => '<button type="button" class="card food" data-food="' + f.id + '" aria-label="' + f.name + ', ' + (f.price ? f.price + ' altın' : 'bedava') + '"><span class="pic">' + C.foodIcon(f.id) + '</span><span class="nm">' + f.name + '</span>' + priceTag(f.price) + '</button>').join('') + '</div>';
    } else if (S.room === 'banyo') {
      h = '<div class="tools">'
        + '<button type="button" class="tool" data-tool="sabun" aria-pressed="' + (tool === 'sabun') + '">' + C.icon('sabun') + '<span>Sabun</span></button>'
        + '<button type="button" class="tool" data-tool="dus">' + C.icon('dus') + '<span>Duş</span></button>'
        + '<button type="button" class="tool" data-tool="parfum">' + C.icon('parfum') + '<span>Parfüm</span></button></div>';
    } else if (S.room === 'yatak') {
      h = '<div class="bed"><button type="button" class="big lampbtn" data-act="lamba">' + C.icon('lamba') + '<span>' + (b.asleep ? 'Işığı aç' : 'Işığı kapat') + '</span></button><p class="note">' + (b.asleep ? NAME[k] + ' uyuyor. Enerjisi doluyor.' : 'Uyurken enerjisi dolar.') + '</p></div>';
    } else if (S.room === 'oyun') {
      const gcard = (id, pic, sub) => '<button type="button" class="gcard" data-game="' + id + '" aria-label="' + GAME_NAME[id] + ', ' + sub + ', en iyi puan ' + S.best[id] + '"><span class="pic"><svg viewBox="0 0 64 64" aria-hidden="true">' + pic + '</svg></span><span class="gt"><b>' + GAME_NAME[id] + '</b><small>En iyi ' + S.best[id] + '</small></span></button>';
      h = '<div class="games">'
        + gcard('terlik', '<g transform="translate(32,32) rotate(-30)"><path d="M0,-26 C17,-26 16,0 12,12 C10,25 -10,25 -12,12 C-16,0 -17,-26 0,-26Z" fill="#e8434f" stroke="#a3202c" stroke-width="3"/><path d="M-15,-13 Q0,-26 15,-13 L15,-4 Q0,-15 -15,-4Z" fill="#a3202c"/></g>', 'terlikten kaç')
        + gcard('cay', C.teaGlass(32, 58, 1.08), 'çizgiye kadar doldur')
        + gcard('esle', '<g transform="rotate(-14 22 34)"><rect x="8" y="14" width="28" height="38" rx="6" fill="#ff5d9e" stroke="#3d2214" stroke-width="3"/>' + C.heart(22, 34, 7, '#fff', 'none') + '</g><g transform="rotate(12 42 32)"><rect x="28" y="12" width="28" height="38" rx="6" fill="#fff" stroke="#3d2214" stroke-width="3"/><g transform="translate(29,18) scale(.42)">' + C.foodIcon('cilek').replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g></g>', 'aynı iki kartı bul')
        + '</div>';
    } else if (S.room === 'dolap') {
      h = '<div class="scroller" id="items">' + ITEMS.map((id) => {
        const A = C.ACC[id], owned = S.owned.includes(id), on = b.wear[A.slot] === id;
        const tag = on ? '<span class="pr on">Takılı</span>' : owned ? '<span class="pr free">Senin</span>' : priceTag(A.price);
        return '<button type="button" class="card item' + (on ? ' on' : '') + '" data-item="' + id + '" aria-pressed="' + on + '" aria-label="' + A.name + (on ? ', takılı' : owned ? ', senin' : ', ' + A.price + ' altın') + '"><span class="pic">' + C.accIcon(id) + '</span><span class="nm">' + A.name + '</span>' + tag + '</button>';
      }).join('') + '</div>';
    } else if (S.room === 'bulusma') {
      const d = S.bugs.diva, c = S.bugs.cirkin;
      h = '<div class="love"><div class="lrow"><span class="ll">Diva\'nın ilgisi</span><span class="lbar"><i id="loveBar" style="width:' + S.love + '%"></i></span><b id="loveNum">%' + Math.round(S.love) + '</b></div>'
        + '<div class="lrow fake"><span class="ll">Çirkin\'e göre</span><span class="lbar"><i style="width:100%"></i></span><b>%100</b></div></div>';
      if (d.asleep || c.asleep) {
        const who = d.asleep ? 'diva' : 'cirkin';
        h += '<div class="sleepy"><p>' + NAME[who] + ' uyuyor. Buluşma için uyandır.</p><button type="button" class="big" data-wake="' + who + '">Uyandır</button></div>';
      } else {
        h += '<div class="scroller acts">' + ACTS.map((a) => '<button type="button" class="act" data-date="' + a.id + '"' + (dateBusy ? ' disabled' : '') + '><span>' + a.name + '</span>' + priceTag(a.price) + '</button>').join('') + '</div>';
      }
    }
    el.tray.innerHTML = h;
  }
  function renderAll() {
    renderRoom();
    renderBugs();
    renderLights();
    renderTray();
    renderNav();
    updateStats();
    updateWho();
    hideBubbles();
    if (peek.on) endPeekNow();
  }

  // ------------------------------------------------------------------ gezinme
  function setActive(k) {
    if (S.active === k) return;
    stopDate();
    SND.click();
    S.active = k;
    stopTool();
    if (S.bugs[k].asleep && S.room !== 'bulusma') S.room = 'yatak';
    renderAll();
    if (!S.bugs[k].asleep) say(k, pick(SOZ[k].merhaba));
    save();
  }
  function goRoom(id) {
    if (S.room === id) return;
    stopDate();
    SND.click();
    const k = S.active, b = S.bugs[k];
    stopTool();
    S.room = id;
    renderAll();
    if (b.asleep && id !== 'yatak' && id !== 'bulusma') wake(k, b.enerji < 60);
    if (!S.hints.includes(id)) { S.hints.push(id); toast(HINT[id], 4200); }
    save();
  }

  // ------------------------------------------------------------------ dürtme
  function poke(k) {
    const b = S.bugs[k];
    if (b.asleep) { wake(k, b.enerji < 70); return; }
    anim(k, 'squish');
    SND.pop();
    b.keyif = clamp(b.keyif + (k === 'diva' ? 1 : 3));
    say(k, pick(SOZ[k].dokun), { face: k === 'diva' ? FACE.look(k) : FACE.happy(k) });
    updateStats();
  }

  // ------------------------------------------------------------------ mutfak
  let lastJunk = 0;
  function tryFeed(id) {
    const k = S.active, b = S.bugs[k], F = FOODS.find((f) => f.id === id);
    if (!F) return 'no';
    if (b.asleep) { toast(NAME[k] + ' uyuyor.'); return 'no'; }
    if (S.coins < F.price) { say(k, pick(SOZ[k].paraYok), { face: FACE.angry(k) }); SND.fail(); vib(30); return 'no'; }
    if (b.tok >= 96) { say(k, pick(SOZ[k].doydum), { face: k === 'diva' ? FACE.roll(k) : FACE.happy(k) }); return 'no'; }
    const likes = k === 'diva' ? !!F.diva : F.cirkin !== false;
    let secret = false;
    if (!likes) {
      if (k === 'diva' && b.tok < 15 && Math.random() < 0.6) secret = true;
      else {
        SND.yuck();
        vib(50);
        anim(k, 'shake');
        say(k, SOZ[k].yemez[id] || pick(SOZ[k].yemezGenel), { face: FACE.roll(k) });
        return 'refuse';
      }
    }
    S.coins -= F.price;
    setTimeout(() => {
      b.tok = clamp(b.tok + F.tok);
      b.keyif = clamp(b.keyif + F.keyif);
      if (F.kir) b.temiz = clamp(b.temiz - F.kir);
      if (k === 'cirkin' && F.junk) lastJunk = now();
      const face = FACE.chew(k);
      if (k === 'diva' && id === 'cay') { face.pose = 'tea'; face.mouth = 'idle'; face.eyes = { mode: 'happy' }; }
      SND.chomp();
      crumbs(k, F.junk ? '#c98a4b' : '#f2a3c0');
      say(k, secret ? pick(SOZ.diva.gizliYe) : SOZ[k].ye[id], { face, faceMs: 1400 });
      gainXp(k, 3);
      updateStats();
      save();
    }, 260);
    updateStats();
    return 'ok';
  }
  // sürükleme: yemek ağza yaklaşınca böcek ağzını açar
  let drag = null;
  function ghostFor(id) {
    const g = document.createElement('div');
    g.className = 'ghost';
    g.innerHTML = C.foodIcon(id);
    el.app.appendChild(g);
    return g;
  }
  function moveGhost(g, x, y) {
    const r = el.app.getBoundingClientRect();
    g.style.transform = 'translate(' + (x - r.left - 32).toFixed(0) + 'px,' + (y - r.top - 32).toFixed(0) + 'px)';
  }
  function mouthClient() {
    const m = mouthAt(S.active), w = toWrap(m.x, m.y), r = el.wrap.getBoundingClientRect();
    return { x: w.x + r.left, y: w.y + r.top };
  }
  function flyGhost(g, to, cb) {
    g.classList.add('fly');
    moveGhost(g, to.x, to.y);
    g.style.transform += ' scale(.35)';
    setTimeout(() => { g.remove(); if (cb) cb(); }, 260);
  }
  function onFoodDown(e) {
    const card = e.target.closest('.food');
    if (!card) return;
    SND.init();
    drag = { id: card.dataset.food, card, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, near: false };
  }
  function onFoodMove(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (dy < -10 && Math.abs(dy) > Math.abs(dx) * 0.8) {
        drag.on = true;
        drag.g = ghostFor(drag.id);
        try { drag.card.setPointerCapture(e.pointerId); } catch (err) { /* yok */ }
      } else return;
    }
    moveGhost(drag.g, e.clientX, e.clientY);
    const m = mouthClient(), dist = Math.hypot(e.clientX - m.x, e.clientY - m.y);
    const near = dist < 120 && !S.bugs[S.active].asleep;
    if (near !== drag.near) {
      drag.near = near;
      if (near) setFace(S.active, FACE.open(S.active), 60000);
      else { if (tf[S.active]) clearTimeout(tf[S.active].timer); tf[S.active] = null; drawBug(S.active); }
    }
  }
  function onFoodUp(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag;
    drag = null;
    if (d.near) { if (tf[S.active]) clearTimeout(tf[S.active].timer); tf[S.active] = null; }
    if (!d.on) {
      // dokunma: yemek tepsiden ağza uçar
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || e.type === 'pointercancel') return;
      const r = tryFeed(d.id);
      if (r === 'ok') {
        const g = ghostFor(d.id), cr = d.card.getBoundingClientRect();
        moveGhost(g, cr.left + cr.width / 2, cr.top + 30);
        requestAnimationFrame(() => requestAnimationFrame(() => flyGhost(g, mouthClient())));
      }
      drawBug(S.active);
      return;
    }
    const m = mouthClient();
    const over = Math.hypot(e.clientX - m.x, e.clientY - m.y) < 140 && e.type !== 'pointercancel';
    if (over) {
      const r = tryFeed(d.id);
      if (r === 'ok') flyGhost(d.g, m);
      else { d.g.classList.add('drop'); setTimeout(() => d.g.remove(), 380); }
    } else {
      d.g.classList.add('drop');
      setTimeout(() => d.g.remove(), 380);
    }
    drawBug(S.active);
  }

  // ------------------------------------------------------------------ banyo
  let tool = null, foamN = 0, foamLast = 0, scrub = null, soapTalk = 0, showering = false, perfumeAt = 0;
  function stopTool() {
    tool = null;
    scrub = null;
    foamN = 0;
    el.fx.textContent = '';
    el.stage.classList.remove('soap');
  }
  function stagePt(e) {
    const m = el.stage.getScreenCTM();
    const p = el.stage.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  }
  function hitBug(pt) {
    for (const k of KINDS) {
      const b = bugEls[k];
      if (!b) continue;
      const lx = (pt.x - b.p.x) / b.p.s, ly = (pt.y - b.p.y) / b.p.s;
      if (Math.abs(lx) < 125 && ly < 0 && ly > -450) return k;
    }
    if (peek.on) {
      const dx = pt.x - peek.x, dy = pt.y - peek.y;
      if (Math.abs(dx) < 70 && Math.abs(dy) < 70) return 'peek';
    }
    return null;
  }
  function addFoam(pt) {
    if (now() - foamLast < 30) return;
    const k = S.active, b = bugEls[k];
    if (!b) return;
    const lx = (pt.x - b.p.x) / b.p.s, ly = (pt.y - b.p.y) / b.p.s;
    if (Math.abs(lx) > 118 || ly < -440 || ly > -6) return;
    foamLast = now();
    if (el.fx.childElementCount > 110) el.fx.firstElementChild.remove();
    const r = rand(9, 17);
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'foam');
    g.style.transformOrigin = pt.x.toFixed(1) + 'px ' + pt.y.toFixed(1) + 'px';
    g.innerHTML = '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="#fff" fill-opacity=".9" stroke="#a9dcef" stroke-width="2"/><circle cx="' + (pt.x - r * 0.35).toFixed(1) + '" cy="' + (pt.y - r * 0.35).toFixed(1) + '" r="' + (r * 0.25).toFixed(1) + '" fill="#fff"/>';
    el.fx.appendChild(g);
    foamN++;
    if (foamN % 4 === 1) SND.pop();
    if (now() - soapTalk > 6500) {
      soapTalk = now();
      say(k, pick(SOZ[k].sabun), { face: FACE.happy(k) });
    }
  }
  async function shower() {
    const k = S.active, b = S.bugs[k];
    if (b.asleep || showering) return;
    if (!foamN) {
      if (b.temiz < 96) say(k, pick(SOZ[k].dusSabunsuz), { face: FACE.roll(k) });
      else say(k, k === 'diva' ? 'Zaten pırıl pırılım. Ben divayım.' : 'Zaten temizim! Diva bile fark etti, kesin.');
      return;
    }
    showering = true;
    tool = null;
    el.stage.classList.remove('soap');
    renderTray();
    SND.splash();
    let drops = '';
    for (let i = 0; i < 34; i++) {
      const x = rand(220, 330), len = rand(10, 18);
      drops += '<path class="wdrop" style="animation-delay:' + rand(0, 1.3).toFixed(2) + 's" d="M' + x.toFixed(0) + ',40 l-3,' + len.toFixed(0) + '" stroke="#5ec8ff" stroke-width="3.5" stroke-linecap="round"/>';
    }
    fxAdd(drops, 2400, el.fx2);
    setFace(k, FACE.happy(k), 2600);
    await sleep(1000);
    for (const f of el.fx.querySelectorAll('.foam')) f.classList.add('gone');
    await sleep(700);
    el.fx.textContent = '';
    b.temiz = clamp(b.temiz + 10 + foamN * 1.6);
    foamN = 0;
    showering = false;
    gainXp(k, 5);
    updateStats();
    drawBug(k);
    sparkle(k, 9);
    say(k, pick(SOZ[k].dus), { face: FACE.happy(k) });
    anim(k, 'hop');
    save();
  }
  function perfume() {
    const k = S.active, b = S.bugs[k];
    if (b.asleep) return;
    if (now() - perfumeAt < 5000) { say(k, k === 'diva' ? 'Yeter, boğulacağım. Divalar az ama öz sıkar.' : 'Hapşu! Yeter, kokum zaten yetiyor.'); return; }
    perfumeAt = now();
    SND.spray();
    const h = headTop(k);
    let s = '';
    for (let i = 0; i < 16; i++) s += '<circle class="mist" style="animation-delay:' + (i * 0.03).toFixed(2) + 's;--dx:' + rand(-140, -60).toFixed(0) + 'px;--dy:' + rand(-30, 60).toFixed(0) + 'px" cx="' + (h.x + 150).toFixed(0) + '" cy="' + (h.y + 120).toFixed(0) + '" r="' + rand(3, 6).toFixed(1) + '" fill="#ff9ec4" opacity=".8"/>';
    fxAdd(s, 1400, el.fx2);
    sparkle(k, 8, '#ffd3e6');
    b.keyif = clamp(b.keyif + (k === 'diva' ? 8 : 4));
    b.temiz = clamp(b.temiz + 3);
    gainXp(k, 1);
    say(k, pick(SOZ[k].parfum), { face: FACE.happy(k) });
    updateStats();
    save();
  }

  // ------------------------------------------------------------------ uyku
  let zzzAt = 0, sleepTalkAt = 0;
  function lamp() {
    const k = S.active, b = S.bugs[k];
    SND.click();
    if (b.asleep) { wake(k, b.enerji < 70); return; }
    if (b.enerji >= 96) {
      say(k, k === 'diva' ? 'Uykum yok. Divalar enerji doludur.' : 'Uykum yok! Diva\'yı düşünmekten uyuyamam.', { face: FACE.look(k) });
      return;
    }
    say(k, pick(SOZ[k].uyu));
    b.asleep = true;
    sleepTalkAt = now() + rand(7000, 11000);
    renderLights();
    drawBug(k);
    renderTray();
    updateWho();
    save();
  }
  function wake(k, grumpy, natural) {
    const b = S.bugs[k];
    if (!b.asleep) return;
    b.asleep = false;
    if (grumpy) b.keyif = clamp(b.keyif - 6);
    if (natural) gainXp(k, 6);
    renderLights();
    if (S.room === 'bulusma') renderAll();
    else { drawBug(k); if (S.room === 'yatak' && S.active === k) renderTray(); }
    updateWho();
    if (shown(k) && !(natural && S.active !== k && S.room !== 'bulusma')) {
      say(k, pick(grumpy ? SOZ[k].uyanSinirli : SOZ[k].uyan), { face: grumpy ? FACE.angry(k) : FACE.happy(k) });
    }
    save();
  }

  // ------------------------------------------------------------------ dolap
  function wearItem(id) {
    const k = S.active, b = S.bugs[k], A = C.ACC[id];
    if (!A) return;
    if (b.asleep) { toast(NAME[k] + ' uyuyor.'); return; }
    if (k === 'diva' && DIVA_NO.includes(id)) {
      SND.yuck();
      vib(50);
      anim(k, 'shake');
      say(k, SOZ.diva.giymez[id], { face: FACE.roll(k) });
      return;
    }
    if (!S.owned.includes(id)) {
      if (S.coins < A.price) { say(k, pick(SOZ[k].paraYok), { face: FACE.angry(k) }); SND.fail(); vib(30); return; }
      S.coins -= A.price;
      S.owned.push(id);
      SND.coin();
      toast(A.name + ' alındı.');
      gainXp(k, 2);
    }
    if (b.wear[A.slot] === id) {
      b.wear[A.slot] = null;
      say(k, pick(SOZ[k].cikar), { face: FACE.look(k) });
    } else {
      b.wear[A.slot] = id;
      SND.love();
      sparkle(k, 7);
      say(k, (SOZ[k].giy && SOZ[k].giy[id]) || pick(SOZ[k].giyGenel), { face: FACE.happy(k) });
      anim(k, 'hop');
    }
    drawBug(k);
    renderTray();
    renderAvatars();
    updateStats();
    save();
  }

  // ------------------------------------------------------------------ pencere: oyunlar, günlük hediye, menü
  let modalOpen = false, modalKind = null, game = null, gameId = null;
  function openSheet(kind, title, fit) {
    hideBubbles();
    modalOpen = true;
    modalKind = kind;
    el.modal.hidden = false;
    el.app.inert = true; // arkadaki oyun odak ve dokunma almasın
    el.sheet.classList.toggle('fit', !!fit);
    el.mTitle.textContent = title;
    el.mBody.textContent = '';
  }
  // klavye: Tab pencerenin içinde dolaşsın
  function focusables() {
    return [...el.sheet.querySelectorAll('button:not([disabled]), summary, [tabindex="0"]')].filter((x) => x.offsetParent !== null);
  }
  function trapTab(e) {
    const f = focusables();
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (i < 0) { e.preventDefault(); f[0].focus(); }
    else if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }
  function closeModal() {
    if (!modalOpen) return;
    const kind = modalKind;
    if (game) { game.stop(); game = null; }
    SND.pourOff();
    el.modal.hidden = true;
    el.app.inert = false;
    el.mBody.textContent = '';
    el.sheet.classList.remove('fit');
    modalOpen = false;
    modalKind = null;
    if (kind === 'daily') { finishDaily(); return; }
    if (kind === 'menu') { el.menu.focus({ preventScroll: true }); return; }
    renderTray();
    const back = el.tray.querySelector('[data-game="' + gameId + '"]');
    if (back) back.focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ oyun odası
  function openGame(id) {
    const k = S.active, b = S.bugs[k];
    if (b.asleep || !GAMES[id]) return;
    if (b.enerji < 15) { say(k, pick(SOZ[k].yorgunOyun), { face: FACE.angry(k) }); return; }
    SND.click();
    gameId = id;
    openSheet('game', GAME_NAME[id]);
    game = GAMES[id]({
      el: el.mBody, kind: k, wear: b.wear, snd: SND, vib,
      terlikLines: SOZ.terlik[k], cayLines: SOZ.cayOyunu[k], esleLines: SOZ.esle[k],
      done: (r) => gameDone(id, r)
    });
    // odak pencereye geçsin: oyun alanı, doldur düğmesi ya da ilk kart
    const first = el.mBody.querySelector('.tg, .hold, .mcard');
    if (first) first.focus({ preventScroll: true });
  }
  function gameDone(id, r) {
    if (game) { game.stop(); game = null; }
    const k = S.active, b = S.bugs[k];
    const good = id === 'terlik' ? r.score >= 30 : id === 'cay' ? r.coins >= 30 : r.coins >= 24;
    const best = r.score > (S.best[id] || 0);
    S.coins += r.coins;
    S.best[id] = Math.max(S.best[id] || 0, r.score);
    b.enerji = clamp(b.enerji - 12);
    b.tok = clamp(b.tok - 5);
    b.temiz = clamp(b.temiz - (id === 'terlik' ? 6 : 2));
    b.keyif = clamp(b.keyif + 14 + (good ? 6 : 0));
    gainXp(k, good ? 12 : 8);
    el.mBody.innerHTML = '<div class="result"><svg class="rface" viewBox="-112 -440 224 200" aria-hidden="true">' + C.head(k, { wear: b.wear, eyes: good ? { mode: 'happy' } : (k === 'diva' ? { L: 0.16, gx: 2, gy: -10, brow: 'up' } : { L: 0.5, brow: 'sad' }), mouth: good ? 'smile' : (k === 'diva' ? 'pout' : 'sad') }) + '</svg>'
      + '<h3>' + (good ? 'Harika!' : 'Oyun bitti') + '</h3><p class="won">' + C.coin(28) + '<b>+' + r.coins + '</b> altın</p>'
      + '<p class="sc">Puan ' + r.score + (best ? ' · yeni rekor!' : ' · en iyi ' + S.best[id]) + '</p>'
      + '<div class="row"><button type="button" class="big" id="rAgain">Tekrar oyna</button><button type="button" class="big ghostbtn" id="rOk">Tamam</button></div></div>';
    if (r.coins > 0) SND.coin();
    const fin = () => { closeModal(); say(k, pick(good ? SOZ[k].oyunIyi : SOZ[k].oyunKotu), { face: good ? FACE.happy(k) : FACE.roll(k) }); };
    $('#rOk').addEventListener('click', fin);
    $('#rAgain').addEventListener('click', () => { closeModal(); openGame(id); });
    $('#rOk').focus();
    updateStats();
    updateWho();
    save();
  }

  // ------------------------------------------------------------------ günlük hediye
  let dailyDay = 0, afterDaily = null;
  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  const dayNum = (str) => { const p = str.split('-').map(Number); return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); };
  // bugün kaçıncı gün hediyesi alınır; 0: bugünkü alındı
  function giftDue() {
    const t = todayStr();
    if (S.daily.last === t) return 0;
    if (!S.daily.last) return 1;
    const diff = dayNum(t) - dayNum(S.daily.last);
    if (diff < 1) return 0; // saat geri alınmış: o gün gelene kadar hediye yok
    return diff === 1 ? (S.daily.streak % 7) + 1 : 1;
  }
  function openDaily(day, after) {
    stopDate();
    stopTool();
    if (S.room === 'bulusma' || S.room === 'banyo') renderTray();
    dailyDay = day;
    afterDaily = after || null;
    openSheet('daily', 'Günlük hediye', true);
    let h = '<div class="daily"><p class="dsub">' + (day === 1 ? 'Her gün gel, hediyen büyüsün. 7. gün en büyüğü!' : day + '. gün üst üste geldin! Hediyen büyüyor.') + '</p><ol class="days">';
    GIFTS.forEach((g, i) => {
      const n = i + 1, st = n < day ? 'got' : n === day ? 'today' : 'next';
      h += '<li class="dday ' + st + (n === 7 ? ' d7' : '') + '"><span class="dn">' + (n === day ? 'Bugün' : n + '. gün') + '</span>'
        + (n === 7 ? '<span class="gi">' + C.icon('hediye') + '</span>' : C.coin(n === day ? 30 : 24))
        + '<b>' + g + '</b>' + (n < day ? '<span class="ok">' + C.icon('tik') + '</span>' : '') + '</li>';
    });
    h += '</ol><button type="button" class="big" id="dClaim">' + C.icon('hediye') + '<span>' + GIFTS[day - 1] + ' altını al</span></button></div>';
    el.mBody.innerHTML = h;
    $('#dClaim').addEventListener('click', closeModal);
    $('#dClaim').focus({ preventScroll: true });
    SND.love();
  }
  // pencere nasıl kapanırsa kapansın hediye verilir
  function finishDaily() {
    const day = dailyDay, after = afterDaily;
    dailyDay = 0;
    afterDaily = null;
    if (day) {
      const g = GIFTS[day - 1];
      S.coins += g;
      S.daily = { last: todayStr(), streak: day };
      SND.coin();
      vib([30, 50, 30]);
      toast(day + '. gün hediyesi: +' + g + ' altın', 3000);
      updateStats();
      saveNow();
      const k = S.room === 'bulusma' ? 'cirkin' : S.active;
      if (bugEls[k] && !S.bugs[k].asleep) {
        sparkle(k, 10);
        say(k, pick(SOZ[k].hediye), { face: k === 'cirkin' && S.room === 'bulusma' ? FACE.love() : FACE.happy(k) });
      }
    }
    if (after) after();
  }

  // ------------------------------------------------------------------ menü: ses, titreşim, yardım, sıfırlama
  const canVib = !!navigator.vibrate && !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const HELP = [
    ['Mutfak', 'Yiyeceği basılı tutup ağzına sürükle ya da üstüne dokun. Diva her şeyi yemez.'],
    ['Banyo', 'Sabunu seç, parmağınla köpürt, sonra duş aldır.'],
    ['Yatak', 'Işığı kapat, uyusun. Uyurken enerjisi dolar.'],
    ['Oyun', 'Üç mini oyunla altın kazan. Oynamak enerji harcar.'],
    ['Dolap', 'Altınla aksesuar al ve tak.'],
    ['Buluşma', 'Çirkin\'e yardım et. Diva\'nın ilgisi arttıkça sürprizler var.'],
    ['Seviye', 'Baktıkça böcekler seviye atlar. Her seviyede altın kazanırsın.'],
    ['Hediye', 'Her gün gel, hediyeni al. 7 gün üst üste gelirsen en büyüğü senin.'],
    ['İpucu', 'Böceğe dokun, bir şey söylesin. Üstteki düğmelerle böcek değiştirirsin.']
  ];
  function openMenu() {
    if (modalOpen) return;
    SND.click();
    openSheet('menu', 'Menü', true);
    renderMenu(false);
    const f = $('#swSound');
    if (f) f.focus({ preventScroll: true });
  }
  function switchRow(id, label, ic, on) {
    return '<div class="mrow"><span class="mi">' + C.icon(ic) + '</span><span class="ml" id="' + id + 'L">' + label + '</span>'
      + '<button type="button" class="sw" id="' + id + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-labelledby="' + id + 'L"><i></i></button></div>';
  }
  function renderMenu(confirm) {
    const d = S.bugs.diva, c = S.bugs.cirkin;
    el.mBody.innerHTML = '<div class="menu">'
      + switchRow('swSound', 'Ses', 'ses', S.sound)
      + (canVib ? switchRow('swVib', 'Titreşim', 'titresim', S.vib) : '')
      + '<p class="mstat">' + C.icon('yildiz') + '<span>Diva ' + d.lv + '. seviye · Çirkin ' + c.lv + '. seviye · Diva\'nın ilgisi %' + Math.round(S.love) + '</span></p>'
      + '<details class="help"><summary>' + C.icon('yardim') + '<span>Nasıl oynanır?</span></summary><ul>'
      + HELP.map((x) => '<li><b>' + x[0] + ':</b> ' + x[1] + '</li>').join('') + '</ul></details>'
      + '<div class="mreset">' + (confirm
        ? '<p>Altınlar, seviyeler, aksesuarlar ve buluşma silinir. Emin misin?</p><div class="row"><button type="button" class="big danger" id="mResetYes">Evet, sıfırla</button><button type="button" class="big ghostbtn" id="mResetNo">Vazgeç</button></div>'
        : '<button type="button" class="big ghostbtn" id="mReset">' + C.icon('sifirla') + '<span>Oyunu sıfırla</span></button>')
      + '</div></div>';
  }
  function onMenuClick(e) {
    if (modalKind !== 'menu') return;
    const t = e.target.closest('button');
    if (!t) return;
    if (t.id === 'swSound') {
      setSound(!S.sound);
      t.setAttribute('aria-checked', S.sound ? 'true' : 'false');
      SND.init();
      SND.click();
    } else if (t.id === 'swVib') {
      S.vib = !S.vib;
      t.setAttribute('aria-checked', S.vib ? 'true' : 'false');
      vib(40);
      save();
    } else if (t.id === 'mReset') {
      renderMenu(true);
      $('#mResetNo').focus({ preventScroll: true });
    } else if (t.id === 'mResetNo') {
      renderMenu(false);
      $('#mReset').focus({ preventScroll: true });
    } else if (t.id === 'mResetYes') resetGame();
  }
  function setSound(on) {
    S.sound = !!on;
    SND.on = S.sound;
    if (!S.sound) SND.pourOff();
    save();
  }
  // ayarlar ve günlük hediye sırası kalır, gerisi baştan
  function resetGame() {
    const keep = { sound: S.sound, vib: S.vib, daily: S.daily };
    stopDate();
    stopTool();
    lvQueue = [];
    for (const k of KINDS) { if (tf[k]) clearTimeout(tf[k].timer); tf[k] = null; whoCache[k] = ''; }
    S = fresh();
    Object.assign(S, keep);
    saveNow();
    closeModal();
    renderAvatars();
    renderAll();
    toast('Oyun sıfırlandı. Baştan başlıyoruz!', 2600);
    setTimeout(() => { if (!modalOpen && !S.bugs[S.active].asleep) say(S.active, pick(SOZ[S.active].merhaba)); }, 700);
    if (!S.hints.includes(S.room)) { S.hints.push(S.room); setTimeout(() => { if (!modalOpen) toast(HINT[S.room], 4200); }, 3200); }
  }

  // ------------------------------------------------------------------ kenardan bakma
  let peekBusy = false;
  function drawPeek() {
    if (!peek.on) return;
    const o = faceOf(peek.kind);
    o.pose = 'rest';
    if (!tf[peek.kind]) {
      const dir = peek.side === 'r' ? -1 : 1;
      o.eyes = peek.kind === 'diva' ? { L: 0.3, gx: dir * 7, gy: 0 } : { mode: 'heart' };
      if (peek.kind === 'cirkin') o.blush = true;
    }
    const key = JSON.stringify(o);
    if (key === peek.key) return;
    peek.key = key;
    el.peekIn.innerHTML = C.head(peek.kind, o);
  }
  function peekTransform(x) {
    el.peek.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + peek.y + ') rotate(' + peek.rot + ') scale(.6) translate(0,322)');
  }
  // sahnenin görünen yatay aralığı (çizim birimiyle); geniş ekranda 0–400'den taşar
  function viewX() {
    const m = el.stage.getScreenCTM(), r = el.stage.getBoundingClientRect();
    if (!m || !m.a || !r.width) return { x0: 0, x1: 400 };
    return { x0: (r.left - m.e) / m.a, x1: (r.right - m.e) / m.a };
  }
  async function slidePeek(inn) {
    const v = viewX();
    const off = peek.side === 'r' ? v.x1 + 130 : v.x0 - 130, on = peek.side === 'r' ? v.x1 - 38 : v.x0 + 38;
    if (!motion) { peek.x = inn ? on : off; peekTransform(peek.x); return; }
    await tween(420, (t) => { const e = ease(t); peek.x = inn ? off + (on - off) * e : on + (off - on) * e; peekTransform(peek.x); });
  }
  function endPeekNow() {
    peek.on = false;
    peek.key = '';
    el.peekIn.textContent = '';
    el.peek.removeAttribute('transform');
  }
  async function doPeek() {
    const k = S.active, o = OTHER[k];
    if (S.bugs[o].asleep || S.room === 'bulusma' || modalOpen) return;
    peekBusy = true;
    const room = S.room;
    const still = () => S.room === room && S.active === k && peek.on;
    peek.kind = o;
    peek.side = Math.random() < 0.5 ? 'l' : 'r';
    peek.rot = peek.side === 'r' ? -14 : 14;
    peek.on = true;
    peek.key = '';
    drawPeek();
    peekTransform(peek.side === 'r' ? viewX().x1 + 130 : viewX().x0 - 130);
    await slidePeek(true);
    if (o === 'diva') {
      const c = S.bugs.cirkin;
      const cat = c.asleep ? 'uyku' : c.temiz < 35 ? 'kirli' : now() - lastJunk < 15000 ? 'cop' : 'genel';
      if (still()) await say('diva', pick(SOZ.diva.bakis[cat]), { face: FACE.roll('diva') });
      if (still()) {
        if (c.asleep) await say('cirkin', pick(SOZ.cirkin.uykuda), { keep: true });
        else { hearts('cirkin', 4); SND.love(); await say('cirkin', pick(SOZ.cirkin.cevap[cat] || SOZ.cirkin.cevap.genel), { face: FACE.love(), keep: true }); }
      }
    } else if (S.bugs.diva.asleep) {
      if (still()) await say('cirkin', pick(SOZ.cirkin.uyurkenBakis), { face: FACE.love() });
    } else {
      const [a, b, c] = pick(SOZ.cirkin.bakis);
      if (still()) await say('cirkin', a, { face: FACE.love() });
      if (still()) await say('diva', b, { face: FACE.roll('diva') });
      if (still()) await say('cirkin', c, { face: FACE.love() });
    }
    if (peek.on && S.room === room) await slidePeek(false);
    endPeekNow();
    peekBusy = false;
  }

  // ------------------------------------------------------------------ buluşma
  // sonuç hemen kaydedilir; sahne odadan çıkılınca yarıda kalabilir
  let dateBusy = false, dateRun = 0;
  function stopDate() { dateRun++; dateBusy = false; }
  function updateLove() {
    const bar = $('#loveBar'), n = $('#loveNum');
    if (bar) bar.style.width = S.love + '%';
    if (n) n.textContent = '%' + Math.round(S.love);
  }
  async function dateAct(id) {
    const d = S.bugs.diva, c = S.bugs.cirkin, A = ACTS.find((a) => a.id === id);
    if (!A || dateBusy || d.asleep || c.asleep) return;
    if (S.coins < A.price) { say('cirkin', pick(SOZ.cirkin.paraYok), { face: FACE.angry('cirkin') }); SND.fail(); return; }
    dateBusy = true;
    const run = ++dateRun;
    const alive = () => run === dateRun && S.room === 'bulusma';
    for (const b of el.tray.querySelectorAll('[data-date]')) b.disabled = true;
    S.coins -= A.price;
    if (A.price) SND.coin();
    let [cl, dl, al] = pick(SOZ.bulusma[id]);
    let delta = A.gain == null ? Math.round(rand(-3, 3)) : A.gain;
    if (c.temiz < 40) {
      [dl, al] = pick(SOZ.kirliBulusma);
      delta = -2;
    } else if (d.keyif < 25) {
      [dl, al] = pick(SOZ.sikkinBulusma);
      delta = 0;
    } else {
      if (c.temiz >= 80) delta += 1;
      if (Object.values(c.wear).some((w) => NICE.includes(w))) delta += 1;
      if (d.keyif >= 70) delta += 1;
      if (c.wear.boyun === 'zincir') { delta -= 1; if (Math.random() < 0.4) dl = SOZ.zincir; }
      if (A.gain != null && A.gain <= 0) delta = Math.min(delta, A.gain); // görüldü, göz kırpma: artı yazmaz
    }
    if (id === 'cay') { d.tok = clamp(d.tok + 6); d.keyif = clamp(d.keyif + 6); }
    else if (id === 'cicek') d.keyif = clamp(d.keyif + 8);
    else d.keyif = clamp(d.keyif - 3);
    c.keyif = clamp(c.keyif + 5);
    gainXp('cirkin', 2);
    gainXp('diva', 1);
    const before = S.love;
    S.love = clamp(S.love + delta);
    const reached = MILESTONES.filter((m) => before < m && S.love >= m && !S.ms.includes(m));
    S.ms.push(...reached);
    if (reached.includes(100)) S.coins += 50;
    updateStats();
    save();

    const cFace = { eyes: id === 'goz' ? { mode: 'wink' } : { mode: 'heart' }, mouth: 'smile', blush: true, pose: A.pose };
    if (id === 'sarki') anim('cirkin', 'hop');
    await say('cirkin', cl, { face: cFace });
    if (!alive()) return;
    const good = delta > 0 && c.temiz >= 40 && d.keyif >= 25;
    await say('diva', dl, { face: good ? { eyes: { L: 0.4, gx: -6, gy: 0, brow: 'up' }, mouth: 'idle', pose: id === 'cay' ? 'tea' : 'hip' } : FACE.roll('diva') });
    if (!alive()) return;
    updateLove();
    if (S.love > before) { hearts('diva', 3); SND.love(); } else if (S.love < before) SND.fail();
    anim('cirkin', 'hop');
    hearts('cirkin', 5);
    await say('cirkin', al, { face: FACE.love() });
    for (const m of reached) {
      if (!alive()) return;
      await milestone(m, alive);
    }
    if (!alive()) return;
    dateBusy = false;
    renderTray();
  }
  async function milestone(m, alive) {
    await sleep(300);
    for (const [who, text] of SOZ.esik[m]) {
      if (!alive()) return;
      if (who === 'diva') await say('diva', text, { face: m >= 75 ? { eyes: { mode: 'happy' }, mouth: 'smile', blush: true, pose: 'hip' } : FACE.look('diva') });
      else {
        hearts('cirkin', 8);
        SND.love();
        vib([30, 40, 30]);
        if (m === 50) anim('cirkin', 'faint');
        await say('cirkin', text, { face: FACE.love() });
      }
      if (!alive()) return;
      if (m === 75 && who === 'diva') {
        // çanta kalkar, Çirkin ortadaki koltuğa geçer
        renderRoom();
        const b = bugEls.cirkin;
        if (b) {
          const from = b.p.x;
          b.p = placeOf('cirkin');
          await tween(motion ? 700 : 1, (t) => b.wrap.setAttribute('transform', 'translate(' + (from + (b.p.x - from) * ease(t)).toFixed(1) + ',' + b.p.y + ') scale(' + b.p.s + ')'));
        }
      }
    }
    if (m === 100 && alive()) {
      toast('Diva sonunda itiraf etti! +50 altın', 4200);
      SND.coin();
      for (let i = 0; i < 3; i++) setTimeout(() => { hearts('diva', 8); hearts('cirkin', 8); }, i * 450);
    }
  }

  // ------------------------------------------------------------------ boşta konuşma, göz kırpma, zaman
  let nextIdle = 0, nextPeek = 0, lastTick = 0, saveAcc = 0;
  const nextBlink = { diva: 0, cirkin: 0 };
  function needCat(b) {
    if (b.tok < 30) return 'ac';
    if (b.temiz < 35) return 'kirli';
    if (b.enerji < 22) return 'yorgun';
    if (b.keyif < 30) return 'sikkin';
    return 'bos';
  }
  function idleTalk() {
    if (S.room === 'bulusma') {
      if (S.bugs.diva.asleep || S.bugs.cirkin.asleep) return;
      const k = Math.random() < 0.65 ? 'cirkin' : 'diva';
      say(k, pick(SOZ[k].bos), k === 'cirkin' ? { face: FACE.love() } : {});
      return;
    }
    const k = S.active, b = S.bugs[k];
    if (b.asleep) return;
    say(k, pick(SOZ[k][needCat(b)]));
  }
  function tick() {
    const t = now(), dt = Math.min(5, (t - lastTick) / 1000);
    lastTick = t;
    for (const k of KINDS) {
      const b = S.bugs[k];
      if (b.asleep) {
        b.enerji = clamp(b.enerji + 2.4 * dt);
        b.tok = clamp(b.tok - RATE.tok * 0.5 * dt);
        if (b.enerji >= 100) wake(k, false, true);
      } else {
        b.tok = clamp(b.tok - RATE.tok * dt);
        b.temiz = clamp(b.temiz - RATE.temiz * dt);
        b.enerji = clamp(b.enerji - RATE.enerji * dt);
        b.keyif = clamp(b.keyif - RATE.keyif * dt * (b.tok < 20 || b.temiz < 20 ? 1.6 : 1));
      }
    }
    updateStats();
    updateWho();
    if (!drag) { drawBug('diva'); drawBug('cirkin'); }
    // uyku: Z harfleri, horlama, uykuda konuşma
    const a = S.bugs[S.active];
    if (S.room === 'yatak' && a.asleep && !modalOpen) {
      if (t > zzzAt) {
        zzzAt = t + 1500;
        const h = headTop(S.active);
        fxAdd('<text class="zz" x="' + (h.x + 40) + '" y="' + (h.y + 60) + '" font-size="' + (S.active === 'cirkin' ? 34 : 26) + '">Z</text>', 2600, el.fx2);
        if (S.active === 'cirkin') SND.snore();
      }
      if (t > sleepTalkAt) { sleepTalkAt = t + rand(11000, 17000); say(S.active, pick(SOZ[S.active].uykuda)); }
    }
    // göz kırpma
    for (const k of KINDS) {
      const b = bugEls[k];
      if (!b || S.bugs[k].asleep || t < nextBlink[k]) continue;
      nextBlink[k] = t + rand(2200, 5200);
      b.wrap.classList.add('blink');
      setTimeout(() => b.wrap.classList.remove('blink'), 140);
    }
    const quiet = !dateBusy && !peekBusy && !modalOpen && !drag && !scrub && !showering;
    if (quiet && lvQueue.length && t > talkEnd + 300) announceLevel();
    if (quiet && t > nextIdle && t - lastTalk > 5000) { nextIdle = t + rand(11000, 17000); idleTalk(); }
    if (quiet && t > nextPeek && t - lastTalk > 3500 && S.room !== 'bulusma') { nextPeek = t + rand(45000, 75000); doPeek(); }
    saveAcc += dt;
    if (saveAcc > 8) { saveAcc = 0; saveNow(); }
  }

  // ------------------------------------------------------------------ olaylar
  let down = null;
  function bind() {
    for (const k of KINDS) el.who[k].addEventListener('click', () => setActive(k));
    el.nav.addEventListener('click', (e) => { const b = e.target.closest('[data-room]'); if (b) goRoom(b.dataset.room); });
    el.menu.addEventListener('click', openMenu);
    el.mClose.addEventListener('click', closeModal);
    el.mBody.addEventListener('click', onMenuClick);
    // oyun dışındaki pencereler boşluğa dokununca kapanır
    el.modal.addEventListener('click', (e) => { if (e.target === el.modal && modalKind !== 'game') closeModal(); });
    // farenin tekerleği yatay listeyi kaydırsın
    el.tray.addEventListener('wheel', (e) => {
      const sc = e.target.closest('.scroller');
      if (!sc || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      sc.scrollLeft += e.deltaY;
      e.preventDefault();
    }, { passive: false });
    el.tray.addEventListener('pointerdown', onFoodDown);
    el.tray.addEventListener('pointermove', onFoodMove);
    el.tray.addEventListener('pointerup', onFoodUp);
    el.tray.addEventListener('pointercancel', onFoodUp);
    el.tray.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.tool === 'sabun') {
        tool = tool === 'sabun' ? null : 'sabun';
        t.setAttribute('aria-pressed', tool === 'sabun');
        el.stage.classList.toggle('soap', tool === 'sabun');
        SND.click();
        if (tool) toast('Parmağını böceğin üstünde gezdir.', 2200);
      } else if (t.dataset.tool === 'dus') shower();
      else if (t.dataset.tool === 'parfum') perfume();
      else if (t.dataset.act === 'lamba') lamp();
      else if (t.dataset.game) openGame(t.dataset.game);
      else if (t.dataset.item) wearItem(t.dataset.item);
      else if (t.dataset.date) dateAct(t.dataset.date);
      else if (t.dataset.wake) wake(t.dataset.wake, S.bugs[t.dataset.wake].enerji < 70);
      // klavye ya da ekran okuyucu: tıklamanın arkasında dokunma yok (detail 0)
      else if (t.dataset.food && e.detail === 0) { SND.init(); tryFeed(t.dataset.food); }
    });
    el.stage.addEventListener('pointerdown', (e) => {
      SND.init();
      const pt = stagePt(e);
      if (S.room === 'banyo' && tool === 'sabun' && !S.bugs[S.active].asleep) {
        scrub = e.pointerId;
        try { el.stage.setPointerCapture(e.pointerId); } catch (err) { /* yok */ }
        addFoam(pt);
        return;
      }
      down = { x: e.clientX, y: e.clientY, kind: hitBug(pt) };
    });
    el.stage.addEventListener('pointermove', (e) => { if (scrub === e.pointerId) addFoam(stagePt(e)); });
    const up = (e) => {
      if (scrub === e.pointerId) { scrub = null; return; }
      if (down && e.type === 'pointerup' && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12 && down.kind && down.kind !== 'peek' && !dateBusy) poke(down.kind);
      down = null;
    };
    el.stage.addEventListener('pointerup', up);
    el.stage.addEventListener('pointercancel', up);
    document.addEventListener('pointerdown', () => SND.init(), { capture: true });
    document.addEventListener('keydown', (e) => {
      SND.init();
      if (modalOpen) {
        if (e.key === 'Escape') closeModal();
        else if (e.key === 'Tab') trapTab(e);
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const n = '123456'.indexOf(e.key);
      if (n >= 0) goRoom(ROOMS[n].id);
      else if (e.key === 'm' || e.key === 'M') { setSound(!S.sound); toast(S.sound ? 'Ses açık' : 'Ses kapalı', 1500); }
    });
    const ro = new ResizeObserver(() => { position('diva'); position('cirkin'); });
    ro.observe(el.wrap);
    window.addEventListener('pagehide', saveNow);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { saveNow(); SND.suspend(); return; }
      lastTick = now();
      SND.resume();
      if (Date.now() - S.t > 60000 && !modalOpen) {
        const asleep = KINDS.map((k) => S.bugs[k].asleep).join();
        offline(S);
        S.t = Date.now();
        if (asleep !== KINDS.map((k) => S.bugs[k].asleep).join()) { stopDate(); renderAll(); }
        updateStats();
        updateWho();
      }
      // gece yarısını geçtiyse yeni günün hediyesi
      if (!modalOpen) { const day = giftDue(); if (day) openDaily(day, null); }
    });
  }

  // ------------------------------------------------------------------ başlat
  function intro(greet) {
    const k = S.active;
    if (greet) {
      if (S.room === 'bulusma') idleTalk();
      else if (!S.bugs[k].asleep) say(k, pick(SOZ[k].merhaba));
    }
    if (!S.hints.includes(S.room)) { S.hints.push(S.room); setTimeout(() => { if (!modalOpen) toast(HINT[S.room], 4200); }, greet ? 2600 : 3400); }
  }
  function start(data) {
    let d = data && data.v === 1 ? data : null;
    if (!d) d = loadSaved();
    S = merge(d);
    offline(S);
    SND.on = S.sound;
    buildStatic();
    bind();
    renderAvatars();
    renderAll();
    lastTick = now();
    nextIdle = now() + 9000;
    nextPeek = now() + rand(22000, 34000);
    setInterval(tick, 250);
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => S);
    // Android uygulaması geri tuşunda bunu sorar: pencere açıksa kapatır, değilse kaydedip çıkar
    window.androidGeri = function () {
      if (modalOpen) { closeModal(); return 'handled'; }
      saveNow();
      return 'exit';
    };
    window.androidKaydet = function () { saveNow(); return 'ok'; };
    setTimeout(() => {
      const day = giftDue();
      if (day && !modalOpen) openDaily(day, () => intro(false));
      else intro(true);
    }, 600);
    saveNow();
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
