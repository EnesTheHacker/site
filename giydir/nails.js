/* Mina Giydirmece — tırnaklar: oje renkleri, desenler, tırnak şekilleri;
   bebeğin elindeki küçük tırnaklar ve tırnak sekmesindeki büyük el. */
(function () {
  'use strict';
  const D = window.DOLL;
  const { f, tone, lum, SKIN } = D;
  const hx = (c) => c.replace('#', '');

  // ---------- oje renkleri (desen rengi de bunlardan seçilir) ----------
  const NAILS = {
    bordo: { name: 'Bordo', c: '#7b1d2c' },
    kirmizi: { name: 'Kırmızı', c: '#d11a2a' },
    fusya: { name: 'Fuşya', c: '#e0218a' },
    pembe: { name: 'Pembe', c: '#f27ea9' },
    pudra: { name: 'Pudra', c: '#f6c6d2' },
    nude: { name: 'Nude', c: '#dfa596' },
    beyaz: { name: 'Beyaz', c: '#fbf8f5' },
    mercan: { name: 'Mercan', c: '#ff7f66' },
    sari: { name: 'Sarı', c: '#ffd75e' },
    mint: { name: 'Mint', c: '#8fdcc0' },
    mavi: { name: 'Mavi', c: '#5aa6f0' },
    lacivert: { name: 'Lacivert', c: '#27356a' },
    lila: { name: 'Lila', c: '#b48be8' },
    mor: { name: 'Mor', c: '#6e3fa8' },
    siyah: { name: 'Siyah', c: '#1d1a1d' },
    altin: { name: 'Altın', c: '#d9b45a', metal: true },
    gumus: { name: 'Gümüş', c: '#c3c8d0', metal: true },
  };

  // ---------- tırnak şekilleri ----------
  // Tırnağın kendi koordinatları: yarı genişlik 10, kök (y=0) → uç (y=L)
  const SHAPES = {
    oval: { name: 'Oval', L: 30, d: 'M-9,1 C-10,8 -10,18 -9.2,22 C-7.8,28 -4.2,30.6 0,30.6 C4.2,30.6 7.8,28 9.2,22 C10,18 10,8 9,1 C6,-1.6 -6,-1.6 -9,1Z' },
    kisa: { name: 'Kısa', L: 22, d: 'M-9,1 C-10,7 -10,13 -9.6,16.5 C-9,21 -5.5,22.6 0,22.6 C5.5,22.6 9,21 9.6,16.5 C10,13 10,7 9,1 C6,-1.6 -6,-1.6 -9,1Z' },
    kare: { name: 'Kare', L: 30, d: 'M-9,1 L-9.7,27.2 C-9.7,29.6 -8.7,30.5 -6.6,30.5 L6.6,30.5 C8.7,30.5 9.7,29.6 9.7,27.2 L9,1 C6,-1.6 -6,-1.6 -9,1Z' },
    badem: { name: 'Badem', L: 38, d: 'M-9,1 C-10,10 -9.4,21 -6.8,28.5 C-4.8,34 -2.2,38.2 0,38.4 C2.2,38.2 4.8,34 6.8,28.5 C9.4,21 10,10 9,1 C6,-1.6 -6,-1.6 -9,1Z' },
    sivri: { name: 'Sivri', L: 48, d: 'M-9,1 C-10,12 -8.4,25 -5,36 C-3,42.5 -1.2,47.6 0,48.6 C1.2,47.6 3,42.5 5,36 C8.4,25 10,12 9,1 C6,-1.6 -6,-1.6 -9,1Z' },
  };

  // ---------- desenler ----------
  const heartP = (s) => 'M0,' + f(s * 0.9) + ' C' + f(-s * 1.6) + ',' + f(-s * 0.2) + ' ' + f(-s * 0.6) + ',' + f(-s * 1.3) + ' 0,' + f(-s * 0.35) + ' C' + f(s * 0.6) + ',' + f(-s * 1.3) + ' ' + f(s * 1.6) + ',' + f(-s * 0.2) + ' 0,' + f(s * 0.9) + 'Z';
  const starP = (r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + f(Math.cos(a) * q) + ',' + f(Math.sin(a) * q); } return d + 'Z'; };
  // yöne duyarlı süs: büyük elde tırnak ters durduğu için süs de çevrilir
  const at = (o, x, y, inner) => '<g transform="translate(' + f(x) + ',' + f(y) + ')' + (o.flip ? ' rotate(180)' : '') + '">' + inner + '</g>';
  function rnd(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

  const ART = {
    duz: { name: 'Düz', draw: () => '' },
    fransiz: {
      name: 'Fransız', accent: true,
      draw: (o) => { const t = o.L - Math.min(9, o.L * 0.3); return '<path d="M-11,' + f(t - 4) + ' Q0,' + f(t + 6) + ' 11,' + f(t - 4) + ' L11,' + f(o.L + 2) + ' L-11,' + f(o.L + 2) + 'Z" fill="' + o.f2 + '"/>'; },
    },
    ombre: {
      name: 'Ombre', accent: true,
      fill: (o) => o.ctx.def('nOm' + hx(o.c) + hx(o.c2), '<linearGradient id="$ID" x1="0" y1="0" x2="0" y2="1"><stop offset=".12" stop-color="' + o.c + '"/><stop offset=".95" stop-color="' + o.c2 + '"/></linearGradient>'),
      draw: () => '',
    },
    simli: {
      name: 'Simli', accent: true,
      draw: (o) => {
        const r = rnd(7), n = o.big ? 30 : 6;
        let s = '';
        for (let i = 0; i < n; i++) {
          const x = -9 + r() * 18, y = 1 + r() * (o.L - 1), q = (o.big ? 0.6 : 1.2) + r() * (o.big ? 1.1 : 0.9);
          s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(q) + '" fill="' + (i % 4 === 3 ? '#ffffff' : o.f2) + '"/>';
        }
        return s;
      },
    },
    puantiye: {
      name: 'Puantiye', accent: true,
      draw: (o) => {
        let s = '';
        for (let y = 4, row = 0; y < o.L + 3; y += 6.2, row++) for (let x = row % 2 ? -10.5 : -7; x <= 11; x += 7) s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="2.2" fill="' + o.f2 + '"/>';
        return s;
      },
    },
    kalp: { name: 'Kalpli', accent: true, draw: (o) => at(o, 0, Math.min(o.L * 0.56, 18), '<path d="' + heartP(4.4) + '" fill="' + o.f2 + '"/>') },
    yildiz: {
      name: 'Yıldızlı', accent: true,
      draw: (o) => { const y = Math.min(o.L * 0.5, 16); return at(o, 0.5, y, '<path d="' + starP(5.6) + '" fill="' + o.f2 + '"/>') + at(o, -5, y + 9, '<path d="' + starP(2.3) + '" fill="' + o.f2 + '"/>') + at(o, 5.5, y - 8, '<circle r="1.2" fill="' + o.f2 + '"/>'); },
    },
    cicek: {
      name: 'Çiçekli', accent: true,
      draw: (o) => {
        let p = '';
        for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180 - Math.PI / 2; p += '<circle cx="' + f(Math.cos(a) * 3.3) + '" cy="' + f(Math.sin(a) * 3.3) + '" r="2.5" fill="' + o.f2 + '"/>'; }
        return at(o, 0, Math.min(o.L * 0.52, 16), p + '<circle r="1.9" fill="#ffd75e"/>') + at(o, -5.5, Math.min(o.L * 0.52, 16) + 9, '<circle r="1.1" fill="' + o.f2 + '"/>');
      },
    },
    cizgili: {
      name: 'Çizgili', accent: true,
      draw: (o) => { let d = ''; for (let y = -12; y < o.L + 10; y += 7) d += 'M-12,' + y + ' L12,' + (y + 9) + ' '; return '<path d="' + d + '" stroke="' + o.c2 + '" stroke-width="2.4" fill="none"/>'; },
    },
    tas: {
      name: 'Taşlı', accent: true,
      draw: (o) => {
        const k = o.flip ? 1 : -1; // parıltı hep üst solda kalsın
        const gem = (x, y, q) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(q) + '" fill="' + o.f2 + '" stroke="' + tone(o.c2, -0.3) + '" stroke-width=".5"/><circle cx="' + f(x + k * q * 0.32) + '" cy="' + f(y + k * q * 0.32) + '" r="' + f(q * 0.36) + '" fill="#fff" opacity=".95"/>';
        return gem(0, 6.4, 3.2) + gem(-5.4, 5.4, 2) + gem(5.4, 5.4, 2) + gem(0, 12.2, 1.8);
      },
    },
    ay: { name: 'Yarım ay', accent: true, draw: (o) => '<ellipse cx="0" cy="-1" rx="8.4" ry="8.4" fill="' + o.f2 + '"/>' },
    leopar: {
      name: 'Leopar', accent: true,
      draw: (o) => {
        const spot = (x, y, q, a) => '<path transform="translate(' + f(x) + ',' + f(y) + ') rotate(' + a + ')" d="M' + f(-q) + ',0 C' + f(-q) + ',' + f(-q * 0.9) + ' ' + f(q) + ',' + f(-q * 0.9) + ' ' + f(q) + ',0 C' + f(q) + ',' + f(q * 0.8) + ' ' + f(-q) + ',' + f(q * 0.8) + ' ' + f(-q) + ',0Z" fill="' + o.f2 + '" stroke="#2a1a12" stroke-width="1.3" stroke-dasharray="' + f(q * 1.6) + ' ' + f(q * 0.9) + '"/>';
        return spot(-4, 6, 2.6, 20) + spot(4.5, 13, 2.8, -15) + spot(-3.5, 21, 2.5, 35) + spot(5, 27, 2.3, 10) + spot(-5, 33, 2.4, -20) + spot(3, 40, 2.2, 0);
      },
    },
    mermer: {
      name: 'Mermer', accent: true,
      draw: (o) => {
        const L = o.L, st = '" stroke="' + o.c2 + '" fill="none" stroke-linecap="round"';
        return '<path d="M-11,' + f(L * 0.12) + ' C-4,' + f(L * 0.3) + ' -6,' + f(L * 0.48) + ' 2,' + f(L * 0.6) + ' S6,' + f(L * 0.88) + ' 11,' + f(L * 1.02) + st + ' stroke-width="2.6" opacity=".85"/>' +
          '<path d="M11,' + f(L * 0.06) + ' C4,' + f(L * 0.2) + ' 7,' + f(L * 0.36) + ' 1,' + f(L * 0.5) + st + ' stroke-width="1.3" opacity=".75"/>' +
          '<path d="M-11,' + f(L * 0.62) + ' C-6,' + f(L * 0.7) + ' -3,' + f(L * 0.82) + ' -6,' + f(L * 1.02) + st + ' stroke-width="1.1" opacity=".7"/>';
      },
    },
  };

  function metal(ctx, c) {
    return ctx.def('nMt' + hx(c), '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="' + tone(c, -0.22) + '"/><stop offset=".3" stop-color="' + tone(c, 0.24) + '"/><stop offset=".5" stop-color="' + c + '"/><stop offset=".68" stop-color="' + tone(c, 0.3) + '"/><stop offset="1" stop-color="' + tone(c, -0.26) + '"/></linearGradient>');
  }

  // Görünümden tırnak bilgisi
  const spec = (look) => ({ c: look.nail, c2: look.nail2, art: look.nailArt, shape: look.nailShape });

  // Tek tırnak, kendi koordinatlarında (kök 0,0; uç +y)
  function nail(ctx, sp, big, flip) {
    const col = NAILS[sp.c] || NAILS.bordo, col2 = NAILS[sp.c2] || NAILS.beyaz;
    const sh = SHAPES[sp.shape] || SHAPES.oval, art = ART[sp.art] || ART.duz;
    const o = { ctx, c: col.c, c2: col2.c, f2: col2.metal ? metal(ctx, col2.c) : col2.c, L: sh.L, big, flip };
    const fill = art.fill ? art.fill(o) : col.metal ? metal(ctx, col.c) : col.c;
    let s = '<path d="' + sh.d + '" fill="' + fill + '"/>';
    const over = art.draw(o);
    if (over) s += '<g clip-path="' + ctx.def('nclip' + (SHAPES[sp.shape] ? sp.shape : 'oval'), '<clipPath id="$ID"><path d="' + sh.d + '"/></clipPath>') + '">' + over + '</g>';
    // cila parlaklığı ve kenar
    s += '<path d="M-5.6,' + f(sh.L * 0.14) + ' C-6.8,' + f(sh.L * 0.32) + ' -6.6,' + f(sh.L * 0.52) + ' -5.2,' + f(sh.L * 0.7) + '" stroke="#fff" stroke-width="' + (big ? 2.2 : 2.8) + '" stroke-linecap="round" fill="none" opacity=".5"/>';
    if (big) s += '<circle cx="4.6" cy="' + f(sh.L * 0.2) + '" r="1.3" fill="#fff" opacity=".55"/>';
    s += '<path d="' + sh.d + '" fill="none" stroke="' + tone(col.c, lum(col.c) > 0.7 ? -0.3 : -0.42) + '" stroke-width="' + (big ? 0.9 : 1.6) + '" opacity=".6"/>';
    return s;
  }

  // ---------- bebeğin elindeki tırnaklar (sol el; sağ el bunun aynası) ----------
  // ilk görüntüdeki oje elipsleri: merkez, açı, yarı boy
  const SMALL = [[130.5, 626.5, 28, 3.6], [137.5, 632.5, 12, 3.6], [144.5, 632.5, -8, 3.6], [150, 626, -24, 3.4]];
  function small(ctx, sp) {
    let s = '<g class="nails">';
    for (const [cx, cy, a, ry] of SMALL) {
      // oval tırnak parmak ucunun biraz içinde biter; uzun şekiller uçtan taşar
      const r = a * Math.PI / 180, sc = 0.86 * (2 * ry) / 30;
      const bx = cx + Math.sin(r) * ry * 0.92, by = cy - Math.cos(r) * ry * 0.92; // tırnak kökü
      s += '<g transform="translate(' + f(bx) + ',' + f(by) + ') rotate(' + a + ') scale(' + sc.toFixed(3) + ')">' + nail(ctx, sp, false, false) + '</g>';
    }
    return s + '</g>';
  }

  // ---------- büyük el (tırnak sekmesi açıkken) ----------
  // parmaklar: kök x, kök y, açı, boy, en
  const FINGERS = [[80, 132, -8, 80, 19], [101, 126, -1.5, 90, 20], [122, 129, 5, 84, 19], [141, 138, 12, 66, 16.5]];
  const THUMB = [76, 184, -38, 62, 20];
  function finger(ctx, sp, skin, [bx, by, a, len, w]) {
    const r = w / 2;
    let g = '<path d="M' + f(-r) + ',6 L' + f(-r) + ',' + f(-len + r) + ' A' + f(r) + ',' + f(r) + ' 0 0 1 ' + f(r) + ',' + f(-len + r) + ' L' + f(r) + ',6Z" fill="' + skin + '" stroke="' + SKIN.line + '" stroke-width="1.5" stroke-linejoin="round"/>';
    g += '<path d="M' + f(-r * 0.5) + ',' + f(-len * 0.4) + ' q' + f(r * 0.5) + ',2.4 ' + f(r) + ',0" stroke="' + SKIN.line + '" stroke-width="1" fill="none" stroke-linecap="round" opacity=".4"/>';
    const sc = (w * 0.36) / 10, cut = len - 30 * sc * 0.92;
    g += '<g transform="translate(0,' + f(-cut) + ') rotate(180) scale(' + sc.toFixed(3) + ')">' + nail(ctx, sp, true, true) + '</g>';
    return '<g transform="translate(' + bx + ',' + by + ') rotate(' + a + ')">' + g + '</g>';
  }
  function hand(sp, prefix) {
    const ctx = D.Ctx(prefix || 'nh');
    const skin = ctx.def('hs', '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + SKIN.shade + '"/><stop offset=".32" stop-color="' + SKIN.base + '"/><stop offset=".74" stop-color="' + SKIN.base + '"/><stop offset="1" stop-color="' + SKIN.shade + '"/></linearGradient>');
    const back = ctx.def('hb', '<radialGradient id="$ID" cx=".5" cy=".3" r=".8"><stop offset=".55" stop-color="' + SKIN.base + '"/><stop offset="1" stop-color="' + SKIN.shade + '"/></radialGradient>');
    // bilek tarafı saydamlaşarak kaybolur: arka plan ne olursa olsun uyar
    const fadeG = ctx.def('hf', '<linearGradient id="$ID" gradientUnits="userSpaceOnUse" x1="0" y1="168" x2="0" y2="212"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>');
    const fade = ctx.def('hfm', '<mask id="$ID" maskUnits="userSpaceOnUse" x="0" y="0" width="220" height="260"><rect width="220" height="260" fill="' + fadeG + '"/></mask>');
    const top = 'M66,150 C64,134 72,124 84,122 C94,118 108,116 120,119 C132,120 148,126 156,138';
    const palm = top + ' C160,160 154,196 148,238 L74,238 C70,206 66,176 66,150Z';
    // elin üst kenar çizgisi parmakların altında kalır: yalnız parmak aralarında görünür
    let s = '<path d="' + top + '" fill="none" stroke="' + SKIN.line + '" stroke-width="3" stroke-linecap="round"/>';
    s += finger(ctx, sp, skin, THUMB);
    for (const fg of FINGERS) s += finger(ctx, sp, skin, fg);
    // elin üstü: parmak köklerini örter
    s += '<path d="' + palm + '" fill="' + back + '"/>';
    // yan çizgi başparmağın kökünde kesilir, başparmak ele kaynaşır
    const [tx, ty, ta, tl, tw] = THUMB, tr = tw / 2;
    const tm = ctx.def('hm', '<mask id="$ID" maskUnits="userSpaceOnUse" x="0" y="0" width="220" height="260"><rect width="220" height="260" fill="#fff"/><path transform="translate(' + tx + ',' + ty + ') rotate(' + ta + ')" d="M' + -tr + ',6 L' + -tr + ',' + (tr - tl) + ' A' + tr + ',' + tr + ' 0 0 1 ' + tr + ',' + (tr - tl) + ' L' + tr + ',6Z" fill="#000"/></mask>');
    s += '<path d="M66,150 C66,176 70,206 74,238 M156,138 C160,160 154,196 148,238" fill="none" stroke="' + SKIN.line + '" stroke-width="1.5" stroke-linecap="round" mask="' + tm + '"/>';
    s += '<g fill="none" stroke="' + SKIN.line + '" stroke-width="1.1" stroke-linecap="round" opacity=".35"><path d="M74,137 q6,-3 12,0"/><path d="M95,131 q6,-3 12,0"/><path d="M116,134 q6,-3 12,0"/><path d="M136,142 q5,-2.5 10,0.5"/></g>';
    return { defs: ctx.defs(), body: '<g mask="' + fade + '">' + s + '</g>', viewBox: '18 14 154 200' };
  }

  // ---------- küçük resim: üç parmak ucu ----------
  function thumb(sp, prefix) {
    const ctx = D.Ctx(prefix || 'nt');
    const skin = ctx.def('ts', '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + SKIN.shade + '"/><stop offset=".35" stop-color="' + SKIN.base + '"/><stop offset=".72" stop-color="' + SKIN.base + '"/><stop offset="1" stop-color="' + SKIN.shade + '"/></linearGradient>');
    let s = '';
    for (const fg of [[15, 72, -7, 52, 14], [31, 70, 0, 56, 15], [47, 72, 7, 52, 14]]) s += finger(ctx, sp, skin, fg);
    return { defs: ctx.defs(), body: s, viewBox: '0 0 62 62' };
  }

  Object.assign(D, { NAILS, NAIL_ART: ART, NAIL_SHAPES: SHAPES, nailSpec: spec, nailsSmall: small, nailHand: hand, nailThumb: thumb });
})();
