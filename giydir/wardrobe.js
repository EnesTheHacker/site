/* Mina Giydirmece — gardırop: saçlar, kıyafetler, takılar, arka planlar ve bebeği bir araya getiren çizim. */
(function () {
  'use strict';
  const D = window.DOLL;
  const { sp, sym, flipX, interp, tone, mix, lum, lineOf, B, mx, f, lock, SKIN } = D;

  // ---------- geometri yardımcıları ----------
  const SHOULDER = [[158, 330], [166, 320], [178, 314.5], [194, 310.5], [212, 306.5], [226, 301], [232, 296]];
  const shY = (x) => interp(SHOULDER, x);
  const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function range(a, b, step) {
    const out = [], n = Math.max(1, Math.round(Math.abs(b - a) / step));
    for (let i = 0; i <= n; i++) out.push(a + (b - a) * (i / n));
    return out;
  }
  const P = (pts) => sp(sym(pts));
  const both = (s) => s + flipX(s);

  // ---------- boya: düz renk ya da desen + hacim gölgesi + çizgi ----------
  function shade(ctx) {
    return ctx.def('shade', '<linearGradient id="$ID" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".22" stop-color="#000" stop-opacity=".04"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset=".78" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>');
  }
  function shadeDown(ctx) {
    return ctx.def('shadeD', '<linearGradient id="$ID" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>');
  }
  const contrast = (c) => (lum(c) > 0.62 ? tone(c, -0.32) : lum(c) < 0.2 ? tone(c, 0.45) : '#ffffff');
  function pattern(ctx, kind, c, c2) {
    const fg = c2 || contrast(c);
    const id = 'pt' + kind + c.replace('#', '') + fg.replace('#', '');
    const P0 = '<pattern id="$ID" patternUnits="userSpaceOnUse" ';
    let m;
    switch (kind) {
      case 'dots':
        m = P0 + 'width="22" height="22"><rect width="22" height="22" fill="' + c + '"/><circle cx="5.5" cy="5.5" r="3.4" fill="' + fg + '"/><circle cx="16.5" cy="16.5" r="3.4" fill="' + fg + '"/></pattern>';
        break;
      case 'stripes':
        m = P0 + 'width="16" height="16"><rect width="16" height="16" fill="' + c + '"/><rect y="9" width="16" height="6" fill="' + fg + '"/></pattern>';
        break;
      case 'vstripes':
        m = P0 + 'width="12" height="12"><rect width="12" height="12" fill="' + c + '"/><rect x="8" width="2.5" height="12" fill="' + fg + '" opacity=".7"/></pattern>';
        break;
      case 'plaid': {
        const d = tone(c, -0.18);
        m = P0 + 'width="30" height="30"><rect width="30" height="30" fill="' + c + '"/><rect y="11" width="30" height="8" fill="' + d + '" opacity=".75"/><rect x="11" width="8" height="30" fill="' + d + '" opacity=".75"/><rect y="24" width="30" height="1.6" fill="' + fg + '" opacity=".8"/><rect x="24" width="1.6" height="30" fill="' + fg + '" opacity=".8"/></pattern>';
        break;
      }
      case 'floral': {
        const pc = c2 || (lum(c) > 0.7 ? '#f06ba0' : '#fff6fa'), cc = '#ffd75e', lc = '#5ea36b';
        const flower = (x, y, r, col) => { let o = ''; for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; o += '<circle cx="' + f(x + Math.cos(a) * r) + '" cy="' + f(y + Math.sin(a) * r) + '" r="' + f(r * 0.75) + '" fill="' + col + '"/>'; } return o + '<circle cx="' + x + '" cy="' + y + '" r="' + f(r * 0.55) + '" fill="' + cc + '"/>'; };
        m = P0 + 'width="46" height="46"><rect width="46" height="46" fill="' + c + '"/><ellipse cx="22" cy="12" rx="5" ry="2.4" fill="' + lc + '" transform="rotate(-30 22 12)"/><ellipse cx="38" cy="36" rx="5" ry="2.4" fill="' + lc + '" transform="rotate(40 38 36)"/>' + flower(12, 12, 4.2, pc) + flower(33, 31, 3.6, pc) + flower(6, 40, 2.6, '#fff') + '</pattern>';
        break;
      }
      case 'hearts': {
        const h = (x, y, s) => '<path d="M' + x + ',' + (y + s * 0.9) + ' C' + (x - s * 1.6) + ',' + (y - s * 0.2) + ' ' + (x - s * 0.6) + ',' + (y - s * 1.3) + ' ' + x + ',' + (y - s * 0.35) + ' C' + (x + s * 0.6) + ',' + (y - s * 1.3) + ' ' + (x + s * 1.6) + ',' + (y - s * 0.2) + ' ' + x + ',' + (y + s * 0.9) + 'Z" fill="' + fg + '"/>';
        m = P0 + 'width="34" height="34"><rect width="34" height="34" fill="' + c + '"/>' + h(9, 10, 4) + h(26, 27, 4) + '</pattern>';
        break;
      }
      case 'leopard': {
        const sp1 = tone(c, -0.35), sp2 = tone(c, -0.12);
        m = P0 + 'width="40" height="40"><rect width="40" height="40" fill="' + c + '"/>' +
          '<path d="M6,6 q5,-4 9,1 q-2,5 -8,4z M26,4 q6,0 7,5 q-5,3 -8,-1z M14,24 q5,-5 10,0 q-1,6 -9,5z M32,26 q5,1 5,6 q-6,1 -7,-3z M4,32 q4,-1 6,3 q-4,4 -7,0z" fill="none" stroke="' + sp1 + '" stroke-width="2.6" stroke-linecap="round"/>' +
          '<circle cx="10" cy="9" r="2.4" fill="' + sp2 + '"/><circle cx="29" cy="7" r="2" fill="' + sp2 + '"/><circle cx="19" cy="27" r="2.6" fill="' + sp2 + '"/></pattern>';
        break;
      }
      case 'knit': {
        const d = tone(c, lum(c) > 0.8 ? -0.07 : -0.08);
        m = P0 + 'width="10" height="12"><rect width="10" height="12" fill="' + c + '"/><path d="M1,0 l4,6 l4,-6 M1,6 l4,6 l4,-6" fill="none" stroke="' + d + '" stroke-width="1"/></pattern>';
        break;
      }
      case 'pointelle': {
        const d = tone(c, -0.1);
        m = P0 + 'width="16" height="14"><rect width="16" height="14" fill="' + c + '"/><path d="M4,2 l2.2,3.4 l-2.2,3.4 l-2.2,-3.4z M12,9 l2.2,3.4 l-2.2,3.4 l-2.2,-3.4z" fill="none" stroke="' + d + '" stroke-width=".9"/><circle cx="4" cy="5.4" r=".9" fill="' + d + '"/><circle cx="12" cy="12.4" r=".9" fill="' + d + '"/></pattern>';
        break;
      }
      case 'denim': {
        const d = tone(c, -0.06), l2 = tone(c, 0.06);
        m = P0 + 'width="6" height="6"><rect width="6" height="6" fill="' + c + '"/><path d="M0,6 L6,0" stroke="' + d + '" stroke-width="1.2"/><path d="M-1,1 L1,-1 M5,7 L7,5" stroke="' + d + '" stroke-width="1.2"/><path d="M0,3 L3,0" stroke="' + l2 + '" stroke-width=".6" opacity=".7"/></pattern>';
        break;
      }
      case 'sparkle': {
        const s1 = tone(c, 0.25), s2 = tone(c, -0.12);
        m = P0 + 'width="18" height="18"><rect width="18" height="18" fill="' + c + '"/><circle cx="4" cy="4" r="1.3" fill="' + s1 + '"/><circle cx="13" cy="9" r="1" fill="#fff" opacity=".9"/><circle cx="7" cy="14" r="1.2" fill="' + s2 + '"/><circle cx="16" cy="16" r=".8" fill="' + s1 + '"/></pattern>';
        break;
      }
      case 'sequin': {
        const s1 = tone(c, 0.18), s2 = tone(c, -0.1);
        m = P0 + 'width="10" height="9"><rect width="10" height="9" fill="' + s2 + '"/><circle cx="2.5" cy="2.5" r="2.4" fill="' + c + '"/><circle cx="7.5" cy="7" r="2.4" fill="' + c + '"/><circle cx="2" cy="2" r=".9" fill="' + s1 + '"/><circle cx="7" cy="6.5" r=".9" fill="#fff" opacity=".8"/></pattern>';
        break;
      }
      default:
        return c;
    }
    return ctx.def(id, m);
  }

  // d: yol; c: renk; o: {pattern, c2, line, sw, flat, down, op}
  function paint(ctx, d, c, o = {}) {
    const fill = o.pattern ? pattern(ctx, o.pattern, c, o.c2) : c;
    const line = o.line || lineOf(c);
    let s = '<path d="' + d + '" fill="' + fill + '" stroke="' + line + '" stroke-width="' + (o.sw || 1.8) + '" stroke-linejoin="round"' + (o.op ? ' opacity="' + o.op + '"' : '') + '/>';
    if (!o.flat) s += '<path d="' + d + '" fill="' + (o.down ? shadeDown(ctx) : shade(ctx)) + '"' + (o.op ? ' opacity="' + o.op + '"' : '') + '/>';
    return s;
  }
  const strokeP = (d, col, w, op, extra) => '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + (w || 1.4) + '" stroke-linecap="round" stroke-linejoin="round"' + (op != null ? ' opacity="' + op + '"' : '') + (extra || '') + '/>';

  // ---------- yaka şekilleri (sol yarı, ortadan boyna doğru) ----------
  function neckline(type, o) {
    switch (type) {
      case 'crew': return [[250, 313], [239, 311], [229.5, 306], [226, 301.5]];
      case 'high': return [[250, 299], [240, 298.5], [232, 296]];
      case 'scoop': return [[250, o.depth || 338], [234, 333], [223, 321], [218, 304]];
      case 'v': return [[250, o.depth || 356, 1], [235, 330], [224, 303]];
      case 'square': return [[250, o.depth || 334], [218, o.depth || 334, 1], [216, 305]];
      case 'boat': return [[250, 313], [228, 311], [204, 309]];
      case 'sweet': return [[250, o.depth || 350, 1], [241, 338], [230, 332], [220, 333, 1], [222.5, 304]];
      case 'strapless': return [[250, o.depth || 352, 1], [241, 339], [229, 333], [214, 335], [199, 343], [188, 353]];
      default: return [[250, 313], [226, 301.5]];
    }
  }

  // ---------- gövde parçası (bluz, elbise üstü, ceket gövdesi) ----------
  // o: neck, depth, sleeves (bool), strap (askı genişliği), off (omuz açık: üst kenar y), hem, e (bolluk), flare, flareFrom, hemCurve
  function torso(o) {
    const pts = [];
    const ease = o.e == null ? 3 : o.e;
    const flareFrom = o.flareFrom || 470;
    const E = (y) => ease + (o.flare || 0) * Math.pow(smooth((y - flareFrom) / Math.max(1, o.hem - flareFrom)), o.flarePow || 1);
    if (o.off) {
      // omuz açık: üst kenar kolların üstünden geçer
      pts.push([250, o.off + 4], [214, o.off + 1], [180, o.off - 2], [158, o.off - 1, 1], [166, o.off + 16], [178, 360]);
    } else {
      const nk = neckline(o.neck, o);
      pts.push(...nk);
      const nsx = nk[nk.length - 1][0];
      if (o.neck === 'strapless') {
        // askısız: yakadan doğrudan yan dikişe
      } else if (o.sleeves) {
        for (const x of [212, 194, 178]) if (x < nsx - 8) pts.push([x, shY(x) - 1.6]);
        pts.push([166, 318.5], [157, 330], [163, 346], [176, 357]);
      } else {
        const sx = nsx - (o.strap || 14);
        pts[pts.length - 1][2] = 1;
        pts.push([sx, shY(sx) - 1.2, 1]);
        if (o.halter) pts.push([sx - 4, 330], [190, 352]);
        else pts.push([sx - 4, 326], [sx - 8, 343], [186, 357]);
      }
    }
    for (const y of range(368, o.hem, 22)) pts.push([B.sideX(y) - E(y), y]);
    pts[pts.length - 1][2] = 1;
    const hx = pts[pts.length - 1][0];
    const hc = o.hemCurve || 0;
    pts.push([hx + (250 - hx) * 0.5, o.hem + hc * 0.75], [250, o.hem + hc]);
    return pts;
  }

  // ---------- kol (sol kol; sağ kol aynası) ----------
  // o: end (bitiş y), e (bolluk), puff (kabarıklık), bell (ispanyol paça), off (omuz açık üst kenarı), cuff (manşet yüksekliği)
  function sleeve(o) {
    const e = o.e == null ? 3 : o.e;
    const top = o.off || 312;
    const span = Math.max(1, o.end - top);
    const bulge = (y) => (o.puff || 0) * Math.sin(Math.PI * clamp((y - top) / span, 0, 1));
    const bellLen = o.bellLen || 80;
    const bell = (y) => (o.bell || 0) * Math.pow(smooth((y - (o.end - bellLen)) / bellLen), 1.3);
    const L = [], R = [];
    const ys = range(o.off ? top + 6 : 334, o.end, 20);
    for (const y of ys) {
      L.push([B.armOutX(y) - e - bulge(y) - bell(y), y]);
      R.push([B.armInX(y) + e * 0.7 + bulge(y) * 0.35 + bell(y) * 0.8, y + 2]);
    }
    L[L.length - 1][2] = 1;
    R[R.length - 1][2] = 1;
    const endIn = R[R.length - 1], endOut = L[L.length - 1];
    let pts;
    if (o.off) {
      pts = [[B.armInX(top) + e + 2, top + 4, 1], [B.armOutX(top) - e - 2, top - 1, 1], ...L, ...(o.bell ? [[(endIn[0] + endOut[0]) / 2, o.end + 6]] : []), ...R.reverse()];
    } else {
      pts = [[204, 308.5], [188, 310.5], [173, 314.5], [161.5, 321], ...L, ...(o.bell ? [[(endIn[0] + endOut[0]) / 2, o.end + 6]] : []), ...R.reverse(), [183.5 + e, 362], [194, 340]];
    }
    return { pts, endIn, endOut };
  }

  // ---------- etek ----------
  // o: waist, hem, e, flare, curve (yayılma eğrisi), pencil (dizde daralır), hemCurve
  function skirt(o) {
    const e = o.e == null ? 4 : o.e;
    const pts = [[250, o.waist], [B.sideX(o.waist) - e * 0.6, o.waist, 1]];
    const hipEnd = Math.min(o.hem - 10, 566);
    for (const y of range(o.waist + 16, hipEnd, 18)) pts.push([B.sideX(y) - e, y]);
    if (o.hem > hipEnd + 10) {
      const x0 = B.sideX(hipEnd) - e;
      for (const y of range(hipEnd + 24, o.hem, o.mermaid ? 22 : 26)) {
        const t = (y - hipEnd) / (o.hem - hipEnd);
        let x;
        if (o.mermaid) {
          const kx = B.legOutX(o.mermaid) - e;
          x = y <= o.mermaid ? x0 + (kx - x0) * smooth((y - hipEnd) / (o.mermaid - hipEnd)) : kx - (o.flare || 0) * Math.pow((y - o.mermaid) / (o.hem - o.mermaid), o.curve || 1.6);
        } else if (o.pencil) x = x0 + (B.legOutX(o.hem) - e - 2 - x0) * smooth(t);
        else x = x0 - (o.flare || 0) * Math.pow(t, o.curve || 1);
        pts.push([x, y]);
      }
    }
    pts[pts.length - 1][2] = 1;
    const hx = pts[pts.length - 1][0], hc = o.hemCurve == null ? 5 : o.hemCurve;
    pts.push([hx + (250 - hx) * 0.5, o.hem + hc * 0.8], [250, o.hem + hc]);
    return pts;
  }

  // ---------- pantolon / şort ----------
  // o: waist, hem, e, wide (paçada genişlik), wideFrom
  function pants(o) {
    const e = o.e == null ? 3 : o.e;
    const wf = o.wideFrom || 640;
    const E = (y) => e + (o.wide || 0) * Math.pow(smooth((y - wf) / Math.max(1, o.hem - wf)), o.widePow || 1);
    const pts = [[250, o.waist], [B.sideX(o.waist) - e * 0.6, o.waist, 1]];
    for (const y of range(o.waist + 18, 596, 18)) pts.push([B.sideX(y) - e, y]);
    for (const y of range(624, o.hem, 28)) pts.push([B.legOutX(y) - E(y), y]);
    pts[pts.length - 1][2] = 1;
    const inMax = o.inMax || 249.6;
    const Ein = (y) => e * 0.8 + (E(y) - e) * (o.inWide == null ? 0.35 : o.inWide);
    const hiX = Math.min(inMax, B.legInX(o.hem) + Ein(o.hem));
    pts.push([(pts[pts.length - 1][0] + hiX) / 2, o.hem + 2], [hiX, o.hem, 1]);
    for (const y of range(o.hem - 28, 640, 28)) if (y > (o.crotch || 606) + 20) pts.push([Math.min(inMax, B.legInX(y) + Ein(y)), y]);
    if ((o.crotch || 606) < 622) pts.push([Math.min(inMax, 249.6), 622]);
    pts.push([250, o.crotch || 606, 1]);
    return pts;
  }

  // Pantolonun y yüksekliğindeki dış ve iç kenarı (paça bantları, cepler, şeritler için)
  function pantsEdge(o, y) {
    const e = o.e == null ? 3 : o.e;
    const wf = o.wideFrom || 640;
    const E = e + (o.wide || 0) * Math.pow(smooth((y - wf) / Math.max(1, o.hem - wf)), o.widePow || 1);
    const Ein = e * 0.8 + (E - e) * (o.inWide == null ? 0.35 : o.inWide);
    return [y < 610 ? B.sideX(y) - e : B.legOutX(y) - E, Math.min(o.inMax || 249.6, B.legInX(y) + Ein)];
  }

  // Üst ve eteği tek parça yap: üstün yanı joinY'ye kadar, sonra etek
  function dressPts(top, bot, joinY) {
    const a = top.filter((p) => p[1] < joinY - 2 && !(p[0] === 250 && p[1] > 380));
    const b = bot.filter((p) => p[1] > joinY + 2 && p[0] !== 250 || (p[0] === 250 && p[1] > joinY + 40));
    return a.map((p) => [p[0], p[1]]).concat(b);
  }

  // ---------- ceket paneli (sol) ----------
  // o: hem, e, flare, front (ön kenar x), breakY (yaka kırılma), hemCurve
  function jacketPanel(o) {
    const e = o.e == null ? 7 : o.e;
    const E = (y) => e + (o.flare || 0) * smooth((y - 470) / Math.max(1, o.hem - 470));
    const pts = [[o.neckX || 227, o.neckY || 297, 1], [212, 304], [194, 308.5], [178, 312.5], [165, 317.5], [155, 329], [160, 347], [174, 358]];
    for (const y of range(370, o.hem, 24)) pts.push([B.sideX(y) - E(y), y]);
    pts[pts.length - 1][2] = 1;
    const fx = o.front || 238;
    const hx = pts[pts.length - 1][0];
    pts.push([hx + (fx - hx) * 0.5, o.hem + (o.hemCurve || 3)], [fx, o.hem + (o.hemCurve || 3) * 0.6, 1]);
    pts.push([fx + 1, (o.breakY || 430) + 20], [fx, o.breakY || 430, 1]);
    return pts;
  }

  window.WARD = { dressPts, jacketPanel, shY, smooth, clamp, range, P, both, paint, pattern, strokeP, neckline, torso, sleeve, skirt, pants, pantsEdge, shade, shadeDown, contrast };
})();
