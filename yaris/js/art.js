/* Gazla! — çizimler: arabalar, ağaçlar, tabelalar, binalar, arka planlar.
   Hepsi kodla çiziliyor; yarış başlarken seçilen saate (gündüz/akşam/gece) göre bir kez çizilip saklanıyor. */
(() => {
  'use strict';
  const Y = window.Y;
  const { clamp, lerp, hex2rgb, rgb, canvas, rr } = Y;

  const FONT_D = '"Russo One", "Arial Black", Impact, sans-serif';
  const FONT_T = '"Chakra Petch", "Arial Narrow", system-ui, sans-serif';
  Y.FONT_D = FONT_D;
  Y.FONT_T = FONT_T;

  // ---------- time of day ----------
  Y.LIGHTS = {
    gunduz: {
      label: 'Gündüz', mul: [1, 1, 1], add: [0, 0, 0], night: 0,
      fog: '#c3d6e3', fogStart: 0.42, fogMax: 0.92,
      sky: [[0, '#2766c2'], [0.5, '#5f9fdc'], [0.85, '#a9cfe9'], [1, '#d3e7f1']],
      lineK: 1, reflK: 1,
    },
    aksam: {
      label: 'Akşam', mul: [0.86, 0.68, 0.7], add: [26, 10, 22], night: 0.35,
      fog: '#d48a7c', fogStart: 0.3, fogMax: 0.94,
      sky: [[0, '#17173f'], [0.32, '#432f6e'], [0.62, '#b14f7a'], [0.86, '#f08b5e'], [1, '#ffc977']],
      lineK: 0.85, reflK: 0.8,
    },
    gece: {
      label: 'Gece', mul: [0.2, 0.24, 0.36], add: [3, 4, 10], night: 1,
      fog: '#0a1224', fogStart: 0.16, fogMax: 0.97,
      sky: [[0, '#01030a'], [0.55, '#050d24'], [1, '#132547']],
      lineK: 0.55, reflK: 0.6,
    },
  };

  // A paint object turns daylight colours into the chosen light.
  Y.makePaint = (key) => {
    const L = Y.LIGHTS[key];
    const cache = new Map();
    const conv = (hex, k) => {
      const ck = hex + '|' + k;
      let v = cache.get(ck);
      if (v) return v;
      const c = hex2rgb(hex);
      v = rgb(
        c[0] * (1 + (L.mul[0] - 1) * k) + L.add[0] * k,
        c[1] * (1 + (L.mul[1] - 1) * k) + L.add[1] * k,
        c[2] * (1 + (L.mul[2] - 1) * k) + L.add[2] * k
      );
      cache.set(ck, v);
      return v;
    };
    const P = {
      key, L, night: L.night,
      c: (hex, k = 1) => conv(hex, k),
      rgbOf: (hex, k = 1) => {
        const c = hex2rgb(hex);
        return [
          c[0] * (1 + (L.mul[0] - 1) * k) + L.add[0] * k,
          c[1] * (1 + (L.mul[1] - 1) * k) + L.add[1] * k,
          c[2] * (1 + (L.mul[2] - 1) * k) + L.add[2] * k,
        ];
      },
      // windows: glass by day, randomly lit at night
      win: (r, litP = 0.55) => {
        if (L.night > 0.5) return r() < litP ? (r() < 0.85 ? '#ffd27a' : '#bcd8ff') : conv('#3a4656', 1);
        if (L.night > 0.2) return r() < litP * 0.45 ? '#ffc874' : conv('#7d98b0', 1);
        return conv(r() < 0.5 ? '#7f9db4' : '#93b1c6', 1);
      },
    };
    return P;
  };

  // ---------- drawing helpers ----------
  const lin = (g, x0, y0, x1, y1, stops) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    for (const [o, c] of stops) gr.addColorStop(o, c);
    return gr;
  };
  const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Y.TAU); g.fill(); };
  const ellipse = (g, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Y.TAU); g.fill(); };
  const poly = (g, pts) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); };
  const glow = (g, x, y, r, col, a = 1) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = hex2rgb(col);
    gr.addColorStop(0, rgb(c[0], c[1], c[2], 0.9 * a));
    gr.addColorStop(0.25, rgb(c[0], c[1], c[2], 0.45 * a));
    gr.addColorStop(1, rgb(c[0], c[1], c[2], 0));
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const fitText = (g, text, maxW, size, weight, family) => {
    let s = size;
    g.font = `${weight} ${s}px ${family}`;
    while (s > 6 && g.measureText(text).width > maxW) { s -= 1; g.font = `${weight} ${s}px ${family}`; }
    return s;
  };
  const shadow = (g, cx, cy, rx, ry, a = 0.35) => {
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rx);
    gr.addColorStop(0, `rgba(0,0,0,${a})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.translate(-cx, -cy);
    g.fillStyle = gr; g.fillRect(cx - rx, cy - rx, rx * 2, rx * 2);
    g.restore();
  };

  // ======================================================================
  //  ROADSIDE SPRITES. Each kind: canvas size (cw × ch), world width (ww),
  //  anchor (ax: 0..1 of width that sits on the ground point).
  // ======================================================================
  const K = {};

  K.pine = {
    cw: 200, ch: 460, ww: 1750,
    draw(g, w, h, P, r, p) {
      const snow = !!p.snow;
      const cx = w / 2;
      g.fillStyle = P.c('#4b3322');
      g.fillRect(cx - w * 0.045, h * 0.8, w * 0.09, h * 0.2);
      const tiers = 6;
      const dark = P.c(snow ? '#1d3d2b' : '#1b4227');
      const mid = P.c(snow ? '#2a5638' : '#285d34');
      const lite = P.c(snow ? '#3c6d4c' : '#3c7a44');
      const sn = P.c('#eef3f8'), snd = P.c('#c9d6e6');
      for (let i = 0; i < tiers; i++) {
        const t = i / (tiers - 1);
        const top = h * (0.0 + t * 0.58) + (i ? h * 0.02 : 0);
        const bot = top + h * (0.2 + t * 0.06);
        const half = w * (0.13 + t * 0.35) * (0.92 + r() * 0.12);
        const th = bot - top;
        g.beginPath();
        g.moveTo(cx, top);
        g.lineTo(cx + half, bot);
        const teeth = 4 + i;
        for (let k = teeth; k >= 0; k--) {
          const x = cx - half + 2 * half * (k / teeth);
          g.lineTo(x, bot - (k % 2 ? th * 0.12 : 0));
        }
        g.closePath();
        g.fillStyle = lin(g, cx - half, 0, cx + half, 0, [[0, dark], [0.55, mid], [1, lite]]);
        g.fill();
        if (snow) {
          const pts = [];
          const e = (u, side, drop) => [cx + side * half * u, top + th * u + th * drop];
          pts.push(...e(0, 1, 0));
          pts.push(...e(0.95, 1, -0.06));
          pts.push(...e(0.7, 1, 0.1));
          pts.push(...e(0.45, 1, 0.16));
          pts.push(...e(0.15, 1, 0.24));
          pts.push(...e(0.2, -1, 0.2));
          pts.push(...e(0.55, -1, 0.12));
          pts.push(...e(0.9, -1, -0.04));
          poly(g, pts);
          g.fillStyle = lin(g, cx - half, 0, cx + half, 0, [[0, snd], [0.6, sn]]);
          g.fill();
        }
      }
    },
  };

  K.poplar = {
    cw: 120, ch: 470, ww: 1050,
    draw(g, w, h, P, r, p) {
      const cx = w / 2;
      g.fillStyle = P.c('#5a4530');
      g.fillRect(cx - w * 0.045, h * 0.74, w * 0.09, h * 0.26);
      const autumn = p.v === 2;
      const cols = autumn
        ? [P.c('#7a6a24'), P.c('#a88f2c'), P.c('#c9ab45'), P.c('#5e5220')]
        : [P.c('#2f5a24'), P.c('#45762f'), P.c('#649a3f'), P.c('#244a1d')];
      g.fillStyle = cols[3];
      ellipse(g, cx, h * 0.42, w * 0.36, h * 0.38);
      for (let i = 0; i < 90; i++) {
        const t = r();
        const y = h * (0.05 + t * 0.72);
        const spread = Math.sin(Math.PI * (0.08 + t * 0.9)) * w * 0.36;
        const x = cx + (r() * 2 - 1) * spread;
        const rad = w * (0.06 + r() * 0.07);
        const side = (x - cx) / (w * 0.4);
        g.fillStyle = side > 0.2 ? (r() < 0.6 ? cols[2] : cols[1]) : side < -0.25 ? (r() < 0.6 ? cols[3] : cols[0]) : r() < 0.5 ? cols[1] : cols[0];
        ellipse(g, x, y, rad, rad * 1.3);
      }
    },
  };

  K.tree = {
    cw: 260, ch: 300, ww: 2300,
    draw(g, w, h, P, r, p) {
      const cx = w / 2;
      const bare = !!p.bare;
      g.fillStyle = P.c('#5b4331');
      poly(g, [cx - w * 0.05, h, cx + w * 0.05, h, cx + w * 0.035, h * 0.45, cx - w * 0.035, h * 0.45]);
      g.fill();
      if (bare) {
        g.strokeStyle = P.c('#5b4331');
        g.lineCap = 'round';
        const branch = (x, y, a, len, wd, d) => {
          if (d > 4 || len < 6) return;
          const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
          g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
          branch(x2, y2, a - 0.35 - r() * 0.3, len * 0.72, wd * 0.65, d + 1);
          branch(x2, y2, a + 0.35 + r() * 0.3, len * 0.72, wd * 0.65, d + 1);
        };
        branch(cx, h * 0.5, -Math.PI / 2, h * 0.2, w * 0.035, 0);
        if (p.snow) {
          g.fillStyle = P.c('#eef3f8');
          for (let i = 0; i < 40; i++) ellipse(g, cx + (r() * 2 - 1) * w * 0.3, h * (0.12 + r() * 0.35), w * 0.025, h * 0.008);
        }
        return;
      }
      const cols = [P.c('#2c5a27'), P.c('#3e7533'), P.c('#5d9442'), P.c('#7cad52')];
      const blobs = [];
      for (let i = 0; i < 26; i++) {
        const a = r() * Y.TAU, d = Math.sqrt(r());
        blobs.push([cx + Math.cos(a) * d * w * 0.3, h * 0.38 + Math.sin(a) * d * h * 0.26, w * (0.1 + r() * 0.09)]);
      }
      blobs.sort((a, b) => a[1] - b[1]);
      g.fillStyle = cols[0];
      for (const [x, y, rad] of blobs) circle(g, x, y + rad * 0.15, rad);
      for (const [x, y, rad] of blobs) {
        const lit = (x - cx) / w * 1.4 - (y - h * 0.38) / h * 1.6 + r() * 0.3;
        g.fillStyle = lit > 0.35 ? cols[3] : lit > 0.05 ? cols[2] : cols[1];
        circle(g, x - rad * 0.1, y - rad * 0.1, rad * 0.82);
      }
    },
  };

  K.bush = {
    cw: 220, ch: 140, ww: 1800,
    draw(g, w, h, P, r) {
      const cols = [P.c('#2d5525'), P.c('#3f7031'), P.c('#5a8f3f'), P.c('#78a852')];
      const bl = [];
      for (let i = 0; i < 18; i++) bl.push([w * (0.15 + r() * 0.7), h * (0.35 + r() * 0.4), w * (0.08 + r() * 0.08)]);
      g.fillStyle = cols[0];
      for (const [x, y, rad] of bl) circle(g, x, y + rad * 0.2, rad * 1.05);
      g.fillStyle = cols[0];
      g.fillRect(w * 0.15, h * 0.7, w * 0.7, h * 0.3);
      for (const [x, y, rad] of bl) {
        g.fillStyle = r() < 0.4 ? cols[1] : x > w * 0.55 ? cols[3] : cols[2];
        circle(g, x - rad * 0.15, y - rad * 0.2, rad * 0.75);
      }
      // a few hazelnuts
      g.fillStyle = P.c('#8a5a2b');
      for (let i = 0; i < 8; i++) circle(g, w * (0.25 + r() * 0.5), h * (0.4 + r() * 0.35), w * 0.012);
    },
  };

  K.rock = {
    cw: 180, ch: 120, ww: 1400,
    draw(g, w, h, P, r, p) {
      const pts = [];
      const n = 9;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const a = Math.PI + t * Math.PI;
        pts.push(w / 2 + Math.cos(a) * w * (0.4 + r() * 0.08), h - 2 + Math.sin(a) * h * (0.8 + r() * 0.15));
      }
      poly(g, pts);
      g.fillStyle = lin(g, 0, 0, w, h, [[0, P.c('#9b9a95')], [0.6, P.c('#77766f')], [1, P.c('#55544f')]]);
      g.fill();
      g.fillStyle = P.c('#b5b4ae');
      poly(g, [w * 0.3, h * 0.35, w * 0.5, h * 0.2, w * 0.62, h * 0.4, w * 0.45, h * 0.5]);
      g.fill();
      if (p.snow) {
        g.fillStyle = P.c('#eef3f8');
        poly(g, [w * 0.15, h * 0.55, w * 0.32, h * 0.25, w * 0.52, h * 0.16, w * 0.75, h * 0.3, w * 0.86, h * 0.55, w * 0.6, h * 0.42, w * 0.4, h * 0.45]);
        g.fill();
      }
    },
  };

  K.snowbank = {
    cw: 240, ch: 80, ww: 2000,
    draw(g, w, h, P, r) {
      g.beginPath();
      g.moveTo(0, h);
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        g.lineTo(t * w, h - Math.sin(t * Math.PI) * h * (0.65 + r() * 0.3));
      }
      g.lineTo(w, h);
      g.closePath();
      g.fillStyle = lin(g, 0, 0, 0, h, [[0, P.c('#ffffff')], [1, P.c('#c7d3e2')]]);
      g.fill();
    },
  };

  K.snowman = {
    cw: 90, ch: 130, ww: 560,
    draw(g, w, h, P) {
      const cx = w / 2;
      const snow = lin(g, 0, 0, w, 0, [[0, P.c('#cfdbe8')], [0.6, P.c('#ffffff')]]);
      g.fillStyle = snow;
      circle(g, cx, h * 0.74, w * 0.36);
      circle(g, cx, h * 0.42, w * 0.26);
      circle(g, cx, h * 0.18, w * 0.18);
      g.fillStyle = P.c('#222222');
      circle(g, cx - w * 0.06, h * 0.15, w * 0.025);
      circle(g, cx + w * 0.06, h * 0.15, w * 0.025);
      for (let i = 0; i < 3; i++) circle(g, cx, h * (0.36 + i * 0.07), w * 0.025);
      g.fillStyle = P.c('#ee7a1f');
      poly(g, [cx, h * 0.19, cx + w * 0.2, h * 0.21, cx, h * 0.23]);
      g.fill();
      g.fillStyle = P.c('#c8102e');
      g.fillRect(cx - w * 0.2, h * 0.27, w * 0.4, h * 0.04);
      g.fillRect(cx + w * 0.08, h * 0.27, w * 0.07, h * 0.12);
      g.fillStyle = P.c('#202020');
      g.fillRect(cx - w * 0.16, h * 0.04, w * 0.32, h * 0.025);
      g.fillRect(cx - w * 0.1, -2, w * 0.2, h * 0.06);
    },
  };

  K.house = {
    cw: 300, ch: 250, ww: 3600,
    draw(g, w, h, P, r, p) {
      const v = p.v || 0;
      const wall = P.c(['#efe5d3', '#f1d3a6', '#e6e0d8', '#d9e4e6'][v % 4]);
      const wallS = P.c(['#d4c7af', '#d2b080', '#c8c0b6', '#b8c6c9'][v % 4]);
      const roof = P.c(['#b0452e', '#a03c2a', '#8b3a2c', '#b8583a'][v % 4]);
      const roofD = P.c(['#7e2f1f', '#73291c', '#622a20', '#843c26'][v % 4]);
      const floors = v % 2 ? 2 : 1;
      const by = h * (floors === 2 ? 0.34 : 0.5), bx = w * 0.1, bw = w * 0.8;
      g.fillStyle = wall;
      g.fillRect(bx, by, bw, h - by);
      g.fillStyle = wallS;
      g.fillRect(bx + bw * 0.78, by, bw * 0.22, h - by);
      const ry = by - h * 0.2;
      poly(g, [w * 0.04, by + 3, w * 0.2, ry, w * 0.8, ry, w * 0.96, by + 3]);
      g.fillStyle = lin(g, 0, ry, 0, by, [[0, roof], [1, roofD]]);
      g.fill();
      g.strokeStyle = roofD; g.lineWidth = 1;
      for (let y = ry + 6; y < by; y += 6) { g.beginPath(); g.moveTo(w * 0.06, y); g.lineTo(w * 0.94, y); g.stroke(); }
      g.fillStyle = P.c('#8c7766');
      g.fillRect(w * 0.66, ry - h * 0.08, w * 0.06, h * 0.1);
      const night = P.night > 0.5;
      const rows = floors;
      for (let f = 0; f < rows; f++) {
        const wy = by + (h - by) * (0.14 + f * 0.48);
        const wh = (h - by) * (floors === 2 ? 0.26 : 0.36);
        for (let i = 0; i < 3; i++) {
          if (f === rows - 1 && i === 1) continue;
          const wx = bx + bw * (0.1 + i * 0.3);
          const col = P.win(r, 0.6);
          if (night && col.startsWith('#')) glow(g, wx + bw * 0.1, wy + wh / 2, bw * 0.2, col, 0.35);
          g.fillStyle = P.c('#ffffff', 0.7);
          g.fillRect(wx - 2, wy - 2, bw * 0.2 + 4, wh + 4);
          g.fillStyle = col;
          g.fillRect(wx, wy, bw * 0.2, wh);
          g.fillStyle = P.c('#ffffff', 0.7);
          g.fillRect(wx + bw * 0.095, wy, 2, wh);
        }
      }
      g.fillStyle = P.c('#6b4a33');
      g.fillRect(bx + bw * 0.42, h - (h - by) * 0.42, bw * 0.16, (h - by) * 0.42);
    },
  };

  K.mosque = {
    cw: 300, ch: 440, ww: 4600,
    draw(g, w, h, P, r) {
      const wall = P.c('#ece8e0'), wallS = P.c('#cfc8bc');
      const lead = P.c('#8592a0'), leadD = P.c('#5c6875');
      // body
      g.fillStyle = wall;
      g.fillRect(w * 0.08, h * 0.66, w * 0.6, h * 0.34);
      g.fillStyle = wallS;
      g.fillRect(w * 0.52, h * 0.66, w * 0.16, h * 0.34);
      // drum + dome
      g.fillStyle = wall;
      g.fillRect(w * 0.18, h * 0.58, w * 0.4, h * 0.09);
      g.fillStyle = lin(g, w * 0.16, 0, w * 0.6, 0, [[0, leadD], [0.65, lead], [1, P.c('#a8b3bf')]]);
      g.beginPath(); g.ellipse(w * 0.38, h * 0.585, w * 0.21, h * 0.13, 0, Math.PI, 0); g.fill();
      g.fillStyle = P.c('#c9a646');
      g.fillRect(w * 0.375, h * 0.415, w * 0.01, h * 0.045);
      // windows
      const night = P.night > 0.5;
      for (let i = 0; i < 4; i++) {
        const x = w * (0.13 + i * 0.13), y = h * 0.74;
        const col = night ? '#ffd88a' : P.c('#6c8396');
        if (night) glow(g, x + w * 0.03, y + h * 0.04, w * 0.08, '#ffd88a', 0.4);
        g.fillStyle = col;
        g.beginPath(); g.moveTo(x, y + h * 0.1); g.lineTo(x, y + h * 0.02); g.quadraticCurveTo(x + w * 0.03, y - h * 0.02, x + w * 0.06, y + h * 0.02); g.lineTo(x + w * 0.06, y + h * 0.1); g.fill();
      }
      // minaret
      const mx = w * 0.8, mw = w * 0.07;
      g.fillStyle = lin(g, mx - mw / 2, 0, mx + mw / 2, 0, [[0, wallS], [0.5, wall], [1, wallS]]);
      g.fillRect(mx - mw / 2, h * 0.12, mw, h * 0.88);
      g.fillStyle = wallS;
      g.fillRect(mx - mw * 0.9, h * 0.36, mw * 1.8, h * 0.02);
      g.fillRect(mx - mw * 0.75, h * 0.38, mw * 1.5, h * 0.012);
      g.fillStyle = lead;
      poly(g, [mx - mw * 0.62, h * 0.12, mx, h * 0.015, mx + mw * 0.62, h * 0.12]);
      g.fill();
      g.fillStyle = P.c('#c9a646');
      g.fillRect(mx - 1, 0, 2, h * 0.02);
      if (night) {
        for (let i = -2; i <= 2; i++) {
          glow(g, mx + i * mw * 0.4, h * 0.355, w * 0.035, '#fff2c0', 0.9);
        }
      }
    },
  };

  K.billboard = {
    cw: 360, ch: 260, ww: 3300,
    draw(g, w, h, P, r, p) {
      const night = P.night > 0.5;
      g.fillStyle = P.c('#5c6168');
      g.fillRect(w * 0.22, h * 0.55, w * 0.04, h * 0.45);
      g.fillRect(w * 0.74, h * 0.55, w * 0.04, h * 0.45);
      const bx = w * 0.03, by = h * 0.04, bw = w * 0.94, bh = h * 0.56;
      g.fillStyle = P.c('#e9ecef', 0.8);
      g.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
      const k = night ? 0.35 : 1; // lit billboard at night
      const bg = P.c(p.bg || '#d71f26', k);
      g.fillStyle = bg;
      g.fillRect(bx, by, bw, bh);
      if (p.bg2) {
        g.fillStyle = P.c(p.bg2, k);
        poly(g, [bx + bw * 0.62, by, bx + bw, by, bx + bw, by + bh, bx + bw * 0.5, by + bh]);
        g.fill();
      }
      g.fillStyle = P.c(p.fg || '#ffffff', k * 0.5);
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      const s1 = fitText(g, p.l1, bw * 0.9, 50, 400, FONT_D);
      g.fillText(p.l1, bx + bw * 0.05, by + bh * 0.2 + s1 * 0.95);
      if (p.l2) {
        fitText(g, p.l2, bw * 0.9, 28, 700, FONT_T);
        g.fillStyle = P.c(p.fg2 || p.fg || '#ffffff', k * 0.5);
        g.fillText(p.l2, bx + bw * 0.05, by + bh * 0.86);
      }
      if (night) {
        // spot lights on top
        g.fillStyle = '#ffffff';
        for (const x of [0.25, 0.75]) {
          g.fillRect(w * x - 6, 2, 12, 4);
        }
      }
    },
  };

  K.sign = {
    // green motorway distance sign
    cw: 240, ch: 300, ww: 1500,
    draw(g, w, h, P, r, p) {
      g.fillStyle = P.c('#70757b');
      g.fillRect(w * 0.18, h * 0.5, w * 0.05, h * 0.5);
      g.fillRect(w * 0.77, h * 0.5, w * 0.05, h * 0.5);
      const lines = p.lines;
      const bh = h * (0.12 + 0.13 * lines.length);
      const by = h * 0.55 - bh;
      const k = P.L.reflK;
      rr(g, w * 0.04, by, w * 0.92, bh, 8);
      g.fillStyle = P.c('#ffffff', 0.5 * k);
      g.fill();
      rr(g, w * 0.06, by + h * 0.012, w * 0.88, bh - h * 0.024, 6);
      g.fillStyle = P.c('#0b6b3a', 0.85 * k);
      g.fill();
      g.fillStyle = P.c('#ffffff', 0.4 * k);
      g.textBaseline = 'middle';
      lines.forEach((ln, i) => {
        const y = by + h * 0.06 + (i + 0.5) * h * 0.13;
        g.font = `700 ${Math.round(h * 0.1)}px ${FONT_T}`;
        g.textAlign = 'left';
        g.fillText(ln[0], w * 0.11, y);
        g.textAlign = 'right';
        g.fillText(ln[1], w * 0.89, y);
      });
    },
  };

  K.chevron = {
    cw: 80, ch: 160, ww: 420,
    draw(g, w, h, P, r, p) {
      const k = P.L.reflK;
      g.fillStyle = P.c('#70757b');
      g.fillRect(w * 0.44, h * 0.45, w * 0.12, h * 0.55);
      g.fillStyle = P.c('#ffcc00', 0.75 * k);
      g.fillRect(w * 0.06, h * 0.04, w * 0.88, h * 0.46);
      g.fillStyle = P.c('#111111', 0.6);
      const d = p.dir; // -1 points left, 1 points right
      for (let i = 0; i < 2; i++) {
        const y0 = h * (0.09 + i * 0.19), y1 = y0 + h * 0.08, y2 = y0 + h * 0.16;
        const xa = d > 0 ? w * 0.22 : w * 0.78, xb = d > 0 ? w * 0.72 : w * 0.28;
        g.beginPath();
        g.moveTo(xa, y0); g.lineTo(xa + d * w * 0.14, y0); g.lineTo(xb + d * w * 0.05, y1); g.lineTo(xa + d * w * 0.14, y2); g.lineTo(xa, y2); g.lineTo(xb - d * w * 0.09, y1);
        g.closePath(); g.fill();
      }
    },
  };

  K.limit = {
    cw: 80, ch: 210, ww: 420,
    draw(g, w, h, P, r, p) {
      const k = P.L.reflK;
      g.fillStyle = P.c('#70757b');
      g.fillRect(w * 0.45, h * 0.3, w * 0.1, h * 0.7);
      g.fillStyle = P.c('#d4141c', 0.75 * k);
      circle(g, w / 2, h * 0.2, w * 0.46);
      g.fillStyle = P.c('#ffffff', 0.6 * k);
      circle(g, w / 2, h * 0.2, w * 0.36);
      g.fillStyle = P.c('#111111', 0.6);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, String(p.n), w * 0.6, 34, 700, FONT_T);
      g.fillText(String(p.n), w / 2, h * 0.205);
    },
  };

  K.lamp = {
    cw: 260, ch: 520, ww: 1900,
    anchor(p) { return p.side > 0 ? 0.82 : 0.18; },
    draw(g, w, h, P, r, p) {
      const s = p.side > 0 ? -1 : 1; // arm direction
      const px = p.side > 0 ? w * 0.82 : w * 0.18;
      const col = P.c('#8a9097');
      g.fillStyle = lin(g, px - 5, 0, px + 5, 0, [[0, P.c('#6b7076')], [1, col]]);
      poly(g, [px - 6, h, px + 6, h, px + 3, h * 0.1, px - 3, h * 0.1]);
      g.fill();
      g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(px, h * 0.11); g.quadraticCurveTo(px, h * 0.05, px + s * w * 0.18, h * 0.05); g.lineTo(px + s * w * 0.5, h * 0.06); g.stroke();
      const hx = px + s * w * 0.5;
      g.fillStyle = P.c('#4a4f55');
      rr(g, hx - w * 0.08, h * 0.05, w * 0.16, h * 0.028, 6); g.fill();
      if (P.night > 0.3) {
        glow(g, hx, h * 0.085, w * 0.45, '#ffd59a', 0.55 * P.night + 0.15);
        g.fillStyle = '#fff4d8';
        rr(g, hx - w * 0.065, h * 0.072, w * 0.13, h * 0.014, 4); g.fill();
      } else {
        g.fillStyle = P.c('#d8dde2');
        rr(g, hx - w * 0.065, h * 0.072, w * 0.13, h * 0.012, 4); g.fill();
      }
    },
  };

  K.pylon = {
    cw: 220, ch: 520, ww: 3000,
    draw(g, w, h, P) {
      g.strokeStyle = P.c('#8d949b');
      g.lineWidth = 3;
      const cx = w / 2;
      const L = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
      const halfAt = (y) => lerp(w * 0.04, w * 0.33, (y / h) ** 1.3) ; // legs widen downwards
      L(cx - w * 0.33, h, cx - w * 0.05, h * 0.06);
      L(cx + w * 0.33, h, cx + w * 0.05, h * 0.06);
      g.lineWidth = 1.5;
      for (let y = h * 0.12; y < h; y += h * 0.07) {
        const y2 = y + h * 0.07;
        const a = cx - halfAt(y) * 0.95, b = cx + halfAt(y) * 0.95, c = cx - halfAt(y2) * 0.95, d = cx + halfAt(y2) * 0.95;
        L(a, y, d, y2); L(b, y, c, y2); L(a, y, b, y);
      }
      g.lineWidth = 3;
      for (const [y, wd] of [[h * 0.16, 0.46], [h * 0.3, 0.42], [h * 0.06, 0.25]]) {
        L(cx - w * wd, y, cx + w * wd, y);
        g.lineWidth = 1.5;
        L(cx - w * wd, y, cx - w * 0.06, y + h * 0.04);
        L(cx + w * wd, y, cx + w * 0.06, y + h * 0.04);
        g.lineWidth = 3;
        g.fillStyle = P.c('#c7ccd1');
        for (const s of [-1, 1]) g.fillRect(cx + s * w * wd - 2, y, 4, h * 0.035);
      }
    },
  };

  K.apt = {
    cw: 260, ch: 400, ww: 7400,
    draw(g, w, h, P, r, p) {
      const v = p.v || 0;
      const cols = ['#e9dcc4', '#d8c3c3', '#c9d6dd', '#e3d6a8', '#d4d4cf', '#e4c9a9'];
      const base = P.c(cols[v % cols.length]);
      const side = P.c(Y.shade(cols[v % cols.length], 0.82));
      const floors = 8 + (v % 4) * 2;
      const top = h * (1 - floors * 0.083) ;
      const y0 = Math.max(h * 0.08, top);
      g.fillStyle = base;
      g.fillRect(w * 0.06, y0, w * 0.88, h - y0);
      g.fillStyle = side;
      g.fillRect(w * 0.78, y0, w * 0.16, h - y0);
      g.fillStyle = P.c('#8b8f94');
      g.fillRect(w * 0.04, y0 - 4, w * 0.92, 6);
      // rooftop: water tanks and solar heaters
      g.fillStyle = P.c('#9aa3ab');
      for (let i = 0; i < 3; i++) {
        const x = w * (0.14 + i * 0.25);
        poly(g, [x, y0 - 4, x + w * 0.12, y0 - 4, x + w * 0.1, y0 - h * 0.035, x + w * 0.02, y0 - h * 0.035]);
        g.fill();
        g.fillStyle = P.c('#e4e7ea');
        g.fillRect(x + w * 0.02, y0 - h * 0.05, w * 0.08, h * 0.016);
        g.fillStyle = P.c('#9aa3ab');
      }
      const fh = (h - y0) / floors;
      const nx = 5;
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * fh + fh * 0.22;
        for (let i = 0; i < nx; i++) {
          const x = w * (0.1 + i * 0.165);
          g.fillStyle = P.win(r, 0.5);
          g.fillRect(x, y, w * 0.1, fh * 0.5);
        }
        g.fillStyle = side;
        g.fillRect(w * 0.06, y0 + (f + 1) * fh - fh * 0.12, w * 0.88, fh * 0.08);
      }
    },
  };

  K.station = {
    cw: 520, ch: 270, ww: 9200,
    draw(g, w, h, P, r) {
      const night = P.night > 0.5;
      // price pylon
      g.fillStyle = P.c('#d9dde1');
      g.fillRect(w * 0.9, h * 0.1, w * 0.07, h * 0.9);
      g.fillStyle = P.c('#d21f2a', night ? 0.3 : 1);
      g.fillRect(w * 0.9, h * 0.1, w * 0.07, h * 0.18);
      g.save(); g.translate(w * 0.935, h * 0.19); g.rotate(-Math.PI / 2);
      g.fillStyle = P.c('#ffffff', night ? 0.2 : 1);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, 'YAKIT', h * 0.16, 15, 700, FONT_T);
      g.fillText('YAKIT', 0, 0);
      g.restore();
      // canopy
      const cy = h * 0.32;
      g.fillStyle = P.c('#c9ced3');
      for (const x of [0.12, 0.38, 0.62]) g.fillRect(w * x, cy + h * 0.1, w * 0.025, h - cy - h * 0.1);
      g.fillStyle = P.c('#f2f2f0', night ? 0.6 : 1);
      g.fillRect(w * 0.02, cy, w * 0.8, h * 0.1);
      g.fillStyle = P.c('#d21f2a', night ? 0.35 : 1);
      g.fillRect(w * 0.02, cy + h * 0.035, w * 0.8, h * 0.035);
      g.fillStyle = P.c('#ffffff', night ? 0.2 : 1);
      g.font = `400 ${Math.round(h * 0.07)}px ${FONT_D}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('AKARYAKIT · MARKET', w * 0.42, cy + h * 0.053);
      if (night) {
        g.fillStyle = 'rgba(255,250,235,0.95)';
        g.fillRect(w * 0.03, cy + h * 0.1, w * 0.78, h * 0.012);
        const gr = g.createLinearGradient(0, cy + h * 0.1, 0, h);
        gr.addColorStop(0, 'rgba(255,245,220,0.35)');
        gr.addColorStop(1, 'rgba(255,245,220,0.05)');
        g.fillStyle = gr;
        g.fillRect(w * 0.03, cy + h * 0.1, w * 0.78, h - cy - h * 0.1);
      }
      // pumps
      for (const x of [0.22, 0.5]) {
        g.fillStyle = P.c('#e9ecef');
        g.fillRect(w * x, h * 0.72, w * 0.05, h * 0.28);
        g.fillStyle = P.c('#d21f2a');
        g.fillRect(w * x, h * 0.72, w * 0.05, h * 0.05);
        g.fillStyle = night ? '#9fd8ff' : P.c('#3c4a57');
        g.fillRect(w * x + w * 0.008, h * 0.79, w * 0.034, h * 0.06);
      }
    },
  };

  K.carwash = {
    cw: 380, ch: 250, ww: 6800,
    draw(g, w, h, P, r) {
      const night = P.night > 0.5;
      g.fillStyle = P.c('#e9edf0');
      g.fillRect(w * 0.04, h * 0.3, w * 0.92, h * 0.7);
      g.strokeStyle = P.c('#b9c1c8'); g.lineWidth = 3;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(w * (0.04 + i * 0.23), h * 0.3); g.lineTo(w * (0.04 + i * 0.23), h); g.stroke(); }
      g.fillStyle = P.c('#cdd5db');
      g.fillRect(w * 0.04, h * 0.3, w * 0.92, h * 0.05);
      // green fascia sign
      g.save();
      g.fillStyle = P.c('#0f6d3d', night ? 0.3 : 1);
      g.fillRect(w * 0.02, h * 0.08, w * 0.96, h * 0.2);
      g.fillStyle = P.c('#ffffff', night ? 0.15 : 1);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, 'İÇ - DIŞ OTO YIKAMA', w * 0.7, Math.round(h * 0.12), 400, FONT_D);
      g.fillText('İÇ - DIŞ OTO YIKAMA', w * 0.44, h * 0.185);
      g.fillStyle = P.c('#ffffff', night ? 0.15 : 1);
      g.fillRect(w * 0.82, h * 0.1, w * 0.14, h * 0.16);
      g.fillStyle = P.c('#0f6d3d', night ? 0.3 : 1);
      fitText(g, 'SELF', w * 0.12, 15, 700, FONT_T);
      g.fillText('SELF', w * 0.89, h * 0.15);
      g.fillText('SERVİS', w * 0.89, h * 0.22);
      g.restore();
      if (night) {
        const gr = g.createLinearGradient(0, h * 0.35, 0, h);
        gr.addColorStop(0, 'rgba(230,245,255,0.5)');
        gr.addColorStop(1, 'rgba(230,245,255,0.08)');
        g.fillStyle = gr;
        g.fillRect(w * 0.05, h * 0.35, w * 0.9, h * 0.65);
      }
    },
  };

  K.rest = {
    cw: 440, ch: 240, ww: 8600,
    draw(g, w, h, P, r) {
      const night = P.night > 0.5;
      g.fillStyle = P.c('#e7dcc8');
      g.fillRect(w * 0.06, h * 0.42, w * 0.7, h * 0.58);
      g.fillStyle = P.c('#9b4a2f');
      poly(g, [w * 0.02, h * 0.44, w * 0.1, h * 0.3, w * 0.72, h * 0.3, w * 0.8, h * 0.44]);
      g.fill();
      for (let i = 0; i < 6; i++) {
        g.fillStyle = P.win(r, 0.85);
        g.fillRect(w * (0.1 + i * 0.105), h * 0.55, w * 0.075, h * 0.22);
      }
      g.fillStyle = P.c('#0b6b3a', night ? 0.4 : 1);
      g.fillRect(w * 0.12, h * 0.05, w * 0.6, h * 0.18);
      g.fillStyle = P.c('#ffffff', night ? 0.2 : 1);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, 'DİNLENME TESİSİ', w * 0.56, 30, 400, FONT_D);
      g.fillText('DİNLENME TESİSİ', w * 0.42, h * 0.145);
      g.fillStyle = P.c('#70757b');
      g.fillRect(w * 0.88, h * 0.1, w * 0.012, h * 0.9);
      drawFlag(g, w * 0.892, h * 0.1, w * 0.1, h * 0.14, P);
    },
  };

  function drawFlag(g, x, y, fw, fh, P) {
    // Turkish flag: red field, white crescent and star
    const red = P.c('#e30a17', 0.9), white = P.c('#ffffff', 0.85);
    g.fillStyle = red;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + fw * 0.35, y - fh * 0.06, x + fw * 0.65, y + fh * 0.06, x + fw, y);
    g.lineTo(x + fw, y + fh);
    g.bezierCurveTo(x + fw * 0.65, y + fh * 1.06, x + fw * 0.35, y + fh * 0.94, x, y + fh);
    g.closePath();
    g.fill();
    const G = fh;
    const cx = x + G * 0.5, cy = y + fh / 2;
    g.fillStyle = white; circle(g, cx, cy, G * 0.25);
    g.fillStyle = red; circle(g, cx + G * 0.0625, cy, G * 0.2);
    // star
    const sx = cx + G * 0.0625 + G * 0.2 + G * 0.03 + G * 0.0625, sr = G * 0.125;
    g.fillStyle = white;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI + (i * Math.PI) / 5;
      const rad = i % 2 ? sr * 0.4 : sr;
      const px = sx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i) g.lineTo(px, py); else g.moveTo(px, py);
    }
    g.closePath();
    g.fill();
  }

  K.flag = {
    cw: 220, ch: 460, ww: 2400,
    anchor() { return 0.12; },
    draw(g, w, h, P) {
      g.fillStyle = lin(g, w * 0.1, 0, w * 0.14, 0, [[0, P.c('#8a9097')], [1, P.c('#d2d6da')]]);
      g.fillRect(w * 0.105, h * 0.02, w * 0.03, h * 0.98);
      g.fillStyle = P.c('#d2d6da');
      circle(g, w * 0.12, h * 0.02, w * 0.025);
      drawFlag(g, w * 0.135, h * 0.05, w * 0.82, h * 0.36, P);
    },
  };

  K.welcome = {
    cw: 420, ch: 250, ww: 5600,
    draw(g, w, h, P, r, p) {
      const night = P.night > 0.5;
      g.fillStyle = P.c('#7d848b');
      g.fillRect(w * 0.12, h * 0.5, w * 0.03, h * 0.5);
      g.fillRect(w * 0.85, h * 0.5, w * 0.03, h * 0.5);
      rr(g, w * 0.03, h * 0.05, w * 0.94, h * 0.5, 10);
      g.fillStyle = P.c('#f4f1ea', night ? 0.35 : 1);
      g.fill();
      g.fillStyle = P.c(p.col || '#b0122a', night ? 0.35 : 1);
      g.fillRect(w * 0.03, h * 0.05, w * 0.94, h * 0.07);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = P.c(p.col || '#b0122a', night ? 0.3 : 1);
      fitText(g, p.l1, w * 0.84, 54, 400, FONT_D);
      g.fillText(p.l1, w / 2, h * 0.27);
      g.fillStyle = P.c('#33383d', night ? 0.3 : 1);
      fitText(g, p.l2, w * 0.84, 26, 700, FONT_T);
      g.fillText(p.l2, w / 2, h * 0.44);
    },
  };

  // Overhead gantries spanning the whole road (start, finish, direction signs).
  K.gantry = {
    cw: 660, ch: 310, ww: 6000,
    draw(g, w, h, P, r, p) {
      const night = P.night > 0.5;
      const metal = P.c('#8e959c'), metalD = P.c('#646b72');
      const beamY = h * 0.16;
      // posts at the outer edges (just outside the guardrails)
      for (const x of [w * 0.02, w * 0.955]) {
        g.fillStyle = lin(g, x, 0, x + w * 0.025, 0, [[0, metalD], [1, metal]]);
        g.fillRect(x, beamY, w * 0.025, h - beamY);
      }
      // truss beam
      g.fillStyle = metalD;
      g.fillRect(w * 0.01, beamY, w * 0.98, h * 0.018);
      g.fillRect(w * 0.01, beamY + h * 0.085, w * 0.98, h * 0.018);
      g.strokeStyle = metal; g.lineWidth = 2;
      for (let x = w * 0.02; x < w * 0.98; x += w * 0.03) {
        g.beginPath(); g.moveTo(x, beamY); g.lineTo(x + w * 0.015, beamY + h * 0.09); g.lineTo(x + w * 0.03, beamY); g.stroke();
      }
      const k = night ? 0.3 : 1;
      if (p.type === 'start' || p.type === 'finish') {
        const by = beamY + h * 0.11, bh = h * 0.26;
        // checkered strip
        const cs = bh * 0.25;
        for (let i = 0; i * cs < w * 0.9; i++) {
          for (let j = 0; j < 2; j++) {
            g.fillStyle = (i + j) % 2 ? P.c('#111111', 0.5) : P.c('#ffffff', 0.5 * k);
            g.fillRect(w * 0.05 + i * cs, by + j * cs, cs, cs);
          }
        }
        g.fillStyle = P.c(p.type === 'start' ? '#0d6fd8' : '#d0142a', k);
        g.fillRect(w * 0.05, by + cs * 2, w * 0.9, bh - cs * 2);
        g.fillStyle = P.c('#ffffff', 0.4 * k);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        fitText(g, p.text, w * 0.8, Math.round(bh * 0.42), 400, FONT_D);
        g.fillText(p.text, w / 2, by + cs * 2 + (bh - cs * 2) / 2 + 1);
        if (night) {
          g.fillStyle = 'rgba(255,255,255,0.9)';
          for (let x = w * 0.08; x < w * 0.95; x += w * 0.1) g.fillRect(x, beamY - 4, 10, 4);
        }
        return;
      }
      // direction signs: green boards
      const boards = p.boards || [];
      const n = boards.length;
      boards.forEach((b, i) => {
        const bw = w * 0.86 / n - w * 0.02;
        const bx = w * 0.07 + i * (bw + w * 0.02);
        const by = beamY - h * 0.08, bh = h * 0.42;
        rr(g, bx, by, bw, bh, 8);
        g.fillStyle = P.c('#ffffff', 0.5 * P.L.reflK);
        g.fill();
        rr(g, bx + 4, by + 4, bw - 8, bh - 8, 6);
        g.fillStyle = P.c(b.blue ? '#1546a0' : '#0b6b3a', 0.85 * P.L.reflK);
        g.fill();
        g.fillStyle = P.c('#ffffff', 0.4 * P.L.reflK);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        fitText(g, b.t, bw * 0.86, Math.round(bh * 0.26), 700, FONT_T);
        g.fillText(b.t, bx + bw / 2, by + bh * 0.33);
        if (b.s) {
          fitText(g, b.s, bw * 0.86, Math.round(bh * 0.2), 700, FONT_T);
          g.fillText(b.s, bx + bw / 2, by + bh * 0.58);
        }
        // arrow
        const ax = bx + bw / 2, ay = by + bh * 0.8;
        g.save(); g.translate(ax, ay); g.rotate((b.a || 0) * Math.PI / 180);
        poly(g, [0, -bh * 0.13, bh * 0.09, -bh * 0.03, bh * 0.035, -bh * 0.03, bh * 0.035, bh * 0.08, -bh * 0.035, bh * 0.08, -bh * 0.035, -bh * 0.03, -bh * 0.09, -bh * 0.03]);
        g.fill();
        g.restore();
      });
    },
  };

  K.tunnelname = {
    cw: 520, ch: 76, ww: 4400,
    draw(g, w, h, P, r, p) {
      rr(g, 2, 2, w - 4, h - 4, 8);
      g.fillStyle = P.c('#0b6b3a', 0.85);
      g.fill();
      g.strokeStyle = P.c('#ffffff', 0.6); g.lineWidth = 3;
      rr(g, 6, 6, w - 12, h - 12, 6); g.stroke();
      g.fillStyle = P.c('#ffffff', 0.5);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, p.text, w * 0.9, 40, 400, FONT_D);
      g.fillText(p.text, w / 2, h / 2 + 2);
    },
  };

  K.fan = {
    cw: 280, ch: 90, ww: 2500,
    draw(g, w, h, P) {
      for (const x of [0.25, 0.75]) {
        const cx = w * x;
        g.fillStyle = P.c('#3d4247', 0.6);
        g.fillRect(cx - 3, 0, 6, h * 0.3);
        g.fillStyle = lin(g, 0, h * 0.25, 0, h, [[0, P.c('#c3c9cf', 0.6)], [0.5, P.c('#8e959c', 0.6)], [1, P.c('#5b6168', 0.6)]]);
        ellipse(g, cx, h * 0.62, w * 0.2, h * 0.36);
        g.fillStyle = P.c('#24282c', 0.6);
        ellipse(g, cx, h * 0.62, w * 0.14, h * 0.26);
        g.strokeStyle = P.c('#6b7177', 0.6); g.lineWidth = 2;
        for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(cx, h * 0.62); g.lineTo(cx + Math.cos(a) * w * 0.13, h * 0.62 + Math.sin(a) * h * 0.24); g.stroke(); }
      }
    },
  };

  K.sos = {
    cw: 90, ch: 110, ww: 560,
    draw(g, w, h, P) {
      g.fillStyle = '#e8eef2';
      rr(g, 4, 4, w - 8, h - 8, 6); g.fill();
      g.fillStyle = '#0d7a43';
      rr(g, 8, 8, w - 16, h - 16, 4); g.fill();
      g.fillStyle = '#ffffff';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${Math.round(h * 0.28)}px ${FONT_T}`;
      g.fillText('SOS', w / 2, h * 0.36);
      g.font = `700 ${Math.round(h * 0.26)}px ${FONT_T}`;
      g.fillText('☎', w / 2, h * 0.68);
    },
  };

  K.cone = {
    cw: 60, ch: 80, ww: 300,
    draw(g, w, h, P) {
      g.fillStyle = P.c('#222222');
      g.fillRect(w * 0.05, h * 0.9, w * 0.9, h * 0.1);
      g.fillStyle = P.c('#ff6a00', 0.7);
      poly(g, [w * 0.15, h * 0.9, w * 0.42, 0, w * 0.58, 0, w * 0.85, h * 0.9]);
      g.fill();
      g.fillStyle = P.c('#ffffff', 0.6);
      poly(g, [w * 0.3, h * 0.48, w * 0.36, h * 0.28, w * 0.64, h * 0.28, w * 0.7, h * 0.48]);
      g.fill();
    },
  };

  Y.SPRITE_KINDS = K;

  // ======================================================================
  //  VEHICLES — seen from behind. Normalized coordinates, drawn into W × H.
  // ======================================================================
  // Each type: canvas size, world width, length (for collisions), light positions.
  const VT = {
    sedan: { cw: 256, ch: 214, ww: 640, len: 1500, tail: [[0.17, 0.5], [0.83, 0.5]], exh: [0.27, 0.88] },
    hatch: { cw: 256, ch: 224, ww: 620, len: 1350, tail: [[0.1, 0.44], [0.9, 0.44]], exh: [0.27, 0.9] },
    van: { cw: 256, ch: 270, ww: 690, len: 1650, tail: [[0.07, 0.62], [0.93, 0.62]], exh: [0.25, 0.92] },
    bus: { cw: 256, ch: 360, ww: 900, len: 4300, tail: [[0.08, 0.8], [0.92, 0.8]], exh: [0.2, 0.95] },
    truck: { cw: 256, ch: 400, ww: 900, len: 5200, tail: [[0.1, 0.86], [0.9, 0.86]], exh: [0.15, 0.95] },
    mazda: { cw: 400, ch: 316, ww: 640, len: 1500, tail: [[0.16, 0.465], [0.84, 0.465]], exh: [0.26, 0.885] },
    alfa: { cw: 400, ch: 310, ww: 650, len: 1500, tail: [[0.16, 0.45], [0.84, 0.45]], exh: [0.25, 0.885] },
  };
  Y.VEH = VT;

  const PLATE_CITIES = ['34', '06', '81', '14', '54', '41', '16', '35', '61', '55', '67', '42', '07', '26', '78', '18', '37', '05', '52', '01'];
  const PLATE_L = 'ABCDEFGHJKLMNPRSTUVYZ';
  Y.randomPlate = (r) => {
    const c = r.pick(PLATE_CITIES);
    const f = r.int(0, 2);
    const L = (n) => Array.from({ length: n }, () => PLATE_L[r.int(0, PLATE_L.length - 1)]).join('');
    const N = (n) => String(r.int(n === 4 ? 1000 : n === 3 ? 100 : 10, n === 4 ? 9999 : n === 3 ? 999 : 99));
    return f === 0 ? `${c} ${L(1)} ${N(4)}` : f === 1 ? `${c} ${L(2)} ${N(3)}` : `${c} ${L(3)} ${N(2)}`;
  };

  function plate(g, x, y, w, h, text, P) {
    g.fillStyle = P.c('#f6f6f2', 0.55);
    rr(g, x, y, w, h, Math.max(1, h * 0.12)); g.fill();
    g.strokeStyle = P.c('#111111', 0.5); g.lineWidth = Math.max(1, h * 0.06);
    rr(g, x, y, w, h, Math.max(1, h * 0.12)); g.stroke();
    g.fillStyle = P.c('#1e4fbf', 0.6);
    g.fillRect(x + h * 0.06, y + h * 0.06, w * 0.09, h * 0.88);
    if (h > 9) {
      g.fillStyle = P.c('#ffffff', 0.5);
      g.font = `700 ${Math.round(h * 0.32)}px ${FONT_T}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('TR', x + h * 0.06 + w * 0.045, y + h * 0.72);
    }
    g.fillStyle = P.c('#111111', 0.4);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, text, w * 0.82, Math.round(h * 0.78), 700, FONT_T);
    g.fillText(text, x + w * 0.55, y + h * 0.56);
  }

  function tyres(g, W, H, y0, y1, x0, x1, P) {
    g.fillStyle = P.c('#16171a');
    rr(g, W * x0, H * y0, W * (x1 - x0), H * (y1 - y0), W * 0.02); g.fill();
    rr(g, W * (1 - x1), H * y0, W * (x1 - x0), H * (y1 - y0), W * 0.02); g.fill();
  }

  // body: base colour, with highlight/shade gradient
  function bodyGrad(g, W, y0, y1, base, P, gloss) {
    const c = P.rgbOf(base);
    const hi = rgb(c[0] + (255 - c[0]) * gloss, c[1] + (255 - c[1]) * gloss, c[2] + (255 - c[2]) * gloss);
    const lo = rgb(c[0] * 0.72, c[1] * 0.72, c[2] * 0.72);
    return lin(g, 0, y0, 0, y1, [[0, hi], [0.35, rgb(c[0], c[1], c[2])], [1, lo]]);
  }

  // turn: -1 (steering left) .. 1 (steering right). Shows a sliver of the side.
  function drawCar(g, W, H, type, spec, P, turn) {
    const night = P.night > 0.5;
    const base = spec.color;
    const sh = turn * 0.035;           // horizontal shift of the cabin
    shadow(g, W * 0.5, H * 0.94, W * 0.56, H * 0.075, 0.55);
    const glass = (y0, y1) => lin(g, 0, H * y0, 0, H * y1, [[0, P.c(spec.glassTop || '#3d4a59')], [1, P.c(spec.glassBot || '#121820')]]);

    if (type === 'truck') {
      tyres(g, W, H, 0.84, 0.97, 0.06, 0.3, P);
      // underride guard
      g.fillStyle = P.c('#2b2d31');
      g.fillRect(W * 0.08, H * 0.86, W * 0.84, H * 0.035);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? P.c('#d6141c', 0.7) : P.c('#f2f2f2', 0.7);
        g.fillRect(W * (0.08 + i * 0.105), H * 0.86, W * 0.105, H * 0.035);
      }
      // box
      g.fillStyle = bodyGrad(g, W, H * 0.02, H * 0.84, base, P, 0.25);
      g.fillRect(W * 0.03 + sh * W, H * 0.02, W * 0.94, H * 0.82);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(W * 0.495 + sh * W, H * 0.04, W * 0.01, H * 0.78);
      // lock bars
      g.fillStyle = P.c('#8e959c');
      for (const x of [0.2, 0.37, 0.63, 0.8]) g.fillRect(W * x + sh * W, H * 0.05, W * 0.012, H * 0.76);
      for (const x of [0.2, 0.37, 0.63, 0.8]) g.fillRect(W * x - W * 0.012 + sh * W, H * 0.48, W * 0.036, H * 0.025);
      // reflective contour
      for (let i = 0; i < 10; i++) {
        g.fillStyle = i % 2 ? P.c('#d6141c', 0.6) : P.c('#f6e7b0', 0.6);
        g.fillRect(W * (0.03 + i * 0.094) + sh * W, H * 0.8, W * 0.094, H * 0.025);
      }
      // lights
      g.fillStyle = P.c('#9a0f17', 0.6);
      g.fillRect(W * 0.04, H * 0.84, W * 0.13, H * 0.035);
      g.fillRect(W * 0.83, H * 0.84, W * 0.13, H * 0.035);
      g.fillStyle = P.c('#ffa21a', 0.6);
      g.fillRect(W * 0.04, H * 0.84, W * 0.04, H * 0.035);
      g.fillRect(W * 0.92, H * 0.84, W * 0.04, H * 0.035);
      plate(g, W * 0.39, H * 0.9, W * 0.22, H * 0.05, spec.plate, P);
      return;
    }

    if (type === 'bus') {
      tyres(g, W, H, 0.86, 0.97, 0.08, 0.26, P);
      g.fillStyle = bodyGrad(g, W, H * 0.03, H * 0.9, base, P, 0.2);
      rr(g, W * 0.03 + sh * W, H * 0.03, W * 0.94, H * 0.86, W * 0.06); g.fill();
      // big rear window
      g.fillStyle = glass(0.07, 0.36);
      rr(g, W * 0.09 + sh * W * 1.3, H * 0.07, W * 0.82, H * 0.29, W * 0.04); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.10)';
      poly(g, [W * 0.2, H * 0.07, W * 0.34, H * 0.07, W * 0.22, H * 0.36, W * 0.1, H * 0.36]); g.fill();
      // stripe + company name
      g.fillStyle = P.c(spec.stripe || '#c8102e');
      g.fillRect(W * 0.03 + sh * W, H * 0.4, W * 0.94, H * 0.05);
      g.fillStyle = P.c(spec.stripe || '#c8102e');
      g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, spec.company || 'ÖZ BOLU TURİZM', W * 0.8, Math.round(H * 0.045), 700, FONT_T);
      g.fillText(spec.company || 'ÖZ BOLU TURİZM', W * 0.5 + sh * W, H * 0.5);
      // engine grille
      g.fillStyle = P.c('#2a2d31');
      for (let i = 0; i < 6; i++) g.fillRect(W * 0.2 + sh * W, H * (0.56 + i * 0.025), W * 0.6, H * 0.012);
      // lights
      for (const s of [0, 1]) {
        const x = s ? W * 0.87 : W * 0.04;
        g.fillStyle = P.c('#a5121b', 0.6); g.fillRect(x, H * 0.7, W * 0.09, H * 0.12);
        g.fillStyle = P.c('#ffa21a', 0.6); g.fillRect(x, H * 0.66, W * 0.09, H * 0.035);
      }
      g.fillStyle = P.c('#1f2125');
      g.fillRect(W * 0.03, H * 0.85, W * 0.94, H * 0.045);
      plate(g, W * 0.38, H * 0.78, W * 0.24, H * 0.055, spec.plate, P);
      return;
    }

    if (type === 'van') {
      tyres(g, W, H, 0.84, 0.97, 0.07, 0.24, P);
      g.fillStyle = bodyGrad(g, W, H * 0.03, H * 0.86, base, P, 0.3);
      rr(g, W * 0.04 + sh * W * 0.5, H * 0.03, W * 0.92, H * 0.83, W * 0.06); g.fill();
      g.fillStyle = glass(0.08, 0.34);
      rr(g, W * 0.1 + sh * W, H * 0.08, W * 0.37, H * 0.26, W * 0.02); g.fill();
      rr(g, W * 0.53 + sh * W, H * 0.08, W * 0.37, H * 0.26, W * 0.02); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(W * 0.497 + sh * W, H * 0.06, W * 0.006, H * 0.74);
      g.fillStyle = P.c('#26292d');
      g.fillRect(W * 0.04, H * 0.8, W * 0.92, H * 0.07);
      for (const s of [0, 1]) {
        const x = s ? W * 0.9 : W * 0.04;
        g.fillStyle = P.c('#a5121b', 0.6); g.fillRect(x, H * 0.5, W * 0.06, H * 0.2);
        g.fillStyle = P.c('#ffa21a', 0.6); g.fillRect(x, H * 0.62, W * 0.06, H * 0.04);
      }
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(W * 0.1, H * 0.38, W * 0.8, H * 0.02);
      plate(g, W * 0.38, H * 0.66, W * 0.24, H * 0.07, spec.plate, P);
      return;
    }

    // ---- passenger cars (sedan, hatch, mazda, alfa) ----
    const isM = type === 'mazda', isA = type === 'alfa', isH = type === 'hatch';
    const gloss = isA ? 0.55 : base === '#f2f3f1' || isM ? 0.15 : 0.35;
    tyres(g, W, H, 0.78, 0.965, 0.075, 0.225, P);
    // side sliver when turning
    if (Math.abs(turn) > 0.01) {
      g.fillStyle = bodyGrad(g, W, H * 0.3, H * 0.82, base, P, 0.05);
      const sx = turn > 0 ? W * 0.03 : W * 0.97;
      poly(g, [sx, H * 0.42, sx - turn * W * 0.05, H * 0.44, sx - turn * W * 0.05, H * 0.8, sx, H * 0.82]);
      g.fill();
    }
    // lower bumper + rear panel
    const bumperTop = isH ? 0.6 : 0.6;
    g.fillStyle = bodyGrad(g, W, H * 0.36, H * 0.86, base, P, gloss);
    rr(g, W * 0.035, H * 0.38, W * 0.93, H * 0.46, W * 0.05); g.fill();
    // bumper shadow line + lower black lip
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(W * 0.05, H * bumperTop, W * 0.9, H * 0.012);
    g.fillStyle = P.c('#1d1f22');
    rr(g, W * 0.07, H * 0.79, W * 0.86, H * 0.05, W * 0.02); g.fill();
    // cabin
    const cy0 = isH ? 0.04 : 0.07;
    const top = [0.22 + sh, cy0, 0.78 + sh, cy0];
    const bot = [0.075 + sh * 0.4, 0.42, 0.925 + sh * 0.4, 0.42];
    g.fillStyle = bodyGrad(g, W, H * cy0, H * 0.42, base, P, gloss * 1.2);
    poly(g, [W * top[0], H * top[1], W * top[2], H * top[3], W * bot[2], H * bot[3], W * bot[0], H * bot[1]]);
    g.fill();
    // roof highlight line
    g.fillStyle = 'rgba(255,255,255,' + (isA ? 0.28 : 0.18) + ')';
    g.fillRect(W * (top[0] + 0.02), H * (cy0 + 0.004), W * (top[2] - top[0] - 0.04), H * 0.012);
    // rear window
    const wy0 = cy0 + 0.035, wy1 = isH ? 0.36 : 0.34;
    const wi = isH ? [0.25, 0.75, 0.13, 0.87] : [0.26, 0.74, 0.15, 0.85];
    g.fillStyle = glass(wy0, wy1);
    poly(g, [W * (wi[0] + sh), H * wy0, W * (wi[1] + sh), H * wy0, W * (wi[3] + sh * 0.6), H * wy1, W * (wi[2] + sh * 0.6), H * wy1]);
    g.fill();
    // reflection streak
    g.fillStyle = 'rgba(255,255,255,0.09)';
    poly(g, [W * (0.36 + sh), H * wy0, W * (0.46 + sh), H * wy0, W * (0.36 + sh * 0.6), H * wy1, W * (0.26 + sh * 0.6), H * wy1]);
    g.fill();
    // third brake light
    g.fillStyle = P.c('#7a0c12', 0.6);
    g.fillRect(W * (0.42 + sh), H * (wy0 + 0.008), W * 0.16, H * 0.012);
    if (isH) {
      // rear wiper
      g.strokeStyle = P.c('#111111'); g.lineWidth = 2;
      g.beginPath(); g.moveTo(W * (0.5 + sh * 0.8), H * 0.34); g.lineTo(W * (0.32 + sh * 0.8), H * 0.24); g.stroke();
    }
    // trunk lid line
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(W * 0.08, H * 0.42, W * 0.84, H * 0.008);

    // taillights
    const red = P.c('#b0121c', 0.55), redL = P.c('#e2333a', 0.55), amber = P.c('#f08a17', 0.55), white = P.c('#e9e9e9', 0.55);
    const tl = (mirror, fn) => { g.save(); if (mirror) { g.translate(W, 0); g.scale(-1, 1); } fn(); g.restore(); };
    for (const m of [false, true]) {
      tl(m, () => {
        if (isM) {
          // Mazda 323: wide wrap-around units, red over amber/white
          poly(g, [W * 0.045, H * 0.425, W * 0.3, H * 0.425, W * 0.3, H * 0.505, W * 0.05, H * 0.515]);
          g.fillStyle = lin(g, 0, H * 0.425, 0, H * 0.515, [[0, redL], [1, red]]); g.fill();
          g.fillStyle = amber; g.fillRect(W * 0.055, H * 0.47, W * 0.1, H * 0.035);
          g.fillStyle = white; g.fillRect(W * 0.16, H * 0.47, W * 0.07, H * 0.035);
          g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5;
          poly(g, [W * 0.045, H * 0.425, W * 0.3, H * 0.425, W * 0.3, H * 0.505, W * 0.05, H * 0.515]); g.stroke();
        } else if (isA) {
          // Alfa 156: slim units that taper towards the centre
          poly(g, [W * 0.04, H * 0.41, W * 0.31, H * 0.425, W * 0.29, H * 0.47, W * 0.06, H * 0.48]);
          g.fillStyle = lin(g, 0, H * 0.41, 0, H * 0.48, [[0, redL], [1, red]]); g.fill();
          g.fillStyle = amber; g.fillRect(W * 0.07, H * 0.445, W * 0.06, H * 0.022);
          g.fillStyle = P.c('#ffd4d4', 0.55); g.fillRect(W * 0.2, H * 0.43, W * 0.08, H * 0.012);
        } else if (isH) {
          poly(g, [W * 0.04, H * 0.3, W * 0.15, H * 0.32, W * 0.15, H * 0.56, W * 0.045, H * 0.58]);
          g.fillStyle = lin(g, 0, H * 0.3, 0, H * 0.58, [[0, redL], [0.6, red], [0.61, amber], [0.75, amber], [0.76, white], [1, white]]); g.fill();
        } else {
          rr(g, W * 0.05, H * 0.44, W * 0.23, H * 0.1, W * 0.02);
          g.fillStyle = lin(g, 0, H * 0.44, 0, H * 0.54, [[0, redL], [0.65, red], [0.66, amber], [1, amber]]); g.fill();
        }
      });
    }
    // emblem
    if (isA) {
      g.fillStyle = P.c('#c9ced3', 0.8); circle(g, W * 0.5, H * 0.448, W * 0.028);
      g.fillStyle = P.c('#1c3d7a', 0.8); circle(g, W * 0.5, H * 0.448, W * 0.02);
      g.fillStyle = P.c('#b5121b', 0.8); g.fillRect(W * 0.5 - W * 0.01, H * 0.438, W * 0.01, H * 0.02);
      g.fillStyle = P.c('#c9ced3', 0.8);
      g.font = `700 ${Math.round(H * 0.035)}px ${FONT_T}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('156', W * 0.77, H * 0.545);
    } else {
      g.fillStyle = P.c('#c9ced3', 0.8);
      ellipse(g, W * 0.5, H * (isM ? 0.47 : 0.465), W * 0.032, H * 0.016);
      if (isM) {
        g.fillStyle = P.c('#9aa1a8', 0.8);
        g.font = `700 ${Math.round(H * 0.034)}px ${FONT_T}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('323', W * 0.78, H * 0.55);
      }
    }
    // plate: on the trunk for the Mazda and generic sedans, on the bumper for the Alfa and hatchbacks
    const plY = isA ? 0.625 : isH ? 0.6 : 0.515;
    if (!isA && !isH) {
      g.fillStyle = 'rgba(0,0,0,0.16)';
      rr(g, W * 0.355, H * (plY - 0.012), W * 0.29, H * 0.1, W * 0.012); g.fill();
    }
    plate(g, W * 0.37, H * plY, W * 0.26, H * 0.075, spec.plate, P);
    // exhaust
    g.fillStyle = P.c('#0b0c0e');
    ellipse(g, W * VT[type].exh[0], H * VT[type].exh[1], W * 0.03, H * 0.016);
    if (isA) {
      g.fillStyle = P.c('#b8bec4', 0.8);
      ellipse(g, W * VT[type].exh[0], H * VT[type].exh[1], W * 0.03, H * 0.016);
      g.fillStyle = P.c('#0b0c0e');
      ellipse(g, W * VT[type].exh[0], H * VT[type].exh[1], W * 0.021, H * 0.01);
    }
    // night: reflectors in the bumper
    if (night) {
      g.fillStyle = 'rgba(255,40,40,0.55)';
      g.fillRect(W * 0.08, H * 0.7, W * 0.05, H * 0.015);
      g.fillRect(W * 0.87, H * 0.7, W * 0.05, H * 0.015);
    }
  }
  Y.drawCar = drawCar;

  // ======================================================================
  //  BACKGROUND LAYERS (tileable horizontally)
  // ======================================================================
  function ridge(r, n) {
    const waves = [];
    for (let i = 0; i < n; i++) waves.push([r.int(1 + i * 2, 3 + i * 4), r() * Y.TAU, 1 / (1 + i * 0.9)]);
    return (x) => {
      let v = 0, s = 0;
      for (const [f, ph, a] of waves) { v += Math.sin(x * Y.TAU * f + ph) * a; s += a; }
      return v / s;
    };
  }

  function layer(W, H, fn) {
    const c = canvas(W, H);
    fn(c.getContext('2d'), W, H);
    return c;
  }

  // Returns {far, near} canvases for a background set.
  function bgSet(name, P, seed) {
    const r = Y.rng(seed);
    const W = 2048;
    const night = P.night > 0.5;
    const sets = {};
    if (name === 'ova') {
      sets.far = layer(W, 220, (g, w, h) => {
        const f = ridge(r, 4);
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) g.lineTo(x, h * 0.45 - f(x / w) * h * 0.25);
        g.lineTo(w, h); g.closePath();
        g.fillStyle = lin(g, 0, 0, 0, h, [[0, P.c('#7d9fb0')], [1, P.c('#9bb6bf')]]);
        g.fill();
      });
      sets.near = layer(W, 200, (g, w, h) => {
        const f = ridge(r, 5);
        const yAt = (x) => h * 0.55 - f(x / w) * h * 0.22;
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 6) g.lineTo(x, yAt(x));
        g.lineTo(w, h); g.closePath();
        g.fillStyle = lin(g, 0, 0, 0, h, [[0, P.c('#5f8c44')], [1, P.c('#4b7a36')]]);
        g.fill();
        // rows of poplars and tiny houses
        for (let i = 0; i < 140; i++) {
          const x = r() * w;
          const y = yAt(x) + 2;
          if (r() < 0.85) {
            g.fillStyle = r() < 0.5 ? P.c('#2f5a26') : P.c('#3c6b2e');
            ellipse(g, x, y - h * 0.06, 2.5 + r() * 2, h * 0.06 + r() * h * 0.03);
          } else {
            g.fillStyle = P.c('#e9e1d2'); g.fillRect(x, y - 7, 9, 7);
            g.fillStyle = P.c('#a84a33'); poly(g, [x - 1, y - 7, x + 4.5, y - 11, x + 10, y - 7]); g.fill();
            if (night && r() < 0.7) { g.fillStyle = '#ffd27a'; g.fillRect(x + 3, y - 5, 2, 2); }
          }
        }
      });
    } else if (name === 'dag') {
      sets.far = layer(W, 300, (g, w, h) => {
        const f = ridge(r, 6);
        const yAt = (x) => h * 0.42 - f(x / w) * h * 0.38;
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 4) g.lineTo(x, yAt(x));
        g.lineTo(w, h); g.closePath();
        g.fillStyle = lin(g, 0, 0, 0, h, [[0, P.c('#8193aa')], [1, P.c('#6c7f95')]]);
        g.fill();
        // snow caps
        g.save();
        g.clip();
        g.beginPath(); g.moveTo(0, 0);
        for (let x = 0; x <= w; x += 4) g.lineTo(x, yAt(x) + h * (0.1 + 0.05 * Math.sin(x * 0.05)));
        g.lineTo(w, 0); g.closePath();
        g.fillStyle = lin(g, 0, 0, 0, h * 0.6, [[0, P.c('#f4f7fb')], [1, P.c('#c9d5e3')]]);
        g.fill();
        g.restore();
      });
      sets.near = layer(W, 240, (g, w, h) => {
        const f = ridge(r, 5);
        const yAt = (x) => h * 0.5 - f(x / w) * h * 0.3;
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 5) g.lineTo(x, yAt(x));
        g.lineTo(w, h); g.closePath();
        g.fillStyle = P.c('#2a4a36');
        g.fill();
        // pine silhouettes along the ridge
        for (let i = 0; i < 520; i++) {
          const x = r() * w;
          const y = yAt(x) + r() * h * 0.5;
          const s = 5 + r() * 9;
          g.fillStyle = r() < 0.5 ? P.c('#1c3527') : P.c('#24402f');
          poly(g, [x, y - s * 2.2, x + s * 0.6, y, x - s * 0.6, y]);
          g.fill();
          if (r() < 0.6) { g.fillStyle = P.c('#dfe7f0'); poly(g, [x, y - s * 2.2, x + s * 0.25, y - s * 1.3, x - s * 0.25, y - s * 1.3]); g.fill(); }
        }
      });
    } else if (name === 'bozkir') {
      sets.far = layer(W, 200, (g, w, h) => {
        const f = ridge(r, 4);
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 6) g.lineTo(x, h * 0.55 - f(x / w) * h * 0.2);
        g.lineTo(w, h); g.closePath();
        g.fillStyle = lin(g, 0, 0, 0, h, [[0, P.c('#a58f86')], [1, P.c('#b49f8a')]]);
        g.fill();
      });
      sets.near = layer(W, 180, (g, w, h) => {
        const f = ridge(r, 3);
        const yAt = (x) => h * 0.6 - f(x / w) * h * 0.18;
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 6) g.lineTo(x, yAt(x));
        g.lineTo(w, h); g.closePath();
        g.fillStyle = lin(g, 0, 0, 0, h, [[0, P.c('#c4a865')], [1, P.c('#b3974f')]]);
        g.fill();
        for (let i = 0; i < 60; i++) {
          const x = r() * w;
          g.fillStyle = P.c('#6f7d3c');
          ellipse(g, x, yAt(x) + 1, 2 + r() * 3, 2 + r() * 2);
        }
      });
    } else if (name === 'sehir') {
      sets.far = layer(W, 220, (g, w, h) => {
        const f = ridge(r, 3);
        g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 6) g.lineTo(x, h * 0.6 - f(x / w) * h * 0.15);
        g.lineTo(w, h); g.closePath();
        g.fillStyle = P.c('#9d8f8f');
        g.fill();
      });
      sets.near = layer(W, 300, (g, w, h) => {
        // skyline
        const base = h;
        let x = 0;
        while (x < w) {
          const bw = 18 + r() * 38;
          const bh = 30 + r() * r() * 120;
          const col = P.c(r.pick(['#8e8a86', '#a39a90', '#7f8790', '#9a8f8a', '#b0a597']));
          g.fillStyle = col;
          g.fillRect(x, base - bh, bw, bh);
          for (let yy = base - bh + 4; yy < base - 4; yy += 6) {
            for (let xx = x + 3; xx < x + bw - 3; xx += 5) {
              if (night ? r() < 0.45 : r() < 0.25) {
                g.fillStyle = night ? (r() < 0.85 ? '#ffd27a' : '#b9d6ff') : P.c('#6e8396');
                g.fillRect(xx, yy, 2, 3);
              }
            }
          }
          x += bw + r() * 6;
        }
        // a tall tower with a round top, and a big mosque silhouette
        const tx = w * 0.62;
        g.fillStyle = P.c('#9aa1a7');
        g.fillRect(tx - 4, base - 210, 8, 210);
        g.fillStyle = P.c('#b6bcc2');
        ellipse(g, tx, base - 214, 16, 13);
        g.fillStyle = night ? '#ffe7a8' : P.c('#7b8fa1');
        g.fillRect(tx - 14, base - 216, 28, 3);
        g.fillStyle = P.c('#c7cbcf');
        g.fillRect(tx - 1, base - 250, 2, 30);
        if (night) glow(g, tx, base - 250, 6, '#ff4040', 0.9);
        const mx = w * 0.28;
        g.fillStyle = P.c('#d9d5cc');
        g.fillRect(mx - 40, base - 60, 80, 60);
        g.beginPath(); g.ellipse(mx, base - 60, 34, 34, 0, Math.PI, 0); g.fill();
        for (const s of [-1, 1]) {
          for (const d of [48, 62]) {
            g.fillRect(mx + s * d - 2, base - 150, 4, 150);
            poly(g, [mx + s * d - 3, base - 150, mx + s * d, base - 166, mx + s * d + 3, base - 150]);
            g.fill();
          }
        }
        if (night) {
          for (const s of [-1, 1]) for (const d of [48, 62]) glow(g, mx + s * d, base - 110, 5, '#fff2c0', 0.9);
        }
      });
    }
    return sets;
  }

  function skyLayer(P, W, H) {
    // clouds (day/sunset) or stars (night)
    const r = Y.rng(77);
    return layer(W, H, (g, w, h) => {
      if (P.night > 0.5) {
        for (let i = 0; i < 420; i++) {
          const x = r() * w, y = r() * r() * h;
          const a = 0.3 + r() * 0.7;
          g.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
          const s = r() < 0.08 ? 2 : 1;
          g.fillRect(x, y, s, s);
        }
        // moon
        const mx = w * 0.3, my = h * 0.28;
        glow(g, mx, my, 70, '#dfe9ff', 0.5);
        g.fillStyle = '#f3f1e6'; circle(g, mx, my, 16);
        g.fillStyle = 'rgba(200,196,180,0.6)'; circle(g, mx - 5, my - 3, 4); circle(g, mx + 4, my + 5, 3);
        return;
      }
      const cl = P.night > 0.2 ? ['#ffd2b3', '#f2a5a0'] : ['#ffffff', '#e4eef6'];
      for (let i = 0; i < 26; i++) {
        const x = r() * w, y = h * (0.15 + r() * 0.55);
        const len = 60 + r() * 160;
        for (let k = 0; k < 7; k++) {
          const a = P.night > 0.2 ? 0.35 : 0.55;
          g.fillStyle = Y.mixHex(cl[0], cl[1], r()).replace('rgb', 'rgba').replace(')', `,${a})`);
          ellipse(g, x + (r() - 0.5) * len, y + (r() - 0.5) * 8, 20 + r() * 40, 6 + r() * 8);
        }
      }
      if (P.night > 0.2) {
        // the setting sun
        const sx = w * 0.72, sy = h * 0.92;
        glow(g, sx, sy, 160, '#ffb35c', 0.7);
        g.fillStyle = '#ffe3a1'; circle(g, sx, sy, 34);
      }
    });
  }

  Y.buildBackgrounds = (P) => ({
    sky: skyLayer(P, 2048, 260),
    ova: bgSet('ova', P, 11),
    dag: bgSet('dag', P, 22),
    bozkir: bgSet('bozkir', P, 33),
    sehir: bgSet('sehir', P, 44),
  });

  // ======================================================================
  //  ART BANK: renders every sprite the track needs, for one light setting.
  // ======================================================================
  Y.buildArt = (lightKey, track, cars) => {
    const P = Y.makePaint(lightKey);
    const img = new Map();
    for (const [key, def] of track.spriteDefs) {
      const kind = K[def.kind];
      const c = canvas(kind.cw, kind.ch);
      const g = c.getContext('2d');
      kind.draw(g, c.width, c.height, P, Y.rng(def.seed || 7), def.p || {});
      img.set(key, {
        c, ww: kind.ww * (def.scale || 1),
        aspect: kind.ch / kind.cw,
        ax: kind.anchor ? kind.anchor(def.p || {}) : 0.5,
      });
    }
    // vehicles
    const veh = new Map();
    for (const [key, v] of cars) {
      const t = VT[v.type];
      const frames = v.frames ? [-1, 0, 1] : [0];
      const out = frames.map((turn) => {
        const c = canvas(t.cw, t.ch);
        drawCar(c.getContext('2d'), c.width, c.height, v.type, v, P, turn);
        return c;
      });
      veh.set(key, { frames: out, ww: t.ww, aspect: t.ch / t.cw, type: v.type, t });
    }
    return { P, img, veh, bg: Y.buildBackgrounds(P) };
  };
})();
