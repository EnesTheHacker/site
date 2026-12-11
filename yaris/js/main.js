/* Gazla! — oyunun akışı: yükleme, menü, seçim, VS ekranı, yarış, mola, sonuç.
   Klavye, dokunmatik düğmeler ve oyun kolu da burada okunuyor. */
(() => {
  'use strict';
  const Y = window.Y;
  const { clamp, lerp, SEG, ROAD } = Y;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const A = Y.Audio;

  const STEP = 1 / 120;
  const STORE = 'gazla.v1';
  const SHARE_URL = location.href.split('#')[0].split('?')[0];

  // ---------- saved settings and records ----------
  const save = (() => {
    const def = { route: 'kisa', light: 'gunduz', diff: 'normal', me: 'boyes', swap: false, sfx: true, music: true, wins: {}, best: {}, races: 0 };
    let d = def;
    try { d = Object.assign({}, def, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (e) { d = def; }
    d.wins = Object.assign({ boyes: 0, hasan: 0 }, d.wins);
    d.best = d.best || {};
    if (!Y.LIGHTS[d.light]) d.light = 'gunduz';
    if (!Y.DIFF[d.diff]) d.diff = 'normal';
    if (d.route !== 'kisa' && d.route !== 'uzun') d.route = 'kisa';
    if (!Y.CHARS[d.me]) d.me = 'boyes';
    return { d, write() { try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) { /* private mode */ } } };
  })();
  const S = save.d;

  const el = {
    game: $('#game'), safe: $('#safe'), pads: $('#pads'), pauseBtn: $('#pauseBtn'),
    loadBar: $('#loadBar'), loadText: $('.load-text'),
    pause: $('#pause'), results: $('#results'), help: $('#help'), toast: $('#toast'),
    setup: $('#setup'), cards: $('.cards'), vs: $('#vs'),
  };
  const g = el.game.getContext('2d', { alpha: false });

  // ---------- state ----------
  const G = { mode: '1p' };
  let screen = 'loading';
  let R = null;            // the race on screen (a real race or the menu demo)
  let bank = null;         // track + pre-drawn art + renderer for the current race
  let views = [];
  let paused = false;
  let acc = 0;
  let demo = null;
  let touchUI = matchMedia('(pointer: coarse)').matches;
  let cssW = 0, cssH = 0, scale = 1, quality = 1;
  const touched = [];

  // ---------- screens ----------
  function show(name) {
    screen = name;
    for (const s of $$('.screen')) s.classList.toggle('on', s.id === name);
    document.body.dataset.screen = name;
    if (document.activeElement && document.activeElement.blur && name === 'race') document.activeElement.blur();
    updatePauseBtn();
  }
  const overlayOn = (o, on) => o.classList.toggle('on', on);
  let toastT = 0;
  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.toast.classList.remove('on'), 2400);
  }

  // ---------- canvas size ----------
  function readSafe() {
    const cs = getComputedStyle(el.safe);
    const n = (v) => parseFloat(v) || 0;
    return { t: n(cs.paddingTop), r: n(cs.paddingRight), b: n(cs.paddingBottom), l: n(cs.paddingLeft) };
  }
  function resize() {
    cssW = Math.max(1, window.innerWidth);
    cssH = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const budget = (touchUI ? 1.25e6 : 2.3e6) * quality;
    scale = clamp(Math.min(dpr, Math.sqrt(budget / (cssW * cssH))), 0.45, 3);
    el.game.width = Math.round(cssW * scale);
    el.game.height = Math.round(cssH * scale);
    el.game.style.width = cssW + 'px';
    el.game.style.height = cssH + 'px';
    layout();
  }

  // ---------- views (one per player on screen) ----------
  function newView(owner) {
    return {
      owner, msgs: [], banner: null, parts: [], flakes: [], shake: 0, snowAmt: 0, speedAmt: 0,
      camX: owner.x * ROAD * 0.88, sky: 0, cam: { x: 0, y: 0, z: 0, sky: 0 }, touchIn: {}, padEl: null,
    };
  }

  function layout() {
    if (!R) { views = []; buildPads(); return; }
    const W = cssW, H = cssH, s = scale;
    const sf = readSafe();
    const rects = [];
    const two = R.mode === '2p';
    if (!two) {
      const i = R.mode === 'demo' ? demo.owner : R.players.findIndex((p) => p.human);
      rects.push({ p: i, x: 0, y: 0, w: W, h: H, rot: 0, ins: { t: sf.t, b: sf.b, l: sf.l, r: sf.r } });
    } else if (touchUI && H > W) {
      const h2 = Math.floor(H / 2);
      rects.push({ p: 0, x: 0, y: h2, w: W, h: H - h2, rot: 0, ins: { t: 0, b: sf.b, l: sf.l, r: sf.r } });
      rects.push({ p: 1, x: 0, y: 0, w: W, h: h2, rot: 1, ins: { t: 0, b: sf.t, l: sf.r, r: sf.l } });
    } else {
      const w2 = Math.floor(W / 2);
      rects.push({ p: 0, x: 0, y: 0, w: w2, h: H, rot: 0, ins: { t: sf.t, b: sf.b, l: sf.l, r: 0 } });
      rects.push({ p: 1, x: w2, y: 0, w: W - w2, h: H, rot: 0, ins: { t: sf.t, b: sf.b, l: 0, r: sf.r } });
    }
    if (views.length !== rects.length || views.some((v, k) => v.owner !== R.players[rects[k].p])) {
      views = rects.map((r) => newView(R.players[r.p]));
    }
    const racing = R.mode !== 'demo';
    const pauseMid = two && !touchUI && !(H > W);
    rects.forEach((r, k) => {
      const v = views[k];
      v.css = r;
      v.rot = r.rot;
      v.x = Math.round(r.x * s); v.y = Math.round(r.y * s);
      v.w = Math.round(r.w * s); v.h = Math.round(r.h * s);
      v.touch = touchUI && racing;
      const u = clamp(Math.min(r.w * 1.3, r.h * 1.4) / 140, 4, 7.5);
      v.u = u * s;
      v.px = s;
      v.safeTop = r.ins.t * s;
      v.safeBot = r.ins.b * s;
      v.insetL = r.ins.l * s;
      v.insetR = r.ins.r * s;
      if (racing && !touchUI) {
        if (!two) v.insetR += 52 * s;
        else if (pauseMid) { if (k === 0) v.insetR += 28 * s; else v.insetL += 28 * s; }
      }
      v.btn = clamp(Math.min(r.w, r.h) * 0.17, 54, 88);
      v.ctrlH = v.touch ? (v.btn + 14 + r.ins.b) * s : 0;
      // camera: the car fills more of a narrow screen and sits above the touch buttons
      const a = r.w / r.h;
      const t = clamp((a - 0.5) / 1.3, 0, 1);
      const carFrac = lerp(0.27, 0.16, t);
      const kk = carFrac * v.w / 640;
      const hy = v.h * lerp(0.36, 0.48, t);
      let carBase = v.h * (v.touch ? lerp(0.79, 0.86, t) : lerp(0.86, 0.9, t)) - v.safeBot * 0.5;
      if (v.touch) carBase = Math.min(carBase, v.h - v.ctrlH - 4 * s);
      v.vp = { w: v.w, h: v.h, f: kk * Y.CAM_BACK, hy, N: two ? 230 : 300, camH: (carBase - hy) / kk, owner: v.owner };
      v.hudOpts = hudOpts(v, k);
    });
    buildPads();
    updatePauseBtn();
  }

  function hudOpts(v, k) {
    const two = R.mode === '2p';
    const pad = padFor(v.owner.i);
    if (v.touch) return { nitroKey: '', startHint: 'YEŞİL YANINCA NİTRO: SÜPER KALKIŞ!' };
    if (pad) return { nitroKey: 'X', startHint: 'RT GAZ · YEŞİL YANINCA X: SÜPER KALKIŞ!' };
    if (!two) return { nitroKey: 'BOŞLUK', startHint: '↑ GAZ · ← → DİREKSİYON · YEŞİLDE BOŞLUK: SÜPER KALKIŞ!' };
    return k === 0
      ? { nitroKey: 'BOŞLUK', startHint: 'W GAZ · A D DİREKSİYON · YEŞİLDE BOŞLUK!' }
      : { nitroKey: 'ENTER', startHint: '↑ GAZ · ← → DİREKSİYON · YEŞİLDE ENTER!' };
  }

  function updatePauseBtn() {
    const b = el.pauseBtn;
    const on = screen === 'race' && R && R.mode !== 'demo' && !touchUI;
    b.classList.toggle('show', !!on);
    if (on && R.mode === '2p' && !(cssH > cssW)) { b.style.left = 'calc(50% - 22px)'; b.style.right = 'auto'; }
    else { b.style.left = ''; b.style.right = ''; }
  }

  // ---------- touch buttons ----------
  const ICON = {
    left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 3.5 7 12l8.5 8.5 2.1-2.1L11.2 12l6.4-6.4z"/></svg>',
    right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3.5 17 12l-8.5 8.5-2.1-2.1 6.4-6.4-6.4-6.4z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
  };
  const ptrs = new Map();

  function buildPads() {
    const want = views.filter((v) => v.touch && screen === 'race');
    const sig = want.map((v) => v.owner.i + ':' + v.rot).join(',');
    if (el.pads.dataset.sig !== sig) {
      el.pads.innerHTML = '';
      ptrs.clear();
      for (const v of views) v.padEl = null;
      for (const v of want) {
        const d = document.createElement('div');
        d.className = 'pad' + (v.rot ? ' rot' : '');
        d.innerHTML =
          `<button class="tb left" data-k="left" type="button" aria-label="Sola">${ICON.left}</button>` +
          `<button class="tb right" data-k="right" type="button" aria-label="Sağa">${ICON.right}</button>` +
          '<button class="tb brake" data-k="brake" type="button">FREN</button>' +
          '<button class="tb nitro" data-k="nitro" type="button"><span class="fill"></span><b>NİTRO</b></button>' +
          `<button class="tb ppause" data-k="pause" type="button" aria-label="Duraklat">${ICON.pause}</button>`;
        d.addEventListener('pointerdown', onPadDown);
        d.addEventListener('contextmenu', (e) => e.preventDefault());
        el.pads.appendChild(d);
        v.padEl = d;
        v.nitroEl = d.querySelector('.nitro');
      }
      el.pads.dataset.sig = sig;
    } else {
      const pads = [...el.pads.children];
      want.forEach((v, k) => { v.padEl = pads[k]; v.nitroEl = pads[k] && pads[k].querySelector('.nitro'); });
    }
    for (const v of want) {
      const d = v.padEl, r = v.css;
      if (!d) continue;
      Object.assign(d.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
      d.style.setProperty('--b', v.btn + 'px');
      d.style.setProperty('--sl', r.ins.l + 'px');
      d.style.setProperty('--sr', r.ins.r + 'px');
      d.style.setProperty('--sb', r.ins.b + 'px');
    }
    syncTouch();
  }

  function onPadDown(e) {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    e.preventDefault();
    A.init();
    const v = views.find((x) => x.padEl === e.currentTarget);
    if (!v) return;
    if (b.dataset.k === 'pause') { setPause(true); return; }
    try { b.setPointerCapture(e.pointerId); } catch (err) { /* not supported */ }
    ptrs.set(e.pointerId, { v, k: b.dataset.k, el: b });
    syncTouch();
  }
  function onPtrMove(e) {
    const pt = ptrs.get(e.pointerId);
    if (!pt || (pt.k !== 'left' && pt.k !== 'right')) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    const b = hit && hit.closest ? hit.closest('[data-k]') : null;
    if (b && b !== pt.el && pt.v.padEl && pt.v.padEl.contains(b) && (b.dataset.k === 'left' || b.dataset.k === 'right')) {
      pt.k = b.dataset.k; pt.el = b;
      syncTouch();
    }
  }
  function onPtrUp(e) { if (ptrs.delete(e.pointerId)) syncTouch(); }
  addEventListener('pointermove', onPtrMove, { passive: true });
  addEventListener('pointerup', onPtrUp);
  addEventListener('pointercancel', onPtrUp);

  function syncTouch() {
    for (const v of views) v.touchIn = { left: false, right: false, brake: false, nitro: false };
    for (const pt of ptrs.values()) if (pt.v.touchIn) pt.v.touchIn[pt.k] = true;
    for (const v of views) {
      if (!v.padEl) continue;
      for (const b of v.padEl.querySelectorAll('[data-k]')) b.classList.toggle('on', !!v.touchIn[b.dataset.k]);
    }
  }

  // switch to touch controls the first time someone touches the screen
  addEventListener('touchstart', () => {
    if (!touchUI) {
      touchUI = true;
      if (R && R.mode !== 'demo') layout();
    }
  }, { passive: true });

  // ---------- keyboard ----------
  const keys = new Set();
  const KEYS = {
    solo: { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], gas: ['ArrowUp', 'KeyW'], brake: ['ArrowDown', 'KeyS'], nitro: ['Space', 'ShiftLeft', 'ShiftRight', 'KeyN', 'Enter'], horn: ['KeyH', 'KeyQ'] },
    p1: { left: ['KeyA'], right: ['KeyD'], gas: ['KeyW'], brake: ['KeyS'], nitro: ['Space', 'ShiftLeft', 'KeyF'], horn: ['KeyQ', 'KeyE'] },
    p2: { left: ['ArrowLeft'], right: ['ArrowRight'], gas: ['ArrowUp'], brake: ['ArrowDown'], nitro: ['Enter', 'NumpadEnter', 'ShiftRight', 'Numpad0', 'Period'], horn: ['ControlRight', 'Slash', 'Numpad1'] },
  };
  const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'NumpadEnter', 'ShiftLeft', 'ShiftRight', 'ControlRight', 'Slash', 'Period']);

  addEventListener('keydown', (e) => {
    A.init();
    const racing = screen === 'race' && R && R.mode !== 'demo';
    if (racing && GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'KeyM') { toggleSfx(); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (el.help.classList.contains('on')) { overlayOn(el.help, false); return; }
      if (racing && !R.shown) { setPause(!paused); return; }
      if (screen === 'setup') { openMenu(); return; }
    }
    if (screen === 'vs') { skipVS(); return; }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); ptrs.clear(); syncTouch(); });

  // ---------- gamepads ----------
  let gpads = [];
  const gprev = new Map();
  function pollPads() {
    const list = navigator.getGamepads ? [...navigator.getGamepads()].filter((p) => p && p.connected) : [];
    gpads = list.map((gp) => {
      const b = (i) => gp.buttons[i] || { pressed: false, value: 0 };
      const ax = gp.axes[0] || 0;
      let steer = Math.abs(ax) > 0.18 ? (ax - Math.sign(ax) * 0.18) / 0.82 : 0;
      if (b(14).pressed) steer = -1;
      if (b(15).pressed) steer = 1;
      const st = {
        steer,
        gas: b(7).value > 0.15 || b(0).pressed || b(12).pressed,
        brake: b(6).value > 0.2 || b(1).pressed || b(13).pressed,
        nitro: b(2).pressed || b(5).pressed,
        horn: b(3).pressed || b(4).pressed,
        start: b(9).pressed, a: b(0).pressed, back: b(1).pressed,
        up: b(12).pressed || (gp.axes[1] || 0) < -0.6, down: b(13).pressed || (gp.axes[1] || 0) > 0.6,
        l: b(14).pressed || ax < -0.6, r: b(15).pressed || ax > 0.6,
      };
      const pv = gprev.get(gp.index) || {};
      st.edge = (k) => st[k] && !pv[k];
      gprev.set(gp.index, { start: st.start, a: st.a, back: st.back, up: st.up, down: st.down, l: st.l, r: st.r });
      return st;
    });
    if (gpads.length) menuPad();
  }
  const padFor = (i) => (R && R.mode === '2p' ? gpads[i] : i === 0 || !R || R.mode !== '2p' ? gpads[0] : null) || null;

  function focusables() {
    return $$('button').filter((b) => !b.disabled && !b.closest('#pads') && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
  }
  function moveFocus(d) {
    const list = focusables();
    if (!list.length) return;
    let i = list.indexOf(document.activeElement);
    i = i < 0 ? 0 : (i + d + list.length) % list.length;
    list[i].focus();
  }
  function menuPad() {
    const any = (k) => gpads.some((p) => p.edge(k));
    const racing = screen === 'race' && R && R.mode !== 'demo';
    if (any('start') && racing && !R.shown) { setPause(!paused); return; }
    if (racing && !paused && !R.shown) return;
    if (screen === 'vs') { if (any('a') || any('start')) skipVS(); return; }
    if (any('up') || any('l')) moveFocus(-1);
    if (any('down') || any('r')) moveFocus(1);
    if (any('a')) {
      const f = document.activeElement;
      if (f && f.tagName === 'BUTTON' && f.getClientRects().length) f.click();
      else primaryButton()?.click();
    }
    if (any('back')) backAction();
  }
  function primaryButton() {
    if (el.help.classList.contains('on')) return $('#btnHelpClose');
    if (el.pause.classList.contains('on')) return $('#btnResume');
    if (el.results.classList.contains('on')) return $('#btnAgain');
    if (screen === 'setup') return $('#btnGo');
    if (screen === 'menu') return $('#btn1p');
    return null;
  }
  function backAction() {
    if (el.help.classList.contains('on')) overlayOn(el.help, false);
    else if (el.pause.classList.contains('on')) setPause(false);
    else if (el.results.classList.contains('on')) quitToMenu();
    else if (screen === 'setup') openMenu();
  }

  // ---------- reading the controls for each player ----------
  const hornWas = [false, false];
  function gatherInput() {
    const two = R.mode === '2p';
    R.players.forEach((p, i) => {
      if (!p.human) return;
      const map = two ? (i === 0 ? KEYS.p1 : KEYS.p2) : KEYS.solo;
      const k = (list) => list.some((c) => keys.has(c));
      let steer = (k(map.right) ? 1 : 0) - (k(map.left) ? 1 : 0);
      let gas = k(map.gas), brake = k(map.brake), nitro = k(map.nitro), horn = k(map.horn);
      const gp = padFor(i);
      if (gp) {
        steer += gp.steer; gas = gas || gp.gas; brake = brake || gp.brake;
        nitro = nitro || gp.nitro; horn = horn || gp.horn;
      }
      const v = views.find((x) => x.owner === p);
      if (v && v.touch) {
        const t = v.touchIn;
        steer += (t.right ? 1 : 0) - (t.left ? 1 : 0);
        brake = brake || t.brake;
        nitro = nitro || t.nitro;
        if (!brake) gas = true; // gas is held for you on touch screens
      }
      p.in.steer = clamp(steer, -1, 1);
      p.in.gas = gas && !brake;
      p.in.brake = brake;
      p.in.nitro = nitro;
      p.in.horn = horn;
      if (horn && !hornWas[i] && R.phase === 'race') Y.honk(R, p);
      hornWas[i] = horn;
      if (snd && snd.horns[i]) snd.horns[i].set(horn);
    });
  }

  // ---------- sound during a race ----------
  let snd = null;
  function startRaceAudio() {
    A.init();
    stopRaceAudio();
    if (!A.ready) return;
    snd = {
      eng: R.players.map((p) => (p.human || R.mode === '1p' ? A.engine(p.car.engine) : null)),
      horns: R.players.map((p) => (p.human ? A.horn(p.car.horn) : null)),
      wind: A.loopNoise('highpass', 1300, 0.5),
      scrape: A.loopNoise('bandpass', 2600, 3),
      rumble: A.loopNoise('lowpass', 150, 1),
    };
  }
  function stopRaceAudio() {
    A.musicStop();
    A.tunnel(0);
    if (!snd) return;
    A.stopAll();
    for (const h of snd.horns) if (h) h.stop();
    for (const k of ['wind', 'scrape', 'rumble']) if (snd[k]) snd[k].stop();
    snd = null;
  }
  function updateAudio() {
    if (!snd || !R) return;
    const humans = R.players.filter((p) => p.human);
    const me = humans[0];
    const fade = R.shown ? 0.35 : 1;
    const sideBySide = R.mode === '2p' && !(touchUI && cssH > cssW);
    R.players.forEach((p, i) => {
      const e = snd.eng[i];
      if (!e) return;
      let rpm, gear;
      if (R.phase === 'countdown') { rpm = 0.1 + p.rev * 0.78; gear = 0; }
      else { const r = A.rpmOf(p.v, Y.V * p.car.vmax); rpm = r.rpm; gear = r.gear; }
      const load = p.in.gas || p.nitroOn || p.boost > 0 ? 1 : 0.25;
      let vol = 0.85, pan = 0;
      if (R.mode === '2p') { vol = 0.62; pan = sideBySide ? (i === 0 ? -0.5 : 0.5) : 0; }
      else if (!p.human && me) {
        const d = Math.abs(p.z - me.z);
        vol = 0.5 * clamp(1 - d / 14000, 0, 1);
        pan = clamp((p.x - me.x) * 0.9, -0.8, 0.8);
      }
      e.set(rpm, load, vol * fade, pan, gear);
    });
    let sp = 0, scr = 0, rum = 0, tun = 0;
    for (const p of humans) {
      sp = Math.max(sp, p.v / Y.V);
      if (p.scrape) scr = 1;
      if (p.rumble && p.v > 1200) rum = 1;
      if (Y.segAt(R.track, p.z).tunnel) tun = 1;
    }
    snd.wind.set(0.06 * sp * sp * fade);
    snd.scrape.set(scr * 0.16 * fade);
    snd.rumble.set(rum * 0.3 * fade);
    A.tunnel(tun);
  }

  // ---------- messages on a player's screen ----------
  const viewsOf = (p) => views.filter((v) => v.owner === p);
  function msg(vs, text, col, sub, size, dur) {
    for (const v of vs) {
      v.msgs.push({ text, col, sub, size: size || 5, t: 0, dur: dur || 1.3 });
      if (v.msgs.length > 3) v.msgs.shift();
    }
  }
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const buzz = (ms) => { if (touchUI && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } } };
  let lastTaunt = -99;

  function handleEvents() {
    if (!R.events.length) return;
    const real = R.mode !== 'demo';
    for (const e of R.events) {
      const p = e.p;
      const vs = p ? viewsOf(p) : [];
      const human = !!(p && p.human);
      switch (e.type) {
        case 'count': if (real) A.beep(false); break;
        case 'go': if (real) { A.beep(true); if (S.music) A.musicStart(); } break;
        case 'early': msg(vs, 'ERKEN!', '#ff5a5a', 'Motor boğuldu', 5, 1.5); if (human) A.early(); break;
        case 'perfect': msg(vs, 'SÜPER KALKIŞ!', '#5dff8a', null, 4.6, 1.5); if (human) A.perfect(); break;
        case 'nitro': if (human) A.nitro(); break;
        case 'crash': {
          for (const v of vs) {
            v.shake = 1;
            const os = v.vp.ownerScreen;
            if (os) { Y.fx.spark(v, os.x, os.y - os.h * 0.9, 1, 6); Y.fx.spark(v, os.x, os.y - os.h * 0.9, -1, 6); Y.fx.smoke(v, os.x, os.y - os.h * 0.92, os.w, 7); }
          }
          msg(vs, 'GÜM!', '#ff6a3d', null, 5.4, 0.9);
          if (human) { A.crash(); buzz(70); }
          else if (real && R.mode === '1p') {
            const me = R.players.find((x) => x.human);
            if (me && Math.abs(me.z - p.z) < 9000) msg(viewsOf(me), `${p.ch.upper} ÇARPTI!`, '#ffffff', null, 3, 1.3);
          }
          break;
        }
        case 'side': {
          for (const v of vs) {
            v.shake = Math.max(v.shake, 0.45);
            const os = v.vp.ownerScreen;
            const s = e.t && e.t.x > p.x ? 1 : -1;
            if (os) Y.fx.spark(v, os.x + s * os.w * 0.45, os.y - os.h * 0.4, -s, 5);
          }
          if (human) { A.bump(); buzz(30); }
          break;
        }
        case 'makas': {
          const label = Y.MAKAS[Math.min(e.combo - 1, Y.MAKAS.length - 1)];
          msg(vs, label, '#ffe14a', e.combo > 1 ? `x${e.combo} SERİ · +NİTRO` : '+NİTRO', 4.2, 1.1);
          if (human) A.whoosh();
          break;
        }
        case 'bump': {
          msg(vs, 'ARKADAN DALDIN!', '#ff9a5a', null, 3.6, 1.2);
          msg(viewsOf(e.other), 'ARKADAN VURDU!', '#ff9a5a', p.ch.upper, 3.6, 1.2);
          for (const v of [...vs, ...viewsOf(e.other)]) v.shake = Math.max(v.shake, 0.6);
          if (human || e.other.human) { A.bump(); buzz(40); }
          break;
        }
        case 'rub': {
          const all = [...vs, ...viewsOf(e.other)];
          msg(all, 'SÜRTÜŞME!', '#ffb36a', null, 3.2, 0.9);
          for (const v of all) {
            v.shake = Math.max(v.shake, 0.35);
            const os = v.vp.ownerScreen;
            const s = (v.owner === p ? e.other.x - p.x : p.x - e.other.x) > 0 ? 1 : -1;
            if (os) Y.fx.spark(v, os.x + s * os.w * 0.48, os.y - os.h * 0.35, -s, 6);
          }
          if (real) A.bump();
          break;
        }
        case 'draft': if (human) A.tick(); break;
        case 'section': for (const v of vs) v.banner = { title: e.sec.title, sub: e.sec.sub, t: 0, dur: 3.2 }; break;
        case 'nearEnd': msg(vs, 'BİTİŞE AZ KALDI!', '#ffffff', null, 3.4, 1.8); break;
        case 'finish': {
          if (!real) break;
          const other = R.players[1 - p.i];
          if (human) { if (e.place === 1) A.win(); else A.lose(); }
          if (other && !other.finished) msg(viewsOf(other), `${p.ch.upper} BİTİRDİ!`, '#ffffff', e.place === 1 ? 'Yetiş!' : null, 3.6, 2.2);
          if (e.place === 1) A.say('Kazanan ' + p.ch.name);
          break;
        }
        case 'lead': {
          if (!real) break;
          msg(vs, 'ÖNE GEÇTİN!', '#7dff9b', null, 4, 1.3);
          let sub = null;
          if (!human && R.time - lastTaunt > 12) { sub = '“' + pick(Y.TAUNTS[p.id]) + '”'; lastTaunt = R.time; }
          msg(viewsOf(e.other), `${p.ch.upper} ÖNE GEÇTİ!`, '#ff8a8a', sub, 3.6, sub ? 2.4 : 1.4);
          if (human) A.overtake();
          break;
        }
        default: break;
      }
    }
    R.events.length = 0;
  }

  // ---------- drawing ----------
  function clearCars() {
    for (const s of touched) s.cars = null;
    touched.length = 0;
  }

  function draw(dt, alpha) {
    const segs = bank.track.segs;
    clearCars();
    const put = (c) => {
      c.rz = c.prevZ + (c.z - c.prevZ) * alpha;
      const s = segs[Math.floor(c.rz / SEG)];
      if (!s) return;
      if (!s.cars) { s.cars = []; touched.push(s); }
      s.cars.push(c);
    };
    for (const t of R.traffic) if (t.active) put(t);
    for (const p of R.players) put(p);
    const time = performance.now() / 1000;
    for (const v of views) drawView(v, dt, time);
    if (views.length === 2) {
      const s = scale;
      g.fillStyle = '#05070d';
      const a = views[0], b = views[1];
      if (a.y !== b.y) g.fillRect(0, a.y - 2 * s, el.game.width, 4 * s);
      else g.fillRect(b.x - 2 * s, 0, 4 * s, el.game.height);
    }
  }

  function drawView(v, dt, time) {
    const p = v.owner, vp = v.vp, T = bank.track, rend = bank.renderer;
    const seg = Y.segAt(T, p.rz);
    const frac = clamp((p.rz - seg.i * SEG) / SEG, 0, 1);
    const roadY = lerp(seg.y1, seg.y2, frac);
    const sp = p.v / Y.V;
    const k = Math.min(1, dt * 7);
    v.camX += (p.x * ROAD * 0.88 - v.camX) * k;
    v.sky += seg.curve * sp * dt * 0.12;
    v.shake = Math.max(0, v.shake - dt * 2.4);
    const sh = v.shake * v.shake;
    const rum = p.rumble && p.v > 1000 ? 1 : 0;
    v.cam.x = v.camX + Math.sin(time * 71) * sh * 95;
    v.cam.y = roadY + vp.camH + Math.cos(time * 93) * sh * 55 + rum * Math.sin(time * 140) * 14;
    v.cam.z = p.rz - Y.CAM_BACK;
    v.cam.sky = v.sky;
    vp.owner = p;
    vp.ownerScreen = null;

    g.save();
    g.translate(v.x, v.y);
    if (v.rot) { g.translate(v.w, v.h); g.rotate(Math.PI); }
    g.beginPath(); g.rect(0, 0, v.w, v.h); g.clip();
    const tags = rend.render(g, vp, v.cam, { time });
    const night = rend.night;
    const camSeg = Y.segAt(T, Math.max(0, v.cam.z));
    if (night > 0.3 && !camSeg.tunnel) Y.drawHeadlights(g, v, night);
    // snow
    v.snowAmt += ((camSeg.tunnel ? 0 : camSeg.snow) - v.snowAmt) * Math.min(1, dt * (camSeg.tunnel ? 5 : 1.5));
    if (v.snowAmt > 0.02) {
      if (!paused) Y.snow.step(v, dt, v.snowAmt, sp, p.steer);
      Y.snow.draw(g, v, night > 0.5);
    }
    // nitro speed lines
    const boosting = p.nitroOn || p.boost > 0;
    v.speedAmt += ((boosting ? 1 : 0) - v.speedAmt) * Math.min(1, dt * 4);
    Y.drawSpeedLines(g, v, v.speedAmt, time);
    // sparks from the guardrail
    const os = vp.ownerScreen;
    if (os && p.scrape && Math.random() < 0.7) Y.fx.spark(v, os.x + Math.sign(p.x) * os.w * 0.5, os.y - os.h * 0.3, -Math.sign(p.x), 2);
    Y.fx.step(v, dt);
    Y.fx.draw(g, v);
    if (R.mode !== 'demo') {
      if (R.phase !== 'countdown') Y.drawTags(g, v, tags);
      for (const m of v.msgs) m.t += dt;
      v.msgs = v.msgs.filter((m) => m.t < m.dur);
      if (v.banner) { v.banner.t += dt; if (v.banner.t > v.banner.dur) v.banner = null; }
      Y.drawHUD(g, v, R, v.hudOpts);
    }
    g.restore();
    if (v.nitroEl) {
      v.nitroEl.style.setProperty('--n', p.nitro.toFixed(3));
      v.nitroEl.classList.toggle('full', p.nitro > 0.98);
    }
  }

  // ---------- main loop ----------
  let last = performance.now();
  let emaDt = 1 / 60, slowT = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    let dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) dt = 1 / 60;
    if (dt > 0.25) dt = 0.25;
    pollPads();
    if (!R || !bank || screen === 'vs' || screen === 'loading' || screen === 'setup') return;
    if (paused) return;
    if (R.mode !== 'demo') gatherInput();
    acc += Math.min(dt, 0.1);
    let n = 0;
    while (acc >= STEP && n < 20) {
      Y.stepRace(R, STEP);
      handleEvents();
      acc -= STEP;
      n++;
    }
    afterStep(dt);
    if (!R) return;
    updateAudio();
    draw(dt, clamp(acc / STEP, 0, 1));
    adapt(dt);
  }

  // Lower the resolution if the device can't keep up.
  function adapt(dt) {
    if (document.hidden) return;
    emaDt += (dt - emaDt) * 0.06;
    slowT = emaDt > 1 / 47 ? slowT + dt : 0;
    if (slowT > 1.5 && quality > 0.36) {
      quality *= 0.8;
      slowT = 0;
      emaDt = 1 / 60;
      resize();
    }
  }

  function afterStep(dt) {
    if (R.mode === 'demo') {
      demo.t += dt;
      if (demo.t > 9) {
        demo.t = 0;
        const [a, b] = R.players;
        const behind = a.z < b.z ? 0 : 1;
        if (behind !== demo.owner) { demo.owner = behind; layout(); }
      }
      if (R.players.some((p) => p.finished) || R.time > 80) startDemo();
      return;
    }
    if (!R.ended) {
      const done = R.mode === '2p' ? R.players.every((p) => p.finished) : R.players.some((p) => p.human && p.finished);
      if (done) { R.ended = true; R.endAt = R.time + 2.6; }
    }
    if (R.ended && !R.shown && R.time >= R.endAt) { R.shown = true; showResults(); }
  }

  // ---------- menu demo race ----------
  function startDemo() {
    if (!bank) return;
    stopRaceAudio();
    const T = bank.track;
    const starts = T.sections.filter((s) => s.start * SEG < T.finishZ - 120000).map((s) => s.start);
    const segStart = Math.max(T.startSeg + 4, pick(starts) + 12);
    R = Y.createRace({ mode: 'demo', track: T, ids: ['boyes', 'hasan'], humans: [false, false], diff: 'normal', rolling: true, startZ: segStart * SEG });
    const lead = Math.random() < 0.5 ? 0 : 1;
    const lp = R.players[lead];
    lp.z += 1700; lp.prevZ = lp.z;
    demo = { owner: 1 - lead, t: 0 };
    views = [];
    acc = 0;
    clearCars();
    layout();
  }

  // ---------- art banks (pre-drawn sprites for a route and time of day) ----------
  const tracks = {};
  const banks = new Map();
  let carsMap = null;
  function getTrack(route) { return tracks[route] || (tracks[route] = Y.buildTrack(route)); }
  function getBank(route, light) {
    const key = route + '|' + light;
    let b = banks.get(key);
    if (b) { banks.delete(key); banks.set(key, b); return b; }
    const track = getTrack(route);
    const art = Y.buildArt(light, track, carsMap);
    b = { key, route, light, track, art, renderer: new Y.Renderer(track, art, light) };
    banks.set(key, b);
    while (banks.size > 2) banks.delete(banks.keys().next().value);
    return b;
  }

  // ---------- menu ----------
  function renderTally(node) {
    const w = S.wins;
    if (!w.boyes && !w.hasan) { node.innerHTML = ''; return; }
    node.innerHTML = `<span>SKOR</span><span class="b">BOYES</span><b>${w.boyes}</b><span>–</span><b>${w.hasan}</b><span class="h">HASAN GARDAŞ</span>`;
  }
  function openMenu() {
    overlayOn(el.results, false);
    overlayOn(el.pause, false);
    paused = false;
    renderTally($('#tally'));
    if (!R || R.mode !== 'demo') startDemo();
    show('menu');
    layout();
    setTimeout(() => { if (screen === 'menu' && !touchUI) $('#btn1p').focus({ preventScroll: true }); }, 50);
  }

  // ---------- setup ----------
  function statBars() {
    const names = [['hiz', 'HIZ'], ['ivme', 'İVME'], ['yol', 'YOL TUTUŞ'], ['nitro', 'NİTRO']];
    for (const node of $$('.stats')) {
      const st = Y.CARS[node.dataset.car].stats;
      node.innerHTML = names.map(([k, label]) => `<span>${label}</span><span class="bar">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= st[k] ? 'on' : ''}"></i>`).join('')}</span>`).join('');
    }
  }
  function openSetup(mode) {
    G.mode = mode;
    el.setup.dataset.mode = mode;
    el.cards.dataset.mode = mode;
    $('#setupTitle').textContent = mode === '1p' ? 'TEK KİŞİLİK' : 'İKİ KİŞİLİK';
    refreshSetup();
    show('setup');
    setTimeout(() => { if (!touchUI) $('#btnGo').focus({ preventScroll: true }); }, 50);
  }
  function refreshSetup() {
    const one = G.mode === '1p';
    $('#setupHint').textContent = one ? 'Kiminle süreceksin? Karta dokunarak seç.' : 'Aynı cihazda iki kişi. Yer değiştirmek için ⇄';
    el.cards.classList.toggle('flip', one ? false : S.swap);
    const portrait = touchUI && cssH > cssW;
    for (const c of $$('.card')) {
      const id = c.dataset.id;
      c.classList.toggle('sel', one && id === S.me);
      c.setAttribute('aria-pressed', one && id === S.me ? 'true' : 'false');
      let tag, how = '';
      if (one) tag = id === S.me ? 'SEN' : 'BİLGİSAYAR';
      else {
        const first = (S.swap ? 'hasan' : 'boyes') === id;
        tag = first ? '1. OYUNCU' : '2. OYUNCU';
        if (touchUI) how = first ? (portrait ? 'alt ekran' : 'sol ekran') : (portrait ? 'üst ekran' : 'sağ ekran');
        else how = first ? 'W A S D · BOŞLUK' : 'OKLAR · ENTER';
      }
      c.querySelector('.card-tag').innerHTML = `<b>${tag}</b>${how ? `<small>${how}</small>` : ''}`;
    }
    for (const sg of $$('.seg')) {
      const val = S[sg.dataset.opt];
      for (const b of sg.querySelectorAll('button')) {
        b.classList.toggle('sel', b.dataset.v === val);
        b.setAttribute('aria-pressed', b.dataset.v === val ? 'true' : 'false');
      }
    }
  }

  // ---------- VS screen ----------
  let vsState = null;
  const raceIds = () => (G.mode === '1p' ? [S.me, Y.other(S.me)] : S.swap ? ['hasan', 'boyes'] : ['boyes', 'hasan']);
  const ROUTE_LABEL = { kisa: 'DÜZCE → BOLU', uzun: 'DÜZCE → ANKARA' };

  function startVS() {
    A.init();
    A.click();
    stopRaceAudio();
    const ids = raceIds();
    const halves = [$('.vs-half.left', el.vs), $('.vs-half.right', el.vs)];
    ids.forEach((id, k) => {
      const ch = Y.CHARS[id], h = halves[k];
      h.classList.remove('boyes', 'hasan');
      h.classList.add(id);
      $('.vs-car', h).src = ch.photo;
      $('.vs-bust', h).src = ch.bust;
      $('.vs-name', h).textContent = ch.upper;
      $('.vs-sub', h).innerHTML = `${ch.carColor} ${ch.carName} · <i>${ch.plate}</i>`;
      $('.bubble', h).textContent = pick(Y.TAUNTS[id]);
    });
    const km = Math.round(getTrack(S.route).totalKm);
    const parts = [ROUTE_LABEL[S.route], km + ' km', Y.LIGHTS[S.light].label.toUpperCase()];
    if (G.mode === '1p') parts.push('RAKİP: ' + Y.DIFF[S.diff].label.toUpperCase());
    $('.vs-info', el.vs).textContent = parts.join(' · ');
    $('.vs-skip', el.vs).textContent = touchUI ? 'Geçmek için dokun' : 'Geçmek için bir tuşa bas';
    // restart the CSS animations
    for (const n of $$('#vs *')) { n.style.animation = 'none'; }
    void el.vs.offsetWidth;
    for (const n of $$('#vs *')) { n.style.animation = ''; }
    R = null;
    views = [];
    buildPads();
    show('vs');
    vsState = { t0: performance.now(), ready: false, skip: false };
    setTimeout(() => A.whoosh(), 80);
    setTimeout(() => { if (screen === 'vs') A.crash(); }, 560);
    // draw the art while the VS screen is up
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => {
      bank = getBank(S.route, S.light);
      if (!vsState) return;
      vsState.ready = true;
      const wait = Math.max(0, 3400 - (performance.now() - vsState.t0));
      vsState.timer = setTimeout(() => { if (screen === 'vs') startRace(); }, vsState.skip ? 0 : wait);
    }, 30)));
  }
  function skipVS() {
    if (!vsState) return;
    if (performance.now() - vsState.t0 < 700) return;
    vsState.skip = true;
    if (vsState.ready) { clearTimeout(vsState.timer); startRace(); }
  }
  el.vs.addEventListener('pointerdown', () => skipVS());

  // ---------- race ----------
  function startRace() {
    vsState = null;
    overlayOn(el.results, false);
    overlayOn(el.pause, false);
    paused = false;
    const ids = raceIds();
    clearCars();
    R = Y.createRace({
      mode: G.mode, track: bank.track, ids,
      humans: G.mode === '2p' ? [true, true] : [true, false],
      diff: S.diff,
    });
    views = [];
    acc = 0;
    lastTaunt = -99;
    hornWas[0] = hornWas[1] = false;
    show('race');
    layout();
    startRaceAudio();
    wakeOn();
    last = performance.now();
  }

  function setPause(on) {
    if (!R || R.mode === 'demo' || screen !== 'race' || R.shown) return;
    if (paused === on) return;
    paused = on;
    overlayOn(el.pause, on);
    if (on) {
      A.suspend();
      ptrs.clear(); syncTouch();
      setTimeout(() => { if (paused && !touchUI) $('#btnResume').focus({ preventScroll: true }); }, 30);
    } else {
      A.resume();
      last = performance.now();
    }
  }

  function quitToMenu() {
    stopRaceAudio();
    wakeOff();
    paused = false;
    A.resume();
    R = null;
    openMenu();
  }

  // ---------- results ----------
  const timeOf = (p) => (p.finished ? p.finishT : p.estT);
  function showResults() {
    const P = R.players;
    const order = [...P].sort((a, b) => timeOf(a) - timeOf(b));
    const win = order[0], lose = order[1];
    const tW = timeOf(win), tL = timeOf(lose);
    const gap = Math.max(0, tL - tW);
    const one = R.mode === '1p';
    const me = P.find((p) => p.human);
    const iWon = one ? win === me : true;

    // records
    S.wins[win.id] = (S.wins[win.id] || 0) + 1;
    S.races = (S.races || 0) + 1;
    const route = bank.route;
    let record = null;
    for (const p of P) {
      if (!p.human || !p.finished) continue;
      const b = S.best[route];
      if (!b || p.finishT < b.t) { S.best[route] = { t: p.finishT, id: p.id }; record = p; }
    }
    save.write();

    const hero = $('.res-hero');
    hero.classList.remove('boyes', 'hasan');
    hero.classList.add(win.id);
    const bust = $('#resBust');
    bust.src = win.ch.bust;
    bust.alt = win.ch.name;
    $('#resKicker').textContent = one ? (iWon ? 'KAZANDIN!' : 'KAYBETTİN…') : 'KAZANAN';
    $('#resTitle').textContent = win.ch.upper;
    $('#resQuote').textContent = '“' + (gap < 0.5 ? pick(Y.WIN_LINES.close) : pick(Y.WIN_LINES[win.id])) + '”';
    $('#resGap').textContent = gap < 0.01 ? 'Aynı anda! Burun farkı.' : `${Y.fmtSec(gap, 2)} saniye fark · ${ROUTE_LABEL[route]}`;

    const [a, b] = P;
    $('#resA').textContent = a.ch.upper; $('#resA').className = 'c-' + a.id;
    $('#resB').textContent = b.ch.upper; $('#resB').className = 'c-' + b.id;
    const rows = [
      ['SÜRE', (p) => Y.fmtTime(timeOf(p)) + (p.finished ? '' : ' ~'), (p) => timeOf(p), -1],
      ['MAKS. HIZ', (p) => Math.round(p.stats.top * Y.KMH) + ' km/h', (p) => p.stats.top, 1],
      ['MAKAS', (p) => String(p.stats.makas), (p) => p.stats.makas, 1],
      ['EN UZUN SERİ', (p) => (p.stats.maxCombo ? 'x' + p.stats.maxCombo : '–'), (p) => p.stats.maxCombo, 1],
      ['KAZA', (p) => String(p.stats.crash), (p) => p.stats.crash, -1],
      ['NİTRO', (p) => Y.fmtSec(p.stats.nitro, 1) + ' sn', null, 0],
    ];
    $('#resRows').innerHTML = rows.map(([label, f, val, dir]) => {
      let ca = '', cb = '';
      if (val && dir) {
        const va = val(a), vb = val(b);
        if (va !== vb) { if ((va - vb) * dir > 0) ca = 'best'; else cb = 'best'; }
      }
      return `<tr><td>${label}</td><td class="${ca}">${f(a)}</td><td class="${cb}">${f(b)}</td></tr>`;
    }).join('');
    renderTally($('#resTally'));
    const best = S.best[route];
    $('#resBest').innerHTML = best
      ? (record ? '<b>YENİ REKOR!</b> ' : '') + `En iyi süre (${ROUTE_LABEL[route]}): <b>${Y.fmtTime(best.t)}</b> · ${Y.CHARS[best.id].name}`
      : '';
    lastResult = { win, lose, gap, tW, route };
    overlayOn(el.results, true);
    A.musicStop();
    setTimeout(() => { if (el.results.classList.contains('on') && !touchUI) $('#btnAgain').focus({ preventScroll: true }); }, 400);
  }
  let lastResult = null;

  async function share() {
    if (!lastResult) return;
    const { win, lose, gap, tW, route } = lastResult;
    const gapTxt = gap < 0.3 ? 'kıl payı' : `${Y.fmtSec(gap, 2)} saniye farkla`;
    const text = `🏁 Gazla! ${ROUTE_LABEL[route].replace('→', '-')} yarışında ${win.ch.name}, ${lose.ch.acc} ${gapTxt} yendi! Süre: ${Y.fmtTime(tW)}. Rövanş var mı?`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Gazla! Boyes vs Hasan Gardaş', text, url: SHARE_URL }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text + ' ' + SHARE_URL); toast('Kopyalandı! Arkadaşına yapıştır.'); } catch (e) { toast('Paylaşılamadı'); }
  }

  // ---------- sound toggles ----------
  function syncToggles() {
    for (const b of [$('#btnSfx'), ...$$('[data-tog="sfx"]')]) { b.textContent = 'SES: ' + (S.sfx ? 'AÇIK' : 'KAPALI'); b.setAttribute('aria-pressed', String(S.sfx)); }
    for (const b of [$('#btnMusic'), ...$$('[data-tog="music"]')]) { b.textContent = 'MÜZİK: ' + (S.music ? 'AÇIK' : 'KAPALI'); b.setAttribute('aria-pressed', String(S.music)); }
  }
  function toggleSfx() {
    S.sfx = !S.sfx;
    A.setSfx(S.sfx);
    save.write();
    syncToggles();
    if (screen === 'race') toast(S.sfx ? 'Ses açık' : 'Ses kapalı');
  }
  function toggleMusic() {
    S.music = !S.music;
    A.setMusic(S.music);
    if (S.music && R && R.mode !== 'demo' && R.phase === 'race' && !R.shown) A.musicStart();
    save.write();
    syncToggles();
  }

  // ---------- screen wake lock ----------
  let wake = null;
  async function wakeOn() {
    try { if ('wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) { wake = null; }
  }
  function wakeOff() { if (wake) { wake.release().catch(() => {}); wake = null; } }

  // ---------- wiring ----------
  const click = (sel, fn) => $(sel).addEventListener('click', (e) => { A.init(); A.click(); fn(e); });
  click('#btn1p', () => openSetup('1p'));
  click('#btn2p', () => openSetup('2p'));
  click('#btnHelp', () => { overlayOn(el.help, true); setTimeout(() => { if (!touchUI) $('#btnHelpClose').focus({ preventScroll: true }); }, 30); });
  click('#btnHelpClose', () => overlayOn(el.help, false));
  click('#btnBack', () => openMenu());
  click('#btnGo', () => startVS());
  click('#btnSwap', () => { S.swap = !S.swap; save.write(); refreshSetup(); });
  click('#btnResume', () => setPause(false));
  click('#btnRestart', () => { setPause(false); stopRaceAudio(); startRace(); });
  click('#btnQuit', () => quitToMenu());
  click('#btnAgain', () => { stopRaceAudio(); startRace(); });
  click('#btnShare', () => share());
  click('#btnMenu', () => quitToMenu());
  click('#pauseBtn', () => setPause(true));
  click('#btnSfx', () => toggleSfx());
  click('#btnMusic', () => toggleMusic());
  for (const b of $$('[data-tog]')) b.addEventListener('click', () => { if (b.dataset.tog === 'sfx') toggleSfx(); else toggleMusic(); });
  for (const c of $$('.card')) {
    c.addEventListener('click', () => {
      if (G.mode !== '1p') return;
      A.init(); A.click();
      S.me = c.dataset.id;
      save.write();
      refreshSetup();
    });
  }
  for (const sg of $$('.seg')) {
    sg.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      A.init(); A.click();
      S[sg.dataset.opt] = b.dataset.v;
      save.write();
      refreshSetup();
    });
  }
  el.help.addEventListener('click', (e) => { if (e.target === el.help) overlayOn(el.help, false); });
  const fullBtn = $('#btnFull');
  if (touchUI && document.documentElement.requestFullscreen && document.fullscreenEnabled) {
    fullBtn.hidden = false;
    click('#btnFull', () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    });
  }
  addEventListener('pointerdown', () => A.init(), { passive: true });
  addEventListener('resize', () => { resize(); if (screen === 'setup') refreshSetup(); });
  addEventListener('orientationchange', () => setTimeout(resize, 120));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (screen === 'race' && R && R.mode !== 'demo' && !R.shown) setPause(true);
      else A.suspend();
      keys.clear();
    } else {
      if (!paused) A.resume();
      last = performance.now();
      if (screen === 'race' && R && R.mode !== 'demo' && !wake) wakeOn();
    }
  });

  // ---------- loading ----------
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const frameDone = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  function loadImg(src) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
  }
  async function loadFonts() {
    if (!document.fonts || !document.fonts.load) return;
    const sample = 'GAZLA ŞĞİÜÖÇ şğıüöç 0123';
    const specs = ['400 32px "Russo One"', '500 32px "Chakra Petch"', '700 32px "Chakra Petch"'];
    await Promise.race([Promise.all(specs.map((f) => document.fonts.load(f, sample).catch(() => null))), wait(5000)]);
  }
  const setLoad = (f, text) => { el.loadBar.style.width = Math.round(f * 100) + '%'; if (text) el.loadText.textContent = text; };

  async function boot() {
    A.setSfx(S.sfx);
    A.setMusic(S.music);
    syncToggles();
    statBars();
    resize();
    requestAnimationFrame(loop);
    setLoad(0.15);
    Y.IMG = {};
    await Promise.all([
      loadFonts(),
      ...['boyes', 'hasan'].map(async (id) => { Y.IMG['face-' + id] = await loadImg(Y.CHARS[id].face); }),
      ...['bust', 'photo'].flatMap((k) => ['boyes', 'hasan'].map((id) => loadImg(Y.CHARS[id][k]))),
    ]);
    setLoad(0.55, 'Arabalar boyanıyor…');
    await frameDone();
    const skins = Y.trafficSkins();
    carsMap = new Map(skins);
    carsMap.set('mazda', Y.CARS.mazda.skin);
    carsMap.set('alfa', Y.CARS.alfa.skin);
    bank = getBank('kisa', S.light);
    setLoad(1, 'Hazır!');
    await frameDone();
    openMenu();
  }

  // for testing from the console
  Y.game = { get R() { return R; }, get views() { return views; }, get screen() { return screen; }, startRace: () => startRace(), openSetup, startVS, setPause, showResults: () => { if (R) { R.shown = true; showResults(); } }, save: S, getBank, set bank(b) { bank = b; }, get bank() { return bank; }, G };

  boot().catch((e) => {
    console.error(e);
    setLoad(1, 'Bir şeyler ters gitti. Sayfayı yenile.');
  });
})();
