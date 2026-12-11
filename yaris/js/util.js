/* Gazla! — ortak yardımcılar ve sabitler. */
(() => {
  'use strict';
  const Y = (window.Y = window.Y || {});

  Y.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  Y.lerp = (a, b, t) => a + (b - a) * t;
  Y.smooth = (t) => t * t * (3 - 2 * t);
  Y.easeIn = (a, b, t) => a + (b - a) * t * t;
  Y.easeOut = (a, b, t) => a + (b - a) * (1 - (1 - t) * (1 - t));
  Y.easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
  Y.TAU = Math.PI * 2;

  // Small seeded random generator so the road looks the same every race.
  Y.rng = (seed) => {
    let s = seed >>> 0;
    const r = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.range = (a, b) => a + r() * (b - a);
    r.int = (a, b) => Math.floor(a + r() * (b - a + 1));
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.chance = (p) => r() < p;
    return r;
  };

  // ---------- colours ----------
  Y.hex2rgb = (hex) => {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  Y.rgb = (r, g, b, a) => {
    r = Y.clamp(Math.round(r), 0, 255); g = Y.clamp(Math.round(g), 0, 255); b = Y.clamp(Math.round(b), 0, 255);
    return a === undefined || a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a.toFixed(3)})`;
  };
  Y.mixRgb = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  Y.shade = (hex, k) => { const c = Y.hex2rgb(hex); return Y.rgb(c[0] * k, c[1] * k, c[2] * k); };
  Y.mixHex = (a, b, t) => { const c = Y.mixRgb(Y.hex2rgb(a), Y.hex2rgb(b), t); return Y.rgb(c[0], c[1], c[2]); };

  // ---------- formatting (Turkish style: decimal comma) ----------
  Y.fmtTime = (t) => {
    if (!isFinite(t)) return '–:––,––';
    t = Math.max(0, t);
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    const ss = Math.floor(s);
    const cs = Math.floor((s - ss) * 100);
    return `${m}:${String(ss).padStart(2, '0')},${String(cs).padStart(2, '0')}`;
  };
  Y.fmtSec = (t, digits = 2) => t.toFixed(digits).replace('.', ',');
  Y.fmtInt = (n) => Math.round(n).toLocaleString('tr-TR');

  // ---------- world constants ----------
  Y.SEG = 200;            // length of one road segment
  Y.ROAD = 2000;          // half of the road width; x = ±1 is the white edge line
  Y.LANE_X = [-2 / 3, 0, 2 / 3];
  Y.RAIL = 1.3;           // guardrails at x = ±1.3
  Y.RAIL_H = 260;         // guardrail height
  Y.V = 12000;            // reference top speed (units per second)
  Y.KMH = 214 / 12000;    // speed units → km/h shown on the speedometer
  Y.TUN = { wall: 1.46, wallH: 1500, ceil: 2350, inner: 0.86 }; // tunnel cross-section

  // roundRect helper that also works on older browsers
  Y.rr = (g, x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };

  Y.canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  };
})();
