/* Mina Giydirmece — kıyafetler. Her parça: { id, name, c (varsayılan renk), parts(ctx, c) → katmanlar }.
   Katmanlar: behind (her şeyin arkası), back (saçın önü, vücudun arkası), main (kendi yeri), sleeves (kolların üstü), front (en üst). */
(function () {
  'use strict';
  const D = window.DOLL, W = window.WARD;
  const { sp, sym, flipX, tone, mix, lum, lineOf, B, mx, f } = D;
  const { P, both, paint, strokeP, torso, sleeve, skirt, pants, pantsEdge, dressPts, jacketPanel, range, smooth, shY } = W;

  const ITEMS = { top: [], bottom: [], dress: [], jacket: [], shoes: [] };
  const add = (cat, item) => { item.cat = cat; ITEMS[cat].push(item); };

  // ---------- küçük detaylar ----------
  function scallops(a, b, n, depth, fill, line) {
    let d = 'M' + f(a[0]) + ',' + f(a[1]);
    for (let i = 1; i <= n; i++) {
      const x = a[0] + (b[0] - a[0]) * (i / n), y = a[1] + (b[1] - a[1]) * (i / n);
      const px = a[0] + (b[0] - a[0]) * ((i - 0.5) / n), py = a[1] + (b[1] - a[1]) * ((i - 0.5) / n);
      d += 'Q' + f(px) + ',' + f(py + depth * 2) + ' ' + f(x) + ',' + f(y);
    }
    d += 'Z';
    return '<path d="' + d + '" fill="' + fill + '" stroke="' + line + '" stroke-width="1.4" stroke-linejoin="round"/>';
  }
  const btn = (x, y, r, c, line) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + r + '" fill="' + c + '" stroke="' + line + '" stroke-width="1"/><circle cx="' + f(x - r * 0.3) + '" cy="' + f(y - r * 0.3) + '" r="' + f(r * 0.35) + '" fill="#fff" opacity=".6"/>';
  const stitch = (d, col, w) => '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (w || 1.1) + '" stroke-dasharray="3 2.4" stroke-linecap="round"/>';
  // kalçayı izleyen kemer bandı: y'den y+h'ye
  function band(y, h, e, c, o = {}) {
    const x1 = B.sideX(y) - e * 0.6, x2 = B.sideX(y + h) - e;
    const d = 'M' + f(x1) + ',' + f(y) + 'Q250,' + f(y + (o.curve || 4)) + ' ' + f(mx(x1)) + ',' + f(y) + 'L' + f(mx(x2)) + ',' + f(y + h) + 'Q250,' + f(y + h + (o.curve || 4)) + ' ' + f(x2) + ',' + f(y + h) + 'Z';
    return paint(o.ctx, d, c, { flat: true, line: o.line, pattern: o.pattern, c2: o.c2 });
  }
  function bow(x, y, s, c, line) {
    const L = 'M' + x + ',' + y + ' C' + (x - 6 * s) + ',' + (y - 9 * s) + ' ' + (x - 16 * s) + ',' + (y - 7 * s) + ' ' + (x - 15 * s) + ',' + y + ' C' + (x - 16 * s) + ',' + (y + 7 * s) + ' ' + (x - 6 * s) + ',' + (y + 9 * s) + ' ' + x + ',' + y + 'Z';
    const tails = 'M' + (x - 2 * s) + ',' + (y + 2 * s) + ' L' + (x - 7 * s) + ',' + (y + 15 * s) + ' L' + (x - 3 * s) + ',' + (y + 13 * s) + ' L' + (x) + ',' + (y + 16 * s) + ' L' + (x + 2 * s) + ',' + (y + 2 * s) + 'Z';
    const tails2 = 'M' + (x + 2 * s) + ',' + (y + 2 * s) + ' L' + (x + 7 * s) + ',' + (y + 15 * s) + ' L' + (x + 3 * s) + ',' + (y + 13 * s) + ' L' + (x) + ',' + (y + 16 * s) + 'Z';
    const st = '" fill="' + c + '" stroke="' + line + '" stroke-width="1.2" stroke-linejoin="round"/>';
    return '<path d="' + tails + st + '<path d="' + tails2 + st + '<path d="' + L + st + '<g transform="matrix(-1 0 0 1 ' + 2 * x + ' 0)"><path d="' + L + st + '</g><ellipse cx="' + x + '" cy="' + y + '" rx="' + 3.6 * s + '" ry="' + 4.2 * s + '" fill="' + tone(c, -0.05) + '" stroke="' + line + '" stroke-width="1.2"/>';
  }
  function heart(x, y, s, fill, line) {
    return '<path d="M' + x + ',' + (y + s * 0.95) + ' C' + (x - s * 1.7) + ',' + (y - s * 0.15) + ' ' + (x - s * 0.75) + ',' + (y - s * 1.35) + ' ' + x + ',' + (y - s * 0.4) + ' C' + (x + s * 0.75) + ',' + (y - s * 1.35) + ' ' + (x + s * 1.7) + ',' + (y - s * 0.15) + ' ' + x + ',' + (y + s * 0.95) + 'Z" fill="' + fill + '"' + (line ? ' stroke="' + line + '" stroke-width="1.2"' : '') + '/>';
  }
  // kolun ucundaki manşet şeridi
  function cuff(sl, h, c, line, pattern) {
    const a = sl.endOut, b = sl.endIn;
    const d = 'M' + f(a[0]) + ',' + f(a[1] - h) + 'L' + f(b[0]) + ',' + f(b[1] - h) + 'L' + f(b[0]) + ',' + f(b[1]) + 'L' + f(a[0]) + ',' + f(a[1]) + 'Z';
    return '<path d="' + d + '" fill="' + (pattern || c) + '" stroke="' + line + '" stroke-width="1.4" stroke-linejoin="round"/>';
  }
  const ribs = (x0, x1, y0, y1, n, col) => { let d = ''; for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * (i / n); d += 'M' + f(x) + ',' + f(y0) + 'L' + f(x) + ',' + f(y1); } return strokeP(d, col, 1, 0.45); };
  // kolu oluştur, boya, iki tarafa koy
  function sleeves(ctx, o, c, po, extra) {
    const sl = sleeve(o);
    const one = paint(ctx, sp(sl.pts), c, po || {}) + (extra ? extra(sl) : '');
    return both(one);
  }

  // =================== ÜSTLER ===================
  add('top', {
    id: 'orgu', name: 'Örgü bluz', c: '#fbf8f3',
    parts(ctx, c) {
      const line = lineOf(c);
      let main = paint(ctx, P(torso({ neck: 'scoop', depth: 334, sleeves: true, hem: 536, e: 4.5, flare: 5, hemCurve: 3 })), c, { pattern: 'pointelle' });
      main += strokeP('M219,309 C222,322 233,331 250,333.5 C267,331 278,322 281,309', line, 1.2, 0.55);
      main += strokeP('M' + f(B.sideX(526) - 8) + ',526 Q250,532 ' + f(mx(B.sideX(526) - 8)) + ',526', line, 1.1, 0.4);
      const sl = sleeves(ctx, { end: 386, e: 4.5 }, c, { pattern: 'pointelle' }, (s) => scallops(s.endOut, s.endIn, 4, 3.2, c, line));
      return { main, sleeves: sl };
    },
  });
  add('top', {
    id: 'tisort', name: 'Tişört', c: '#f4c6cf',
    parts(ctx, c) {
      const line = lineOf(c);
      let main = paint(ctx, P(torso({ neck: 'crew', sleeves: true, hem: 548, e: 5.5, flare: 4, hemCurve: 2 })), c);
      main += strokeP('M226,306 C232,314 242,317.5 250,317.5 C258,317.5 268,314 274,306', line, 1.3, 0.7);
      main += heart(250, 404, 13, W.contrast(c) === '#ffffff' ? '#ffffff' : '#e8336e', null);
      main += heart(250, 404, 7, lum(c) > 0.62 ? '#fff' : tone(c, -0.1), null);
      const sl = sleeves(ctx, { end: 390, e: 5 }, c, {}, (s) => strokeP('M' + f(s.endOut[0] + 1) + ',' + f(s.endOut[1] - 6) + 'L' + f(s.endIn[0] - 1) + ',' + f(s.endIn[1] - 6), line, 1.1, 0.6));
      return { main, sleeves: sl };
    },
  });
  add('top', {
    id: 'firfir', name: 'Fırfırlı bluz', c: '#ffffff',
    parts(ctx, c) {
      const line = lineOf(c);
      const main = paint(ctx, P(torso({ off: 340, hem: 522, e: 3, flare: 9, hemCurve: 3 })), c);
      let sl = sleeves(ctx, { off: 342, end: 404, puff: 9, e: 3 }, c, {}, (s) => cuff(s, 6, tone(c, -0.03), line));
      // omuzların üstünden geçen fırfır
      let d = 'M146,336';
      const xs = range(146, 354, 13);
      for (let i = 1; i < xs.length; i++) d += 'Q' + f((xs[i - 1] + xs[i]) / 2) + ',' + (i % 2 ? 364 : 358) + ' ' + f(xs[i]) + ',' + (i % 2 ? 348 : 346);
      d += 'L354,330 Q250,338 146,330Z';
      sl += paint(ctx, d, c, { flat: true });
      let d2 = 'M148,333';
      for (let i = 1; i < xs.length; i++) d2 += 'Q' + f((xs[i - 1] + xs[i]) / 2 + 6) + ',' + (i % 2 ? 350 : 346) + ' ' + f(xs[i] + 3) + ',' + (i % 2 ? 340 : 339);
      d2 += 'L352,328 Q250,334 148,328Z';
      sl += paint(ctx, d2, tone(c, 0.02), { flat: true });
      sl += strokeP('M150,334 Q250,342 350,334', line, 1, 0.5);
      return { main, sleeves: sl };
    },
  });
  add('top', {
    id: 'gomlek', name: 'Gömlek', c: '#a9d4f5',
    parts(ctx, c) {
      const line = lineOf(c);
      let main = paint(ctx, P(torso({ neck: 'v', depth: 338, sleeves: true, hem: 560, e: 5.5, flare: 6, hemCurve: 7 })), c);
      main += strokeP('M245,340 L245,566 M255,340 L255,566', line, 1, 0.45);
      for (const y of [362, 404, 446, 488, 530]) main += btn(250, y, 3, tone(c, 0.12), line);
      // yaka: boynun arkasından dolanan bant + göğse yatan iki yaprak
      const back = '<path d="M222,302 C223,288 235,280 250,280 C265,280 277,288 278,302 L270,302 C268,294 260,289 250,289 C240,289 232,294 230,302Z" fill="' + tone(c, -0.1) + '" stroke="' + line + '" stroke-width="1.3"/>';
      const leaf = '<path d="M229,293 C222,300 214,307 207,313 C214,322 224,332 233,341 C236,332 238,326 241,321 C235,313 230,304 229,293Z" fill="' + c + '" stroke="' + line + '" stroke-width="1.5" stroke-linejoin="round"/>';
      main += leaf + flipX(leaf);
      const sl = sleeves(ctx, { end: 548, e: 4.5 }, c, {}, (s) => cuff(s, 12, c, line) + btn((s.endIn[0] + s.endOut[0]) / 2 + 5, s.endIn[1] - 6, 2, tone(c, 0.12), line) + strokeP('M' + f(s.endOut[0] + 3) + ',470 q5,10 0,24', line, 1, 0.35));
      return { back, main, sleeves: sl };
    },
  });
  add('top', {
    id: 'kazak', name: 'Balıkçı kazak', c: '#d8b894',
    parts(ctx, c) {
      const line = lineOf(c);
      let main = paint(ctx, P(torso({ neck: 'high', sleeves: true, hem: 562, e: 7, flare: 2, hemCurve: 2 })), c, { pattern: 'knit' });
      // yaka
      const neck = 'M226,272 C236,279 264,279 274,272 L276,302 C264,310 236,310 224,302Z';
      main += paint(ctx, neck, c, { flat: true });
      main += ribs(226, 274, 280, 305, 10, line);
      main += strokeP('M225,286 C236,293 264,293 275,286', line, 1.3, 0.7);
      // etek ucu lastiği
      const hx = B.sideX(540) - 7.5;
      main += '<path d="M' + f(hx) + ',540 Q250,546 ' + f(mx(hx)) + ',540" fill="none" stroke="' + line + '" stroke-width="1.3" opacity=".7"/>' + ribs(hx, mx(hx), 545, 563, 22, line);
      const sl = sleeves(ctx, { end: 556, e: 5.5 }, c, { pattern: 'knit' }, (s) => cuff(s, 14, c, line) + ribs(s.endOut[0], s.endIn[0], s.endOut[1] - 12, s.endOut[1], 5, line));
      return { main, sleeves: sl };
    },
  });
  add('top', {
    id: 'cizgili', name: 'Çizgili', c: '#26345f',
    parts(ctx, c) {
      const base = '#fbf8f3', line = lineOf(c);
      let main = paint(ctx, P(torso({ neck: 'boat', sleeves: true, hem: 546, e: 5, flare: 3, hemCurve: 2 })), base, { pattern: 'stripes', c2: c, line });
      main += strokeP('M206,314 Q250,322 294,314', line, 1.2, 0.5);
      const sl = sleeves(ctx, { end: 520, e: 4 }, base, { pattern: 'stripes', c2: c, line });
      return { main, sleeves: sl };
    },
  });
  add('top', {
    id: 'puantiye', name: 'Puantiyeli bluz', c: '#d7263d',
    parts(ctx, c) {
      const line = lineOf(c);
      let main = paint(ctx, P(torso({ neck: 'square', depth: 336, sleeves: true, hem: 524, e: 4, flare: 10, flareFrom: 476, hemCurve: 3 })), c, { pattern: 'dots' });
      main += bow(250, 338, 0.85, c, line);
      main += strokeP('M' + f(B.sideX(476) - 4) + ',476 Q250,482 ' + f(mx(B.sideX(476) - 4)) + ',476', line, 1.2, 0.55);
      const sl = sleeves(ctx, { end: 382, puff: 11, e: 3 }, c, { pattern: 'dots' }, (s) => cuff(s, 6, c, line) + strokeP('M' + f(s.endOut[0] + 6) + ',332 q3,22 2,44 M' + f(s.endOut[0] + 14) + ',326 q2,26 0,50', line, 1, 0.35));
      return { main, sleeves: sl };
    },
  });
  add('top', {
    id: 'kapsonlu', name: 'Kapüşonlu', c: '#c7a6ef',
    parts(ctx, c) {
      const line = lineOf(c);
      const back = paint(ctx, 'M204,312 C204,292 214,276 230,270 L270,270 C286,276 296,292 296,312Z', tone(c, -0.08), { flat: true, line });
      let main = paint(ctx, P(torso({ neck: 'crew', sleeves: true, hem: 548, e: 8, flare: 2 })), c);
      main += strokeP('M226,306 C232,314 242,317.5 250,317.5 C258,317.5 268,314 274,306', line, 1.4, 0.7);
      // ip, cep, lastik
      main += strokeP('M243,317 C242,340 244,358 241,378 M257,317 C258,340 256,358 259,378', '#fff', 2.2, 0.95);
      main += '<rect x="239" y="377" width="4.5" height="8" rx="1.5" fill="#d9d9de"/><rect x="257" y="377" width="4.5" height="8" rx="1.5" fill="#d9d9de"/>';
      main += paint(ctx, 'M212,470 L288,470 L300,528 L200,528Z', c, { flat: true });
      main += strokeP('M212,470 C214,490 206,512 200,528 M288,470 C286,490 294,512 300,528', line, 1.1, 0.5);
      const hx = B.sideX(530) - 8.5;
      main += paint(ctx, 'M' + f(hx) + ',532 Q250,538 ' + f(mx(hx)) + ',532 L' + f(mx(hx) - 1) + ',556 Q250,562 ' + f(hx + 1) + ',556Z', c, { flat: true });
      main += ribs(hx, mx(hx), 536, 556, 24, line);
      const sl = sleeves(ctx, { end: 556, e: 6 }, c, {}, (s) => cuff(s, 14, c, line) + ribs(s.endOut[0], s.endIn[0], s.endOut[1] - 12, s.endOut[1], 5, line));
      return { back, main, sleeves: sl };
    },
  });
  add('top', {
    id: 'saten', name: 'Saten bluz', c: '#e9c8d6',
    parts(ctx, c) {
      const line = lineOf(c);
      const d = P(torso({ neck: 'v', depth: 350, strap: 7, hem: 522, e: 4, flare: 8, hemCurve: 3 }));
      let main = paint(ctx, d, c);
      const shine = ctx.def('satin', '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2=".6"><stop offset=".15" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".32"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff" stop-opacity=".22"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/></linearGradient>');
      main += '<path d="' + d + '" fill="' + shine + '"/>';
      // dantel kenar
      main += scallops([224, 306], [250, 350], 6, 1.6, '#fffaf6', tone(c, -0.15)) + scallops([276, 306], [250, 350], 6, 1.6, '#fffaf6', tone(c, -0.15));
      return { main };
    },
  });

  // =================== ALTLAR ===================
  function jeansDetails(ctx, c, o) {
    const line = lineOf(c), st = '#e7a95a';
    let s = band(o.waist, 11, 3, c, { ctx, line, pattern: 'denim' });
    s += '<circle cx="250" cy="' + (o.waist + 5.5) + '" r="3.4" fill="#c9a14a" stroke="#8a6a24" stroke-width="1"/>';
    for (const x of [205, 295]) s += '<rect x="' + (x - 2) + '" y="' + (o.waist - 1) + '" width="4" height="13" rx="1" fill="' + c + '" stroke="' + line + '" stroke-width="1"/>';
    s += stitch('M244,' + (o.waist + 13) + ' L244,556 Q245,566 250,568', st);
    s += strokeP('M250,' + (o.waist + 11) + ' L250,600', line, 1.2, 0.7);
    s += stitch('M213,' + (o.waist + 12) + ' C210,' + (o.waist + 34) + ' 196,' + (o.waist + 44) + ' ' + f(B.sideX(o.waist + 46) - 3) + ',' + (o.waist + 46), st);
    s += stitch('M287,' + (o.waist + 12) + ' C290,' + (o.waist + 34) + ' 304,' + (o.waist + 44) + ' ' + f(mx(B.sideX(o.waist + 46) - 3)) + ',' + (o.waist + 46), st);
    s += stitch('M' + f(B.sideX(o.waist + 12) - 4) + ',' + (o.waist + 12) + ' L' + f(mx(B.sideX(o.waist + 12) - 4)) + ',' + (o.waist + 12), st, 0.9);
    return s;
  }
  add('bottom', {
    id: 'kot', name: 'Kot pantolon', c: '#6f93c8', tuck: 'tall',
    parts(ctx, c) {
      const o = { waist: 474, hem: 978, e: 3.5, wide: 8, wideFrom: 700 };
      const d = P(pants(o));
      let main = paint(ctx, d, c, { pattern: 'denim' });
      main += '<g opacity=".1" fill="#fff"><ellipse cx="208" cy="752" rx="11" ry="26"/><ellipse cx="292" cy="752" rx="11" ry="26"/><ellipse cx="211" cy="640" rx="12" ry="34"/><ellipse cx="289" cy="640" rx="12" ry="34"/></g>';
      main += jeansDetails(ctx, c, o);
      main += stitch('M' + f(B.legOutX(964) - 9) + ',964 L' + f(B.legInX(964) + 3) + ',964', '#e7a95a') + flipX(stitch('M' + f(B.legOutX(964) - 9) + ',964 L' + f(B.legInX(964) + 3) + ',964', '#e7a95a'));
      return { main };
    },
  });
  // paçada bant (kıvrık paça, lastikli paça): y0'dan y1'e, iki yana pay kadar taşar
  function hemBand(ctx, o, y0, y1, pay, c, po = {}) {
    const [a0, b0] = pantsEdge(o, y0), [a1, b1] = pantsEdge(o, y1);
    const d = 'M' + f(a0 - pay) + ',' + f(y0) + ' L' + f(Math.min(249, b0 + pay)) + ',' + f(y0) + ' L' + f(Math.min(249, b1 + pay)) + ',' + f(y1) + ' Q' + f((a1 + b1) / 2) + ',' + f(y1 + 2.5) + ' ' + f(a1 - pay) + ',' + f(y1) + 'Z';
    return both(paint(ctx, d, c, Object.assign({ flat: true, line: lineOf(c) }, po)));
  }
  // pantolonun dış kenarını izleyen çizgi (yan şerit, dikiş): içeri doğru 'ins' kadar
  function sideLine(o, y0, y1, ins) {
    const pts = range(y0, y1, 26).map((y) => [pantsEdge(o, y)[0] + ins, y]);
    return sp(pts, false);
  }
  add('bottom', {
    id: 'ispanyol', name: 'İspanyol paça', c: '#5a7fb6',
    parts(ctx, c) {
      const o = { waist: 470, hem: 992, e: 2.6, wide: 30, wideFrom: 760, widePow: 1.3, inWide: 0.55 };
      let main = paint(ctx, P(pants(o)), c, { pattern: 'denim' });
      main += '<g opacity=".1" fill="#fff"><ellipse cx="209" cy="652" rx="11" ry="36"/><ellipse cx="291" cy="652" rx="11" ry="36"/><ellipse cx="207" cy="757" rx="8" ry="20"/><ellipse cx="293" cy="757" rx="8" ry="20"/></g>';
      main += jeansDetails(ctx, c, o);
      const [a, b] = pantsEdge(o, 980);
      main += both(stitch('M' + f(a + 3) + ',980 Q' + f((a + b) / 2) + ',982 ' + f(b - 3) + ',980', '#e7a95a'));
      return { main };
    },
  });
  add('bottom', {
    id: 'mom', name: 'Yırtık mom jean', c: '#9dbfe6',
    parts(ctx, c) {
      const line = lineOf(c);
      const o = { waist: 458, hem: 950, e: 6, wide: -2.5, wideFrom: 760, inWide: 0.4 };
      let main = paint(ctx, P(pants(o)), c, { pattern: 'denim' });
      main += '<g opacity=".15" fill="#fff"><ellipse cx="209" cy="640" rx="13" ry="40"/><ellipse cx="291" cy="640" rx="13" ry="40"/><ellipse cx="208" cy="840" rx="9" ry="34"/><ellipse cx="292" cy="840" rx="9" ry="34"/></g>';
      main += jeansDetails(ctx, c, o);
      // dizlerde yırtık: altından ten görünür, üstünden beyaz iplikler geçer
      const rip = (x, y, w, h, tilt) => {
        const d = 'M' + f(x - w) + ',' + f(y) + ' C' + f(x - w * 0.6) + ',' + f(y - h) + ' ' + f(x + w * 0.5) + ',' + f(y - h * 1.1 + tilt) + ' ' + f(x + w) + ',' + f(y + tilt) + ' C' + f(x + w * 0.5) + ',' + f(y + h + tilt) + ' ' + f(x - w * 0.5) + ',' + f(y + h) + ' ' + f(x - w) + ',' + f(y) + 'Z';
        let r = '<path d="' + d + '" fill="' + D.SKIN.base + '" stroke="#f4f7fb" stroke-width="1.6" stroke-linejoin="round"/>';
        r += strokeP('M' + f(x - w + 2) + ',' + f(y - h * 0.35) + ' L' + f(x + w - 2) + ',' + f(y - h * 0.35 + tilt) + ' M' + f(x - w + 1.5) + ',' + f(y + h * 0.3) + ' L' + f(x + w - 1.5) + ',' + f(y + h * 0.3 + tilt), '#fbfdff', 1.1, 0.95);
        r += strokeP('M' + f(x - w * 0.5) + ',' + f(y - h - 1) + ' l-1,-3 M' + f(x + w * 0.2) + ',' + f(y - h - 1.4 + tilt * 0.5) + ' l1,-3 M' + f(x - w * 0.2) + ',' + f(y + h + 1) + ' l-1,3 M' + f(x + w * 0.55) + ',' + f(y + h + 0.6 + tilt) + ' l1,2.6', '#f4f7fb', 1, 0.9);
        return r;
      };
      main += rip(207, 752, 11, 5, 1) + rip(293, 746, 10, 4.5, -1.5) + rip(216, 640, 6, 2.6, 0.5);
      main += hemBand(ctx, o, 928, 950, 2.2, tone(c, 0.07), { pattern: 'denim', line });
      main += both(stitch('M' + f(pantsEdge(o, 932)[0]) + ',932 L' + f(pantsEdge(o, 932)[1]) + ',932', '#e7a95a', 1));
      return { main };
    },
  });
  add('bottom', {
    id: 'kumas', name: 'Kumaş pantolon', c: '#33405f',
    parts(ctx, c) {
      const line = lineOf(c);
      const o = { waist: 460, hem: 984, e: 5, wide: 10, wideFrom: 640, widePow: 0.9, inWide: 0.5 };
      let main = paint(ctx, P(pants(o)), c);
      main += band(460, 14, 5, c, { ctx, line });
      main += '<rect x="244" y="463" width="12" height="7" rx="1.5" fill="' + tone(c, -0.1) + '" stroke="' + line + '" stroke-width=".9"/>';
      main += strokeP('M250,474 L250,560', line, 1.1, 0.6) + strokeP('M244,476 L244,552 Q245,562 250,566', line, 1, 0.45);
      // ütü çizgisi, pens, eğik cep
      main += both(strokeP('M207,500 C205,640 207,820 212,982', tone(c, 0.2), 1.3, 0.55));
      main += both(strokeP('M221,476 q1.5,14 0,28', line, 1, 0.45));
      main += both(strokeP('M' + f(B.sideX(478) - 5) + ',478 C213,488 208,506 ' + f(B.sideX(536) - 5) + ',536', line, 1.1, 0.55));
      return { main };
    },
  });
  add('bottom', {
    id: 'kadife', name: 'Kadife pantolon', c: '#b0643b',
    parts(ctx, c) {
      const line = lineOf(c), rib = tone(c, -0.14);
      const o = { waist: 462, hem: 986, e: 5, wide: 16, wideFrom: 620, widePow: 0.9, inWide: 0.45 };
      let main = paint(ctx, P(pants(o)), c, { pattern: 'vstripes', c2: rib });
      main += band(462, 13, 5, c, { ctx, line, pattern: 'vstripes', c2: rib });
      main += btn(250, 468.5, 3.2, tone(c, -0.18), line);
      main += strokeP('M250,476 L250,560', line, 1.1, 0.6) + strokeP('M244,476 L244,552 Q245,562 250,566', line, 1, 0.45);
      main += both(strokeP('M' + f(B.sideX(478) - 5) + ',478 C214,488 210,502 ' + f(B.sideX(530) - 5) + ',532', line, 1.1, 0.55));
      return { main };
    },
  });
  add('bottom', {
    id: 'kargo', name: 'Kargo pantolon', c: '#7d7a52',
    parts(ctx, c) {
      const line = lineOf(c), dk = tone(c, -0.07);
      const o = { waist: 466, hem: 968, e: 8, wide: -5, wideFrom: 820, inWide: 0.5 };
      let main = paint(ctx, P(pants(o)), c);
      main += band(466, 12, 8, c, { ctx, line });
      for (const x of [206, 294]) main += '<rect x="' + (x - 2) + '" y="464" width="4" height="14" rx="1" fill="' + c + '" stroke="' + line + '" stroke-width="1"/>';
      main += btn(250, 472, 3, dk, line);
      main += strokeP('M250,478 L250,600', line, 1.1, 0.6) + stitch('M244,480 L244,556 Q245,566 250,568', tone(c, 0.25));
      // yan cepler: kapaklı, düğmeli
      const pocket = () => {
        const x0 = pantsEdge(o, 646)[0] + 3, x1 = pantsEdge(o, 718)[0] + 3, r = x0 + 38, r1 = x1 + 37;
        let s = paint(ctx, 'M' + f(x0) + ',648 L' + f(r) + ',648 L' + f(r1) + ',714 Q' + f(r1) + ',720 ' + f(r1 - 6) + ',720 L' + f(x1 + 5) + ',720 Q' + f(x1) + ',720 ' + f(x1) + ',714Z', dk, { flat: true, line });
        s += stitch('M' + f(x0 + 3) + ',662 L' + f(r - 3) + ',662', tone(c, 0.25), 1);
        s += paint(ctx, 'M' + f(x0 - 1.5) + ',640 L' + f(r + 1.5) + ',640 L' + f(r + 1.5) + ',656 Q' + f((x0 + r) / 2) + ',661 ' + f(x0 - 1.5) + ',656Z', c, { flat: true, line });
        s += btn((x0 + r) / 2, 653, 2.6, dk, line);
        s += strokeP('M' + f(x0 + 14) + ',684 L' + f(x0 + 14) + ',714', line, 1, 0.35);
        return s;
      };
      main += both(pocket());
      main += both(strokeP('M199,760 q8,5 17,1 M200,772 q8,4 16,0', line, 1, 0.35));
      // lastikli paça
      main += hemBand(ctx, o, 946, 968, 1.6, dk, { line });
      const [a, b] = pantsEdge(o, 957);
      let g = '';
      for (let x = a + 3; x < b - 1; x += 4) g += 'M' + f(x) + ',949 L' + f(x) + ',966 ';
      main += both(strokeP(g, line, 0.9, 0.4));
      return { main };
    },
  });
  add('bottom', {
    id: 'esofman', name: 'Eşofman altı', c: '#f2a5c2',
    parts(ctx, c) {
      const line = lineOf(c);
      const o = { waist: 468, hem: 962, e: 9, wide: -6, wideFrom: 790, inWide: 0.5 };
      let main = paint(ctx, P(pants(o)), c);
      // yan şerit
      main += both(strokeP(sideLine(o, 488, 940, 4.5), '#ffffff', 2.6, 0.95) + strokeP(sideLine(o, 488, 940, 9), '#ffffff', 1.6, 0.95));
      // lastikli bel ve bağcık
      main += band(466, 20, 9, tone(c, -0.03), { ctx, line });
      let g = '';
      for (let x = 176; x <= 324; x += 6) if (Math.abs(x - 250) > 5) g += 'M' + x + ',' + f(470 + 3 * Math.pow((x - 250) / 74, 2)) + ' l0,13 ';
      main += strokeP(g, line, 0.9, 0.35);
      main += strokeP('M246,478 C243,492 239,502 241,514 M254,478 C257,492 261,502 259,514', '#ffffff', 2, 1);
      main += '<rect x="238.6" y="512" width="4.6" height="7" rx="1.6" fill="#e9e6ee" stroke="#b8b4c0" stroke-width=".8"/><rect x="256.8" y="512" width="4.6" height="7" rx="1.6" fill="#e9e6ee" stroke="#b8b4c0" stroke-width=".8"/>';
      // ribanalı paça
      main += hemBand(ctx, o, 940, 962, 1.4, tone(c, -0.04), { line });
      const [a, b] = pantsEdge(o, 951);
      let r = '';
      for (let x = a + 3; x < b - 1; x += 3.4) r += 'M' + f(x) + ',943 L' + f(x) + ',960 ';
      main += both(strokeP(r, line, 0.8, 0.35));
      return { main };
    },
  });
  add('bottom', {
    id: 'tayt', name: 'Tayt', c: '#25232b', tuck: 'all',
    parts(ctx, c) {
      const line = lineOf(c);
      const o = { waist: 472, hem: 934, e: 1.3, inWide: 0.3 };
      let main = paint(ctx, P(pants(o)), c);
      main += band(470, 18, 1.8, tone(c, 0.07), { ctx, line });
      // parlaklık
      main += both(strokeP('M201,522 C197,590 197,650 200,706', '#ffffff', 6, 0.09) + strokeP('M203,782 C201,836 203,884 206,926', '#ffffff', 4.5, 0.08) + strokeP('M199,746 q7,4 15,1', '#ffffff', 1.4, 0.18));
      return { main };
    },
  });
  add('bottom', {
    id: 'deri', name: 'Deri pantolon', c: '#1f1c22', tuck: 'all',
    parts(ctx, c) {
      const line = lineOf(c);
      const o = { waist: 468, hem: 962, e: 2.8, wide: 1, wideFrom: 800, inWide: 0.4 };
      let main = paint(ctx, P(pants(o)), c);
      main += band(468, 12, 2.8, c, { ctx, line });
      main += '<circle cx="250" cy="474" r="3.2" fill="#d6d9de" stroke="#8a8f98" stroke-width="1"/>';
      main += strokeP('M250,482 L250,556', '#b9bec6', 1.4, 0.9) + '<rect x="247.6" y="484" width="4.8" height="8" rx="1.4" fill="#d6d9de" stroke="#8a8f98" stroke-width=".8"/>';
      // deri parlaması
      main += both(strokeP('M197,536 C192,600 193,664 198,724', '#ffffff', 3.4, 0.22) + strokeP('M202,770 C199,826 201,884 205,946', '#ffffff', 2.6, 0.18) + strokeP('M218,560 C219,610 220,650 220,690', '#ffffff', 1.4, 0.12));
      main += both(strokeP('M192,742 q8,5 18,1 M195,754 q8,4 15,0', '#ffffff', 1.2, 0.22));
      return { main };
    },
  });
  add('bottom', {
    id: 'sort', name: 'Kot şort', c: '#8fb3e0',
    parts(ctx, c) {
      const o = { waist: 476, hem: 650, e: 4, wide: 9, wideFrom: 596, inMax: 246, crotch: 616 };
      let main = paint(ctx, P(pants(o)), c, { pattern: 'denim' });
      main += jeansDetails(ctx, c, o);
      // kıvrık paça
      const cuffL = 'M' + f(B.legOutX(636) - 12.5) + ',636 L' + f(B.legInX(636) + 2) + ',636 L' + f(Math.min(246, B.legInX(652) + 4)) + ',652 L' + f(B.legOutX(652) - 13.5) + ',652Z';
      main += both(paint(ctx, cuffL, tone(c, 0.08), { flat: true, pattern: 'denim', line: lineOf(c) }));
      return { main };
    },
  });
  add('bottom', {
    id: 'mini', name: 'Mini etek', c: '#26232a',
    parts(ctx, c) {
      const line = lineOf(c);
      let main = paint(ctx, P(skirt({ waist: 464, hem: 652, e: 4, flare: 30 })), c);
      main += band(464, 10, 4, tone(c, -0.04), { ctx, line });
      main += '<rect x="241" y="462" width="18" height="14" rx="3" fill="none" stroke="#d4af37" stroke-width="2.4"/>';
      main += strokeP('M212,488 Q200,570 188,650 M288,488 Q300,570 312,650', line, 1.1, 0.35);
      return { main };
    },
  });
  add('bottom', {
    id: 'ekose', name: 'Ekose etek', c: '#d7263d',
    parts(ctx, c) {
      const line = lineOf(c);
      const o = { waist: 466, hem: 664, e: 4, flare: 36, hemCurve: 6 };
      let main = paint(ctx, P(skirt(o)), c, { pattern: 'plaid' });
      // pliler
      let d = '';
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        const xt = 170 + (330 - 170) * t, xb = 120 + (380 - 120) * t;
        d += 'M' + f(xt) + ',' + (i % 2 ? 520 : 540) + ' L' + f(xb + (t - 0.5) * 6) + ',' + f(664 + 6 * (1 - Math.pow(2 * t - 1, 2)));
      }
      main += strokeP(d, tone(c, -0.3), 1.2, 0.5);
      main += band(466, 10, 4, tone(c, -0.1), { ctx, line });
      return { main };
    },
  });
  add('bottom', {
    id: 'kalem', name: 'Kalem etek', c: '#7a1e33',
    parts(ctx, c) {
      const line = lineOf(c);
      let main = paint(ctx, P(skirt({ waist: 456, hem: 748, e: 3, pencil: true, hemCurve: 3 })), c);
      main += band(456, 14, 3, c, { ctx, line });
      main += strokeP('M214,472 q2,26 -1,46 M286,472 q-2,26 1,46', line, 1.1, 0.45);
      main += strokeP('M216,700 q-2,30 -3,48', line, 1, 0.3);
      return { main };
    },
  });
  add('bottom', {
    id: 'tul', name: 'Tül etek', c: '#f4c6cf',
    parts(ctx, c) {
      const line = lineOf(c);
      let main = '';
      const layer = (hem, flare, wav, op, col) => {
        const pts = skirt({ waist: 462, hem, e: 5, flare, curve: 0.8, hemCurve: 4 });
        // dalgalı etek ucu
        const hp = pts.slice(-3);
        const body = pts.slice(0, -2);
        const x0 = hp[0][0];
        const wavy = [];
        for (let i = 1; i <= 7; i++) { const t = i / 8; wavy.push([x0 + (250 - x0) * t, hem + 4 * t + (i % 2 ? wav : -wav * 0.4)]); }
        return paint(ctx, sp(sym(body.concat(wavy, [[250, hem + 4]]))), col, { op, line: tone(col, -0.12), sw: 1.2 });
      };
      main += layer(826, 92, 5, 1, c);
      main += layer(814, 84, 6, 0.55, tone(c, 0.06));
      main += layer(800, 72, 5, 0.45, tone(c, 0.1));
      main += band(462, 13, 5, tone(c, -0.05), { ctx, line });
      main += '<g fill="#fff" opacity=".85"><circle cx="210" cy="620" r="1.6"/><circle cx="262" cy="700" r="1.4"/><circle cx="300" cy="610" r="1.6"/><circle cx="186" cy="760" r="1.3"/><circle cx="320" cy="772" r="1.4"/><circle cx="240" cy="560" r="1.2"/></g>';
      return { main };
    },
  });
  add('bottom', {
    id: 'bol', name: 'Bol paça', c: '#d8b894',
    parts(ctx, c) {
      const line = lineOf(c);
      const o = { waist: 458, hem: 988, e: 4, wide: 34, wideFrom: 590, widePow: 0.8 };
      let main = paint(ctx, P(pants(o)), c);
      main += band(458, 13, 4, c, { ctx, line });
      main += btn(250, 465, 3, tone(c, -0.1), line);
      main += strokeP('M205,476 q2,14 0,26 M222,474 q2,12 0,22', line, 1.1, 0.45) + flipX(strokeP('M205,476 q2,14 0,26 M222,474 q2,12 0,22', line, 1.1, 0.45));
      main += strokeP('M207,520 C206,700 200,850 192,986', line, 1.1, 0.4) + flipX(strokeP('M207,520 C206,700 200,850 192,986', line, 1.1, 0.4));
      return { main };
    },
  });
  add('bottom', {
    id: 'maksi', name: 'Uzun etek', c: '#f7d7e2',
    parts(ctx, c) {
      const line = lineOf(c);
      const o = { waist: 462, hem: 952, e: 4, flare: 64, curve: 0.9, hemCurve: 6 };
      let main = paint(ctx, P(skirt(o)), c, { pattern: 'floral' });
      const tier = (y) => {
        const t = (y - 566) / (952 - 566), x = B.sideX(566) - 4 - 64 * Math.pow(t, 0.9);
        let d = 'M' + f(x) + ',' + y;
        const n = 12;
        for (let i = 1; i <= n; i++) { const xx = x + (mx(x) - x) * (i / n); d += 'Q' + f(xx - (mx(x) - x) / n / 2) + ',' + (y + 5 + 3 * Math.sin(i)) + ' ' + f(xx) + ',' + (y + 2 * Math.sin(i * 1.3)); }
        return strokeP(d, line, 1.2, 0.55);
      };
      main += tier(640) + tier(800);
      main += band(462, 12, 4, c, { ctx, line, pattern: 'floral' });
      return { main };
    },
  });

  // pantolonlar önce, sonra şort ve etekler
  const BOTTOM_ORDER = ['kot', 'ispanyol', 'mom', 'kumas', 'kadife', 'bol', 'kargo', 'esofman', 'tayt', 'deri', 'sort', 'mini', 'ekose', 'kalem', 'tul', 'maksi'];
  ITEMS.bottom.sort((a, b) => BOTTOM_ORDER.indexOf(a.id) - BOTTOM_ORDER.indexOf(b.id));

  // =================== ELBİSELER ===================
  function onePiece(topO, skirtO, joinY) {
    return sp(sym(dressPts(torso(topO), skirt(skirtO), joinY)));
  }
  add('dress', {
    id: 'prenses', name: 'Prenses', c: '#f27ea9',
    parts(ctx, c) {
      const line = lineOf(c);
      let main = '';
      const sk = skirt({ waist: 458, hem: 986, e: 6, flare: 168, curve: 0.55, hemCurve: 8 });
      main += paint(ctx, sp(sym(sk)), c, { pattern: 'sparkle' });
      // tül katmanları
      for (const [hem, fl, op] of [[968, 150, 0.4], [930, 128, 0.35]]) {
        const pts = skirt({ waist: 462, hem, e: 7, flare: fl, curve: 0.55, hemCurve: 6 }).slice(0, -2);
        const x0 = pts[pts.length - 1][0];
        const wavy = [];
        for (let i = 1; i <= 9; i++) { const t = i / 10; wavy.push([x0 + (250 - x0) * t, hem + 6 * t + (i % 2 ? 9 : -3)]); }
        main += paint(ctx, sp(sym(pts.concat(wavy, [[250, hem + 6]]))), tone(c, 0.12), { op, line: tone(c, -0.05), sw: 1.2, flat: true });
      }
      // korse
      const bod = P(torso({ neck: 'strapless', depth: 352, hem: 466, e: 2, hemCurve: 12 }));
      main += paint(ctx, bod, c, { pattern: 'sparkle' });
      main += strokeP('M226,360 Q232,420 236,474 M274,360 Q268,420 264,474', line, 1, 0.35);
      main += '<circle cx="250" cy="352" r="6.5" fill="' + tone(c, 0.15) + '" stroke="' + line + '" stroke-width="1.2"/><circle cx="250" cy="352" r="2.6" fill="#fff" opacity=".8"/>';
      // gül süslemeleri
      for (const [x, y] of [[150, 940], [210, 978], [290, 978], [350, 940], [250, 986]]) main += '<circle cx="' + x + '" cy="' + y + '" r="7" fill="' + tone(c, 0.18) + '" stroke="' + line + '" stroke-width="1.2"/><path d="M' + (x - 3) + ',' + y + ' a3,3 0 1,1 4,2" fill="none" stroke="' + line + '" stroke-width="1"/>';
      const sl = sleeves(ctx, { off: 346, end: 400, puff: 12, e: 3 }, tone(c, 0.1), { op: 0.92 }, (s) => cuff(s, 5, c, line));
      return { main, sleeves: sl };
    },
  });
  add('dress', {
    id: 'abiye', name: 'Simli abiye', c: '#26345f',
    parts(ctx, c) {
      const line = lineOf(c);
      const d = onePiece({ neck: 'v', depth: 350, strap: 7, hem: 600, e: 2 }, { waist: 470, hem: 988, e: 2, mermaid: 760, flare: 74, curve: 1.6, hemCurve: 6 }, 520);
      let main = paint(ctx, d, c, { pattern: 'sequin' });
      main += strokeP('M222,474 Q250,486 278,474', tone(c, 0.3), 2.2, 0.9);
      main += strokeP('M212,770 Q200,880 180,986 M288,770 Q300,880 320,986', line, 1.1, 0.5);
      return { main };
    },
  });
  add('dress', {
    id: 'yazlik', name: 'Yazlık elbise', c: '#fff3c4',
    parts(ctx, c) {
      const line = lineOf(c);
      const d = onePiece({ neck: 'square', depth: 338, strap: 15, hem: 500, e: 3 }, { waist: 464, hem: 738, e: 5, flare: 54, curve: 0.9, hemCurve: 6 }, 466);
      let main = paint(ctx, d, c, { pattern: 'floral' });
      main += strokeP('M' + f(B.sideX(466) - 3) + ',466 Q250,472 ' + f(mx(B.sideX(466) - 3)) + ',466', '#e86a92', 3.2, 0.95);
      main += bow(250, 469, 0.8, '#f28db0', '#c4507a');
      main += strokeP('M214,520 Q204,630 192,738 M250,540 L250,744 M286,520 Q296,630 308,738', line, 1, 0.3);
      return { main };
    },
  });
  add('dress', {
    id: 'kokteyl', name: 'Kokteyl', c: '#26232a',
    parts(ctx, c) {
      const line = lineOf(c);
      const d = onePiece({ neck: 'boat', sleeves: true, hem: 500, e: 2.5 }, { waist: 466, hem: 724, e: 3, pencil: true, hemCurve: 3 }, 470);
      let main = paint(ctx, d, c);
      main += bow(250, 470, 1.05, tone(c, 0.06), lineOf(tone(c, 0.06)));
      main += strokeP('M206,315 Q250,322 294,315', line, 1.1, 0.5);
      const sl = sleeves(ctx, { end: 352, e: 3 }, c, {});
      return { main, sleeves: sl };
    },
  });
  add('dress', {
    id: 'retro', name: 'Retro elbise', c: '#d7263d',
    parts(ctx, c) {
      const line = lineOf(c);
      const d = onePiece({ neck: 'sweet', depth: 352, strap: 14, hem: 500, e: 2 }, { waist: 462, hem: 792, e: 5, flare: 96, curve: 0.7, hemCurve: 6 }, 466);
      let main = paint(ctx, d, c, { pattern: 'dots' });
      main += band(458, 12, 2.5, '#ffffff', { ctx, line: '#d9d4cf' });
      main += '<rect x="242" y="456" width="16" height="16" rx="3" fill="none" stroke="#d4af37" stroke-width="2.4"/>';
      main += strokeP('M214,520 Q196,650 176,792 M250,540 L250,796 M286,520 Q304,650 324,792', line, 1, 0.3);
      return { main };
    },
  });
  add('dress', {
    id: 'triko', name: 'Triko elbise', c: '#c9a27e',
    parts(ctx, c) {
      const line = lineOf(c);
      const d = onePiece({ neck: 'high', sleeves: true, hem: 520, e: 5.5 }, { waist: 480, hem: 706, e: 5, pencil: true, hemCurve: 3 }, 488);
      let main = paint(ctx, d, c, { pattern: 'knit' });
      const neck = 'M226,272 C236,279 264,279 274,272 L276,302 C264,310 236,310 224,302Z';
      main += paint(ctx, neck, c, { flat: true }) + ribs(226, 274, 280, 305, 10, line) + strokeP('M225,286 C236,293 264,293 275,286', line, 1.3, 0.7);
      main += strokeP('M' + f(B.sideX(470) - 5) + ',470 Q250,478 ' + f(mx(B.sideX(470) - 5)) + ',470', '#7b5137', 4, 0.95);
      const sl = sleeves(ctx, { end: 556, e: 5 }, c, { pattern: 'knit' }, (s) => cuff(s, 14, c, line) + ribs(s.endOut[0], s.endIn[0], s.endOut[1] - 12, s.endOut[1], 5, line));
      return { main, sleeves: sl };
    },
  });
  add('dress', {
    id: 'gelinlik', name: 'Gelinlik', c: '#fdfbf7',
    parts(ctx, c) {
      const line = '#d8cfc6';
      let main = '';
      const sk = skirt({ waist: 458, hem: 990, e: 6, flare: 200, curve: 0.62, hemCurve: 10 });
      main += paint(ctx, sp(sym(sk)), c, { line });
      const pts = skirt({ waist: 462, hem: 950, e: 8, flare: 160, curve: 0.6, hemCurve: 8 }).slice(0, -2);
      const x0 = pts[pts.length - 1][0];
      const wavy = [];
      for (let i = 1; i <= 11; i++) { const t = i / 12; wavy.push([x0 + (250 - x0) * t, 950 + 8 * t + (i % 2 ? 10 : -2)]); }
      main += paint(ctx, sp(sym(pts.concat(wavy, [[250, 958]]))), '#ffffff', { op: 0.6, line, flat: true, pattern: 'sparkle' });
      main += paint(ctx, P(torso({ off: 344, hem: 466, e: 2, hemCurve: 12 })), c, { pattern: 'pointelle', line });
      main += strokeP('M156,344 Q250,354 344,344', line, 1.2, 0.8);
      main += strokeP('M206,520 Q170,760 120,986 M250,540 L250,998 M294,520 Q330,760 380,986', line, 1.1, 0.6);
      const sl = sleeves(ctx, { off: 346, end: 392, puff: 7, e: 3 }, '#ffffff', { op: 0.85, line, pattern: 'pointelle' });
      return { main, sleeves: sl };
    },
  });

  // =================== CEKETLER ===================
  function jacket(ctx, c, o, deco) {
    const pts = jacketPanel(o);
    const line = o.line || lineOf(c);
    const one = paint(ctx, sp(pts), c, { pattern: o.pattern, line });
    const extra = deco ? deco(line) : '';
    return both(one + extra);
  }
  add('jacket', {
    id: 'deri', name: 'Deri ceket', c: '#1f1d22',
    parts(ctx, c) {
      const line = lineOf(c), hi = tone(c, 0.28);
      const main = jacket(ctx, c, { hem: 532, e: 8, front: 232, breakY: 440 }, (l) => {
        let s = '';
        // geniş yaka
        s += paint(ctx, 'M227,297 C217,312 206,330 196,346 L212,352 L203,370 C214,394 226,420 232,440 C234,400 233,350 232,320Z', tone(c, 0.05), { flat: true, line: l });
        s += '<circle cx="203" cy="362" r="2.6" fill="#c9ccd3"/><circle cx="224" cy="412" r="2.4" fill="#c9ccd3"/>';
        // fermuarlı cep, kemer
        s += strokeP('M178,460 L212,446', '#c9ccd3', 2.2) + '<rect x="208" y="442" width="5" height="9" rx="1.5" fill="#c9ccd3" transform="rotate(-22 210 446)"/>';
        s += '<path d="M' + f(B.sideX(512) - 8) + ',512 L232,512 L232,526 L' + f(B.sideX(526) - 8) + ',526Z" fill="' + tone(c, 0.04) + '" stroke="' + l + '" stroke-width="1.3"/>';
        s += strokeP('M190,330 C186,380 186,420 192,452', hi, 2.2, 0.35);
        return s;
      });
      const sl = sleeves(ctx, { end: 552, e: 6.5 }, c, { line }, (s) => strokeP('M' + f(s.endOut[0] + 5) + ',' + f(s.endOut[1] - 28) + ' L' + f(s.endOut[0] + 6) + ',' + f(s.endOut[1]), '#c9ccd3', 2) + strokeP('M' + f(s.endOut[0] + 9) + ',380 C' + f(s.endOut[0] + 5) + ',430 ' + f(s.endOut[0] + 3) + ',480 ' + f(s.endOut[0] + 4) + ',520', hi, 2, 0.3) + strokeP('M' + f(s.endOut[0] + 2) + ',' + f(s.endOut[1] - 14) + ' L' + f(s.endIn[0] - 2) + ',' + f(s.endIn[1] - 14), line, 1.2, 0.8));
      return { main, sleeves: sl };
    },
  });
  add('jacket', {
    id: 'kotceket', name: 'Kot ceket', c: '#6f93c8',
    parts(ctx, c) {
      const line = lineOf(c), st = '#e7a95a';
      const main = jacket(ctx, c, { hem: 540, e: 8, front: 236, breakY: 340, pattern: 'denim' }, (l) => {
        let s = '';
        s += paint(ctx, 'M227,297 C219,306 210,318 204,330 L222,338 L236,340 C234,324 232,310 230,300Z', tone(c, 0.05), { flat: true, line: l, pattern: 'denim' });
        s += paint(ctx, 'M190,384 L226,382 L226,404 L208,412 L190,404Z', c, { flat: true, line: l, pattern: 'denim' }) + btn(208, 402, 2.6, '#c9a14a', '#8a6a24');
        s += stitch('M190,376 C200,370 216,368 232,370', st) + stitch('M233,352 L233,520', st);
        for (const y of [366, 420, 474]) s += btn(240, y, 3, '#c9a14a', '#8a6a24');
        s += paint(ctx, 'M' + f(B.sideX(516) - 8) + ',516 L236,516 L236,542 L' + f(B.sideX(540) - 8) + ',541Z', c, { flat: true, line: l, pattern: 'denim' });
        return s;
      });
      const sl = sleeves(ctx, { end: 548, e: 6.5 }, c, { pattern: 'denim', line }, (s) => cuff(s, 12, c, line, W.pattern(ctx, 'denim', c)) + btn((s.endIn[0] + s.endOut[0]) / 2, s.endIn[1] - 6, 2.2, '#c9a14a', '#8a6a24'));
      return { main, sleeves: sl };
    },
  });
  add('jacket', {
    id: 'blazer', name: 'Blazer', c: '#f06ba0',
    parts(ctx, c) {
      const line = lineOf(c);
      const main = jacket(ctx, c, { hem: 576, e: 7, flare: 6, front: 236, breakY: 470, hemCurve: 4 }, (l) => {
        let s = '';
        s += paint(ctx, 'M227,297 C222,312 214,330 207,345 L218,352 L210,362 C220,398 230,440 236,470 C236,420 236,370 235,330 Z', tone(c, -0.04), { flat: true, line: l });
        s += paint(ctx, 'M184,506 L222,504 L222,512 L184,514Z', c, { flat: true, line: l });
        s += btn(244, 488, 3.4, tone(c, -0.18), l);
        return s;
      });
      const sl = sleeves(ctx, { end: 548, e: 6 }, c, { line }, (s) => strokeP('M' + f(s.endOut[0] + 1) + ',' + f(s.endOut[1] - 10) + ' L' + f(s.endIn[0] - 1) + ',' + f(s.endIn[1] - 10), line, 1, 0.5) + btn(s.endIn[0] - 6, s.endIn[1] - 18, 1.8, tone(c, -0.18), line));
      return { main, sleeves: sl };
    },
  });
  add('jacket', {
    id: 'hirka', name: 'Hırka', c: '#f4c6cf',
    parts(ctx, c) {
      const line = lineOf(c);
      const main = jacket(ctx, c, { hem: 556, e: 7, front: 240, breakY: 420, neckX: 229, pattern: 'knit' }, (l) => {
        let s = '';
        s += paint(ctx, 'M229,297 L240,420 L240,557 L233,557 L233,420 L222,300Z', tone(c, -0.04), { flat: true, line: l });
        for (const y of [432, 470, 508, 544]) s += btn(236.5, y, 2.6, '#fffaf2', l);
        const hx = B.sideX(540) - 7;
        s += ribs(hx, 233, 542, 556, 10, l) + strokeP('M' + f(hx) + ',541 L233,541', l, 1.1, 0.6);
        return s;
      });
      const sl = sleeves(ctx, { end: 554, e: 6 }, c, { pattern: 'knit', line }, (s) => cuff(s, 13, c, line) + ribs(s.endOut[0], s.endIn[0], s.endOut[1] - 11, s.endOut[1], 5, line));
      return { main, sleeves: sl };
    },
  });
  add('jacket', {
    id: 'trenc', name: 'Trençkot', c: '#d8b894',
    parts(ctx, c) {
      const line = lineOf(c);
      const main = jacket(ctx, c, { hem: 790, e: 8, flare: 26, front: 238, breakY: 450, hemCurve: 4 }, (l) => {
        let s = '';
        s += paint(ctx, 'M227,297 C221,312 212,328 204,342 L216,350 L207,364 C219,396 230,428 238,450 C238,410 237,360 235,325Z', tone(c, 0.04), { flat: true, line: l });
        s += paint(ctx, 'M' + f(B.sideX(466) - 9) + ',462 L238,462 L238,476 L' + f(B.sideX(478) - 9) + ',476Z', tone(c, -0.05), { flat: true, line: l });
        for (const y of [396, 432, 508]) s += btn(229, y, 3, tone(c, -0.3), l);
        s += paint(ctx, 'M182,312 L204,307 L206,318 L184,323Z', c, { flat: true, line: l });
        s += strokeP('M196,560 L226,556', l, 1.2, 0.6);
        return s;
      });
      const belt = '<path d="M236,464 L264,464 L262,478 L238,478Z" fill="' + tone(c, -0.05) + '" stroke="' + line + '" stroke-width="1.3"/><path d="M246,476 C242,500 236,520 232,540 L240,542 C244,522 250,500 254,478Z" fill="' + tone(c, -0.05) + '" stroke="' + line + '" stroke-width="1.3"/><rect x="243" y="462" width="14" height="18" rx="2" fill="none" stroke="#7b5137" stroke-width="2.4"/>';
      const sl = sleeves(ctx, { end: 552, e: 7, bell: 3 }, c, { line }, (s) => cuff(s, 9, tone(c, -0.05), line));
      return { main: main + belt, sleeves: sl };
    },
  });
  add('jacket', {
    id: 'pelus', name: 'Peluş ceket', c: '#f3e6d4',
    parts(ctx, c) {
      const line = lineOf(c);
      const fluff = (pts) => {
        let s = '';
        for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i]; s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + (5.5 + (i % 3)) + '" fill="' + tone(c, i % 2 ? 0.03 : -0.02) + '"/>'; }
        return s;
      };
      const main = jacket(ctx, c, { hem: 552, e: 11, flare: 6, front: 236, breakY: 420 }, (l) => {
        let s = '';
        const edge = [];
        for (const y of range(305, 552, 14)) edge.push([y < 420 ? 228 + (y - 305) * 0.07 : 236, y]);
        s += fluff(edge);
        const tex = [];
        for (let i = 0; i < 26; i++) tex.push([160 + ((i * 37) % 70), 330 + ((i * 53) % 210)]);
        s += '<g opacity=".55">' + tex.map(([x, y]) => '<path d="M' + x + ',' + y + ' q3,-4 6,0 q3,4 6,0" fill="none" stroke="' + l + '" stroke-width="1.1"/>').join('') + '</g>';
        return s;
      });
      const sl = sleeves(ctx, { end: 548, e: 9, puff: 4 }, c, { line }, (s) => { let o = ''; for (const t of [0, 0.25, 0.5, 0.75, 1]) o += '<circle cx="' + f(s.endOut[0] + (s.endIn[0] - s.endOut[0]) * t) + '" cy="' + f(s.endOut[1] - 3 + 2 * t) + '" r="6" fill="' + tone(c, -0.02) + '"/>'; return o; });
      return { main, sleeves: sl };
    },
  });

  // =================== AYAKKABILAR ===================
  const FOOT = { ox: 201, ix: 229, y: 930 };
  function shoe(ctx, c, one) { return both(one); }
  add('shoes', {
    id: 'spor', name: 'Spor ayakkabı', c: '#f27ea9',
    parts(ctx, c) {
      const w = '#fbfbfb', wl = '#c9c6cc', line = lineOf(c);
      let s = paint(ctx, 'M197,916 C195,936 193.5,956 193.5,972 L235.5,972 C236,954 235.5,934 233.5,916 C224,921 207,921 197,916Z', w, { line: wl });
      s += paint(ctx, 'M192,972 C192,986 198,994 214,996 C230,994 237,986 237,972Z', w, { line: wl, flat: true });
      s += strokeP('M193,981 L236,981', wl, 1.1, 0.8);
      s += '<path d="M196,946 C206,956 222,956 234,946 L235,962 C222,970 206,970 194,962Z" fill="' + c + '" stroke="' + line + '" stroke-width="1.1"/>';
      s += strokeP('M207,926 L223,934 M223,926 L207,934 M207,936 L223,944 M223,936 L207,944', c, 1.8);
      s += '<path d="M197,916 C207,921 224,921 233.5,916" fill="none" stroke="' + c + '" stroke-width="3"/>';
      return { main: both(s) };
    },
  });
  add('shoes', {
    id: 'topuklu', name: 'Topuklu', c: '#1f1d22',
    parts(ctx, c) {
      const line = lineOf(c);
      let s = paint(ctx, 'M198,950 C196,962 197,976 203,986 C207,992 211,998 215,999 C219,998 223,992 227,986 C233,976 234,962 232,950 C226,960 206,960 198,950Z', c, { line });
      s += strokeP('M204,962 C206,974 209,986 213,994', '#fff', 2, 0.35);
      return { main: both(s) };
    },
  });
  // bacağı saran konç: y0'dan bileğe kadar sol kenar noktaları
  function shaft(y0, pad) {
    const L = [], R = [];
    for (const y of range(y0, 930, 22)) { L.push([B.legOutX(y) - pad, y]); R.push([Math.min(246, B.legInX(y) + pad), y]); }
    return { L, R };
  }
  add('shoes', {
    id: 'bot', name: 'Bot', c: '#2a2226', boot: 'ankle', bootTop: [[150, 879], [215, 884], [247, 879]],
    parts(ctx, c) {
      const line = lineOf(c);
      const { L, R } = shaft(878, 3.5);
      const d = sp([[L[0][0], 876, 1], ...L.slice(1), [195, 952], [194, 970], [199, 989], [214, 996], [230, 990], [236, 970], [235.5, 950], ...R.slice(1).reverse(), [R[0][0], 876, 1], [215, 880]]);
      let s = paint(ctx, d, c, { line });
      s += '<path d="M' + f(L[1][0] + 3) + ',900 C' + f(L[1][0] + 6) + ',916 ' + f(L[1][0] + 6) + ',934 ' + f(L[1][0] + 3) + ',948 C' + f(L[1][0]) + ',934 ' + f(L[1][0]) + ',916 ' + f(L[1][0] + 3) + ',900Z" fill="' + tone(c, -0.08) + '"/>';
      s += strokeP('M' + f(L[0][0]) + ',877 C206,882 226,882 ' + f(R[0][0]) + ',877', tone(c, 0.22), 1.6, 0.7);
      s += strokeP('M196,982 C204,990 225,990 234,982', tone(c, 0.18), 1.6, 0.7);
      s += strokeP('M206,914 C205,940 207,962 211,980', '#fff', 1.8, 0.2);
      return { main: both(s) };
    },
  });
  add('shoes', {
    id: 'cizme', name: 'Çizme', c: '#7b5137', boot: 'tall', bootTop: [[150, 771], [216, 779.5], [247, 776]],
    parts(ctx, c) {
      const line = lineOf(c);
      const L = [], R = [];
      for (const y of range(774, 960, 31)) { L.push([B.legOutX(y) - 4, y]); R.push([Math.min(244, B.legInX(y) + 4), y]); }
      const d = sp([[B.legOutX(770) - 5, 768, 1], ...L.slice(1), [194, 972], [199, 990], [214, 996], [230, 991], [236, 972], ...R.slice(1).reverse(), [B.legInX(770) + 5, 772, 1], [216, 776]], true);
      let s = paint(ctx, d, c, { line });
      s += strokeP('M' + f(B.legOutX(772) - 4) + ',772 C206,780 226,780 ' + f(B.legInX(774) + 4) + ',774', tone(c, -0.15), 3, 0.7);
      s += strokeP('M201,800 C199,860 201,920 206,972', '#fff', 2, 0.2);
      s += strokeP('M194,984 C202,994 226,994 236,984', tone(c, -0.2), 2.4, 0.8);
      return { main: both(s) };
    },
  });
  add('shoes', {
    id: 'babet', name: 'Babet', c: '#f4c6cf',
    parts(ctx, c) {
      const line = lineOf(c);
      let s = paint(ctx, 'M197,964 C196,976 199,988 214,994 C229,988 233,976 232,964 C224,972 206,972 197,964Z', c, { line });
      s += bow(214.5, 971, 0.42, tone(c, -0.06), line);
      return { main: both(s) };
    },
  });
  add('shoes', {
    id: 'sandalet', name: 'Sandalet', c: '#d6ad5c',
    parts(ctx, c) {
      const line = lineOf(c);
      let s = '<path d="M196,978 C199,991 229,993 234,978 L235,982 C229,999 199,997 195,982Z" fill="' + tone(c, -0.12) + '"/>';
      s += paint(ctx, 'M199,922 C208,927 222,927 231,922 L231,930 C222,935 208,935 199,930Z', c, { flat: true, line });
      s += paint(ctx, 'M198,970 C208,966 222,966 232,970 L232,979 C222,975 208,975 198,979Z', c, { flat: true, line });
      s += strokeP('M214,933 L214,968', c, 3.2) + strokeP('M214,933 L214,968', line, 0.8, 0.6);
      s += '<circle cx="214" cy="929" r="2.4" fill="#fff6d8" stroke="' + line + '" stroke-width=".8"/>';
      return { main: both(s) };
    },
  });

  // =================== TAKILAR ===================
  ITEMS.necklace = []; ITEMS.earrings = []; ITEMS.wrist = [];
  ITEMS.hat = []; ITEMS.glasses = []; ITEMS.bag = [];
  const GOLD = '#dcb65e', GOLD_L = '#9c7a2c', SILVER = '#e4e6ec', SILVER_L = '#8f93a0';
  const gem = (x, y, r, c) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + r + '" fill="' + c + '" stroke="' + tone(c, -0.25) + '" stroke-width=".8"/><circle cx="' + f(x - r * 0.35) + '" cy="' + f(y - r * 0.35) + '" r="' + f(r * 0.38) + '" fill="#fff" opacity=".85"/>';
  // kübik Bézier üzerinde eşit aralıklı noktalar
  function bez(p0, p1, p2, p3, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
    }
    return out;
  }
  const CHAIN = 'M230,293 C232,318 240,334 250,340 C260,334 268,318 270,293';

  add('necklace', {
    id: 'altin', name: 'İnce zincir', noColor: true,
    parts() {
      let s = strokeP(CHAIN, GOLD, 1.5) + strokeP(CHAIN, '#fff3c8', 0.5, 0.7);
      s += '<path d="M250,339 C246.5,344 246.5,350 250,354.5 C253.5,350 253.5,344 250,339Z" fill="' + GOLD + '" stroke="' + GOLD_L + '" stroke-width=".8"/><circle cx="250" cy="348" r="1.5" fill="#fff" opacity=".85"/>';
      return { main: s };
    },
  });
  add('necklace', {
    id: 'inci', name: 'İnci kolye', noColor: true,
    parts(ctx) {
      const pg = ctx.def('pearl', '<radialGradient id="$ID" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f3ece4"/><stop offset="1" stop-color="#cfc2b4"/></radialGradient>');
      let s = '';
      for (const [x, y] of bez([229, 294], [230, 322], [242, 334], [250, 335], 9).concat(bez([250, 335], [258, 334], [270, 322], [271, 294], 9).slice(1))) s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="3.3" fill="' + pg + '" stroke="#bfb2a3" stroke-width=".5"/>';
      return { main: s };
    },
  });
  add('necklace', {
    id: 'kalp', name: 'Kalpli kolye', c: '#e8336e',
    parts(ctx, c) {
      let s = strokeP('M230,293 C232,320 240,338 250,344 C260,338 268,320 270,293', GOLD, 1.5);
      s += heart(250, 352, 8.5, c, tone(c, -0.25)) + '<circle cx="247" cy="349" r="1.8" fill="#fff" opacity=".8"/>';
      return { main: s };
    },
  });
  add('necklace', {
    id: 'gerdanlik', name: 'Gerdanlık', c: '#26232a',
    parts(ctx, c) {
      let s = '<path d="M230.5,270 Q250,278 269.5,270 L269.8,280 Q250,288 230.2,280Z" fill="' + c + '" stroke="' + lineOf(c) + '" stroke-width="1"/>';
      s += gem(250, 290, 4.2, '#f3f6ff');
      return { main: s };
    },
  });
  add('necklace', {
    id: 'pirlanta', name: 'Pırlanta', noColor: true,
    parts() {
      let s = '';
      const pts = bez([228, 296], [231, 318], [241, 328], [250, 329], 7).concat(bez([250, 329], [259, 328], [269, 318], [272, 296], 7).slice(1));
      s += '<path d="M' + pts.map((p) => f(p[0]) + ',' + f(p[1])).join(' L') + '" fill="none" stroke="' + SILVER + '" stroke-width="2.4"/>';
      pts.forEach(([x, y], i) => {
        s += gem(x, y, 2.6, '#f5f8ff');
        if (i > 3 && i < pts.length - 4 && i % 2 === 0) s += '<path d="M' + f(x) + ',' + f(y + 3) + ' L' + f(x - 3) + ',' + f(y + 8) + ' L' + f(x) + ',' + f(y + 15) + ' L' + f(x + 3) + ',' + f(y + 8) + 'Z" fill="#e9f1ff" stroke="' + SILVER_L + '" stroke-width=".7"/>';
      });
      return { main: s };
    },
  });

  // küpeler: sol kulak memesi (185, 213), sağı aynası
  const ear = (s) => both(s);
  add('earrings', {
    id: 'inci', name: 'İnci', noColor: true,
    parts(ctx) {
      const pg = ctx.def('pearl', '<radialGradient id="$ID" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f3ece4"/><stop offset="1" stop-color="#cfc2b4"/></radialGradient>');
      return { main: ear('<circle cx="185" cy="214" r="4.4" fill="' + pg + '" stroke="#bfb2a3" stroke-width=".6"/>') };
    },
  });
  add('earrings', {
    id: 'halka', name: 'Halka', noColor: true,
    parts() { return { main: ear('<ellipse cx="184" cy="226" rx="9" ry="12.5" fill="none" stroke="' + GOLD_L + '" stroke-width="3.4"/><ellipse cx="184" cy="226" rx="9" ry="12.5" fill="none" stroke="' + GOLD + '" stroke-width="2.2"/>') }; },
  });
  add('earrings', {
    id: 'damla', name: 'Damla', c: '#9fd3ff',
    parts(ctx, c) { return { main: ear('<circle cx="185" cy="213" r="2.2" fill="' + SILVER + '"/><path d="M185,215 L185,223" stroke="' + SILVER_L + '" stroke-width="1"/><path d="M185,222 C180,230 179,238 185,243 C191,238 190,230 185,222Z" fill="' + c + '" stroke="' + tone(c, -0.3) + '" stroke-width=".9"/><path d="M183,229 l1.5,5" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>') }; },
  });
  const star = (x, y, r, fill, line) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + f(x + Math.cos(a) * rr) + ',' + f(y + Math.sin(a) * rr); } return '<path d="' + d + 'Z" fill="' + fill + '" stroke="' + line + '" stroke-width="1" stroke-linejoin="round"/>'; };
  add('earrings', {
    id: 'yildiz', name: 'Yıldız', noColor: true,
    parts() { return { main: ear('<circle cx="185" cy="213" r="2.2" fill="' + GOLD + '"/><path d="M185,215 L185,224" stroke="' + GOLD_L + '" stroke-width="1"/>' + star(185, 232, 8, GOLD, GOLD_L)) }; },
  });
  add('earrings', {
    id: 'kalp', name: 'Kalp', c: '#f27ea9',
    parts(ctx, c) { return { main: ear('<circle cx="185" cy="213" r="2.2" fill="' + GOLD + '"/><path d="M185,215 L185,222" stroke="' + GOLD_L + '" stroke-width="1"/>' + heart(185, 229, 6.5, c, tone(c, -0.25))) }; },
  });

  // bilek: izleyicinin solundaki kol (fotoğraftaki saat)
  function wristBand(y0, y1, pad) {
    return 'M' + f(B.armOutX(y0) - pad) + ',' + y0 + ' L' + f(B.armInX(y0) + pad) + ',' + (y0 + 2) + ' L' + f(B.armInX(y1) + pad) + ',' + (y1 + 2) + ' L' + f(B.armOutX(y1) - pad) + ',' + y1 + 'Z';
  }
  add('wrist', {
    id: 'saat', name: 'Saat', noColor: true,
    parts() {
      let s = '<path d="' + wristBand(541, 556, 1.6) + '" fill="' + SILVER + '" stroke="' + SILVER_L + '" stroke-width="1"/>';
      for (const y of [544, 548, 552]) s += '<path d="M' + f(B.armOutX(y) - 1) + ',' + y + ' L' + f(B.armInX(y) + 1) + ',' + (y + 2) + '" stroke="' + SILVER_L + '" stroke-width=".6" stroke-dasharray="2 1.6"/>';
      s += '<rect x="134" y="540" width="14" height="17" rx="4" fill="#c9ccd3" stroke="' + SILVER_L + '" stroke-width="1"/><rect x="136" y="542" width="10" height="13" rx="3" fill="#1b1d24"/><path d="M137.5,544 l4,0" stroke="#fff" stroke-width="1" opacity=".5" stroke-linecap="round"/>';
      return { main: s };
    },
  });
  add('wrist', {
    id: 'bilezik', name: 'Altın bilezik', noColor: true,
    parts() {
      let s = '';
      for (const y of [540, 547, 554]) s += '<path d="' + wristBand(y, y + 4, 2.2) + '" fill="' + GOLD + '" stroke="' + GOLD_L + '" stroke-width=".8"/>';
      return { main: both(s) };
    },
  });
  add('wrist', {
    id: 'inci', name: 'İnci bileklik', noColor: true,
    parts(ctx) {
      const pg = ctx.def('pearl', '<radialGradient id="$ID" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#f3ece4"/><stop offset="1" stop-color="#cfc2b4"/></radialGradient>');
      let s = '';
      for (let i = 0; i <= 5; i++) { const y = 547 + i * 0.4, x = B.armOutX(547) - 1 + (B.armInX(547) - B.armOutX(547) + 2) * (i / 5); s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="3" fill="' + pg + '" stroke="#bfb2a3" stroke-width=".5"/>'; }
      return { main: both(s) };
    },
  });

  // =================== AKSESUAR ===================
  add('hat', {
    id: 'tac', name: 'Taç', noColor: true,
    parts() {
      let s = '<path d="M204,110 C214,98 232,92 250,92 C268,92 286,98 296,110 L292,114 C282,104 266,99 250,99 C234,99 218,104 208,114Z" fill="' + SILVER + '" stroke="' + SILVER_L + '" stroke-width="1.2"/>';
      s += '<path d="M214,103 L220,84 L228,98 L238,74 L244,94 L250,58 L256,94 L262,74 L272,98 L280,84 L286,103 C274,97 262,94 250,94 C238,94 226,97 214,103Z" fill="' + SILVER + '" stroke="' + SILVER_L + '" stroke-width="1.2" stroke-linejoin="round"/>';
      s += gem(250, 82, 4.6, '#f27ea9') + gem(238, 92, 2.8, '#a9d4f5') + gem(262, 92, 2.8, '#a9d4f5') + gem(222, 98, 2.4, '#f27ea9') + gem(278, 98, 2.4, '#f27ea9');
      s += '<circle cx="250" cy="58" r="2.4" fill="#fff"/><circle cx="238" cy="74" r="1.8" fill="#fff"/><circle cx="262" cy="74" r="1.8" fill="#fff"/>';
      return { main: s };
    },
  });
  add('hat', {
    id: 'fiyonk', name: 'Fiyonk', c: '#f27ea9',
    parts(ctx, c) { return { main: '<g transform="rotate(-14 214 94)">' + bow(214, 94, 2.2, c, lineOf(c)) + '</g>' }; },
  });
  add('hat', {
    id: 'bere', name: 'Bere', c: '#d7263d',
    parts(ctx, c) {
      const line = lineOf(c);
      let s = '<g transform="rotate(-9 246 86)">';
      s += '<ellipse cx="246" cy="86" rx="84" ry="32" fill="' + c + '" stroke="' + line + '" stroke-width="1.6"/>';
      s += '<ellipse cx="246" cy="86" rx="84" ry="32" fill="' + W.shadeDown(ctx) + '"/>';
      s += '<path d="M176,100 C200,116 292,116 316,100" fill="none" stroke="' + line + '" stroke-width="5" opacity=".35" stroke-linecap="round"/>';
      s += '<path d="M244,54 q2,-9 7,-10" fill="none" stroke="' + line + '" stroke-width="3" stroke-linecap="round"/>';
      s += '</g>';
      return { main: s };
    },
  });
  add('hat', {
    id: 'hasir', name: 'Hasır şapka', c: '#f27ea9',
    parts(ctx, c) {
      const straw = '#e6c98e', sl = '#b8964f';
      const weave = ctx.def('straw', '<pattern id="$ID" patternUnits="userSpaceOnUse" width="8" height="8"><rect width="8" height="8" fill="' + straw + '"/><path d="M0,4 L8,4 M4,0 L4,8" stroke="' + sl + '" stroke-width=".7" opacity=".55"/></pattern>');
      let s = '<ellipse cx="250" cy="106" rx="132" ry="30" fill="' + weave + '" stroke="' + sl + '" stroke-width="1.6"/>';
      s += '<path d="M188,104 C186,70 210,44 250,44 C290,44 314,70 312,104 C290,112 210,112 188,104Z" fill="' + weave + '" stroke="' + sl + '" stroke-width="1.6"/>';
      s += '<path d="M189,92 C214,100 286,100 311,92 L312,104 C290,112 210,112 188,104Z" fill="' + c + '" stroke="' + lineOf(c) + '" stroke-width="1.2"/>';
      s += '<g transform="translate(300 100)">' + bow(0, 0, 0.9, c, lineOf(c)) + '</g>';
      s += '<ellipse cx="250" cy="106" rx="132" ry="30" fill="none" stroke="#fff" stroke-width="1" opacity=".25"/>';
      return { main: s };
    },
  });
  add('hat', {
    id: 'kedi', name: 'Kedi kulağı', c: '#26232a',
    parts(ctx, c) {
      const line = lineOf(c);
      let s = '<path d="M182,140 C182,96 212,76 250,76 C288,76 318,96 318,140" fill="none" stroke="' + c + '" stroke-width="6" stroke-linecap="round"/>';
      const earS = '<path d="M196,98 L204,50 L234,80Z" fill="' + c + '" stroke="' + line + '" stroke-width="1.4" stroke-linejoin="round"/><path d="M204,90 L207,62 L225,81Z" fill="#f4a3c0"/>';
      s += earS + flipX(earS);
      return { main: s };
    },
  });
  add('hat', {
    id: 'cicek', name: 'Çiçek taç', noColor: true,
    parts() {
      let s = '<path d="M186,138 C188,104 214,86 250,86 C286,86 312,104 314,138" fill="none" stroke="#5ea36b" stroke-width="3"/>';
      const cols = ['#f7a8c4', '#ffffff', '#ffd75e', '#c7a6ef', '#f27ea9'];
      const fl = (x, y, r, col) => { let o = ''; for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180 - Math.PI / 2; o += '<circle cx="' + f(x + Math.cos(a) * r) + '" cy="' + f(y + Math.sin(a) * r) + '" r="' + f(r * 0.72) + '" fill="' + col + '" stroke="' + tone(col, -0.2) + '" stroke-width=".7"/>'; } return o + '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r * 0.5) + '" fill="#ffc94a"/>'; };
      const pts = bez([188, 134], [192, 100], [218, 86], [250, 86], 4).concat(bez([250, 86], [282, 86], [308, 100], [312, 134], 4).slice(1));
      pts.forEach(([x, y], i) => {
        s += '<ellipse cx="' + f(x + 8) + '" cy="' + f(y - 2) + '" rx="7" ry="3" fill="#6fb37a" transform="rotate(' + (i * 40) + ' ' + f(x + 8) + ' ' + f(y - 2) + ')"/>';
        s += fl(x, y, i % 2 ? 6 : 7.5, cols[i % cols.length]);
      });
      return { main: s };
    },
  });
  add('hat', {
    id: 'duvak', name: 'Duvak', noColor: true,
    parts() {
      const veil = 'M250,84 C210,84 186,110 176,150 C160,240 136,420 112,640 C140,668 200,680 250,682 C300,680 360,668 388,640 C364,420 340,240 324,150 C314,110 290,84 250,84Z';
      const behind = '<path d="' + veil + '" fill="#ffffff" opacity=".5" stroke="#e6e0e8" stroke-width="1.4"/>' + strokeP('M116,636 C150,664 200,676 250,678 C300,676 350,664 384,636', '#e9dfe6', 2.4, 0.9);
      let main = '<path d="M206,104 C220,94 236,90 250,90 C264,90 280,94 294,104" fill="none" stroke="#f3ece4" stroke-width="6" stroke-linecap="round"/>';
      for (const [x, y] of bez([208, 102], [222, 92], [238, 89], [250, 89], 5).concat(bez([250, 89], [262, 89], [278, 92], [292, 102], 5).slice(1))) main += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="2.6" fill="#fffaf2" stroke="#cfc2b4" stroke-width=".6"/>';
      main += '<path d="M190,120 C200,200 220,300 236,330 M310,120 C300,200 280,300 264,330" fill="none" stroke="#fff" stroke-width="1" opacity=".35"/>';
      return { behind, main };
    },
  });

  add('glasses', {
    id: 'gunes', name: 'Güneş gözlüğü', c: '#26232a',
    parts(ctx, c) {
      const lens = ctx.def('lens', '<linearGradient id="$ID" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2230"/><stop offset="1" stop-color="#6a5070"/></linearGradient>');
      const one = '<path d="M243,176 C237,170 218,169 205,171 C199,171 195,168 192,165 C194,179 199,192 214,196 C229,199 241,194 243,186Z" fill="' + lens + '" opacity=".92" stroke="' + c + '" stroke-width="3" stroke-linejoin="round"/><path d="M212,178 l10,10" stroke="#fff" stroke-width="2.2" opacity=".35" stroke-linecap="round"/><path d="M192,166 L184,170" stroke="' + c + '" stroke-width="3" stroke-linecap="round"/>';
      return { main: both(one) + '<path d="M243,179 Q250,175 257,179" fill="none" stroke="' + c + '" stroke-width="3"/>' };
    },
  });
  add('glasses', {
    id: 'kalp', name: 'Kalp gözlük', c: '#e8336e',
    parts(ctx, c) {
      const one = heart(225, 181, 15, '#ff8fbd', c).replace('/>', ' opacity=".85" stroke-width="2.6"/>') + '<path d="M215,176 l6,7" stroke="#fff" stroke-width="2" opacity=".5" stroke-linecap="round"/><path d="M200,176 L186,172" stroke="' + c + '" stroke-width="2.6" stroke-linecap="round"/>';
      return { main: both(one) + '<path d="M243,178 Q250,174 257,178" fill="none" stroke="' + c + '" stroke-width="2.6"/>' };
    },
  });
  add('glasses', {
    id: 'yuvarlak', name: 'Yuvarlak', noColor: true,
    parts() {
      const one = '<circle cx="225" cy="183" r="16" fill="#fff" fill-opacity=".14" stroke="' + GOLD_L + '" stroke-width="2.2"/><path d="M215,175 a12,12 0 0,1 9,-4" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/><path d="M209,180 L186,174" stroke="' + GOLD_L + '" stroke-width="2" stroke-linecap="round"/>';
      return { main: both(one) + '<path d="M241,181 Q250,176 259,181" fill="none" stroke="' + GOLD_L + '" stroke-width="2"/>' };
    },
  });

  // çantalar: izleyicinin solundaki elde (sap elin arkasından geçer)
  add('bag', {
    id: 'el', name: 'El çantası', c: '#f06ba0',
    parts(ctx, c) {
      const line = lineOf(c);
      let s = '<path d="M114,654 C112,618 126,598 138,598 C150,598 164,618 162,654" fill="none" stroke="' + tone(c, -0.15) + '" stroke-width="5" stroke-linecap="round"/>';
      s += paint(ctx, 'M104,652 L172,652 C176,672 178,694 178,714 C178,720 174,724 168,724 L108,724 C102,724 98,720 98,714 C98,694 100,672 104,652Z', c, { line });
      s += paint(ctx, 'M104,652 L172,652 L170,674 C154,684 122,684 106,674Z', tone(c, -0.04), { line, flat: true });
      s += '<rect x="132" y="674" width="12" height="9" rx="2" fill="' + GOLD + '" stroke="' + GOLD_L + '" stroke-width=".9"/>';
      return { main: s };
    },
  });
  add('bag', {
    id: 'kalp', name: 'Kalp çanta', c: '#d7263d',
    parts(ctx, c) {
      let s = '<path d="M118,668 C118,630 128,604 138,602 C148,604 158,630 158,668" fill="none" stroke="' + GOLD + '" stroke-width="2.6" stroke-dasharray="4 2.4" stroke-linecap="round"/>';
      s += heart(138, 694, 30, c, lineOf(c));
      s += heart(138, 694, 30, W.shade(ctx), null);
      s += '<path d="M124,676 q6,-6 12,-2" fill="none" stroke="#fff" stroke-width="2.4" opacity=".45" stroke-linecap="round"/>';
      return { main: s };
    },
  });
  add('bag', {
    id: 'hasir', name: 'Hasır çanta', c: '#f27ea9',
    parts(ctx, c) {
      const straw = '#e6c98e', sl = '#b8964f';
      const weave = ctx.def('straw', '<pattern id="$ID" patternUnits="userSpaceOnUse" width="8" height="8"><rect width="8" height="8" fill="' + straw + '"/><path d="M0,4 L8,4 M4,0 L4,8" stroke="' + sl + '" stroke-width=".7" opacity=".55"/></pattern>');
      let s = '<path d="M116,660 C114,620 128,600 138,600 C148,600 162,620 160,660" fill="none" stroke="' + sl + '" stroke-width="4"/>';
      s += '<path d="M100,656 L176,656 L172,700 C170,720 156,730 138,730 C120,730 106,720 104,700Z" fill="' + weave + '" stroke="' + sl + '" stroke-width="1.6"/>';
      s += '<path d="M100,656 L176,656 L175,666 L101,666Z" fill="' + tone(straw, -0.06) + '" stroke="' + sl + '" stroke-width="1.2"/>';
      s += '<circle cx="160" cy="672" r="7" fill="' + c + '"/><circle cx="153" cy="668" r="5" fill="' + tone(c, 0.12) + '"/>';
      return { main: s };
    },
  });
  add('bag', {
    id: 'kapitone', name: 'Kapitone', c: '#26232a',
    parts(ctx, c) {
      const line = lineOf(c);
      let s = '<path d="M112,660 C110,622 126,600 138,600 C150,600 166,622 164,660" fill="none" stroke="' + GOLD + '" stroke-width="2.6" stroke-dasharray="4 2.4" stroke-linecap="round"/>';
      s += paint(ctx, 'M104,656 L172,656 L172,712 C172,716 168,720 164,720 L112,720 C108,720 104,716 104,712Z', c, { line });
      let q = '';
      for (let i = -3; i <= 4; i++) q += 'M' + (104 + i * 16) + ',656 L' + (104 + i * 16 + 64) + ',720 M' + (172 - i * 16) + ',656 L' + (172 - i * 16 - 64) + ',720 ';
      s += '<clipPath id="' + ctx.id('qclip') + '"><path d="M104,656 L172,656 L172,720 L104,720Z"/></clipPath><path d="' + q + '" stroke="' + tone(c, lum(c) < 0.25 ? 0.18 : -0.15) + '" stroke-width="1.1" clip-path="url(#' + ctx.id('qclip') + ')"/>';
      s += '<path d="M104,656 L172,656 L170,676 C154,682 122,682 106,676Z" fill="' + c + '" stroke="' + line + '" stroke-width="1.4"/>';
      s += '<rect x="131" y="672" width="14" height="9" rx="2" fill="' + GOLD + '" stroke="' + GOLD_L + '" stroke-width=".9"/>';
      return { main: s };
    },
  });

  // =================== BEBEĞİ ÇİZ ===================
  const CATS = ['top', 'bottom', 'dress', 'jacket', 'shoes', 'necklace', 'earrings', 'wrist', 'hat', 'glasses', 'bag'];
  const find = (cat, id) => (id ? ITEMS[cat].find((i) => i.id === id) || null : null);
  const colorOf = (look, cat, item) => (look.colors && look.colors[cat + ':' + item.id]) || item.c || '#ffffff';
  // dar pantolon çizmenin içine girer: çizme pantolonun üstüne çizilir
  function tucked(look) {
    const b = find('bottom', look.bottom), sh = find('shoes', look.shoes);
    return b && sh && sh.boot && (b.tuck === 'all' || (b.tuck === 'tall' && sh.boot === 'tall')) ? sh : null;
  }
  // çizme ağzının biraz altından kesen alan (sol yarının noktaları aynalanır)
  function tuckClip(ctx, sh) {
    const L = sh.bootTop, y0 = L[0][1];
    const pts = [[-2000, -2000], [2500, -2000], [2500, y0], ...L.map(([x, y]) => [mx(x), y]), ...L.slice().reverse(), [-2000, y0]];
    return ctx.def('tuck' + sh.id, '<clipPath id="$ID"><path d="M' + pts.map((q) => f(q[0]) + ',' + f(q[1])).join(' L') + 'Z"/></clipPath>');
  }
  function render(look, prefix) {
    const ctx = D.Ctx(prefix || 'd');
    const bug = !!(look.bug && D.BUG); // böcek hâli (bug.js): araya kanat, kol, anten katmanları girer
    const H = D.hairDefs(ctx, look.hairColor);
    const hair = D.HAIRS[look.hair] || D.HAIRS.dalgali;
    const lip = D.LIPS[look.lip] || D.LIPS.murdum, sh = D.SHADOWS[look.shadow] || D.SHADOWS.duman, bl = D.BLUSH[look.blush] || D.BLUSH.pembe;
    const mk = { lip: lip.c, eye: sh.c, eyeId: look.shadow, blush: bl.c, blushId: look.blush };
    const P = {};
    for (const cat of CATS) { const it = find(cat, look[cat]); if (it) P[cat] = it.parts(ctx, colorOf(look, cat, it)) || {}; }
    const L = (cat, layer) => (P[cat] && P[cat][layer]) || '';
    const every = (layer) => CATS.map((c) => L(c, layer)).join('');
    const tuck = tucked(look);
    const out = [
      every('behind'), hair.back(ctx, H), bug ? D.BUG.wings(ctx) : '', every('back'),
      bug ? D.BUG.extraArms(ctx) : '', // fazladan kollar gövdenin arkasından çıkar
      D.body(ctx), D.face(ctx, mk),
      !look.top && !look.dress ? D.base(ctx, 'top') : '',
      !look.bottom && !look.dress ? D.base(ctx, 'bottom') : '',
      ...(tuck ? ['<g clip-path="' + tuckClip(ctx, tuck) + '">' + L('bottom', 'main') + '</g>', L('shoes', 'main')] : [L('shoes', 'main'), L('bottom', 'main')]), L('top', 'main'), L('dress', 'main'), L('necklace', 'main'), L('jacket', 'main'), L('bag', 'main'),
      D.arms(ctx, D.nailSpec(look)),
      L('top', 'sleeves'), L('dress', 'sleeves'), L('jacket', 'sleeves'), L('wrist', 'main'),
      hair.front(ctx, H),
      L('earrings', 'main'), L('glasses', 'main'), L('hat', 'main'), every('front'),
      bug ? D.BUG.antennae(D.PET_MOTION !== false) + (look.hat ? '' : D.BUG.bow()) : '',
      look.pet && D.renderPet ? D.renderPet(ctx, look) : '', // Fostır, bebeğin yanında
    ];
    return { defs: ctx.defs(), body: out.join('') };
  }
  // Tek parçanın küçük resmi için: sadece o parçanın katmanları
  function renderItem(cat, item, color, prefix) {
    const ctx = D.Ctx(prefix);
    const p = item.parts(ctx, color) || {};
    const body = (p.behind || '') + (p.back || '') + (p.main || '') + (p.sleeves || '') + (p.front || '');
    return { defs: ctx.defs(), body };
  }
  D.CATS = CATS; D.find = find; D.colorOf = colorOf; D.render = render; D.renderItem = renderItem;

  D.ITEMS = ITEMS;
  D.H = { scallops, btn, stitch, band, bow, heart, cuff, ribs, sleeves };
})();
