/* Erdal'ı Dövmece — oyun motoru. Erdal'ın lafları sozler.js dosyasında. */
(() => {
  'use strict';

  const SOZ = window.SOZLER || {};
  const $ = (s) => document.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const fmt = (n) => Math.round(n).toLocaleString('tr-TR');
  const now = () => performance.now() / 1000;
  const DEG = 180 / Math.PI;
  const TAU = Math.PI * 2;
  const reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- photo geometry: pixels of the original 900×1600 photo ----------
  const SPR = {
    body: { src: 'img/body.webp', x: 426, y: 727 },
    head: { src: 'img/head.webp', x: 588, y: 544 },
    neck: { src: 'img/neck.webp', x: 605, y: 697 },
  };
  const P = {
    top: 544, bottom: 1600, cx: 650,
    root: { x: 650, y: 1520 },          // body pivot, low so he tilts from the legs
    neck: { x: 656, y: 790 },           // head pivot
    head: { x: 655, y: 645, rx: 70, ry: 100 },
    mouth: { x: 655, y: 692 },
    lens: [{ x: 624, y: 647, rx: 23, ry: 17 }, { x: 680, y: 642, rx: 22, ry: 17 }],
    chestY: 900, waistY: 1120, hipY: 1185,
    groin: { x: 645, y: 1292 },         // where the walnut kick lands, just above the crotch seam
    bendY: 1268,                        // he doubles over from here
  };
  const VIS_BOTTOM = 1330;               // lowest photo row kept above the buttons
  const VIS_CEVIZ = 1445;                // walnut mode: camera pulls back so the crotch clears the buttons
  const BEND = 0.17;                     // how much the torso folds when fully doubled over
  const HEAD_W = 140;
  const TOOLS = {
    punch: { src: 'img/glove.svg', w: 260, h: 180, hx: 248, hy: 92, size: 1.05 },
    slap: { src: 'img/hand.svg', w: 180, h: 220, hx: 98, hy: 140, size: 0.95 },
    kick: { src: 'img/boot.svg', w: 240, h: 210, hx: 226, hy: 168, size: 1.45 },
    ceviz: { src: 'img/boot.svg', w: 240, h: 210, hx: 226, hy: 168, size: 1.25 },
  };
  const WORDS = {
    punch: ['PAT!', 'GÜM!', 'BAM!', 'POW!', 'ÇAT!'],
    slap: ['ŞAK!', 'ŞLAK!', 'ŞAPP!', 'ŞRAK!'],
    kick: ['KÜT!', 'GÜÜM!', 'BOOM!', 'TAK!'],
    ceviz: ['ÇITIRT!', 'ÇAT!', 'ÇITIR!', 'ÇATIR!'],
  };
  const PH = { kx: 55, cx: 9, kr: 80, cr: 8, kq: 320, cq: 11, ky: 260, cy: 22, khr: 150, chr: 6, kh: 380, ch: 16, g: 3200 };

  // ---------- DOM ----------
  const canvas = $('#stage');
  const ctx = canvas.getContext('2d');
  const hud = $('#hud'), modesEl = $('#modes');
  const bubble = $('#bubble'), bubbleIn = bubble.querySelector('.bubble-in'), saidEl = $('#said'), unsaidEl = $('#unsaid');
  const comboEl = $('#combo'), comboN = $('#comboN');
  const hitsEl = $('#hits'), paidEl = $('#paid'), totalEl = $('#total'), barEl = $('#bar');
  const intro = $('#intro'), startBtn = $('#start'), bestEl = $('#best');
  const winEl = $('#win'), winText = $('#winText'), nextBtn = $('#next');
  const btnSfx = $('#btnSfx'), btnVoice = $('#btnVoice');
  const modeBtns = [...document.querySelectorAll('.mode')];

  // ---------- state ----------
  const state = {
    ready: false, started: false, paused: false, mode: 'punch',
    hits: 0, combo: 0, lastHit: -9, level: 1, total: 5000, paid: 0,
    lensHits: [0, 0], hitstop: 0, flash: 0, shake: 0, dizzy: 0, dizzySaid: -9, lastTap: 0, lastMissSay: -9, fidget: 4,
    hunch: 0, sick: 0, tearT: 0,
    mouse: { x: 0, y: 0, show: false },
  };
  const ch = { x: 0, vx: 0, y: 0, vy: 0, r: 0, vr: 0, q: 0, vq: 0, hr: 0, vhr: 0, hx: 0, vhx: 0, hy: 0, vhy: 0, b: 0, vb: 0, air: false };
  const view = { W: 0, H: 0, dpr: 1, s: 0.7, top: 0, cx: 0, rootX: 0, rootY: 0, floor: 0, hudB: 0, capP: 200, wide: false, sx: 0, sy: 0, bgM: 18, visB: VIS_BOTTOM, visT: VIS_BOTTOM };
  let lastMH = null;
  const stats = loadStats();
  const L = {};
  const toolImg = {};
  let bgImg = null;
  const bgCanvas = document.createElement('canvas');
  let HIP = [{ x: 470, y: P.hipY }, { x: 840, y: P.hipY }];

  // ---------- loading ----------
  function loadImg(src) {
    return new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error(src));
      i.src = src;
    });
  }
  function makeLayer(img, spr) {
    const cv = document.createElement('canvas');
    cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const g = cv.getContext('2d');
    g.drawImage(img, 0, 0);
    return { img, cv, g, x: spr.x, y: spr.y, w: cv.width, h: cv.height, marks: [], cracks: [null, null], dirty: false, hm: hitMap(img) };
  }
  // coarse alpha map for hit tests (4 px cells, grown by one cell so near-misses still count)
  function hitMap(img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const Q = 4, w = Math.ceil(c.width / Q), h = Math.ceil(c.height / Q);
    const m = new Uint8Array(w * h), out = new Uint8Array(w * h);
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 70) m[((y / Q) | 0) * w + ((x / Q) | 0)] = 1;
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!m[y * w + x]) continue;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy;
          if (X >= 0 && Y >= 0 && X < w && Y < h) out[Y * w + X] = 1;
        }
      }
    }
    return { Q, w, h, m: out };
  }
  function inside(layer, px, py) {
    const hm = layer.hm;
    const x = Math.floor((px - layer.x) / hm.Q), y = Math.floor((py - layer.y) / hm.Q);
    return x >= 0 && y >= 0 && x < hm.w && y < hm.h && hm.m[y * hm.w + x] === 1;
  }
  function raster(img, scale) {
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  async function load() {
    try {
      const fonts = document.fonts
        ? Promise.race([
          Promise.all([document.fonts.load('40px Bangers', 'PAT ŞĞİ₺'), document.fonts.load('24px "Patrick Hand"', 'kanka ş')]),
          new Promise((r) => setTimeout(r, 2500)),
        ]).catch(() => {})
        : null;
      const [body, head, neck, bg, glove, hand, boot] = await Promise.all([
        loadImg(SPR.body.src), loadImg(SPR.head.src), loadImg(SPR.neck.src), loadImg('img/bg.webp'),
        loadImg(TOOLS.punch.src), loadImg(TOOLS.slap.src), loadImg(TOOLS.kick.src),
      ]);
      await fonts;
      L.body = makeLayer(body, SPR.body);
      L.head = makeLayer(head, SPR.head);
      L.neck = { img: neck, x: SPR.neck.x, y: SPR.neck.y };
      bgImg = bg;
      toolImg.punch = raster(glove, 2); toolImg.slap = raster(hand, 2); toolImg.kick = toolImg.ceviz = raster(boot, 2);
      HIP = hipEdges(L.body);
      state.ready = true;
      startBtn.disabled = false;
      startBtn.textContent = 'BAŞLA!';
      layout();
    } catch (err) {
      startBtn.textContent = 'Yüklenemedi, sayfayı yenile';
      console.error(err);
    }
  }
  function hipEdges(layer) {
    const hm = layer.hm, row = Math.floor((P.hipY - layer.y) / hm.Q);
    let a = -1, b = -1;
    for (let x = 0; x < hm.w; x++) if (hm.m[row * hm.w + x]) { if (a < 0) a = x; b = x; }
    if (a < 0) return HIP;
    return [{ x: layer.x + a * hm.Q + 22, y: P.hipY }, { x: layer.x + b * hm.Q - 18, y: P.hipY }];
  }

  // ---------- layout ----------
  function layout() {
    const W = window.innerWidth, H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    Object.assign(view, { W, H, dpr });
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    view.hudB = hud.getBoundingClientRect().bottom;
    view.safeT = parseFloat(getComputedStyle(hud).paddingTop) - 10 || 0;
    view.floor = modesEl.getBoundingClientRect().top;
    view.wide = W >= 860 && W / H > 0.95;
    view.side = view.wide || (H < 520 && W >= 640 && W / H > 1.25);   // room for the bubble beside his head
    view.visB = view.visT = visTarget();          // a resize jumps straight to the right framing
    frameView();
    if (bgImg) buildBackground();
  }
  // lowest photo row to keep above the buttons; the walnut mode shows more of his legs
  function visTarget() {
    const flat = view.H < 520;
    if (state.mode === 'ceviz') return flat ? 1390 : VIS_CEVIZ;
    return flat ? 1180 : VIS_BOTTOM;
  }
  function frameView() {
    const { W, H } = view;
    const room = view.wide ? Math.max(14, H * 0.025) : clamp(H * 0.12, 60, 120);
    let top = view.hudB + room;
    let s = (view.floor - top) / (view.visB - P.top);
    s = clamp(Math.min(s, (W * 0.92) / 441), 0.18, 1.35);
    top = Math.max(top, view.floor + 50 - (P.bottom - P.top) * s);   // never show the photo's bottom edge
    view.s = s; view.top = top; view.cx = W / 2;
    view.rootX = view.cx + (P.root.x - P.cx) * s;
    view.rootY = top + (P.root.y - P.top) * s;
    const lift = top + (P.bottom - P.top) * s - view.floor - 8;
    view.capP = Math.max(40, Math.min(lift / s - 55, (top - view.hudB * 0.5) / s - 40));
    const headY = top + (P.head.y - P.top) * s;
    comboEl.style.top = Math.max(view.hudB + 6, headY - 50) + 'px';
    comboEl.style.right = Math.max(12, W * 0.05) + 'px';
  }
  function buildBackground() {
    const { W, H, dpr } = view, M = view.bgM;
    bgCanvas.width = Math.round((W + 2 * M) * dpr); bgCanvas.height = Math.round((H + 2 * M) * dpr);
    const g = bgCanvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, M * dpr, M * dpr);
    const k = Math.max((W + 2 * M) / bgImg.width, (H + 2 * M) / bgImg.height);
    const bw = bgImg.width * k, bh = bgImg.height * k;
    const bx = clamp(W / 2 - (P.cx / 900) * bw, W + M - bw, -M);          // bg is the photo minus him
    const shoulderY = view.top + (790 - P.top) * view.s;
    const by = clamp(shoulderY - (760 / 1600) * bh, H + M - bh, -M);        // city lights behind his shoulders
    g.drawImage(bgImg, bx, by, bw, bh);
    g.fillStyle = 'rgba(10, 8, 24, .3)';
    g.fillRect(-M, -M, W + 2 * M, H + 2 * M);
    const cx = view.cx, cy = view.top + (900 - P.top) * view.s;
    let gr = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.6);
    gr.addColorStop(0, 'rgba(255, 190, 110, .16)'); gr.addColorStop(1, 'rgba(255, 190, 110, 0)');
    g.fillStyle = gr; g.fillRect(-M, -M, W + 2 * M, H + 2 * M);
    gr = g.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.45, Math.hypot(W, H) * 0.65);
    gr.addColorStop(0, 'rgba(0, 0, 0, 0)'); gr.addColorStop(1, 'rgba(0, 0, 0, .6)');
    g.fillStyle = gr; g.fillRect(-M, -M, W + 2 * M, H + 2 * M);
  }

  // ---------- transforms ----------
  function bodyMatrix() {
    const s = view.s;
    const trem = ch.b > 0.05 && !reduceMotion ? Math.sin(now() * 63) * 2.4 * Math.min(1, ch.b) : 0;   // knees shaking
    return new DOMMatrix()
      .translateSelf(view.rootX + (ch.x + trem) * s, view.rootY + ch.y * s)
      .rotateSelf(ch.r * DEG)
      .scaleSelf(s * (1 + ch.q * 0.5), s * (1 - ch.q))
      .translateSelf(-P.root.x, -P.root.y);
  }
  // upper body, folded down over the hips when he doubles over
  function torsoMatrix(MB) {
    if (ch.b < 0.003) return MB;
    return MB.translate(P.cx, P.bendY).scaleSelf(1, 1 - BEND * ch.b).translateSelf(-P.cx, -P.bendY);
  }
  function headMatrix(MT) {
    return MT.translate(P.neck.x + ch.hx, P.neck.y + ch.hy).rotateSelf(ch.hr * DEG).translateSelf(-P.neck.x, -P.neck.y);
  }
  function mats() {
    const MB = bodyMatrix(), MT = torsoMatrix(MB);
    return { MB, MT, MH: headMatrix(MT) };
  }
  const pt = (M, x, y) => M.transformPoint(new DOMPoint(x, y));
  function setT(M) {
    const d = view.dpr;
    ctx.setTransform(d, 0, 0, d, view.sx * d, view.sy * d);
    if (M) ctx.transform(M.a, M.b, M.c, M.d, M.e, M.f);
  }

  // ---------- sound (Web Audio, no files) ----------
  const sfx = {
    ctx: null, out: null, noise: null, on: true,
    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 6;
      this.out = this.ctx.createGain(); this.out.gain.value = 0.75;
      this.out.connect(comp).connect(this.ctx.destination);
      const len = (this.ctx.sampleRate * 0.6) | 0;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    },
    resume() { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); },
    suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); },
    ok() { return this.on && this.ctx && this.ctx.state === 'running'; },
    env(g, t0, a, peak, d) {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
    },
    tone(type, f0, f1, dur, vol, delay = 0) {
      const t0 = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t0);
      o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      this.env(g, t0, 0.004, vol, dur);
      o.connect(g).connect(this.out);
      o.start(t0); o.stop(t0 + dur + 0.05);
    },
    hiss(type, f0, q, dur, vol, delay = 0, f1 = 0) {
      const t0 = this.ctx.currentTime + delay;
      const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      s.buffer = this.noise;
      f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t0);
      if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      this.env(g, t0, 0.003, vol, dur);
      s.connect(f).connect(g).connect(this.out);
      s.start(t0, Math.random() * 0.3); s.stop(t0 + dur + 0.05);
    },
    whoosh(mode) {
      if (!this.ok()) return;
      const big = mode === 'kick' || mode === 'ceviz';
      this.hiss('bandpass', big ? 300 : 500, 1.4, big ? 0.16 : 0.11, 0.3, 0, 2200);
    },
    punch() {
      if (!this.ok()) return;
      this.tone('sine', 170, 46, 0.22, 0.95);
      this.tone('triangle', 95, 55, 0.12, 0.45);
      this.hiss('lowpass', 1500, 0.7, 0.12, 0.75);
    },
    slap() {
      if (!this.ok()) return;
      this.hiss('highpass', 1300, 0.5, 0.09, 0.95);
      this.hiss('bandpass', 2700, 1.3, 0.05, 0.8);
      this.tone('square', 900, 280, 0.03, 0.1);
    },
    kick() {
      if (!this.ok()) return;
      this.tone('sine', 140, 40, 0.3, 1);
      this.hiss('lowpass', 900, 0.8, 0.16, 0.8);
      this.tone('triangle', 260, 1150, 0.42, 0.2, 0.06);
    },
    ceviz() {
      if (!this.ok()) return;
      this.tone('sine', 150, 48, 0.2, 0.85);               // thud
      this.hiss('highpass', 2600, 0.8, 0.05, 0.9);         // çıt...
      this.hiss('bandpass', 3400, 2.2, 0.045, 0.75, 0.045); // ...ırt
      this.tone('sine', 620, 2300, 0.4, 0.17, 0.1);         // and his voice goes up
    },
    land(v) {
      if (!this.ok()) return;
      const k = clamp(v / 1800, 0.25, 1);
      this.tone('sine', 100, 38, 0.18, 0.75 * k);
      this.hiss('lowpass', 500, 0.7, 0.12, 0.45 * k);
    },
    coin() {
      if (!this.ok()) return;
      this.tone('square', 988, 988, 0.05, 0.06);
      this.tone('square', 1319, 1319, 0.14, 0.06, 0.05);
    },
    click() { if (this.ok()) this.tone('triangle', 600, 900, 0.05, 0.12); },
    combo(n) {
      if (!this.ok()) return;
      const base = 440 * Math.pow(2, Math.min(n, 60) / 60);
      [0, 4, 7, 12].forEach((s, i) => this.tone('square', base * Math.pow(2, s / 12), base * Math.pow(2, s / 12), 0.09, 0.07, i * 0.06));
    },
    win() {
      if (!this.ok()) return;
      [523, 659, 784, 1047].forEach((f, i) => this.tone('square', f, f, 0.16, 0.09, i * 0.12));
      this.tone('square', 1047, 1047, 0.55, 0.09, 0.5);
      this.tone('triangle', 523, 523, 0.7, 0.12, 0.5);
    },
  };

  // ---------- voice (speech synthesis, Turkish) ----------
  const voice = {
    on: true, ok: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
    v: null, known: false, speaking: false, last: -9,
    init() {
      if (!this.ok) return;
      const choose = () => {
        const all = speechSynthesis.getVoices() || [];
        if (!all.length) return;
        this.known = true;
        const tr = all.filter((v) => /^tr([-_]|$)/i.test(v.lang));
        this.v = tr.find((v) => /cem|tolga|ahmet|emre|erkek|\bmale/i.test(v.name)) || tr.find((v) => v.localService) || tr[0] || null;
      };
      choose();
      if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', choose);
      else speechSynthesis.onvoiceschanged = choose;
    },
    say(line, shout, squeak) {
      if (!this.on || !this.ok || !state.started) return;
      if (this.known && !this.v) return;              // this device has no Turkish voice
      const t = now();
      if (shout && this.speaking && t - this.last < 0.8) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance((line.s || line.t).toLocaleLowerCase('tr-TR'));
        u.lang = 'tr-TR';
        if (this.v) u.voice = this.v;
        u.rate = squeak ? 1.2 : shout ? 1.12 : 1;
        u.pitch = squeak ? 2 : shout ? 1.25 : 0.95;     // a walnut hit leaves him squeaking
        u.onstart = () => { this.speaking = true; };
        u.onend = u.onerror = () => { this.speaking = false; };
        speechSynthesis.speak(u);
        this.speaking = true;
        this.last = t;
      } catch (e) { /* speech is optional */ }
    },
    stop() { if (this.ok) speechSynthesis.cancel(); this.speaking = false; },
  };

  // ---------- speech bubble ----------
  const talk = { line: null, chars: [], n: 0, tt: 0, until: 0, shout: false, idle: true, lock: 0, seq: [], last: new Map(), talking: false, bw: 200, bh: 60, bx: -999, by: -999, side: null };
  function fresh(list) {
    if (list.length < 2) return list[0];
    let l;
    do { l = pick(list); } while (l === talk.last.get(list));
    talk.last.set(list, l);
    return l;
  }
  function nextIdle() {
    if (!talk.seq.length) {
      talk.seq = (SOZ.ana || [{ t: 'Kanka loldeyim' }]).slice();
      if (SOZ.ekstra && SOZ.ekstra.length) talk.seq.push(fresh(SOZ.ekstra));
    }
    return talk.seq.shift();
  }
  function show(line, opt = {}) {
    const shout = !!opt.shout;
    talk.line = line; talk.shout = shout; talk.idle = !opt.react;
    talk.chars = Array.from(line.t);
    talk.n = shout ? talk.chars.length : 0; talk.tt = 0;
    saidEl.textContent = shout ? line.t : '';
    unsaidEl.textContent = shout ? '' : line.t;
    bubble.classList.toggle('shout', shout);
    bubble.classList.toggle('squeak', !!opt.squeak);
    bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
    talk.bw = bubbleIn.offsetWidth; talk.bh = bubbleIn.offsetHeight;
    talk.until = now() + (opt.dur || Math.max(2.6, 1 + talk.chars.length * 0.065));
    talk.capUntil = talk.until + 3;
    if (opt.voice !== false) voice.say(line, shout, !!opt.squeak);
  }
  function react(kind, force, noInat, squeak) {
    const t = now();
    if (!force && t < talk.lock) return;
    let list = SOZ[kind];
    if (!list || !list.length) return;
    if (!force && !noInat && SOZ.inat && SOZ.inat.length && Math.random() < 0.2) list = SOZ.inat;
    show(fresh(list), { shout: true, react: true, dur: force ? 2.4 : 1.6, squeak });
    talk.lock = t + (force ? 1 : 0.55);
  }
  function updateTalk(dt, t) {
    if (!talk.line) { show(nextIdle(), { voice: false }); return; }
    if (t >= talk.until) {
      // let an idle line finish being spoken before moving on
      if (!(talk.idle && voice.speaking && t < talk.capUntil)) { show(nextIdle()); return; }
    }
    if (talk.n < talk.chars.length) {
      talk.tt += dt;
      const n = Math.min(talk.chars.length, Math.floor(talk.tt / 0.03));
      if (n !== talk.n) {
        talk.n = n;
        saidEl.textContent = talk.chars.slice(0, n).join('');
        unsaidEl.textContent = talk.chars.slice(n).join('');
      }
    }
    talk.talking = talk.n < talk.chars.length || voice.speaking;
  }
  function placeBubble(MH) {
    const w = talk.bw, h = talk.bh, W = view.W, gap = 18;
    let x, y, side = 'top', tail;
    if (view.side) {
      const a = pt(MH, P.head.x - P.head.rx - 6, P.mouth.y - 30);
      x = a.x - w - gap; y = a.y - h * 0.7;
      if (x >= 10) { side = 'side'; tail = clamp(a.y - y, 18, h - 18); }
    }
    if (side === 'top') {
      const a = pt(MH, P.head.x, P.top + 6);
      x = clamp(a.x - w / 2, 10, W - w - 10);
      y = Math.max(view.safeT + 4, a.y - h - gap);
      tail = clamp(a.x - x, 22, w - 22);
    }
    if (talk.bx < -900) { talk.bx = x; talk.by = y; }
    talk.bx = lerp(talk.bx, x, 0.3); talk.by = lerp(talk.by, y, 0.3);
    if (talk.side !== side) { bubble.classList.toggle('top', side === 'top'); bubble.classList.toggle('side', side === 'side'); talk.side = side; }
    bubble.style.setProperty('--tail', tail.toFixed(1) + 'px');
    bubble.style.transform = `translate3d(${talk.bx.toFixed(1)}px, ${talk.by.toFixed(1)}px, 0)`;
  }

  // ---------- marks on the photo (bruises, hand prints, cracked glasses) ----------
  const HAND = (() => {
    const p = new Path2D();
    p.ellipse(0, 8, 30, 34, 0, 0, TAU);
    for (const [x, y, rx, ry, r] of [[-22, -38, 9, 26, -0.18], [-7, -46, 9.5, 30, -0.05], [9, -44, 9, 28, 0.06], [23, -34, 8, 22, 0.2]]) {
      p.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r));
      p.ellipse(x, y, rx, ry, r, 0, TAU);
    }
    p.moveTo(-36 + 8, 10);
    p.ellipse(-36, 10, 8, 20, -0.9, 0, TAU);
    return p;
  })();
  function addMark(layer, type, p, side) {
    layer.marks.push({
      type, x: p.x, y: p.y, t0: now(), life: type === 'hand' ? 7 : 9,
      rot: rand(-0.3, 0.3) + (side > 0 ? -0.25 : 0.25), flip: side > 0 ? -1 : 1,
      size: layer === L.head ? 0.6 : 1.1,
    });
    if (layer.marks.length > (layer === L.head ? 3 : 3)) layer.marks.shift();
    layer.dirty = true;
  }
  function crackLens(i, at) {
    const lens = P.lens[i];
    if (L.head.cracks[i]) return false;
    const cx = clamp(at.x, lens.x - lens.rx * 0.5, lens.x + lens.rx * 0.5);
    const cy = clamp(at.y, lens.y - lens.ry * 0.5, lens.y + lens.ry * 0.5);
    const path = new Path2D(), arms = [], n = 6 + ((Math.random() * 3) | 0);
    for (let k = 0; k < n; k++) {
      let a = (k / n) * TAU + rand(-0.25, 0.25), r = 0;
      const pts = [];
      path.moveTo(cx, cy);
      while (r < 34) {
        r += rand(4, 9); a += rand(-0.3, 0.3);
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        path.lineTo(x, y); pts.push([x, y]);
      }
      arms.push(pts);
    }
    for (const ri of [0, 2]) {
      for (let k = 0; k < n; k++) {
        const A = arms[k][ri], B = arms[(k + 1) % n][ri];
        if (A && B && Math.random() < 0.85) { path.moveTo(A[0], A[1]); path.lineTo(B[0], B[1]); }
      }
    }
    L.head.cracks[i] = { path, lens };
    L.head.dirty = true;
    return true;
  }
  function composeLayer(Ly, t) {
    Ly.marks = Ly.marks.filter((m) => t - m.t0 < m.life);
    const cracked = Ly.cracks.some(Boolean);
    const sick = Ly === L.head ? state.sick : 0;
    if (!Ly.dirty && !Ly.marks.length) return;
    const g = Ly.g;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.clearRect(0, 0, Ly.w, Ly.h);
    g.drawImage(Ly.img, 0, 0);
    Ly.dirty = false;
    if (!Ly.marks.length && !cracked && sick < 0.01) return;
    g.save();
    g.translate(-Ly.x, -Ly.y);
    g.globalCompositeOperation = 'source-atop';
    for (const m of Ly.marks) {
      const age = (t - m.t0) / m.life;
      g.globalAlpha = age < 0.65 ? 1 : 1 - (age - 0.65) / 0.35;
      if (m.type === 'bruise') {
        const r = Ly === L.head ? 13 : 26;
        const gr = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, r);
        gr.addColorStop(0, 'rgba(95, 15, 60, .42)');
        gr.addColorStop(0.55, 'rgba(140, 30, 70, .22)');
        gr.addColorStop(1, 'rgba(160, 40, 70, 0)');
        g.fillStyle = gr;
        g.beginPath(); g.arc(m.x, m.y, r, 0, TAU); g.fill();
      } else {
        g.save();
        g.translate(m.x, m.y); g.rotate(m.rot); g.scale(m.flip * m.size, m.size);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, 62);
        const face = Ly === L.head;
        if (face) {
          gr.addColorStop(0, 'rgba(255, 60, 60, .1)'); gr.addColorStop(1, 'rgba(255, 60, 60, 0)');
          g.fillStyle = gr; g.fillRect(-64, -72, 128, 144);
        }
        g.fillStyle = face ? 'rgba(214, 28, 40, .26)' : 'rgba(214, 40, 60, .2)';
        g.fill(HAND);
        g.restore();
      }
    }
    g.globalAlpha = 1;
    if (sick >= 0.01) {                      // turns green after a walnut hit
      const cx = P.head.x, cy = P.head.y + 22;
      const gr = g.createRadialGradient(cx, cy, 8, cx, cy, 100);
      gr.addColorStop(0, `rgba(105, 200, 70, ${(0.4 * sick).toFixed(3)})`);
      gr.addColorStop(0.65, `rgba(105, 200, 70, ${(0.3 * sick).toFixed(3)})`);
      gr.addColorStop(1, 'rgba(105, 200, 70, 0)');
      g.fillStyle = gr;
      g.fillRect(Ly.x, Ly.y, Ly.w, Ly.h);
    }
    for (const c of Ly.cracks) {
      if (!c) continue;
      g.save();
      g.beginPath(); g.ellipse(c.lens.x, c.lens.y, c.lens.rx, c.lens.ry, 0, 0, TAU); g.clip();
      g.fillStyle = 'rgba(210, 230, 255, .08)'; g.fill();
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(20, 20, 30, .35)'; g.lineWidth = 1.4; g.stroke(c.path);
      g.strokeStyle = 'rgba(255, 255, 255, .85)'; g.lineWidth = 0.7; g.stroke(c.path);
      g.restore();
    }
    g.restore();
    g.globalCompositeOperation = 'source-over';
  }

  // ---------- effects ----------
  const fx = [];
  function addFx(o) {
    o.t = 0;
    fx.push(o);
    if (fx.length > 280) fx.splice(0, fx.length - 280);
  }
  function burst(p, text, big, side = 0) {
    const R = HEAD_W * view.s * (big ? 0.62 : 0.44);
    const spikes = [];
    for (let i = 0; i < 24; i++) spikes.push(i % 2 ? rand(0.52, 0.66) : rand(0.9, 1.14));
    const x = clamp(p.x + side * R * 0.55, R * 0.9, view.W - R * 0.9), y = clamp(p.y - R * 0.35, view.hudB + R * 0.6, view.floor - R * 0.6);
    addFx({ kind: 'burst', x, y, R, text, spikes, rot: rand(-0.35, 0.35), life: 0.42, fill: big ? '#ffd21f' : pick(['#ffd21f', '#ffffff', '#7fe3ff']) });
    addFx({ kind: 'ring', x: p.x, y: p.y, R: R * 1.2, life: 0.22 });
  }
  function stars(p, n, spd = 1) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(220, 520) * spd;
      addFx({ kind: 'star', x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 900, r: rand(5, 11), rot: rand(0, TAU), spin: rand(-9, 9), life: rand(0.45, 0.75), c: pick(['#ffe14d', '#fff6b0', '#ffffff']) });
    }
  }
  function coins(p, n) {
    for (let i = 0; i < n; i++) {
      addFx({ kind: 'coin', x: p.x + rand(-10, 10), y: p.y, vx: rand(-260, 260), vy: rand(-620, -280), g: 1500, r: clamp(13 * view.s / 0.7, 9, 18), bounce: 0.45, rot: rand(0, TAU), spin: rand(8, 16), life: rand(1.3, 1.8) });
    }
  }
  function drops(MH, n) {
    for (let i = 0; i < n; i++) {
      const left = Math.random() < 0.5;
      const p = pt(MH, P.head.x + (left ? -1 : 1) * rand(40, 64), P.head.y - rand(10, 60));
      addFx({ kind: 'drop', x: p.x, y: p.y, vx: (left ? -1 : 1) * rand(80, 220), vy: rand(-320, -160), g: 1300, r: rand(5, 8) * view.s / 0.7, life: 0.7 });
    }
  }
  function tear(MH) {
    const i = Math.random() < 0.5 ? 0 : 1, l = P.lens[i];
    const p = pt(MH, l.x + rand(-0.5, 0.5) * l.rx, l.y + l.ry * 0.9);
    addFx({ kind: 'drop', x: p.x, y: p.y, vx: (i ? 1 : -1) * rand(20, 70), vy: rand(-90, -20), g: 1100, r: rand(3.2, 4.6) * view.s / 0.7, life: rand(0.45, 0.6) });
  }
  function shells(p, n) {                    // walnut shell bits
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI * 0.95, -Math.PI * 0.05), v = rand(260, 560);
      addFx({ kind: 'shell', x: p.x + rand(-8, 8), y: p.y + rand(-6, 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 1500, r: rand(7, 12) * view.s / 0.7, rot: rand(0, TAU), spin: rand(-12, 12), life: rand(0.6, 0.9), half: Math.random() < 0.6 });
    }
  }
  function puffs(x, y, n, size = 1) {
    for (let i = 0; i < n; i++) {
      addFx({ kind: 'puff', x: x + rand(-30, 30) * view.s, y: y - rand(0, 14), vx: rand(-120, 120), vy: rand(-70, -10), g: 0, R: rand(16, 30) * size * view.s / 0.7, life: rand(0.4, 0.65) });
    }
  }
  function floatText(x, y, text, color) {
    addFx({ kind: 'text', x, y, text, color, life: 0.95, size: clamp(26 * view.s / 0.7, 20, 34) });
  }
  function updateFx(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i];
      f.t += dt;
      if (f.vx !== undefined) {
        f.vy += (f.g || 0) * dt;
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.bounce && f.y > view.floor - f.r && f.vy > 0) { f.y = view.floor - f.r; f.vy *= -f.bounce; f.vx *= 0.7; }
        if (f.spin) f.rot += f.spin * dt;
      }
      if (f.t >= f.life) fx.splice(i, 1);
    }
  }
  function starPath(g, x, y, r, rot, n = 5, inner = 0.45) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i / (n * 2)) * TAU - Math.PI / 2, rr = i % 2 ? r * inner : r;
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
  }
  function drawCoin(g, x, y, r, phase, alpha) {
    const sx = 0.18 + 0.82 * Math.abs(Math.cos(phase));
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y); g.scale(sx, 1);
    g.beginPath(); g.arc(0, 0, r, 0, TAU);
    g.fillStyle = '#ffcb2e'; g.fill();
    g.lineWidth = Math.max(1.5, r * 0.16); g.strokeStyle = '#7a4c00'; g.stroke();
    g.beginPath(); g.arc(0, 0, r * 0.66, 0, TAU);
    g.lineWidth = r * 0.09; g.strokeStyle = 'rgba(122, 76, 0, .55)'; g.stroke();
    if (sx > 0.45) {
      g.fillStyle = '#7a4c00'; g.font = `${(r * 1.15) | 0}px Bangers, Impact, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('₺', 0, r * 0.08);
    }
    g.restore();
  }
  function drawFx() {
    const g = ctx;
    for (const f of fx) {
      const u = f.t / f.life;
      if (f.kind === 'burst') {
        const k = f.t < 0.07 ? lerp(0.3, 1.2, f.t / 0.07) : f.t < 0.15 ? lerp(1.2, 1, (f.t - 0.07) / 0.08) : 1 + (f.t - 0.15) * 0.15;
        g.save();
        g.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
        g.translate(f.x, f.y); g.rotate(f.rot); g.scale(k, k);
        g.beginPath();
        f.spikes.forEach((m, i) => {
          const a = (i / f.spikes.length) * TAU;
          g.lineTo(Math.cos(a) * f.R * m, Math.sin(a) * f.R * m);
        });
        g.closePath();
        g.fillStyle = f.fill; g.fill();
        g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#111'; g.stroke();
        g.rotate(-f.rot * 0.7);
        g.font = `${(f.R * 0.62) | 0}px Bangers, Impact, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = Math.max(4, f.R * 0.13); g.strokeStyle = '#111'; g.strokeText(f.text, 0, 2);
        g.fillStyle = f.fill === '#ffd21f' ? '#e8141e' : '#e8141e';
        g.fillText(f.text, 0, 2);
        g.restore();
      } else if (f.kind === 'ring') {
        g.save();
        g.globalAlpha = 1 - u;
        g.lineWidth = 6 * (1 - u) + 1; g.strokeStyle = '#fff';
        g.beginPath(); g.arc(f.x, f.y, f.R * (0.3 + u * 0.9), 0, TAU); g.stroke();
        g.restore();
      } else if (f.kind === 'star') {
        g.save();
        g.globalAlpha = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
        starPath(g, f.x, f.y, f.r, f.rot);
        g.fillStyle = f.c; g.fill();
        g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke();
        g.restore();
      } else if (f.kind === 'coin') {
        drawCoin(g, f.x, f.y, f.r, f.rot, u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25);
      } else if (f.kind === 'drop') {
        g.save();
        g.globalAlpha = 1 - u * u;
        g.translate(f.x, f.y); g.rotate(Math.atan2(f.vy, f.vx) - Math.PI / 2);
        g.beginPath();
        g.moveTo(0, -f.r * 2.1);
        g.quadraticCurveTo(f.r * 1.1, -f.r * 0.2, f.r, f.r * 0.2);
        g.arc(0, f.r * 0.2, f.r, 0, Math.PI);
        g.quadraticCurveTo(-f.r * 1.1, -f.r * 0.2, 0, -f.r * 2.1);
        g.fillStyle = '#9fe0ff'; g.fill();
        g.lineWidth = 2; g.strokeStyle = '#123'; g.stroke();
        g.restore();
      } else if (f.kind === 'shell') {
        const r = f.r;
        g.save();
        g.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
        g.translate(f.x, f.y); g.rotate(f.rot);
        g.beginPath();
        if (f.half) { g.ellipse(0, 0, r, r * 0.8, 0, Math.PI, TAU); g.closePath(); }
        else { g.moveTo(-r, 0); g.lineTo(-r * 0.2, -r * 0.8); g.lineTo(r * 0.9, -r * 0.3); g.lineTo(r * 0.5, r * 0.6); g.closePath(); }
        g.fillStyle = '#b57c45'; g.fill();
        g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = '#24160a'; g.stroke();
        g.beginPath(); g.moveTo(-r * 0.5, -r * 0.18); g.quadraticCurveTo(0, -r * 0.6, r * 0.5, -r * 0.18);
        g.lineWidth = 1.6; g.strokeStyle = '#6e4320'; g.stroke();
        g.restore();
      } else if (f.kind === 'puff') {
        g.save();
        g.globalAlpha = 0.55 * (1 - u);
        g.fillStyle = '#e9e2d6';
        g.beginPath(); g.arc(f.x, f.y, f.R * (0.5 + u), 0, TAU); g.fill();
        g.restore();
      } else if (f.kind === 'text') {
        g.save();
        g.globalAlpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
        g.font = `${f.size | 0}px Bangers, Impact, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        const y = f.y - 60 * Math.sqrt(u);
        g.lineWidth = 5; g.strokeStyle = '#111'; g.strokeText(f.text, f.x, y);
        g.fillStyle = f.color; g.fillText(f.text, f.x, y);
        g.restore();
      }
    }
  }
  function drawDizzy(MH, t) {
    const a = clamp(state.dizzy - 1, 0, 1) * 2;
    if (a <= 0) return;
    setT(MH);
    ctx.save();
    ctx.globalAlpha = Math.min(1, a);
    for (let i = 0; i < 4; i++) {
      const ang = t * 3.2 + (i * TAU) / 4;
      const x = P.head.x + Math.cos(ang) * 82, y = P.top + 4 + Math.sin(ang) * 20;
      const k = 0.75 + 0.25 * Math.sin(ang);
      starPath(ctx, x, y, 14 * k, ang * 1.5);
      ctx.fillStyle = '#ffe14d'; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#111'; ctx.stroke();
    }
    ctx.restore();
  }
  function addShake(a) { state.shake = Math.max(state.shake, a * (reduceMotion ? 0.3 : 1)); }

  // ---------- tools (glove, hand, boot) ----------
  const swings = [];
  function bez(a, c, b, u) {
    const v = 1 - u;
    return { x: v * v * a.x + 2 * v * u * c.x + u * u * b.x, y: v * v * a.y + 2 * v * u * c.y + u * u * b.y };
  }
  function bezTan(a, c, b, u) {
    return { x: 2 * (1 - u) * (c.x - a.x) + 2 * u * (b.x - c.x), y: 2 * (1 - u) * (c.y - a.y) + 2 * u * (b.y - c.y) };
  }
  function swing(mode, P0, side, onHit) {
    const k = view.s / 0.8;
    let S, C, tin, hold, tout;
    if (mode === 'punch') {
      const d = Math.max(view.W * 0.5, 260);
      S = { x: P0.x + side * d, y: P0.y + rand(10, 60) * k };
      C = { x: (S.x + P0.x) / 2, y: (S.y + P0.y) / 2 };
      tin = 0.075; hold = 0.05; tout = 0.14;
    } else if (mode === 'slap') {
      S = { x: P0.x + side * 300 * k, y: P0.y - 150 * k };
      C = { x: P0.x + side * 170 * k, y: P0.y + 20 * k };
      tin = 0.09; hold = 0.05; tout = 0.16;
    } else if (mode === 'ceviz') {          // swings up from below, toe first
      S = { x: P0.x + side * 230 * k, y: P0.y + 330 * k };
      C = { x: P0.x + side * 30 * k, y: P0.y + 250 * k };
      tin = 0.1; hold = 0.07; tout = 0.2;
    } else {
      S = { x: P0.x + side * 330 * k, y: P0.y + 300 * k };
      C = { x: P0.x + side * 300 * k, y: P0.y + 10 * k };
      tin = 0.11; hold = 0.06; tout = 0.18;
    }
    swings.push({ mode, P: P0, S, C, side, t: 0, tin, hold, tout, hit: false, onHit });
    sfx.whoosh(mode);
  }
  function updateSwings(dt) {
    for (let i = swings.length - 1; i >= 0; i--) {
      const w = swings[i];
      w.t += dt;
      if (!w.hit && w.t >= w.tin) { w.hit = true; if (w.onHit) w.onHit(); }
      if (w.t >= w.tin + w.hold + w.tout) swings.splice(i, 1);
    }
  }
  function drawTool(mode, x, y, ang, mirror, scale = 1, alpha = 1) {
    const tool = TOOLS[mode], img = toolImg[mode];
    const tw = HEAD_W * view.s * tool.size * scale, sc = tw / tool.w;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (mirror) ctx.scale(-1, 1);
    ctx.rotate(ang);
    ctx.drawImage(img, -tool.hx * sc, -tool.hy * sc, tw, tool.h * sc);
    ctx.restore();
  }
  function swingPose(w, u, phase) {
    const pos = bez(w.S, w.C, w.P, u);
    const tan = bezTan(w.S, w.C, w.P, Math.max(u, 0.02));
    const mirror = w.side > 0;
    let ang;
    if (w.mode === 'slap') ang = lerp(0.8, 0.2, u);
    else ang = Math.atan2(tan.y, mirror ? -tan.x : tan.x) - (w.mode === 'kick' ? 0.25 : 0);
    if (phase === 'hold') {
      const k = Math.sin(((w.t - w.tin) / w.hold) * Math.PI);
      if (w.mode === 'ceviz') pos.y -= 12 * view.s * k;
      else pos.x -= w.side * 10 * view.s * k;
    }
    return { pos, ang, mirror };
  }
  function drawSwings() {
    setT(null);
    for (const w of swings) {
      let u, phase;
      if (w.t < w.tin) { u = (w.t / w.tin) ** 2; phase = 'in'; }
      else if (w.t < w.tin + w.hold) { u = 1; phase = 'hold'; }
      else { const r = (w.t - w.tin - w.hold) / w.tout; u = 1 - r * r; phase = 'out'; }
      if (phase === 'in' && w.mode !== 'slap') {
        for (const [k, a] of [[0.55, 0.18], [0.78, 0.32]]) {
          const g = swingPose(w, u * k, 'in');
          drawTool(w.mode, g.pos.x, g.pos.y, g.ang, g.mirror, 1, a);
        }
      }
      const p = swingPose(w, u, phase);
      drawTool(w.mode, p.pos.x, p.pos.y, p.ang, p.mirror);
    }
  }

  // ---------- hitting ----------
  function tap(x, y) {
    if (!state.started || state.paused) return;
    const t = now();
    if (t - state.lastTap < 0.07) return;
    state.lastTap = t;
    const { MB, MT, MH } = mats();
    let pb = MB.inverse().transformPoint(new DOMPoint(x, y));
    if (MT !== MB && pb.y < P.bendY) pb = MT.inverse().transformPoint(new DOMPoint(x, y));   // folded upper body
    const ph = MH.inverse().transformPoint(new DOMPoint(x, y));
    let zone = zoneAt(pb, ph);
    if (!zone) {
      const R0 = restMatrix();
      const qb = R0.inverse().transformPoint(new DOMPoint(x, y));
      zone = zoneAt(qb, qb);
      if (zone) { pb.x = qb.x; pb.y = qb.y; ph.x = qb.x; ph.y = qb.y; }
    }
    const mode = state.mode;

    if (mode === 'ceviz') {                 // anywhere on him: the boot always goes for the walnuts
      const near = zone || (pb.x > 380 && pb.x < 910 && pb.y > 520 && pb.y < 1600);
      const target = pt(MB, P.groin.x, P.groin.y);
      const side = x < target.x ? -1 : 1;
      if (!near) { swing('ceviz', { x, y }, side, null); return miss(); }
      swing('ceviz', target, side, () => cevizHit(side, target));
      return;
    }
    if (mode === 'kick') {
      const near = zone || (pb.x > 380 && pb.x < 910 && pb.y > 520 && pb.y < 1600);
      const centre = pt(MB, P.cx, P.hipY).x;
      const side = x < centre ? -1 : 1;
      if (!near) { swing('kick', { x, y }, side, null); return miss(); }
      const hp = HIP[side < 0 ? 0 : 1];
      const target = pt(MB, hp.x, hp.y);
      swing('kick', { x: target.x, y: target.y }, side, () => kickHit(side, target));
      return;
    }
    const cx = zone === 'head' ? pt(MH, P.head.x, P.head.y).x : pt(MT, P.cx, P.chestY).x;
    const side = x < cx ? -1 : 1;
    if (!zone) { swing(mode, { x, y }, side, null); return miss(); }
    const local = zone === 'head' ? { x: ph.x, y: ph.y } : { x: pb.x, y: pb.y };
    swing(mode, { x, y }, side, () => hit(mode, zone, side, local, { x, y }));
  }
  function zoneAt(pb, ph) {
    if (inside(L.body, pb.x, pb.y)) return pb.y < P.waistY ? 'chest' : 'hips';
    if (inside(L.head, ph.x, ph.y)) return 'head';
    return null;
  }
  function restMatrix() {
    const s = view.s;
    return new DOMMatrix().translateSelf(view.rootX, view.rootY).scaleSelf(s, s).translateSelf(-P.root.x, -P.root.y);
  }
  function miss() {
    state.combo = 0; updateCombo();
    const t = now();
    const kind = state.mode === 'ceviz' && SOZ.cevizIska ? 'cevizIska' : 'iska';
    if (t - state.lastMissSay > 2.2) { state.lastMissSay = t; react(kind, false, true); }
  }
  function hit(mode, zone, side, local, p) {
    const dir = -side;
    const pow = 1 + Math.min(state.combo, 20) * 0.03;
    const { MH } = mats();
    if (mode === 'punch') {
      state.hitstop = 0.06;
      if (zone === 'head') {
        ch.vhr += dir * rand(5, 7.5) * pow; ch.vhx += dir * 50; ch.vhy -= 40;
        ch.vr += dir * 0.55; ch.vx += dir * 120;
        addMark(L.head, 'bruise', local, side);
        const lens = P.lens.findIndex((l) => ((local.x - l.x) / (l.rx * 1.7)) ** 2 + ((local.y - l.y) / (l.ry * 1.9)) ** 2 < 1);
        if (lens >= 0) state.lensHits[lens]++;
        if (lens >= 0 && state.lensHits[lens] >= 2 && crackLens(lens, local)) react('gozluk', true);
        else react('yumruk');
        drops(MH, 2);
      } else {
        ch.vx += dir * 220; ch.vr += dir * 0.8; ch.vq += 2.2;
        ch.vhr += dir * 2 + rand(-1, 1); ch.vhy += 80;
        react(zone === 'chest' ? 'karin' : 'yumruk');
      }
      burst(p, pick(WORDS.punch), false, side);
      stars(p, 7);
      sfx.punch();
      addShake(9);
    } else {
      state.hitstop = 0.035;
      if (zone === 'head') {
        ch.vhr += dir * rand(8, 11) * pow; ch.vhx += dir * 70; ch.vr += dir * 0.25;
        drops(MH, 3);
      } else {
        ch.vr += dir * 0.4; ch.vx += dir * 90; ch.vhr += dir * 2.5;
      }
      addMark(zone === 'head' ? L.head : L.body, 'hand', local, side);
      react('saplak');
      burst(p, pick(WORDS.slap), false, side);
      stars(p, 5, 0.8);
      sfx.slap();
      addShake(6);
    }
    scored(p, mode, zone);
  }
  function kickHit(side, p) {
    const dir = -side;
    state.hitstop = 0.07;
    const height = -ch.y;
    const room = Math.max(0, view.capP - height);
    const want = Math.min(room, rand(0.75, 1) * view.capP);
    const v = Math.sqrt(2 * PH.g * want);
    ch.air = true;
    ch.vy = Math.min(ch.vy, -v);
    ch.vr += dir * rand(1.2, 2); ch.vx += dir * rand(60, 140);
    ch.vq -= 1.2; ch.vhr += rand(-5, 5);
    burst(p, pick(WORDS.kick), true, side);
    stars(p, 10, 1.2);
    puffs(p.x, p.y, 4, 0.8);
    sfx.kick();
    addShake(13);
    state.flash = reduceMotion ? 0 : 0.16;
    react('tekme');
    scored(p, 'kick', 'hips');
  }
  function cevizHit(side, p) {
    state.hitstop = 0.09;
    const room = Math.max(0, view.capP + ch.y);
    const want = Math.min(room, rand(0.16, 0.24) * view.capP);           // the kick lifts him off his feet a little
    if (want > 4) { ch.air = true; ch.vy = Math.min(ch.vy, -Math.sqrt(2 * PH.g * want)); }
    ch.vq -= 0.6; ch.vr += rand(-0.25, 0.25);
    ch.vhy += 120; ch.vhr += rand(-2.5, 2.5);
    state.hunch = Math.min(1.7, state.hunch + 1.5);                       // ...then he doubles over
    state.sick = 1;
    state.tearT = 0.2;
    L.head.dirty = true;
    burst(p, pick(WORDS.ceviz), true, -side);         // on the far side from the boot
    shells(p, 7);
    stars(p, 6, 0.9);
    sfx.ceviz();
    addShake(11);
    state.flash = reduceMotion ? 0 : 0.12;
    react('ceviz', false, true, true);
    scored(p, 'ceviz', 'groin');
  }
  function land() {
    const v = ch.vy;
    ch.y = 0;
    if (v > 700) ch.vy = -v * 0.25;
    else { ch.vy = 0; ch.air = false; }
    ch.vq += Math.min(v, 2200) * 0.0035;
    ch.vr *= 0.5;
    if (v > 250) {
      addShake(Math.min(10, v / 180));
      const MB = bodyMatrix();
      puffs(pt(MB, 520, P.root.y).x, view.floor, 3);
      puffs(pt(MB, 780, P.root.y).x, view.floor, 3);
      sfx.land(v);
    }
  }
  function scored(p, mode, zone) {
    const t = now();
    state.combo = t - state.lastHit <= 0.9 ? state.combo + 1 : 1;
    state.lastHit = t;
    state.hits++;
    stats.totalHits++;
    if (state.combo > stats.bestCombo) stats.bestCombo = state.combo;
    if (state.hits % 10 === 0) saveStats();
    state.dizzy = Math.min(2.2, state.dizzy + (mode === 'kick' || mode === 'ceviz' ? 0.2 : 0.13));
    if (state.dizzy > 1 && t - state.dizzySaid > 7) { state.dizzySaid = t; setTimeout(() => react('sersem', true), 700); }
    if (state.combo >= 10 && state.combo % 10 === 0) { react('kombo', true); sfx.combo(state.combo); }
    updateCombo(true);

    const base = { punch: 90, slap: 60, kick: 160, ceviz: 150 }[mode] * (zone === 'head' ? 1.2 : 1);
    const amt = Math.max(10, Math.round((base * rand(0.8, 1.25) * (1 + Math.min(state.combo, 25) * 0.04)) / 10) * 10);
    const before = state.paid;
    state.paid = Math.min(state.total, state.paid + amt);
    floatText(p.x, p.y - HEAD_W * view.s * 0.45, `+${fmt(amt)} ₺`, '#8cff6e');
    coins(p, clamp(Math.round(amt / 45), 1, 6));
    sfx.coin();
    updateHUD();
    if (before < state.total && state.paid >= state.total) setTimeout(win, 650);
  }

  // ---------- HUD ----------
  function updateHUD() {
    hitsEl.textContent = fmt(state.hits);
    paidEl.textContent = fmt(state.paid);
    totalEl.textContent = fmt(state.total);
    barEl.style.width = ((100 * state.paid) / state.total).toFixed(1) + '%';
  }
  function updateCombo(bump) {
    if (state.combo >= 2) {
      comboEl.hidden = false;
      comboN.textContent = 'x' + state.combo;
      if (bump) { comboEl.classList.remove('bump'); void comboEl.offsetWidth; comboEl.classList.add('bump'); }
    } else comboEl.hidden = true;
  }
  function setMode(m) {
    if (!TOOLS[m]) return;
    state.mode = m;
    modeBtns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === m)));
    view.visT = visTarget();                // update() glides the camera there
    if (reduceMotion) { view.visB = view.visT; frameView(); }
    sfx.click();
  }
  function win() {
    state.paused = true;
    swings.length = 0;
    winText.textContent = `${fmt(state.total)} ₺ tahsil edildi. ${fmt(state.hits)} darbe, rekor kombo x${stats.bestCombo}.`;
    nextBtn.textContent = `Yeni borç: ${fmt(state.total + 5000)} ₺`;
    winEl.hidden = false;
    nextBtn.focus();
    react('borcBitti', true);
    sfx.win();
    for (let i = 0; i < 40; i++) {
      addFx({ kind: 'coin', x: rand(0, view.W), y: rand(-200, -20), vx: rand(-60, 60), vy: rand(0, 200), g: 1300, r: rand(10, 17), bounce: 0.35, rot: rand(0, TAU), spin: rand(6, 14), life: rand(2.4, 3.4) });
    }
    saveStats();
  }
  function nextLevel() {
    state.level++;
    state.total = 5000 * state.level;
    state.paid = 0;
    L.head.cracks = [null, null]; L.head.marks = []; L.body.marks = []; state.lensHits = [0, 0];
    L.head.dirty = L.body.dirty = true;
    updateHUD();
    winEl.hidden = true;
    state.paused = false;
    const X = state.total / 1000;
    const tpl = pick(SOZ.yeniBorc || [{ t: 'Kanka... bi {X} daha lazım' }]);
    const fill = (s) => s.replace('{X}', X + 'k').replace('{XS}', X + ' bin');
    show({ t: fill(tpl.t), s: fill(tpl.s || tpl.t) }, { dur: 3.2, react: true });
    talk.lock = now() + 1.5;
  }
  function loadStats() {
    try { return Object.assign({ bestCombo: 0, totalHits: 0 }, JSON.parse(localStorage.getItem('kankayi-dov') || '{}')); }
    catch (e) { return { bestCombo: 0, totalHits: 0 }; }
  }
  function saveStats() {
    try { localStorage.setItem('kankayi-dov', JSON.stringify({ bestCombo: stats.bestCombo, totalHits: stats.totalHits })); } catch (e) { /* private mode */ }
  }

  // ---------- main loop ----------
  function physics(h, t) {
    const breathe = Math.sin(t * 2.1) * 0.006, sway = Math.sin(t * 0.9) * 0.012;
    const bob = talk.talking ? Math.sin(t * 38) * 1.3 : 0;
    ch.vx += (-PH.kx * ch.x - PH.cx * ch.vx) * h; ch.x += ch.vx * h;
    ch.vr += (-PH.kr * (ch.r - sway) - PH.cr * ch.vr) * h; ch.r += ch.vr * h;
    ch.vq += (-PH.kq * (ch.q - breathe) - PH.cq * ch.vq) * h; ch.q += ch.vq * h;
    if (ch.air) {
      ch.vy += PH.g * h; ch.y += ch.vy * h;
      if (ch.y >= 0 && ch.vy > 0) land();
    } else {
      ch.vy += (-PH.ky * ch.y - PH.cy * ch.vy) * h; ch.y += ch.vy * h;
    }
    // doubled over after a walnut hit: folds fast, unfolds slowly as state.hunch runs out
    ch.vb += (-140 * (ch.b - clamp(state.hunch, 0, 1)) - 15 * ch.vb) * h; ch.b += ch.vb * h;
    if (ch.b < 0) { ch.b = 0; if (ch.vb < 0) ch.vb = 0; }
    if (ch.b > 1.2) { ch.b = 1.2; if (ch.vb > 0) ch.vb = 0; }
    const dz = state.dizzy > 1 ? Math.sin(t * 5) * 0.1 : 0;
    ch.vhr += (-PH.khr * (ch.hr - dz) - PH.chr * ch.vhr) * h; ch.hr += ch.vhr * h;
    ch.vhx += (-PH.kh * ch.hx - PH.ch * ch.vhx) * h; ch.hx += ch.vhx * h;
    ch.vhy += (-PH.kh * (ch.hy - bob - 6 * ch.b) - PH.ch * ch.vhy) * h; ch.hy += ch.vhy * h;
    const rLim = ch.air ? 0.22 : 0.3;
    if (Math.abs(ch.r) > rLim) { ch.r = Math.sign(ch.r) * rLim; ch.vr *= -0.3; }
    if (Math.abs(ch.hr) > 0.3) { ch.hr = Math.sign(ch.hr) * 0.3; ch.vhr *= -0.35; }
    ch.hx = clamp(ch.hx, -7, 7); ch.hy = clamp(ch.hy, -8, 8);
    ch.q = clamp(ch.q, -0.07, 0.16);
    ch.x = clamp(ch.x, -160, 160);
    if (ch.y < -view.capP) { ch.y = -view.capP; if (ch.vy < 0) ch.vy = 0; }
  }
  function update(dt, t) {
    if (state.hitstop > 0) state.hitstop -= dt;
    else {
      let rem = dt;
      while (rem > 1e-6) { const h = Math.min(rem, 1 / 120); physics(h, t); rem -= h; }
      updateSwings(dt);
    }
    updateFx(dt);
    state.shake *= Math.exp(-dt * 14);
    if (state.shake < 0.3) state.shake = 0;
    view.sx = state.shake ? rand(-1, 1) * state.shake : 0;
    view.sy = state.shake ? rand(-1, 1) * state.shake : 0;
    state.flash = Math.max(0, state.flash - dt * 1.6);
    state.dizzy = Math.max(0, state.dizzy - dt * 0.22);
    if (view.visB !== view.visT) {          // camera glide between the normal and the walnut framing
      view.visB = Math.abs(view.visT - view.visB) < 0.5 ? view.visT : lerp(view.visB, view.visT, 1 - Math.exp(-dt * 7));
      frameView();
    }
    state.hunch = Math.max(0, state.hunch - dt * 0.55);
    if (state.sick > 0) {
      state.sick = Math.max(0, state.sick - dt * 0.33);
      L.head.dirty = true;
      if (state.sick > 0.3 && lastMH && (state.tearT -= dt) <= 0) { state.tearT = rand(0.09, 0.15); tear(lastMH); }
    }
    if (state.combo && t - state.lastHit > 1.2) { state.combo = 0; updateCombo(); }
    state.fidget -= dt;
    if (state.fidget <= 0) { state.fidget = rand(5, 9); ch.vhr += rand(-0.9, 0.9); }
    updateTalk(dt, t);
    composeLayer(L.head, t);
    composeLayer(L.body, t);
  }
  // the legs stay put; when he doubles over, the part above P.bendY is drawn folded (the two pieces overlap a little so no seam shows)
  function drawBody(MB, MT) {
    const Ly = L.body;
    if (MT === MB) { setT(MB); ctx.drawImage(Ly.cv, Ly.x, Ly.y); return; }
    const y = P.bendY;
    setT(MB);
    ctx.save(); ctx.beginPath(); ctx.rect(Ly.x - 2, y - 3, Ly.w + 4, Ly.y + Ly.h - y + 5); ctx.clip();
    ctx.drawImage(Ly.cv, Ly.x, Ly.y); ctx.restore();
    setT(MT);
    ctx.save(); ctx.beginPath(); ctx.rect(Ly.x - 2, Ly.y - 2, Ly.w + 4, y - Ly.y + 2); ctx.clip();
    ctx.drawImage(Ly.cv, Ly.x, Ly.y); ctx.restore();
  }
  function render(t) {
    const d = view.dpr, M = view.bgM;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bgCanvas, Math.round((-M + view.sx * 0.5) * d), Math.round((-M + view.sy * 0.5) * d));
    const { MB, MT, MH } = mats();
    lastMH = MH;
    setT(MT); ctx.drawImage(L.neck.img, L.neck.x, L.neck.y);
    setT(MH); ctx.drawImage(L.head.cv, L.head.x, L.head.y);
    drawBody(MB, MT);
    drawDizzy(MH, t);
    setT(null);
    drawFx();
    drawSwings();
    if (state.mouse.show && state.started && !state.paused && !swings.length) {
      setT(null);
      const m = state.mouse, mirror = m.x > view.cx;
      const aim = { slap: 0.5, kick: -0.35, ceviz: -1.2 }[state.mode] || 0;
      drawTool(state.mode, m.x, m.y, aim, mirror, 0.62, 0.95);
    }
    if (state.flash > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(255, 255, 255, ${state.flash.toFixed(3)})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    placeBubble(MH);
  }
  let last = now();
  function frame() {
    const t = now();
    const dt = Math.min(t - last, 1 / 30);
    last = t;
    if (state.ready) { update(dt, t); render(t); }
    requestAnimationFrame(frame);
  }

  // ---------- input ----------
  function start() {
    if (state.started || !state.ready) return;
    state.started = true;
    sfx.init(); sfx.resume();
    intro.hidden = true;
    talk.seq = [];
    show(nextIdle());                     // first words are spoken inside the tap, which unlocks speech on iOS
  }
  function autoHit() {
    const { MB, MT, MH } = mats();
    let p;
    if (state.mode === 'ceviz') p = pt(MB, P.groin.x + rand(-40, 40), P.groin.y + rand(-50, 20));
    else if (state.mode === 'kick' || Math.random() < 0.3) p = pt(MT, P.cx + rand(-80, 80), P.chestY + rand(-60, 120));
    else p = pt(MH, P.head.x + rand(-42, 42), P.head.y + rand(-30, 50));
    tap(p.x, p.y);
  }
  function toggle(btn, key) {
    const on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(on));
    if (key === 'sfx') { sfx.on = on; if (on) { sfx.init(); sfx.resume(); sfx.click(); } }
    else { voice.on = on; if (!on) voice.stop(); else if (talk.line) voice.say(talk.line, talk.shout); }
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!state.started || state.paused) return;
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    tap(e.clientX - r.left, e.clientY - r.top);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') { state.mouse.show = false; return; }
    const r = canvas.getBoundingClientRect();
    state.mouse.x = e.clientX - r.left; state.mouse.y = e.clientY - r.top; state.mouse.show = true;
    canvas.classList.add('aim');
  });
  canvas.addEventListener('pointerleave', () => { state.mouse.show = false; canvas.classList.remove('aim'); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  modesEl.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const i = modeBtns.findIndex((b) => b.dataset.mode === state.mode);
    const j = (i + (e.key === 'ArrowRight' ? 1 : modeBtns.length - 1)) % modeBtns.length;
    setMode(modeBtns[j].dataset.mode);
    modeBtns[j].focus();
    e.preventDefault();
  });
  startBtn.addEventListener('click', start);
  nextBtn.addEventListener('click', nextLevel);
  btnSfx.addEventListener('click', () => toggle(btnSfx, 'sfx'));
  btnVoice.addEventListener('click', () => toggle(btnVoice, 'voice'));
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!state.started) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); }
      return;
    }
    if (!winEl.hidden) return;
    if (e.repeat && e.key !== ' ') return;
    if (e.key === '1') setMode('kick');
    else if (e.key === '2') setMode('slap');
    else if (e.key === '3') setMode('punch');
    else if (e.key === '4') setMode('ceviz');
    else if (e.key === 'm' || e.key === 'M') toggle(btnSfx, 'sfx');
    else if (e.key === 'v' || e.key === 'V') toggle(btnVoice, 'voice');
    else if (e.key === ' ' && document.activeElement === document.body) { e.preventDefault(); autoHit(); }
  });
  window.addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { voice.stop(); sfx.suspend(); saveStats(); }
    else if (state.started) sfx.resume();
  });
  window.addEventListener('pagehide', saveStats);

  if (stats.totalHits > 0) bestEl.textContent = `Rekor kombo x${stats.bestCombo} · Toplam ${fmt(stats.totalHits)} darbe`;
  if (!voice.ok) { btnVoice.setAttribute('aria-pressed', 'false'); btnVoice.disabled = true; btnVoice.title = 'Bu tarayıcıda konuşma yok'; voice.on = false; }
  voice.init();
  updateHUD();
  layout();
  load();
  requestAnimationFrame(frame);
})();
