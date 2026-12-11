/* Gazla! — yarışın kuralları: araba fiziği, rakip yapay zekâsı, trafik, makas, çekiş, nitro, çarpışmalar. */
(() => {
  'use strict';
  const Y = window.Y;
  const { SEG, ROAD, RAIL, LANE_X, clamp } = Y;
  const V = Y.V;

  Y.CAM_BACK = 1250;
  const ACC = 2600, BRAKE = 9500, COAST = 1500, NITRO_ACC = 3400, CF = 0.3, STEER = 1.75;
  const CAR_LEN = 1500;

  // ---------- traffic vehicles ----------
  const TRAFFIC = [
    { type: 'sedan', w: 5, cruise: [0.43, 0.6], colors: ['#b8202a', '#2e6fd0', '#e7e7e4', '#25282b', '#8d9399', '#1f5e3a', '#c9b48a', '#6b1f2b'] },
    { type: 'hatch', w: 3, cruise: [0.42, 0.58], colors: ['#e2a516', '#d23a2a', '#3a8fd6', '#f1f1ee', '#3d4045'] },
    { type: 'van', w: 2, cruise: [0.4, 0.52], colors: ['#f2f2f0', '#dfe3e6', '#c7ccd1'] },
    { type: 'bus', w: 1, cruise: [0.4, 0.47], colors: ['#f4f4f2', '#f4f4f2', '#f4f4f2', '#f4f4f2'], stripes: ['#c8102e', '#0f5fbf', '#178a4a', '#e08a00'], companies: ['ÖZ BOLU TURİZM', 'ANKARA EKSPRES', 'KARADENİZ SEYAHAT', 'DÜZCE YILDIZI'] },
    { type: 'truck', w: 2, cruise: [0.32, 0.41], colors: ['#eef0f2', '#c9ced3', '#2f5fa5', '#b8202a', '#2a6b45'] },
  ];
  const TW = TRAFFIC.reduce((s, t) => s + t.w, 0);

  Y.trafficSkins = () => {
    const r = Y.rng(5150);
    const skins = new Map();
    for (const T of TRAFFIC) {
      T.skins = [];
      T.colors.forEach((c, i) => {
        const key = T.type + ':' + i;
        const s = { type: T.type, color: c, plate: Y.randomPlate(r) };
        if (T.stripes) { s.stripe = T.stripes[i % T.stripes.length]; s.company = T.companies[i % T.companies.length]; }
        skins.set(key, s);
        T.skins.push(key);
      });
    }
    return skins;
  };

  // ---------- race ----------
  Y.createRace = (o) => {
    const track = o.track;
    const R = {
      mode: o.mode, track, opts: o, time: 0, cd: 3.6, phase: 'countdown',
      players: [], traffic: [], events: [], finishOrder: [], over: false, overT: 0,
      diff: Y.DIFF[o.diff || 'normal'], rnd: Y.rng((Date.now() & 0xffff) + 1),
      lastPlaceEv: -9,
    };
    const startZ = o.startZ !== undefined ? o.startZ : track.startSeg * SEG - 900;
    o.ids.forEach((id, i) => {
      const ch = Y.CHARS[id], car = Y.CARS[ch.car];
      const human = !!o.humans[i];
      R.players.push({
        i, id, ch, car, human, ai: !human, skin: ch.car, player: true,
        z: startZ, prevZ: startZ, x: i === 0 ? -0.4 : 0.4, v: 0, vx: 0, steer: 0, steerVis: 0,
        nitro: 0.3, nitroOn: false, boost: 0, stall: 0, early: false, startJudged: false, rev: 0,
        draft: 0, hitCd: 0, scrape: 0, rumble: 0, bounce: 0, braking: false, blink: 0,
        hw: car.skin.type === 'alfa' ? 0.163 : 0.16, len: CAR_LEN,
        in: { steer: 0, gas: false, brake: false, nitro: false, horn: false },
        finished: false, finishT: 0, place: i + 1, estT: 0,
        stats: { top: 0, makas: 0, crash: 0, maxCombo: 0, nitro: 0, scrape: 0 },
        lastMakas: -9, combo: 0, secIdx: 0, nearEnd: false,
        aiLane: i === 0 ? 0 : 2, aiT: 0, aiCost: 0, aiNitro: false, blind: 0, vmaxMul: 1, stuck: 0,
        aiPerfect: false, autopilot: false,
      });
    });
    for (const p of R.players) {
      if (p.ai) p.aiPerfect = R.rnd() < (o.mode === 'demo' ? 0.5 : R.diff.start);
      if (o.rolling) {
        p.v = 0.72 * V * p.car.vmax;
        p.startJudged = true;
        p.secIdx = Math.max(0, track.sections.findIndex((s, k) => k + 1 >= track.sections.length || track.sections[k + 1].start * SEG > startZ));
        p.aiLane = R.rnd() < 0.5 ? 0 : 2;
      }
    }
    if (o.rolling) { R.cd = 0; }
    // traffic
    const n = o.mode === '2p' ? 17 : 13;
    for (let k = 0; k < n; k++) {
      const t = { active: false, hitAt: [-9, -9], blink: 0, blinkT: 0, laneT: 2 + R.rnd() * 4, z: 0, prevZ: 0, yieldT: 0 };
      R.traffic.push(t);
      spawn(R, t, startZ + 7000, startZ + 76000);
    }
    return R;
  };

  function pickType(R) {
    let k = R.rnd() * TW;
    for (const T of TRAFFIC) { k -= T.w; if (k <= 0) return T; }
    return TRAFFIC[0];
  }

  function laneClear(R, t, lane, z, room) {
    const lx = LANE_X[lane];
    for (const o of R.traffic) {
      if (o === t || !o.active) continue;
      if (Math.abs(o.x - lx) < 0.45 || o.lane === lane || o.toLane === lane) {
        if (Math.abs(o.z - z) < room + (o.len + (t.len || 1500)) / 2) return false;
      }
    }
    return true;
  }

  function spawn(R, t, zMin, zMax) {
    const T = R.track;
    const limit = T.finishZ + 3000;
    for (let a = 0; a < 10; a++) {
      const z = zMin + R.rnd() * (zMax - zMin);
      if (z > limit) break;
      const type = pickType(R);
      const heavy = type.type === 'truck' || type.type === 'bus';
      const lane = heavy ? (R.rnd() < 0.75 ? 2 : 1) : R.rnd() < 0.3 ? 0 : R.rnd() < 0.55 ? 1 : 2;
      const len = heavy ? (type.type === 'truck' ? 5200 : 4300) : type.type === 'van' ? 1650 : 1450;
      t.len = len;
      if (!laneClear(R, t, lane, z, heavy ? 4200 : 3000)) continue;
      const skin = type.skins[Math.floor(R.rnd() * type.skins.length)];
      Object.assign(t, {
        active: true, type: type.type, skin, lane, toLane: lane, x: LANE_X[lane] + (R.rnd() - 0.5) * 0.06,
        z, prevZ: z, cruise: V * (type.cruise[0] + R.rnd() * (type.cruise[1] - type.cruise[0])) * (lane === 0 ? 1.08 : 1),
        hw: (Y.VEH[type.type].ww / 2) / ROAD, len, blink: 0, blinkT: 0, braking: false, hitAt: [-9, -9], wob: 0, yieldT: 0,
      });
      t.v = t.cruise;
      return true;
    }
    t.active = false;
    t.z = -1e9;
    return false;
  }

  const ev = (R, type, p, extra) => R.events.push(Object.assign({ type, p }, extra || {}));
  const segAt = (T, z) => T.segs[clamp(Math.floor(z / SEG), 0, T.segs.length - 1)];

  const gripAt = (p, seg) => p.car.grip * (1 - 0.16 * seg.snow);

  // ---------- AI driver ----------
  function aiDrive(R, p, dt) {
    const T = R.track, inp = p.in, d = p.autopilot ? Y.DIFF.normal : R.diff;
    const other = R.players[1 - p.i];
    // rubber band
    if (p.autopilot) p.vmaxMul = 0.62;
    else if (R.mode === 'demo') p.vmaxMul = 0.97 + clamp((other.z - p.z) / V * 0.02, -0.04, 0.05);
    else {
      const gap = (other.z - p.z) / V; // seconds behind the human
      // the AI's pace is set against the human's car, so picking the faster car doesn't make it easy
      const norm = other.car.vmax / p.car.vmax;
      p.vmaxMul = d.base * norm + (gap > 0 ? Math.min(d.up, gap * 0.022) : Math.max(-d.down, gap * 0.028));
    }
    if (R.phase === 'countdown') {
      inp.gas = R.cd < 2.2; inp.nitro = false; inp.steer = 0;
      return;
    }
    p.blind = Math.max(0, p.blind - dt);
    p.aiT -= dt;
    const look = 3200 + p.v * 0.8;
    if (p.aiT <= 0) {
      const wait = d.reaction * (0.7 + R.rnd() * 0.6);
      p.aiT = wait;
      // now and then the AI doesn't look ahead for a moment (mistake rate is per second)
      if (!p.autopilot && R.mode !== 'demo' && R.rnd() < d.mistake * wait) p.blind = 0.8 + R.rnd() * 0.8;
      const costs = [0, 0, 0];
      for (let li = 0; li < 3; li++) {
        const lx = LANE_X[li];
        let c = Math.abs(lx - p.x) * 0.35 + (li === 1 ? 0 : 0.05);
        for (const t of R.traffic) {
          if (!t.active) continue;
          const half = (t.len + p.len) / 2;
          const gz = t.z - p.z - half; // bumper to bumper (trucks and buses are long)
          if (gz < -2 * half - 200 || gz > (p.blind > 0 ? 1600 : look)) continue;
          if (Math.abs(t.x - lx) < 0.44 || t.toLane === li) {
            if (gz < 700) { c += 10; continue; } // alongside or right on its bumper
            const ttc = gz / Math.max(600, p.v - t.v); // seconds until we reach it
            c += ttc < 0.85 ? 3 + 6 * (1 - ttc / 0.85) : 1 + 2 * Math.max(0, 1 - (ttc - 0.85) / 1.8);
          }
        }
        const odz = other.z - p.z;
        if (odz > -1600 && odz < 2600 && Math.abs(other.x - lx) < 0.4) c += 3;
        costs[li] = c;
      }
      let best = p.aiLane;
      for (let li = 0; li < 3; li++) if (costs[li] < costs[best] - 0.6) best = li;
      if (Math.abs(best - p.aiLane) === 2 && costs[1] >= 8) best = p.aiLane;
      p.aiLane = best;
      p.aiCost = costs[best];
    }
    const seg = segAt(T, p.z + 500);
    const sp = p.v / V;
    const rate = STEER * p.car.steer * Math.min(1, 0.25 + sp * 1.1);
    const cf = seg.curve * sp * sp * CF / gripAt(p, seg);
    inp.steer = clamp((LANE_X[p.aiLane] - p.x) * 4.5 + cf / rate, -1, 1);
    inp.gas = true; inp.brake = false;
    // obstacle right in front of us
    let near = Infinity, nearV = 0;
    for (const t of R.traffic) {
      if (!t.active) continue;
      const gz = t.z - p.z - (t.len + p.len) / 2;
      if (gz > -200 && gz < 6000 && Math.abs(t.x - p.x) < t.hw + p.hw + 0.06 && gz < near) { near = gz; nearV = t.v; }
    }
    const ttc = Math.max(0, near) / Math.max(1, p.v - nearV);
    if (p.v > nearV && p.blind <= 0 && ((p.aiCost >= 7 && (ttc < 1.1 || near < 1100)) || ttc < 0.42)) {
      inp.gas = false;
      inp.brake = ttc < 0.7 || near < 500;
    }
    // boxed in behind a car with the next lane taken: drop back a little, then go around
    if (p.aiCost >= 7 && near < 1600 && p.v < nearV + 500) p.stuck += dt;
    else p.stuck = Math.max(0, p.stuck - dt);
    if (p.stuck > 0.45) {
      inp.gas = false;
      inp.brake = true;
      if (p.stuck > 0.75) { p.stuck = 0; p.aiT = 0; }
    }
    // ease off before a curve that is too sharp at this speed
    const ahead = segAt(T, p.z + 2400);
    if (Math.abs(ahead.curve) * sp * sp * CF / gripAt(p, ahead) > rate * 0.93) inp.gas = false;
    // nitro
    if (p.autopilot) { inp.nitro = false; return; }
    if (R.time < 0.35) { inp.nitro = p.aiPerfect && R.time > 0.06; return; }
    let straight = true;
    for (let k = 0; k < 45; k += 5) if (Math.abs(segAt(T, p.z + k * SEG).curve) > 2.6) { straight = false; break; }
    const clear = near > 2800;
    if (!p.aiNitro && p.nitro > 0.18 && straight && clear && (other.z - p.z > -4000 || p.nitro > 0.75) && R.rnd() < d.nitro * dt * 7) p.aiNitro = true;
    if (p.aiNitro && (!clear || !straight || p.nitro < 0.04)) p.aiNitro = false;
    inp.nitro = p.aiNitro;
  }

  // ---------- car physics ----------
  function drive(R, p, dt) {
    const T = R.track, C = p.car, inp = p.in;
    const seg = segAt(T, p.z);
    // nitro
    const want = inp.nitro && p.nitro > 0.02 && !p.finished;
    if (want && !p.nitroOn && R.time > 0.4) { p.nitroOn = true; ev(R, 'nitro', p); }
    if (!want) p.nitroOn = false;
    if (p.nitroOn) {
      p.nitro = Math.max(0, p.nitro - 0.3 * dt);
      p.stats.nitro += dt;
      if (p.nitro <= 0) p.nitroOn = false;
    } else p.nitro = Math.min(1, p.nitro + 0.014 * C.nitro * dt);
    if (p.boost > 0) p.boost -= dt;
    const boosting = p.nitroOn || p.boost > 0;
    let vmax = V * C.vmax * p.vmaxMul * (1 + 0.05 * p.draft);
    if (boosting) vmax *= 1.22;
    const sp = p.v / V;
    // steering
    const target = clamp(inp.steer, -1, 1);
    const rate = Math.abs(target) < 0.01 ? 9 : 6.5;
    p.steer += clamp(target - p.steer, -rate * dt, rate * dt);
    const steerRate = STEER * C.steer * Math.min(1, 0.25 + sp * 1.1);
    const cf = seg.curve * sp * sp * CF / gripAt(p, seg);
    p.x += (p.steer * steerRate - cf + p.vx) * dt;
    p.vx *= Math.exp(-5 * dt);
    p.steerVis = p.steer + (p.v > 2000 ? -cf * 0.25 : 0);
    // throttle and brakes
    if (p.stall > 0) p.stall -= dt;
    const gas = inp.gas || boosting;
    let acc;
    if (inp.brake) acc = -BRAKE;
    else if (gas) {
      acc = ACC * C.accel * Math.max(0, 1 - Math.pow(p.v / vmax, 2));
      if (boosting) acc += NITRO_ACC * Math.max(0, 1 - p.v / vmax);
      if (p.stall > 0) acc *= 0.22;
    } else acc = -COAST;
    p.braking = !!inp.brake && p.v > 300;
    p.v += acc * dt;
    if (p.v > vmax) p.v = Math.max(vmax, p.v - 2800 * dt);
    // shoulders and guardrails (inside the tunnel the kerb is the limit)
    const lim = (seg.tunnel ? 1.05 : RAIL) - p.hw - 0.03;
    p.scrape = 0;
    if (p.x > lim || p.x < -lim) {
      const s = Math.sign(p.x);
      p.x = s * lim;
      if (p.vx * s > 0) p.vx = -p.vx * 0.3;
      if (p.v > 1500) { p.v -= 5600 * dt; p.scrape = 1; p.stats.scrape += dt; }
    }
    p.rumble = Math.abs(p.x) > 1.0 - p.hw * 0.3 ? 1 : 0;
    if (p.rumble) p.v -= 500 * dt * sp;
    p.v = Math.max(0, p.v);
    p.z += p.v * dt;
    if (p.v > p.stats.top) p.stats.top = p.v;
    p.bounce = p.rumble && p.v > 1000 ? (Math.random() - 0.5) * 1.6 : 0;
    if (p.hitCd > 0) p.hitCd -= dt;
  }

  // ---------- traffic ----------
  function stepTraffic(R, dt) {
    const T = R.track;
    let rear = Infinity, front = -Infinity;
    for (const p of R.players) { rear = Math.min(rear, p.z); front = Math.max(front, p.z); }
    for (const t of R.traffic) {
      t.prevZ = t.z;
      if (!t.active) continue;
      let lead = null, ld = Infinity;
      for (const o of R.traffic) {
        if (o === t || !o.active) continue;
        if (Math.abs(o.x - t.x) < 0.42) {
          const dz = o.z - t.z;
          if (dz > 0 && dz < ld) { ld = dz; lead = o; }
        }
      }
      for (const p of R.players) {
        if (Math.abs(p.x - t.x) < 0.38) {
          const dz = p.z - t.z;
          if (dz > 0 && dz < ld) { ld = dz; lead = p; }
        }
      }
      let target = t.cruise;
      // don't roll along side by side: the car on the left pulls ahead, the other one eases off
      for (const o of R.traffic) {
        if (o === t || !o.active) continue;
        const dl = Math.abs(o.x - t.x);
        if (dl > 0.45 && dl < 0.9 && Math.abs(o.z - t.z) < (o.len + t.len) / 2 + 900) {
          target += t.x < o.x ? 700 : -500;
          break;
        }
      }
      const gap = lead ? ld - (lead.len + t.len) / 2 : Infinity;
      if (gap < 4000) target = Math.min(target, lead.v + (gap - 1600) * 0.7);
      t.braking = target < t.v - 250;
      t.v += clamp(target - t.v, -4500 * dt, 900 * dt);
      if (t.v < 0) t.v = 0;
      // lane changes
      t.laneT -= dt;
      if (t.yieldT > 0) t.yieldT -= dt;
      if (t.laneT <= 0 && t.blinkT <= 0 && t.lane === t.toLane) {
        t.laneT = 2 + R.rnd() * 3;
        if ((gap < 6000 && lead && lead.v < t.cruise - 500) || t.yieldT > 0) {
          const heavy = t.type === 'truck' || t.type === 'bus';
          const opts = [t.lane - 1, t.lane + 1].filter((l) => l >= (heavy ? 1 : 0) && l <= 2);
          const free = opts.filter((l) => laneClear(R, t, l, t.z, 2600) && !R.players.some((p) => Math.abs(p.x - LANE_X[l]) < 0.45 && p.z < t.z + 1500 && p.z > t.z - 5200));
          if (free.length) {
            t.toLane = free[Math.floor(R.rnd() * free.length)];
            t.blinkT = t.yieldT > 0 ? 0.45 : 1.1;
            t.blink = Math.sign(t.toLane - t.lane);
            t.yieldT = 0;
          }
        }
      }
      if (t.blinkT > 0) {
        t.blinkT -= dt;
        if (t.blinkT <= 0) t.lane = t.toLane;
      }
      const tx = LANE_X[t.lane];
      const dx = tx - t.x;
      t.x += clamp(dx, -0.45 * dt, 0.45 * dt);
      if (t.blink && t.blinkT <= 0 && Math.abs(dx) < 0.02) t.blink = 0;
      if (t.wob > 0) t.wob = Math.max(0, t.wob - dt);
      t.steerVis = 0;
      t.z += t.v * dt;
      // recycle
      if (t.z < rear - 3200 || t.z > T.finishZ + 5000) {
        const zMin = front + 300 * SEG * 0.7;
        spawn(R, t, zMin, zMin + 18000);
      }
    }
  }

  // ---------- collisions, near misses, slipstream ----------
  function interact(R, dt) {
    const P = R.players;
    for (const p of P) {
      for (const t of R.traffic) {
        if (!t.active) continue;
        const dz = t.z - p.z;
        if (dz > 7000 || dz < -7000) continue;
        const ls = (p.len + t.len) / 2;
        const dx = t.x - p.x;
        const ws = p.hw + t.hw;
        if (Math.abs(dz) < ls * 0.9 && Math.abs(dx) < ws * 0.9) {
          if (dz > ls * 0.45) {
            if (p.hitCd <= 0) {
              const rel = Math.max(0, p.v - t.v);
              p.v = Math.max(t.v * 0.72, p.v - Math.max(2600, rel * 1.15));
              p.hitCd = 0.6;
              p.stats.crash++;
              t.hitAt[p.i] = R.time;
              t.v += rel * 0.08;
              t.wob = 0.6;
              p.combo = 0;
              ev(R, 'crash', p, { t });
            }
            p.z = Math.min(p.z, t.z - ls * 0.92);
          } else {
            const s = dx > 0 ? -1 : 1;
            p.x = t.x - Math.sign(dx || 1) * ws * 0.92;
            p.vx = s * 1.3;
            if (p.hitCd <= 0) {
              p.v *= 0.9;
              p.hitCd = 0.3;
              t.hitAt[p.i] = R.time;
              t.wob = 0.4;
              ev(R, 'side', p, { t });
            }
          }
        }
        // near miss: we just passed this car without touching it
        if (p.prevZ < t.prevZ && p.z >= t.z) {
          const gap = Math.abs(t.x - p.x) - ws;
          if (gap > -0.02 && gap < 0.25 && p.v > 0.55 * V && R.time - t.hitAt[p.i] > 1.5 && !p.finished) {
            p.combo = R.time - p.lastMakas < 3 ? p.combo + 1 : 1;
            p.lastMakas = R.time;
            p.stats.makas++;
            p.stats.maxCombo = Math.max(p.stats.maxCombo, p.combo);
            p.nitro = Math.min(1, p.nitro + 0.14 * p.car.nitro + 0.03 * Math.min(4, p.combo - 1));
            ev(R, 'makas', p, { combo: p.combo, t });
          }
        }
      }
    }
    if (P.length === 2) {
      const [a, b] = P;
      const dz = b.z - a.z, dx = b.x - a.x;
      const ws = a.hw + b.hw;
      if (Math.abs(dz) < CAR_LEN * 0.95 && Math.abs(dx) < ws) {
        if (Math.abs(dz) > CAR_LEN * 0.5) {
          const back = dz > 0 ? a : b, front = dz > 0 ? b : a;
          if (back.v > front.v) {
            const rel = back.v - front.v;
            back.v = front.v * 0.97;
            front.v += rel * 0.25;
            if (back.hitCd <= 0) { back.hitCd = 0.4; ev(R, 'bump', back, { other: front }); }
          }
          back.z = Math.min(back.z, front.z - CAR_LEN * 0.95);
        } else {
          const s = Math.sign(dx || 1);
          const push = (ws - Math.abs(dx)) / 2 + 0.01;
          a.x -= s * push; b.x += s * push;
          a.vx = -s * 0.9; b.vx = s * 0.9;
          a.v *= 0.99; b.v *= 0.99;
          if (a.hitCd <= 0 && b.hitCd <= 0) { a.hitCd = 0.3; b.hitCd = 0.3; ev(R, 'rub', a, { other: b }); }
        }
      }
      // slipstream
      for (const p of P) {
        const o = P[1 - p.i];
        const d = o.z - p.z;
        const inDraft = d > 400 && d < 4800 && Math.abs(o.x - p.x) < 0.25 && p.v > 0.5 * V && !p.finished;
        const was = p.draft > 0.5;
        p.draft = clamp(p.draft + (inDraft ? 1.4 : -2.2) * dt, 0, 1);
        if (inDraft) p.nitro = Math.min(1, p.nitro + 0.05 * dt);
        if (!was && p.draft > 0.5) ev(R, 'draft', p);
      }
    }
  }

  // ---------- one fixed step ----------
  Y.stepRace = (R, dt) => {
    const T = R.track;
    const P = R.players;
    for (const p of P) if (p.ai || p.autopilot) aiDrive(R, p, dt);
    if (R.phase === 'countdown') {
      const before = R.cd;
      R.cd -= dt;
      for (const k of [3, 2, 1]) if (before > k && R.cd <= k) ev(R, 'count', null, { n: k });
      for (const p of P) {
        p.rev = clamp(p.rev + (p.in.gas ? 1.8 : -1.4) * dt, 0, 1);
        if (p.in.nitro && R.cd < 1.0 && !p.early && !p.ai) { p.early = true; ev(R, 'early', p); }
      }
      if (R.cd > 0) return;
      R.phase = 'race';
      R.time = -R.cd;
      ev(R, 'go');
      for (const p of P) if (p.early) p.stall = 0.9;
    } else R.time += dt;

    for (const p of P) {
      if (!p.startJudged) {
        if (R.time > 0.35) p.startJudged = true;
        else if (p.in.nitro && !p.early) {
          p.startJudged = true;
          p.boost = 1.3;
          p.v = Math.max(p.v, 0.18 * V);
          ev(R, 'perfect', p);
        }
      }
      p.prevZ = p.z;
    }
    for (const p of P) drive(R, p, dt);
    stepTraffic(R, dt);
    interact(R, dt);

    // sections, positions, finish
    const finishZ = T.finishZ;
    for (const p of P) {
      const secs = T.sections;
      while (p.secIdx + 1 < secs.length && p.z >= secs[p.secIdx + 1].start * SEG && secs[p.secIdx + 1].start < T.finish) {
        p.secIdx++;
        if (!secs[p.secIdx].silent) ev(R, 'section', p, { sec: secs[p.secIdx] });
      }
      if (!p.nearEnd && p.z > finishZ - 260 * SEG) { p.nearEnd = true; ev(R, 'nearEnd', p); }
      if (!p.finished && p.z >= finishZ) {
        p.finished = true;
        p.finishT = R.time - (p.z - finishZ) / Math.max(p.v, 1);
        p.autopilot = true;
        p.in.nitro = false;
        R.finishOrder.push(p);
        ev(R, 'finish', p, { place: R.finishOrder.length });
      }
      if (!p.finished) p.estT = R.time + Math.max(0, finishZ - p.z) / Math.max(p.v, 0.6 * V);
    }
    const order = [...P].sort((a, b) => {
      if (a.finished && b.finished) return a.finishT - b.finishT;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.z - a.z;
    });
    order.forEach((p, k) => {
      if (p.place !== k + 1 && R.time > 1.5 && R.time - R.lastPlaceEv > 1.2 && !p.finished) {
        if (k === 0) { R.lastPlaceEv = R.time; ev(R, 'lead', p, { other: order[1] }); }
      }
      p.place = k + 1;
    });
  };

  // Honking: the car right ahead in your lane moves over if it can.
  Y.honk = (R, p) => {
    let best = null, bd = 6500;
    for (const t of R.traffic) {
      if (!t.active) continue;
      const dz = t.z - p.z;
      if (dz > 0 && dz < bd && Math.abs(t.x - p.x) < 0.42) { bd = dz; best = t; }
    }
    if (best && best.yieldT <= 0 && best.blinkT <= 0) {
      best.yieldT = 1.6;
      best.laneT = Math.min(best.laneT, 0.15 + R.rnd() * 0.35);
    }
  };

  Y.segAt = segAt;
})();
