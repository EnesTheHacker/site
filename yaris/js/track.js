/* Gazla! — parkur: Düzce → Bolu Dağı → Bolu Dağı Tüneli → Bolu → Gerede → Ankara.
   Viraj ve yokuşlar sabit (her yarışta aynı yol), kenardaki ağaçlar ve tabelalar da sabit tohumla yerleşiyor. */
(() => {
  'use strict';
  const Y = window.Y;
  const { SEG } = Y;

  // Ground colours of each region (daylight; the renderer applies time of day and fog).
  Y.BIOMES = {
    ova: { g1: '#64a03e', g2: '#5a9637', sh: '#7b7f84' },
    orman: { g1: '#4d8538', g2: '#457c32', sh: '#7b7f84' },
    kar: { g1: '#eef2f7', g2: '#e1e8f1', sh: '#8a8f95' },
    yayla: { g1: '#cfd8d4', g2: '#c3cdc8', sh: '#868a90' },
    bozkir: { g1: '#c6ae6c', g2: '#bba263', sh: '#86868a' },
    sehir: { g1: '#8f9b6c', g2: '#869263', sh: '#86888c' },
    tunel: { g1: '#2a2a2a', g2: '#2a2a2a', sh: '#5a5f64' },
  };

  // Places along the road, with real distances from Düzce in km.
  const PLACES = { duzce: 0, tunel: 30, bolu: 45, gerede: 95, ankara: 232 };

  // Each section: name shown when you enter it, region, background set and road pieces.
  // A piece is [enter, hold, leave, curve, hill]: segments easing in, holding and easing out.
  const SECTIONS = [
    {
      id: 'duzce', title: 'DÜZCE', sub: 'Fındık diyarından çıkış', biome: 'ova', bg: 'ova',
      pieces: [[0, 120, 0, 0, 0], [30, 70, 30, 1.5, 4], [25, 50, 25, 0, -4], [35, 80, 35, -2.5, 0], [20, 40, 20, 0, 6], [35, 70, 35, 2.5, -6], [30, 40, 30, -1.5, 0]],
    },
    {
      id: 'dag', title: 'BOLU DAĞI', sub: 'Yokuş ve viraj, dikkat', biome: 'orman', bg: 'dag',
      pieces: [[30, 60, 30, 3, 12], [30, 50, 30, -3.5, 14], [25, 40, 25, 0, 6], [30, 60, 30, 4, 12], [30, 40, 30, -2, 8]],
    },
    {
      id: 'kar', title: 'BOLU DAĞI', sub: 'Kar yağıyor, yol kaygan', biome: 'kar', bg: 'dag', silent: true,
      pieces: [[30, 50, 30, -4.5, 12], [30, 40, 30, 5, 10], [20, 30, 20, 0, 0], [30, 50, 30, -5.5, 8], [30, 60, 30, 4, 6], [25, 40, 25, -3, 4], [20, 60, 20, 0, 0]],
    },
    {
      id: 'tunel', title: 'BOLU DAĞI TÜNELİ', sub: '3 km, şerit değiştirmek serbest!', biome: 'tunel', bg: 'dag', tunnel: true,
      pieces: [[40, 260, 40, 1.2, -6], [0, 40, 0, 0, 0]],
    },
    {
      id: 'bolu', title: 'BOLU', sub: 'Tünelden çıktın, gazla', biome: 'kar', bg: 'dag',
      pieces: [[30, 60, 30, -2.5, -14], [30, 50, 30, 3, -10], [0, 100, 0, 0, -2], [30, 60, 30, -2, 0]],
      shortFinish: 290,
    },
    {
      id: 'gerede', title: 'GEREDE', sub: 'Yayla yolu', biome: 'yayla', bg: 'ova',
      pieces: [[30, 80, 30, 2, 10], [30, 60, 30, 0, -10], [40, 80, 40, -3, 8], [30, 60, 30, 3.5, -6], [30, 80, 30, -1.5, 8], [30, 60, 30, 2, -8], [20, 60, 20, 0, 0]],
    },
    {
      id: 'bozkir', title: 'ORTA ANADOLU', sub: 'Uzun düzlükler: nitroyu sakla', biome: 'bozkir', bg: 'bozkir',
      pieces: [[40, 120, 40, -1.5, 6], [40, 100, 40, 2.5, -6], [0, 140, 0, 0, 0], [40, 100, 40, -3, 4], [40, 100, 40, 1.5, -4], [20, 80, 20, 0, 0]],
    },
    {
      id: 'ankara', title: 'ANKARA', sub: 'Son düzlük!', biome: 'sehir', bg: 'sehir',
      pieces: [[30, 80, 30, 2, -4], [30, 80, 30, -2, 0], [0, 400, 0, 0, 0]],
      longFinish: 600,
    },
  ];

  const BILLBOARDS = [
    { l1: 'DÜZCE FINDIĞI', l2: 'Dünyanın en iyisi burada', bg: '#6b3a1e', bg2: '#8a4e28', fg: '#ffe2a8' },
    { l1: 'BOYES OTO YIKAMA', l2: 'İç - dış yıkama · Mazda\'ya özel fiyat', bg: '#0f6d3d', fg: '#ffffff' },
    { l1: 'KIŞ LASTİĞİ TAKTIN MI?', l2: 'Bolu Dağı şakaya gelmez', bg: '#1d2f5c', bg2: '#27427f', fg: '#ffffff' },
    { l1: 'MENGEN AŞÇILARI', l2: 'Sıcak çorba 5 km sonra', bg: '#b3261e', fg: '#fff3d6' },
    { l1: '323 SEVENLER DERNEĞİ', l2: 'Beyaz Mazda, yolların kralı', bg: '#f2f2f2', fg: '#1e4fbf', fg2: '#333333' },
    { l1: 'ALFA ROMEO SERVİS', l2: 'Yine mi geldin gardaş?', bg: '#9c0f1c', bg2: '#7a0b16', fg: '#ffffff' },
    { l1: 'GEREDE KAYMAĞI', l2: 'Taze yayla kaymağı, bal', bg: '#f4e7c3', fg: '#6b3a1e' },
    { l1: 'HASAN GARDAŞ ÇAY OCAĞI', l2: 'Ankara\'da çaylar benden', bg: '#7a1020', bg2: '#5a0c18', fg: '#ffd88a', fg2: '#ffffff' },
    { l1: 'YAVAŞ GİT, HIZLI YAŞA', l2: 'Hız sınırı 120 · bu oyunda yok', bg: '#ffcc00', fg: '#111111' },
    { l1: 'ANKARA SİMİDİ', l2: 'Çay, simit, ayran', bg: '#c2561e', fg: '#fff3d6' },
  ];

  Y.buildTrack = (route) => {
    const long = route !== 'kisa';
    const r = Y.rng(323063);
    const segs = [];
    const spriteDefs = new Map();
    let lastY = 0;
    let cur = SECTIONS[0];
    const sections = [];

    const addSeg = (curve, y) => {
      segs.push({
        i: segs.length, curve, y1: lastY, y2: y,
        biome: cur.biome, bg: cur.bg, tunnel: !!cur.tunnel, sec: cur.id,
        sprites: null, cars: null, mark: 0, portal: 0, pal: 0, bgA: cur.bg, bgB: cur.bg, bgT: 0, snow: 0,
      });
      lastY = y;
    };
    const piece = (enter, hold, leave, curve, hill) => {
      const startY = lastY, endY = startY + hill * SEG;
      const total = enter + hold + leave;
      for (let n = 0; n < enter; n++) addSeg(Y.easeIn(0, curve, n / enter), Y.easeInOut(startY, endY, n / total));
      for (let n = 0; n < hold; n++) addSeg(curve, Y.easeInOut(startY, endY, (enter + n) / total));
      for (let n = 0; n < leave; n++) addSeg(Y.easeInOut(curve, 0, n / leave), Y.easeInOut(startY, endY, (enter + hold + n) / total));
    };

    let finish = 0;
    for (const s of SECTIONS) {
      cur = s;
      const start = segs.length;
      sections.push({ id: s.id, title: s.title, sub: s.sub, start, silent: !!s.silent });
      for (const p of s.pieces) piece(...p);
      s._start = start;
      s._end = segs.length;
      if (!long && s.shortFinish) { finish = start + s.shortFinish; break; }
      if (long && s.longFinish) { finish = start + s.longFinish; }
    }
    // run-out after the finish: keep the last region, straight road
    const drawMax = 320;
    while (segs.length < finish + drawMax + 60) addSeg(0, lastY);
    // cut anything after the run-out (short route stops inside "bolu")
    segs.length = finish + drawMax + 60;
    segs.forEach((s, i) => { s.i = i; });

    const sec = (id) => SECTIONS.find((s) => s.id === id);
    const at = (id, n) => sec(id)._start + n;

    // ---------- km mapping (piecewise linear between known places) ----------
    const kmPts = [[0, PLACES.duzce], [sec('tunel')._start, PLACES.tunel], [at('bolu', 290), PLACES.bolu]];
    if (long) kmPts.push([sec('bozkir')._start, PLACES.gerede + 20], [finish, PLACES.ankara]);
    const kmAt = (i) => {
      for (let k = 1; k < kmPts.length; k++) {
        const [i0, k0] = kmPts[k - 1], [i1, k1] = kmPts[k];
        if (i <= i1 || k === kmPts.length - 1) return k0 + (k1 - k0) * Y.clamp((i - i0) / (i1 - i0), 0, 1.2);
      }
      return 0;
    };
    const totalKm = kmAt(finish);

    // ---------- sprites ----------
    const def = (kind, p = {}, seed = 1, scale = 1) => {
      const key = kind + ':' + JSON.stringify(p) + ':' + seed + ':' + scale;
      if (!spriteDefs.has(key)) spriteDefs.set(key, { kind, p, seed, scale });
      return key;
    };
    const put = (i, key, o, y = 0) => {
      if (i < 0 || i >= segs.length) return;
      const s = segs[i];
      (s.sprites || (s.sprites = [])).push({ key, o, y });
    };
    const side = () => (r() < 0.5 ? -1 : 1);

    const placeName = (id) => ({ duzce: 'DÜZCE', bolu: 'BOLU', gerede: 'GEREDE', ankara: 'ANKARA' }[id]);
    const kmTo = (i, place) => Math.max(1, Math.round(PLACES[place] - kmAt(i)));
    const distSign = (i, places, o = 1.62) => {
      const lines = places.filter((p) => PLACES[p] - kmAt(i) > 0.5).map((p) => [placeName(p), String(kmTo(i, p))]);
      if (lines.length) put(i, def('sign', { lines }), o);
    };

    // region scenery
    const trees = {
      ova: () => (r() < 0.45 ? def('poplar', { v: r.int(0, 1) }, r.int(1, 3)) : r() < 0.6 ? def('bush', {}, r.int(1, 4)) : def('tree', {}, r.int(1, 3))),
      orman: () => (r() < 0.8 ? def('pine', {}, r.int(1, 4)) : def('tree', {}, r.int(1, 3))),
      kar: () => (r() < 0.82 ? def('pine', { snow: 1 }, r.int(1, 4)) : r() < 0.6 ? def('snowbank', {}, r.int(1, 2)) : def('rock', { snow: 1 }, 1)),
      yayla: () => (r() < 0.4 ? def('tree', { bare: 1, snow: 1 }, r.int(1, 3)) : r() < 0.5 ? def('pine', { snow: 1 }, r.int(1, 4)) : r() < 0.6 ? def('snowbank', {}, r.int(1, 2)) : def('rock', { snow: 1 }, 2)),
      bozkir: () => (r() < 0.35 ? def('poplar', { v: 2 }, r.int(1, 3)) : r() < 0.5 ? def('rock', {}, r.int(1, 2)) : def('tree', {}, r.int(4, 6))),
      sehir: () => (r() < 0.5 ? def('tree', {}, r.int(4, 6)) : def('bush', {}, r.int(1, 4))),
    };
    const density = { ova: 0.18, orman: 0.42, kar: 0.38, yayla: 0.16, bozkir: 0.08, sehir: 0.1 };

    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (s.tunnel) continue;
      const d = density[s.biome] || 0.1;
      if (i < 60) continue; // keep the start clear
      if (r() < d) put(i, trees[s.biome](), side() * (1.75 + r() * 2.6));
      if (r() < d * 0.8) put(i, trees[s.biome](), side() * (4.4 + r() * 3.5));
      if (s.biome === 'ova' && r() < 0.012) put(i, def('house', { v: r.int(0, 3) }, r.int(1, 5)), side() * (3.6 + r() * 3));
      if (s.biome === 'yayla' && r() < 0.01) put(i, def('house', { v: r.int(0, 3) }, r.int(1, 5)), side() * (3.8 + r() * 3));
      if (s.biome === 'bozkir' && i % 70 === 0) put(i, def('pylon'), 7.5);
      if (s.biome === 'sehir' && i % 14 === 0) {
        put(i, def('lamp', { side: 1 }), 1.5);
        put(i + 7, def('lamp', { side: -1 }), -1.5);
      }
      if (s.biome === 'sehir' && r() < 0.06) put(i, def('apt', { v: r.int(0, 5) }, r.int(1, 6)), side() * (3.6 + r() * 3.5));
    }

    // chevrons on the outside of sharp curves
    for (let i = 60; i < segs.length; i++) {
      const s = segs[i];
      if (!s.tunnel && Math.abs(s.curve) >= 3 && i % 9 === 0) put(i, def('chevron', { dir: s.curve > 0 ? 1 : -1 }), s.curve > 0 ? -1.45 : 1.45);
    }

    // start: line, gantry, petrol station and the car wash from the photo
    const startSeg = 30;
    segs[startSeg].mark = 'start';
    put(startSeg, def('gantry', { type: 'start', text: 'DÜZCE · BAŞLANGIÇ' }), 0);
    put(44, def('station'), 3.6);
    put(70, def('carwash'), 3.2);
    put(52, def('flag'), -2.8);
    put(95, def('welcome', { l1: 'İYİ YOLCULUKLAR', l2: 'Düzce Belediyesi · Fındığın başkenti', col: '#0f6d3d' }), -2.6);
    put(140, def('limit', { n: 120 }), 1.5);
    distSign(220, long ? ['bolu', 'ankara'] : ['bolu']);
    put(330, def('billboard', BILLBOARDS[0]), 2.9);
    put(520, def('billboard', BILLBOARDS[1]), -2.9);
    put(400, def('mosque'), 5.2);
    put(690, def('billboard', BILLBOARDS[4]), 2.9);
    put(760, def('limit', { n: 100 }), 1.5);

    // mountain
    put(at('dag', 20), def('welcome', { l1: 'BOLU DAĞI', l2: 'Rakım 1.100 m · Viraj ve sis', col: '#1d2f5c' }), 2.6);
    put(at('dag', 200), def('billboard', BILLBOARDS[2]), -2.9);
    put(at('dag', 420), def('billboard', BILLBOARDS[3]), 2.9);
    distSign(at('kar', 30), ['bolu']);
    put(at('kar', 300), def('billboard', BILLBOARDS[5]), -2.9);
    put(at('kar', 560), def('gantry', { boards: [{ t: 'BOLU DAĞI TÜNELİ', s: '1 km', a: 0 }, { t: long ? 'ANKARA' : 'BOLU', s: long ? '200 km' : '15 km', a: 0 }] }), 0);

    // tunnel
    const tun = sec('tunel');
    segs[tun._start].portal = 1;
    put(tun._start, def('tunnelname', { text: 'BOLU DAĞI TÜNELİ' }), 0, Y.TUN.ceil + 380);
    // snowy pines on the slope around the tunnel mouth
    for (let k = 0; k < 22; k++) {
      const sd = k % 2 ? 1 : -1;
      const o = sd * (2.3 + r() * 16);
      const top = 7600 - Math.abs(o) * 160;
      put(tun._start, def('pine', { snow: 1 }, r.int(1, 4)), o, Math.max(0, r() * (top - 2400)));
    }
    for (let k = 0; k < 4; k++) put(tun._start, def('pine', { snow: 1 }, r.int(1, 4)), (r() * 2 - 1) * 1.6, 3900 + r() * 2000);
    for (let i = tun._start + 40; i < tun._end - 20; i += 90) put(i, def('fan'), 0, Y.TUN.ceil - 420);
    for (let i = tun._start + 70; i < tun._end - 20; i += 100) put(i, def('sos'), 1.4, 520);

    // Bolu
    put(at('bolu', 40), def('welcome', { l1: 'BOLU', l2: 'Hoş geldiniz · Mengen, Abant, Yedigöller', col: '#1d2f5c' }), 2.6);
    put(at('bolu', 80), def('snowman'), 1.75);
    if (long) {
      put(at('bolu', 200), def('gantry', { boards: [{ t: 'ANKARA', s: kmTo(at('bolu', 200), 'ankara') + ' km', a: 0 }, { t: 'BOLU MERKEZ', s: 'ÇIKIŞ', a: 40, blue: false }] }), 0);
      put(at('bolu', 330), def('mosque'), -5.4);
      distSign(at('gerede', 20), ['gerede', 'ankara']);
      put(at('gerede', 260), def('rest'), 3.8);
      put(at('gerede', 420), def('billboard', BILLBOARDS[6]), -2.9);
      put(at('gerede', 700), def('billboard', BILLBOARDS[8]), 2.9);
      distSign(at('bozkir', 40), ['ankara']);
      put(at('bozkir', 300), def('billboard', BILLBOARDS[9]), 2.9);
      put(at('bozkir', 620), def('limit', { n: 120 }), 1.5);
      distSign(at('bozkir', 760), ['ankara']);
      put(at('ankara', 20), def('welcome', { l1: "ANKARA'YA HOŞ GELDİNİZ", l2: 'Başkent · 06', col: '#b0122a' }), 2.7);
      put(at('ankara', 60), def('flag'), -2.4);
      put(at('ankara', 200), def('billboard', BILLBOARDS[7]), 2.9);
      put(at('ankara', 340), def('gantry', { boards: [{ t: 'KIZILAY', s: 'MERKEZ', a: 0 }, { t: 'ÇANKAYA', s: 'ESKİŞEHİR YOLU', a: 40, blue: true }] }), 0);
    }

    // finish
    segs[finish].mark = 'finish';
    put(finish, def('gantry', { type: 'finish', text: 'BİTİŞ · ' + (long ? 'ANKARA' : 'BOLU') }), 0);
    put(finish - 6, def('flag'), 2.0);
    put(finish + 4, def('flag'), -2.0);

    // ---------- palettes and background blends ----------
    const TR = 70;
    let prevBiome = segs[0].biome, changeAt = -999, fromBiome = segs[0].biome;
    let prevBg = segs[0].bg, bgChangeAt = -999, fromBg = segs[0].bg;
    const palKeys = new Map();
    for (const s of segs) {
      if (s.biome !== prevBiome) { fromBiome = prevBiome; changeAt = s.i; prevBiome = s.biome; }
      let t = (s.i - changeAt) / TR;
      if (s.tunnel || fromBiome === 'tunel') t = 1; // hard edge at tunnel mouths
      const step = t >= 1 ? 8 : Math.round(Y.clamp(t, 0, 1) * 8);
      const key = step >= 8 ? s.biome : fromBiome + '>' + s.biome + '@' + step;
      if (!palKeys.has(key)) palKeys.set(key, { a: step >= 8 ? s.biome : fromBiome, b: s.biome, t: step / 8 });
      s.pal = key;
      if (s.bg !== prevBg) { fromBg = prevBg; bgChangeAt = s.i; prevBg = s.bg; }
      const bt = Y.clamp((s.i - bgChangeAt) / 220, 0, 1);
      s.bgA = bt >= 1 ? s.bg : fromBg;
      s.bgB = s.bg;
      s.bgT = bt >= 1 ? 1 : Y.smooth(bt);
      s.snow = s.biome === 'kar' ? 1 : s.biome === 'yayla' ? 0.25 : 0;
    }
    // smooth the snowfall amount
    for (let pass = 0; pass < 2; pass++) {
      for (let i = segs.length - 2; i > 0; i--) segs[i].snow = Math.max(segs[i].snow, segs[i + 1].snow - 1 / 60);
      for (let i = 1; i < segs.length; i++) segs[i].snow = Math.max(segs[i].snow, segs[i - 1].snow - 1 / 60);
    }
    for (const s of segs) if (s.tunnel) s.snow = 0;

    return {
      route: long ? 'uzun' : 'kisa', segs, spriteDefs, palKeys, sections,
      finish, startSeg, length: segs.length * SEG, finishZ: finish * SEG,
      kmAt, totalKm,
      goal: long ? 'ANKARA' : 'BOLU',
      tunnel: [tun._start, tun._end],
    };
  };
})();
