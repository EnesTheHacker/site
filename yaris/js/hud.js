/* Gazla! — ekran göstergeleri (sıra, süre, hız, nitro, ilerleme çubuğu) ve efektler (kıvılcım, duman, kar, far). */
(() => {
  'use strict';
  const Y = window.Y;
  const { clamp, lerp, FONT_D, FONT_T, SEG } = Y;

  const faces = {};
  // circular face badges with a team colour ring, cached per size
  Y.faceBadge = (id, size) => {
    const key = id + ':' + Math.round(size);
    if (faces[key]) return faces[key];
    const img = Y.IMG && Y.IMG['face-' + id];
    const ch = Y.CHARS[id];
    const s = Math.max(8, Math.round(size));
    const c = Y.canvas(s, s);
    const g = c.getContext('2d');
    const r = s / 2;
    g.fillStyle = ch.color;
    g.beginPath(); g.arc(r, r, r, 0, Y.TAU); g.fill();
    g.save();
    g.beginPath(); g.arc(r, r, r * 0.84, 0, Y.TAU); g.clip();
    const bg = g.createLinearGradient(0, 0, 0, s);
    bg.addColorStop(0, ch.color2); bg.addColorStop(1, '#0b0d12');
    g.fillStyle = bg; g.fillRect(0, 0, s, s);
    if (img) g.drawImage(img, 0, 0, s, s);
    g.restore();
    faces[key] = c;
    return c;
  };

  function text(g, str, x, y, size, opt = {}) {
    g.font = `${opt.w || 400} ${Math.round(size)}px ${opt.f || FONT_D}`;
    g.textAlign = opt.a || 'left';
    g.textBaseline = opt.b || 'alphabetic';
    if (opt.stroke) {
      g.lineJoin = 'round';
      g.lineWidth = opt.sw || size * 0.16;
      g.strokeStyle = opt.stroke;
      g.strokeText(str, x, y);
    }
    if (opt.shadow) {
      g.fillStyle = opt.shadow;
      g.fillText(str, x + size * 0.06, y + size * 0.08);
    }
    g.fillStyle = opt.c || '#fff';
    g.fillText(str, x, y);
  }
  Y.hudText = text;

  function pill(g, x, y, w, h, fill, stroke) {
    Y.rr(g, x, y, w, h, h / 2);
    g.fillStyle = fill; g.fill();
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = Math.max(1, h * 0.08); g.stroke(); }
  }

  // ---------- particles (screen space, per view) ----------
  Y.fx = {
    spark(view, x, y, dir, n = 3) {
      for (let i = 0; i < n; i++) {
        view.parts.push({ k: 's', x, y, vx: dir * (120 + Math.random() * 380) * view.u * 0.12, vy: -(80 + Math.random() * 260) * view.u * 0.12, life: 0.25 + Math.random() * 0.3, t: 0 });
      }
    },
    smoke(view, x, y, w, n = 6, col = '215,215,215') {
      for (let i = 0; i < n; i++) {
        view.parts.push({ k: 'm', x: x + (Math.random() - 0.5) * w * 0.8, y: y - Math.random() * view.u, vx: (Math.random() - 0.5) * view.u * 10, vy: -view.u * (6 + Math.random() * 10), r: view.u * (0.7 + Math.random() * 0.9), life: 0.45 + Math.random() * 0.45, t: 0, col });
      }
    },
    step(view, dt) {
      const ps = view.parts;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.t += dt;
        if (p.t >= p.life) { ps.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.k === 's') p.vy += view.u * 60 * dt;
        else { p.r += view.u * 6 * dt; p.vx *= 0.98; }
      }
      if (ps.length > 220) ps.splice(0, ps.length - 220);
    },
    draw(g, view) {
      for (const p of view.parts) {
        const a = 1 - p.t / p.life;
        if (p.k === 's') {
          g.strokeStyle = `rgba(255,${180 + (a * 70) | 0},90,${a})`;
          g.lineWidth = Math.max(1, view.u * 0.25);
          g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke();
        } else {
          g.fillStyle = `rgba(${p.col},${0.3 * a * a})`;
          g.beginPath(); g.arc(p.x, p.y, p.r, 0, Y.TAU); g.fill();
        }
      }
    },
  };

  // ---------- snow ----------
  Y.snow = {
    step(view, dt, amount, speed, steer) {
      const fl = view.flakes;
      const want = Math.round(amount * 140);
      while (fl.length < want) fl.push({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random() * 1.1 });
      if (fl.length > want) fl.length = want;
      for (const f of fl) {
        const dxp = (f.x - 0.5);
        f.y += dt * (0.12 + f.s * 0.18) * (1 + speed * 1.4) + dt * speed * 0.25 * (f.y - 0.35);
        f.x += dt * (dxp * speed * 1.6 - steer * 0.25 * speed + Math.sin(f.y * 9 + f.s * 7) * 0.03);
        if (f.y > 1.05 || f.x < -0.05 || f.x > 1.05) { f.x = 0.1 + Math.random() * 0.8; f.y = Math.random() * 0.4; f.s = 0.4 + Math.random() * 1.1; }
      }
    },
    draw(g, view, night) {
      const w = view.vp.w, h = view.vp.h;
      g.fillStyle = night ? 'rgba(220,230,255,0.75)' : 'rgba(255,255,255,0.85)';
      for (const f of view.flakes) {
        const r = f.s * view.u * 0.22 * (0.6 + f.y);
        g.fillRect(f.x * w - r, f.y * h - r, r * 2, r * 2);
      }
    },
  };

  // ---------- per-view HUD ----------
  Y.drawHUD = (g, view, R, opts) => {
    const p = view.owner, vp = view.vp, u = view.u, w = vp.w, h = vp.h;
    const T = R.track;
    const other = R.players[1 - p.i];
    const touch = view.touch;
    const pad = u * 2.2;
    const padL = pad + (view.insetL || 0), padR = pad + (view.insetR || 0);
    const px = view.px || 1;
    const F = (k, min) => Math.max(u * k, min * px); // font size with a minimum in CSS pixels
    const topY = pad + view.safeTop;

    // position
    const pos = p.place;
    const pcol = pos === 1 ? '#ffd23f' : '#ffffff';
    text(g, String(pos), padL, topY + u * 7.4, u * 8.4, { c: pcol, stroke: 'rgba(0,0,0,0.55)', sw: u * 0.9 });
    g.font = `400 ${Math.round(u * 8.4)}px ${FONT_D}`;
    const pw = g.measureText(String(pos)).width;
    text(g, '. / 2', padL + pw + u * 0.4, topY + u * 7.4, u * 3.4, { c: '#fff', stroke: 'rgba(0,0,0,0.55)', sw: u * 0.6 });
    // gap to the rival
    if (R.phase === 'race' && other) {
      const lead = p.place === 1;
      const gap = Math.abs(lead ? (p.z - other.z) / Math.max(other.v, 0.5 * Y.V) : (other.z - p.z) / Math.max(p.v, 0.5 * Y.V));
      const fb = Y.faceBadge(other.id, u * 4.4);
      const gy = topY + u * 9.6;
      g.drawImage(fb, padL, gy, u * 4.4, u * 4.4);
      const gs = (other.finished && !p.finished) ? 'bitirdi' : (lead ? '+' : '−') + Y.fmtSec(Math.min(gap, 99), 1) + ' sn';
      text(g, gs, padL + u * 5.3, gy + u * 3.2, u * 2.9, { f: FONT_T, w: 700, c: lead ? '#7dff9b' : '#ff8a8a', stroke: 'rgba(0,0,0,0.6)', sw: u * 0.5 });
    }

    // progress bar
    const startZ = T.startSeg * SEG;
    const span = T.finishZ - startZ;
    const bw = Math.min(w * (touch ? 0.36 : 0.42), u * 52);
    const bx = w / 2 - bw / 2, by = topY + u * 2.4;
    g.fillStyle = 'rgba(0,0,0,0.45)';
    Y.rr(g, bx - u * 0.6, by - u * 0.6, bw + u * 1.2, u * 1.6, u * 0.8); g.fill();
    for (const s of T.sections) {
      if (s.start <= T.startSeg || s.start >= T.finish || s.silent) continue;
      const fx = bx + bw * clamp((s.start * SEG - startZ) / span, 0, 1);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(fx - 1, by - u * 0.2, 2, u * 0.8);
    }
    const prog = (pl) => clamp((pl.z - startZ) / span, 0, 1);
    const gr = g.createLinearGradient(bx, 0, bx + bw, 0);
    gr.addColorStop(0, p.ch.color); gr.addColorStop(1, '#ffffff');
    g.fillStyle = gr;
    g.fillRect(bx, by, bw * prog(p), u * 0.4);
    text(g, 'DÜZCE', bx, by + u * 1.2 + F(1.9, 10), F(1.9, 10), { f: FONT_T, w: 700, c: 'rgba(255,255,255,0.85)', stroke: 'rgba(0,0,0,0.5)', sw: u * 0.35 });
    text(g, T.goal, bx + bw, by + u * 1.2 + F(1.9, 10), F(1.9, 10), { f: FONT_T, w: 700, c: 'rgba(255,255,255,0.85)', a: 'right', stroke: 'rgba(0,0,0,0.5)', sw: u * 0.35 });
    for (const pl of [other, p]) {
      if (!pl) continue;
      const me = pl === p;
      const sz = u * (me ? 4.2 : 3.4);
      const fx = bx + bw * prog(pl);
      g.drawImage(Y.faceBadge(pl.id, sz), fx - sz / 2, by + u * 0.2 - sz / 2, sz, sz);
    }

    // time and distance
    const tx = w - padR;
    const t = R.phase === 'race' ? (p.finished ? p.finishT : R.time) : 0;
    const tf = F(4.2, 18);
    text(g, Y.fmtTime(t), tx, topY + tf, tf, { a: 'right', c: '#fff', stroke: 'rgba(0,0,0,0.55)', sw: u * 0.6 });
    const km = Math.max(0, T.totalKm - T.kmAt(p.z / SEG));
    text(g, `${T.goal} ${km < 10 ? Y.fmtSec(km, 1) : Math.round(km)} km`, tx, topY + tf + F(2.3, 11) + u * 0.6, F(2.3, 11), { f: FONT_T, w: 700, a: 'right', c: 'rgba(255,255,255,0.9)', stroke: 'rgba(0,0,0,0.55)', sw: u * 0.45 });

    // speedometer
    const kmh = Math.round(p.v * Y.KMH);
    const sr = u * (touch ? 6.2 : 8.2);
    const scx = w - padR - sr;
    const scy = touch ? topY + tf + F(2.3, 11) + u * 2.2 + sr : h - pad - sr * 0.8 - view.safeBot;
    g.lineCap = 'round';
    g.lineWidth = u * 1.1;
    g.strokeStyle = 'rgba(0,0,0,0.45)';
    g.beginPath(); g.arc(scx, scy, sr, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
    const frac = clamp(kmh / 280, 0, 1);
    const boosting = p.nitroOn || p.boost > 0;
    g.strokeStyle = boosting ? '#5fd4ff' : kmh > 215 ? '#ff5a3c' : p.ch.color;
    g.beginPath(); g.arc(scx, scy, sr, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * frac)); g.stroke();
    text(g, String(kmh), scx, scy + u * 1.4, u * (touch ? 4.8 : 6.2), { a: 'center', c: '#fff', stroke: 'rgba(0,0,0,0.6)', sw: u * 0.7 });
    text(g, 'km/h', scx, scy + u * (touch ? 3.6 : 4.4), F(1.7, 9), { f: FONT_T, w: 700, a: 'center', c: 'rgba(255,255,255,0.8)' });
    // nitro bar (on touch screens the nitro button shows it)
    if (!touch) {
      const nw = sr * 2.2, nh = u * 1.5, nx = scx - nw / 2, ny = scy - sr - u * 3.6;
      g.fillStyle = 'rgba(0,0,0,0.5)';
      Y.rr(g, nx - 2, ny - 2, nw + 4, nh + 4, nh / 2); g.fill();
      const full = p.nitro > 0.98;
      const ng = g.createLinearGradient(nx, 0, nx + nw, 0);
      ng.addColorStop(0, '#2f7bff'); ng.addColorStop(1, full || p.nitroOn ? '#9ff3ff' : '#38c8ff');
      g.fillStyle = ng;
      Y.rr(g, nx, ny, Math.max(nh, nw * p.nitro), nh, nh / 2); g.fill();
      text(g, opts.nitroKey ? `NİTRO · ${opts.nitroKey}` : 'NİTRO', nx, ny - u * 0.6, F(1.6, 10), { f: FONT_T, w: 700, c: full ? '#9ff3ff' : 'rgba(255,255,255,0.85)', stroke: 'rgba(0,0,0,0.5)', sw: u * 0.3 });
    }

    // rival right behind you: little badge at the bottom edge
    if (other && R.phase === 'race' && !p.finished) {
      const d = p.z - other.z;
      if (d > 300 && d < 4500) {
        const sz = u * 4;
        const side = clamp((other.x - p.x) * 1.4, -1, 1);
        const bx2 = w / 2 + side * w * 0.3 - sz / 2;
        const by2 = h - sz - u * 1.2 - (touch ? view.ctrlH : 0) - view.safeBot;
        g.globalAlpha = clamp(1.4 - d / 4500, 0.3, 1);
        g.drawImage(Y.faceBadge(other.id, sz), bx2, by2, sz, sz);
        text(g, 'ARKANDA', bx2 + sz / 2, by2 - u * 0.5, F(1.5, 9), { f: FONT_T, w: 700, a: 'center', c: '#fff', stroke: 'rgba(0,0,0,0.6)', sw: u * 0.35 });
        g.globalAlpha = 1;
      }
    }

    // slipstream
    if (p.draft > 0.5 && !p.finished) {
      const a = clamp((p.draft - 0.5) * 2, 0, 1);
      g.globalAlpha = a;
      const os = vp.ownerScreen;
      text(g, 'ÇEKİŞTE', w / 2, os ? os.y - os.h - u * 1.4 : h * 0.6, F(2.6, 12), { a: 'center', c: '#9fe8ff', stroke: 'rgba(0,0,0,0.6)', sw: u * 0.5 });
      g.globalAlpha = 1;
    }

    // countdown lights
    if (R.phase === 'countdown' || (R.phase === 'race' && R.time < 1.1)) {
      const lw = u * 20, lh = u * 7.4, lx = w / 2 - lw / 2, ly = h * 0.22;
      const fade = R.phase === 'race' ? clamp(1 - (R.time - 0.6) * 2, 0, 1) : 1;
      g.globalAlpha = fade;
      g.fillStyle = 'rgba(10,12,18,0.85)';
      Y.rr(g, lx, ly, lw, lh, u * 1.6); g.fill();
      const lit = R.phase === 'race' ? 4 : R.cd <= 1 ? 3 : R.cd <= 2 ? 2 : R.cd <= 3 ? 1 : 0;
      for (let k = 0; k < 3; k++) {
        const cx = lx + lw * (0.2 + k * 0.3), cy = ly + lh / 2;
        const on = lit === 4 || k < lit;
        g.fillStyle = on ? (lit === 4 ? '#36ff6b' : '#ff2f2f') : '#2b2f37';
        g.beginPath(); g.arc(cx, cy, u * 2.4, 0, Y.TAU); g.fill();
        if (on) {
          g.globalCompositeOperation = 'lighter';
          const gg = g.createRadialGradient(cx, cy, 0, cx, cy, u * 5);
          gg.addColorStop(0, lit === 4 ? 'rgba(60,255,110,0.6)' : 'rgba(255,50,50,0.6)');
          gg.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gg; g.fillRect(cx - u * 5, cy - u * 5, u * 10, u * 10);
          g.globalCompositeOperation = 'source-over';
        }
      }
      if (R.phase === 'countdown') {
        const n = Math.ceil(R.cd);
        if (n <= 3) text(g, String(n), w / 2, ly + lh + u * 10, u * 10, { a: 'center', c: '#fff', stroke: 'rgba(0,0,0,0.6)', sw: u * 1.1 });
        const os = vp.ownerScreen;
        const hyHint = os ? os.y - os.h - u * 2.2 : h * 0.6;
        text(g, opts.startHint, w / 2, hyHint, Math.min(F(2.6, 12), w * 0.94 / Math.max(10, opts.startHint.length) * 1.8), { f: FONT_T, w: 700, a: 'center', c: '#ffe27a', stroke: 'rgba(0,0,0,0.75)', sw: u * 0.5 });
      } else {
        text(g, 'GAZLA!', w / 2, ly + lh + u * 10, u * 10, { a: 'center', c: '#5dff8a', stroke: 'rgba(0,0,0,0.6)', sw: u * 1.1 });
      }
      g.globalAlpha = 1;
    }

    // section banner (green road sign)
    const bn = view.banner;
    if (bn) {
      const age = bn.t;
      const a = clamp(Math.min(age * 4, (bn.dur - age) * 3), 0, 1);
      if (a > 0) {
        const bwid = Math.min(w * 0.8, u * 46), bh = u * 8.4;
        const bxx = w / 2 - bwid / 2, byy = topY + u * 7 - (1 - a) * u * 4;
        g.globalAlpha = a;
        Y.rr(g, bxx, byy, bwid, bh, u * 1.2);
        g.fillStyle = '#ffffff'; g.fill();
        Y.rr(g, bxx + u * 0.5, byy + u * 0.5, bwid - u, bh - u, u * 0.9);
        g.fillStyle = bn.col || '#0b6b3a'; g.fill();
        text(g, bn.title, w / 2, byy + u * 4.4, u * 3.4, { a: 'center', c: '#fff' });
        text(g, bn.sub, w / 2, byy + u * 6.9, F(1.9, 10), { f: FONT_T, w: 700, a: 'center', c: 'rgba(255,255,255,0.9)' });
        g.globalAlpha = 1;
      }
    }

    // pop-up messages
    let my = h * 0.36;
    for (let k = view.msgs.length - 1; k >= 0; k--) {
      const m = view.msgs[k];
      const a = clamp(Math.min(m.t * 6, (m.dur - m.t) * 3), 0, 1);
      const pop = 1 + Math.max(0, 0.35 - m.t) * 1.6;
      const size = u * (m.size || 5) * pop;
      g.globalAlpha = a;
      text(g, m.text, w / 2, my, size, { a: 'center', c: m.col || '#ffe14a', stroke: 'rgba(0,0,0,0.7)', sw: size * 0.14 });
      if (m.sub) text(g, m.sub, w / 2, my + u * 3.4, F(2.4, 11), { f: FONT_T, w: 700, a: 'center', c: '#fff', stroke: 'rgba(0,0,0,0.65)', sw: u * 0.5 });
      g.globalAlpha = 1;
      my -= u * (m.sub ? 10 : 7.5);
      if (my < h * 0.16) break;
    }

    // finished
    if (p.finished) {
      const won = p.place === 1;
      const a = clamp((R.time - p.finishT) * 3, 0, 1);
      g.globalAlpha = a;
      text(g, won ? 'KAZANDIN!' : '2.', w / 2, h * 0.5, u * (won ? 9 : 12), { a: 'center', c: won ? '#ffd23f' : '#ffffff', stroke: 'rgba(0,0,0,0.7)', sw: u * 1.2 });
      text(g, Y.fmtTime(p.finishT), w / 2, h * 0.5 + u * 6, u * 4, { a: 'center', c: '#fff', stroke: 'rgba(0,0,0,0.7)', sw: u * 0.6 });
      g.globalAlpha = 1;
    }
  };

  // name tags above the other player's car
  Y.drawTags = (g, view, tags) => {
    const u = view.u;
    for (const tg of tags) {
      const s = clamp(tg.w / (u * 14), 0.6, 1.05);
      const fs = Math.max(u * 2.1 * s, 10 * (view.px || 1));
      const name = tg.car.ch.upper;
      g.font = `400 ${Math.round(fs)}px ${FONT_D}`;
      const tw = g.measureText(name).width;
      const fb = u * 3.4 * s;
      const pw = tw + fb + u * 1.8 * s;
      const ph = fb + u * 0.6 * s;
      const vw = view.vp.w;
      const x = clamp(tg.x - pw / 2, u, Math.max(u, vw - pw - u)), y = tg.y - ph - u * 1.2 * s;
      const a = clamp(1.1 - tg.fog / 30, 0.35, 1);
      g.globalAlpha = a;
      pill(g, x, y, pw, ph, 'rgba(8,10,16,0.72)', tg.car.ch.color);
      g.drawImage(Y.faceBadge(tg.car.id, fb), x + u * 0.3 * s, y + u * 0.3 * s, fb, fb);
      text(g, name, x + fb + u * 0.9 * s, y + ph / 2 + fs * 0.36, fs, { c: '#fff' });
      g.beginPath();
      g.moveTo(tg.x - u * 0.7 * s, y + ph); g.lineTo(tg.x + u * 0.7 * s, y + ph); g.lineTo(tg.x, y + ph + u * 0.9 * s); g.closePath();
      g.fillStyle = tg.car.ch.color; g.fill();
      g.globalAlpha = 1;
    }
  };

  // speed lines for nitro
  Y.drawSpeedLines = (g, view, amount, time) => {
    if (amount <= 0.02) return;
    const vp = view.vp, cx = vp.w / 2, cy = vp.hy;
    g.strokeStyle = `rgba(200,240,255,${0.35 * amount})`;
    g.lineWidth = Math.max(1, view.u * 0.25);
    const n = 26;
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Y.TAU + Math.sin(i * 12.9898) * 0.2;
      const ph = ((time * 2.4 + (i * 0.37) % 1) % 1);
      const r0 = lerp(vp.w * 0.25, vp.w * 0.75, ph), r1 = r0 + vp.w * 0.18 * (0.5 + ph);
      const ca = Math.cos(a), sa = Math.sin(a);
      if (sa > 0.4 && Math.abs(ca) < 0.65) continue; // keep the car clear
      g.moveTo(cx + ca * r0, cy + sa * r0 * 0.6);
      g.lineTo(cx + ca * r1, cy + sa * r1 * 0.6);
    }
    g.stroke();
  };

  // headlights at night
  Y.drawHeadlights = (g, view, night) => {
    const o = view.vp.ownerScreen;
    if (!o || night < 0.3) return;
    const x = o.x, y = o.y - o.h * 0.75;
    g.globalCompositeOperation = 'lighter';
    g.save();
    g.translate(x, y - o.w * 0.75);
    g.scale(1.9, 0.6);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, o.w * 1.25);
    gr.addColorStop(0, `rgba(255,236,190,${0.26 * night})`);
    gr.addColorStop(0.5, `rgba(255,230,180,${0.1 * night})`);
    gr.addColorStop(1, 'rgba(255,230,180,0)');
    g.fillStyle = gr;
    g.fillRect(-o.w * 1.25, -o.w * 1.25, o.w * 2.5, o.w * 2.5);
    g.restore();
    g.globalCompositeOperation = 'source-over';
  };
})();
