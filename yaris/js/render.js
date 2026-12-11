/* Gazla! — 3B görünümlü yol çizimi (her oyuncunun ekranı için ayrı kamera). */
(() => {
  'use strict';
  const Y = window.Y;
  const { SEG, ROAD, RAIL, RAIL_H, TUN, clamp, lerp } = Y;

  const FOG_LEVELS = 32;
  const NEAR = 40;
  // palette slots
  const G1 = 0, G2 = 1, SH1 = 2, SH2 = 3, R1 = 4, R2 = 5, LINE = 6, RAILC = 7, RAILD = 8,
    W1C = 9, W2C = 10, WUP = 11, CEIL = 12, WALK = 13, LAMP = 14, CEIL2 = 15;

  class Renderer {
    constructor(track, art, lightKey) {
      this.track = track;
      this.art = art;
      this.L = Y.LIGHTS[lightKey];
      this.P = art.P;
      this.night = this.L.night;
      this.cap = 0;
      this.buildPalettes();
      this.skyCache = { key: '', grad: null };
    }

    alloc(n) {
      if (n <= this.cap) return;
      this.cap = n;
      const F = () => new Float32Array(n);
      this.X1 = F(); this.Y1 = F(); this.W1 = F(); this.S1 = F();
      this.X2 = F(); this.Y2 = F(); this.W2 = F(); this.S2 = F();
      this.Z1 = F(); this.FOG = new Uint8Array(n);
    }

    buildPalettes() {
      const P = this.P, L = this.L;
      const fog = Y.hex2rgb(L.fog);
      const tfog = [16, 14, 12];
      const pal = new Map();
      const B = Y.BIOMES;
      for (const [key, v] of this.track.palKeys) {
        const a = B[v.a], b = B[v.b];
        const mix = (k) => Y.mixRgb(Y.hex2rgb(a[k]), Y.hex2rgb(b[k]), v.t);
        const tunnel = v.b === 'tunel';
        const lit = (rgbArr, k = 1) => {
          if (tunnel) return rgbArr;
          const hex = '#' + rgbArr.map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
          return P.rgbOf(hex, k);
        };
        const base = [];
        base[G1] = lit(mix('g1'));
        base[G2] = lit(mix('g2'));
        const sh = mix('sh');
        base[SH1] = lit(sh);
        base[SH2] = lit(sh.map((x) => x * 0.94));
        base[R1] = lit(tunnel ? [82, 85, 89] : [96, 100, 105]);
        base[R2] = lit(tunnel ? [78, 81, 85] : [91, 95, 100]);
        base[LINE] = lit([240, 240, 232], L.lineK);
        base[RAILC] = lit([190, 197, 204], L.reflK);
        base[RAILD] = lit([118, 125, 132], L.reflK);
        base[W1C] = [214, 209, 192];
        base[W2C] = [204, 198, 180];
        base[WUP] = [120, 120, 116];
        base[CEIL] = [70, 70, 68];
        base[CEIL2] = [62, 62, 60];
        base[WALK] = [150, 150, 144];
        base[LAMP] = [255, 214, 140];
        const levels = [];
        for (let f = 0; f < FOG_LEVELS; f++) {
          const t = f / (FOG_LEVELS - 1);
          const ft = tunnel ? t * 0.85 : t * L.fogMax;
          const fc = tunnel ? tfog : fog;
          levels.push(base.map((c, i) => {
            const k = i === LAMP ? ft * 0.6 : ft;
            return Y.rgb(c[0] + (fc[0] - c[0]) * k, c[1] + (fc[1] - c[1]) * k, c[2] + (fc[2] - c[2]) * k);
          }));
        }
        pal.set(key, levels);
      }
      this.pal = pal;
      this.fogRgb = fog;
      this.fogStr = Y.rgb(fog[0], fog[1], fog[2]);
    }

    // vp: {w, h, f, hy, N}; cam: {x, y, z, sky}
    render(g, vp, cam, world) {
      const segs = this.track.segs;
      const base = Math.floor(cam.z / SEG);
      const N = Math.min(vp.N, segs.length - base - 1);
      this.alloc(vp.N + 2);
      const { X1, Y1, W1, S1, X2, Y2, W2, S2, Z1, FOG } = this;
      const f = vp.f, hy = vp.hy, cx = vp.w / 2;
      const pct = (cam.z - base * SEG) / SEG;
      let x = 0, dx = -segs[base].curve * pct;
      const fogStart = this.L.fogStart;
      for (let n = 0; n < N; n++) {
        const s = segs[base + n];
        const z1 = (base + n) * SEG - cam.z;
        const z2 = z1 + SEG;
        const sc1 = f / Math.max(z1, NEAR), sc2 = f / Math.max(z2, NEAR);
        X1[n] = cx + (x - cam.x) * sc1;
        Y1[n] = hy - (s.y1 - cam.y) * sc1;
        W1[n] = ROAD * sc1;
        S1[n] = sc1;
        X2[n] = cx + (x + dx - cam.x) * sc2;
        Y2[n] = hy - (s.y2 - cam.y) * sc2;
        W2[n] = ROAD * sc2;
        S2[n] = sc2;
        Z1[n] = z1;
        const fr = n / vp.N;
        const fogT = fr <= fogStart ? 0 : Math.pow((fr - fogStart) / (1 - fogStart), 1.25);
        FOG[n] = Math.min(FOG_LEVELS - 1, Math.round(fogT * (FOG_LEVELS - 1)));
        x += dx;
        dx += s.curve;
      }
      this.base = base;
      this.N = N;
      this.vp = vp;

      this.drawSky(g, vp, cam, segs[base]);

      const tags = [];
      const lights = this.night > 0.3;
      for (let n = N - 1; n >= 0; n--) {
        const s = segs[base + n];
        if (Z1[n] + SEG <= NEAR) continue;
        const pal = this.pal.get(s.pal)[FOG[n]];
        if (s.tunnel) this.drawTunnelSeg(g, n, s, pal, vp);
        else this.drawSeg(g, n, s, pal, vp);
        if (s.portal) this.drawPortal(g, n, s, vp);
        if (s.sprites) this.drawSprites(g, n, s, vp);
        if (s.cars) this.drawCars(g, n, s, vp, world, tags, lights);
      }
      return tags;
    }

    skyGradient(g, vp) {
      const key = vp.h + '|' + Math.round(vp.hy) + '|' + vp.w;
      if (this.skyCache.key === key && this.skyCache.g === g) return this.skyCache.grad;
      const gr = g.createLinearGradient(0, 0, 0, Math.max(10, vp.hy));
      for (const [o, c] of this.L.sky) gr.addColorStop(o, c);
      this.skyCache = { key, grad: gr, g };
      return gr;
    }

    drawSky(g, vp, cam, seg) {
      const { w, h, hy, f } = vp;
      g.fillStyle = this.skyGradient(g, vp);
      g.fillRect(0, 0, w, Math.max(0, hy + 2));
      g.fillStyle = this.fogStr;
      g.fillRect(0, hy, w, h - hy);
      const bg = this.art.bg;
      // clouds / stars
      const sky = bg.sky;
      this.tile(g, sky, vp, cam.sky * 0.08, hy - f * 0.55, f * 0.55, 1, 0);
      if (seg.tunnel) return;
      const A = bg[seg.bgA], B = bg[seg.bgB];
      const t = seg.bgT;
      const lift = clamp((cam.y - seg.y1 - vp.camH) * 0, -50, 50);
      for (const [layer, spd, hk] of [['far', 0.25, 0.42], ['near', 0.5, 0.34]]) {
        const lh = f * hk * (layer === 'far' && (seg.bgA === 'dag' || seg.bgB === 'dag') ? 1.25 : 1);
        if (t < 1 && A) this.tile(g, A[layer], vp, cam.sky * spd, hy - lh + f * 0.02 + lift, lh, 1, 0);
        if (t > 0 && B) this.tile(g, B[layer], vp, cam.sky * spd, hy - lh + f * 0.02 + lift, lh, t, 0);
      }
    }

    tile(g, img, vp, offset, y, lh, alpha) {
      if (!img || alpha <= 0.01) return;
      const s = lh / img.height;
      const lw = img.width * s;
      let x0 = -(((offset * vp.f) % lw) + lw) % lw;
      g.globalAlpha = alpha;
      for (let x = x0; x < vp.w; x += lw) g.drawImage(img, x, y, lw + 1, lh);
      g.globalAlpha = 1;
    }

    quad(g, x1, y1, x2, y2, x3, y3, x4, y4) {
      g.beginPath();
      g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.lineTo(x4, y4);
      g.closePath();
      g.fill();
    }

    drawSeg(g, n, s, pal, vp) {
      const { X1, Y1, W1, S1, X2, Y2, W2, S2 } = this;
      const x1 = X1[n], y1 = Y1[n], w1 = W1[n], x2 = X2[n], y2 = Y2[n], w2 = W2[n];
      if (y2 >= y1 || y2 > vp.h || y1 < -10) return; // facing away, or off-screen
      const alt = (s.i >> 3) & 1;
      const alt2 = (s.i >> 2) & 1;
      g.fillStyle = alt ? pal[G2] : pal[G1];
      g.fillRect(0, y2, vp.w, y1 - y2 + 1);
      const ra = RAIL + 0.05;
      g.fillStyle = alt2 ? pal[SH1] : pal[SH2];
      this.quad(g, x1 - w1 * ra, y1, x1 + w1 * ra, y1, x2 + w2 * ra, y2, x2 - w2 * ra, y2);
      g.fillStyle = alt ? pal[R1] : pal[R2];
      this.quad(g, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2);
      if (w1 > 3) {
        g.fillStyle = pal[LINE];
        this.quad(g, x1 - w1 * 0.985, y1, x1 - w1 * 0.955, y1, x2 - w2 * 0.955, y2, x2 - w2 * 0.985, y2);
        this.quad(g, x1 + w1 * 0.955, y1, x1 + w1 * 0.985, y1, x2 + w2 * 0.985, y2, x2 + w2 * 0.955, y2);
        if (s.i % 16 < 7) {
          for (const L of [-1 / 3, 1 / 3]) {
            this.quad(g, x1 + w1 * (L - 0.014), y1, x1 + w1 * (L + 0.014), y1, x2 + w2 * (L + 0.014), y2, x2 + w2 * (L - 0.014), y2);
          }
        }
        if (s.mark) this.drawChecker(g, x1, y1, w1, x2, y2, w2);
      }
      // guardrails
      const t1 = RAIL_H * S1[n], t2 = RAIL_H * S2[n];
      if (t1 > 0.6) {
        for (const sd of [-1, 1]) {
          const rx1 = x1 + sd * w1 * RAIL, rx2 = x2 + sd * w2 * RAIL;
          g.fillStyle = pal[RAILC];
          this.quad(g, rx1, y1 - t1, rx2, y2 - t2, rx2, y2 - t2 * 0.45, rx1, y1 - t1 * 0.45);
          g.fillStyle = pal[RAILD];
          this.quad(g, rx1, y1 - t1 * 0.72, rx2, y2 - t2 * 0.72, rx2, y2 - t2 * 0.62, rx1, y1 - t1 * 0.62);
          if ((s.i & 3) === 0) {
            const pw = Math.max(1, 70 * S1[n]);
            g.fillRect(rx1 - pw / 2, y1 - t1 * 0.45, pw, t1 * 0.45);
          }
        }
      }
    }

    drawChecker(g, x1, y1, w1, x2, y2, w2) {
      const cols = 12;
      for (let r = 0; r < 2; r++) {
        const ya = lerp(y1, y2, r / 2), yb = lerp(y1, y2, (r + 1) / 2);
        const xa = lerp(x1, x2, r / 2), xb = lerp(x1, x2, (r + 1) / 2);
        const wa = lerp(w1, w2, r / 2), wb = lerp(w1, w2, (r + 1) / 2);
        for (let c = 0; c < cols; c++) {
          g.fillStyle = (c + r) % 2 ? '#111' : '#f4f4f4';
          const u0 = -1 + (2 * c) / cols, u1 = -1 + (2 * (c + 1)) / cols;
          this.quad(g, xa + wa * u0, ya, xa + wa * u1, ya, xb + wb * u1, yb, xb + wb * u0, yb);
        }
      }
    }

    drawTunnelSeg(g, n, s, pal, vp) {
      const { X1, Y1, W1, S1, X2, Y2, W2, S2 } = this;
      const x1 = X1[n], y1 = Y1[n], w1 = W1[n], s1 = S1[n];
      const x2 = X2[n], y2 = Y2[n], w2 = W2[n], s2 = S2[n];
      const px1 = (u) => x1 + u * w1, px2 = (u) => x2 + u * w2;
      const py1 = (h) => y1 - h * s1, py2 = (h) => y2 - h * s2;
      const { wall, wallH, ceil, inner } = TUN;
      const alt = (s.i >> 2) & 1;
      // ceiling
      g.fillStyle = alt ? pal[CEIL] : pal[CEIL2];
      this.quad(g, px1(-inner), py1(ceil), px1(inner), py1(ceil), px2(inner), py2(ceil), px2(-inner), py2(ceil));
      // upper chamfers
      g.fillStyle = pal[WUP];
      this.quad(g, px1(-wall), py1(wallH), px1(-inner), py1(ceil), px2(-inner), py2(ceil), px2(-wall), py2(wallH));
      this.quad(g, px1(inner), py1(ceil), px1(wall), py1(wallH), px2(wall), py2(wallH), px2(inner), py2(ceil));
      // walls: tiled lower part, darker upper strip
      const tile = 1050;
      g.fillStyle = alt ? pal[W1C] : pal[W2C];
      this.quad(g, px1(-wall), py1(0), px1(-wall), py1(tile), px2(-wall), py2(tile), px2(-wall), py2(0));
      this.quad(g, px1(wall), py1(0), px1(wall), py1(tile), px2(wall), py2(tile), px2(wall), py2(0));
      g.fillStyle = pal[WUP];
      this.quad(g, px1(-wall), py1(tile), px1(-wall), py1(wallH), px2(-wall), py2(wallH), px2(-wall), py2(tile));
      this.quad(g, px1(wall), py1(tile), px1(wall), py1(wallH), px2(wall), py2(wallH), px2(wall), py2(tile));
      if (y2 < y1) {
        // walkways
        g.fillStyle = pal[WALK];
        this.quad(g, px1(-wall), py1(140), px1(-1.05), py1(140), px2(-1.05), py2(140), px2(-wall), py2(140));
        this.quad(g, px1(1.05), py1(140), px1(wall), py1(140), px2(wall), py2(140), px2(1.05), py2(140));
        g.fillStyle = pal[WUP];
        this.quad(g, px1(-1.05), py1(140), px1(-1.05), py1(0), px2(-1.05), py2(0), px2(-1.05), py2(140));
        this.quad(g, px1(1.05), py1(140), px1(1.05), py1(0), px2(1.05), py2(0), px2(1.05), py2(140));
        // road
        g.fillStyle = alt ? pal[R1] : pal[R2];
        this.quad(g, px1(-1.05), y1, px1(1.05), y1, px2(1.05), y2, px2(-1.05), y2);
        if (w1 > 3) {
          g.fillStyle = pal[LINE];
          this.quad(g, px1(-0.985), y1, px1(-0.955), y1, px2(-0.955), y2, px2(-0.985), y2);
          this.quad(g, px1(0.955), y1, px1(0.985), y1, px2(0.985), y2, px2(0.955), y2);
          if (s.i % 16 < 7) {
            for (const L of [-1 / 3, 1 / 3]) this.quad(g, px1(L - 0.014), y1, px1(L + 0.014), y1, px2(L + 0.014), y2, px2(L - 0.014), y2);
          }
        }
      }
      // lamps on the upper chamfers
      if (s.i % 3 === 0) {
        g.fillStyle = pal[LAMP];
        const u0 = 0.28, u1 = 0.42;
        for (const sd of [-1, 1]) {
          const ax = (u) => lerp(sd * wall, sd * inner, u), ay = (u) => lerp(wallH, ceil, u);
          const xa1 = px1(ax(u0)), ya1 = py1(ay(u0)), xb1 = px1(ax(u1)), yb1 = py1(ay(u1));
          const xa2 = lerp(xa1, px2(ax(u0)), 0.55), ya2 = lerp(ya1, py2(ay(u0)), 0.55);
          const xb2 = lerp(xb1, px2(ax(u1)), 0.55), yb2 = lerp(yb1, py2(ay(u1)), 0.55);
          this.quad(g, xa1, ya1, xb1, yb1, xb2, yb2, xa2, ya2);
        }
      }
    }

    drawPortal(g, n, s, vp) {
      const { X1, Y1, W1, S1 } = this;
      const x1 = X1[n], y1 = Y1[n], w1 = W1[n], s1 = S1[n];
      const px = (u) => x1 + u * w1, py = (h) => y1 - h * s1;
      const { wall, wallH, ceil, inner } = TUN;
      const P = this.P;
      const opening = (k, path) => {
        path.moveTo(px(-wall * k), py(-200));
        path.lineTo(px(-wall * k), py(wallH * k));
        path.lineTo(px(-inner * k), py(ceil * k + (k - 1) * 600));
        path.lineTo(px(inner * k), py(ceil * k + (k - 1) * 600));
        path.lineTo(px(wall * k), py(wallH * k));
        path.lineTo(px(wall * k), py(-200));
        path.closePath();
      };
      // mountain face
      g.beginPath();
      g.moveTo(px(-60), py(-3000));
      const ridge = [[-60, 2400], [-44, 3200], [-30, 4600], [-18, 6200], [-8, 7300], [0, 7700], [9, 7200], [20, 6000], [33, 4400], [46, 3100], [60, 2400]];
      for (const [u, h] of ridge) g.lineTo(px(u), py(h));
      g.lineTo(px(60), py(-3000));
      g.closePath();
      opening(1.22, g);
      const gr = g.createLinearGradient(0, py(7700), 0, py(0));
      gr.addColorStop(0, P.c('#eef2f7'));
      gr.addColorStop(0.18, P.c('#c9d4df'));
      gr.addColorStop(0.32, P.c('#56685c'));
      gr.addColorStop(1, P.c('#34433a'));
      g.fillStyle = gr;
      g.fill('evenodd');
      // concrete portal frame
      g.beginPath();
      opening(1.22, g);
      opening(1.0, g);
      g.fillStyle = P.c('#b8b3a6');
      g.fill('evenodd');
      g.fillStyle = P.c('#8f8a7e');
      g.fillRect(px(-wall * 1.6), py(ceil * 1.22 + 900), (px(wall * 1.6) - px(-wall * 1.6)), Math.max(1, 260 * s1));
    }

    drawSprites(g, n, s, vp) {
      const { X1, Y1, W1, S1, FOG } = this;
      const sc = S1[n];
      const fogA = 1 - Math.pow(FOG[n] / (FOG_LEVELS - 1), 1.6) * 0.9;
      for (const sp of s.sprites) {
        const im = this.art.img.get(sp.key);
        if (!im) continue;
        const w = im.ww * sc;
        if (w < 1.2 || w > vp.w * 8) continue;
        const h = w * im.aspect;
        const x = X1[n] + sp.o * W1[n] - w * im.ax;
        const yb = Y1[n] - sp.y * sc;
        if (x > vp.w || x + w < 0 || yb < 0 || yb - h > vp.h) continue;
        // big roadside things fade out as they pass the camera instead of turning into a blur
        g.globalAlpha = Math.abs(sp.o) > 1.4 && h > vp.h * 1.1 ? fogA * clamp((vp.h * 1.9 - h) / (vp.h * 0.8), 0, 1) : fogA;
        g.drawImage(im.c, x, yb - h, w, h);
      }
      g.globalAlpha = 1;
    }

    drawCars(g, n, s, vp, world, tags, lights) {
      const { X1, Y1, W1, S1, X2, Y2, W2, S2, FOG } = this;
      const fogA = 1 - Math.pow(FOG[n] / (FOG_LEVELS - 1), 1.6) * 0.85;
      const z0 = s.i * SEG;
      const list = s.cars;
      if (list.length > 1) list.sort((a, b) => b.rz - a.rz);
      for (const car of list) {
        const t = clamp((car.rz - z0) / SEG, 0, 1);
        const sc = lerp(S1[n], S2[n], t);
        const v = this.art.veh.get(car.skin);
        if (!v) continue;
        const w = v.ww * sc;
        if (w < 1) continue;
        const h = w * v.aspect;
        const cx = lerp(X1[n], X2[n], t) + car.x * lerp(W1[n], W2[n], t);
        let cy = lerp(Y1[n], Y2[n], t);
        if (cy < 0 || cx + w < 0 || cx - w > vp.w) continue;
        cy += car.bounce ? car.bounce * sc * 60 : 0;
        const frame = v.frames.length === 3 ? (car.steerVis < -0.25 ? 0 : car.steerVis > 0.25 ? 2 : 1) : 0;
        g.globalAlpha = fogA;
        const x = cx - w / 2, y = cy - h;
        g.drawImage(v.frames[frame], x, y, w, h);
        // lights
        const tail = v.t.tail;
        const braking = car.braking;
        if (lights || braking || car.blink) {
          g.globalCompositeOperation = 'lighter';
          const rad = w * (braking ? 0.2 : 0.13);
          for (let i = 0; i < tail.length; i++) {
            const lx = x + tail[i][0] * w, ly = y + tail[i][1] * h;
            if (lights || braking) this.glow(g, lx, ly, rad, braking ? 1 : 0.7, 255, 40, 30);
            if (car.blink && ((car.blink > 0) === (i === 1)) && (world.time * 3) % 1 < 0.5) this.glow(g, lx, ly, w * 0.14, 1, 255, 160, 20);
          }
          g.globalCompositeOperation = 'source-over';
        }
        if (car.nitroOn) this.flame(g, x + v.t.exh[0] * w, y + v.t.exh[1] * h, w, world.time);
        g.globalAlpha = 1;
        if (car.player && car !== vp.owner) tags.push({ car, x: cx, y: y, w, fog: FOG[n] });
        if (car === vp.owner) vp.ownerScreen = { x: cx, y: cy, w, h };
      }
    }

    glow(g, x, y, r, a, R, G, B) {
      if (r < 0.5) return;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${R},${G},${B},${0.9 * a})`);
      gr.addColorStop(0.3, `rgba(${R},${G},${B},${0.35 * a})`);
      gr.addColorStop(1, `rgba(${R},${G},${B},0)`);
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }

    flame(g, x, y, w, t) {
      const fl = 0.75 + Math.sin(t * 60) * 0.15 + Math.sin(t * 37) * 0.1;
      const r = w * 0.16 * fl;
      g.globalCompositeOperation = 'lighter';
      this.glow(g, x, y + r * 0.2, r * 1.6, 0.8, 255, 120, 30);
      this.glow(g, x, y + r * 0.1, r * 0.9, 1, 120, 180, 255);
      this.glow(g, x, y, r * 0.45, 1, 255, 255, 255);
      g.globalCompositeOperation = 'source-over';
    }
  }

  Y.Renderer = Renderer;
})();
