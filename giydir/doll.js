/* Mina Giydirmece — bebeğin çizimi. Her şey SVG; koordinatlar 500×1000'lik bir kutuda, bebeğin ortası x=250. */
(function () {
  'use strict';

  // ---------- küçük yardımcılar ----------
  const f = (v) => (Math.round(v * 10) / 10).toString();
  const CX = 250;
  const mx = (x) => 2 * CX - x;

  // Noktalardan yumuşak bir yol (Catmull-Rom). Üçüncü değeri 1 olan nokta köşe olur.
  function sp(pts, closed = true, tension = 1) {
    const n = pts.length;
    if (n < 2) return '';
    const P = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    const k = tension / 6;
    let d = 'M' + f(pts[0][0]) + ',' + f(pts[0][1]);
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      const c1x = p1[2] ? p1[0] : p1[0] + (p2[0] - p0[0]) * k;
      const c1y = p1[2] ? p1[1] : p1[1] + (p2[1] - p0[1]) * k;
      const c2x = p2[2] ? p2[0] : p2[0] - (p3[0] - p1[0]) * k;
      const c2y = p2[2] ? p2[1] : p2[1] - (p3[1] - p1[1]) * k;
      d += 'C' + f(c1x) + ',' + f(c1y) + ' ' + f(c2x) + ',' + f(c2y) + ' ' + f(p2[0]) + ',' + f(p2[1]);
    }
    return closed ? d + 'Z' : d;
  }
  // Sol yarıdan (yukarıdan aşağı) simetrik kapalı şekil.
  function sym(left) {
    const right = left.filter((p) => p[0] !== CX).map((p) => [mx(p[0]), p[1], p[2]]).reverse();
    return left.concat(right);
  }
  const mirror = (pts) => pts.map((p) => [mx(p[0]), p[1], p[2]]);
  const flipX = (s) => '<g transform="matrix(-1 0 0 1 500 0)">' + s + '</g>';

  // y'ye göre x (düğümler y'ye göre sıralı)
  function interp(knots, y) {
    const n = knots.length;
    if (y <= knots[0][0]) return knots[0][1];
    if (y >= knots[n - 1][0]) return knots[n - 1][1];
    let i = 0;
    while (i < n - 2 && y > knots[i + 1][0]) i++;
    const a = knots[Math.max(0, i - 1)], b = knots[i], c = knots[i + 1], d = knots[Math.min(n - 1, i + 2)];
    const t = (y - b[0]) / (c[0] - b[0]);
    const m1 = (c[1] - a[1]) / ((c[0] - a[0]) || 1) * (c[0] - b[0]);
    const m2 = (d[1] - b[1]) / ((d[0] - b[0]) || 1) * (c[0] - b[0]);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m2;
  }

  // ---------- renkler ----------
  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb2hex(r, g, b) {
    return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    if (s === 0) return [l * 255, l * 255, l * 255];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const hue = (t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [hue(h + 1 / 3) * 255, hue(h) * 255, hue(h - 1 / 3) * 255];
  }
  // dl: açıklık farkı (-1..1), ds: doygunluk çarpanı
  function tone(hex, dl, ds = 1) {
    const [h, s, l] = rgb2hsl(...hex2rgb(hex));
    const nl = Math.max(0, Math.min(1, l + dl));
    return rgb2hex(...hsl2rgb(h, Math.max(0, Math.min(1, s * ds)), nl));
  }
  function mix(a, b, t) {
    const A = hex2rgb(a), B = hex2rgb(b);
    return rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
  }
  const lum = (hex) => rgb2hsl(...hex2rgb(hex))[2];
  // kumaş çizgisi: açık renklerde koyu, koyu renklerde biraz daha koyu ama görünür
  const lineOf = (c) => (lum(c) > 0.86 ? tone(c, -0.3, 0.6) : lum(c) < 0.18 ? tone(c, 0.12) : tone(c, -0.22));

  // ---------- çizim bağlamı: gradyanları toplar ----------
  function Ctx(prefix) {
    const defs = new Map();
    const p = prefix || 'd';
    return {
      p,
      // yatay hacim gradyanı (kenarlar koyu, orta açık)
      fill(c, kind) {
        const id = p + 'g' + (kind || 'v') + c.replace('#', '');
        if (!defs.has(id)) {
          const dark = tone(c, lum(c) > 0.85 ? -0.07 : -0.09), light = tone(c, lum(c) > 0.9 ? 0.02 : 0.05);
          if (kind === 'd') { // aşağı doğru koyulaşan
            defs.set(id, '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + light + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>');
          } else {
            defs.set(id, '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + dark + '"/><stop offset=".28" stop-color="' + c + '"/><stop offset=".5" stop-color="' + light + '"/><stop offset=".72" stop-color="' + c + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>');
          }
        }
        return 'url(#' + id + ')';
      },
      def(id, markup) {
        const full = p + id;
        if (!defs.has(full)) defs.set(full, markup.replace(/\$ID/g, full));
        return 'url(#' + full + ')';
      },
      id(id) { return p + id; },
      defs() { return [...defs.values()].join(''); },
    };
  }

  // ---------- vücut ölçüleri ----------
  // Minyon ve kıvrımlı bir vücut: omuzlar dar, bel yumuşak, kalçalar dolgun.
  const B = {
    neck: 18, // boyun yarı genişliği
    shoulderY: 315,
    armpitY: 360,
    bustY: 392, waistY: 460, hipY: 552, crotchY: 592,
    kneeY: 752, ankleY: 930, soleY: 988,
  };
  // gövdenin sol kenarı: [y, x]
  B.side = [[352, 183], [372, 177], [392, 174], [420, 179], [445, 185], [460, 187], [480, 183], [500, 175], [520, 166], [540, 160], [556, 157.5], [575, 157], [600, 159]];
  // sol bacak dış ve iç kenarı
  B.legOut = [[600, 159], [640, 162], [690, 168], [730, 175], [752, 178], [790, 175], [830, 180], [870, 188], [905, 196], [930, 201]];
  B.legIn = [[592, 250], [630, 249], [680, 244], [725, 238], [752, 236], [775, 237], [805, 236], [845, 236], [890, 233], [930, 229]];
  // sol kol: dış ve iç kenar
  B.armOut = [[322, 161], [345, 152.5], [370, 149], [400, 147], [430, 144], [458, 141], [495, 136], [530, 131], [562, 127]];
  B.armIn = [[362, 183], [388, 178], [415, 174], [440, 170], [462, 166], [500, 161], [535, 155], [562, 150]];
  const sideX = (y) => interp(B.side, y);
  const legOutX = (y) => interp(B.legOut, y);
  const legInX = (y) => interp(B.legIn, y);
  const armOutX = (y) => interp(B.armOut, y);
  const armInX = (y) => interp(B.armIn, y);
  B.sideX = sideX; B.legOutX = legOutX; B.legInX = legInX; B.armOutX = armOutX; B.armInX = armInX;

  const SKIN = { base: '#f8d6c4', shade: '#ecbba5', deep: '#dda08a', line: '#c88b75', blush: '#f19f9c', lipLine: '#b5766a' };

  const footL = [[201, 930], [198, 952], [197, 970], [202, 983], [214, 988], [226, 985], [232, 972], [232, 950], [229, 930]];
  const torsoLeft = [
    [233, 232], [232, 262], [232, 292],
    [226, 301], [212, 307], [194, 311], [178, 315], [167, 321], [161, 332], [168, 346], [180, 357],
    ...B.side.map(([y, x]) => [x, y]).filter((p) => p[1] > 360),
    ...B.legOut.map(([y, x]) => [x, y]).filter((p) => p[1] > 600 && p[1] < 930),
    ...footL,
    ...B.legIn.map(([y, x]) => [x, y]).reverse().filter((p) => p[1] < 930 && p[1] > 592),
    [250, 592, 1],
  ];
  const HAND = [[124, 578], [122, 596], [123.5, 612], [127.5, 625], [133, 633], [140, 637.5], [146.5, 636], [151, 629], [153, 619], [153.5, 609], [156.5, 601], [158, 590], [155.5, 578]];
  const armLeft = [
    [192, 312], [180, 314], [168, 318], [158, 327],
    ...B.armOut.map(([y, x]) => [x, y]).filter((p) => p[1] > 330),
    ...HAND,
    ...B.armIn.map(([y, x]) => [x, y]).reverse(),
    [188, 340],
  ];
  const faceLeft = [[250, 99], [221, 103], [201, 117], [190.5, 141], [187.5, 172], [189.5, 202], [195.5, 225], [207, 243], [222, 256], [237, 263], [250, 265]];

  function body(ctx) {
    const skinG = ctx.def('skin', '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + SKIN.shade + '"/><stop offset=".22" stop-color="' + SKIN.base + '"/><stop offset=".78" stop-color="' + SKIN.base + '"/><stop offset="1" stop-color="' + SKIN.shade + '"/></linearGradient>');
    const legG = ctx.def('skinLeg', '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + SKIN.shade + '"/><stop offset=".12" stop-color="' + SKIN.base + '"/><stop offset=".42" stop-color="' + SKIN.base + '"/><stop offset=".5" stop-color="' + SKIN.shade + '"/><stop offset=".58" stop-color="' + SKIN.base + '"/><stop offset=".88" stop-color="' + SKIN.base + '"/><stop offset="1" stop-color="' + SKIN.shade + '"/></linearGradient>');
    const pts = sym(torsoLeft);
    let s = '<path d="' + sp(pts) + '" fill="' + legG + '" stroke="' + SKIN.line + '" stroke-width="1.8" stroke-linejoin="round"/>';
    // diz ve ayak bileği gölgeleri
    s += '<g fill="none" stroke="' + SKIN.line + '" stroke-width="1.3" stroke-linecap="round" opacity=".45">';
    s += '<path d="M196,758 q9,5 18,1"/><path d="' + 'M' + mx(196) + ',758 q-9,5 -18,1"/>';
    s += '<path d="M207,975 q7,4 14,1"/><path d="M' + mx(207) + ',975 q-7,4 -14,1"/>';
    s += '</g>';
    // boyun gölgesi ve köprücük kemikleri
    s += '<path d="M233,258 C238,284 262,284 267,258 L267,250 L233,250Z" fill="' + SKIN.shade + '" opacity=".75"/>';
    s += '<g fill="none" stroke="' + SKIN.line + '" stroke-width="1.3" stroke-linecap="round" opacity=".38"><path d="M213,318 Q227,323 242,321"/><path d="M' + mx(213) + ',318 Q' + mx(227) + ',323 ' + mx(242) + ',321"/></g>';
    return s;
  }

  function arms(ctx, nail) {
    const skinG = ctx.def('skinArm', '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + SKIN.shade + '"/><stop offset=".35" stop-color="' + SKIN.base + '"/><stop offset=".8" stop-color="' + SKIN.base + '"/><stop offset="1" stop-color="' + SKIN.shade + '"/></linearGradient>');
    const fill = sp(armLeft);
    const outline = sp(armLeft.slice(1, armLeft.length - 1), false);
    let one = '<path d="' + fill + '" fill="' + skinG + '"/>';
    one += '<path d="' + outline + '" fill="none" stroke="' + SKIN.line + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
    // parmak çizgileri, başparmak, oje
    one += '<g fill="none" stroke="' + SKIN.line + '" stroke-width="1.1" stroke-linecap="round" opacity=".6"><path d="M133.5,606 q-1,14 1,25"/><path d="M140.5,608 q0,15 1.5,27"/><path d="M147,607 q1,13 1,25"/><path d="M155,596 q-4,6 -3,13"/></g>';
    // oje: tırnak bilgisi verilirse desenli tırnaklar (nails.js), yoksa düz renk
    if (nail && typeof nail === 'object' && window.DOLL.nailsSmall) one += window.DOLL.nailsSmall(ctx, nail);
    else one += '<g class="nails" fill="' + (nail || '#7b1d2c') + '"><ellipse cx="130.5" cy="626.5" rx="2.5" ry="3.6" transform="rotate(28 130.5 626.5)"/><ellipse cx="137.5" cy="632.5" rx="2.7" ry="3.6" transform="rotate(12 137.5 632.5)"/><ellipse cx="144.5" cy="632.5" rx="2.7" ry="3.6" transform="rotate(-8 144.5 632.5)"/><ellipse cx="150" cy="626" rx="2.4" ry="3.4" transform="rotate(-24 150 626)"/></g>';
    // dirsek
    one += '<path d="M150,456 q5,3 11,2" fill="none" stroke="' + SKIN.line + '" stroke-width="1.1" stroke-linecap="round" opacity=".4"/>';
    return one + flipX(one);
  }

  // ---------- yüz ----------
  // İnce uçlu kirpik: taban (x,y), açı (derece), boy, kıvrım, kalınlık
  function lash(x, y, a, len, curl, w) {
    const r = a * Math.PI / 180, dx = Math.cos(r), dy = Math.sin(r), px = -dy, py = dx;
    const tx = x + dx * len + px * curl, ty = y + dy * len + py * curl;
    const cx = x + dx * len * 0.55 + px * curl * 0.15, cy = y + dy * len * 0.55 + py * curl * 0.15;
    return 'M' + f(x - px * w / 2) + ',' + f(y - py * w / 2) + 'Q' + f(cx - px * w / 3) + ',' + f(cy - py * w / 3) + ' ' + f(tx) + ',' + f(ty) +
      'Q' + f(cx + px * w / 3) + ',' + f(cy + py * w / 3) + ' ' + f(x + px * w / 2) + ',' + f(y + py * w / 2) + 'Z';
  }

  function eye(ctx, mk) {
    // sol göz (izleyicinin solu); sağ göz bunun aynası
    const cx = 225.5, cy = 182;
    const white = 'M243,186 C238,174 224,169 213,172 C209,173.5 206,177 205,181 C212,189 224,193 233,192 C238,191 241,189 243,186Z';
    const shadowG = ctx.def('shadow' + mk.eyeId, '<radialGradient id="$ID" cx=".55" cy=".78" r=".7"><stop offset=".3" stop-color="' + mk.eye[0] + '" stop-opacity=".95"/><stop offset=".68" stop-color="' + mk.eye[1] + '" stop-opacity=".6"/><stop offset="1" stop-color="' + mk.eye[1] + '" stop-opacity="0"/></radialGradient>');
    const lowG = ctx.def('shadowLo' + mk.eyeId, '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + mk.eye[0] + '" stop-opacity=".7"/><stop offset=".55" stop-color="' + mk.eye[1] + '" stop-opacity=".4"/><stop offset="1" stop-color="' + mk.eye[1] + '" stop-opacity="0"/></linearGradient>');
    const irisG = ctx.def('iris', '<radialGradient id="$ID" cx=".5" cy=".6" r=".55"><stop offset="0" stop-color="#b0743f"/><stop offset=".5" stop-color="#7a4422"/><stop offset="1" stop-color="#2e160a"/></radialGradient>');
    let s = '';
    // far: kapakta (kirpik çizgisinden kaşa doğru açılır) ve alt kirpik dibinde ince bir çizgi
    s += '<path d="M247,185 C246,172 236,160.5 222,159.5 C208,158.5 196,166 191,177 C195,178.5 200,177 204,175 C211,170 225,168.5 236,173 C241,176 245,180 247,185Z" fill="' + shadowG + '"/>';
    // üst kenarı göz beyazının altında kalır: görünen kısım doğrudan alt kirpik dibinden başlar
    s += '<path d="M195,177 C204,180 222,186 242,186 C238,193 230,197 220,197 C209,196.5 201,189 195,177Z" fill="' + lowG + '"/>';
    s += '<g class="eye-open">';
    s += '<path d="' + white + '" fill="#fffaf6"/>';
    s += '<clipPath id="' + ctx.id('eyeClip') + '"><path d="' + white + '"/></clipPath>';
    s += '<g clip-path="url(#' + ctx.id('eyeClip') + ')">';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="11" fill="' + irisG + '"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="11" fill="none" stroke="#2a1309" stroke-width="1.2"/>';
    s += '<circle cx="' + cx + '" cy="' + (cy + 0.5) + '" r="4.8" fill="#170905"/>';
    s += '<path d="M203,181 C212,170 236,169 245,184 L245,168 L203,168Z" fill="#3b1f14" opacity=".28"/>';
    s += '</g>';
    s += '<circle cx="' + (cx + 4.2) + '" cy="' + (cy - 3.8) + '" r="3.3" fill="#fff"/>';
    s += '<circle cx="' + (cx - 3.4) + '" cy="' + (cy + 4.2) + '" r="1.6" fill="#fff" opacity=".85"/>';
    // alt kirpik dibi
    s += '<path d="M206,183 C213,191 226,194.5 236,191.5" fill="none" stroke="#3a2420" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>';
    s += '<g fill="#22130e">' + lash(209, 188, 150, 4.5, 1, 1.2) + lash(214, 191, 135, 4, 1, 1.1) + '</g>';
    // üst kirpik çizgisi + kuyruk
    s += '<path d="M244,186 C238,173 224,168.5 213,171.5 C208,173 204,176.5 202,180.5 C200,178 198,175.5 196.5,173.5 C200,174.5 203,172.5 205.5,171 C208,169 212,168 216,168" fill="#1c100c" stroke="#1c100c" stroke-width="2.6" stroke-linejoin="round"/>';
    s += '<g fill="#1c100c">';
    s += lash(234, 172.5, -95, 7, -1.5, 2.2) + lash(227.5, 170, -110, 9, -2.5, 2.5) + lash(221, 169.5, -122, 10.5, -3, 2.7) + lash(215, 170.5, -135, 11.5, -3.5, 2.8) + lash(210, 172.5, -148, 11.5, -3.5, 2.8) + lash(205.5, 175.5, -160, 10.5, -3, 2.6);
    s += '</g>';
    s += '</g>';
    // kapalı göz (göz kırpma)
    s += '<g class="eye-shut" opacity="0"><path d="M204,182 C213,189 232,190 244,186" fill="none" stroke="#1c100c" stroke-width="2.8" stroke-linecap="round"/><g fill="#1c100c">' + lash(210, 186.5, 120, 7, 1.5, 2.2) + lash(216, 188.5, 108, 7, 1, 2.2) + lash(205.5, 183.5, 140, 7, 1.5, 2.2) + '</g></g>';
    // göz kapağı kıvrımı
    s += '<path d="M208,165.5 C216,160 231,160 241,168" fill="none" stroke="' + SKIN.line + '" stroke-width="1.15" stroke-linecap="round" opacity=".5"/>';
    return s;
  }

  const BROW = [[242, 162], [235, 156], [224, 151.5], [212, 152], [202, 158, 1], [212, 156.5], [224, 157], [233, 160.5], [241, 167]];

  function face(ctx, mk) {
    let s = '';
    // kulaklar
    const ear = 'M192,174 C186,166 178,170 179,181 C180,193 183,204 191,212';
    s += '<path d="' + ear + '" fill="' + SKIN.base + '" stroke="' + SKIN.line + '" stroke-width="1.6"/><path d="M188,180 q-4,8 0,18" fill="none" stroke="' + SKIN.line + '" stroke-width="1.1" opacity=".6"/>';
    s += flipX('<path d="' + ear + '" fill="' + SKIN.base + '" stroke="' + SKIN.line + '" stroke-width="1.6"/><path d="M188,180 q-4,8 0,18" fill="none" stroke="' + SKIN.line + '" stroke-width="1.1" opacity=".6"/>');
    const faceG = ctx.def('face', '<radialGradient id="$ID" cx=".5" cy=".42" r=".62"><stop offset=".6" stop-color="' + SKIN.base + '"/><stop offset="1" stop-color="' + SKIN.shade + '"/></radialGradient>');
    s += '<path d="' + sp(sym(faceLeft)) + '" fill="' + faceG + '" stroke="' + SKIN.line + '" stroke-width="1.8"/>';
    // allık
    if (mk.blush) {
      const bl = ctx.def('blush' + mk.blushId, '<radialGradient id="$ID"><stop offset="0" stop-color="' + mk.blush + '" stop-opacity=".55"/><stop offset="1" stop-color="' + mk.blush + '" stop-opacity="0"/></radialGradient>');
      s += '<ellipse cx="211" cy="213" rx="19" ry="12" fill="' + bl + '"/><ellipse cx="289" cy="213" rx="19" ry="12" fill="' + bl + '"/>';
    }
    // gözler
    const e = eye(ctx, mk);
    s += '<g class="eyes">' + e + flipX(e.replace(/eyeClip/g, 'eyeClipR')) + '</g>';
    // kaşlar
    const brow = '<path d="' + sp(BROW) + '" fill="#33201a"/><path d="M240,163 l-3,-4 M236,160 l-3,-4" stroke="#33201a" stroke-width="1" opacity=".6"/>';
    // kaşlar ayrı gruplarda: Mina kızınca (#stage.mad) çatılır
    s += '<g class="brow-a">' + brow + '</g><g class="brow-b">' + flipX(brow) + '</g>';
    // burun
    s += '<path d="M245.5,190 C244.5,198 243,205 242.5,210" fill="none" stroke="' + SKIN.deep + '" stroke-width="1.5" stroke-linecap="round" opacity=".45"/>';
    s += '<path d="M243,214.5 C246,219 254,219 257,214.5" fill="none" stroke="' + SKIN.line + '" stroke-width="1.7" stroke-linecap="round"/>';
    s += '<path d="M243.5,210.5 q-3,3 -0.5,5.5 M256.5,210.5 q3,3 0.5,5.5" fill="none" stroke="' + SKIN.line + '" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>';
    // dudaklar
    const lip = mk.lip;
    const lipD = tone(lip, -0.12), lipL = tone(lip, 0.1);
    s += '<g class="lips-n">';
    s += '<path d="M232,238 C238,233 243,229.5 247,230 C249,230.3 250,231.5 250,231.5 C250,231.5 251,230.3 253,230 C257,229.5 262,233 268,238 C262,239 256,240.5 250,240.5 C244,240.5 238,239 232,238Z" fill="' + lipD + '"/>';
    s += '<path d="M232,238 C238,239 244,240.5 250,240.5 C256,240.5 262,239 268,238 C264,246 257,250.5 250,250.5 C243,250.5 236,246 232,238Z" fill="' + lip + '"/>';
    s += '<path d="M233,238 C240,240 245,240.8 250,240.8 C255,240.8 260,240 267,238" fill="none" stroke="' + tone(lip, -0.25) + '" stroke-width="1.3" stroke-linecap="round"/>';
    s += '<ellipse cx="253" cy="245.5" rx="6" ry="1.9" fill="' + lipL + '"/><ellipse cx="254" cy="245" rx="3.2" ry="1.1" fill="#fff" opacity=".7"/>';
    s += '</g>';
    // büzülmüş, köşeleri aşağı dudak: yalnız kızınca görünür
    s += '<g class="lips-m" opacity="0">';
    s += '<path d="M238.5,242.5 C240.5,237.5 243.5,234 246.5,233.8 C248.3,233.7 250,235 250,235 C250,235 251.7,233.7 253.5,233.8 C256.5,234 259.5,237.5 261.5,242.5 C257.5,239.8 253.8,238.6 250,238.6 C246.2,238.6 242.5,239.8 238.5,242.5Z" fill="' + lipD + '"/>';
    s += '<path d="M238.5,242.5 C242.5,239.8 246.2,238.6 250,238.6 C253.8,238.6 257.5,239.8 261.5,242.5 C259.5,247.5 255,249.6 250,249.6 C245,249.6 240.5,247.5 238.5,242.5Z" fill="' + lip + '"/>';
    s += '<path d="M238.8,242.4 C242.6,240 246.3,238.9 250,238.9 C253.7,238.9 257.4,240 261.2,242.4" fill="none" stroke="' + tone(lip, -0.25) + '" stroke-width="1.3" stroke-linecap="round"/>';
    s += '<ellipse cx="252.5" cy="245.2" rx="4" ry="1.5" fill="' + lipL + '"/><ellipse cx="253" cy="244.9" rx="2" ry=".8" fill="#fff" opacity=".7"/>';
    s += '</g>';
    return s;
  }

  // ---------- saç ----------
  const HAIR_COLORS = {
    ombre: { name: 'Ombre', root: '#2b1810', mid: '#57331f', end: '#c4925e', sw: ['#3a2216', '#c4925e'] },
    siyah: { name: 'Siyah', root: '#120d0c', mid: '#1d1513', end: '#33241f', sw: ['#120d0c', '#33241f'] },
    kahve: { name: 'Kahve', root: '#2a1912', mid: '#3e2619', end: '#5c3a26', sw: ['#2a1912', '#5c3a26'] },
    kestane: { name: 'Kestane', root: '#4a2212', mid: '#6b331a', end: '#8f4a26', sw: ['#4a2212', '#8f4a26'] },
    bal: { name: 'Bal', root: '#7a4a24', mid: '#a76d39', end: '#d9a766', sw: ['#7a4a24', '#d9a766'] },
    sari: { name: 'Sarı', root: '#b98d4f', mid: '#dcb878', end: '#f3dfac', sw: ['#c49a5c', '#f3dfac'] },
    kizil: { name: 'Kızıl', root: '#6e1e12', mid: '#a1361c', end: '#d0602e', sw: ['#6e1e12', '#d0602e'] },
    pembe: { name: 'Pembe', root: '#a8456e', mid: '#e07aa5', end: '#f7b8d2', sw: ['#a8456e', '#f7b8d2'] },
    lila: { name: 'Lila', root: '#5d4691', mid: '#9479c9', end: '#d3c2f0', sw: ['#5d4691', '#d3c2f0'] },
  };

  function hairDefs(ctx, hc) {
    const C = HAIR_COLORS[hc] || HAIR_COLORS.ombre;
    const g = ctx.def('hair', '<linearGradient id="$ID" gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="0" y2="560"><stop offset="0" stop-color="' + C.root + '"/><stop offset=".32" stop-color="' + C.root + '"/><stop offset=".6" stop-color="' + C.mid + '"/><stop offset="1" stop-color="' + C.end + '"/></linearGradient>');
    const gb = ctx.def('hairB', '<linearGradient id="$ID" gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="0" y2="560"><stop offset="0" stop-color="' + tone(C.root, -0.05) + '"/><stop offset=".35" stop-color="' + tone(C.root, -0.04) + '"/><stop offset=".65" stop-color="' + tone(C.mid, -0.07) + '"/><stop offset="1" stop-color="' + tone(C.end, -0.1) + '"/></linearGradient>');
    return { g, gb, line: tone(C.root, -0.08), hi: tone(C.end, 0.12), C };
  }

  // Dalgalı bir tutam: merkez çizgisi boyunca genişlik, dalga ve sivri uç
  function lock(o) {
    // o: {y0, y1, cx: fn(y), w: fn(y), amp, len, ph, tip}
    const L = [], R = [];
    const steps = Math.max(6, Math.round((o.y1 - o.y0) / 14));
    for (let i = 0; i <= steps; i++) {
      const y = o.y0 + (o.y1 - o.y0) * (i / steps);
      const t = i / steps;
      const wave = Math.sin((y / o.len) * Math.PI * 2 + (o.ph || 0)) * (o.amp || 0) * Math.min(1, t * 3);
      const w = o.w(y, t) / 2;
      const c = o.cx(y, t) + wave;
      L.push([c - w, y]);
      R.push([c + w, y + (o.skew || 0) * t]);
    }
    const last = L.length - 1;
    const tip = [o.cx(o.y1, 1) + Math.sin((o.y1 / o.len) * Math.PI * 2 + (o.ph || 0)) * (o.amp || 0) + (o.tipX || 0), o.y1 + (o.tip || 18), 1];
    return [...L, tip, ...R.reverse()];
  }

  const HAIRS = {};

  // Varsayılan: uzun dalgalı, ortadan ayrık (fotoğraftaki saç)
  const CROWN_OUT = [[250, 75], [221, 78], [195, 90], [176, 111], [165, 141], [161, 175]];
  const HAIRLINE = [[198, 147], [208, 128], [223, 114], [239, 106], [250, 103]];
  HAIRS.dalgali = {
    name: 'Dalgalı',
    back(ctx, H) {
      const pts = sym([[250, 73], [207, 78], [177, 100], [161, 138], [155, 186], [152, 238], [146, 290], [138, 340], [133, 390], [134, 440], [139, 488], [146, 522], [156, 550], [169, 564, 1], [184, 552], [199, 568, 1], [216, 556], [234, 570, 1], [250, 560]]);
      return '<path d="' + sp(pts) + '" fill="' + H.gb + '"/>';
    },
    front(ctx, H) {
      const side = () => {
        let o = '';
        // tepe ve yüzü çerçeveleyen kısım
        const top = [...CROWN_OUT, [159, 210], [160, 242], [168, 270], [188, 280], [203, 268], [207, 256], [206, 243], [201, 230], [194, 216], [189.5, 200], [189, 183], [191.5, 165], ...HAIRLINE];
        // omuzdan göğse dökülen tutam
        const main = lock({ y0: 216, y1: 512, cx: (y, t) => 176 + t * 20, w: (y, t) => 32 + Math.sin(Math.min(1, t * 1.6) * Math.PI) * 11 - t * 14, amp: 6.5, len: 95, ph: 0.9, tip: 22, tipX: 2 });
        const inner = lock({ y0: 236, y1: 468, cx: (y, t) => 196 + t * 12, w: (y, t) => 15 + Math.sin(t * Math.PI) * 7, amp: 6, len: 95, ph: 2.1, tip: 16 });
        o += '<path d="' + sp(main) + '" fill="' + H.g + '"/>';
        o += '<path d="' + sp(inner) + '" fill="' + H.g + '"/>';
        o += '<path d="' + sp(top) + '" fill="' + H.g + '"/>';
        // tel çizgileri
        o += '<g fill="none" stroke-linecap="round">';
        o += '<path d="M240,107 C217,115 201,132 194,158" stroke="' + H.line + '" stroke-width="1.5" opacity=".5"/>';
        o += '<path d="M232,90 C206,98 186,118 178,152 C174,172 174,196 176,220" stroke="' + H.hi + '" stroke-width="2.2" opacity=".32"/>';
        o += '<path d="M186,250 C178,282 194,300 188,334 C182,366 198,388 192,420 C187,448 198,468 194,496" stroke="' + H.line + '" stroke-width="1.4" opacity=".4"/>';
        o += '<path d="M171,258 C167,290 181,310 177,344 C173,372 186,394 181,426" stroke="' + H.hi + '" stroke-width="1.8" opacity=".3"/>';
        o += '</g>';
        return o;
      };
      let s = side() + flipX(side());
      // parlaklık ve ayrım
      s += '<path d="M206,100 C224,90 276,90 294,100" fill="none" stroke="' + H.hi + '" stroke-width="5" stroke-linecap="round" opacity=".18"/>';
      s += '<path d="M250,103 L249.5,80" stroke="' + H.line + '" stroke-width="1.5" opacity=".55"/>';
      return s;
    },
  };

  // Başı saran sıkı saç (topuz, at kuyruğu için): dış kenar + saç çizgisi
  const TIGHT_OUT = [[250, 79], [215, 83], [191, 100], [178.5, 127], [175, 156], [176.5, 178]];
  const TIGHT_IN = [[185.5, 182], [189.5, 160], [197.5, 139], [209, 123], [225, 111.5], [241, 106], [250, 105]];
  function tightTop(H) {
    // tek parça: dış kenar soldan sağa, saç çizgisi sağdan sola
    const outer = [[250, 79], ...TIGHT_OUT.slice(1)];
    const ring = [...outer.slice(1).reverse(), [250, 79], ...outer.slice(1).map((p) => [mx(p[0]), p[1]]), ...TIGHT_IN.slice(0, -1).map((p) => [mx(p[0]), p[1]]), [250, 105], ...TIGHT_IN.slice(0, -1).reverse()];
    let o = '<path d="' + sp(ring.reverse()) + '" fill="' + H.g + '"/>';
    o += '<g fill="none" stroke-linecap="round">';
    for (const [a, b] of [[[200, 128], [236, 88]], [[188, 150], [222, 92]], [[214, 114], [246, 86]]]) {
      o += '<path d="M' + a[0] + ',' + a[1] + ' Q' + (a[0] + 6) + ',' + (b[1] + 14) + ' ' + b[0] + ',' + b[1] + '" stroke="' + H.line + '" stroke-width="1.3" opacity=".45"/>';
      o += '<path d="M' + mx(a[0]) + ',' + a[1] + ' Q' + (mx(a[0]) - 6) + ',' + (b[1] + 14) + ' ' + mx(b[0]) + ',' + b[1] + '" stroke="' + H.line + '" stroke-width="1.3" opacity=".45"/>';
    }
    o += '<path d="M208,98 C226,88 274,88 292,98" stroke="' + H.hi + '" stroke-width="5" opacity=".2"/>';
    o += '</g>';
    return o;
  }
  function wisp(H, x, y0, y1, dir) {
    const d = 'M' + x + ',' + y0 + ' C' + (x - 7 * dir) + ',' + (y0 + 30) + ' ' + (x + 4 * dir) + ',' + (y0 + 60) + ' ' + (x - 4 * dir) + ',' + y1;
    return '<path d="' + d + '" fill="none" stroke="' + H.g + '" stroke-width="3.2" stroke-linecap="round"/>';
  }

  HAIRS.duz = {
    name: 'Düz uzun',
    back(ctx, H) {
      const pts = sym([[250, 73], [207, 77], [177, 98], [161, 134], [155, 182], [153, 240], [149, 300], [146, 360], [145, 420], [145, 480], [147, 540], [150, 584, 1], [200, 592], [250, 596]]);
      let o = '<path d="' + sp(pts) + '" fill="' + H.gb + '"/>';
      o += '<g fill="none" stroke="' + H.line + '" stroke-width="1.3" opacity=".35"><path d="M160,330 L156,560 M172,320 L168,570"/><path d="M340,330 L344,560 M328,320 L332,570"/></g>';
      return o;
    },
    front(ctx, H) {
      const side = () => {
        const top = [...CROWN_OUT, [158, 212], [159, 252], [166, 278], [176, 282], [186, 262], [188, 226], [187, 202], [188, 183], [191.5, 165], ...HAIRLINE];
        let o = '<path d="' + sp(top) + '" fill="' + H.g + '"/>';
        o += '<g fill="none" stroke-linecap="round"><path d="M240,107 C217,115 201,132 194,158" stroke="' + H.line + '" stroke-width="1.5" opacity=".5"/>';
        o += '<path d="M228,90 C200,100 180,122 172,160 C168,190 168,230 170,270" stroke="' + H.hi + '" stroke-width="2.2" opacity=".3"/>';
        o += '<path d="M182,170 C180,200 180,236 178,270" stroke="' + H.line + '" stroke-width="1.3" opacity=".4"/></g>';
        return o;
      };
      let o = side() + flipX(side());
      o += '<path d="M206,100 C224,90 276,90 294,100" fill="none" stroke="' + H.hi + '" stroke-width="5" stroke-linecap="round" opacity=".18"/>';
      o += '<path d="M250,103 L249.5,80" stroke="' + H.line + '" stroke-width="1.5" opacity=".55"/>';
      return o;
    },
  };

  HAIRS.atkuyrugu = {
    name: 'At kuyruğu',
    ears: true,
    back(ctx, H) {
      const tail = lock({ y0: 90, y1: 430, cx: (y, t) => 300 + Math.sin(t * Math.PI * 0.9) * 46 - t * 8, w: (y, t) => 44 - t * 22 + Math.sin(t * Math.PI) * 10, amp: 5, len: 110, ph: 0.3, tip: 22, tipX: -4 });
      let o = '<path d="' + sp(tail) + '" fill="' + H.gb + '"/>';
      o += '<g fill="none" stroke-linecap="round"><path d="M304,120 C336,180 352,260 336,340 C330,370 330,390 334,410" stroke="' + H.line + '" stroke-width="1.4" opacity=".45"/><path d="M296,130 C322,190 336,260 322,330" stroke="' + H.hi + '" stroke-width="2" opacity=".3"/></g>';
      return o;
    },
    front(ctx, H) {
      let o = tightTop(H);
      o += '<path d="M282,78 C290,70 302,72 306,80 C310,88 304,96 296,96 C288,96 278,88 282,78Z" fill="#f27ea9" stroke="#c4507a" stroke-width="1.3"/>';
      o += '<path d="M286,80 q6,-3 12,2 M288,88 q6,2 11,-1" fill="none" stroke="#c4507a" stroke-width="1" opacity=".7"/>';
      o += wisp(H, 190, 150, 236, 1) + wisp(H, 310, 150, 236, -1);
      return o;
    },
  };

  HAIRS.topuz = {
    name: 'Topuz',
    ears: true,
    back() { return ''; },
    front(ctx, H) {
      let o = '';
      // topuz
      const bun = sp([[250, 26], [222, 30], [208, 48], [210, 70], [224, 86], [250, 92], [276, 86], [290, 70], [292, 48], [278, 30]]);
      o += '<path d="' + bun + '" fill="' + H.g + '"/>';
      o += '<g fill="none" stroke-linecap="round"><path d="M218,46 C230,34 262,32 278,46 C290,58 280,76 262,78 C244,80 232,70 238,58 C244,48 262,50 264,60" stroke="' + H.line + '" stroke-width="1.5" opacity=".5"/>';
      o += '<path d="M214,64 C222,80 246,88 270,82" stroke="' + H.line + '" stroke-width="1.3" opacity=".4"/>';
      o += '<path d="M226,36 C238,30 254,30 266,34" stroke="' + H.hi + '" stroke-width="2.4" opacity=".35"/>';
      o += '<path d="M282,34 q12,-6 16,4 M214,34 q-10,-8 -16,2" stroke="' + H.g + '" stroke-width="2.4"/></g>';
      o += tightTop(H);
      o += wisp(H, 191, 148, 246, 1) + wisp(H, 309, 148, 246, -1);
      return o;
    },
  };

  HAIRS.kakul = {
    name: 'Kâküllü kısa',
    back(ctx, H) {
      const pts = sym([[250, 73], [206, 77], [176, 99], [160, 135], [154, 180], [153, 228], [156, 266], [166, 286], [186, 294], [214, 292], [250, 290]]);
      return '<path d="' + sp(pts) + '" fill="' + H.gb + '"/>';
    },
    front(ctx, H) {
      const side = () => {
        const pts = [[250, 76], [212, 80], [185, 97], [168, 127], [160, 168], [158, 216], [161, 256], [170, 284], [184, 293], [193, 282], [190, 248], [189, 212], [189, 180], [191, 158], [197, 147, 1], [212, 149], [226, 146], [238, 150], [250, 147, 1]];
        let o = '<path d="' + sp(pts) + '" fill="' + H.g + '"/>';
        o += '<g fill="none" stroke-linecap="round"><path d="M214,92 C210,110 210,130 212,148 M232,88 C230,110 232,130 230,146 M198,104 C192,124 192,140 196,148" stroke="' + H.line + '" stroke-width="1.3" opacity=".45"/>';
        o += '<path d="M178,140 C172,180 172,230 178,280" stroke="' + H.hi + '" stroke-width="2" opacity=".3"/></g>';
        return o;
      };
      let o = side() + flipX(side());
      o += '<path d="M200,98 C222,86 278,86 300,98" fill="none" stroke="' + H.hi + '" stroke-width="5" stroke-linecap="round" opacity=".2"/>';
      return o;
    },
  };

  HAIRS.orgu = {
    name: 'Yan örgü',
    back(ctx, H) {
      const pts = sym([[250, 73], [207, 78], [177, 99], [161, 136], [156, 184], [156, 232], [162, 270], [182, 286], [214, 290], [250, 290]]);
      return '<path d="' + sp(pts) + '" fill="' + H.gb + '"/>';
    },
    front(ctx, H) {
      let o = '';
      // tepe: yandan ayrık, sağa taranmış
      const top = [[232, 76], [204, 82], [182, 100], [168, 130], [162, 170], [160, 214], [164, 250], [176, 266], [188, 250], [188, 220], [187.5, 196], [189, 174], [194, 152], [204, 132], [218, 116], [232, 104, 1], [252, 108], [272, 114], [292, 128], [306, 148], [311, 172], [312, 200], [316, 236], [326, 262], [336, 260], [340, 230], [339, 190], [334, 150], [322, 116], [300, 92], [268, 78]];
      o += '<path d="' + sp(top) + '" fill="' + H.g + '"/>';
      // örgü: birbirine geçen, sağa sola yatık parçalar
      const segs = 12;
      for (let i = 0; i < segs; i++) {
        const t = i / (segs - 1);
        const y = 262 + i * 20, x = 320 - Math.sin(t * Math.PI * 0.8) * 22 + t * 5;
        const w = 23 - t * 9, dir = i % 2 ? 1 : -1;
        const cx = x + dir * w * 0.28;
        o += '<ellipse cx="' + f(cx) + '" cy="' + f(y) + '" rx="' + f(w * 0.66) + '" ry="' + f(15 - t * 3) + '" transform="rotate(' + (dir * 34) + ' ' + f(cx) + ' ' + f(y) + ')" fill="' + H.g + '" stroke="' + H.line + '" stroke-width="1.1" stroke-opacity=".55"/>';
        o += '<path d="M' + f(cx - dir * w * 0.3) + ',' + f(y - 6) + ' q' + f(dir * w * 0.3) + ',6 ' + f(dir * w * 0.55) + ',10" fill="none" stroke="' + H.hi + '" stroke-width="1.4" opacity=".35"/>';
      }
      o += '<path d="M312,488 q-8,16 -3,32 q6,-10 10,-2 q3,-16 -3,-30Z" fill="' + H.g + '"/>';
      o += '<rect x="303" y="480" width="18" height="9" rx="4" fill="#f27ea9" stroke="#c4507a" stroke-width="1.2"/>';
      o += '<g fill="none" stroke-linecap="round"><path d="M232,106 C250,104 284,112 302,134 C312,148 316,170 318,200" stroke="' + H.line + '" stroke-width="1.4" opacity=".45"/><path d="M226,94 C206,104 190,124 184,150" stroke="' + H.hi + '" stroke-width="2.2" opacity=".3"/></g>';
      return o;
    },
  };

  // Spiral bukle: kıvrım kıvrım kenarlı, çapraz çizgili tutam
  function ringlet(H, x0, y0, len, w0, drift) {
    const coils = Math.max(3, Math.round(len / 26));
    const seg = len / coils;
    const cx = (y) => x0 + drift * Math.min(1, (y - y0) / len);
    const wd = (y) => w0 * (1 - 0.4 * Math.min(1, (y - y0) / len));
    const L = [], R = [];
    for (let k = 0; k <= coils * 2; k++) {
      const y = y0 + (seg / 2) * k;
      L.push([cx(y) - wd(y) / 2 - (k % 2 ? 2.4 : 0), y]);
      R.push([cx(y) + wd(y) / 2 + (k % 2 ? 0 : 2.4), y + seg / 4]);
    }
    const tip = [cx(y0 + len) + 1.5, y0 + len + seg * 0.75, 1];
    let s = '<path d="' + sp([...L, tip, ...R.reverse()]) + '" fill="' + H.g + '"/>';
    s += '<g fill="none" stroke-linecap="round">';
    for (let k = 0; k < coils; k++) {
      const y = y0 + seg * (k + 0.6);
      const l = cx(y) - wd(y) / 2 + 1, r = cx(y) + wd(y) / 2 - 1;
      s += '<path d="M' + f(l) + ',' + f(y - seg * 0.35) + ' C' + f(l + 3) + ',' + f(y + seg * 0.2) + ' ' + f(r - 5) + ',' + f(y + seg * 0.3) + ' ' + f(r) + ',' + f(y - seg * 0.05) + '" stroke="' + H.line + '" stroke-width="1.5" opacity=".55"/>';
      s += '<path d="M' + f(l + 4) + ',' + f(y - seg * 0.55) + ' C' + f(l + 6) + ',' + f(y - seg * 0.15) + ' ' + f(r - 8) + ',' + f(y - seg * 0.1) + ' ' + f(r - 3) + ',' + f(y - seg * 0.3) + '" stroke="' + H.hi + '" stroke-width="2.2" opacity=".35"/>';
    }
    s += '</g>';
    return s;
  }

  HAIRS.bukle = {
    name: 'Bukle',
    back(ctx, H) {
      const pts = sym([[250, 60], [204, 64], [166, 84], [142, 120], [130, 170], [124, 230], [120, 290], [121, 350], [126, 410], [134, 460], [150, 500], [176, 512], [206, 504], [228, 512], [250, 506]]);
      let o = '<path d="' + sp(pts) + '" fill="' + H.gb + '"/>';
      for (const [x, y, r] of [[128, 200, 14], [122, 270, 15], [122, 340, 15], [128, 410, 14], [140, 470, 14], [166, 506, 13]]) {
        o += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + H.gb + '"/><circle cx="' + mx(x) + '" cy="' + y + '" r="' + r + '" fill="' + H.gb + '"/>';
      }
      return o;
    },
    front(ctx, H) {
      let o = '';
      const curl = (x, y, r) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + r + '" fill="' + H.g + '"/><path d="M' + f(x - r * 0.5) + ',' + f(y) + ' a' + f(r * 0.5) + ',' + f(r * 0.5) + ' 0 1,1 ' + f(r * 0.6) + ',' + f(r * 0.35) + '" fill="none" stroke="' + H.line + '" stroke-width="1.2" opacity=".35"/>';
      const side = () => {
        let s = '';
        const top = [[250, 66], [214, 70], [186, 86], [168, 112], [158, 146], [154, 186], [156, 226], [168, 252], [186, 244], [188, 214], [187.5, 190], [189, 170], [194, 150], [204, 130], [220, 114], [238, 106], [250, 104]];
        s += ringlet(H, 160, 214, 196, 30, 4) + ringlet(H, 184, 226, 236, 28, 10);
        s += '<path d="' + sp(top) + '" fill="' + H.g + '"/>';
        for (const [x, y, r] of [[196, 84, 13], [176, 100, 14], [162, 126, 14], [156, 160, 14], [222, 76, 12], [158, 200, 13]]) s += curl(x, y, r);
        return s;
      };
      o += side() + flipX(side());
      o += '<path d="M250,76 C238,74 226,80 222,90 C232,86 244,88 250,96 C256,88 268,86 278,90 C274,80 262,74 250,76Z" fill="' + H.g + '"/>';
      return o;
    },
  };

  HAIRS.cifttopuz = {
    name: 'Çift topuz',
    ears: true,
    back() { return ''; },
    front(ctx, H) {
      const bun = (x) => {
        let s = '<circle cx="' + x + '" cy="74" r="30" fill="' + H.g + '"/>';
        s += '<path d="M' + (x - 18) + ',70 C' + (x - 14) + ',54 ' + (x + 10) + ',50 ' + (x + 18) + ',64 C' + (x + 24) + ',80 ' + (x + 6) + ',94 ' + (x - 8) + ',88 C' + (x - 18) + ',82 ' + (x - 12) + ',68 ' + (x) + ',70" fill="none" stroke="' + H.line + '" stroke-width="1.5" opacity=".5"/>';
        s += '<path d="M' + (x - 14) + ',56 C' + (x - 6) + ',48 ' + (x + 8) + ',48 ' + (x + 14) + ',54" fill="none" stroke="' + H.hi + '" stroke-width="2.4" opacity=".35"/>';
        return s;
      };
      let o = bun(196) + bun(304);
      o += tightTop(H);
      o += '<path d="M250,105 L250,80" stroke="' + H.line + '" stroke-width="1.6" opacity=".55"/>';
      o += wisp(H, 190, 148, 230, 1) + wisp(H, 310, 148, 230, -1);
      return o;
    },
  };

  // ---------- makyaj ----------
  const LIPS = {
    murdum: { name: 'Mürdüm', c: '#a24a5a' },
    nude: { name: 'Nude', c: '#c98272' },
    pembe: { name: 'Pembe', c: '#e2678f' },
    kirmizi: { name: 'Kırmızı', c: '#c8162c' },
    mercan: { name: 'Mercan', c: '#ef6b5a' },
    bordo: { name: 'Bordo', c: '#6e1424' },
    eflatun: { name: 'Eflatun', c: '#9b4f9e' },
  };
  const SHADOWS = {
    duman: { name: 'Dumanlı', c: ['#4b3330', '#8b6a62'] },
    kahve: { name: 'Kahve', c: ['#7a4b33', '#b98a6c'] },
    pembe: { name: 'Pembe', c: ['#c45487', '#f1a7c6'] },
    mor: { name: 'Mor', c: ['#5b3a8c', '#ad8fd8'] },
    mavi: { name: 'Mavi', c: ['#2b5aa6', '#8fb6ea'] },
    altin: { name: 'Altın', c: ['#a8762a', '#f0cf7a'] },
    sade: { name: 'Sade', c: ['#c99a87', '#e7c3b2'] },
  };
  const BLUSH = {
    pembe: { name: 'Pembe', c: '#f19f9c' },
    seftali: { name: 'Şeftali', c: '#f5a77d' },
    gul: { name: 'Gül', c: '#e3779a' },
    yok: { name: 'Yok', c: null },
  };

  // ---------- temel kıyafet (her zaman var, kıyafetlerin altında kalır) ----------
  function base(ctx, which) {
    let s = '';
    if (which !== 'top') {
      const sc = '#e9b9c8', sl = lineOf(sc);
      const shorts = sym([[250, 500], [178, 498], ...B.side.filter(([y]) => y > 506).map(([y, x]) => [x - 2, y]), [158, 616], [161, 640, 1], [205, 640], [244, 634, 1], [250, 612, 1]]);
      s += '<path d="' + sp(shorts) + '" fill="' + ctx.fill(sc) + '" stroke="' + sl + '" stroke-width="1.8" stroke-linejoin="round"/>';
    }
    if (which !== 'bottom') {
      const c = '#f7f1ea', l = lineOf(c);
      const tank = sym([[250, 322], [226, 318], [215, 306, 1], [205, 309, 1], [198, 330], [186, 360], ...B.side.filter(([y]) => y > 370 && y < 510).map(([y, x]) => [x - 1.5, y]), [175.5, 512, 1], [250, 516]]);
      s += '<path d="' + sp(tank) + '" fill="' + ctx.fill(c) + '" stroke="' + l + '" stroke-width="1.8" stroke-linejoin="round"/>';
    }
    return s;
  }

  // ---------- dışa açılan ----------
  window.DOLL = {
    f, sp, sym, mirror, flipX, interp, tone, mix, lum, lineOf, Ctx, B, SKIN, mx, lock,
    body, arms, face, base, hairDefs, HAIRS, HAIR_COLORS, LIPS, SHADOWS, BLUSH,
  };
})();
