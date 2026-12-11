/* Gazla! — sesler: motor, nitro, çarpma, korna, geri sayım, müzik. Hepsi Web Audio ile üretiliyor, ses dosyası yok. */
(() => {
  'use strict';
  const Y = window.Y;
  let ctx = null, master, sfx, music, engBus, noise, echo, echoWet;
  let sfxOn = true, musicOn = true;
  const live = new Set();

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.005; comp.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = sfxOn ? 1 : 0; sfx.connect(master);
    music = ctx.createGain(); music.gain.value = musicOn ? 0.3 : 0; music.connect(master);
    engBus = ctx.createGain(); engBus.gain.value = 0.5; engBus.connect(sfx);
    // a short echo used inside the tunnel
    echo = ctx.createDelay(1); echo.delayTime.value = 0.12;
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    echoWet = ctx.createGain(); echoWet.gain.value = 0;
    engBus.connect(echo); echo.connect(fb); fb.connect(echo); echo.connect(echoWet); echoWet.connect(sfx);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  const now = () => (ctx ? ctx.currentTime : 0);
  const ok = () => !!ctx && ctx.state !== 'closed';

  function env(g, t, a, peak, dec) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  function tone(freq, dur, type = 'square', vol = 0.2, when = 0, slideTo = 0, bus = sfx) {
    if (!ok()) return;
    const t = now() + when;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain();
    env(g, t, 0.005, vol, dur);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function burst(dur, vol, type, f0, f1, q = 1, when = 0, bus = sfx) {
    if (!ok()) return;
    const t = now() + when;
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    env(g, t, 0.01, vol, dur);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  // ---------- engine ----------
  function engine(spec) {
    if (!ok()) return null;
    const t = now();
    const o1 = ctx.createOscillator(); o1.type = spec.wave;
    const o2 = ctx.createOscillator(); o2.type = 'square';
    const o3 = ctx.createOscillator(); o3.type = 'triangle';
    const mix2 = ctx.createGain(); mix2.gain.value = 0.32;
    const mix3 = ctx.createGain(); mix3.gain.value = 0.5;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 4; f.frequency.value = 400;
    const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.Q.value = 0.8; nf.frequency.value = 500;
    const ng = ctx.createGain(); ng.gain.value = 0;
    const g = ctx.createGain(); g.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o1.connect(f); o2.connect(mix2); mix2.connect(f); o3.connect(mix3); mix3.connect(f);
    n.connect(nf); nf.connect(ng); ng.connect(g);
    f.connect(g);
    if (pan) { g.connect(pan); pan.connect(engBus); } else g.connect(engBus);
    o1.start(t); o2.start(t); o3.start(t); n.start(t);
    let gear = 0, dip = 0;
    const voice = {
      set(rpm, load, vol, p, g8) {
        if (!ok()) return;
        const tt = now();
        if (g8 !== undefined && g8 !== gear) { if (g8 > gear) dip = 0.12; gear = g8; }
        const hz = spec.base * spec.mul * (1 + rpm * 2.7);
        o1.frequency.setTargetAtTime(hz, tt, 0.025);
        o2.frequency.setTargetAtTime(hz * spec.sub, tt, 0.025);
        o3.frequency.setTargetAtTime(hz * 2.01, tt, 0.025);
        f.frequency.setTargetAtTime(spec.cut * (0.35 + load * 0.8 + rpm * 0.7), tt, 0.04);
        nf.frequency.setTargetAtTime(300 + rpm * 900, tt, 0.05);
        ng.gain.setTargetAtTime(vol * (0.05 + rpm * 0.12), tt, 0.05);
        const gv = vol * (0.28 + 0.42 * load + 0.22 * rpm) * (dip > 0 ? 0.35 : 1);
        g.gain.setTargetAtTime(gv, tt, dip > 0 ? 0.01 : 0.05);
        dip = Math.max(0, dip - 1 / 60);
        if (pan) pan.pan.setTargetAtTime(p || 0, tt, 0.05);
      },
      stop() {
        if (!ok()) return;
        const tt = now();
        g.gain.setTargetAtTime(0, tt, 0.08);
        for (const o of [o1, o2, o3, n]) { try { o.stop(tt + 0.5); } catch (e) { /* already stopped */ } }
        live.delete(voice);
      },
    };
    live.add(voice);
    return voice;
  }

  // gear and rpm from speed (5 gears plus an overdrive used with nitro)
  const GEARS = [0, 0.15, 0.31, 0.5, 0.7, 0.92, 1.5];
  function rpmOf(v, vmax) {
    const s = Math.max(0, v / vmax);
    let i = 0;
    while (i < GEARS.length - 2 && s >= GEARS[i + 1]) i++;
    const r = (s - GEARS[i]) / (GEARS[i + 1] - GEARS[i]);
    return { rpm: Math.min(1.08, (i === 0 ? 0.12 : 0.36) + r * (i === 0 ? 0.88 : 0.64)), gear: i };
  }

  // ---------- continuous effects ----------
  function loopNoise(type, freq, q) {
    if (!ok()) return null;
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(sfx);
    s.start();
    return { set(v) { if (ok()) g.gain.setTargetAtTime(v, now(), 0.04); }, f, stop() { try { s.stop(); } catch (e) { /* noop */ } } };
  }

  function horn(freqs) {
    if (!ok()) return null;
    const os = freqs.map((fq) => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fq; return o; });
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    const g = ctx.createGain(); g.gain.value = 0;
    os.forEach((o) => { o.connect(f); o.start(); });
    f.connect(g); g.connect(sfx);
    return { set(on) { if (ok()) g.gain.setTargetAtTime(on ? 0.09 : 0, now(), 0.015); }, stop() { os.forEach((o) => { try { o.stop(); } catch (e) { /* noop */ } }); } };
  }

  // ---------- music: a small synth loop ----------
  const mus = { on: false, step: 0, next: 0, timer: 0, bpm: 126 };
  const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
  function schedule() {
    if (!ok() || !mus.on) return;
    const spb = 60 / mus.bpm / 4;
    while (mus.next < now() + 0.15) {
      const st = mus.step % 64;
      const bar = Math.floor(st / 16), s = st % 16;
      const ch = PROG[bar];
      const t = mus.next;
      const w = t - now();
      if (s % 4 === 0) { tone(150, 0.28, 'sine', 0.55, w, 42, music); }
      if (s === 4 || s === 12) burst(0.14, 0.26, 'bandpass', 1800, 900, 0.9, w, music);
      if (s % 2 === 0) burst(0.035, s % 4 === 2 ? 0.12 : 0.05, 'highpass', 7000, 0, 0.7, w, music);
      if (s % 2 === 0) {
        const bn = ch[0] - 24 + (s % 8 === 6 ? 12 : 0);
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = NOTE(bn);
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(220, t + 0.2);
        const g = ctx.createGain(); env(g, t, 0.005, 0.22, 0.2);
        o.connect(f); f.connect(g); g.connect(music); o.start(t); o.stop(t + 0.3);
      }
      const arpN = ch[[0, 1, 2, 1][s % 4]] + 12 + (s >= 8 ? 12 : 0);
      tone(NOTE(arpN), 0.11, 'square', 0.035, w, 0, music);
      if (s === 0 && (mus.step % 128) >= 64) tone(NOTE(ch[2] + 24), 0.9, 'triangle', 0.07, w, 0, music);
      mus.next += spb;
      mus.step++;
    }
  }
  function musicStart() {
    if (!ok() || mus.on) return;
    mus.on = true; mus.step = 0; mus.next = now() + 0.1;
    mus.timer = setInterval(schedule, 40);
  }
  function musicStop() {
    mus.on = false;
    clearInterval(mus.timer);
  }

  // ---------- speech (Turkish voice if the device has one) ----------
  let voice = null;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    const vs = speechSynthesis.getVoices();
    return vs.find((v) => /^tr(-|_|$)/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) {
    voice = pickVoice();
    speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };
  }
  function say(text) {
    if (!sfxOn || !('speechSynthesis' in window)) return;
    if (!voice) voice = pickVoice();
    if (!voice) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice; u.lang = voice.lang; u.rate = 1.05; u.pitch = 0.9; u.volume = 1;
      speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }

  Y.Audio = {
    init,
    get ready() { return ok(); },
    setSfx(on) { sfxOn = on; if (ok()) sfx.gain.setTargetAtTime(on ? 1 : 0, now(), 0.05); if (!on && 'speechSynthesis' in window) speechSynthesis.cancel(); },
    setMusic(on) { musicOn = on; if (ok()) music.gain.setTargetAtTime(on ? 0.3 : 0, now(), 0.1); },
    suspend() { if (ok() && ctx.state === 'running') ctx.suspend(); },
    resume() { if (ok() && ctx.state === 'suspended') ctx.resume(); },
    engine, rpmOf, loopNoise, horn, musicStart, musicStop, say,
    tunnel(v) { if (ok()) echoWet.gain.setTargetAtTime(v * 0.55, now(), 0.2); },
    stopAll() { for (const v of [...live]) v.stop(); },
    click() { tone(880, 0.06, 'square', 0.08); tone(1320, 0.05, 'square', 0.05, 0.03); },
    tick() { tone(660, 0.04, 'square', 0.05); },
    beep(hi) { tone(hi ? 880 : 440, hi ? 0.55 : 0.18, 'square', 0.18); if (hi) tone(1760, 0.5, 'sine', 0.08); },
    crash() {
      burst(0.5, 0.75, 'lowpass', 2200, 250, 0.7);
      tone(110, 0.35, 'sine', 0.6, 0, 38);
      burst(0.25, 0.3, 'bandpass', 3500, 1500, 2, 0.03);
    },
    bump() { tone(90, 0.16, 'sine', 0.45, 0, 45); burst(0.12, 0.25, 'lowpass', 1500, 400, 0.7); },
    whoosh(pan) { burst(0.32, 0.3, 'bandpass', 700, 3200, 1.4); },
    nitro() { burst(0.6, 0.35, 'highpass', 900, 3000, 0.6); tone(70, 0.5, 'sawtooth', 0.12, 0, 140); },
    perfect() { [0, 4, 7, 12].forEach((n, i) => tone(NOTE(72 + n), 0.14, 'square', 0.09, i * 0.06)); },
    early() { tone(200, 0.3, 'sawtooth', 0.15, 0, 90); },
    overtake() { tone(NOTE(76), 0.1, 'square', 0.08); tone(NOTE(83), 0.16, 'square', 0.08, 0.08); },
    win() {
      [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(NOTE(60 + n), 0.22, 'square', 0.1, i * 0.09));
      tone(NOTE(84), 0.9, 'triangle', 0.12, 0.65);
    },
    lose() { [7, 4, 0, -5].forEach((n, i) => tone(NOTE(60 + n), 0.28, 'triangle', 0.12, i * 0.16)); },
  };
})();
