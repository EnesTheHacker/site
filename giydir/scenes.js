/* Mina Giydirmece — arka planlar. Geniş bir alan çizilir (x -750…1250, y -600…1100); bebek x 0…500, ayakları y≈990'da. */
(function () {
  'use strict';
  const D = window.DOLL;
  const { f, tone } = D;
  const X0 = -760, X1 = 1260, Y0 = -620, Y1 = 1120, WW = X1 - X0, HH = Y1 - Y0;

  // sabit sonuç veren rastgele sayı üreteci
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  const rect = (x, y, w, h, fill, extra) => '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + fill + '"' + (extra || '') + '/>';
  const lin = (id, stops, vertical = true) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (vertical ? 0 : 1) + '" y2="' + (vertical ? 1 : 0) + '">' + stops.map(([o, c, a]) => '<stop offset="' + o + '" stop-color="' + c + '"' + (a != null ? ' stop-opacity="' + a + '"' : '') + '/>').join('') + '</linearGradient>';
  const heartP = (x, y, s) => 'M' + f(x) + ',' + f(y + s * 0.95) + ' C' + f(x - s * 1.7) + ',' + f(y - s * 0.15) + ' ' + f(x - s * 0.75) + ',' + f(y - s * 1.35) + ' ' + f(x) + ',' + f(y - s * 0.4) + ' C' + f(x + s * 0.75) + ',' + f(y - s * 1.35) + ' ' + f(x + s * 1.7) + ',' + f(y - s * 0.15) + ' ' + f(x) + ',' + f(y + s * 0.95) + 'Z';
  const shadow = '<ellipse cx="250" cy="992" rx="120" ry="16" fill="#000" opacity=".13"/>';
  function floorPlanks(y0, c, line) {
    let s = rect(X0, y0, WW, Y1 - y0, c);
    let y = y0, h = 22, i = 0;
    while (y < Y1) {
      s += '<path d="M' + X0 + ',' + f(y) + 'H' + X1 + '" stroke="' + line + '" stroke-width="1.6" opacity=".5"/>';
      for (let x = X0 + ((i * 137) % 260); x < X1; x += 260) s += '<path d="M' + f(x) + ',' + f(y) + 'v' + f(h) + '" stroke="' + line + '" stroke-width="1.4" opacity=".4"/>';
      y += h; h *= 1.18; i++;
    }
    return s;
  }

  const SCENES = {};

  // ---------- Giyinme odası ----------
  SCENES.oda = {
    name: 'Giyinme odası', sw: ['#f9c9dc', '#fff'],
    draw(p) {
      let s = '<defs>' + lin(p + 'w', [[0, '#fde3ee'], [1, '#f8c3d8']]) + lin(p + 'm', [[0, '#eaf6ff'], [0.5, '#ffffff'], [1, '#d7ebfb']], false) +
        '<pattern id="' + p + 'st" patternUnits="userSpaceOnUse" width="70" height="70"><rect width="70" height="70" fill="none"/><rect x="0" width="30" height="70" fill="#fff" opacity=".28"/><path d="' + heartP(50, 34, 4) + '" fill="#fff" opacity=".55"/></pattern>' +
        '<filter id="' + p + 'glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs>';
      s += rect(X0, Y0, WW, 860 - Y0, 'url(#' + p + 'w)') + rect(X0, Y0, WW, 860 - Y0, 'url(#' + p + 'st)');
      // neon kalp
      s += '<path d="' + heartP(-170, 150, 62) + '" fill="none" stroke="#ff4f9a" stroke-width="16" filter="url(#' + p + 'glow)" opacity=".8"/><path d="' + heartP(-170, 150, 62) + '" fill="none" stroke="#ffe3f0" stroke-width="5"/>';
      // askılık
      s += '<path d="M-470,360 H-40 M-450,360 V850 M-60,360 V850 M-490,850 h80 M-100,850 h80" stroke="#c9a36a" stroke-width="9" stroke-linecap="round" fill="none"/>';
      const hang = [['#f27ea9', 0], ['#a9d4f5', 1], ['#fff3c4', 0], ['#c7a6ef', 1], ['#26232a', 0], ['#ff9f7a', 1]];
      hang.forEach(([c, kind], i) => {
        const x = -420 + i * 64;
        s += '<path d="M' + x + ',360 q0,-14 9,-14 q9,0 9,9 M' + (x + 9) + ',356 l-28,26 h56z" fill="none" stroke="#9a9aa8" stroke-width="3"/>';
        const d = kind ? 'M' + (x - 22) + ',384 L' + (x + 40) + ',384 L' + (x + 46) + ',520 L' + (x - 28) + ',520Z' : 'M' + (x - 16) + ',384 L' + (x + 34) + ',384 L' + (x + 30) + ',440 L' + (x + 60) + ',610 L' + (x - 42) + ',610 L' + (x - 12) + ',440Z';
        s += '<path d="' + d + '" fill="' + c + '" stroke="' + tone(c, -0.2) + '" stroke-width="2"/>';
      });
      // ayna ve masa
      s += rect(540, 700, 260, 22, '#fff', ' rx="6"') + rect(552, 722, 236, 120, '#fbeef4', ' rx="6"') + '<path d="M560,842 v14 M780,842 v14" stroke="#d9b9c7" stroke-width="8" stroke-linecap="round"/>';
      s += '<path d="M670,782 h0" stroke="#d9b9c7" stroke-width="2"/><circle cx="670" cy="772" r="6" fill="#e9c3d2"/>';
      s += '<path d="M560,690 V470 C560,380 610,330 670,330 C730,330 780,380 780,470 V690Z" fill="url(#' + p + 'm)" stroke="#f3d48a" stroke-width="10"/>';
      s += '<path d="M600,620 L700,400 M630,660 L740,430" stroke="#fff" stroke-width="10" opacity=".7"/>';
      for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI, x = 670 + Math.cos(a) * 124, y = 470 + Math.sin(a) * 150; s += '<circle cx="' + f(x) + '" cy="' + f(Math.min(y, 690)) + '" r="11" fill="#fff8d6" stroke="#f3d48a" stroke-width="2"/>'; }
      for (const y of [540, 610]) s += '<circle cx="546" cy="' + y + '" r="11" fill="#fff8d6" stroke="#f3d48a" stroke-width="2"/><circle cx="794" cy="' + y + '" r="11" fill="#fff8d6" stroke="#f3d48a" stroke-width="2"/>';
      s += '<rect x="596" y="664" width="26" height="36" rx="6" fill="#f7a8c4" stroke="#d9789b" stroke-width="2"/><rect x="603" y="654" width="12" height="12" rx="3" fill="#f3d48a"/>';
      s += '<rect x="720" y="672" width="12" height="28" rx="3" fill="#26232a"/><rect x="721" y="658" width="10" height="16" rx="3" fill="#d7263d"/>';
      // süpürgelik, zemin, halı
      s += rect(X0, 832, WW, 28, '#fff6fa') + '<path d="M' + X0 + ',832 H' + X1 + '" stroke="#e8b8cb" stroke-width="2"/>';
      s += floorPlanks(860, '#f3d8c2', '#d8b294');
      s += '<ellipse cx="250" cy="985" rx="300" ry="64" fill="#fbb7d0"/><ellipse cx="250" cy="985" rx="300" ry="64" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="2 10" stroke-linecap="round" opacity=".8"/>';
      return s + shadow;
    },
  };

  // ---------- Kafe ----------
  SCENES.kafe = {
    name: 'Kafe', sw: ['#f2d488', '#2f5d4e'],
    draw(p) {
      let s = '<defs>' + lin(p + 'w', [[0, '#f8e7b3'], [1, '#efcf7f']]) + lin(p + 'g', [[0, '#d9e88a', 0.55], [1, '#9ccf72', 0.45]]) +
        '<radialGradient id="' + p + 'l"><stop offset="0" stop-color="#fff3c4" stop-opacity=".9"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient></defs>';
      s += rect(X0, Y0, WW, 860 - Y0, 'url(#' + p + 'w)');
      s += rect(X0, 600, WW, 260, '#2f5d4e') + '<path d="M' + X0 + ',600 H' + X1 + '" stroke="#e8c76a" stroke-width="8"/>';
      for (let x = X0 + 40; x < X1; x += 110) s += rect(x, 630, 80, 200, '#2a5345', ' rx="6"');
      // cam bölme (fotoğraftaki gibi sarı-yeşil)
      s += rect(-700, 40, 360, 560, 'url(#' + p + 'g)', ' stroke="#c6a24a" stroke-width="8"') + '<path d="M-520,40 V600 M-660,120 L-420,520" stroke="#fff" stroke-width="6" opacity=".35"/>';
      // raflar
      for (const y of [180, 330]) {
        s += rect(-300, y, 250, 14, '#a8743f', ' rx="4"');
        s += '<rect x="-280" y="' + (y - 40) + '" width="30" height="40" rx="6" fill="#fff" stroke="#c9b9a0" stroke-width="2"/><path d="M-250,' + (y - 30) + ' q14,4 0,18" fill="none" stroke="#c9b9a0" stroke-width="3"/>';
        s += '<rect x="-220" y="' + (y - 56) + '" width="34" height="56" rx="8" fill="#f9d6a5" stroke="#c99b58" stroke-width="2"/><rect x="-224" y="' + (y - 62) + '" width="42" height="10" rx="3" fill="#a8743f"/>';
        s += '<path d="M-150,' + y + ' l8,-30 h28 l8,30z" fill="#d9725b"/><path d="M-136,' + (y - 30) + ' q-20,-30 -6,-56 q12,24 6,56 q16,-26 34,-30 q-8,24 -34,30" fill="#5ea36b"/>';
      }
      // lambalar
      for (const x of [-180, 740]) {
        s += '<path d="M' + x + ',' + Y0 + ' V40" stroke="#3a3a3a" stroke-width="3"/><path d="M' + (x - 60) + ',100 C' + (x - 60) + ',60 ' + (x - 30) + ',40 ' + x + ',40 C' + (x + 30) + ',40 ' + (x + 60) + ',60 ' + (x + 60) + ',100Z" fill="#2f5d4e" stroke="#1f3e34" stroke-width="3"/>';
        s += '<ellipse cx="' + x + '" cy="150" rx="150" ry="120" fill="url(#' + p + 'l)"/><circle cx="' + x + '" cy="104" r="14" fill="#fff7d0"/>';
      }
      // tezgâh ve kahve makinesi
      s += rect(480, 660, X1 - 480, 200, '#8a5a36') + rect(470, 648, X1 - 470, 18, '#c9935e', ' rx="6"');
      for (let x = 500; x < X1; x += 90) s += '<path d="M' + x + ',680 v170" stroke="#6f4528" stroke-width="3" opacity=".6"/>';
      s += rect(590, 520, 140, 128, '#c9ccd3', ' rx="12" stroke="#8f93a0" stroke-width="3"') + rect(610, 540, 100, 34, '#26232a', ' rx="6"') + '<circle cx="636" cy="557" r="7" fill="#7fd3ff"/><circle cx="686" cy="557" r="7" fill="#ff7f66"/>';
      s += '<path d="M640,590 v20 M680,590 v20" stroke="#8f93a0" stroke-width="6"/><rect x="646" y="618" width="28" height="30" rx="5" fill="#fff" stroke="#c9b9a0" stroke-width="2"/>';
      s += '<path d="M800,636 q-6,-14 0,-24 M820,636 q6,-14 0,-24" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/><rect x="790" y="636" width="40" height="12" rx="4" fill="#fff"/><path d="M786,612 h48 l-6,26 h-36z" fill="#fff" stroke="#c9b9a0" stroke-width="2"/>';
      // saksı
      s += '<path d="M-90,760 h110 l-14,90 h-82z" fill="#d9725b"/>';
      for (const [dx, h, r] of [[-30, 200, -14], [-10, 240, 6], [10, 190, 20]]) s += '<path d="M' + (-35 + dx) + ',762 q' + (r * 2) + ',' + (-h / 2) + ' ' + r + ',' + (-h) + '" fill="none" stroke="#3f8a55" stroke-width="5"/><ellipse cx="' + (-35 + dx + r) + '" cy="' + (762 - h) + '" rx="22" ry="11" fill="#5ea36b" transform="rotate(' + (r * 2) + ' ' + (-35 + dx + r) + ' ' + (762 - h) + ')"/>';
      s += floorPlanks(860, '#c99a6b', '#9c7048');
      return s + shadow;
    },
  };

  // ---------- Boğaz, gün batımı ----------
  SCENES.bogaz = {
    name: 'Boğaz', sw: ['#ff9fb0', '#6f5fb4'],
    draw(p) {
      const r = rng(7);
      let s = '<defs>' + lin(p + 'sky', [[0, '#5a4aa3'], [0.35, '#a678c8'], [0.62, '#f08fae'], [0.82, '#ffb58a'], [1, '#ffd9a0']]) + lin(p + 'sea', [[0, '#8a7fc4'], [1, '#5a6fb4']]) + lin(p + 'gr', [[0, '#e7d2c1'], [1, '#cfb29c']]) +
        '<radialGradient id="' + p + 'sun"><stop offset="0" stop-color="#fff4c2"/><stop offset=".45" stop-color="#ffe08a"/><stop offset="1" stop-color="#ffb58a" stop-opacity="0"/></radialGradient></defs>';
      s += rect(X0, Y0, WW, 760 - Y0, 'url(#' + p + 'sky)');
      s += '<circle cx="760" cy="660" r="190" fill="url(#' + p + 'sun)"/><circle cx="760" cy="660" r="62" fill="#fff1b8"/>';
      for (let i = 0; i < 7; i++) { const x = X0 + r() * WW, y = -300 + r() * 600; s += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(90 + r() * 120) + '" ry="' + f(16 + r() * 14) + '" fill="#ffd6e4" opacity=".45"/>'; }
      // karşı kıyı
      s += '<path d="M' + X0 + ',700 C-500,660 -300,690 -100,670 C100,650 300,690 500,668 C700,650 900,680 ' + X1 + ',662 V760 H' + X0 + 'Z" fill="#8c6a9c"/>';
      for (let x = X0; x < X1; x += 26) { const h = 8 + r() * 18; s += rect(x, 700 - h - (x > -100 && x < 600 ? 10 : 0), 18, h + 60, '#7a5a8a'); }
      // köprü
      s += '<path d="M' + X0 + ',612 H' + X1 + '" stroke="#5c3f6e" stroke-width="10"/><path d="M-380,420 V700 M-350,420 V700 M880,420 V700 M910,420 V700" stroke="#5c3f6e" stroke-width="12"/><path d="M-380,440 H-350 M-380,520 H-350 M880,440 H910 M880,520 H910" stroke="#5c3f6e" stroke-width="8"/>';
      s += '<path d="M' + X0 + ',560 Q-560,600 -365,424 Q265,680 895,424 Q1080,600 ' + X1 + ',560" fill="none" stroke="#5c3f6e" stroke-width="4"/>';
      for (let x = -340; x < 880; x += 36) { const t = (x + 365) / 1260, y = 424 + 4 * 256 * t * (1 - t); s += '<path d="M' + x + ',' + f(y) + ' V612" stroke="#5c3f6e" stroke-width="1.4" opacity=".7"/>'; }
      // Galata kulesi ve cami siluetleri
      s += '<path d="M-610,700 V470 h-12 l42,-90 l42,90 h-12 V700Z" fill="#4f3560"/><rect x="-608" y="500" width="56" height="12" fill="#6e4f80"/>';
      s += '<path d="M600,700 V600 a70,62 0 0,1 140,0 V700Z M560,700 V640 a40,34 0 0,1 80,0 V700Z M700,700 V640 a40,34 0 0,1 80,0 V700Z" fill="#4f3560"/>';
      s += '<path d="M548,700 V520 l6,-30 l6,30 V700Z M792,700 V520 l6,-30 l6,30 V700Z" fill="#4f3560"/><path d="M670,538 v-16" stroke="#4f3560" stroke-width="4"/>';
      // deniz
      s += rect(X0, 700, WW, 200, 'url(#' + p + 'sea)');
      for (let i = 0; i < 46; i++) { const x = X0 + r() * WW, y = 720 + r() * 150; s += '<path d="M' + f(x) + ',' + f(y) + 'h' + f(20 + r() * 50) + '" stroke="' + (x > 600 && x < 920 ? '#ffe3a0' : '#c8c2ee') + '" stroke-width="3" stroke-linecap="round" opacity=".6"/>'; }
      // martılar
      for (const [x, y, k] of [[-220, 120, 1], [-120, 70, 0.7], [560, 180, 0.9], [640, 140, 0.6]]) s += '<path d="M' + x + ',' + y + ' q' + 14 * k + ',' + (-12 * k) + ' ' + 28 * k + ',0 q' + 14 * k + ',' + (-12 * k) + ' ' + 28 * k + ',0" fill="none" stroke="#4f3560" stroke-width="3.4" stroke-linecap="round"/>';
      // korkuluk ve taş zemin
      s += rect(X0, 892, WW, Y1 - 892, 'url(#' + p + 'gr)');
      for (let y = 920, k = 0; y < Y1; y += 34 + k * 8, k++) s += '<path d="M' + X0 + ',' + y + 'H' + X1 + '" stroke="#b8977f" stroke-width="2" opacity=".6"/>';
      s += '<path d="M' + X0 + ',836 H' + X1 + '" stroke="#3a2a3a" stroke-width="8"/><path d="M' + X0 + ',888 H' + X1 + '" stroke="#3a2a3a" stroke-width="6"/>';
      for (let x = X0 + 20; x < X1; x += 46) s += '<path d="M' + x + ',838 V888" stroke="#3a2a3a" stroke-width="4"/>';
      // fener
      s += '<path d="M-200,892 V560" stroke="#2e2333" stroke-width="10"/><path d="M-226,560 h52 l-8,-40 h-36z" fill="#2e2333"/><circle cx="-200" cy="545" r="16" fill="#ffe9a8"/><circle cx="-200" cy="545" r="40" fill="#ffe9a8" opacity=".25"/>';
      return s + shadow;
    },
  };

  // ---------- Parti ----------
  SCENES.parti = {
    name: 'Parti', sw: ['#3a1a6b', '#ff4fd8'],
    draw(p) {
      const r = rng(21);
      let s = '<defs><radialGradient id="' + p + 'bg" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#4b2386"/><stop offset="1" stop-color="#120626"/></radialGradient>' +
        lin(p + 'b1', [[0, '#ff4fd8', 0.55], [1, '#ff4fd8', 0]]) + lin(p + 'b2', [[0, '#4fd8ff', 0.5], [1, '#4fd8ff', 0]]) + lin(p + 'fl', [[0, '#2b1552'], [1, '#12082a']]) +
        '<pattern id="' + p + 'disco" patternUnits="userSpaceOnUse" width="14" height="14"><rect width="14" height="14" fill="#b9bcd0"/><rect x="1" y="1" width="12" height="12" fill="#dfe2f2"/><rect x="2" y="2" width="5" height="5" fill="#fff" opacity=".7"/></pattern></defs>';
      s += rect(X0, Y0, WW, HH, 'url(#' + p + 'bg)');
      s += '<path d="M-200,' + Y0 + ' L-700,900 L-200,900Z" fill="url(#' + p + 'b1)"/><path d="M700,' + Y0 + ' L500,900 L1100,900Z" fill="url(#' + p + 'b2)"/><path d="M250,' + Y0 + ' L-60,900 L120,900Z" fill="url(#' + p + 'b2)" opacity=".6"/><path d="M250,' + Y0 + ' L380,900 L560,900Z" fill="url(#' + p + 'b1)" opacity=".6"/>';
      for (let i = 0; i < 26; i++) { const x = X0 + r() * WW, y = Y0 + 300 + r() * 1000; s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(14 + r() * 40) + '" fill="' + ['#ff4fd8', '#4fd8ff', '#ffe15f', '#a46bff'][i % 4] + '" opacity="' + f(0.12 + r() * 0.15) + '"/>'; }
      // disko topu
      s += '<path d="M640,' + Y0 + ' V-40" stroke="#c9ccd3" stroke-width="3"/><circle cx="640" cy="20" r="62" fill="url(#' + p + 'disco)" stroke="#8f93a0" stroke-width="3"/><circle cx="620" cy="0" r="18" fill="#fff" opacity=".6"/>';
      for (const [dx, dy] of [[-90, 60], [80, 90], [-40, 140], [120, -20]]) s += '<path d="M' + (640 + dx) + ',' + (20 + dy) + ' l4,-12 l4,12 l12,4 l-12,4 l-4,12 l-4,-12 l-12,-4z" fill="#fff"/>';
      // konfeti
      for (let i = 0; i < 90; i++) { const x = X0 + r() * WW, y = Y0 + r() * (HH - 200); s += '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(6 + r() * 6) + '" height="' + f(3 + r() * 3) + '" fill="' + ['#ff4fd8', '#4fd8ff', '#ffe15f', '#7dff9a', '#ff8a4f', '#fff'][i % 6] + '" transform="rotate(' + f(r() * 180) + ' ' + f(x) + ' ' + f(y) + ')" opacity=".9"/>'; }
      // sahne zemini
      s += rect(X0, 860, WW, Y1 - 860, 'url(#' + p + 'fl)') + '<path d="M' + X0 + ',860 H' + X1 + '" stroke="#ff4fd8" stroke-width="4" opacity=".8"/>';
      for (let x = X0; x < X1; x += 120) s += '<path d="M' + x + ',860 L' + f(250 + (x - 250) * 2.2) + ',' + Y1 + '" stroke="#5b3aa0" stroke-width="2" opacity=".6"/>';
      for (const [x, c] of [[-300, '#ff4fd8'], [250, '#4fd8ff'], [760, '#ffe15f']]) s += '<ellipse cx="' + x + '" cy="960" rx="220" ry="40" fill="' + c + '" opacity=".14"/>';
      return s + shadow;
    },
  };

  // ---------- Bahar bahçesi ----------
  SCENES.bahar = {
    name: 'Bahar', sw: ['#a8dcff', '#8fd27a'],
    draw(p) {
      const r = rng(5);
      let s = '<defs>' + lin(p + 'sky', [[0, '#8fd0ff'], [1, '#e8f7ff']]) + lin(p + 'gr', [[0, '#9ad97f'], [1, '#6dbb62']]) + '</defs>';
      s += rect(X0, Y0, WW, 900 - Y0, 'url(#' + p + 'sky)');
      const cloud = (x, y, k) => '<g fill="#fff" opacity=".95"><circle cx="' + x + '" cy="' + y + '" r="' + 40 * k + '"/><circle cx="' + (x + 44 * k) + '" cy="' + (y - 18 * k) + '" r="' + 48 * k + '"/><circle cx="' + (x + 96 * k) + '" cy="' + y + '" r="' + 38 * k + '"/><rect x="' + x + '" y="' + y + '" width="' + 96 * k + '" height="' + 38 * k + '"/></g>';
      s += cloud(-560, -120, 1) + cloud(-200, 40, 0.7) + cloud(520, -60, 1.1) + cloud(880, 120, 0.8);
      s += '<path d="M' + X0 + ',720 C-500,640 -260,660 -80,700 C100,740 300,640 520,660 C760,680 1000,620 ' + X1 + ',690 V900 H' + X0 + 'Z" fill="#b6e39a"/>';
      s += '<path d="M' + X0 + ',790 C-400,740 -100,770 150,790 C400,810 700,740 ' + X1 + ',780 V900 H' + X0 + 'Z" fill="#9ad480"/>';
      // çit
      for (let x = X0 + 10; x < X1; x += 40) s += '<path d="M' + x + ',870 V812 l10,-12 l10,12 V870Z" fill="#fff" stroke="#e1e6ea" stroke-width="2"/>';
      s += rect(X0, 828, WW, 10, '#fff') + rect(X0, 852, WW, 10, '#fff');
      // kiraz ağaçları
      for (const [x, k] of [[-330, 1], [800, 1.15]]) {
        s += '<path d="M' + (x - 18) + ',880 C' + (x - 10) + ',700 ' + (x - 30) + ',560 ' + (x - 70) + ',430 M' + x + ',880 C' + (x + 10) + ',700 ' + (x + 20) + ',560 ' + (x + 60) + ',440 M' + x + ',640 C' + (x + 60) + ',580 ' + (x + 110) + ',560 ' + (x + 150) + ',520" fill="none" stroke="#7a4b33" stroke-width="' + 22 * k + '" stroke-linecap="round"/>';
        for (let i = 0; i < 34; i++) { const a = r() * Math.PI * 2, d = r() * 190 * k; s += '<circle cx="' + f(x + Math.cos(a) * d * 1.2) + '" cy="' + f(430 + Math.sin(a) * d * 0.7) + '" r="' + f(34 + r() * 30) + '" fill="' + ['#ffc2d9', '#ffd6e6', '#ffa9c8', '#fff0f6'][i % 4] + '"/>'; }
      }
      // çimen ve çiçekler
      s += rect(X0, 880, WW, Y1 - 880, 'url(#' + p + 'gr)');
      for (let i = 0; i < 160; i++) { const x = X0 + r() * WW, y = 886 + r() * 230; s += '<path d="M' + f(x) + ',' + f(y) + ' l-3,-12 M' + f(x) + ',' + f(y) + ' l4,-10" stroke="#4f9a52" stroke-width="2" opacity=".6"/>'; }
      for (let i = 0; i < 40; i++) {
        const x = X0 + r() * WW, y = 900 + r() * 200;
        if (x > 90 && x < 410 && y < 1010) continue;
        const c = ['#fff', '#ffd75e', '#ff8fbd', '#c7a6ef'][i % 4];
        for (let k = 0; k < 5; k++) { const a = k * 1.2566; s += '<circle cx="' + f(x + Math.cos(a) * 6) + '" cy="' + f(y + Math.sin(a) * 6) + '" r="5" fill="' + c + '"/>'; }
        s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="4" fill="#ffb02e"/>';
      }
      // kelebekler
      for (const [x, y, c] of [[-120, 300, '#ff8fbd'], [620, 380, '#ffd75e']]) s += '<g transform="translate(' + x + ' ' + y + ')"><ellipse cx="-9" cy="-6" rx="10" ry="8" fill="' + c + '"/><ellipse cx="9" cy="-6" rx="10" ry="8" fill="' + c + '"/><ellipse cx="-7" cy="7" rx="7" ry="6" fill="' + c + '"/><ellipse cx="7" cy="7" rx="7" ry="6" fill="' + c + '"/><path d="M0,-12 V14" stroke="#3a2a2a" stroke-width="3" stroke-linecap="round"/></g>';
      return s + shadow;
    },
  };

  // ---------- Podyum ----------
  SCENES.podyum = {
    name: 'Podyum', sw: ['#1d1a2b', '#f7e3a1'],
    draw(p) {
      const r = rng(11);
      let s = '<defs>' + lin(p + 'bg', [[0, '#0f0d1a'], [1, '#2a2340']]) + lin(p + 'sp', [[0, '#fff6d6', 0.55], [1, '#fff6d6', 0]]) + lin(p + 'rw', [[0, '#f5f0f6'], [1, '#d9cfe0']]) + '</defs>';
      s += rect(X0, Y0, WW, HH, 'url(#' + p + 'bg)');
      // perde ve ışıklar
      for (let x = X0; x < X1; x += 60) s += '<path d="M' + x + ',' + Y0 + ' V820" stroke="#3c2f5a" stroke-width="26" opacity=".55"/>';
      s += '<path d="M-60,' + Y0 + ' L-40,990 L540,990 L560,' + Y0 + 'Z" fill="url(#' + p + 'sp)" opacity=".55"/>';
      for (let x = -700; x < X1; x += 140) s += '<circle cx="' + x + '" cy="-80" r="16" fill="#fff6d6"/><circle cx="' + x + '" cy="-80" r="34" fill="#fff6d6" opacity=".2"/>';
      // seyirci ve flaşlar
      for (let i = 0; i < 40; i++) {
        const left = i % 2 === 0, x = left ? X0 + 20 + r() * 640 : 520 + r() * 700, y = 760 + r() * 60;
        s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="22" fill="#171425"/><path d="M' + f(x - 30) + ',' + f(y + 60) + ' q30,-50 60,0z" fill="#171425"/>';
        if (r() < 0.25) s += '<circle cx="' + f(x + 12) + '" cy="' + f(y - 8) + '" r="7" fill="#fff"/><circle cx="' + f(x + 12) + '" cy="' + f(y - 8) + '" r="22" fill="#fff" opacity=".25"/>';
      }
      // pist
      s += '<path d="M60,780 L440,780 L700,' + Y1 + ' L-200,' + Y1 + 'Z" fill="url(#' + p + 'rw)"/>';
      for (let i = 0; i < 9; i++) { const t = i / 8, y = 790 + t * 320; s += '<circle cx="' + f(60 - t * 260) + '" cy="' + f(y) + '" r="5" fill="#ffe9a8"/><circle cx="' + f(440 + t * 260) + '" cy="' + f(y) + '" r="5" fill="#ffe9a8"/>'; }
      return s + shadow;
    },
  };

  D.SCENES = SCENES;
  D.SCENE_BOX = { X0, X1, Y0, Y1 };
})();
