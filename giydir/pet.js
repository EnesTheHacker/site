/* Mina Giydirmece — Fostır: bebeğin kedisi. Kedi de kıyafetleri de SVG.
   Koordinatlar kedinin kendi kutusunda: (0,0) kedinin oturduğu yerin ortası, yukarısı eksi y.
   Sahnede bebeğin sağında, yerde oturur (AT). Kimliklerin hepsi "fs" ile başlar. */
(function () {
  'use strict';
  const D = window.DOLL;
  const { f, sp, tone, lineOf } = D;
  const AT = { x: 452, y: 990 };

  // ---------- yardımcılar ----------
  // sol yarıdan (x≤0, yukarıdan aşağı) simetrik kapalı şekil
  function sym0(left) {
    const right = left.filter((p) => p[0] !== 0).map(([x, y, c]) => [-x, y, c]).reverse();
    return left.concat(right);
  }
  const mirP = (pts) => pts.map(([x, y, c]) => [-x, y, c]);
  const flip = (s) => '<g transform="scale(-1,1)">' + s + '</g>';
  const both = (s) => s + flip(s);
  function pth(d, fill, stroke, sw, more) {
    let s = '<path d="' + d + '" fill="' + (fill || 'none') + '"';
    if (stroke) s += ' stroke="' + stroke + '" stroke-width="' + (sw || 1.6) + '" stroke-linejoin="round" stroke-linecap="round"';
    return s + (more ? ' ' + more : '') + '/>';
  }
  const circ = (x, y, r, fill, more) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>';
  const ell = (x, y, rx, ry, fill, more) => '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>';
  const clipG = (ctx, id, d, inner) => '<g clip-path="' + ctx.def(id, '<clipPath id="$ID"><path d="' + d + '"/></clipPath>') + '">' + inner + '</g>';
  const line = (c, w) => 'stroke="' + c + '" stroke-width="' + w + '"';

  // tüy kenarı: noktaların arasına küçük dalgalar ekler (renk lekelerinin sınırı için)
  function furry(pts, amp) {
    const out = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      out.push(a);
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len > 70) continue; // dışarıda kalan uzun kenarlar
      const k = Math.round(len / 6);
      for (let j = 1; j < k; j++) {
        const t = j / k, s = (j % 2 ? 1 : -1) * amp;
        out.push([a[0] + dx * t - (dy / len) * s, a[1] + dy * t + (dx / len) * s]);
      }
    }
    return out;
  }
  // tüylü yuvarlak (ponpon)
  function fluff(cx, cy, r, n, amp) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, rr = r + (i % 2 ? amp : -amp * 0.4);
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return sp(pts);
  }
  // Catmull-Rom eğrisini sık noktalara çevirir (kuyruk boyunca ölçmek için)
  function dense(pts, k) {
    const n = pts.length, out = [];
    const P = (i) => pts[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      for (let j = 0; j < k; j++) {
        const t = j / k, t2 = t * t, t3 = t2 * t;
        const q = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([q(p0[0], p1[0], p2[0], p3[0]), q(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(pts[n - 1]);
    return out;
  }
  const poly = (pts) => 'M' + pts.map((p) => f(p[0]) + ',' + f(p[1])).join(' L');
  function heartD(x, y, s) {
    const X = (v) => f(x + v * s), Y = (v) => f(y + v * s);
    return 'M' + X(0) + ',' + Y(0.9) + ' C' + X(-0.2) + ',' + Y(0.6) + ' ' + X(-1) + ',' + Y(0.15) + ' ' + X(-1) + ',' + Y(-0.35) +
      ' C' + X(-1) + ',' + Y(-0.85) + ' ' + X(-0.35) + ',' + Y(-1.05) + ' ' + X(0) + ',' + Y(-0.55) +
      ' C' + X(0.35) + ',' + Y(-1.05) + ' ' + X(1) + ',' + Y(-0.85) + ' ' + X(1) + ',' + Y(-0.35) +
      ' C' + X(1) + ',' + Y(0.15) + ' ' + X(0.2) + ',' + Y(0.6) + ' ' + X(0) + ',' + Y(0.9) + 'Z';
  }
  function flower(x, y, r, col) {
    let s = '';
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
      s += circ(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, col, line(tone(col, -0.25), 0.7));
    }
    return s + circ(x, y, r * 0.36, '#ffd75e', line('#d9a520', 0.7));
  }
  const paw = (x, y, c) => ell(x, y + 2.4, 3.7, 3, c) + circ(x - 3.8, y - 2, 1.45, c) + circ(x, y - 3.6, 1.45, c) + circ(x + 3.8, y - 2, 1.45, c);
  const gold = (ctx) => ctx.def('fsgold', '<radialGradient id="$ID" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fff3b8"/><stop offset=".45" stop-color="#ecc04f"/><stop offset="1" stop-color="#b07f1f"/></radialGradient>');
  const knit = (ctx, c) => ctx.def('fsknit' + c.slice(1), '<pattern id="$ID" width="4.5" height="9" patternUnits="userSpaceOnUse"><path d="M2.25,0 V9" stroke="' + tone(c, -0.13) + '" stroke-width="1.2" opacity=".55"/></pattern>');
  const zigzag = (x0, x1, y, h, step) => { let d = 'M' + x0 + ',' + y; for (let x = x0 + step, k = 1; x <= x1; x += step, k++) d += ' L' + x + ',' + (k % 2 ? y - h : y); return d; };

  // ---------- Fostır'ın renkleri: tekir, turuncu lekeli, beyaz ağız, göğüs ve patiler ----------
  const FUR = {
    w: '#fdf9f4', wS: '#e6dbd0',
    o: '#e8a15b', oL: '#f4c288', oD: '#c4742f',
    t: '#9a8364', tL: '#b5a080', tD: '#3b2f26',
    tip: '#2a221e', line: '#5a4232',
    nose: '#f1a1a9', ear: '#f6bfc4',
  };
  function grads(ctx) {
    return {
      w: ctx.def('fsw', '<radialGradient id="$ID" cx=".45" cy=".35" r=".8"><stop offset=".5" stop-color="' + FUR.w + '"/><stop offset="1" stop-color="' + FUR.wS + '"/></radialGradient>'),
      wv: ctx.def('fswv', '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + FUR.wS + '"/><stop offset=".3" stop-color="' + FUR.w + '"/><stop offset=".7" stop-color="' + FUR.w + '"/><stop offset="1" stop-color="' + FUR.wS + '"/></linearGradient>'),
      shade: ctx.def('fsshade', '<radialGradient id="$ID" cx=".5" cy=".42" r=".62"><stop offset=".6" stop-color="#5a3420" stop-opacity="0"/><stop offset="1" stop-color="#5a3420" stop-opacity=".2"/></radialGradient>'),
    };
  }

  // ---------- kedinin şekilleri ----------
  const HEAD = sym0([[0, -197], [-26, -194], [-45, -185], [-56, -169], [-61, -152], [-63.5, -140, 1], [-58.5, -135.5], [-62, -127, 1], [-55, -121], [-47, -111], [-33, -103], [-17, -99], [0, -98]]);
  const EAR = [[-57, -160], [-60.5, -192], [-56.5, -221], [-51, -230], [-44.5, -225], [-31, -209], [-15, -194], [-34, -176]];
  const EAR_IN = [[-51.5, -174], [-53.5, -200], [-50.5, -217], [-46.5, -219], [-36.5, -206], [-24.5, -194], [-38, -182]];
  const EYE = [[-11, -147], [-15, -159], [-25, -165.5], [-36, -162], [-41.5, -152.5], [-37, -140], [-26, -135], [-16, -139]];
  // yüzün renkli bölgesi; arada beyaz akıtma, altta beyaz ağız ve çene
  const BLAZE_L = [[0, -181, 1], [-3.5, -170], [-7.5, -158], [-11, -148], [-16, -139.5]];
  const CHEEK_L = [[-24, -135], [-36, -133.5], [-50, -131.5], [-66, -129], [-95, -128]];
  const COLORED = furry([[-95, -255], [95, -255], ...mirP(CHEEK_L).reverse(), ...mirP(BLAZE_L).reverse(), ...BLAZE_L.slice(1), ...CHEEK_L], 1.2);
  // alnın sağ yarısı ve sağ göz çevresi turuncu
  const ORANGE = furry([[-1, -255], [3, -214], [-2.5, -199], [1.5, -189], [0, -181], [0, -100], [120, -100], [120, -255]], 1.2);
  const TORSO = sym0([[0, -110], [-25, -108], [-39, -100], [-47, -84], [-50, -64], [-51, -44], [-49, -24], [-43, -8], [-30, -2], [0, -1]]);
  const TORSO_T = furry([[-100, -125], [-19, -125], [-21, -104], [-28, -88], [-33, -70], [-37, -50], [-42, -30], [-48, -8], [-60, 2], [-100, 2]], 1.4);
  const TORSO_O = furry([[100, -125], [17, -125], [21, -102], [29, -86], [36, -76], [58, -72], [100, -76]], 1.4);
  const HAUNCH = [[-38, -70], [-55, -66], [-70, -54], [-79, -34], [-79, -15], [-71, -4], [-55, -1], [-40, -4], [-33, -18], [-32, -44]];
  const HAUNCH_W = furry([[-95, -24], [-70, -27], [-52, -23], [-40, -13], [-31, 4], [-95, 4]], 1.3);
  const HAUNCH_O = furry([[-95, -82], [-28, -82], [-33, -58], [-46, -50], [-62, -45], [-95, -48]], 1.3);
  const HPAW = [[-77, -5.5], [-73.5, -11.5], [-62, -14], [-50, -11.5], [-45.5, -5.5], [-50, -1], [-62, 0.3], [-73.5, -1]];
  const LEG = [[-29, -84], [-29.3, -60], [-28.8, -36], [-29, -17], [-24.5, -11], [-10, -11], [-5.5, -17], [-5.5, -40], [-6, -62], [-7.5, -84]];
  const LEG_T = furry([[-40, -92], [-22, -92], [-23.5, -72], [-26, -58], [-40, -56]], 1.1);
  const FPAW = [[-31, -8], [-27.5, -14.5], [-17, -16.5], [-6.5, -14.5], [-3.5, -8], [-7, -1.8], [-17, -0.3], [-27, -1.8]];
  const TAIL = [[44, -16], [62, -13], [80, -19], [94, -37], [100, -61], [97, -85], [88, -101], [77, -108], [69, -105]];
  const STR = {
    head: 'M-7,-197 C-8,-191 -8.5,-186 -6.5,-181 M-16,-195 C-18.5,-189 -18.5,-182 -15.5,-176 M-26,-191 C-28.5,-186 -28.5,-180 -26.5,-175 M-41.5,-153 C-46,-153.5 -51,-155.5 -56,-159 M-42,-145 C-47,-145 -53,-143 -58,-139',
    torso: 'M-44,-88 C-40,-86 -36,-85 -32,-86 M-47,-72 C-43,-70 -39,-69 -35,-70 M-49,-56 C-45,-54 -41,-53 -38,-54 M-50,-40 C-47,-38 -44,-37 -41,-38',
    haunch: 'M-77,-38 C-73,-44 -67,-48 -59,-49 M-79,-27 C-75,-33 -69,-36 -61,-37',
    leg: 'M-29.5,-78 C-27,-77 -25,-77 -23,-78 M-29.5,-69 C-27.5,-68 -26,-68 -24.5,-69 M-29.5,-61 C-28,-60.5 -27,-60.5 -26,-61',
  };

  function ear(fill, dark) {
    return pth(sp(EAR), fill, FUR.line, 1.7) +
      pth('M-58.5,-178 C-59,-190 -58,-201 -55.5,-210', null, dark, 2.4, 'opacity=".45"') +
      pth(sp(EAR_IN), FUR.ear) +
      pth('M-49,-188 C-48.5,-197 -48,-204 -47.5,-211 M-41,-189 C-40.5,-196 -40.5,-201 -41,-207', null, '#fff', 1.2, 'opacity=".9"');
  }
  function face(ctx, anim) {
    const iris = ctx.def('fsiris', '<radialGradient id="$ID" cx=".5" cy=".58" r=".6"><stop offset="0" stop-color="#efe489"/><stop offset=".5" stop-color="#c9c252"/><stop offset="1" stop-color="#7c872c"/></radialGradient>');
    const eyeD = sp(EYE);
    const one = pth(eyeD, iris) + ell(-25.5, -150.5, 7.2, 11.5, '#1c1512') + pth(eyeD, null, '#2b1e18', 1.7) +
      pth(sp([[-11.5, -147.5], [-15, -159.5], [-25, -166], [-36, -162.5], [-42, -152.5]], false), null, '#2b1e18', 2.6);
    let eyes = one + flip(one) + circ(-30, -156.5, 3.6, '#fff') + circ(-21, -144.5, 1.7, '#fff', 'opacity=".85"') + circ(20, -156.5, 3.6, '#fff') + circ(29, -144.5, 1.7, '#fff', 'opacity=".85"');
    if (anim) eyes = '<g transform="translate(0,-150)"><g><animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 .1;1 1" keyTimes="0;.93;.96;1" dur="4.6s" repeatCount="indefinite"/><g transform="translate(0,150)">' + eyes + '</g></g></g>';
    let s = eyes;
    s += both(ell(-37, -126.5, 8, 4.4, '#f59aa6', 'opacity=".32"'));
    // burun, ağız
    s += pth(sp([[-7.5, -131.5], [0, -132.6], [7.5, -131.5], [2.2, -125], [0, -124], [-2.2, -125]]), FUR.nose, '#bb6f78', 1.1);
    s += pth('M-3,-130.5 C-1.5,-131.1 1.5,-131.1 3,-130.5', null, '#fff', 1, 'opacity=".55"');
    s += pth('M0,-124 L0,-119.5 C-2,-115 -7,-114 -10.5,-117 M0,-119.5 C2,-115 7,-114 10.5,-117', null, '#6e4740', 1.5);
    // bıyıklar
    s += both(circ(-7, -119.5, 0.9, '#8b6a5e', 'opacity=".55"') + circ(-10.5, -121, 0.9, '#8b6a5e', 'opacity=".55"') + circ(-9.5, -116.5, 0.9, '#8b6a5e', 'opacity=".55"'));
    const wh = 'M-16,-121 C-30,-124 -46,-128 -67,-131 M-17,-117 C-32,-117.5 -49,-117 -69,-114.5 M-16,-113 C-30,-110 -45,-105.5 -63,-99';
    s += both(pth(wh, null, '#6f5a4f', 2.4, 'opacity=".22"') + pth(wh, null, '#fff', 1.2));
    return s;
  }
  function head(ctx, G, anim) {
    const hd = sp(HEAD), col = sp(COLORED);
    let s = ear(FUR.t, FUR.tD) + flip(ear(FUR.o, FUR.oD));
    s += pth(hd, G.w);
    let inner = pth(col, FUR.t);
    inner += clipG(ctx, 'fscol', col, pth(sp(ORANGE), FUR.o) + pth(STR.head, null, FUR.tD, 3, 'opacity=".8"') + flip(pth(STR.head, null, FUR.oD, 2.8, 'opacity=".5"')));
    inner += pth(hd, G.shade);
    s += clipG(ctx, 'fshead', hd, inner);
    s += pth(hd, null, FUR.line, 1.8);
    s += both(pth('M-58,-134 C-54,-133 -51,-131 -49,-128', null, FUR.wS, 1.3));
    return s + face(ctx, anim);
  }
  function torso(ctx, G) {
    const d = sp(TORSO);
    const side = pth(sp(TORSO_T), FUR.t) + pth(STR.torso, null, FUR.tD, 3, 'opacity=".8"');
    let inner = pth(d, G.wv) + side + flip(side) + pth(sp(TORSO_O), FUR.o) + pth(d, G.shade);
    const s = clipG(ctx, 'fstorso', d, inner) + pth(d, null, FUR.line, 1.8);
    return s + pth('M0,-72 C0.6,-52 0.6,-30 0,-12', null, FUR.wS, 4);
  }
  function haunch(ctx, orange) {
    const d = sp(HAUNCH);
    let inner = pth(d, FUR.t) + pth(STR.haunch, null, FUR.tD, 3.2, 'opacity=".8"');
    if (orange) inner += pth(sp(HAUNCH_O), FUR.o);
    inner += pth(sp(HAUNCH_W), FUR.w) + pth(d, grads(ctx).shade);
    return clipG(ctx, 'fshaunch', d, inner) + pth(d, null, FUR.line, 1.8);
  }
  const hindPaw = () => pth(sp(HPAW), FUR.w, FUR.line, 1.6) + pth('M-66,-1 C-66.5,-4 -66,-6.5 -65,-8 M-58,-1 C-58.5,-4 -58,-6.5 -57,-8', null, FUR.wS, 1.3);
  function frontLeg(ctx, G) {
    const d = sp(LEG);
    let s = clipG(ctx, 'fsleg', d, pth(d, G.wv) + pth(sp(LEG_T), FUR.t) + pth(STR.leg, null, FUR.tD, 2.4, 'opacity=".8"') + pth(d, G.shade));
    s += pth(sp([[-29, -76], [-29.3, -60], [-28.8, -36], [-29, -17], [-24.5, -11]], false), null, FUR.line, 1.7);
    s += pth(sp([[-10, -11], [-5.5, -17], [-5.5, -40], [-6, -62], [-7, -74]], false), null, FUR.line, 1.7);
    s += pth(sp(FPAW), FUR.w, FUR.line, 1.6);
    return s + pth('M-21.5,-1.5 C-22,-4.5 -21.5,-7 -20.5,-8.5 M-12.5,-1.5 C-12,-4.5 -12.5,-7 -13.5,-8.5', null, FUR.wS, 1.3);
  }
  // göğüs tüyü: ön bacakların üstünü örter, alt kenarı tüy tüy
  const BIB_EDGE = [[-28.5, -86], [-27, -78], [-23.5, -72.5, 1], [-18.5, -77.5], [-13.5, -71.5, 1], [-9, -76.5], [-4.5, -70.5, 1], [0, -75.5], [4.5, -70.5, 1], [9, -76.5], [13.5, -71.5, 1], [18.5, -77.5], [23.5, -72.5, 1], [27, -78], [28.5, -86]];
  function bib() {
    const d = sp([[0, -106], [-21, -105], [-27.5, -97], ...BIB_EDGE, [27.5, -97], [21, -105]]);
    return pth(d, FUR.w) + pth(sp(BIB_EDGE, false), null, FUR.wS, 1.3) + pth('M-14,-93 L-11,-87 M-4,-95 L-2,-88.5 M5,-94 L3.5,-88 M14,-92 L11.5,-86.5 M-19,-84 L-16.5,-79 M18,-84 L16,-79', null, FUR.wS, 1.2);
  }
  function tail(anim) {
    const pts = dense(TAIL, 10);
    let len = 0;
    const acc = [0];
    for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc.push(len); }
    const k = Math.max(1, acc.findIndex((a) => a > len - 15));
    const d = poly(pts), end = pts[pts.length - 1];
    let s = pth(d, null, FUR.line, 18.4) + pth(d, null, FUR.t, 15);
    s += '<path d="' + d + '" fill="none" stroke="' + FUR.tD + '" stroke-width="15" stroke-dasharray="5 8" stroke-dashoffset="-6" opacity=".78"/>';
    s += '<path d="' + poly(pts.slice(k - 1)) + '" fill="none" stroke="' + FUR.tip + '" stroke-width="15" stroke-linejoin="round"/>' + circ(end[0], end[1], 7.5, FUR.tip);
    if (anim) s = '<g><animateTransform attributeName="transform" type="rotate" values="0 46 -15;-5 46 -15;0 46 -15;4 46 -15;0 46 -15" dur="3.6s" repeatCount="indefinite"/>' + s + '</g>';
    return s;
  }

  // Bütün kedi. L: kıyafetlerin katmanları (behind, back, main, nape, neck, glasses, hat)
  function catSvg(ctx, L, anim, noTail) {
    const G = grads(ctx);
    const lay = (k) => L[k] || '';
    let s = ell(4, -1, 92, 9, '#4a1f35', 'opacity=".16"');
    s += lay('behind');
    if (!noTail) s += tail(anim);
    s += haunch(ctx, true) + flip(haunch(ctx, false));
    s += torso(ctx, G);
    s += lay('back');
    s += hindPaw() + flip(hindPaw());
    s += frontLeg(ctx, G) + flip(frontLeg(ctx, G));
    s += bib();
    s += lay('main') + lay('nape') + lay('neck');
    s += head(ctx, G, anim);
    return s + lay('glasses') + lay('hat');
  }

  // ---------- kedi kıyafetleri ----------
  const BODY_SW = sym0([[0, -111], [-22, -111], [-36, -106], [-46.5, -96], [-52, -80], [-54, -62], [-54, -51], [-47.5, -46.5], [-30, -47.5], [0, -47.5]]);
  const SLEEVE = [[-32, -83, 1], [-32.5, -62], [-32, -45, 1], [-2.5, -45, 1], [-3, -62], [-3, -83, 1]];
  const CUFF = [[-32.2, -52.5, 1], [-32.3, -45, 1], [-2.4, -45, 1], [-2.7, -52.5, 1]];
  // kazak gibi giysiler: gövde, isteğe bağlı kollar, bel lastiği, desen bandı
  function sweater(ctx, c, o) {
    const l = lineOf(c), d = sp(BODY_SW);
    let s = pth(d, ctx.fill(c), l, 1.6);
    if (o.knit) s += pth(d, knit(ctx, c));
    if (o.hem !== false) s += clipG(ctx, 'fshem', d, pth('M-60,-54 H60 V-40 H-60Z', tone(c, -0.07)) + pth('M-60,-54 H60 V-40 H-60Z', knit(ctx, c))) + pth(d, null, l, 1.6);
    const band = o.band ? pth('M-70,-71 H70 M-70,-60.5 H70', null, o.band, 1.5) + pth(zigzag(-70, 70, -63, 4.5, 4.5), null, o.band, 1.4) : '';
    if (band) s += clipG(ctx, 'fsbody', d, band);
    if (o.sleeves) {
      const sc = o.sleeveC || c, sl = sp(SLEEVE);
      let one = pth(sl, ctx.fill(sc)) + (o.knit ? pth(sl, knit(ctx, sc)) : '') + (band ? clipG(ctx, 'fssleeve', sl, band) : '');
      one += pth(sp([[-32, -80], [-32.5, -62], [-32, -45]], false), null, l, 1.6) + pth(sp([[-2.5, -45], [-3, -62], [-3, -80]], false), null, l, 1.6);
      one += pth('M-31,-81 C-23,-78.5 -12,-78.5 -4,-81', null, l, 1.2, 'opacity=".45"');
      one += pth(sp(CUFF), o.cuffC || tone(sc, -0.07), l, 1.4) + (o.knit ? pth(sp(CUFF), knit(ctx, sc)) : '');
      s += one + flip(one);
    }
    return s;
  }
  // tütünün tül katları: altı fistolu
  function tulle(w, top, bot, n, amp) {
    const pts = [[-w * 0.62, top, 1], [w * 0.62, top, 1], [w, (top + bot) / 2 + 3]];
    for (let i = 0; i <= n; i++) pts.push([w - (2 * w * i) / n, i % 2 ? bot + amp : bot - amp, i % 2 ? 0 : 1]);
    pts.push([-w, (top + bot) / 2 + 3]);
    return sp(pts);
  }
  const NECKBAND = 'M-34,-104 Q0,-88 34,-104 L34,-95 Q0,-79 -34,-95Z';
  const THINBAND = 'M-33,-101 Q0,-86 33,-101 L33,-97.5 Q0,-82.5 -33,-97.5Z';
  const LENS = [-25, -150.5];
  const bridge = (c, w) => pth('M-8,-154 Q0,-158.5 8,-154', null, c, w) + both(pth('M-42.3,-153.5 L-61,-149.5', null, c, w));

  const ITEMS = {
    pet: [{ id: 'fostir', name: 'Fostır', noColor: true, parts: () => ({}) }],
    petTop: [], petNeck: [], petHat: [], petGlasses: [],
  };

  ITEMS.petTop.push({
    id: 'kazak', name: 'Örgü kazak', c: '#e2536a',
    parts(ctx, c) {
      const l = lineOf(c);
      let main = sweater(ctx, c, { knit: true, sleeves: true, band: '#fff' });
      const col = 'M-34,-110 Q0,-92 34,-110 L34,-98 Q0,-80 -34,-98Z';
      main += pth(col, tone(c, 0.04), l, 1.5) + pth(col, knit(ctx, c));
      return { main };
    },
  }, {
    id: 'kapusonlu', name: 'Kapüşonlu', c: '#8fc9f0',
    parts(ctx, c) {
      const l = lineOf(c);
      let main = sweater(ctx, c, { sleeves: true }) + paw(0, -88.5, '#fff');
      const hood = sym0([[0, -127], [-30, -128], [-52, -123], [-63, -111], [-62, -99], [-50, -93], [-30, -96], [0, -97]]);
      const nape = pth(sp(hood), tone(c, -0.06), l, 1.6) + both(pth('M-56,-117 C-51,-108 -43,-102 -31,-99.5', null, l, 1.2, 'opacity=".55"'));
      const neck = both(pth('M-7,-99 C-7.5,-93 -8.5,-87 -8,-80.5', null, '#fff', 1.6) + '<rect x="-9.6" y="-81" width="3.2" height="5" rx="1.2" fill="' + tone(c, -0.3) + '"/>');
      return { main, nape, neck };
    },
  }, {
    id: 'tutu', name: 'Tütü elbise', c: '#f4a6c8',
    parts(ctx, c) {
      const l = lineOf(c);
      const bod = sp(sym0([[0, -111], [-22, -111], [-37, -105], [-46.5, -93], [-50.5, -77], [-51, -62], [-45, -57.5], [-24, -58.5], [0, -58.5]]));
      let main = pth(bod, ctx.fill(c), l, 1.6) + clipG(ctx, 'fsbod', bod, pth('M-60,-66 H60 V-50 H-60Z', tone(c, -0.12))) + pth(bod, null, l, 1.6);
      for (const [x, y] of [[-30, -90], [-18, -98], [18, -97], [31, -88], [-40, -76], [40, -78], [-9, -88], [10, -90], [-24, -80], [25, -81]]) main += circ(x, y, 1.3, '#fff', 'opacity=".85"');
      // bel fiyonku
      main += both(pth('M0,-62 C-4,-68 -11,-68.5 -11,-62.5 C-11,-56.5 -4,-57 0,-62Z', tone(c, -0.2), l, 1.1)) + circ(0, -62, 2.4, tone(c, -0.26));
      let back = pth(tulle(86, -66, -30, 12, 3.6), tone(c, 0.13), l, 1.2, 'fill-opacity=".92"');
      back += pth(tulle(74, -64, -37, 10, 3.2), tone(c, 0.05), l, 1.1, 'fill-opacity=".92"');
      for (const [x, y] of [[-70, -40], [-56, -48], [-44, -38], [46, -40], [58, -50], [70, -42], [-64, -56], [64, -58]]) back += circ(x, y, 1.1, '#fff', 'opacity=".9"');
      return { main, back };
    },
  }, {
    id: 'yagmurluk', name: 'Yağmurluk', c: '#ffd75e',
    parts(ctx, c) {
      const l = lineOf(c);
      const coat = sp(sym0([[0, -111], [-22, -111], [-36, -106], [-47, -96], [-53, -80], [-56, -60], [-57.5, -42], [-51, -36.5], [-30, -37.5], [0, -37.5]]));
      let main = pth(coat, ctx.fill(c), l, 1.6) + pth('M0,-97 V-38', null, l, 1.4);
      for (const y of [-86, -70, -54]) main += '<rect x="-5" y="' + (y - 1.8) + '" width="10" height="3.6" rx="1.8" fill="#8a5a3a" stroke="#5e3b24" stroke-width=".8"/>' + pth('M-7,' + y + ' H-5 M5,' + y + ' H7', null, '#5e3b24', 1);
      main += both(pth('M-48,-60 H-26 V-54.5 Q-37,-52.5 -48,-54.5Z', tone(c, -0.08), l, 1.3));
      main += pth('M-42,-94 C-46,-82 -48,-70 -48,-58', null, '#fff', 3, 'opacity=".45"') + pth('M43,-91 C45.5,-84 46.5,-78 46.5,-72', null, '#fff', 2, 'opacity=".3"');
      main += both(pth(sp([[-31, -105, 1], [-4, -99, 1], [-15, -86, 1]]), tone(c, 0.05), l, 1.4));
      return { main };
    },
  }, {
    id: 'denizci', name: 'Denizci', c: '#26345f',
    parts(ctx, c) {
      const l = lineOf(c);
      let main = sweater(ctx, '#fbf8f3', { sleeves: true, cuffC: c, hem: false });
      main += both(pth('M-32,-49 H-2.5', null, '#fff', 1.2));
      const lap = [[-15, -107], [-34, -109], [-48, -97, 1], [-41, -88], [-24, -81], [-1, -72, 1], [-6, -84], [-10.5, -97]];
      main += both(pth(sp(lap), ctx.fill(c), l, 1.4) + pth('M-43,-95.5 C-37,-89.5 -24,-83.5 -5,-76', null, '#fff', 1.4));
      main += pth('M-2.5,-73 L-7.5,-61 L-3,-62.5 L-0.5,-59.5Z', '#d7263d', '#9e1828', 1) + pth('M2.5,-73 L7,-61.5 L2.5,-63Z', '#d7263d', '#9e1828', 1);
      main += '<rect x="-4.6" y="-78.5" width="9.2" height="6.2" rx="2.2" fill="#d7263d" stroke="#9e1828" stroke-width="1.1"/>';
      return { main };
    },
  }, {
    id: 'pelerin', name: 'Pelerin', c: '#d7263d',
    parts(ctx, c) {
      const l = lineOf(c);
      const g = ctx.def('fscape' + c.slice(1), '<linearGradient id="$ID" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + tone(c, 0.06) + '"/><stop offset="1" stop-color="' + tone(c, -0.12) + '"/></linearGradient>');
      const cape = sp(sym0([[0, -106], [-26, -107], [-48, -99], [-66, -80], [-82, -50], [-93, -20], [-98, -3], [-84, 1], [-58, -1.5], [-30, 0.5], [0, -1]]));
      const behind = pth(cape, g, l, 1.6) + both(pth('M-62,-76 C-72,-52 -80,-28 -86,-4 M-50,-88 C-56,-60 -60,-34 -62,-6', null, tone(c, -0.16), 1.4, 'opacity=".7"'));
      const main = both(pth(sp([[-22, -109], [-38, -105], [-49.5, -95], [-55, -82, 1], [-47, -82], [-38, -91], [-25, -100]]), ctx.fill(c), l, 1.5));
      const neck = both(pth('M-5,-96 C-12,-98 -18,-100 -24,-103', null, '#e9bd45', 1.6)) + pth(heartD(0, -94, 5.5), gold(ctx), '#a87b25', 1.1);
      return { behind, main, neck };
    },
  });

  ITEMS.petNeck.push({
    id: 'tasma', name: 'Zilli tasma', c: '#e0218a',
    parts(ctx, c) {
      let neck = pth(NECKBAND, ctx.fill(c, 'd'), lineOf(c), 1.3) + pth('M-31,-99.5 Q0,-84 31,-99.5', null, tone(c, 0.3), 0.9, 'stroke-dasharray="2.5 2" opacity=".8"');
      neck += circ(0, -84.6, 2, 'none', line('#a87b25', 1.3)) + circ(0, -78.6, 6, gold(ctx), line('#9a6d1c', 1.2));
      neck += pth('M-3.6,-77.4 H3.6', null, '#7a5414', 1.2) + circ(0, -75.2, 1.1, '#7a5414') + circ(-2, -80.6, 1.5, '#fff', 'opacity=".8"');
      return { neck };
    },
  }, {
    id: 'papyon', name: 'Papyon', c: '#d7263d',
    parts(ctx, c) {
      const l = lineOf(c);
      let neck = pth(THINBAND, tone(c, -0.15));
      neck += both(pth('M-2,-90 L-14,-97 C-16.5,-92.5 -16.5,-86 -14,-81.5Z', ctx.fill(c), l, 1.3) + pth('M-12.5,-93.5 C-10,-91.5 -7,-90.5 -4,-90.2 M-12.5,-85.5 C-10,-87.5 -7,-88.8 -4,-89.4', null, tone(c, -0.18), 1, 'opacity=".8"'));
      neck += '<rect x="-3.6" y="-93.2" width="7.2" height="6.8" rx="1.8" fill="' + tone(c, -0.08) + '" ' + line(l, 1.2) + '/>';
      return { neck };
    },
  }, {
    id: 'fular', name: 'Fular', c: '#d7263d',
    parts(ctx, c) {
      const l = lineOf(c), tri = 'M-35,-103 Q0,-86 35,-103 L5,-63.5 Q0,-60 -5,-63.5Z';
      const dots = ctx.def('fsdots', '<pattern id="$ID" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.25" fill="#fff"/><circle cx="6" cy="6" r="1.25" fill="#fff"/></pattern>');
      let neck = pth(tri, ctx.fill(c), l, 1.3) + pth(tri, dots, null, 0, 'opacity=".9"') + pth('M-20,-90 L-3.5,-66 M19,-91 L4.5,-67', null, tone(c, -0.18), 1, 'opacity=".6"');
      neck += pth('M-35,-104 Q0,-87 35,-104 L35,-99 Q0,-82 -35,-99Z', tone(c, -0.1), l, 1.2);
      return { neck };
    },
  }, {
    id: 'kurdele', name: 'Kurdele', c: '#f27ea9',
    parts(ctx, c) {
      const l = lineOf(c);
      let neck = pth(THINBAND, c, l, 0.8);
      neck += both(pth('M-2,-88 L-11,-68 L-6,-70.5 L-3.5,-66.5 L0.5,-87Z', tone(c, -0.06), l, 1.2));
      neck += both(pth('M-1,-91 C-8,-102 -22,-103 -21,-92 C-20,-82 -8,-84 -1,-91Z', ctx.fill(c), l, 1.3) + pth('M-17,-96 C-13,-95.5 -8,-94 -4,-92', null, '#fff', 1.2, 'opacity=".5"'));
      neck += ell(0, -91, 4, 4.6, tone(c, -0.08), line(l, 1.2));
      return { neck };
    },
  }, {
    id: 'inci', name: 'İnci kolye', c: '#f6efe4',
    parts(ctx, c) {
      const pearl = ctx.def('fspearl' + c.slice(1), '<radialGradient id="$ID" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="' + c + '"/><stop offset="1" stop-color="' + tone(c, -0.2) + '"/></radialGradient>');
      let neck = '';
      for (let i = 0; i <= 12; i++) {
        const t = i / 12, x = -33 * (1 - t) * (1 - t) + 33 * t * t, y = -101 * ((1 - t) * (1 - t) + t * t) - 84 * 2 * (1 - t) * t;
        neck += circ(x, y, 3.1, pearl, line(tone(c, -0.28), 0.6));
      }
      return { neck: neck + pth(heartD(0, -84.5, 3.6), gold(ctx), '#a87b25', 0.9) };
    },
  });

  ITEMS.petHat.push({
    id: 'tac', name: 'Taç', c: '#f2c94c',
    parts(ctx, c) {
      const g = ctx.def('fscrown' + c.slice(1), '<linearGradient id="$ID" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + tone(c, 0.2) + '"/><stop offset=".6" stop-color="' + c + '"/><stop offset="1" stop-color="' + tone(c, -0.16) + '"/></linearGradient>');
      const l = tone(c, -0.32);
      let s = pth('M-17,-194 L-19.5,-212 L-10,-203.5 L0,-220 L10,-203.5 L19.5,-212 L17,-194 Q0,-189.5 -17,-194Z', g, l, 1.3);
      s += pth('M-17.4,-197.5 Q0,-193.2 17.4,-197.5', null, l, 1, 'opacity=".6"');
      for (const [x, y, r] of [[-19.5, -212.5, 2.2], [0, -220.5, 2.4], [19.5, -212.5, 2.2]]) s += circ(x, y, r, g, line(l, 1));
      s += circ(0, -199, 2.6, '#ff4f9a', line('#b3205e', 0.8)) + circ(-10, -198.2, 1.8, '#5aa6f0', line('#2e6cb3', 0.7)) + circ(10, -198.2, 1.8, '#5aa6f0', line('#2e6cb3', 0.7));
      return { hat: '<g transform="rotate(9 0 -200) translate(2,1)">' + s + '</g>' };
    },
  }, {
    id: 'fiyonk', name: 'Fiyonk', c: '#f27ea9',
    parts(ctx, c) {
      const l = lineOf(c), loop = 'M0,0 C-5,-9 -17,-11 -16.5,-1.5 C-16,7 -5,6 0,0Z', tl = 'M-3,2 L-8,11 L-4.5,10 L-2.5,13 L0,3Z';
      let s = both(pth(tl, tone(c, -0.05), l, 1.1)) + both(pth(loop, ctx.fill(c), l, 1.3));
      s += ell(0, 0, 3.6, 4, tone(c, -0.1), line(l, 1.2)) + pth('M-12,-3 C-9,-5 -6,-4.5 -3.5,-2', null, '#fff', 1.2, 'opacity=".55"');
      return { hat: '<g transform="translate(36,-191) rotate(22)">' + s + '</g>' };
    },
  }, {
    id: 'bere', name: 'Bere', c: '#7a4bb5',
    parts(ctx, c) {
      const l = lineOf(c);
      const dome = sp(sym0([[0, -214], [-21, -212], [-38, -205], [-50, -193], [-56, -179], [-54, -171], [-38, -176], [-20, -179], [0, -180]]));
      const band = sp(sym0([[0, -184.5], [-21, -183], [-39, -179.5], [-53, -174], [-57.5, -168], [-53, -163], [-38, -168.5], [-20, -172], [0, -173]]));
      let s = pth(dome, ctx.fill(c), l, 1.5) + pth(dome, knit(ctx, c));
      s += both(pth('M-52,-197 C-45,-201.5 -35,-204.5 -23,-203', null, tone(c, -0.22), 2.2, 'opacity=".75"'));
      s += pth(band, tone(c, -0.08), l, 1.4) + pth(band, knit(ctx, c));
      s += pth(fluff(0, -216, 9, 24, 0.9), tone(c, 0.24), l, 1.2);
      return { hat: s };
    },
  }, {
    id: 'parti', name: 'Parti şapkası', c: '#5aa6f0',
    parts(ctx, c) {
      const l = lineOf(c), cone = 'M-15,0 L0,-44 L15,0 Q0,4.5 -15,0Z';
      let deco = '';
      for (let i = -3; i <= 3; i++) deco += pth('M' + (i * 11 - 22) + ',6 L' + (i * 11 + 10) + ',-50', null, tone(c, 0.3), 3.6);
      for (const [x, y] of [[-6, -8], [5, -16], [-2, -26], [7, -4], [-9, -2]]) deco += circ(x, y, 1.5, '#ffd75e');
      let s = pth(cone, ctx.fill(c)) + clipG(ctx, 'fscone', cone, deco) + pth(cone, null, l, 1.4);
      s += pth(fluff(0, -45, 5.5, 12, 1), '#fff', '#d8cfc6', 1);
      return { hat: '<g transform="translate(-10,-193) rotate(-13)">' + s + '</g>' };
    },
  }, {
    id: 'cicek', name: 'Çiçek taç', c: '#f27ea9',
    parts(ctx, c) {
      const at = (t) => [-48 * (1 - t) * (1 - t) + 48 * t * t, -181 * ((1 - t) * (1 - t) + t * t) - 213 * 2 * (1 - t) * t];
      let s = pth('M-48,-181 Q0,-213 48,-181', null, '#5d9b5f', 2.2);
      for (const t of [0.12, 0.35, 0.65, 0.88]) { const [x, y] = at(t); s += ell(x, y - 2.5, 4.4, 2.2, '#6fbf73', 'transform="rotate(' + (t < 0.5 ? -28 : 28) + ' ' + f(x) + ' ' + f(y - 2.5) + ')"'); }
      const cols = [c, '#fbf8f3', tone(c, 0.16), '#fbf8f3', tone(c, 0.16), '#fbf8f3', c];
      for (let i = 0; i < 7; i++) { const [x, y] = at(0.04 + i * 0.153); s += flower(x, y, i === 3 ? 6.2 : 5, cols[i]); }
      return { hat: s };
    },
  }, {
    id: 'silindir', name: 'Silindir şapka', c: '#26232a',
    parts(ctx, c) {
      const l = lineOf(c);
      let s = ell(0, 0, 17, 4.2, ctx.fill(c), line(l, 1.3));
      s += pth('M-10.5,-0.5 L-11.5,-24 Q0,-27 11.5,-24 L10.5,-0.5 Q0,2.2 -10.5,-0.5Z', ctx.fill(c), l, 1.3);
      s += ell(0, -24.2, 11.5, 2.8, tone(c, 0.08), line(l, 1.2));
      s += pth('M-11,-8.5 Q0,-5.8 11,-8.5 L10.8,-3.6 Q0,-1 -10.8,-3.6Z', '#f27ea9', '#c04a7c', 1);
      s += flower(7, -6, 3.6, '#fbf8f3') + pth('M-7,-21.5 L-7.4,-11.5', null, '#fff', 1.6, 'opacity=".25"');
      return { hat: '<g transform="translate(5,-196) rotate(10)">' + s + '</g>' };
    },
  });

  ITEMS.petGlasses.push({
    id: 'gunes', name: 'Güneş gözlüğü', c: '#26232a',
    parts(ctx, c) {
      const lens = ctx.def('fssun', '<linearGradient id="$ID" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3946"/><stop offset="1" stop-color="#15141b"/></linearGradient>');
      const one = ell(LENS[0], LENS[1], 17.5, 14.5, lens, 'opacity=".94" ' + line(c, 3)) + pth('M-34,-158 L-27,-145.5', null, '#fff', 1.8, 'opacity=".55"') + pth('M-29,-159.5 L-24.5,-151.5', null, '#fff', 1.2, 'opacity=".4"');
      return { glasses: one + flip(one) + bridge(c, 2.6) };
    },
  }, {
    id: 'kalp', name: 'Kalp gözlük', c: '#e0218a',
    parts(ctx, c) {
      const one = pth(heartD(LENS[0], LENS[1] + 1, 16), '#ff5fa2', c, 2.6, 'fill-opacity=".45"') + pth('M-35,-159 C-33,-161.5 -30,-162 -27.5,-160.5', null, '#fff', 1.6, 'opacity=".7"');
      return { glasses: one + flip(one) + bridge(c, 2.4) };
    },
  }, {
    id: 'yuvarlak', name: 'Yuvarlak gözlük', c: '#c9a04a',
    parts(ctx, c) {
      const one = circ(LENS[0], LENS[1], 16, '#fff', 'fill-opacity=".14" ' + line(c, 2.2)) + pth('M-34,-157 C-32,-160 -29,-161.5 -26,-162', null, '#fff', 1.6, 'opacity=".75"');
      return { glasses: one + flip(one) + bridge(c, 2) };
    },
  });

  // ---------- çizim ----------
  const PET_CATS = ['pet', 'petTop', 'petNeck', 'petHat', 'petGlasses'];
  function layersOf(ctx, look) {
    const L = {};
    for (const cat of PET_CATS.slice(1)) {
      const it = D.find(cat, look[cat]);
      if (!it) continue;
      const p = it.parts(ctx, D.colorOf(look, cat, it)) || {};
      for (const k of Object.keys(p)) L[k] = (L[k] || '') + p[k];
    }
    return L;
  }
  // bebeğin sahnesine eklenen kedi
  function renderPet(ctx, look) {
    return '<g class="pet" transform="translate(' + AT.x + ',' + AT.y + ')">' + catSvg(ctx, layersOf(ctx, look), D.PET_MOTION !== false) + '</g>';
  }
  // küçük resimler: kedi, üstünde yalnız o parça; şapka, gözlük ve tasmada yüze yakın
  const VB = { pet: '-118 -246 236 252', petTop: '-118 -246 236 252', petNeck: '-66 -198 132 132', petHat: '-72 -250 144 144', petGlasses: '-68 -202 136 136' };
  function renderPetItem(cat, item, color, prefix) {
    const ctx = D.Ctx(prefix);
    // yüze yakın kırpılan küçük resimlerde kuyruk ucu kenara taşmasın
    const body = catSvg(ctx, cat === 'pet' ? {} : item.parts(ctx, color) || {}, false, cat !== 'pet' && cat !== 'petTop');
    return { defs: ctx.defs(), body, viewBox: VB[cat] };
  }
  // Fostır sekmesindeki büyük kart
  function petCard(look, prefix) {
    const ctx = D.Ctx(prefix);
    const body = catSvg(ctx, layersOf(ctx, look), D.PET_MOTION !== false);
    return { defs: ctx.defs(), body, viewBox: '-120 -268 240 312' };
  }

  for (const k of PET_CATS) D.ITEMS[k] = ITEMS[k];
  Object.assign(D, { PET_CATS, PET_AT: AT, renderPet, renderPetItem, petCard });
})();
