/* Diva ile Çirkin — çizimler.
   İki böcek (yüz ifadeleri, kol duruşları, aksesuarlar, kir), yiyecekler, aksesuar simgeleri, odalar ve küçük simgeler.
   Hepsi SVG metni döndürür; oyun.js bunları sahneye koyar. Böceklerin ayakları (0,0) noktasında, yukarısı eksi y. */
(function () {
  'use strict';

  const f = (n) => Math.round(n * 10) / 10;
  let uidN = 0;
  const uid = (p) => p + (++uidN).toString(36);
  const motion = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const lerp = (a, b, t) => a + (b - a) * t;
  const L2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const pt = (p) => f(p[0]) + ',' + f(p[1]);

  // tohumlu rastgele sayı: çiller ve sakal her çizimde aynı yerde dursun
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // yavaş sallanma (SMIL): döndürme merkezi yerel koordinatta verilir
  const sway = (deg, x, y, dur, delay) => motion
    ? '<animateTransform attributeName="transform" type="rotate" values="0 ' + x + ' ' + y + ';' + deg + ' ' + x + ' ' + y + ';0 ' + x + ' ' + y + ';' + (-deg * 0.6) + ' ' + x + ' ' + y + ';0 ' + x + ' ' + y + '" dur="' + dur + 's" begin="' + (delay || 0) + 's" repeatCount="indefinite"/>'
    : '';

  // ---------------------------------------------------------------- renkler
  const PAL = {
    diva: {
      id: 'dv', edge: '#8c4f26', skinD: '#c98c57', skin: '#ebb682',
      plateD: '#c48450', leg: '#b8662f', legD: '#5a2a10', legL: '#eaa46a',
      ant: '#5a2a10', brow: '#6a3517', liner: '#2a1309'
    },
    cirkin: {
      id: 'ck', edge: '#6b4322', skinD: '#9c6f45', skin: '#c79a6b',
      plateD: '#8e623a', leg: '#a65c2e', legD: '#45200d', legL: '#d98d57',
      ant: '#3f1f0c', brow: '#4b2a14', liner: '#2b170b'
    }
  };

  // ---------------------------------------------------------------- ortak tanımlar (gradyanlar)
  function defs() {
    const rad = (id, a, b, c, cx, cy) => '<radialGradient id="' + id + '" cx="' + (cx || 0.38) + '" cy="' + (cy || 0.3) + '" r=".85"><stop offset="0" stop-color="' + a + '"/><stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></radialGradient>';
    const lin = (id, a, b, x2, y2) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (x2 == null ? 0 : x2) + '" y2="' + (y2 == null ? 1 : y2) + '"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
    return '<defs>'
      + rad('dv-head', '#fde0b8', '#ebb682', '#c98c57')
      + rad('dv-body', '#f7cf9e', '#e2a56c', '#b9773f', 0.42, 0.22)
      + rad('dv-plate', '#ffe8c6', '#f6cb96', '#e2a86f', 0.45, 0.25)
      + lin('dv-pron', '#b86a33', '#6a3013')
      + lin('dv-wing', '#a84e20', '#4f1e09', 1, 1)
      + lin('dv-lip', '#e08a86', '#b04e57')
      + rad('dv-iris', '#d8963f', '#8f4c16', '#3e1c07', 0.42, 0.36)
      + lin('dv-lid', '#c8875a', '#e3a874')
      + rad('ck-head', '#e8c39a', '#c79a6b', '#98693f')
      + rad('ck-body', '#dcb486', '#bf9062', '#8a5d36', 0.42, 0.22)
      + rad('ck-plate', '#e7c79a', '#d0a573', '#ad7f4f', 0.45, 0.25)
      + lin('ck-pron', '#94603a', '#4f2d17')
      + lin('ck-wing', '#96512a', '#40200d', 1, 1)
      + rad('ck-eye', '#ffffff', '#fbf6ea', '#d9cdb8', 0.4, 0.35)
      + lin('gold', '#ffe37a', '#d49a1f')
      + lin('screen', '#ffd1e6', '#b9dcff')
      + lin('teaG', '#8e2a0c', '#d0571c')
      + lin('glassG', '#ffffff', '#dff3ff')
      + '</defs>';
  }

  // ---------------------------------------------------------------- yardımcı şekiller
  // a'dan b'ye bükülen bacak boğumu: koyu kenar, renk, ışık şeridi; dikenli olabilir
  function seg(a, b, bend, w, P, spikes) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const c = [(a[0] + b[0]) / 2 + nx * bend, (a[1] + b[1]) / 2 + ny * bend];
    const d = 'M' + pt(a) + ' Q' + pt(c) + ' ' + pt(b);
    let s = '<path d="' + d + '" stroke="' + P.legD + '" stroke-width="' + f(w + 5) + '"/>'
      + '<path d="' + d + '" stroke="' + P.leg + '" stroke-width="' + w + '"/>'
      + '<path d="' + d + '" stroke="' + P.legL + '" stroke-width="' + f(w * 0.28) + '" opacity=".75" transform="translate(' + f(-w * 0.2) + ',' + f(-w * 0.22) + ')"/>';
    if (spikes) {
      let sp = '';
      for (const t of [0.28, 0.5, 0.72]) {
        const u = 1 - t;
        const px = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], py = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1];
        const tx = 2 * u * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), ty = 2 * u * (c[1] - a[1]) + 2 * t * (b[1] - c[1]);
        const tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl;
        for (const side of [1, -1]) {
          const ox = -uy * side, oy = ux * side;
          const sx = px + ox * (w / 2 + 1), sy = py + oy * (w / 2 + 1);
          sp += 'M' + f(sx) + ',' + f(sy) + ' l' + f(ox * 7 + ux * 5) + ',' + f(oy * 7 + uy * 5);
        }
      }
      s += '<path d="' + sp + '" stroke="' + P.legD + '" stroke-width="2.2"/>';
    }
    return s;
  }
  // kalça → diz → ayak; ayakta küçük pençe
  function leg(hip, knee, foot, w1, w2, b1, b2, P, spikes, side) {
    let s = seg(hip, knee, b1, w1, P, spikes) + seg(knee, foot, b2, w2, P, spikes);
    s += '<circle cx="' + f(knee[0]) + '" cy="' + f(knee[1]) + '" r="' + f(w1 * 0.62) + '" fill="' + P.leg + '" stroke="' + P.legD + '" stroke-width="2.5"/>';
    s += '<circle cx="' + f(knee[0] - 2) + '" cy="' + f(knee[1] - 2) + '" r="' + f(w1 * 0.2) + '" fill="#fff" opacity=".45"/>';
    s += '<path d="M' + pt(foot) + ' l' + f(side * 11) + ',2 M' + pt(foot) + ' l' + f(side * 7) + ',-5" stroke="' + P.legD + '" stroke-width="4"/>';
    return s;
  }
  // tutan el: yuvarlak avuç ve iki pençe
  function hand(p, side, P) {
    return '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="7.5" fill="' + P.leg + '" stroke="' + P.legD + '" stroke-width="2.5"/>'
      + '<path d="M' + f(p[0] + side * 3) + ',' + f(p[1] - 5) + ' q' + f(side * 6) + ',-4 ' + f(side * 8) + ',-10 M' + f(p[0] + side * 5) + ',' + f(p[1]) + ' q' + f(side * 7) + ',-1 ' + f(side * 11) + ',-5" stroke="' + P.legD + '" stroke-width="3.5"/>';
  }

  // ---------------------------------------------------------------- küçük eşyalar
  function phone(x, y, rot) {
    return '<g transform="translate(' + x + ',' + y + ') rotate(' + rot + ')">'
      + '<rect x="-15" y="-27" width="30" height="54" rx="6.5" fill="#2d2733" stroke="#141118" stroke-width="1.5"/>'
      + '<rect x="-12" y="-23" width="24" height="44" rx="3.5" fill="url(#screen)"/>'
      + '<path d="M0,6 C-9,-1 -6,-10 0,-5 C6,-10 9,-1 0,6Z" fill="#ff5d9e"/>'
      + '<rect x="-4" y="-25.4" width="8" height="1.8" rx=".9" fill="#141118"/>'
      + '<path d="M-10,14 L8,-18" stroke="#fff" stroke-width="5" opacity=".22"/></g>';
  }
  // ince belli çay bardağı, tabağıyla. (x,y) tabağın ortası
  function teaGlass(x, y, s) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + (s || 1) + ')">'
      + '<ellipse cx="0" cy="0" rx="21" ry="5.5" fill="#fffaf2" stroke="#b9a48f" stroke-width="1.3"/>'
      + '<ellipse cx="0" cy="-.6" rx="17" ry="3.8" fill="none" stroke="#d2a24a" stroke-width="1.3"/>'
      + '<path d="M-6.5,-4.5 C-9.5,-7 -9.5,-12.5 -6.5,-16 C-4.6,-18.5 -4.8,-21.5 -5.8,-25 C-7.2,-29.5 -9,-34.5 -9.4,-39 L9.4,-39 C9,-34.5 7.2,-29.5 5.8,-25 C4.8,-21.5 4.6,-18.5 6.5,-16 C9.5,-12.5 9.5,-7 6.5,-4.5Z" fill="url(#teaG)"/>'
      + '<path d="M-6.5,-4.5 C-9.5,-7 -9.5,-12.5 -6.5,-16 C-4.6,-18.5 -4.8,-21.5 -5.8,-25 C-7.4,-30 -9.4,-36 -9.8,-43 L9.8,-43 C9.4,-36 7.4,-30 5.8,-25 C4.8,-21.5 4.6,-18.5 6.5,-16 C9.5,-12.5 9.5,-7 6.5,-4.5Z" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".95" stroke-width="1.4" stroke-linejoin="round"/>'
      + '<ellipse cx="0" cy="-39" rx="9.2" ry="1.6" fill="#e48a3a"/>'
      + '<path d="M-6.5,-37 C-5.8,-31 -4,-27 -3.6,-23" stroke="#fff" stroke-width="1.6" opacity=".8" fill="none"/>'
      + '<path d="M-2,-48 q-4,-5 0,-10 q4,-5 0,-10 M4,-47 q-3,-4 0,-8" stroke="#fff" stroke-width="1.6" fill="none" opacity=".55"/></g>';
  }
  function heart(x, y, r, fill, stroke) {
    return '<path d="M' + f(x) + ',' + f(y + r * 0.9) + ' C' + f(x - r * 1.6) + ',' + f(y - r * 0.2) + ' ' + f(x - r * 0.8) + ',' + f(y - r * 1.3) + ' ' + f(x) + ',' + f(y - r * 0.45) + ' C' + f(x + r * 0.8) + ',' + f(y - r * 1.3) + ' ' + f(x + r * 1.6) + ',' + f(y - r * 0.2) + ' ' + f(x) + ',' + f(y + r * 0.9) + 'Z" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="1.5"' : '') + '/>';
  }

  // ---------------------------------------------------------------- aksesuarlar
  // her biri kendi (0,0) noktası çevresinde çizilir; AT böceğin neresine oturduğunu söyler
  const ACC = {
    fiyonk: {
      slot: 'bas', name: 'Fiyonk', price: 0,
      draw: () => '<path d="M0,0 C-10,-16 -34,-22 -36,-6 C-38,10 -14,10 0,0Z M0,0 C10,-16 34,-22 36,-6 C38,10 14,10 0,0Z" fill="#f7a6c6" stroke="#d4628f" stroke-width="2.5" stroke-linejoin="round"/>'
        + '<path d="M-6,3 L-16,24 L-8,21 L-4,28 L0,6Z M6,3 L16,24 L8,21 L4,28 L0,6Z" fill="#ef8fb5" stroke="#d4628f" stroke-width="2" stroke-linejoin="round"/>'
        + '<path d="M-28,-8 C-24,-14 -16,-14 -10,-8 M28,-8 C24,-14 16,-14 10,-8" stroke="#fff" stroke-width="2.5" opacity=".55" fill="none"/>'
        + '<ellipse cx="0" cy="0" rx="7.5" ry="8.5" fill="#f490b8" stroke="#d4628f" stroke-width="2.2"/>',
      at: { diva: [44, -404, 1, 16], cirkin: [44, -412, 1, 16] }, icon: [32, 30, 0.78, 0]
    },
    tac: {
      slot: 'bas', name: 'Taç', price: 60,
      draw: () => '<path d="M-38,0 L-42,-34 L-22,-16 L-10,-44 L0,-20 L10,-44 L22,-16 L42,-34 L38,0Z" fill="url(#gold)" stroke="#a8730f" stroke-width="2.5" stroke-linejoin="round"/>'
        + '<rect x="-39" y="-6" width="78" height="10" rx="3" fill="#f6c94a" stroke="#a8730f" stroke-width="2.2"/>'
        + '<circle cx="-42" cy="-35" r="4" fill="#ff5d9e"/><circle cx="-10" cy="-45" r="4" fill="#5ec8ff"/><circle cx="10" cy="-45" r="4" fill="#5ec8ff"/><circle cx="42" cy="-35" r="4" fill="#ff5d9e"/>'
        + '<circle cx="0" cy="-12" r="5" fill="#ff3c6e" stroke="#a8730f" stroke-width="1.5"/><path d="M-30,-4 L-30,-14" stroke="#fff" stroke-width="2.5" opacity=".6"/>',
      at: { diva: [0, -410, 1, -4], cirkin: [0, -418, 1, -6] }, icon: [32, 46, 0.62, 0]
    },
    kasket: {
      slot: 'bas', name: 'Kasket', price: 25,
      draw: () => '<path d="M-56,-2 C-58,-40 -30,-56 2,-56 C36,-56 60,-40 58,-4Z" fill="#7a8796" stroke="#3e4752" stroke-width="2.5"/>'
        + '<path d="M-36,-50 C-20,-40 -18,-20 -22,-4 M20,-54 C10,-40 8,-20 10,-4" stroke="#56616d" stroke-width="2" fill="none"/>'
        + '<path d="M-62,-4 C-40,10 44,12 70,0 C74,8 64,16 40,18 C0,22 -46,16 -62,-4Z" fill="#5f6b78" stroke="#3e4752" stroke-width="2.5"/>'
        + '<circle cx="0" cy="-55" r="4" fill="#3e4752"/>',
      at: { diva: [0, -392, 1, -3], cirkin: [0, -398, 1.05, -5] }, icon: [31, 42, 0.46, 0]
    },
    parti: {
      slot: 'bas', name: 'Parti şapkası', price: 20,
      draw: () => '<path d="M-24,0 L0,-62 L24,0Z" fill="#5ec8ff" stroke="#2a7fb0" stroke-width="2.5" stroke-linejoin="round"/>'
        + '<path d="M-17,-18 L13,-34 M-12,-4 L19,-16 M-6,-46 L6,-52" stroke="#ffe16b" stroke-width="6" stroke-linecap="butt"/>'
        + '<ellipse cx="0" cy="0" rx="25" ry="5" fill="#2a7fb0"/><circle cx="0" cy="-64" r="7" fill="#ff5d9e" stroke="#c23a74" stroke-width="2"/>',
      at: { diva: [-30, -406, 1, -16], cirkin: [-30, -414, 1, -16] }, icon: [32, 54, 0.66, 0]
    },
    cicek: {
      slot: 'bas', name: 'Çiçek', price: 15,
      draw: () => {
        let s = '';
        for (let i = 0; i < 6; i++) s += '<ellipse cx="0" cy="-15" rx="8.5" ry="14" fill="#fff" stroke="#e7a7c1" stroke-width="2" transform="rotate(' + (i * 60) + ')"/>';
        return s + '<circle r="8.5" fill="#ffcf3f" stroke="#d99a12" stroke-width="2"/><circle cx="-2.5" cy="-2.5" r="2.5" fill="#fff" opacity=".6"/>';
      },
      at: { diva: [-48, -398, 1, 0], cirkin: [-50, -404, 1, 0] }, icon: [32, 32, 0.95, 0]
    },
    gunes: {
      slot: 'goz', name: 'Güneş gözlüğü', price: 30,
      draw: () => '<path d="M-54,-6 C-54,-18 -10,-18 -8,-6 C-6,10 -16,22 -32,22 C-48,22 -56,10 -54,-6Z M54,-6 C54,-18 10,-18 8,-6 C6,10 16,22 32,22 C48,22 56,10 54,-6Z" fill="#1f1a26" stroke="#0c0a10" stroke-width="2.5"/>'
        + '<path d="M-8,-6 C-4,-10 4,-10 8,-6" stroke="#0c0a10" stroke-width="4" fill="none"/>'
        + '<path d="M-54,-8 L-68,-14 M54,-8 L68,-14" stroke="#0c0a10" stroke-width="4"/>'
        + '<path d="M-44,-6 L-30,-10 M18,-8 L30,-10" stroke="#fff" stroke-width="4" opacity=".5"/>',
      at: { diva: [0, -322, 1.02, 0], cirkin: [0, -349, 1.28, 0] }, icon: [32, 30, 0.42, 0]
    },
    kalp: {
      slot: 'goz', name: 'Kalp gözlük', price: 35,
      draw: () => heart(-30, 2, 17, '#ff4f8f', '#b3205a') + heart(30, 2, 17, '#ff4f8f', '#b3205a')
        + '<path d="M-14,-6 C-6,-12 6,-12 14,-6" stroke="#b3205a" stroke-width="4" fill="none"/><path d="M-56,-4 L-66,-10 M56,-4 L66,-10" stroke="#b3205a" stroke-width="4"/>'
        + '<path d="M-38,-4 L-32,-8 M22,-4 L28,-8" stroke="#fff" stroke-width="3.5" opacity=".6"/>',
      at: { diva: [0, -322, 1.02, 0], cirkin: [0, -349, 1.28, 0] }, icon: [32, 32, 0.42, 0]
    },
    inek: {
      slot: 'goz', name: 'İnek gözlük', price: 20,
      draw: () => '<circle cx="-30" cy="0" r="22" fill="#e8f6ff" fill-opacity=".25" stroke="#1c1712" stroke-width="6"/><circle cx="30" cy="0" r="22" fill="#e8f6ff" fill-opacity=".25" stroke="#1c1712" stroke-width="6"/>'
        + '<path d="M-8,-2 C-4,-8 4,-8 8,-2 M-52,-4 L-64,-8 M52,-4 L64,-8" stroke="#1c1712" stroke-width="5" fill="none"/>'
        + '<path d="M-40,-10 L-32,-14 M20,-10 L28,-14" stroke="#fff" stroke-width="3" opacity=".8"/>',
      at: { diva: [0, -323, 1.04, 0], cirkin: [0, -349, 1.3, 0] }, icon: [32, 32, 0.42, 0]
    },
    inci: {
      slot: 'boyun', name: 'İnci kolye', price: 40,
      draw: () => {
        let s = '';
        for (let i = 0; i <= 12; i++) { const t = i / 12, x = -50 + 100 * t, y = 34 * Math.sin(Math.PI * t); s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="5.4" fill="#fffaf0" stroke="#c9bba5" stroke-width="1.4"/><circle cx="' + f(x - 1.6) + '" cy="' + f(y - 1.6) + '" r="1.6" fill="#fff"/>'; }
        return s + '<circle cx="0" cy="44" r="8" fill="#fffaf0" stroke="#c9bba5" stroke-width="1.6"/><circle cx="-2.5" cy="41.5" r="2.5" fill="#fff"/>';
      },
      at: { diva: [0, -256, 1, 0], cirkin: [0, -252, 1.05, 0] }, icon: [32, 14, 0.55, 0]
    },
    zincir: {
      slot: 'boyun', name: 'Altın zincir', price: 45,
      draw: () => {
        let s = '';
        for (let i = 0; i <= 13; i++) { const t = i / 13, x = -52 + 104 * t, y = 36 * Math.sin(Math.PI * t); s += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="6.5" ry="4.5" fill="none" stroke="#e8b52a" stroke-width="3.2" transform="rotate(' + (i % 2 ? 50 : -30) + ' ' + f(x) + ' ' + f(y) + ')"/>'; }
        return s + '<circle cx="0" cy="54" r="17" fill="url(#gold)" stroke="#a8730f" stroke-width="2.5"/><path d="M0,43 L3.5,50.5 L11.5,51 L5.5,56.5 L7.5,64.5 L0,60 L-7.5,64.5 L-5.5,56.5 L-11.5,51 L-3.5,50.5Z" fill="#fff3b0" stroke="#a8730f" stroke-width="1.2"/>';
      },
      at: { diva: [0, -256, 1, 0], cirkin: [0, -252, 1.05, 0] }, icon: [32, 8, 0.48, 0]
    },
    papyon: {
      slot: 'boyun', name: 'Papyon', price: 25,
      draw: () => '<path d="M0,0 L-30,-16 C-36,-10 -36,10 -30,16Z M0,0 L30,-16 C36,-10 36,10 30,16Z" fill="#e2344f" stroke="#8f1426" stroke-width="2.5" stroke-linejoin="round"/>'
        + '<rect x="-7" y="-8" width="14" height="16" rx="4" fill="#c4213a" stroke="#8f1426" stroke-width="2"/>'
        + '<circle cx="-20" cy="-4" r="2.4" fill="#fff" opacity=".8"/><circle cx="20" cy="4" r="2.4" fill="#fff" opacity=".8"/><circle cx="-18" cy="7" r="2" fill="#fff" opacity=".8"/>',
      at: { diva: [0, -250, 1, 0], cirkin: [0, -246, 1.05, 0] }, icon: [32, 32, 0.85, 0]
    },
    fular: {
      slot: 'boyun', name: 'Fular', price: 30,
      draw: () => '<path d="M-56,-10 C-30,10 30,10 56,-10 L58,6 C30,26 -30,26 -58,6Z" fill="#7cd3c3" stroke="#2f8f80" stroke-width="2.5"/>'
        + '<path d="M22,14 C30,30 26,52 36,70 L18,74 C10,54 10,32 8,18Z" fill="#7cd3c3" stroke="#2f8f80" stroke-width="2.5"/>'
        + '<circle cx="-30" cy="6" r="3" fill="#fff"/><circle cx="-8" cy="12" r="3" fill="#fff"/><circle cx="16" cy="10" r="3" fill="#fff"/><circle cx="40" cy="2" r="3" fill="#fff"/><circle cx="22" cy="40" r="3" fill="#fff"/><circle cx="28" cy="60" r="3" fill="#fff"/>',
      at: { diva: [0, -258, 1, 0], cirkin: [0, -254, 1.05, 0] }, icon: [32, 14, 0.5, 0]
    }
  };
  const accAt = (id, kind) => {
    const a = ACC[id]; if (!a) return '';
    const p = a.at[kind];
    return '<g class="acc acc-' + id + '" transform="translate(' + p[0] + ',' + p[1] + ') rotate(' + p[3] + ') scale(' + p[2] + ')">' + a.draw() + '</g>';
  };
  const accIcon = (id) => {
    const a = ACC[id]; if (!a) return '';
    const p = a.icon;
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="translate(' + p[0] + ',' + p[1] + ') rotate(' + p[3] + ') scale(' + p[2] + ')">' + a.draw() + '</g></svg>';
  };

  // ---------------------------------------------------------------- gözler
  // Diva: badem göz, ağır göz kapağı, sürmeli kirpik. Sağ göz için çizilir, sol göz aynalanır.
  const DV_TOP = [[-15, -13], [9, -19]], DV_BOT = [[-6, 15], [17, 9]];
  function divaEye(o, mirror) {
    const id = uid('e');
    const Lv = o.L == null ? 0.36 : o.L;
    const gx = (mirror ? -1 : 1) * (o.gx || 0), gy = o.gy || 0;
    const c1 = L2(DV_TOP[0], DV_BOT[0], Lv), c2 = L2(DV_TOP[1], DV_BOT[1], Lv);
    const lidEdge = 'M-21,3 C' + pt(c1) + ' ' + pt(c2) + ' 23,-7';
    const scl = 'M-21,3 C-15,-13 9,-19 23,-7 C17,9 -6,15 -21,3Z';
    let s = '';
    if (o.mode === 'happy') {
      s += '<path d="M-21,4 Q1,-15 23,-3" stroke="' + PAL.diva.liner + '" stroke-width="3.6" fill="none"/>';
      s += '<path d="M8,-7 l3,-9 M15,-5 l6,-7 M20,-2 l8,-4" stroke="' + PAL.diva.liner + '" stroke-width="2.4"/>';
    } else {
      s += '<clipPath id="' + id + '"><path d="' + scl + '"/></clipPath>';
      s += '<path d="' + scl + '" fill="#fffdf8"/>';
      s += '<g clip-path="url(#' + id + ')">';
      s += '<circle cx="' + f(gx) + '" cy="' + f(gy) + '" r="12.5" fill="url(#dv-iris)"/>';
      s += '<circle cx="' + f(gx) + '" cy="' + f(gy) + '" r="6" fill="#1b0b04"/>';
      s += '<circle cx="' + f(gx - 4) + '" cy="' + f(gy - 5) + '" r="3.6" fill="#fff"/><circle cx="' + f(gx + 4) + '" cy="' + f(gy + 3.5) + '" r="1.7" fill="#fff" opacity=".85"/>';
      s += '<path d="' + lidEdge + ' L30,-34 L-30,-34Z" fill="url(#dv-lid)"/>';
      s += '<path d="M-21,3 C-6,15 17,9 23,-7" stroke="#b77a4c" stroke-width="1.4" fill="none" opacity=".7"/>';
      s += '</g>';
      s += '<path d="' + lidEdge + '" stroke="' + PAL.diva.liner + '" stroke-width="3.4" fill="none"/>';
      s += '<path d="M23,-7 q5,-2 10,-9" stroke="' + PAL.diva.liner + '" stroke-width="3" fill="none"/>';
      // kirpikler: göz kapağı kenarının dış ucundan
      const bz = (t) => { const u = 1 - t; return [u * u * u * -21 + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * 23, u * u * u * 3 + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * -7]; };
      const down = Lv > 0.85;
      let lash = '';
      [[0.55, 9], [0.72, 11], [0.88, 12]].forEach(([t, l], i) => {
        const p = bz(t);
        lash += 'M' + pt(p) + ' q' + f(2 + i * 2) + ',' + f(down ? 4 : -4) + ' ' + f(3 + i * 3) + ',' + f(down ? l : -l);
      });
      s += '<path d="' + lash + '" stroke="' + PAL.diva.liner + '" stroke-width="2.4" fill="none"/>';
      if (!down) s += '<path d="M-17,-17 C-6,-25 12,-26 25,-15" stroke="' + PAL.diva.skinD + '" stroke-width="2" fill="none" opacity=".75"/>';
    }
    // kaş
    const br = o.brow || 'norm';
    const B = { norm: 'M-17,-31 C-4,-40 12,-41 28,-32', up: 'M-17,-37 C-4,-47 12,-48 28,-38', angry: 'M-17,-24 C-4,-30 12,-36 28,-38', sad: 'M-17,-38 C-4,-42 12,-38 28,-28' };
    s += '<path d="' + B[br] + '" stroke="' + PAL.diva.brow + '" stroke-width="4.6" fill="none"/>';
    return s;
  }
  // Çirkin: pörtlek yuvarlak göz, damarlı, şaşı bebekler, düşük göz kapağı
  function cirkinEye(o, mirror, side) {
    const id = uid('e');
    const Lv = o.L == null ? 0.3 : o.L;
    // şaşılık: iki göz biraz farklı yöne bakar
    const dx = side < 0 ? 5 : -4, dy = side < 0 ? 3 : -1;
    const gx = (mirror ? -1 : 1) * ((o.gx || 0) + dx), gy = (o.gy || 0) + dy;
    let s = '<circle r="30" fill="url(#ck-head)"/><path d="M-27,14 C-18,30 18,30 27,14" stroke="' + PAL.cirkin.skinD + '" stroke-width="5" fill="none" opacity=".8"/>';
    s += '<clipPath id="' + id + '"><circle r="25.5"/></clipPath>';
    s += '<circle r="25.5" fill="url(#ck-eye)"/>';
    s += '<g clip-path="url(#' + id + ')">';
    s += '<path d="M-24,9 q6,-1 10,-5 q3,-2 6,-2 M20,14 q-5,-2 -8,-6 M-20,-12 q5,2 8,6 M24,-2 q-6,0 -9,3" stroke="#d9574f" stroke-width="1.3" fill="none" opacity=".75"/>';
    if (o.mode === 'heart') {
      s += heart(gx * 0.5, gy * 0.5 + 2, 11, '#ff3b6b', '#b3123f');
    } else {
      const pr = o.mode === 'wide' ? 8.5 : 6.5;
      s += '<circle cx="' + f(gx) + '" cy="' + f(gy) + '" r="' + pr + '" fill="#1a0f08"/><circle cx="' + f(gx - 2.2) + '" cy="' + f(gy - 2.4) + '" r="2.3" fill="#fff"/>';
    }
    const ly = -26 + 52 * Lv;
    s += '<path d="M-27,' + f(ly) + ' C-12,' + f(ly + 6) + ' 12,' + f(ly + 6) + ' 27,' + f(ly) + ' L27,-30 L-27,-30Z" fill="url(#ck-head)"/>';
    if (o.mode === 'happy') s += '<path d="M-27,30 L-27,12 C-12,4 12,4 27,12 L27,30Z" fill="url(#ck-head)"/>';
    s += '</g>';
    s += '<circle r="25.5" fill="none" stroke="' + PAL.cirkin.edge + '" stroke-width="1.6" opacity=".7"/>';
    if (Lv > 0.02) s += '<path d="M-25,' + f(ly + 1) + ' C-12,' + f(ly + 7) + ' 12,' + f(ly + 7) + ' 25,' + f(ly + 1) + '" stroke="' + PAL.cirkin.edge + '" stroke-width="3" fill="none"/>';
    if (o.mode === 'happy') s += '<path d="M-24,12 C-12,5 12,5 24,12" stroke="' + PAL.cirkin.edge + '" stroke-width="3" fill="none"/>';
    // iki seyrek kirpik
    if (Lv < 0.9) s += '<path d="M-6,' + f(ly + 5) + ' l-2,-7 M7,' + f(ly + 5) + ' l3,-6" stroke="' + PAL.cirkin.liner + '" stroke-width="2"/>';
    // kaş
    const br = o.brow || 'norm';
    const B = { norm: 'M-22,-36 C-8,-44 10,-44 24,-37', up: 'M-22,-42 C-8,-52 10,-52 24,-44', angry: 'M-22,-30 C-8,-34 10,-40 24,-42', sad: 'M-22,-42 C-8,-44 10,-40 24,-32' };
    s += '<path d="' + B[br] + '" stroke="' + PAL.cirkin.brow + '" stroke-width="5.5" fill="none"/>';
    return s;
  }
  // mode 'wink': sağdaki göz kapalı, soldaki açık
  function eyes(kind, o) {
    const wink = o.mode === 'wink';
    const r = wink ? Object.assign({}, o, { mode: 'eye', L: 1 }) : o, l = wink ? Object.assign({}, o, { mode: 'eye' }) : o;
    if (kind === 'diva') {
      return '<g transform="translate(33,-323) scale(1.14)">' + divaEye(r, false) + '</g><g transform="translate(-33,-323) scale(-1.14,1.14)">' + divaEye(l, true) + '</g>';
    }
    return '<g transform="translate(34,-349) scale(1.1)">' + cirkinEye(r, false, 1) + '</g><g transform="translate(-34,-349) scale(-1.1,1.1)">' + cirkinEye(l, true, -1) + '</g>';
  }

  // ---------------------------------------------------------------- ağızlar
  function divaMouth(m) {
    const lip = 'url(#dv-lip)', line = '#7d2f33';
    const lips = (up, low, mouthLine) => '<path d="' + up + '" fill="' + lip + '" stroke="' + line + '" stroke-width="1.6" stroke-linejoin="round"/>'
      + '<path d="' + low + '" fill="' + lip + '" stroke="' + line + '" stroke-width="1.6" stroke-linejoin="round"/>'
      + (mouthLine ? '<path d="' + mouthLine + '" stroke="' + line + '" stroke-width="1.8" fill="none"/>' : '');
    const shine = (x, y) => '<ellipse cx="' + x + '" cy="' + y + '" rx="5" ry="2.2" fill="#fff" opacity=".55"/>';
    switch (m) {
      case 'talk':
        return '<path d="M-17,-276 C-10,-268 10,-268 17,-277 C10,-262 -10,-262 -17,-276Z" fill="#5a1b1f"/>'
          + '<path d="M-13,-275 C-6,-272 6,-272 13,-275 L12,-272 C6,-270 -6,-270 -12,-272Z" fill="#fff"/>'
          + lips('M-22,-277 C-15,-285 -6,-287 0,-282 C6,-287 15,-285 22,-278 C12,-276 -12,-276 -22,-277Z', 'M-19,-273 C-10,-266 10,-266 19,-273 C16,-260 -16,-259 -19,-273Z') + shine(-4, -265);
      case 'open':
        return '<ellipse cx="0" cy="-272" rx="16" ry="14" fill="#5a1b1f" stroke="' + lip + '" stroke-width="6"/>'
          + '<ellipse cx="0" cy="-264" rx="9" ry="5" fill="#e86d7e"/><path d="M-10,-283 C-4,-285 4,-285 10,-283" stroke="#fff" stroke-width="3" fill="none"/>';
      case 'chew':
        return lips('M-16,-277 C-10,-282 -4,-283 0,-280 C4,-283 10,-282 16,-277 C9,-275 -9,-275 -16,-277Z', 'M-15,-276.5 C-8,-275 8,-275 15,-277 C12,-268 -12,-268 -15,-276.5Z', 'M-15,-276.5 C-8,-274.5 8,-274.5 15,-277')
          + '<ellipse cx="-34" cy="-282" rx="10" ry="8" fill="' + PAL.diva.skin + '" opacity=".9"/><ellipse cx="34" cy="-282" rx="10" ry="8" fill="' + PAL.diva.skin + '" opacity=".9"/>';
      case 'pout':
        return '<g transform="translate(-5,0)">' + lips('M-14,-278 C-9,-287 -3,-288 1,-283 C5,-288 11,-287 15,-279 C8,-276 -8,-276 -14,-278Z', 'M-14,-277.5 C-8,-275 8,-275 15,-278.5 C14,-264 -13,-263 -14,-277.5Z', 'M-14,-277.5 C-8,-275 8,-275 15,-278.5') + shine(-2, -268) + '</g>';
      case 'smile':
        return '<path d="M-25,-281 C-12,-271 12,-271 25,-282 C19,-260 -19,-259 -25,-281Z" fill="#5a1b1f" stroke="' + lip + '" stroke-width="5" stroke-linejoin="round"/>'
          + '<path d="M-19,-279 C-9,-274 9,-274 19,-279 L17,-273.5 C8,-270 -8,-270 -17,-273.5Z" fill="#fff"/>';
      case 'yuck':
        return '<path d="M-20,-276 q6,-7 12,0 q6,7 12,0 q5,-5 10,-2" stroke="' + lip + '" stroke-width="7" fill="none"/>'
          + '<path d="M4,-273 C3,-262 14,-260 15,-270" fill="#ec7a8b" stroke="#b04e57" stroke-width="1.6"/>';
      case 'sad':
        return lips('M-20,-272 C-12,-281 12,-281 20,-272 C10,-274 -10,-274 -20,-272Z', 'M-19,-271.5 C-10,-273 10,-273 19,-271.5 C14,-263 -14,-263 -19,-271.5Z', 'M-19,-271.5 C-10,-273.5 10,-273.5 19,-271.5');
      case 'sleep':
        return lips('M-15,-277 C-9,-282 -4,-283 0,-280 C4,-283 9,-282 15,-277 C8,-275 -8,-275 -15,-277Z', 'M-14,-276 C-7,-274 7,-274 14,-276 C11,-269 -11,-269 -14,-276Z', 'M-14,-276 C-7,-274 7,-274 14,-276');
      default: // sırıtma: sağ köşe yukarıda
        return lips('M-22,-277 C-15,-285 -6,-287 0,-282 C6,-287 15,-286 23,-281 C12,-277 -12,-276 -22,-277Z', 'M-21,-276.5 C-12,-274.5 12,-275 22,-280 C17,-266 -17,-264 -21,-276.5Z', 'M-21,-276.5 C-12,-274 12,-274.5 23,-281') + shine(-5, -269);
    }
  }
  // çarpık, aralıklı dişler; bir diş eksik
  function cirkinTeeth(topY, open) {
    const T = [[-31, 11, 12, -6], [-18, 12, 14, 3], [-4, 14, 19, -2], [24, 12, 13, 7], [36, 9, 10, -8]];
    let s = '';
    for (const [x, w, h, r] of T) s += '<rect x="' + f(x - w / 2) + '" y="' + f(topY - 3) + '" width="' + w + '" height="' + h + '" rx="3" fill="#f1e4b5" stroke="#8a7346" stroke-width="1.4" transform="rotate(' + r + ' ' + x + ' ' + topY + ')"/>';
    if (open) s += '<rect x="-15" y="' + f(topY + open - 11) + '" width="10" height="11" rx="3" fill="#ebdca8" stroke="#8a7346" stroke-width="1.3"/><rect x="15" y="' + f(topY + open - 9) + '" width="9" height="9" rx="3" fill="#ebdca8" stroke="#8a7346" stroke-width="1.3" transform="rotate(8 19 ' + f(topY + open - 5) + ')"/>';
    return s;
  }
  function cirkinMouth(m) {
    const E = PAL.cirkin.edge;
    const crescent = (bot) => {
      const d = 'M-44,-287 C-22,-280 22,-280 44,-289 C34,' + bot + ' -32,' + (bot + 2) + ' -44,-287Z';
      const id = uid('m');
      return '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath><path d="' + d + '" fill="#3b170e"/>'
        + '<g clip-path="url(#' + id + ')"><ellipse cx="6" cy="' + (bot + 6) + '" rx="22" ry="12" fill="#c9545f"/>' + cirkinTeeth(-284, (bot + 287) * 0.55) + '</g>'
        + '<path d="' + d + '" fill="none" stroke="' + E + '" stroke-width="3.4" stroke-linejoin="round"/>';
    };
    switch (m) {
      case 'talk': return crescent(-246);
      case 'open': {
        const id = uid('m');
        return '<clipPath id="' + id + '"><ellipse cx="0" cy="-272" rx="34" ry="26"/></clipPath><ellipse cx="0" cy="-272" rx="34" ry="26" fill="#3b170e"/>'
          + '<g clip-path="url(#' + id + ')"><ellipse cx="0" cy="-252" rx="22" ry="12" fill="#c9545f"/>' + cirkinTeeth(-298, 0) + '</g>'
          + '<ellipse cx="0" cy="-272" rx="34" ry="26" fill="none" stroke="' + E + '" stroke-width="3.4"/>';
      }
      case 'chew':
        return '<path d="M-36,-280 C-24,-272 -12,-286 0,-278 C12,-270 24,-286 36,-279" stroke="' + E + '" stroke-width="4.5" fill="none"/>'
          + '<rect x="-6" y="-279" width="9" height="9" rx="2" fill="#f1e4b5" stroke="#8a7346" stroke-width="1.2"/>'
          + '<ellipse cx="-50" cy="-284" rx="13" ry="10" fill="' + PAL.cirkin.skin + '" stroke="' + E + '" stroke-width="1.5" opacity=".95"/><ellipse cx="50" cy="-284" rx="13" ry="10" fill="' + PAL.cirkin.skin + '" stroke="' + E + '" stroke-width="1.5" opacity=".95"/>';
      case 'yuck':
        return '<path d="M-34,-278 q8,-9 16,0 q8,9 16,0 q8,-9 16,0 q5,5 8,2" stroke="' + E + '" stroke-width="5" fill="none"/>'
          + '<path d="M2,-275 C0,-260 16,-258 16,-272" fill="#d9636e" stroke="' + E + '" stroke-width="1.8"/>';
      case 'sad': {
        const d = 'M-36,-270 C-18,-290 18,-290 36,-270 C20,-277 -20,-277 -36,-270Z';
        return '<path d="' + d + '" fill="#3b170e" stroke="' + E + '" stroke-width="3.4" stroke-linejoin="round"/>'
          + '<rect x="-12" y="-284" width="10" height="8" rx="2" fill="#f1e4b5" stroke="#8a7346" stroke-width="1.2"/><rect x="6" y="-285" width="9" height="8" rx="2" fill="#f1e4b5" stroke="#8a7346" stroke-width="1.2"/>';
      }
      case 'sleep':
        return '<ellipse cx="4" cy="-274" rx="11" ry="13" fill="#3b170e" stroke="' + E + '" stroke-width="3.2"/><ellipse cx="4" cy="-268" rx="6" ry="4" fill="#c9545f"/>'
          + '<path d="M17,-270 C21,-262 22,-256 18,-252 C14,-256 15,-262 17,-270Z" fill="#bfe8ff" stroke="#6fb3d9" stroke-width="1.2"/>';
      case 'smile': return crescent(-252);
      case 'pout':
        return '<path d="M-24,-276 C-14,-283 14,-283 24,-276 C14,-270 -14,-270 -24,-276Z" fill="#8c5a3a" stroke="' + E + '" stroke-width="3"/>';
      default: return crescent(-262);
    }
  }

  // ---------------------------------------------------------------- kafa
  const DV_HEAD = 'M-76,-322 C-76,-367 -42,-389 0,-389 C42,-389 76,-367 76,-322 C76,-282 46,-256 0,-256 C-46,-256 -76,-282 -76,-322Z';
  const CK_HEAD = 'M-83,-324 C-85,-372 -46,-396 0,-396 C46,-396 86,-372 83,-322 C80,-279 50,-252 0,-252 C-52,-252 -82,-280 -83,-324Z';
  function antennae(kind) {
    const P = PAL[kind];
    if (kind === 'diva') {
      const L = 'M-16,-378 C-24,-442 -48,-506 -104,-540', R = 'M16,-378 C28,-448 66,-502 128,-520';
      return '<g class="ant">' + sway(5, -16, -378, 3.2) + '<path d="' + L + '" stroke="' + P.ant + '" stroke-width="3.6" fill="none"/><path d="M-16,-378 C-20,-410 -28,-440 -38,-462" stroke="' + P.ant + '" stroke-width="5.5" fill="none"/></g>'
        + '<g class="ant">' + sway(-5, 16, -378, 3.6, 0.4) + '<path d="' + R + '" stroke="' + P.ant + '" stroke-width="3.6" fill="none"/><path d="M16,-378 C22,-412 34,-440 48,-462" stroke="' + P.ant + '" stroke-width="5.5" fill="none"/></g>';
    }
    const L = 'M-18,-386 C-28,-448 -36,-500 -32,-566', R = 'M18,-386 C30,-436 46,-468 66,-486 L110,-472';
    return '<g class="ant">' + sway(4, -18, -386, 2.7) + '<path d="' + L + '" stroke="' + P.ant + '" stroke-width="4.4" fill="none"/><path d="M-18,-386 C-24,-420 -28,-446 -30,-470" stroke="' + P.ant + '" stroke-width="6.5" fill="none"/></g>'
      + '<g class="ant">' + sway(-6, 18, -386, 2.3, 0.3) + '<path d="' + R + '" stroke="' + P.ant + '" stroke-width="4.4" fill="none" stroke-linejoin="round"/><path d="M18,-386 C24,-414 34,-440 46,-458" stroke="' + P.ant + '" stroke-width="6.5" fill="none"/></g>';
  }
  function pronotum(kind) {
    if (kind === 'diva') {
      return '<path d="M-99,-322 C-103,-388 -56,-420 0,-420 C56,-420 103,-388 99,-322 C97,-292 84,-268 64,-258 L-64,-258 C-84,-268 -97,-292 -99,-322Z" fill="url(#dv-pron)" stroke="#5a2a10" stroke-width="3"/>'
        + '<path d="M-74,-378 C-56,-404 -24,-412 4,-412" stroke="#fff" stroke-width="6" fill="none" opacity=".28"/>';
    }
    return '<path d="M-104,-326 C-108,-392 -60,-428 0,-428 C62,-428 108,-392 104,-324 C102,-292 88,-268 68,-256 L-68,-256 C-90,-268 -102,-294 -104,-326Z" fill="url(#ck-pron)" stroke="#3a1f0d" stroke-width="3"/>'
      + '<path d="M-78,-384 C-60,-410 -28,-420 0,-420" stroke="#fff" stroke-width="5" fill="none" opacity=".18"/>'
      + '<ellipse cx="72" cy="-370" rx="9" ry="6" fill="#3a1f0d" opacity=".35"/><ellipse cx="-84" cy="-338" rx="6" ry="9" fill="#3a1f0d" opacity=".3"/>'
      // yana taranmış üç tel saç
      + '<path d="M-34,-424 C-20,-446 20,-448 44,-424 M-26,-426 C-6,-452 30,-452 52,-430 M-18,-427 C4,-458 46,-452 60,-434" stroke="#25140a" stroke-width="2.2" fill="none"/>';
  }
  // çiller, siğiller, sakal
  function cirkinSkin() {
    const r = rng(42);
    let s = '';
    for (let i = 0; i < 26; i++) {
      const x = (r() - 0.5) * 150, y = -390 + r() * 128;
      if (Math.hypot(Math.abs(x) - 32, y + 345) < 34) continue; // gözler
      if (Math.abs(x) < 46 && y > -296) continue; // ağız
      if (((x / 80) ** 2 + ((y + 322) / 70) ** 2) > 0.9) continue; // kafanın dışı
      s += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(1.6 + r() * 2.8) + '" ry="' + f(1.3 + r() * 2) + '" fill="#6f4628" opacity="' + f(0.35 + r() * 0.35) + '"/>';
    }
    s += '<circle cx="-62" cy="-298" r="5" fill="#b98957" stroke="#6b4322" stroke-width="1.4"/><circle cx="-63.5" cy="-299.5" r="1.6" fill="#fff" opacity=".5"/>';
    s += '<circle cx="58" cy="-372" r="4" fill="#b98957" stroke="#6b4322" stroke-width="1.3"/><path d="M58,-376 l2,-7 M59,-376 l-3,-6" stroke="#2b170b" stroke-width="1.2"/>';
    let stub = '';
    for (let i = 0; i < 60; i++) {
      const a = Math.PI * (0.12 + r() * 0.76), rr = 46 + r() * 16;
      const x = Math.cos(a) * rr * 1.05, y = -294 + Math.sin(a) * rr * 0.72;
      if (y < -268 && Math.abs(x) < 46) continue;
      stub += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="1.25"/>';
    }
    return s + '<g fill="#3d2615" opacity=".7">' + stub + '</g>';
  }
  function dirtSpots(n, zone) {
    const r = rng(zone === 'head' ? 99 : 7);
    const spots = zone === 'head'
      ? [[-52, -296], [46, -300], [26, -372], [-36, -370], [60, -334]]
      : [[-42, -186], [38, -126], [-22, -70], [56, -206], [4, -152], [-62, -112], [30, -42], [-48, -232], [66, -90]];
    let s = '';
    for (let i = 0; i < Math.min(n, spots.length); i++) {
      const [x, y] = spots[i];
      let d = 'M';
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2, rad = (zone === 'head' ? 7 : 10) * (0.7 + r() * 0.6);
        d += f(x + Math.cos(a) * rad * 1.3) + ',' + f(y + Math.sin(a) * rad) + (k < 7 ? ' L' : 'Z');
      }
      s += '<path d="' + d + '" fill="#5e3a1c" opacity=".5" stroke="#5e3a1c" stroke-width="4" stroke-linejoin="round" stroke-opacity=".35"/>';
    }
    return s;
  }
  function sleepMask() {
    return '<path d="M-78,-334 L-98,-326 M78,-334 L98,-326" stroke="#e2689b" stroke-width="5"/>'
      + '<path d="M-74,-342 C-40,-358 40,-358 74,-342 L72,-310 C40,-296 -40,-296 -72,-310Z" fill="#ff9ec4" stroke="#d1497f" stroke-width="3" stroke-linejoin="round"/>'
      + '<path d="M-50,-326 Q-30,-314 -10,-326 M10,-326 Q30,-314 50,-326" stroke="#b02a64" stroke-width="3" fill="none"/>'
      + '<path d="M-44,-322 l-3,7 M-30,-318 l0,8 M-16,-322 l3,7 M16,-322 l-3,7 M30,-318 l0,8 M44,-322 l3,7" stroke="#b02a64" stroke-width="2.4"/>'
      + '<path d="M-56,-344 C-40,-350 -20,-352 -4,-350" stroke="#fff" stroke-width="4" opacity=".5" fill="none"/>';
  }
  function head(kind, o) {
    o = o || {};
    const P = PAL[kind];
    const wear = o.wear || {};
    let s = antennae(kind) + pronotum(kind);
    s += '<path d="' + (kind === 'diva' ? DV_HEAD : CK_HEAD) + '" fill="url(#' + P.id + '-head)" stroke="' + P.edge + '" stroke-width="3.5"/>';
    if (kind === 'diva') {
      s += '<ellipse cx="-52" cy="-292" rx="14" ry="8.5" fill="#f2877a" opacity="' + (o.blush ? 0.6 : 0.33) + '"/><ellipse cx="52" cy="-292" rx="14" ry="8.5" fill="#f2877a" opacity="' + (o.blush ? 0.6 : 0.33) + '"/>';
      s += '<path d="M-3,-298 C-1,-295 2,-295 4,-298" stroke="' + P.skinD + '" stroke-width="2.4" fill="none"/>';
      s += '<circle cx="22" cy="-262" r="2.4" fill="#4a230d"/>'; // güzellik beni
    } else {
      s += cirkinSkin();
      s += '<path d="M-10,-308 C-14,-298 -7,-290 0,-291 C7,-290 14,-298 10,-308 C7,-316 -7,-316 -10,-308Z" fill="' + P.skinD + '" stroke="' + P.edge + '" stroke-width="2"/>'
        + '<ellipse cx="-4.5" cy="-297" rx="2.6" ry="2" fill="#3d2414"/><ellipse cx="4.5" cy="-297" rx="2.6" ry="2" fill="#3d2414"/><ellipse cx="-3" cy="-308" rx="3" ry="2" fill="#fff" opacity=".35"/>';
      if (o.blush) s += '<ellipse cx="-60" cy="-300" rx="14" ry="9" fill="#ff5f6d" opacity=".45"/><ellipse cx="60" cy="-300" rx="14" ry="9" fill="#ff5f6d" opacity=".45"/>';
    }
    if (o.dirt) s += dirtSpots(Math.ceil(o.dirt * 5), 'head');
    // gözler: açık hâli ve kırpma hâli
    const eo = o.eyes || {};
    if (o.mask) s += sleepMask();
    else {
      s += '<g class="eo">' + eyes(kind, eo) + '</g>';
      if (eo.mode !== 'happy' && (eo.L == null || eo.L < 0.85)) s += '<g class="ec">' + eyes(kind, Object.assign({}, eo, { L: 1, mode: 'eye' })) + '</g>';
    }
    // ağız: konuşurken açık hâliyle değişir
    const mouth = kind === 'diva' ? divaMouth : cirkinMouth;
    s += '<g class="mc">' + mouth(o.mouth || 'idle') + '</g><g class="mo">' + mouth('talk') + '</g>';
    if (wear.goz && !o.mask) s += accAt(wear.goz, kind);
    if (wear.bas) s += accAt(wear.bas, kind);
    return s;
  }

  // ---------------------------------------------------------------- gövde
  function wings(kind) {
    const P = PAL[kind];
    const one = kind === 'diva'
      ? 'M-34,-262 C-96,-266 -136,-214 -134,-140 C-132,-74 -110,-24 -78,-6 C-70,-40 -64,-120 -54,-200 C-50,-232 -44,-252 -34,-262Z'
      : 'M-36,-262 C-102,-268 -144,-214 -142,-140 C-141,-96 -134,-70 -124,-50 L-116,-56 L-112,-34 L-104,-40 C-98,-24 -90,-12 -82,-6 C-72,-40 -66,-120 -56,-200 C-52,-232 -46,-252 -36,-262Z';
    const g = '<path d="' + one + '" fill="url(#' + P.id + '-wing)" stroke="' + P.legD + '" stroke-width="3" stroke-linejoin="round"/>'
      + '<path d="M-64,-244 C-104,-224 -122,-176 -120,-124" stroke="#fff" stroke-width="7" fill="none" opacity="' + (kind === 'diva' ? 0.3 : 0.16) + '"/>'
      + '<path d="M-46,-252 C-66,-182 -74,-102 -80,-22" stroke="' + P.legD + '" stroke-width="2" fill="none" opacity=".45"/>';
    return '<g class="wings">' + g + '<g transform="scale(-1,1)">' + g + '</g></g>';
  }
  function abdomen(kind, o) {
    const P = PAL[kind];
    const cy = -138, rx = kind === 'diva' ? 86 : 94, ry = 126;
    let s = '<ellipse cx="0" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="url(#' + P.id + '-body)" stroke="' + P.edge + '" stroke-width="3.5"/>';
    const hw = (y) => rx * 0.84 * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
    const r = rng(kind === 'diva' ? 7 : 13);
    const j = () => (kind === 'cirkin' ? (r() - 0.5) * 6 : 0);
    for (let i = 0; i < 5; i++) {
      const y0 = -238 + i * 42, y1 = y0 + 38;
      const a = hw(y0 + 6), b = hw(y1 - 6);
      const d = 'M' + f(-a) + ',' + f(y0 + 5) + ' C' + f(-a * 0.45) + ',' + f(y0 - 6 + j()) + ' ' + f(a * 0.45) + ',' + f(y0 - 6 + j()) + ' ' + f(a) + ',' + f(y0 + 5)
        + ' C' + f(a + 6) + ',' + f(y0 + 16) + ' ' + f(b + 6) + ',' + f(y1 - 14) + ' ' + f(b) + ',' + f(y1 - 3)
        + ' C' + f(b * 0.45) + ',' + f(y1 + 6 + j()) + ' ' + f(-b * 0.45) + ',' + f(y1 + 6 + j()) + ' ' + f(-b) + ',' + f(y1 - 3)
        + ' C' + f(-b - 6) + ',' + f(y1 - 14) + ' ' + f(-a - 6) + ',' + f(y0 + 16) + ' ' + f(-a) + ',' + f(y0 + 5) + 'Z';
      s += '<path d="' + d + '" fill="url(#' + P.id + '-plate)" stroke="' + P.plateD + '" stroke-width="2.6"/>';
      s += '<path d="M' + f(-a * 0.72) + ',' + f(y0 + 5) + ' C' + f(-a * 0.4) + ',' + f(y0 - 1) + ' ' + f(-a * 0.05) + ',' + f(y0 - 2) + ' ' + f(a * 0.18) + ',' + f(y0 - 1) + '" stroke="#fff" stroke-width="3.2" fill="none" opacity=".5"/>';
    }
    if (kind === 'cirkin') {
      for (let i = 0; i < 11; i++) {
        const y = -230 + r() * 200, x = (r() - 0.5) * 2 * hw(y) * 0.9;
        s += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(2 + r() * 3) + '" ry="' + f(1.5 + r() * 2) + '" fill="#6f4628" opacity=".45"/>';
      }
      // yan tüyler
      let h = '';
      for (let i = 0; i < 8; i++) { const y = -220 + i * 26, x = hw(y) / 0.84 - 2; h += 'M' + f(x) + ',' + f(y) + ' l7,-4 M' + f(-x) + ',' + f(y) + ' l-7,-4'; }
      s += '<path d="' + h + '" stroke="' + P.legD + '" stroke-width="2"/>';
    }
    if (o.dirt) s += dirtSpots(Math.ceil(o.dirt * 9), 'body');
    return s;
  }
  // kol duruşları: [omuz, dirsek, el] sol (ekranda solda) ve sağ
  const POSES = {
    diva: {
      hip: [[[-70, -226], [-130, -206], [-92, -168], 10, -10], [[70, -226], [130, -206], [92, -168], -10, 10]],
      rest: [[[-70, -226], [-124, -196], [-116, -140], 8, 6], [[70, -226], [124, -196], [116, -140], -8, -6]],
      phone: [[[-70, -226], [-138, -236], [-122, -298], -10, -6], [[70, -226], [130, -206], [92, -168], -10, 10]],
      tea: [[[-70, -226], [-130, -206], [-92, -168], 10, -10], [[70, -226], [132, -198], [120, -220], -6, 8]],
      up: [[[-70, -226], [-134, -250], [-140, -318], -8, -8], [[70, -226], [134, -250], [140, -318], 8, 8]]
    },
    cirkin: {
      rest: [[[-74, -224], [-132, -194], [-128, -136], 8, 8], [[74, -224], [132, -194], [128, -136], -8, -8]],
      wave: [[[-74, -224], [-132, -194], [-128, -136], 8, 8], [[74, -224], [142, -252], [154, -322], 8, 10]],
      flower: [[[-74, -224], [-132, -194], [-128, -136], 8, 8], [[74, -224], [140, -214], [176, -236], -6, -6]],
      up: [[[-74, -224], [-138, -252], [-146, -320], -8, -8], [[74, -224], [138, -252], [146, -320], 8, 8]]
    }
  };
  function arms(kind, pose) {
    const P = PAL[kind], sp = kind === 'cirkin';
    const set = POSES[kind][pose] || POSES[kind][kind === 'diva' ? 'hip' : 'rest'];
    let s = '';
    set.forEach(([sh, el, ha, b1, b2], i) => {
      const side = i ? 1 : -1;
      s += seg(sh, el, b1, kind === 'diva' ? 11 : 12.5, P, sp) + seg(el, ha, b2, kind === 'diva' ? 8 : 9.5, P, sp);
      s += '<circle cx="' + f(el[0]) + '" cy="' + f(el[1]) + '" r="7" fill="' + P.leg + '" stroke="' + P.legD + '" stroke-width="2.5"/>';
      if (kind === 'diva' && pose === 'phone' && i === 0) s += phone(-120, -322, -12) + hand([ha[0], ha[1]], 1, P);
      else if (kind === 'diva' && pose === 'tea' && i === 1) s += teaGlass(122, -214, 1) + hand([ha[0], ha[1]], -1, P);
      else if (kind === 'cirkin' && pose === 'flower' && i === 1) s += '<g transform="translate(182,-246) rotate(-20)"><path d="M0,0 L-2,46" stroke="#3f8f3a" stroke-width="4"/><path d="M-1,26 C-12,20 -18,26 -20,30 C-12,32 -6,30 -1,26Z" fill="#58b34f"/>' + ACC.cicek.draw().replace(/#fff"/g, '#ff6f91"') + '</g>' + hand(ha, 1, P);
      else s += hand(ha, side, P);
    });
    return s;
  }
  function legs(kind) {
    const P = PAL[kind], sp = kind === 'cirkin';
    const w1 = kind === 'diva' ? 11 : 12.5, w2 = kind === 'diva' ? 7.5 : 9;
    let s = '';
    for (const side of [-1, 1]) {
      s += leg([side * 82, -150], [side * 150, -166], [side * 170, -4], w1, w2, side * 10, side * -10, P, sp, side);
      s += leg([side * 62, -58], [side * 118, -62], [side * 126, 0], w1, w2, side * 8, side * -6, P, sp, side);
    }
    return s;
  }

  // ---------------------------------------------------------------- bütün böcek
  // o: { eyes:{L,gx,gy,mode,brow}, mouth, pose, wear:{bas,goz,boyun}, dirt:0..1, mask, blush }
  function bug(kind, o) {
    o = o || {};
    const wear = o.wear || {};
    const breathe = motion ? '<animateTransform attributeName="transform" type="scale" values="1 1;1.014 .988;1 1" dur="' + (kind === 'diva' ? 3.4 : 2.6) + 's" repeatCount="indefinite"/>' : '';
    let s = '<g class="bug bug-' + kind + '">';
    s += '<g class="breath">' + breathe;
    s += wings(kind) + legs(kind) + abdomen(kind, o);
    if (wear.boyun) s += accAt(wear.boyun, kind);
    s += arms(kind, o.pose);
    s += '<g class="head" transform="translate(0,-256) scale(1.1) translate(0,256)">' + head(kind, o) + '</g>';
    s += '</g></g>';
    return s;
  }
  // tek başına kafa (kenardan bakarken ve simgelerde)
  function headOnly(kind, o) {
    return '<g class="bug bug-' + kind + '">' + head(kind, o) + '</g>';
  }
  // kendi tanımlarıyla tam SVG (oyunlarda resim yapmak ve simgeler için)
  function svgDoc(inner, vb, w, h) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '"' + (w ? ' width="' + w + '" height="' + h + '"' : '') + '>' + defs() + inner + '</svg>';
  }

  // ---------------------------------------------------------------- yiyecekler (64×64)
  const FOOD_ART = {
    cay: () => teaGlass(32, 58, 1.08),
    makaron: () => {
      const mac = (y, c1, c2, cr) => '<path d="M12,' + y + ' C12,' + (y - 13) + ' 52,' + (y - 13) + ' 52,' + y + 'Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="2"/><rect x="11" y="' + y + '" width="42" height="6" rx="3" fill="' + cr + '"/><path d="M12,' + (y + 6) + ' C12,' + (y + 16) + ' 52,' + (y + 16) + ' 52,' + (y + 6) + 'Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="2"/><path d="M12,' + (y + 1) + ' L52,' + (y + 1) + '" stroke="' + c2 + '" stroke-width="2" stroke-dasharray="2 2"/><path d="M20,' + (y - 6) + ' C24,' + (y - 9) + ' 30,' + (y - 10) + ' 34,' + (y - 9) + '" stroke="#fff" stroke-width="2.5" opacity=".6" fill="none"/>';
      return mac(44, '#9fe3c9', '#4fa88a', '#fff6e8') + mac(22, '#ff9cc2', '#d4588a', '#fff6e8');
    },
    kebap: () => {
      const meat = (x) => '<g transform="translate(' + x + ',0)"><rect x="-5.2" y="-6.4" width="10.4" height="12.8" rx="3.4" fill="#8f4b22" stroke="#4f240c" stroke-width="1.3"/><path d="M-3,-4.6 l2.6,9 M1.4,-5.4 l2.6,9" stroke="#3d1a07" stroke-width="1.4" opacity=".65"/><path d="M-3.4,-4.4 q2,-1.6 4.6,-1.2" stroke="#d08a55" stroke-width="1.3" fill="none"/></g>';
      const tomato = (x) => '<g transform="translate(' + x + ',0)"><circle r="5.8" fill="#e8402f" stroke="#a11d12" stroke-width="1.3"/><path d="M-3.4,-1 a3.4,3.4 0 0 1 3.4,-3.4" stroke="#ff9d8c" stroke-width="1.6" fill="none"/><circle cx="2" cy="2.2" r="1.1" fill="#7a1a0e" opacity=".5"/></g>';
      const pepper = (x) => '<g transform="translate(' + x + ',0)"><path d="M-4.4,-5.6 C-1.4,-7.4 2.6,-6.8 4.4,-4 L4.4,4.2 C2.4,7.2 -2.6,7.2 -4.4,4.4Z" fill="#4fb043" stroke="#2a7424" stroke-width="1.3"/><path d="M-2.6,-3.6 L-2.6,3" stroke="#a8e39b" stroke-width="1.4"/></g>';
      return '<ellipse cx="32" cy="50" rx="29" ry="9.5" fill="#fffaf2" stroke="#b9a48f" stroke-width="2"/>'
        + '<ellipse cx="32" cy="49.2" rx="21" ry="5.6" fill="none" stroke="#e8dccb" stroke-width="1.6"/>'
        // lavaş
        + '<path d="M9,47 C13,41 22,43 29,40 C37,37 45,41 53,39 C57,42 57,48 53,51 C43,55 21,55 12,52 C9,51 8,49 9,47Z" fill="#f3d6a0" stroke="#c4934a" stroke-width="1.6"/>'
        + '<g fill="#b9772f" opacity=".55"><circle cx="18" cy="48" r="1.4"/><circle cx="27" cy="46" r="1.1"/><circle cx="44" cy="45" r="1.3"/><circle cx="50" cy="48" r="1"/></g>'
        // sumaklı soğan, maydanoz
        + '<g fill="none" stroke="#d9a0c4" stroke-width="1.6"><ellipse cx="15" cy="51.5" rx="4.2" ry="2.4"/><ellipse cx="20" cy="53" rx="3.6" ry="2"/></g>'
        + '<g fill="#b8263a"><circle cx="14" cy="51" r=".8"/><circle cx="19" cy="52.6" r=".8"/><circle cx="17" cy="50" r=".7"/></g>'
        + '<path d="M46,52 c-2,-3 1,-5 3,-3 c1,-3 4,-2 4,0 c3,0 3,3 1,4 c-2,2 -6,2 -8,-1Z" fill="#3f9a3a" stroke="#2a7424" stroke-width=".8"/>'
        // şiş: et, domates, et, biber, et
        + '<g transform="translate(30,31) rotate(-24)">'
        + '<path d="M-29,0 H26" stroke="#7d8790" stroke-width="3.4" stroke-linecap="round"/><path d="M-29,-.6 H26" stroke="#d4dbe1" stroke-width="1.2" stroke-linecap="round"/>'
        + '<circle cx="30" cy="0" r="4" fill="none" stroke="#7d8790" stroke-width="2.4"/>'
        + meat(-21) + tomato(-10.5) + meat(0) + pepper(10) + meat(20.5)
        + '</g>';
    },
    baklava: () => {
      // iki dilim baklava: üstü fıstıklı, yanları kat kat yufka
      const slice = (dx, dy, s) => {
        const L = [10, 30], T = [31, 20], R = [52, 30], B = [31, 40], h = 9;
        const P = (p, y) => f(p[0]) + ',' + f(p[1] + (y || 0));
        let g = '<g transform="translate(' + dx + ',' + dy + ') scale(' + s + ')">'
          + '<path d="M' + P(L) + ' L' + P(B) + ' L' + P(B, h) + ' L' + P(L, h) + 'Z" fill="#e7a647" stroke="#9c5f17" stroke-width="1.6" stroke-linejoin="round"/>'
          + '<path d="M' + P(B) + ' L' + P(R) + ' L' + P(R, h) + ' L' + P(B, h) + 'Z" fill="#d48d2f" stroke="#9c5f17" stroke-width="1.6" stroke-linejoin="round"/>';
        for (let i = 1; i < 4; i++) {
          const o = i * h / 4;
          g += '<path d="M' + P(L, o) + ' L' + P(B, o) + ' L' + P(R, o) + '" stroke="#fbe2a8" stroke-width="1.1" fill="none" opacity=".9"/>';
        }
        g += '<path d="M' + P(L) + ' L' + P(T) + ' L' + P(R) + ' L' + P(B) + 'Z" fill="#f2b955" stroke="#9c5f17" stroke-width="1.6" stroke-linejoin="round"/>'
          + '<path d="M16,30 L31,23 M20,32 L35,25" stroke="#fff3c4" stroke-width="1.6" opacity=".75" stroke-linecap="round"/>'
          + '<g fill="#6fb33c" stroke="#3f7d1d" stroke-width=".6"><ellipse cx="31" cy="30" rx="6.5" ry="3.4"/></g>'
          + '<g fill="#a6dc6a"><circle cx="28.6" cy="29.4" r="1.3"/><circle cx="32.4" cy="28.8" r="1.1"/><circle cx="33.6" cy="31" r="1.2"/><circle cx="30" cy="31.4" r=".9"/></g>'
          + '</g>';
        return g;
      };
      return '<ellipse cx="32" cy="51" rx="28" ry="8.5" fill="#fffaf2" stroke="#b9a48f" stroke-width="2"/>'
        + '<ellipse cx="32" cy="50.2" rx="20" ry="5" fill="none" stroke="#e8dccb" stroke-width="1.6"/>'
        + slice(-4, -2, 0.86) + slice(15, 9, 0.86);
    },
    ayran: () => '<ellipse cx="32" cy="58" rx="17" ry="4" fill="#000" opacity=".1"/>'
      + '<path d="M17,12 L47,12 L43.5,57 C43.3,58.6 42,59.5 40.4,59.5 L23.6,59.5 C22,59.5 20.7,58.6 20.5,57Z" fill="#eef8fb" stroke="#7fa9b8" stroke-width="2" stroke-linejoin="round"/>'
      + '<path d="M18.4,21 L45.6,21 L43,56.6 C42.9,57.6 42.1,58.2 41.1,58.2 L22.9,58.2 C21.9,58.2 21.1,57.6 21,56.6Z" fill="#fbf8ee"/>'
      + '<path d="M38,22 L42.6,22 L40.4,56.8 L36.6,56.8Z" fill="#e9e4d4" opacity=".8"/>'
      + '<g fill="#fff" stroke="#c9c4b4" stroke-width="1.4"><circle cx="21" cy="19" r="4"/><circle cx="27" cy="16.6" r="4.6"/><circle cx="33.6" cy="17.8" r="4.4"/><circle cx="40" cy="16" r="4.2"/><circle cx="44" cy="20" r="3.2"/></g>'
      + '<path d="M19,22 C26,24.4 38,24.4 45.4,22" stroke="#fff" stroke-width="3" fill="none"/>'
      + '<g fill="#fff" stroke="#d8d3c4" stroke-width=".8"><circle cx="25" cy="13.4" r="1.6"/><circle cx="36.6" cy="12.4" r="1.4"/></g>'
      + '<path d="M22.4,26 L25,53" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>',
    cilek: () => '<path d="M32,58 C14,48 10,30 16,22 C22,16 42,16 48,22 C54,30 50,48 32,58Z" fill="#ff4058" stroke="#b81d33" stroke-width="2"/><path d="M18,20 L24,12 L28,18 L32,8 L36,18 L40,12 L46,20 C38,24 26,24 18,20Z" fill="#4fb04a" stroke="#2c7a2a" stroke-width="1.8" stroke-linejoin="round"/><g fill="#ffe08a"><ellipse cx="24" cy="30" rx="1.3" ry="2"/><ellipse cx="34" cy="28" rx="1.3" ry="2"/><ellipse cx="42" cy="32" rx="1.3" ry="2"/><ellipse cx="28" cy="40" rx="1.3" ry="2"/><ellipse cx="38" cy="42" rx="1.3" ry="2"/><ellipse cx="32" cy="50" rx="1.3" ry="2"/><ellipse cx="22" cy="38" rx="1.3" ry="2"/></g><path d="M21,28 C22,34 24,38 26,40" stroke="#fff" stroke-width="2.4" opacity=".5" fill="none"/>',
    smoothie: () => '<path d="M38,4 L32,24" stroke="#ff5d9e" stroke-width="4"/><path d="M16,22 L48,22 L44,58 L20,58Z" fill="#7ed957" stroke="#3a8a2a" stroke-width="2" stroke-linejoin="round"/><path d="M14,18 C14,12 50,12 50,18 L50,22 L14,22Z" fill="#e8fbff" stroke="#8fb9c4" stroke-width="2"/><path d="M20,30 L23,54" stroke="#fff" stroke-width="3" opacity=".45"/><circle cx="34" cy="36" r="2" fill="#b6f09a"/><circle cx="28" cy="46" r="1.6" fill="#b6f09a"/><circle cx="38" cy="50" r="1.8" fill="#b6f09a"/>',
    latte: () => '<ellipse cx="30" cy="54" rx="24" ry="6" fill="#fff" stroke="#c9b9a6" stroke-width="2"/><path d="M12,28 L48,28 C48,44 42,54 30,54 C18,54 12,44 12,28Z" fill="#fff" stroke="#c9b9a6" stroke-width="2"/><path d="M48,32 C58,32 58,44 46,44" stroke="#c9b9a6" stroke-width="3.5" fill="none"/><ellipse cx="30" cy="28" rx="18" ry="5" fill="#a86a3c"/>' + heart(30, 28.5, 3.6, '#fff3e2') + '<path d="M26,16 q-3,-4 0,-8 M33,18 q-3,-4 0,-8" stroke="#c9b9a6" stroke-width="2" fill="none"/>',
    kirinti: () => '<g stroke="#a8692f" stroke-width="1.6" stroke-linejoin="round"><path d="M10,46 L18,40 L26,44 L24,52 L14,54Z" fill="#e8b46f"/><path d="M30,38 L38,34 L44,40 L40,46 L32,46Z" fill="#f0c27e"/><path d="M42,50 L50,46 L56,52 L50,58 L44,56Z" fill="#dca462"/><path d="M22,28 L28,26 L30,32 L24,34Z" fill="#f3cf92"/><path d="M34,52 L38,50 L40,55 L35,57Z" fill="#e0a865"/></g><g fill="#b37738"><circle cx="18" cy="47" r="1"/><circle cx="37" cy="40" r="1"/><circle cx="50" cy="52" r="1"/></g>',
    simit: () => '<circle cx="32" cy="34" r="21" fill="none" stroke="#8a4a1a" stroke-width="15"/><circle cx="32" cy="34" r="21" fill="none" stroke="#c97a35" stroke-width="11"/><path d="M14,26 C18,18 26,14 34,13" stroke="#e8a35d" stroke-width="3" fill="none"/><g fill="#fff3cf">' + Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2, rr = 21 + ((i * 7) % 5 - 2) * 1.6; return '<ellipse cx="' + f(32 + Math.cos(a) * rr) + '" cy="' + f(34 + Math.sin(a) * rr) + '" rx="1.6" ry="1" transform="rotate(' + (i * 37) + ' ' + f(32 + Math.cos(a) * rr) + ' ' + f(34 + Math.sin(a) * rr) + ')"/>'; }).join('') + '</g><path d="M50,46 l5,2" stroke="#7a8a4a" stroke-width="2"/>',
    pizza: () => '<path d="M8,16 C26,8 44,8 58,16 L32,60Z" fill="#ffd36b" stroke="#c8912a" stroke-width="2" stroke-linejoin="round"/><path d="M8,16 C26,8 44,8 58,16 L56,21 C42,14 24,14 10,21Z" fill="#d9903c" stroke="#a8692a" stroke-width="2"/><circle cx="26" cy="26" r="4.5" fill="#d9453a"/><circle cx="40" cy="28" r="4" fill="#d9453a"/><circle cx="32" cy="40" r="3.5" fill="#d9453a"/><ellipse cx="38" cy="38" rx="4" ry="2.6" fill="#9bb84a" opacity=".85"/><path d="M48,15 C46,20 50,24 54,22 C52,26 55,28 57,26" fill="#fff" stroke="#c8912a" stroke-width="1.5"/><circle cx="18" cy="8" r="2" fill="#333"/><path d="M15,6 q3,-4 3,2 M21,6 q-3,-4 -3,2" stroke="#9aa" stroke-width="1" fill="#cfe"/>',
    lahmacun: () => '<ellipse cx="32" cy="36" rx="27" ry="20" fill="#f1c27d" stroke="#b9853f" stroke-width="2"/><ellipse cx="32" cy="35" rx="22" ry="15.5" fill="#c9442e"/><g fill="#8e2a1a"><circle cx="22" cy="32" r="2.2"/><circle cx="34" cy="30" r="2.4"/><circle cx="42" cy="38" r="2"/><circle cx="28" cy="42" r="2.3"/><circle cx="38" cy="44" r="1.8"/></g><g fill="#5fb548"><ellipse cx="26" cy="36" rx="3" ry="1.5" transform="rotate(30 26 36)"/><ellipse cx="38" cy="33" rx="3" ry="1.5" transform="rotate(-20 38 33)"/><ellipse cx="33" cy="40" rx="2.6" ry="1.4"/></g><path d="M44,16 A9,9 0 0 1 58,26 L48,24Z" fill="#fff36b" stroke="#c9b21f" stroke-width="1.6"/>',
    kokorec: () => '<path d="M6,38 C6,26 58,26 58,38 C58,46 6,46 6,38Z" fill="#e6b06a" stroke="#a8702f" stroke-width="2"/><path d="M10,36 C14,30 50,30 54,36" fill="#8a4a2a"/><g fill="#6e3518"><circle cx="18" cy="34" r="3"/><circle cx="28" cy="32" r="3.2"/><circle cx="38" cy="33" r="3"/><circle cx="47" cy="35" r="2.6"/></g><g fill="#e34b3a"><circle cx="23" cy="31" r="2.3"/><circle cx="42" cy="31" r="2.3"/></g><path d="M6,40 C6,52 58,52 58,40 C58,48 6,48 6,40Z" fill="#d59a55" stroke="#a8702f" stroke-width="2"/><path d="M14,28 C20,24 28,23 34,23" stroke="#fff" stroke-width="2" opacity=".35" fill="none"/>',
    muz: () => '<path d="M32,24 C28,36 18,48 8,52 C16,42 22,32 26,22Z" fill="#ffe15c" stroke="#c9a514" stroke-width="2" stroke-linejoin="round"/><path d="M32,24 C36,36 46,48 56,52 C48,42 42,32 38,22Z" fill="#ffd93b" stroke="#c9a514" stroke-width="2" stroke-linejoin="round"/><path d="M30,24 C30,38 30,48 32,58 C34,48 34,38 34,24Z" fill="#fff1a6" stroke="#c9a514" stroke-width="2"/><path d="M28,24 L28,12 C28,8 36,8 36,12 L36,24Z" fill="#ffe15c" stroke="#c9a514" stroke-width="2"/><rect x="29" y="6" width="6" height="5" rx="1.5" fill="#6e5320"/><g fill="#7a5a1a" opacity=".6"><circle cx="18" cy="44" r="1.4"/><circle cx="46" cy="44" r="1.4"/><circle cx="32" cy="46" r="1.2"/></g>'
  };
  const foodIcon = (id) => '<svg viewBox="0 0 64 64" aria-hidden="true">' + (FOOD_ART[id] ? FOOD_ART[id]() : '') + '</svg>';

  // ---------------------------------------------------------------- küçük simgeler
  const ICONS = {
    tok: '<path d="M7 3v8a3 3 0 0 0 6 0V3M10 3v18M17 3c-2 0-3 3-3 7s1 5 3 5v6"/>',
    temiz: '<circle cx="9" cy="14" r="5.5"/><circle cx="17" cy="8" r="3.5"/><circle cx="18" cy="17" r="2.5"/><path d="M7 12.5a2.5 2.5 0 0 1 2.5-2"/>',
    enerji: '<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>',
    keyif: '<circle cx="12" cy="12" r="9"/><path d="M8 14.5c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4M9 9.5h.01M15 9.5h.01"/>',
    mutfak: '<path d="M3 11h18M5 11v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7M9 7c0-2 1-3 0-5M13 7c0-2 1-3 0-5M17 7c0-2 1-3 0-5"/>',
    banyo: '<path d="M4 20V7a4 4 0 0 1 7-2.6M9 6.5l5 0M14 6.5c3 0 5 2 5 5M15 15v1M18 15v1M21 15v1M15 19v1M18 19v1M21 19v1"/>',
    yatak: '<path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6M7 12.2a1.8 1.8 0 1 0 0-.1"/>',
    oyun: '<path d="M7 8h10a5 5 0 0 1 5 5v1a4 4 0 0 1-7 2.6l-.4-.6H9.4l-.4.6A4 4 0 0 1 2 14v-1a5 5 0 0 1 5-5zM7 11v4M5 13h4M15.5 12h.01M18 14h.01"/>',
    dolap: '<path d="M12 6a2 2 0 1 1 2 2c-1 0-2 .8-2 2v1M12 11 3 17.5c-.9.7-.4 2 .7 2h16.6c1.1 0 1.6-1.3.7-2z"/>',
    bulusma: '<path d="M12 20s-8-4.7-8-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.8C20 15.3 12 20 12 20z"/>',
    ses: '<path class="fill" d="M4 9h4l5-4v14l-5-4H4z"/><path class="on" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="off" d="M16 9l6 6M22 9l-6 6"/>',
    kapat: '<path d="M6 6l12 12M18 6 6 18"/>',
    lamba: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    sabun: '<rect x="4" y="9" width="16" height="10" rx="4"/><circle cx="8" cy="5" r="1.6"/><circle cx="13" cy="4" r="1.2"/><circle cx="17" cy="6" r="1.4"/>',
    dus: '<path d="M5 4h6a4 4 0 0 1 4 4M11 8h8l-1.5 3h-5zM12.5 14l-1 3M15.5 14l-.5 3M18.5 14l.5 3M14 19.5l-.4 1.5M17 19.5l.4 1.5"/>',
    parfum: '<rect x="6" y="10" width="12" height="11" rx="3"/><path d="M10 10V7h4v3M12 7V4h3M18 4.5h2M18 2.5l1.5-1M18 6.5l1.5 1"/>',
    geri: '<path d="M15 5l-7 7 7 7"/>',
    menu: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',
    hediye: '<rect x="3.5" y="10" width="17" height="10.5" rx="2"/><path d="M2.5 7.5h19v2.5h-19zM12 7.5v13M12 7.5c-1.6-3.6-6.2-4.6-6.2-2 0 2 3.4 2 6.2 2zM12 7.5c1.6-3.6 6.2-4.6 6.2-2 0 2-3.4 2-6.2 2z"/>',
    titresim: '<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M11 17.5h2M4.5 8.5v7M19.5 8.5v7M2 10.5v3M22 10.5v3"/>',
    yardim: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.6a2.7 2.7 0 1 1 3.8 2.5c-.7.3-1.2 1-1.2 1.8v.5M12 17.2h.01"/>',
    sifirla: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.2v4.6h4.6"/>',
    tik: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    yildiz: '<path class="fill" d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>'
  };
  const icon = (n, cls) => '<svg viewBox="0 0 24 24" class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';
  const coin = (size) => '<svg viewBox="0 0 24 24" class="coin" width="' + (size || 20) + '" height="' + (size || 20) + '" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffc93c" stroke="#b97d06" stroke-width="2"/><circle cx="12" cy="12" r="6.2" fill="none" stroke="#e0a31a" stroke-width="1.6"/><path d="M8.5 9.5a4.5 4.5 0 0 1 3-2.3" stroke="#fff6c9" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';

  // ---------------------------------------------------------------- odalar (görünür alan 400×520; kenarlara taşar)
  const X0 = -420, X1 = 820, Y0 = -420, Y1 = 960;
  const band = (y0, y1, fill) => '<rect x="' + X0 + '" y="' + y0 + '" width="' + (X1 - X0) + '" height="' + (y1 - y0) + '" fill="' + fill + '"/>';
  function tiles(id, w, h, a, b, y0, y1, grout) {
    return '<pattern id="' + id + '" width="' + (w * 2) + '" height="' + (h * 2) + '" patternUnits="userSpaceOnUse"><rect width="' + (w * 2) + '" height="' + (h * 2) + '" fill="' + a + '"/><rect width="' + w + '" height="' + h + '" fill="' + b + '"/><rect x="' + w + '" y="' + h + '" width="' + w + '" height="' + h + '" fill="' + b + '"/>' + (grout ? '<path d="M0 0H' + (w * 2) + 'M0 ' + h + 'H' + (w * 2) + 'M0 0V' + (h * 2) + 'M' + w + ' 0V' + (h * 2) + '" stroke="' + grout + '" stroke-width="2"/>' : '') + '</pattern>'
      + '<rect x="' + X0 + '" y="' + y0 + '" width="' + (X1 - X0) + '" height="' + (y1 - y0) + '" fill="url(#' + id + ')"/>';
  }
  const shadowFloor = (y) => '<rect x="' + X0 + '" y="' + y + '" width="' + (X1 - X0) + '" height="14" fill="#000" opacity=".08"/>';
  function rugEllipse(cx, cy, rx, ry, c1, c2) {
    return '<ellipse cx="' + cx + '" cy="' + (cy + 4) + '" rx="' + rx + '" ry="' + ry + '" fill="#000" opacity=".1"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + c1 + '"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (rx - 16) + '" ry="' + (ry - 6) + '" fill="none" stroke="' + c2 + '" stroke-width="5" stroke-dasharray="2 9"/>';
  }

  const ROOMS = {
    mutfak() {
      let s = band(Y0, 400, '#ffe2a6');
      s += tiles('tMut', 26, 26, '#fff8ea', '#fff1d6', 236, 330, '#f0dcb8');
      // üst dolaplar
      for (const [x0, x1] of [[X0, 128], [272, X1]]) {
        s += '<rect x="' + x0 + '" y="28" width="' + (x1 - x0) + '" height="124" fill="#47a99b" stroke="#2f7f74" stroke-width="3"/>';
        for (let x = x0 < 0 ? -30 : x0 + 10; x + 70 <= x1; x += 80) s += '<rect x="' + (x + 6) + '" y="40" width="64" height="100" rx="6" fill="#56bcad" stroke="#2f7f74" stroke-width="2.5"/><circle cx="' + (x0 < 0 ? x + 62 : x + 14) + '" cy="92" r="4" fill="#ffd36b" stroke="#b98a1a" stroke-width="1.5"/>';
        s += '<rect x="' + x0 + '" y="148" width="' + (x1 - x0) + '" height="8" fill="#2f7f74" opacity=".5"/>';
      }
      // pencere
      s += '<rect x="140" y="38" width="120" height="132" rx="8" fill="#fff" stroke="#d9b77a" stroke-width="4"/><rect x="148" y="46" width="104" height="116" rx="4" fill="#bfe9ff"/><path d="M148,130 C170,118 200,124 252,112 L252,162 L148,162Z" fill="#9fd88f"/><circle cx="226" cy="72" r="12" fill="#fff6b0"/><path d="M160,86 a10,10 0 0 1 18,-4 a8,8 0 0 1 12,6 l-30,0Z" fill="#fff"/><path d="M200,46 V162 M148,104 H252" stroke="#fff" stroke-width="5"/>';
      s += '<path d="M134,34 C150,54 170,58 200,52 C230,58 250,54 266,34 L266,30 L134,30Z" fill="#ff8fb6" stroke="#e0628f" stroke-width="2.5"/>';
      // tezgâh
      s += '<rect x="' + X0 + '" y="316" width="' + (X1 - X0) + '" height="16" fill="#c8794a" stroke="#93522b" stroke-width="3"/>';
      s += '<rect x="' + X0 + '" y="332" width="' + (X1 - X0) + '" height="68" fill="#47a99b"/>';
      for (let x = -100; x < 520; x += 84) s += '<rect x="' + (x + 6) + '" y="340" width="72" height="54" rx="5" fill="#56bcad" stroke="#2f7f74" stroke-width="2.5"/><rect x="' + (x + 32) + '" y="347" width="20" height="5" rx="2.5" fill="#ffd36b"/>';
      // çaydanlık
      s += '<g transform="translate(46,316)"><ellipse cx="0" cy="-2" rx="30" ry="5" fill="#000" opacity=".12"/><path d="M-24,-2 C-28,-30 28,-30 24,-2Z" fill="#e5e9ee" stroke="#7d8a96" stroke-width="2.5"/><path d="M22,-14 C36,-16 40,-28 46,-32" stroke="#7d8a96" stroke-width="5" fill="none"/><rect x="-14" y="-34" width="28" height="8" rx="3" fill="#cfd6dd" stroke="#7d8a96" stroke-width="2"/><path d="M-16,-34 C-20,-58 20,-58 16,-34Z" fill="#ff6f91" stroke="#c8406a" stroke-width="2.5"/><circle cx="0" cy="-58" r="4" fill="#c8406a"/><path d="M-14,-16 C-12,-22 -6,-24 0,-24" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/></g>';
      // şeker kavanozu
      s += '<g transform="translate(350,316)"><rect x="-22" y="-46" width="44" height="46" rx="10" fill="#e8fbff" fill-opacity=".75" stroke="#8fb9c4" stroke-width="2.5"/><rect x="-24" y="-54" width="48" height="10" rx="4" fill="#ff8fb6" stroke="#e0628f" stroke-width="2"/><g fill="#fff" stroke="#d9cbb5" stroke-width="1"><rect x="-14" y="-18" width="10" height="10"/><rect x="0" y="-14" width="10" height="10"/><rect x="-8" y="-30" width="10" height="10"/></g><text x="0" y="-34" text-anchor="middle" font-size="9" font-weight="800" fill="#2f7f74" font-family="Nunito,sans-serif">ŞEKER</text></g>';
      // zemin
      s += tiles('fMut', 40, 40, '#f5d19e', '#e8b67c', 400, Y1);
      s += '<rect x="' + X0 + '" y="396" width="' + (X1 - X0) + '" height="10" fill="#b8733f"/>' + shadowFloor(406);
      // böcek deliği
      s += '<g transform="translate(372,400)"><path d="M-16,0 C-16,-24 16,-24 16,0Z" fill="#3a2212"/><rect x="-14" y="0" width="28" height="6" rx="2" fill="#e05a7a"/></g>';
      return s;
    },
    banyo() {
      let s = tiles('tBan', 30, 30, '#c4ecf3', '#b2e4ee', Y0, 300, '#e6f9fc');
      s += tiles('tBan2', 30, 30, '#6fc8d6', '#62bccb', 300, 400, '#9fdde6');
      s += '<rect x="' + X0 + '" y="296" width="' + (X1 - X0) + '" height="8" fill="#fff" opacity=".85"/>';
      // ayna
      s += '<rect x="28" y="54" width="104" height="132" rx="52" fill="#f6efe2" stroke="#d0b98f" stroke-width="4"/><rect x="38" y="64" width="84" height="112" rx="42" fill="#d9f4ff"/><path d="M58,80 L70,72 M56,100 L90,74" stroke="#fff" stroke-width="7" opacity=".7"/>';
      s += '<rect x="30" y="196" width="100" height="10" rx="4" fill="#fff" stroke="#9fc9d3" stroke-width="2"/>';
      s += '<g transform="translate(56,196)"><rect x="-8" y="-22" width="16" height="22" rx="3" fill="#ff8fb6" stroke="#d4628f" stroke-width="2"/><path d="M-3,-22 L-5,-38 M3,-22 L6,-36" stroke="#5ec8ff" stroke-width="3.5"/></g>';
      s += '<g transform="translate(104,196)"><ellipse cx="0" cy="-10" rx="13" ry="10" fill="#ffd93b" stroke="#c9a514" stroke-width="2"/><circle cx="9" cy="-20" r="7" fill="#ffd93b" stroke="#c9a514" stroke-width="2"/><path d="M15,-20 l7,2 -7,2Z" fill="#ff8a3d"/><circle cx="10" cy="-22" r="1.4" fill="#222"/></g>';
      // duş başlığı
      s += '<path d="M372,' + Y0 + ' V30 C372,12 360,6 344,6 H306" stroke="#a9b8c2" stroke-width="10" fill="none"/><path d="M372,' + Y0 + ' V30 C372,12 360,6 344,6 H306" stroke="#dce6ec" stroke-width="4" fill="none" transform="translate(-2,-2)"/>';
      s += '<g transform="translate(296,22) rotate(-14)"><path d="M-26,0 C-26,-18 26,-18 26,0Z" fill="#c4d1d9" stroke="#7d8e99" stroke-width="2.5"/><rect x="-28" y="-2" width="56" height="7" rx="3" fill="#9fb0bb" stroke="#7d8e99" stroke-width="2"/><g fill="#5d707c"><circle cx="-16" cy="2" r="1.6"/><circle cx="-6" cy="2" r="1.6"/><circle cx="4" cy="2" r="1.6"/><circle cx="14" cy="2" r="1.6"/></g></g>';
      // havlu
      s += '<rect x="330" y="186" width="80" height="7" rx="3" fill="#a9b8c2"/><path d="M340,190 H398 V300 C380,292 360,304 340,296Z" fill="#ffb3cd" stroke="#e0789f" stroke-width="2.5"/><path d="M340,260 H398 M340,272 H398" stroke="#fff" stroke-width="4"/>';
      s += tiles('fBan', 34, 34, '#eef9fc', '#d9f0f6', 400, Y1, '#c3e3ec');
      s += '<rect x="' + X0 + '" y="396" width="' + (X1 - X0) + '" height="8" fill="#fff"/>' + shadowFloor(404);
      s += rugEllipse(200, 476, 150, 30, '#ffc6da', '#ff8fb6');
      return s;
    },
    yatak() {
      let s = band(Y0, 400, '#cdb6ef');
      s += '<pattern id="pYat" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M12 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#dccbf6"/><circle cx="34" cy="32" r="2.4" fill="#dccbf6"/></pattern><rect x="' + X0 + '" y="' + Y0 + '" width="' + (X1 - X0) + '" height="' + (400 - Y0) + '" fill="url(#pYat)"/>';
      // pencere: gece
      s += '<rect x="26" y="52" width="124" height="146" rx="10" fill="#fff" stroke="#b49be0" stroke-width="4"/><rect x="34" y="60" width="108" height="130" rx="6" fill="#2b2f6e"/><path d="M34,150 C60,140 90,146 142,136 V190 H34Z" fill="#1d2156"/><circle cx="110" cy="92" r="16" fill="#fff1b8"/><circle cx="117" cy="86" r="14" fill="#2b2f6e"/><g fill="#fff"><circle cx="56" cy="80" r="1.8"/><circle cx="74" cy="110" r="1.4"/><circle cx="128" cy="124" r="1.6"/><circle cx="48" cy="128" r="1.3"/></g><path d="M88,60 V190 M34,124 H142" stroke="#fff" stroke-width="4"/>';
      s += '<path d="M20,46 C30,90 22,150 32,206 L10,206 L10,46Z M156,46 C146,90 154,150 144,206 L166,206 L166,46Z" fill="#8f6bd6" stroke="#6b48b3" stroke-width="2.5"/>';
      // Diva'nın portresi
      s += '<g transform="translate(296,108)"><rect x="-44" y="-50" width="88" height="96" rx="6" fill="url(#gold)" stroke="#a8730f" stroke-width="3"/><rect x="-34" y="-40" width="68" height="76" fill="#ffd0e2"/>'
        + '<g transform="translate(0,52) scale(.25)">' + headOnly('diva', { wear: { bas: 'fiyonk' }, eyes: { gx: 2 } }) + '</g></g>';
      // yatak
      s += '<path d="M60,330 C60,250 340,250 340,330Z" fill="#ff9cc0" stroke="#d4628f" stroke-width="3"/><g fill="#d4628f"><circle cx="130" cy="294" r="4"/><circle cx="200" cy="282" r="4"/><circle cx="270" cy="294" r="4"/></g>';
      s += '<rect x="54" y="326" width="292" height="40" rx="12" fill="#fff" stroke="#c9b4ea" stroke-width="3"/><path d="M54,346 H346 V376 C346,384 340,390 332,390 H68 C60,390 54,384 54,376Z" fill="#a98be6" stroke="#7c5cc4" stroke-width="3"/>';
      // komodin ve lamba
      s += '<g class="lamp" transform="translate(372,312)"><rect x="-30" y="0" width="60" height="88" rx="6" fill="#c98b55" stroke="#93582b" stroke-width="3"/><rect x="-22" y="20" width="44" height="22" rx="4" fill="#d9a06b" stroke="#93582b" stroke-width="2"/><circle cx="0" cy="31" r="3" fill="#93582b"/>'
        + '<rect x="-4" y="-34" width="8" height="34" fill="#9a8a7a"/><ellipse cx="0" cy="-1" rx="14" ry="4" fill="#7a6a5a"/>'
        + '<ellipse class="glow" cx="0" cy="-40" rx="70" ry="60" fill="#fff3a6" opacity=".35"/>'
        + '<path class="shade" d="M-24,-34 L-14,-66 L14,-66 L24,-34Z" fill="#ffd166" stroke="#c9952a" stroke-width="2.5" stroke-linejoin="round"/></g>';
      s += band(400, Y1, '#c98f5a');
      for (let y = 420; y < 700; y += 34) s += '<path d="M' + X0 + ',' + y + ' H' + X1 + '" stroke="#b07843" stroke-width="2"/>';
      s += '<rect x="' + X0 + '" y="396" width="' + (X1 - X0) + '" height="10" fill="#93582b"/>' + shadowFloor(406);
      s += rugEllipse(200, 478, 160, 32, '#f6a5c0', '#fff');
      return s;
    },
    oyun() {
      let s = band(Y0, 400, '#ffad86');
      s += '<pattern id="pOyun" width="60" height="60" patternUnits="userSpaceOnUse"><circle cx="15" cy="15" r="9" fill="#ffbe9c"/><circle cx="45" cy="45" r="9" fill="#ffbe9c"/></pattern><rect x="' + X0 + '" y="' + Y0 + '" width="' + (X1 - X0) + '" height="' + (400 - Y0) + '" fill="url(#pOyun)"/>';
      // afiş
      s += '<g transform="translate(78,124) rotate(-4)"><rect x="-58" y="-74" width="116" height="148" rx="6" fill="#fff6d8" stroke="#c97a3a" stroke-width="3"/><rect x="-48" y="-64" width="96" height="86" rx="4" fill="#5ec8ff"/>'
        + '<g transform="translate(0,-14) rotate(-24)"><path d="M-12,-30 C-24,-30 -26,30 -12,32 C0,34 4,-30 -12,-30Z" fill="#e8434f" stroke="#8f1426" stroke-width="2.5"/><path d="M-22,-8 C-14,-14 -2,-14 4,-8" stroke="#8f1426" stroke-width="7" fill="none"/></g>'
        + '<text x="0" y="44" text-anchor="middle" font-size="17" font-weight="800" fill="#c43a2a" font-family="Grandstander,Nunito,sans-serif">TERLİK</text><text x="0" y="62" text-anchor="middle" font-size="13" font-weight="800" fill="#5a3a1a" font-family="Grandstander,Nunito,sans-serif">KAÇ!</text></g>';
      // raf ve oyuncaklar
      s += '<rect x="236" y="120" width="160" height="10" rx="3" fill="#a8692f"/><circle cx="262" cy="104" r="16" fill="#ff5d6c" stroke="#b81d33" stroke-width="2.5"/><path d="M248,98 C256,92 270,92 276,100" stroke="#fff" stroke-width="4" fill="none"/>'
        + '<rect x="290" y="92" width="26" height="28" rx="3" fill="#ffd93b" stroke="#c9a514" stroke-width="2.5"/><text x="303" y="112" text-anchor="middle" font-size="16" font-weight="800" fill="#c9a514" font-family="Nunito,sans-serif">A</text><rect x="320" y="98" width="22" height="22" rx="3" fill="#6cc4a1" stroke="#2f8f72" stroke-width="2.5"/><circle cx="370" cy="106" r="12" fill="#8f6bd6" stroke="#5a3aa0" stroke-width="2.5"/><circle cx="370" cy="106" r="3" fill="#fff"/>';
      // televizyon ve oyun kolu
      s += '<rect x="240" y="300" width="140" height="100" rx="8" fill="#8f5a2f" stroke="#5e3a1a" stroke-width="3"/><rect x="252" y="214" width="116" height="80" rx="8" fill="#2d2d3a" stroke="#141418" stroke-width="3"/><rect x="260" y="222" width="100" height="62" rx="4" fill="#5ec8ff"/><rect x="260" y="262" width="100" height="22" fill="#6cc46c"/><circle cx="296" cy="252" r="7" fill="#e8434f"/><rect x="326" y="240" width="10" height="22" fill="#ffd93b"/><rect x="304" y="294" width="12" height="8" fill="#141418"/>';
      s += band(400, Y1, '#f2c48c');
      for (let x = -400; x < 800; x += 48) s += '<path d="M' + x + ',400 V' + Y1 + '" stroke="#e0aa6a" stroke-width="2"/>';
      s += '<rect x="' + X0 + '" y="396" width="' + (X1 - X0) + '" height="10" fill="#c97a3a"/>' + shadowFloor(406);
      s += '<ellipse cx="200" cy="480" rx="170" ry="36" fill="#ffd166"/><ellipse cx="200" cy="480" rx="128" ry="27" fill="#ff8fab"/><ellipse cx="200" cy="480" rx="84" ry="18" fill="#6cc4a1"/>';
      return s;
    },
    dolap() {
      let s = '<pattern id="pDol" width="44" height="10" patternUnits="userSpaceOnUse"><rect width="44" height="10" fill="#ffd3e4"/><rect width="22" height="10" fill="#ffc2d9"/></pattern><rect x="' + X0 + '" y="' + Y0 + '" width="' + (X1 - X0) + '" height="' + (400 - Y0) + '" fill="url(#pDol)"/>';
      // ışıklı ayna
      s += '<rect x="104" y="34" width="192" height="250" rx="22" fill="url(#gold)" stroke="#a8730f" stroke-width="3"/><rect x="118" y="48" width="164" height="222" rx="14" fill="#f4ecff"/><path d="M140,70 L170,52 M140,104 L214,56" stroke="#fff" stroke-width="10" opacity=".8"/>';
      for (let i = 0; i < 5; i++) s += '<circle cx="111" cy="' + (60 + i * 50) + '" r="7" fill="#fffbe6" stroke="#e0b84a" stroke-width="2"/><circle cx="289" cy="' + (60 + i * 50) + '" r="7" fill="#fffbe6" stroke="#e0b84a" stroke-width="2"/>';
      // askılık
      s += '<rect x="-60" y="100" width="150" height="8" rx="4" fill="#b9a48f"/><rect x="-60" y="100" width="6" height="300" fill="#b9a48f"/>';
      const dress = (x, c, d) => '<path d="M' + x + ',104 l0,8" stroke="#8a7a6a" stroke-width="2"/><path d="M' + (x - 12) + ',116 L' + (x + 12) + ',116 L' + (x + 22) + ',200 L' + (x - 22) + ',200Z" fill="' + c + '" stroke="' + d + '" stroke-width="2.5" stroke-linejoin="round"/><path d="M' + (x - 12) + ',116 C' + (x - 4) + ',124 ' + (x + 4) + ',124 ' + (x + 12) + ',116" stroke="' + d + '" stroke-width="2" fill="none"/>';
      s += dress(10, '#ff6f91', '#c8406a') + dress(44, '#ffd93b', '#c9a514') + dress(76, '#5ec8ff', '#2a7fb0');
      // puf ve ayakkabı rafı
      s += '<g transform="translate(350,360)"><ellipse cx="0" cy="36" rx="40" ry="8" fill="#000" opacity=".12"/><rect x="-38" y="-6" width="76" height="40" rx="14" fill="#8f6bd6" stroke="#5a3aa0" stroke-width="3"/><ellipse cx="0" cy="-6" rx="38" ry="10" fill="#a98be6" stroke="#5a3aa0" stroke-width="3"/></g>';
      s += band(400, Y1, '#f7dfe9');
      s += '<rect x="' + X0 + '" y="396" width="' + (X1 - X0) + '" height="10" fill="#e3a7c0"/>' + shadowFloor(406);
      s += rugEllipse(200, 478, 150, 30, '#fff', '#ffb3cd');
      return s;
    },
    // otobüs: Çirkin solda, Diva sağda, aradaki koltukta Diva'nın çantası
    bulusma(o) {
      o = o || {};
      let s = band(Y0, 400, '#e3e8ec');
      // camlar ve şehir
      s += '<rect x="' + X0 + '" y="52" width="' + (X1 - X0) + '" height="196" fill="#9fdcff"/>';
      const r = rng(5);
      for (let x = X0; x < X1; x += 46) {
        const h = 60 + r() * 110, c = ['#a9bdd2', '#c3d1e0', '#93a9c2', '#b6c6a2'][Math.floor(r() * 4)];
        s += '<rect x="' + x + '" y="' + (248 - h) + '" width="42" height="' + h + '" fill="' + c + '"/>';
        for (let wy = 248 - h + 10; wy < 236; wy += 18) s += '<rect x="' + (x + 8) + '" y="' + wy + '" width="9" height="9" fill="#e9f6ff" opacity=".85"/><rect x="' + (x + 25) + '" y="' + wy + '" width="9" height="9" fill="#e9f6ff" opacity=".85"/>';
      }
      s += '<circle cx="330" cy="92" r="20" fill="#fff6b0" opacity=".9"/>';
      for (let x = -160; x < 700; x += 210) s += '<rect x="' + x + '" y="44" width="16" height="212" fill="#56636d"/>';
      s += '<rect x="' + X0 + '" y="44" width="' + (X1 - X0) + '" height="12" fill="#56636d"/><rect x="' + X0 + '" y="244" width="' + (X1 - X0) + '" height="14" fill="#56636d"/>';
      s += '<path d="M' + X0 + ',60 H' + X1 + '" stroke="#fff" stroke-width="3" opacity=".5"/>';
      // ışıklı tabela
      s += '<rect x="16" y="6" width="168" height="32" rx="5" fill="#1b1b1f" stroke="#55555f" stroke-width="2"/><text x="100" y="29" text-anchor="middle" font-size="18" font-weight="800" letter-spacing="1" fill="#ff4d3a" font-family="Grandstander,Nunito,sans-serif">AŞK DURAĞI</text>';
      // tavan tutamakları ve sarı direkler
      s += '<rect x="' + X0 + '" y="-6" width="' + (X1 - X0) + '" height="8" fill="#ffd23f" stroke="#c9a514" stroke-width="2"/>';
      for (const x of [230, 300, 370]) s += '<path d="M' + x + ',2 V22" stroke="#8a969f" stroke-width="3"/><path d="M' + (x - 10) + ',22 H' + (x + 10) + ' L' + (x + 6) + ',40 H' + (x - 6) + 'Z" fill="#33393f"/>';
      for (const x of [-2, 402]) s += '<rect x="' + (x - 7) + '" y="' + Y0 + '" width="14" height="' + (Y1 - Y0) + '" fill="#ffd23f" stroke="#c9a514" stroke-width="2"/><rect x="' + (x - 3) + '" y="' + Y0 + '" width="4" height="' + (Y1 - Y0) + '" fill="#fff" opacity=".5"/>';
      // koltuklar
      const seat = (cx) => '<rect x="' + (cx - 58) + '" y="252" width="116" height="132" rx="16" fill="#56636d"/><rect x="' + (cx - 50) + '" y="260" width="100" height="120" rx="12" fill="#3d9465"/><path d="M' + (cx - 40) + ',276 H' + (cx + 40) + ' M' + (cx - 40) + ',300 H' + (cx + 40) + ' M' + (cx - 40) + ',324 H' + (cx + 40) + ' M' + (cx - 40) + ',348 H' + (cx + 40) + '" stroke="#57b07f" stroke-width="5" stroke-dasharray="3 7"/>'
        + '<rect x="' + (cx - 60) + '" y="380" width="120" height="44" rx="12" fill="#3d9465" stroke="#2a6b48" stroke-width="3"/><path d="M' + (cx - 48) + ',392 H' + (cx + 48) + '" stroke="#57b07f" stroke-width="5" stroke-dasharray="3 7"/><rect x="' + (cx - 56) + '" y="424" width="112" height="14" rx="4" fill="#56636d"/>';
      s += band(436, Y1, '#8d979f') + '<rect x="' + X0 + '" y="436" width="' + (X1 - X0) + '" height="6" fill="#ffd23f"/>';
      s += seat(72) + seat(200) + seat(328);
      if (!o.close) {
        // Diva'nın çantası ortadaki koltukta
        s += '<g transform="translate(200,382)"><path d="M-26,-38 C-26,-62 26,-62 26,-38" stroke="#b03a6a" stroke-width="5" fill="none"/><path d="M-36,-40 H36 L30,0 H-30Z" fill="#ff6f9f" stroke="#b03a6a" stroke-width="3" stroke-linejoin="round"/><rect x="-8" y="-30" width="16" height="10" rx="3" fill="url(#gold)" stroke="#a8730f" stroke-width="1.5"/><path d="M-26,-34 L-22,-6" stroke="#fff" stroke-width="4" opacity=".4"/></g>';
      }
      return s;
    }
  };
  function room(name, o) { return (ROOMS[name] || ROOMS.mutfak)(o); }

  window.CIZ = { defs, bug, head: headOnly, svgDoc, room, foodIcon, accIcon, ACC, icon, coin, heart, teaGlass, PAL, uid };
})();
