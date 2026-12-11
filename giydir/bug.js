/* Mina Giydirmece — böcek hâli: Mina böcek kıza döner.
   Sırtında parlak kahverengi kanatlar, başında uzun antenler ve pembe bir fiyonk olur; iki yanından
   birer böcek kolu çıkar: biri telefon, öteki ince belli çay bardağı tutar.
   Yüzü, teni, saçı, makyajı, ojesi ve kıyafetleri olduğu gibi kalır.
   items.js'teki render() look.bug açıkken buradaki katmanları araya koyar. */
(function () {
  'use strict';
  const D = window.DOLL;
  const { sp, flipX, f } = D;

  const DARK = '#3a1707';                         // kabuk çizgisi
  const SHELL = '#84391a', SHINE = '#c06a33';     // böcek kolu: kızıl kestane, ışık alan yanı açık

  // ---------- sırttaki kanatlar: gövdenin ve kolların arkasından iki yana taşar ----------
  const WING = [[206, 300], [184, 312], [158, 340], [130, 392], [112, 456], [106, 526], [114, 600], [134, 668], [160, 724], [178, 752, 1], [188, 716], [196, 650], [201, 570], [205, 480], [208, 400], [209, 340]];
  function wings(ctx) {
    const g = ctx.def('bugWing', '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a2610"/><stop offset=".42" stop-color="#97481d"/><stop offset=".7" stop-color="#b7612a"/><stop offset="1" stop-color="#6e3014"/></linearGradient>');
    let one = '<path d="' + sp(WING) + '" fill="' + g + '" stroke="' + DARK + '" stroke-width="2" stroke-linejoin="round"/>';
    one += '<path d="M176,336 C150,394 136,472 138,566" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".2"/>';
    one += '<path d="M200,332 C189,452 186,602 178,742" fill="none" stroke="' + DARK + '" stroke-width="1.3" opacity=".45"/>';
    return '<g class="bug-wings">' + one + flipX(one) + '</g>';
  }

  // ---------- fazladan kollar: belin iki yanından, gövdenin arkasından çıkan böcek bacakları ----------
  // kübik eğri: nokta, uca doğru yön ve sol normal
  function curve(p0, c1, c2, p3) {
    const P = (t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * p3[k]); };
    const T = (t) => { const a = P(Math.max(0, t - 0.01)), b = P(Math.min(1, t + 0.01)); const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
    const N = (t) => { const d = T(t); return [-d[1], d[0]]; };
    return { P, T, N };
  }
  const at = (c, t, s) => { const p = c.P(t), n = c.N(t); return [p[0] + n[0] * s, p[1] + n[1] * s]; };
  const pathOf = (pts) => 'M' + pts.map((q) => f(q[0]) + ',' + f(q[1])).join(' L');
  // eğri boyunca w(t) genişliğinde, normal yönünde o(t) kadar kaymış kapalı şerit
  function band(c, w, o, t0, t1, steps) {
    const A = [], Z = [];
    for (let i = 0; i <= steps; i++) {
      const t = t0 + (t1 - t0) * i / steps, k = o ? o(t) : 0, h = w(t) / 2;
      A.push(at(c, t, k + h)); Z.push(at(c, t, k - h));
    }
    return pathOf(A.concat(Z.reverse())) + 'Z';
  }
  // bir boğum: koyu kenarlı kestane gövde, ışık alan yanda açık şerit ve parlama, kenarlarda dikenler.
  // spines: [t, 1 = ışık yanı / -1 = gölge yanı, uzunluk]
  function segment(c, w, side, spines) {
    const n = c.N(0.5), lit = n[0] * side * 0.45 - n[1] * 0.89 >= 0 ? 1 : -1; // ışık yukarıdan ve dıştan
    let out = '<path d="' + band(c, w, null, 0, 1, 26) + '" fill="' + SHELL + '" stroke="' + DARK + '" stroke-width="2" stroke-linejoin="round"/>';
    out += '<path d="' + band(c, (t) => w(t) * 0.4, (t) => lit * w(t) * 0.2, 0.05, 0.95, 18) + '" fill="' + SHINE + '"/>';
    const hi = [];
    for (let i = 0; i <= 8; i++) { const t = 0.16 + 0.48 * i / 8; hi.push(at(c, t, lit * w(t) * 0.25)); }
    out += '<path d="' + pathOf(hi) + '" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".5"/>';
    let d = '';
    for (const [t, k, len] of spines) {
      const s = k * lit, b = at(c, t, s * (w(t) / 2 - 0.6)), nn = c.N(t), tt = c.T(t);
      d += 'M' + f(b[0]) + ',' + f(b[1]) + ' l' + f((nn[0] * s * 0.7 + tt[0] * 0.72) * len) + ',' + f((nn[1] * s * 0.7 + tt[1] * 0.72) * len);
    }
    if (d) out += '<path d="' + d + '" fill="none" stroke="' + DARK + '" stroke-width="1.6" stroke-linecap="round"/>';
    return out;
  }
  // uçları yuvarlak, ortası dolgun boğum profilleri
  const femur = (t) => 17.5 * Math.sqrt(1 - Math.pow(2 * t - 1, 2) * 0.55) * (1 - 0.15 * t);
  const tibia = (t) => (12.5 - 5.5 * t) * Math.sqrt(1 - Math.pow(2 * t - 1, 2) * 0.45);
  // kalça → diz (dolgun üst boğum), diz → el (ince, dikenli alt boğum); side: -1 sol, 1 sağ
  function leg(hip, knee, hand, bendF, bendT, side) {
    const F = curve(hip, [hip[0] + (knee[0] - hip[0]) * 0.3, hip[1] + bendF], [hip[0] + (knee[0] - hip[0]) * 0.72, knee[1] + bendF * 0.4], knee);
    const Tb = curve(knee, [knee[0] + bendT, knee[1] + (hand[1] - knee[1]) * 0.25], [hand[0] + bendT * 0.6, hand[1] + (knee[1] - hand[1]) * 0.35], hand);
    let s = segment(Tb, tibia, side, [[0.3, 1, 7], [0.52, -1, 6], [0.62, 1, 7.5], [0.8, -1, 5.5], [0.86, 1, 6.5]]);
    s += segment(F, femur, side, [[0.55, -1, 5.5], [0.78, -1, 5]]);
    s += '<circle cx="' + f(knee[0]) + '" cy="' + f(knee[1]) + '" r="7" fill="' + SHELL + '" stroke="' + DARK + '" stroke-width="1.8"/>';
    s += '<circle cx="' + f(knee[0] + side * 1.6) + '" cy="' + f(knee[1] - 2) + '" r="1.9" fill="#fff" opacity=".45"/>';
    s += '<circle cx="' + f(hand[0]) + '" cy="' + f(hand[1] - 2) + '" r="4.4" fill="' + SHELL + '" stroke="' + DARK + '" stroke-width="1.6"/>';
    return s;
  }
  // tutan parmaklar: uçtan çıkan kısa kıvrık pençeler
  function claws(list) {
    return '<g fill="none" stroke-linecap="round">' + list.map((d) => '<path d="' + d + '" stroke="' + DARK + '" stroke-width="5"/><path d="' + d + '" stroke="' + SHINE + '" stroke-width="2.4"/>').join('') + '</g>';
  }
  function phone() {
    let s = '<g transform="rotate(-14 80 334)">';
    s += '<rect x="65" y="308" width="30" height="52" rx="5.5" fill="#2c2732" stroke="#17141b" stroke-width="1.4"/>';
    s += '<rect x="67.5" y="311.5" width="25" height="45" rx="3.5" fill="#f2f6ff"/>';
    s += '<rect x="76" y="309.4" width="8" height="1.6" rx=".8" fill="#17141b"/>';
    s += '<g><rect x="70" y="316" width="14" height="5" rx="2.5" fill="#f27ea9"/><rect x="76" y="324" width="14" height="5" rx="2.5" fill="#cfd3e0"/><rect x="70" y="332" width="11" height="5" rx="2.5" fill="#f27ea9"/><rect x="74" y="340" width="16" height="5" rx="2.5" fill="#cfd3e0"/></g>';
    s += '<path d="M69,346 l18,-30" stroke="#fff" stroke-width="5" opacity=".18"/>';
    return s + '</g>';
  }
  // ince belli çay bardağı, tabağıyla
  function tea(ctx) {
    const g = ctx.def('bugTea', '<linearGradient id="$ID" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a3410"/><stop offset=".55" stop-color="#c4561b"/><stop offset="1" stop-color="#df7a2b"/></linearGradient>');
    const glass = 'M403.5,405.5 C400.5,403 400.5,397.5 403.5,394 C405.5,391.5 405.3,388.5 404.2,385 C402.6,380 400.6,374 400.2,368 L419.8,368 C419.4,374 417.4,380 415.8,385 C414.7,388.5 414.5,391.5 416.5,394 C419.5,397.5 419.5,403 416.5,405.5Z';
    const teaD = 'M403.5,405.5 C400.5,403 400.5,397.5 403.5,394 C405.5,391.5 405.3,388.5 404.2,385 C403,381 401.6,376.5 401,372.5 L419,372.5 C418.4,376.5 417,381 415.8,385 C414.7,388.5 414.5,391.5 416.5,394 C419.5,397.5 419.5,403 416.5,405.5Z';
    let s = '<ellipse cx="410" cy="410" rx="22" ry="5.6" fill="#fffaf3" stroke="#b9a48f" stroke-width="1.2"/>';
    s += '<ellipse cx="410" cy="409.4" rx="19" ry="4.2" fill="none" stroke="#c9a04a" stroke-width="1.3"/>';
    s += '<path d="' + teaD + '" fill="' + g + '"/>';
    s += '<ellipse cx="410" cy="372.6" rx="9" ry="1.4" fill="#e48a3a"/>';
    s += '<path d="' + glass + '" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".9" stroke-width="1.3" stroke-linejoin="round"/>';
    s += '<path d="M403.6,373 C404.6,378 406,382 406.4,386" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>';
    s += '<path d="M408,362 q-4,-5 0,-10 q4,-5 0,-10 M414,363 q-3,-4 0,-8" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>';
    return s;
  }
  function extraArms(ctx) {
    // resimde sol: telefon tutan kol; sağ: çay bardağı tutan kol. Kökleri gövdenin arkasında kalır.
    let s = leg([204, 452], [76, 494], [86, 384], -6, -10, -1);
    s += phone();
    s += claws(['M86,380 C80,375 77,368 78,361.5', 'M87,380 C92,375 94,366 94.5,358.5']);
    s += leg([296, 452], [424, 494], [411, 424], -6, 8, 1);
    s += tea(ctx);
    s += claws(['M411,420 C405,418 401,416 399,412', 'M411,420 C417,418 421,416 423,412']);
    return '<g class="bug-arms">' + s + '</g>';
  }

  // ---------- antenler ----------
  // kübik eğri boyunca uca doğru incelen şerit; aradaki çizgiler boğumları gösterir
  function strip(p0, c1, c2, p3, w0, w1, steps) {
    const c = curve(p0, c1, c2, p3), Lp = [], Rp = [], ticks = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, w = (w0 + (w1 - w0) * t) / 2, a = at(c, t, w), b = at(c, t, -w);
      Lp.push(a); Rp.push(b);
      if (i && i < steps && i % 2 === 0) ticks.push('M' + f(a[0]) + ',' + f(a[1]) + ' L' + f(b[0]) + ',' + f(b[1]));
    }
    return { d: pathOf(Lp.concat(Rp.reverse())) + 'Z', ticks: ticks.join(' ') };
  }
  function antennae(anim) {
    const one = (x0, k, dur, begin) => { // k: -1 sol, 1 sağ
      const a = strip([x0, 86], [x0 + k * 3, 58], [x0 + k * 22, 35], [x0 + k * 78, 27], 3.6, 1.5, 24);
      const tip = [x0 + k * 78, 27];
      let s = '<path d="' + a.d + '" fill="#3b1c0b"/>';
      s += '<path d="' + a.ticks + '" stroke="#9a6038" stroke-width="1" opacity=".7"/>';
      s += '<path d="M' + f(tip[0]) + ',' + f(tip[1]) + ' q' + f(k * 6) + ',-1 ' + f(k * 9) + ',4" fill="none" stroke="#3b1c0b" stroke-width="1.6" stroke-linecap="round"/>';
      s += '<ellipse cx="' + x0 + '" cy="87" rx="4.2" ry="3" fill="#3b1c0b"/>';
      if (anim) s = '<g><animateTransform attributeName="transform" type="rotate" values="0 ' + x0 + ' 86;' + (k * -4) + ' ' + x0 + ' 86;0 ' + x0 + ' 86;' + (k * 3) + ' ' + x0 + ' 86;0 ' + x0 + ' 86" dur="' + dur + '" begin="' + begin + '" repeatCount="indefinite"/>' + s + '</g>';
      return s;
    };
    return '<g class="bug-antennae">' + one(241, -1, '3.4s', '0s') + one(259, 1, '3s', '-.8s') + '</g>';
  }
  // fotoğraftaki gibi pembe fiyonk (şapka takılıyken çizilmez)
  function bow() { return '<g class="bug-bow">' + D.H.bow(288, 92, 1.15, '#f48fb1', '#c2537e') + '</g>'; }

  D.BUG = { wings, extraArms, antennae, bow };
})();
