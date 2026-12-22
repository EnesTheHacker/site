/* Diva ile Çirkin — mini oyunlar: Terlik Yağmuru, Çay Doldur ve Eşini Bul.
   Her oyun verilen kutuya kurulur, bitince done({ coins, score }) çağırır ve { stop } döndürür.
   o: { el, kind, wear, snd, vib, done, terlikLines, cayLines, esleLines } */
(function () {
  'use strict';
  const C = window.CIZ;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (a) => a && a.length ? a[Math.floor(Math.random() * a.length)] : '';
  const buzz = (o, p) => { if (o.vib) o.vib(p); };
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  const motion = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  function svgImage(markup, vb) {
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(C.svgDoc(markup, vb));
    return img;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function heartPath(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.8, y - r * 1.3, x, y - r * 0.45);
    ctx.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
    ctx.closePath();
  }

  // ================================================================ TERLİK YAĞMURU
  // Annenin fırlattığı terlikten ve böcek ilacından kaç, altın ve yemek topla. 3 can.
  function terlik(o) {
    const root = document.createElement('div');
    root.className = 'tg';
    root.setAttribute('role', 'application');
    root.setAttribute('aria-label', 'Terlik Yağmuru. Sağa sola sürükle ya da ok tuşlarını kullan.');
    root.tabIndex = 0;
    const cv = document.createElement('canvas');
    root.appendChild(cv);
    o.el.appendChild(root);
    const ctx = cv.getContext('2d');
    const W = 400, H = 600, START = 2.6;
    let sc = 1, ox = 0, oy = 0, dpr = 1;
    function fit() {
      const r = root.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      cv.style.width = r.width + 'px';
      cv.style.height = r.height + 'px';
      sc = Math.min(r.width / W, r.height / H) || 1;
      ox = (r.width - W * sc) / 2;
      oy = (r.height - H * sc) / 2;
    }
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    fit();

    const kind = o.kind;
    const VB = '-200 -600 400 610';
    const sprite = svgImage(C.bug(kind, { wear: o.wear, pose: kind === 'diva' ? 'hip' : 'rest', eyes: kind === 'diva' ? { L: 0.18, gy: -7, brow: 'up' } : { gy: -7, mode: 'wide' }, mouth: kind === 'diva' ? 'pout' : 'idle' }), VB);
    const hurt = svgImage(C.bug(kind, { wear: o.wear, pose: kind === 'diva' ? 'hip' : 'rest', eyes: { L: 0.85, brow: 'angry' }, mouth: kind === 'diva' ? 'yuck' : 'sad' }), VB);
    const goodFood = kind === 'diva' ? 'makaron' : 'kirinti';

    let px = W / 2, tx = W / 2, tilt = 0, lives = 3, food = 0, coins = 0, t = 0, spawn = 0.4;
    let inv = 0, shake = 0, over = false, last = 0, raf = 0, msg = '', msgT = 0, stopped = false, dragging = false;
    const items = [], pops = [], keys = {};
    const score = () => food * 3 + Math.floor(Math.max(0, t - START));

    function spawnItem() {
      const r = Math.random(), late = t > START + 12;
      let type;
      if (r < 0.38) type = 'terlik';
      else if (r < 0.48 && late) type = 'sprey';
      else if (r < 0.7) type = 'altin';
      else type = 'yem';
      const speed = lerp(170, 440, clamp((t - START) / 75, 0, 1)) * (0.85 + Math.random() * 0.3);
      items.push({
        type, x: 34 + Math.random() * (W - 68), y: -40, vy: speed,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * (type === 'terlik' ? 9 : 3),
        r: type === 'terlik' ? 24 : type === 'sprey' ? 20 : 15,
        c: Math.random() < 0.5 ? ['#2f6fd6', '#1d4fa8'] : ['#e8434f', '#a3202c']
      });
    }
    function step(dt) {
      t += dt;
      if (keys.l) tx -= 540 * dt;
      if (keys.r) tx += 540 * dt;
      tx = clamp(tx, 44, W - 44);
      const prev = px;
      px += (tx - px) * Math.min(1, dt * 14);
      tilt = lerp(tilt, clamp((px - prev) / Math.max(dt, 0.001) / 1400, -0.3, 0.3), Math.min(1, dt * 10));
      if (inv > 0) inv -= dt;
      if (shake > 0) shake -= dt;
      if (msgT > 0) msgT -= dt;
      for (let i = pops.length - 1; i >= 0; i--) { pops[i].t -= dt; pops[i].y -= 50 * dt; if (pops[i].t <= 0) pops.splice(i, 1); }
      if (over || t < START) return;
      spawn -= dt;
      if (spawn <= 0) {
        spawnItem();
        spawn = lerp(0.85, 0.3, clamp((t - START) / 70, 0, 1)) * (0.8 + Math.random() * 0.4);
      }
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy * dt;
        it.rot += it.vr * dt;
        if (it.y > H - 165 && it.y < H - 42 && Math.abs(it.x - px) < 34 + it.r * 0.55) {
          items.splice(i, 1);
          if (it.type === 'terlik' || it.type === 'sprey') {
            if (inv <= 0) {
              lives--;
              inv = 1.2;
              shake = 0.35;
              o.snd.hit();
              buzz(o, 120);
              msg = pick(o.terlikLines);
              msgT = 1.8;
              if (lives <= 0) end();
            }
          } else if (it.type === 'altin') {
            coins++;
            o.snd.coin();
            pops.push({ x: it.x, y: it.y, t: 0.7, txt: '+1 altın', c: '#b97d06' });
          } else {
            food++;
            o.snd.pop();
            pops.push({ x: it.x, y: it.y, t: 0.7, txt: '+3', c: '#c8406a' });
          }
          continue;
        }
        if (it.y > H + 50) items.splice(i, 1);
      }
    }

    // ---- çizim
    function drawBg() {
      ctx.fillStyle = '#ffe2a6';
      ctx.fillRect(-400, -400, W + 800, H + 400);
      ctx.fillStyle = '#47a99b';
      ctx.fillRect(-400, 40, W + 800, 90);
      ctx.fillStyle = '#56bcad';
      for (let x = -60; x < W + 60; x += 80) { rr(ctx, x + 8, 50, 64, 70, 6); ctx.fill(); }
      ctx.fillStyle = '#fff';
      rr(ctx, 150, 150, 100, 110, 8); ctx.fill();
      ctx.fillStyle = '#bfe9ff';
      rr(ctx, 158, 158, 84, 94, 4); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(198, 158, 4, 94); ctx.fillRect(158, 203, 84, 4);
      // zemin
      const fy = H - 120;
      for (let y = fy; y < H + 400; y += 40) for (let x = -400; x < W + 400; x += 40) {
        ctx.fillStyle = ((x + y) / 40) % 2 === 0 ? '#f5d19e' : '#e8b67c';
        ctx.fillRect(x, y, 40, 40);
      }
      ctx.fillStyle = '#b8733f';
      ctx.fillRect(-400, fy - 6, W + 800, 10);
      ctx.fillStyle = 'rgba(0,0,0,.14)';
      ctx.beginPath(); ctx.ellipse(px, H - 34, 62, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
    function drawItem(it) {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.lineJoin = 'round';
      if (it.type === 'terlik') {
        ctx.rotate(it.rot);
        ctx.fillStyle = it.c[0]; ctx.strokeStyle = it.c[1]; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -30);
        ctx.bezierCurveTo(19, -30, 18, 0, 13, 14);
        ctx.bezierCurveTo(11, 29, -11, 29, -13, 14);
        ctx.bezierCurveTo(-18, 0, -19, -30, 0, -30);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = it.c[1];
        ctx.beginPath();
        ctx.moveTo(-17, -16); ctx.quadraticCurveTo(0, -30, 17, -16); ctx.lineTo(17, -5); ctx.quadraticCurveTo(0, -18, -17, -5); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-8, 4); ctx.quadraticCurveTo(-10, 14, -6, 20); ctx.stroke();
      } else if (it.type === 'sprey') {
        ctx.rotate(it.rot);
        ctx.fillStyle = '#d93a3a'; ctx.strokeStyle = '#7a1414'; ctx.lineWidth = 2.5;
        rr(ctx, -12, -22, 24, 46, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffd93b';
        ctx.fillRect(-12, -6, 24, 14);
        ctx.strokeStyle = '#7a1414'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 1, 5, 0, Math.PI * 2); ctx.moveTo(-4, -3); ctx.lineTo(4, 5); ctx.stroke();
        ctx.fillStyle = '#3d3d44';
        rr(ctx, -8, -32, 16, 11, 3); ctx.fill();
        ctx.fillRect(6, -30, 8, 4);
        ctx.fillStyle = 'rgba(255,255,255,.4)';
        ctx.fillRect(-8, -18, 4, 34);
      } else if (it.type === 'altin') {
        ctx.scale(0.25 + 0.75 * Math.abs(Math.cos(it.rot)), 1);
        ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = '#b97d06'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#e0a31a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fff6c9'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 10.5, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
      } else if (goodFood === 'makaron') {
        ctx.rotate(Math.sin(it.rot) * 0.3);
        ctx.fillStyle = '#ff9cc2'; ctx.strokeStyle = '#d4588a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, -5, 16, 7, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff6e8'; ctx.fillRect(-16, -5, 32, 6);
        ctx.fillStyle = '#ff9cc2';
        ctx.beginPath(); ctx.ellipse(0, 1, 16, 7, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.rotate(it.rot);
        ctx.fillStyle = '#e8b46f'; ctx.strokeStyle = '#a8692f'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-13, 4); ctx.lineTo(-6, -10); ctx.lineTo(8, -12); ctx.lineTo(14, 0); ctx.lineTo(6, 11); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#b37738';
        ctx.beginPath(); ctx.arc(-2, -2, 1.6, 0, 7); ctx.arc(5, 3, 1.4, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    function text(s, x, y, size, fill, stroke, align) {
      ctx.font = '800 ' + size + 'px Grandstander, Nunito, sans-serif';
      ctx.textAlign = align || 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(4, size / 5); ctx.strokeText(s, x, y); }
      ctx.fillStyle = fill;
      ctx.fillText(s, x, y);
    }
    function draw() {
      const w = cv.width / dpr, h = cv.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#ffe2a6';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(sc, sc);
      if (shake > 0 && motion) ctx.translate((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
      drawBg();
      items.forEach(drawItem);
      const blink = inv > 0 && Math.floor(inv * 12) % 2 === 0;
      const img = inv > 0 ? hurt : sprite;
      if (!blink && img.complete && img.naturalWidth) {
        ctx.save();
        ctx.translate(px, H - 34);
        ctx.rotate(tilt);
        ctx.drawImage(img, -66, -198, 132, 201);
        ctx.restore();
      }
      pops.forEach((p) => text(p.txt, p.x, p.y, 20, p.c, '#fff'));
      // can, puan, altın
      for (let i = 0; i < 3; i++) {
        heartPath(ctx, 26 + i * 30, 30, 11);
        ctx.fillStyle = i < lives ? '#ff4f7b' : 'rgba(61,34,20,.18)';
        ctx.fill();
        ctx.strokeStyle = i < lives ? '#b3123f' : 'transparent';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      text('Puan ' + score(), W - 14, 24, 22, '#3d2214', '#fff', 'right');
      text(coins + ' altın', W - 14, 52, 18, '#b97d06', '#fff', 'right');
      if (msgT > 0) text(msg, W / 2, 110, 22, '#c43a2a', '#fff');
      if (t < START) {
        const n = Math.ceil(START - t - 0.6);
        text(n > 0 ? String(n) : 'Kaç!', W / 2, H / 2 - 60, 84, '#ff5d9e', '#fff');
        text('Annen terliği fırlatıyor!', W / 2, H / 2 + 10, 24, '#3d2214', '#fff');
        text('Sağa sola sürükle, altın ve ' + (goodFood === 'makaron' ? 'makaron' : 'kırıntı') + ' topla.', W / 2, H / 2 + 44, 17, '#3d2214', '#fff');
      } else if (t < START + 0.8) {
        text('Kaç!', W / 2, H / 2 - 60, 84, '#ff5d9e', '#fff');
      }
      if (over) {
        ctx.fillStyle = 'rgba(61,34,20,.35)';
        ctx.fillRect(-400, -400, W + 800, H + 800);
        text('Yakalandın!', W / 2, H / 2 - 30, 56, '#fff', '#c43a2a');
      }
      ctx.restore();
    }
    function frame(ts) {
      if (stopped) return;
      const dt = last ? Math.min(0.04, (ts - last) / 1000) : 0;
      last = ts;
      step(dt);
      draw();
      raf = requestAnimationFrame(frame);
    }
    function end() {
      over = true;
      o.snd.fail();
      setTimeout(() => { if (!stopped) o.done({ coins: coins + Math.floor(score() / 10), score: score() }); }, 1300);
    }

    // ---- kontrol
    const toX = (e) => { const r = root.getBoundingClientRect(); return (e.clientX - r.left - ox) / sc; };
    const pd = (e) => { tx = toX(e); dragging = true; try { root.setPointerCapture(e.pointerId); } catch (err) { /* yok */ } };
    const pm = (e) => { if (dragging || e.pointerType === 'mouse') tx = toX(e); };
    const pu = () => { dragging = false; };
    root.addEventListener('pointerdown', pd);
    root.addEventListener('pointermove', pm);
    root.addEventListener('pointerup', pu);
    root.addEventListener('pointercancel', pu);
    const LEFT = ['ArrowLeft', 'a', 'A'], RIGHT = ['ArrowRight', 'd', 'D'];
    const kd = (e) => {
      if (LEFT.includes(e.key)) { keys.l = true; e.preventDefault(); }
      if (RIGHT.includes(e.key)) { keys.r = true; e.preventDefault(); }
    };
    const ku = (e) => { if (LEFT.includes(e.key)) keys.l = false; if (RIGHT.includes(e.key)) keys.r = false; };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    raf = requestAnimationFrame(frame);
    setTimeout(() => { try { root.focus({ preventScroll: true }); } catch (e) { /* yok */ } }, 50);

    return {
      stop() {
        stopped = true;
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener('keydown', kd);
        window.removeEventListener('keyup', ku);
        root.remove();
      }
    };
  }

  // ================================================================ ÇAY DOLDUR
  // Basılı tut, çay dolsun; bırak, dursun. Çizgiye ne kadar yakınsa o kadar altın. 5 tur.
  function cay(o) {
    const kind = o.kind;
    const root = document.createElement('div');
    root.className = 'cg';
    const S = 3.8, CX = 150, CY = 322; // bardak ölçeği ve tabağın ortası
    const BOT = -4.5, TOP = -43;       // bardağın içi: dip ve ağız (yerel birim)
    const glass = 'M-6.5,-4.5 C-9.5,-7 -9.5,-12.5 -6.5,-16 C-4.6,-18.5 -4.8,-21.5 -5.8,-25 C-7.4,-30 -9.4,-36 -9.8,-43 L9.8,-43 C9.4,-36 7.4,-30 5.8,-25 C4.8,-21.5 4.6,-18.5 6.5,-16 C9.5,-12.5 9.5,-7 6.5,-4.5Z';
    const clipId = C.uid('cc');
    root.innerHTML =
      '<div class="cg-say"><svg class="cg-face" viewBox="-112 -440 224 200" aria-hidden="true">' + C.head(kind, { wear: o.wear, eyes: kind === 'diva' ? { gx: 0 } : {}, mouth: kind === 'diva' ? 'idle' : 'idle' }) + '</svg><p class="cg-text" aria-live="polite"></p></div>'
      + '<svg class="cg-svg" viewBox="0 0 300 380" role="img" aria-label="Çay bardağı ve çaydanlık">'
      + '<rect x="-300" y="336" width="900" height="200" fill="#c98b55"/><rect x="-300" y="336" width="900" height="8" fill="#e0a872"/>'
      + '<g transform="translate(' + CX + ',' + CY + ') scale(' + S + ')">'
      + '<clipPath id="' + clipId + '"><path d="' + glass + '"/></clipPath>'
      + '<ellipse class="cg-spill" cx="0" cy="0" rx="21" ry="5.5" fill="#b9471a" opacity="0"/>'
      + '<ellipse cx="0" cy="0" rx="21" ry="5.5" fill="#fffaf2" stroke="#b9a48f" stroke-width=".5"/><ellipse cx="0" cy="-.6" rx="17" ry="3.8" fill="none" stroke="#d2a24a" stroke-width=".5"/>'
      + '<g clip-path="url(#' + clipId + ')"><rect class="cg-tea" x="-12" y="-4.5" width="24" height="0" fill="url(#teaG)"/><rect class="cg-surf" x="-12" y="-4.5" width="24" height=".8" fill="#e48a3a" opacity="0"/></g>'
      + '<path class="cg-drip" d="M9.6,-42 C11,-36 9,-28 7,-20 C6,-14 10,-10 12,-3" stroke="#c4561b" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="0"/>'
      + '<path d="' + glass + '" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".95" stroke-width=".55" stroke-linejoin="round"/>'
      + '<path d="M-6.5,-37 C-5.8,-31 -4,-27 -3.6,-23" stroke="#fff" stroke-width=".7" opacity=".8" fill="none"/>'
      + '<path d="M-5.6,-12 C-6.6,-9 -6,-7 -4.6,-6" stroke="#fff" stroke-width=".6" opacity=".7" fill="none"/>'
      + '<g class="cg-target"><line x1="-14" x2="14" y1="0" y2="0" stroke="#ff2e7e" stroke-width=".7" stroke-dasharray="1.6 1.2"/></g>'
      + '</g>'
      + '<text class="cg-tlabel" x="0" y="0" font-size="15" font-weight="800" fill="#ff2e7e" font-family="Grandstander,Nunito,sans-serif">hedef</text>'
      // çaydanlık: üstte, ağzı bardağa dönük
      + '<g class="cg-pot"><g class="cg-pot-in">'
      + '<path class="cg-stream" d="M126,108 C138,118 146,136 150,170" stroke="#c4561b" stroke-width="5" fill="none" stroke-linecap="round" opacity="0"/>'
      + '<path d="M44,64 C40,100 112,100 106,64Z" fill="#e5e9ee" stroke="#7d8a96" stroke-width="3"/>'
      + '<path d="M100,74 C114,74 120,92 128,106" stroke="#7d8a96" stroke-width="7" fill="none" stroke-linecap="round"/>'
      + '<path d="M100,74 C114,74 120,92 128,106" stroke="#e5e9ee" stroke-width="3" fill="none" stroke-linecap="round"/>'
      + '<rect x="52" y="54" width="46" height="12" rx="4" fill="#cfd6dd" stroke="#7d8a96" stroke-width="2.5"/>'
      + '<path d="M54,54 C50,20 100,20 96,54Z" fill="#ff6f91" stroke="#c8406a" stroke-width="3"/><circle cx="75" cy="22" r="5" fill="#c8406a"/>'
      + '<path d="M44,70 C28,70 24,90 40,96" stroke="#7d8a96" stroke-width="6" fill="none" stroke-linecap="round"/>'
      + '<path d="M58,38 C62,32 70,30 78,30" stroke="#fff" stroke-width="4" fill="none" opacity=".6" stroke-linecap="round"/>'
      + '</g></g>'
      + '<text class="cg-res" x="150" y="210" text-anchor="middle" font-size="30" font-weight="800" fill="#3d2214" stroke="#fff" stroke-width="6" paint-order="stroke" font-family="Grandstander,Nunito,sans-serif"></text>'
      + '</svg>'
      + '<div class="cg-bar"><span class="cg-round"></span><button type="button" class="big hold">Basılı tut: doldur</button></div>';
    o.el.appendChild(root);
    const $ = (s) => root.querySelector(s);
    const tea = $('.cg-tea'), surf = $('.cg-surf'), target = $('.cg-target'), tlabel = $('.cg-tlabel'), stream = $('.cg-stream');
    const potIn = $('.cg-pot-in'), res = $('.cg-res'), sayText = $('.cg-text'), roundEl = $('.cg-round'), btn = $('.hold'), spill = $('.cg-spill'), drip = $('.cg-drip');

    const ROUNDS = 5;
    const targets = [56, 63, 70, 77, 84, 90].sort(() => Math.random() - 0.5).slice(0, ROUNDS);
    let round = 0, level = 0, goal = 0, phase = 'ready', hold = 0, rate = 0, settle = 0, total = 0, points = 0, stopped = false, raf = 0, last = 0;
    const yOf = (lv) => BOT + (TOP - BOT) * lv / 100;

    function say(s) { sayText.textContent = s; }
    function draw() {
      const lv = clamp(level, 0, 100);
      const y = yOf(lv);
      tea.setAttribute('y', y.toFixed(2));
      tea.setAttribute('height', Math.max(0, BOT - y + 2).toFixed(2));
      surf.setAttribute('y', (y - 0.2).toFixed(2));
      surf.setAttribute('opacity', lv > 1 ? 0.9 : 0);
      const pouring = phase === 'pour';
      potIn.setAttribute('transform', pouring ? 'rotate(24 75 70)' : '');
      stream.setAttribute('opacity', pouring ? 1 : 0);
      const over = level > 100;
      spill.setAttribute('opacity', over ? 0.85 : 0);
      drip.setAttribute('opacity', over ? 1 : 0);
    }
    function newRound() {
      round++;
      level = 0; hold = 0; rate = 0;
      goal = targets[round - 1];
      phase = 'ready';
      const gy = yOf(goal);
      target.setAttribute('transform', 'translate(0,' + gy.toFixed(2) + ')');
      tlabel.setAttribute('x', CX + 14 * S + 6);
      tlabel.setAttribute('y', (CY + gy * S + 5).toFixed(1));
      roundEl.textContent = 'Tur ' + round + '/' + ROUNDS + ' · ' + total + ' altın';
      res.textContent = '';
      btn.disabled = false;
      say(round === 1 ? (kind === 'diva' ? 'Pembe çizgiye kadar. Tavşan kanı olsun!' : 'Çizgiye kadar doldur. Taşırma, Diva görür!') : 'Sıradaki bardak. Çizgiye dikkat!');
      draw();
    }
    function startPour() {
      if (phase !== 'ready' || stopped) return;
      phase = 'pour';
      hold = 0;
      o.snd.pourOn();
      draw();
    }
    function stopPour() {
      if (phase !== 'pour') return;
      phase = 'settle';
      settle = 0.18;
      o.snd.pourOff();
      draw();
    }
    function evaluate() {
      phase = 'done';
      btn.disabled = true;
      const d = Math.abs(level - goal);
      let key, c, label;
      if (level > 100) { key = 'tasti'; c = 0; label = 'Taştı!'; }
      else if (d <= 2.5) { key = 'mukemmel'; c = 12; label = 'Mükemmel! +12'; }
      else if (d <= 7) { key = 'iyi'; c = 6; label = 'İyi! +6'; }
      else if (d <= 14) { key = 'kotu'; c = 2; label = (level < goal ? 'Az kaldı' : 'Fazla') + ' +2'; }
      else { key = 'kotu'; c = 0; label = level < goal ? 'Çok az!' : 'Çok fazla!'; }
      total += c;
      points += Math.max(0, Math.round(100 - d * 6));
      res.textContent = label;
      res.setAttribute('fill', c >= 6 ? '#2f9467' : c > 0 ? '#b97d06' : '#c43a2a');
      say(pick(o.cayLines[key]));
      if (c > 0) o.snd.coin(); else o.snd.fail();
      if (key === 'mukemmel') buzz(o, 30);
      roundEl.textContent = 'Tur ' + round + '/' + ROUNDS + ' · ' + total + ' altın';
      setTimeout(() => {
        if (stopped) return;
        if (round < ROUNDS) newRound();
        else o.done({ coins: total, score: points });
      }, 1900);
    }
    function frame(ts) {
      if (stopped) return;
      const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
      last = ts;
      if (phase === 'pour') {
        hold += dt;
        rate = 16 + 34 * Math.min(1, hold / 1.8);
        level += rate * dt;
        if (level > 104) stopPour();
        draw();
      } else if (phase === 'settle') {
        level += rate * dt * 0.5; // bardaktaki son damlalar
        settle -= dt;
        draw();
        if (settle <= 0) evaluate();
      }
      raf = requestAnimationFrame(frame);
    }
    const down = (e) => { e.preventDefault(); startPour(); };
    const up = () => stopPour();
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    const svg = $('.cg-svg');
    svg.addEventListener('pointerdown', down);
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointerleave', up);
    svg.addEventListener('pointercancel', up);
    const kd = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); startPour(); } };
    const ku = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stopPour(); } };
    const vis = () => { if (document.hidden) stopPour(); };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    document.addEventListener('visibilitychange', vis);
    newRound();
    raf = requestAnimationFrame(frame);
    return {
      stop() {
        stopped = true;
        cancelAnimationFrame(raf);
        o.snd.pourOff();
        window.removeEventListener('keydown', kd);
        window.removeEventListener('keyup', ku);
        document.removeEventListener('visibilitychange', vis);
        root.remove();
      }
    };
  }

  // ================================================================ EŞİNİ BUL
  // 12 kart, 6 çift. Aynı iki kartı aç. Ne kadar az hamle, o kadar çok altın.
  const FOOD_NAME = {
    makaron: 'Makaron', kebap: 'Kebap', cilek: 'Çilek', latte: 'Latte', baklava: 'Baklava', cay: 'Çay', smoothie: 'Smoothie',
    kirinti: 'Kırıntı', simit: 'Bayat simit', pizza: 'Çöp pizza', lahmacun: 'Lahmacun', kokorec: 'Kokoreç', muz: 'Muz kabuğu', ayran: 'Ayran'
  };
  const ESLE = {
    diva: { food: ['makaron', 'kebap', 'cilek', 'latte', 'baklava', 'cay', 'smoothie'], acc: ['tac', 'inci', 'fiyonk', 'kalp', 'cicek', 'fular'] },
    cirkin: { food: ['kirinti', 'simit', 'pizza', 'lahmacun', 'kokorec', 'muz', 'ayran'], acc: ['kasket', 'zincir', 'inek', 'parti', 'papyon', 'gunes'] }
  };
  const PAIRS = 6;
  function esle(o) {
    const kind = o.kind, L = o.esleLines || {};
    const root = document.createElement('div');
    root.className = 'mg';
    root.dataset.kind = kind;
    root.innerHTML = '<div class="cg-say"><svg class="cg-face" viewBox="-112 -440 224 200" aria-hidden="true">' + C.head(kind, { wear: o.wear, mouth: 'idle' }) + '</svg><p class="cg-text" aria-live="polite"></p></div>'
      + '<div class="mg-board" role="group" aria-label="Kartlar"></div>'
      + '<div class="cg-bar"><span class="cg-round mg-info" aria-live="polite"></span></div>';
    o.el.appendChild(root);
    const board = root.querySelector('.mg-board'), info = root.querySelector('.mg-info'), sayText = root.querySelector('.cg-text');

    // bu böceğe uygun 6 resim: 3 yiyecek, 3 aksesuar
    const P = ESLE[kind] || ESLE.diva;
    const chosen = shuffle(P.food.slice()).slice(0, 3).map((id) => ({ key: 'f-' + id, name: FOOD_NAME[id] || id, svg: C.foodIcon(id) }))
      .concat(shuffle(P.acc.slice()).slice(0, 3).map((id) => ({ key: 'a-' + id, name: (C.ACC[id] && C.ACC[id].name) || id, svg: C.accIcon(id) })));
    const deck = shuffle(chosen.concat(chosen).map((c) => ({ key: c.key, name: c.name, svg: c.svg, open: false, done: false, el: null })));
    const back = '<svg viewBox="0 0 64 64" aria-hidden="true">' + C.heart(32, 34, 14, '#fff', 'rgba(61,34,20,.25)') + '</svg>';

    let first = -1, lock = false, moves = 0, pairs = 0, stopped = false;
    const timers = [];
    const later = (fn, ms) => { timers.push(setTimeout(() => { if (!stopped) fn(); }, ms)); };
    const say = (t) => { if (t) sayText.textContent = t; };
    const label = (i) => { const c = deck[i]; return 'Kart ' + (i + 1) + (c.open || c.done ? ': ' + c.name + (c.done ? ', eşleşti' : '') : ', kapalı'); };
    function setOpen(i, on) {
      const c = deck[i];
      c.open = on;
      c.el.classList.toggle('open', on);
      c.el.setAttribute('aria-label', label(i));
    }
    function showInfo() { info.textContent = 'Hamle ' + moves + ' · Bulunan ' + pairs + '/' + PAIRS; }
    function flip(i) {
      const c = deck[i];
      if (stopped || lock || c.open || c.done) return;
      o.snd.pop();
      setOpen(i, true);
      if (first < 0) { first = i; return; }
      const ai = first, a = deck[ai];
      first = -1;
      moves++;
      if (a.key === c.key) {
        a.done = c.done = true;
        a.el.classList.add('done');
        c.el.classList.add('done');
        a.el.setAttribute('aria-label', label(ai));
        c.el.setAttribute('aria-label', label(i));
        pairs++;
        o.snd.coin();
        buzz(o, 25);
        if (pairs === PAIRS) finish();
        else if (Math.random() < 0.5) say(pick(L.eslesti));
      } else {
        lock = true;
        a.el.classList.add('miss');
        c.el.classList.add('miss');
        if (Math.random() < 0.35) say(pick(L.yanlis));
        later(() => {
          a.el.classList.remove('miss');
          c.el.classList.remove('miss');
          setOpen(ai, false);
          setOpen(i, false);
          lock = false;
        }, 850);
      }
      showInfo();
    }
    function finish() {
      lock = true;
      const coins = clamp(36 - (moves - PAIRS) * 2, 6, 36);
      const score = clamp(100 - (moves - PAIRS) * 6, 10, 100);
      say(pick(L.bitti));
      later(() => o.done({ coins, score }), 1300);
    }
    deck.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mcard';
      b.innerHTML = '<span class="mc-in"><span class="mc-f mc-back">' + back + '</span><span class="mc-f mc-face">' + c.svg + '</span></span>';
      b.addEventListener('click', () => flip(i));
      c.el = b;
      b.setAttribute('aria-label', label(i));
      board.appendChild(b);
    });
    // kartları kutuya sığdır: 3, 4 ya da 6 sütundan en büyük kartı vereni seç
    function fit() {
      const r = board.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const gap = 8, ratio = 1.18;
      let best = null;
      for (const cols of [3, 4, 6]) {
        const rows = (PAIRS * 2) / cols;
        const w = Math.min((r.width - gap * (cols - 1)) / cols, (r.height - gap * (rows - 1)) / rows / ratio);
        if (!best || w > best.w) best = { cols, w };
      }
      const w = Math.max(28, Math.floor(best.w));
      board.style.gridTemplateColumns = 'repeat(' + best.cols + ', ' + w + 'px)';
      board.style.setProperty('--cw', w + 'px');
    }
    const ro = new ResizeObserver(fit);
    ro.observe(board);
    fit();
    say(pick(L.basla));
    showInfo();
    return {
      stop() {
        stopped = true;
        timers.forEach(clearTimeout);
        ro.disconnect();
        root.remove();
      }
    };
  }

  window.OYUNLAR = { terlik, cay, esle };
})();
