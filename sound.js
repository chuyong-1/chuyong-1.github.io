/* sound.js — optional cinematic sound design. OFF by default. Every sound is synthesised with the
   Web Audio API (no files, no network). The AudioContext is only created after a user gesture.
   Hooks are all observers (MutationObserver / event delegation / rAF on --p) so no other file is touched.
   API: window.KWTSound = { on(), off(), toggle(), play(name, opts), get enabled() } */
(function () {
  'use strict';
  var doc = document, win = window, root = doc.documentElement;
  var AC = win.AudioContext || win.webkitAudioContext;
  var KEY = 'kwt.sound';
  var MAXV = 12;

  var enabled = false;          // user preference
  var ctx = null, comp = null, lim = null, master = null, mix = null, noiseBuf = null;
  var voices = 0;
  var hum = null;
  var beds = [];                // live sustained layers (stopped on off / hidden)
  var switches = [];
  var armed = false;            // persisted ON but waiting for first gesture

  function lsGet() { try { return win.localStorage.getItem(KEY); } catch (e) { return null; } }
  function lsSet(v) { try { win.localStorage.setItem(KEY, v); } catch (e) { /* ignore */ } }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }

  /* ---------------------------------------------------------------- engine */
  function ensureCtx() {
    if (ctx) return ctx;
    if (!AC) return null;
    try {
      ctx = new AC({ latencyHint: 'interactive' });
      mix = ctx.createGain(); mix.gain.value = 1;
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.22;
      lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
      master = ctx.createGain(); master.gain.value = 0.2;      // about -14 dB before the patches' own levels
      mix.connect(comp); comp.connect(lim); lim.connect(master); master.connect(ctx.destination);
      var n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      noiseBuf = b;
    } catch (e) { ctx = null; }
    return ctx;
  }
  function running() { return !!ctx && ctx.state === 'running' && !doc.hidden; }
  function now() { return ctx.currentTime + 0.005; }

  /* oscillator voice with exp envelope. o: {a, dest, det, lp} */
  function osc(type, f1, f2, t, dur, vol, o) {
    o = o || {};
    var s = ctx.createOscillator(), g = ctx.createGain(), a = o.a || 0.004;
    s.type = type; s.frequency.setValueAtTime(f1, t);
    if (f2 && f2 !== f1) s.frequency.exponentialRampToValueAtTime(f2, t + dur);
    if (o.det) s.detune.value = o.det;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var last = s;
    if (o.lp) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; s.connect(f); last = f; }
    last.connect(g); g.connect(o.dest || mix);
    s.start(t); s.stop(t + dur + 0.04);
    return s;
  }
  /* filtered noise burst. ft: filter type, f1->f2 sweep. o: {a, q, dest} */
  function nz(ft, f1, f2, t, dur, vol, o) {
    o = o || {};
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), a = o.a || 0.003;
    s.buffer = noiseBuf; s.loop = true;
    f.type = ft; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(f1, t);
    if (f2 && f2 !== f1) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(o.dest || mix);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.04);
    return s;
  }

  /* sustained layer: noise + osc through a filter, controllable. spec: {n:{type,f0,f1,q,vol}, o:{type,f0,f1,vol}, lfo:{f,d}} */
  function bed(spec) {
    if (!ctx) return null;
    var out = ctx.createGain(); out.gain.value = 0.0001; out.connect(mix);
    var srcs = [], nf = null, os = null, o2 = null, lfo = null;
    if (spec.n) {
      var ns = ctx.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true;
      nf = ctx.createBiquadFilter(); nf.type = spec.n.type; nf.Q.value = spec.n.q || 1; nf.frequency.value = spec.n.f0;
      var ng = ctx.createGain(); ng.gain.value = spec.n.vol;
      ns.connect(nf); nf.connect(ng); ng.connect(out); ns.start(0, Math.random()); srcs.push(ns);
    }
    if (spec.o) {
      os = ctx.createOscillator(); os.type = spec.o.type; os.frequency.value = spec.o.f0;
      var og = ctx.createGain(); og.gain.value = spec.o.vol;
      var of = null;
      if (spec.o.lp) { of = ctx.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = spec.o.lp; os.connect(of); of.connect(og); } else os.connect(og);
      og.connect(out); os.start(); srcs.push(os);
      if (spec.o2) {
        o2 = ctx.createOscillator(); o2.type = spec.o2.type; o2.frequency.value = spec.o2.f0;
        var og2 = ctx.createGain(); og2.gain.value = spec.o2.vol; o2.connect(og2); og2.connect(out); o2.start(); srcs.push(o2);
      }
    }
    if (spec.lfo) {
      lfo = ctx.createOscillator(); lfo.frequency.value = spec.lfo.f;
      var lg = ctx.createGain(); lg.gain.value = spec.lfo.d;
      lfo.connect(lg); lg.connect(out.gain); lfo.start(); srcs.push(lfo);
    }
    var h = {
      out: out, dead: false,
      set: function (level, x, tc) {
        if (h.dead) return;
        var t = ctx.currentTime, k = tc || 0.07;
        out.gain.setTargetAtTime(Math.max(level, 0.0001), t, k);
        if (nf && spec.n.f1) nf.frequency.setTargetAtTime(spec.n.f0 + (spec.n.f1 - spec.n.f0) * x, t, 0.06);
        if (os && spec.o.f1) { os.frequency.setTargetAtTime(spec.o.f0 + (spec.o.f1 - spec.o.f0) * x, t, 0.06); if (o2 && spec.o2.f1) o2.frequency.setTargetAtTime(spec.o2.f0 + (spec.o2.f1 - spec.o2.f0) * x, t, 0.06); }
      },
      stop: function (fade) {
        if (h.dead) return; h.dead = true;
        var i = beds.indexOf(h); if (i >= 0) beds.splice(i, 1);
        try {
          var t = ctx.currentTime, f = fade || 0.25;
          out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0.0001, t, f / 3);
          srcs.forEach(function (s) { try { s.stop(t + f + 0.1); } catch (e) { /* ignore */ } });
          setTimeout(function () { try { out.disconnect(); } catch (e) { /* ignore */ } }, (f + 0.3) * 1000);
        } catch (e) { /* ignore */ }
      }
    };
    beds.push(h);
    return h;
  }
  function stopBeds(fade) { beds.slice().forEach(function (b) { b.stop(fade); }); }

  /* ---------------------------------------------------------------- patches */
  /* every patch: function(t, v, o) -> duration in seconds. v = volume multiplier. */
  var P = {};
  P.tick = function (t, v) { osc('sine', 2600, 1900, t, 0.03, 0.05 * v); nz('highpass', 6500, 6500, t, 0.012, 0.012 * v); return 0.05; };
  P.click = function (t, v) { osc('triangle', 950, 280, t, 0.06, 0.13 * v); nz('bandpass', 3200, 2200, t, 0.025, 0.07 * v, { q: 2 }); return 0.1; };
  P.whoosh = function (t, v) { nz('bandpass', 260, 2300, t, 0.5, 0.16 * v, { a: 0.18, q: 0.9 }); nz('bandpass', 2300, 500, t + 0.2, 0.35, 0.05 * v, { a: 0.05, q: 0.8 }); return 0.6; };
  P.boot = function (t, v, o) { osc('square', 660 + ((o && o.i) || 0) * 70, 0, t, 0.045, 0.035 * v, { lp: 2400 }); return 0.1; };
  P.clank = function (t, v) {
    nz('bandpass', 1900, 850, t, 0.38, 0.4 * v, { q: 14 });
    nz('bandpass', 3400, 2600, t, 0.12, 0.18 * v, { q: 9 });
    osc('square', 342, 0, t, 0.22, 0.04 * v, { lp: 2600 }); osc('square', 519, 0, t, 0.18, 0.03 * v, { lp: 2600 });
    osc('sine', 125, 42, t, 0.26, 0.5 * v);
    return 0.5;
  };
  P.slam = function (t, v) { P.clank(t, v * 1.15); osc('sine', 70, 30, t, 0.5, 0.55 * v); nz('lowpass', 500, 120, t, 0.45, 0.3 * v); return 0.7; };
  P.approve = function (t, v) {
    osc('sine', 880, 0, t, 0.6, 0.13 * v, { a: 0.006 }); osc('sine', 1320, 0, t + 0.09, 0.7, 0.1 * v, { a: 0.006 });
    osc('triangle', 1760, 0, t + 0.09, 0.3, 0.025 * v); return 0.85;
  };
  P.blocked = function (t, v) { osc('square', 110, 0, t, 0.3, 0.11 * v, { lp: 650, a: 0.01 }); osc('square', 116, 0, t, 0.3, 0.09 * v, { lp: 650, a: 0.01 }); nz('lowpass', 300, 120, t, 0.12, 0.08 * v); return 0.35; };
  P.escalate = function (t, v) { osc('triangle', 620, 0, t, 0.16, 0.12 * v); osc('triangle', 830, 0, t + 0.17, 0.26, 0.12 * v); return 0.5; };
  P.ledger = function (t, v) { osc('sine', 1200, 2700, t, 0.055, 0.07 * v); osc('sine', 1800, 3100, t + 0.065, 0.045, 0.05 * v); return 0.15; };
  P.tamper = function (t, v) {
    for (var i = 0; i < 6; i++) nz('bandpass', rnd(400, 4200), rnd(300, 3000), t + i * 0.05 + rnd(0, 0.02), rnd(0.02, 0.05), 0.16 * v, { q: rnd(3, 12) });
    osc('sawtooth', 95, 38, t, 0.32, 0.1 * v, { lp: 700 }); osc('square', 1500, 300, t + 0.06, 0.08, 0.04 * v, { lp: 3000 });
    return 0.45;
  };
  P.verify = function (t, v) { osc('sine', 280, 1700, t, 0.8, 0.07 * v, { a: 0.12 }); nz('bandpass', 700, 3800, t, 0.8, 0.045 * v, { a: 0.2, q: 5 }); return 0.9; };
  P.scanstep = function (t, v, o) { osc('sine', 700 + ((o && o.i) || 0) * 40, 0, t, 0.035, 0.035 * v); return 0.06; };
  P.check = function (t, v, o) { osc('sine', 1300 + ((o && o.i) || 0) * 140, 0, t, 0.05, 0.07 * v); osc('triangle', 2600 + ((o && o.i) || 0) * 280, 0, t, 0.025, 0.02 * v); return 0.1; };
  P.secret = function (t, v) {
    [392, 466, 622].forEach(function (f, i) {
      osc('triangle', f, 0, t + i * 0.1, 0.45, 0.09 * v, { a: 0.006 });
      osc('sine', f * 2, 0, t + i * 0.1 + 0.16, 0.4, 0.025 * v);
    });
    return 0.9;
  };
  P.secretall = function (t, v) { P.secret(t, v); P.secret(t + 0.4, v); osc('sine', 784, 0, t + 0.8, 0.9, 0.1 * v); return 1.8; };
  P.decrypt = function (t, v) { osc('sine', rnd(2200, 4200), 0, t, 0.012, 0.03 * v); return 0.03; };
  P.panel = function (t, v) { nz('bandpass', 500, 2600, t, 0.34, 0.1 * v, { a: 0.1, q: 1.2 }); osc('sawtooth', 120, 260, t, 0.26, 0.05 * v, { lp: 500, a: 0.04 }); osc('sine', 90, 50, t + 0.28, 0.12, 0.12 * v); return 0.5; };
  P.panelclose = function (t, v) { nz('bandpass', 2600, 450, t, 0.3, 0.09 * v, { a: 0.06, q: 1.2 }); osc('sawtooth', 260, 110, t, 0.24, 0.05 * v, { lp: 500, a: 0.03 }); osc('sine', 100, 48, t + 0.24, 0.1, 0.12 * v); return 0.45; };
  P.terminal = function (t, v) { osc('sine', 220, 1900, t, 0.45, 0.07 * v, { a: 0.1 }); osc('sine', 62, 40, t, 0.18, 0.2 * v); nz('highpass', 3500, 3500, t, 0.35, 0.025 * v, { a: 0.1 }); osc('square', 1900, 1200, t + 0.4, 0.15, 0.015 * v, { lp: 2400 }); return 0.65; };
  P.klaxon = function (t, v) {
    for (var i = 0; i < 3; i++) {
      osc('square', 520, 500, t + i * 0.52, 0.24, 0.07 * v, { lp: 1300, a: 0.015 });
      osc('square', 390, 380, t + i * 0.52 + 0.26, 0.24, 0.07 * v, { lp: 1300, a: 0.015 });
    }
    return 1.7;
  };
  P.bell = function (t, v) {
    var base = 523, parts = [[0.5, 0.07, 2.4], [1, 0.13, 2.6], [1.19, 0.09, 1.9], [1.56, 0.07, 1.5], [2, 0.09, 1.3], [2.5, 0.05, 0.9], [3.2, 0.035, 0.6], [4.1, 0.02, 0.4]];
    parts.forEach(function (p) { osc('sine', base * p[0], 0, t, p[2], p[1] * v, { a: 0.002 }); });
    nz('bandpass', 3000, 3000, t, 0.03, 0.06 * v, { q: 3 });
    return 2.7;
  };
  P.jab = function (t, v) { osc('sine', 170, 45, t, 0.22, 0.55 * v); nz('lowpass', 900, 150, t, 0.16, 0.3 * v); nz('bandpass', 2400, 1200, t, 0.04, 0.12 * v, { q: 1.5 }); return 0.3; };
  P.type = function (t, v) { nz('bandpass', rnd(1700, 2500), 0, t, 0.018, 0.035 * v, { q: 2 }); osc('sine', rnd(1100, 1500), 0, t, 0.01, 0.008 * v); return 0.03; };
  P.chime = function (t, v) {   // "systems online"
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { osc('sine', f, 0, t + i * 0.085, 0.5, 0.1 * v, { a: 0.005 }); });
    osc('sine', 130.8, 0, t, 0.8, 0.12 * v, { a: 0.03 }); nz('bandpass', 1200, 3400, t, 0.3, 0.03 * v, { a: 0.1, q: 2 });
    return 0.9;
  };
  P.off = function (t, v) { osc('sine', 660, 300, t, 0.3, 0.09 * v); osc('sine', 330, 150, t + 0.03, 0.3, 0.06 * v); return 0.4; };
  /* scene one-shots */
  P.ignition = function (t, v) { nz('lowpass', 250, 1800, t, 1.1, 0.5 * v, { a: 0.05, q: 0.7 }); osc('sine', 60, 38, t, 1.2, 0.5 * v, { a: 0.03 }); nz('bandpass', 1200, 300, t, 0.5, 0.18 * v, { q: 0.8 }); osc('sine', 150, 40, t, 0.3, 0.4 * v); return 1.3; };
  P.servo = function (t, v) { osc('sawtooth', 80, 170, t, 0.5, 0.05 * v, { lp: 520, a: 0.08 }); osc('sawtooth', 170, 70, t + 0.5, 0.4, 0.05 * v, { lp: 520, a: 0.04 }); nz('bandpass', 700, 1300, t, 0.8, 0.03 * v, { a: 0.2, q: 2 }); osc('sine', 80, 40, t + 0.88, 0.14, 0.25 * v); return 1.1; };
  P.baypass = function (t, v) { nz('bandpass', 400, 1800, t, 0.28, 0.1 * v, { a: 0.1, q: 1 }); nz('bandpass', 1800, 300, t + 0.15, 0.25, 0.05 * v, { a: 0.03, q: 1 }); return 0.45; };
  P.clunk = function (t, v) { osc('sine', 110, 50, t, 0.14, 0.4 * v); nz('bandpass', 700, 400, t, 0.07, 0.28 * v, { q: 5 }); osc('square', 220, 0, t, 0.05, 0.03 * v, { lp: 900 }); return 0.2; };
  P.thunk = function (t, v) { osc('sine', 85, 36, t, 0.3, 0.6 * v); nz('lowpass', 800, 150, t, 0.08, 0.3 * v); osc('square', 260, 0, t, 0.04, 0.04 * v, { lp: 800 }); return 0.4; };
  P.relay = function (t, v) { nz('bandpass', rnd(2200, 3200), 0, t, 0.012, 0.09 * v, { q: 3 }); osc('square', rnd(160, 220), 0, t, 0.02, 0.03 * v, { lp: 900 }); return 0.04; };
  P.flashburst = function (t, v) { nz('highpass', 6000, 800, t, 0.6, 0.28 * v, { a: 0.004 }); osc('sine', 220, 1500, t, 0.35, 0.1 * v); osc('sine', 70, 35, t, 0.4, 0.35 * v); return 0.7; };
  P.chirp = function (t, v) { var f = rnd(1400, 2800); osc('sine', f, f * rnd(1.2, 1.8), t, 0.04, 0.04 * v); return 0.06; };
  P.ack = function (t, v) { osc('sine', 1320, 0, t, 0.1, 0.1 * v); osc('sine', 1760, 0, t + 0.13, 0.16, 0.1 * v); return 0.35; };
  P.stamp = function (t, v) { osc('sine', 120, 50, t, 0.25, 0.4 * v); nz('lowpass', 700, 200, t, 0.1, 0.2 * v); return 0.3; };

  /* black hole: a drone that rises while it feeds, then an implosion */
  var bhBed = null, bhTimer = 0;
  function bhStart(v) {
    if (!ctx) return;
    if (bhBed) bhBed.stop(0.05);
    var b = bed({ n: { type: 'bandpass', f0: 180, f1: 3200, q: 3, vol: 0.55 }, o: { type: 'sine', f0: 40, f1: 78, vol: 0.5 }, o2: { type: 'sawtooth', f0: 55, f1: 190, vol: 0.12 }, lfo: { f: 5, d: 0.04 } });
    if (!b) return;
    bhBed = b; var t0 = ctx.currentTime, x = 0, vv = v || 1;
    b.set(0.0001, 0, 0.01);
    (function ramp() {
      if (b.dead) return;
      x = Math.min(1, (ctx.currentTime - t0) / 2.8);
      b.set(0.12 * vv * (0.2 + 0.8 * x), x, 0.12);
      bhTimer = setTimeout(ramp, 90);
    })();
    setTimeout(function () { if (bhBed === b) { b.stop(0.4); bhBed = null; } }, 8000);
  }
  P.blackhole = function (t, v) { bhStart(v); return 0; };
  P.blackholeend = function (t, v) {
    clearTimeout(bhTimer);
    if (bhBed) { bhBed.stop(0.04); bhBed = null; }
    osc('sine', 92, 26, t + 0.02, 0.7, 0.8 * v); nz('lowpass', 500, 70, t, 0.4, 0.35 * v);
    nz('bandpass', 4500, 260, t + 0.12, 1.0, 0.16 * v, { a: 0.02, q: 1.1 });
    // reverse swell: rises into the thump's tail
    nz('bandpass', 200, 3600, t + 0.2, 0.7, 0.01 * v, { a: 0.6, q: 2 });
    osc('sine', 880, 120, t + 0.03, 0.55, 0.06 * v);
    return 1.4;
  };

  /* low-priority names get dropped first when busy */
  var LOW = { tick: 1, decrypt: 1, type: 1, relay: 1, chirp: 1, scanstep: 1, boot: 1 };
  var last = {};

  function play(name, o) {
    if (!enabled || !running()) return false;
    var fn = P[name]; if (!fn) return false;
    if (LOW[name] && voices >= 8) return false;
    if (voices >= MAXV && name !== 'blackholeend') return false;
    var v = (o && o.v != null) ? o.v : 1;
    voices++;
    var dur = 0.3;
    try { dur = fn(now(), v, o) || 0; } catch (e) { dur = 0; }
    var rel = false;
    function release() { if (!rel) { rel = true; voices = Math.max(0, voices - 1); } }
    setTimeout(release, Math.max(60, dur * 1000));
    return true;
  }

  /* hum: a very quiet drone with a slow LFO */
  function humOn() {
    if (!ctx || hum) return;
    hum = bed({ n: { type: 'lowpass', f0: 220, vol: 0.5, q: 0.7 }, o: { type: 'sine', f0: 55, vol: 0.7 }, o2: { type: 'triangle', f0: 82.6, vol: 0.2 }, lfo: { f: 0.13, d: 0.006 } });
    if (hum) { hum.set(0.045, 0, 2.2); }
  }
  function humOff(fade) { if (hum) { hum.stop(fade || 0.5); hum = null; } }

  /* ---------------------------------------------------------------- public api */
  var api = {
    on: function () { return turnOn(); },
    off: function () { return turnOff(); },
    toggle: function () { return enabled ? turnOff() : turnOn(); },
    play: play,
    get enabled() { return enabled; }
  };
  win.KWTSound = api;
  function S(name, o) { if (enabled) api.play(name, o); }   // internal calls go through api.play (so it can be wrapped)

  function paint() {
    for (var i = 0; i < switches.length; i++) {
      var b = switches[i];
      b.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      b.classList.toggle('is-on', enabled);
      var g = b.querySelector('.sn-g'); if (g) g.textContent = enabled ? '●' : '○';
    }
  }
  function turnOn() {
    enabled = true; armed = false; lsSet('1'); paint();
    if (!ensureCtx()) return false;
    var go = function () {
      if (!enabled) return;
      humOn();
      api.play('chime');
    };
    setTimeout(kick, 60);
    if (ctx.state === 'running') go();
    else ctx.resume().then(go, function () { /* blocked: wait for next gesture */ armed = true; });
    return true;
  }
  function turnOff() {
    var was = enabled;
    if (was && running()) { try { P.off(now(), 1); } catch (e) { /* ignore */ } }
    enabled = false; armed = false; lsSet('0'); paint();
    stopBeds(0.3); hum = null; bhBed = null; clearTimeout(bhTimer);
    scenes.forEach(function (st) { st.beds = {}; });
    return false;
  }
  /* persisted ON -> start muted, resume at the first user gesture */
  function armFromStorage() {
    enabled = true; armed = true; paint();
    var h = function () {
      doc.removeEventListener('pointerdown', h, true); doc.removeEventListener('keydown', h, true); doc.removeEventListener('touchend', h, true);
      if (!armed || !enabled) return;
      armed = false;
      if (!ensureCtx()) return;
      ctx.resume().then(function () { if (enabled) humOn(); }, function () { /* ignore */ });
    };
    doc.addEventListener('pointerdown', h, true); doc.addEventListener('keydown', h, true); doc.addEventListener('touchend', h, true);
  }

  doc.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (doc.hidden) { stopBeds(0.05); hum = null; bhBed = null; scenes.forEach(function (st) { st.beds = {}; }); try { ctx.suspend(); } catch (e) { /* ignore */ } }
    else if (enabled && !armed) { ctx.resume().then(function () { if (enabled) humOn(); }, function () { /* ignore */ }); }
  });

  /* ---------------------------------------------------------------- UI */
  var CSS =
    '.sn-btn{font:500 10px/1 var(--f-mono,monospace);letter-spacing:.14em;text-transform:uppercase;color:var(--bone,#e9e5da);background:transparent;border:1px solid var(--line-2,#3a3a35);border-radius:2px;padding:6px 8px;cursor:pointer;white-space:nowrap;flex:0 0 auto;width:auto;align-self:center;display:inline-flex;align-items:center;gap:6px;transition:color .2s,border-color .2s}' +
    '.sn-btn:hover,.sn-btn:focus-visible{color:var(--signal,#ff4f1a);border-color:var(--signal,#ff4f1a);outline:none}' +
    '.sn-btn.is-on{color:var(--signal,#ff4f1a);border-color:var(--signal,#ff4f1a)}' +
    '.sn-g{font-size:9px}' +
    '.sn-menu{position:absolute;left:24px;right:24px;bottom:80px;padding:8px 0;background:var(--ink,#0b0b0a);z-index:2;display:none;align-items:center;justify-content:space-between;gap:12px}' +
    '.sn-menu__l{font:500 10px/1 var(--f-mono,monospace);letter-spacing:.16em;color:var(--dim,#8b8779)}' +
    '.sn-menu .sn-btn{padding:11px 12px;font-size:11px}' +
    '@media (max-width:820px){.hud__read>.sn-btn{display:none}.sn-menu{display:flex}}';
  function buildBtn() {
    var b = doc.createElement('button'); b.type = 'button'; b.className = 'sn-btn';
    b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Toggle sound design'); b.title = 'Optional synthesised sound design';
    b.setAttribute('data-cursor', 'SOUND');
    b.innerHTML = '<span>SOUND</span><span class="sn-g" aria-hidden="true">○</span>';
    b.addEventListener('click', function (e) { e.preventDefault(); api.toggle(); });
    switches.push(b);
    return b;
  }
  function mount() {
    var st = doc.createElement('style'); st.setAttribute('data-sound', ''); st.textContent = CSS; doc.head.appendChild(st);
    var read = doc.querySelector('.hud__read');
    if (read) read.appendChild(buildBtn());
    var menu = doc.getElementById('menu');
    if (menu) {
      var h = doc.createElement('div'); h.className = 'sn-menu';
      h.innerHTML = '<span class="sn-menu__l">SOUND DESIGN</span>';
      h.appendChild(buildBtn()); menu.appendChild(h);
    }
    paint();
  }

  /* ---------------------------------------------------------------- hooks */
  function hasCls(el, c) { return !!(el && el.classList && el.classList.contains(c)); }
  function closestOf(t, sel) { return t && t.closest ? t.closest(sel) : null; }
  var CLICKABLE = 'a,button,[role="button"],.btn,summary,label';
  var lastTick = 0, lastHover = null;

  function hookPointer() {
    doc.addEventListener('pointerover', function (e) {
      if (!enabled || e.pointerType === 'touch') return;
      var el = closestOf(e.target, 'a,button,[role="button"],.btn,.magnetic');
      if (!el || el === lastHover) { if (!el) lastHover = null; return; }
      lastHover = el;
      var t = performance.now();
      if (t - lastTick < 60) return;
      lastTick = t; S('tick');
    }, true);
    doc.addEventListener('pointerdown', function (e) {
      if (!enabled) return;
      var el = closestOf(e.target, CLICKABLE);
      if (!el || hasCls(el, 'sn-btn')) return;
      S('click');
    }, true);
  }

  function obs(target, opts, fn) {
    if (!target || !win.MutationObserver) return null;
    var m = new MutationObserver(function (list) { if (enabled) { try { fn(list); } catch (e) { /* ignore */ } } });
    m.observe(target, opts); return m;
  }
  function onClassAdded(list, cls, fn) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.type !== 'attributes' || r.attributeName !== 'class') continue;
      var el = r.target, was = (r.oldValue || '').split(/\s+/);
      if (hasCls(el, cls) && was.indexOf(cls) < 0) fn(el);
    }
  }
  function onClassRemoved(list, cls, fn) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.type !== 'attributes' || r.attributeName !== 'class') continue;
      var el = r.target, was = (r.oldValue || '').split(/\s+/);
      if (!hasCls(el, cls) && was.indexOf(cls) >= 0) fn(el);
    }
  }
  var AO = { attributes: true, attributeOldValue: true, attributeFilter: ['class'] };
  function ao(extra) { var o = { attributes: true, attributeOldValue: true, attributeFilter: ['class'] }; for (var k in extra) o[k] = extra[k]; return o; }

  function hookSite() {
    var $ = function (s) { return doc.querySelector(s); };

    /* gate verdict */
    var gv = $('#gVerdict');
    obs(gv, AO, function (l) {
      onClassAdded(l, 'is-approved', function () { S('approve'); });
      onClassAdded(l, 'is-blocked', function () { S('blocked'); });
      onClassAdded(l, 'is-escalated', function () { S('escalate'); });
    });
    /* gate checks rows (each lands as a tick) */
    var gc = $('#gChecks'), gcN = 0;
    obs(gc, { childList: true }, function (l) {
      var n = 0; l.forEach(function (r) { n += r.addedNodes.length; });
      if (!n) { gcN = 0; return; }
      for (var i = 0; i < l.length; i++) for (var j = 0; j < l[i].addedNodes.length; j++) {
        var li = l[i].addedNodes[j];
        if (li.nodeType === 1 && (hasCls(li, 'is-pass') || hasCls(li, 'is-warn'))) S('check', { i: gcN++ % 4 });
        else if (li.nodeType === 1) gcN = 0;
      }
    });
    /* ledger: new rows, tamper, scan, chain broken/ok */
    var gl = $('#gLedger'), lastVerify = 0, scanI = 0;
    obs(gl, ao({ childList: true, subtree: true }), function (l) {
      for (var i = 0; i < l.length; i++) {
        var r = l[i];
        if (r.type === 'childList' && r.target === gl) for (var j = 0; j < r.addedNodes.length; j++) {
          var n = r.addedNodes[j]; if (n.nodeType === 1 && !hasCls(n, 'ledger__empty')) S('ledger');
        }
      }
      onClassAdded(l, 'is-tampered', function () { S('tamper'); });
      onClassAdded(l, 'is-scan', function () {
        var t = performance.now();
        if (t - lastVerify > 1500) { lastVerify = t; scanI = 0; S('verify'); } else { lastVerify = t; S('scanstep', { i: scanI++ % 12 }); }
      });
    });
    var gch = $('#gChainStatus');
    obs(gch, AO, function (l) {
      onClassAdded(l, 'is-broken', function () { S('blocked'); });
      onClassAdded(l, 'is-ok', function () { S('approve'); });
    });
    /* detail panel + nav wipe + body/html state */
    var panel = $('#panel');
    obs(panel, AO, function (l) {
      onClassAdded(l, 'is-open', function () { S('panel'); });
      onClassRemoved(l, 'is-open', function () { S('panelclose'); });
    });
    obs($('#wipe'), AO, function (l) { onClassAdded(l, 'is-run', function () { S('whoosh'); }); });
    obs($('#menu'), AO, function (l) { onClassAdded(l, 'is-open', function () { S('panel', { v: 0.7 }); }); onClassRemoved(l, 'is-open', function () { S('panelclose', { v: 0.7 }); }); });
    obs(doc.body, AO, function (l) { /* is-loaded: nothing audible; boot blips come from #boot below */ });
    obs(root, AO, function (l) {
      onClassAdded(l, 'is-redalert', function () { S('klaxon'); });
      onClassAdded(l, 'kp-clear', function () { S('approve', { v: 0.7 }); });
      onClassAdded(l, 'kp-jab', function () { S('jab'); });
    });
    /* boot blips (only audible if the context is already running, i.e. sound was enabled before) */
    var bi = 0;
    obs($('#boot'), ao({ subtree: true }), function (l) { onClassAdded(l, 'is-on', function () { S('boot', { i: bi++ % 8 }); }); });

    /* black hole */
    var bl = $('#bh-layer');
    obs(bl, ao({ childList: true, subtree: true }), function (l) {
      for (var i = 0; i < l.length; i++) {
        var r = l[i];
        if (r.type === 'childList') for (var j = 0; j < r.addedNodes.length; j++) {
          var n = r.addedNodes[j];
          if (n.nodeType === 1 && hasCls(n, 'bh-cv')) S('blackhole');
          else if (n.nodeType === 1 && hasCls(n, 'bh-chip')) S('chirp', { v: 1.3 });
        }
      }
      onClassAdded(l, 'on', function (el) { if (hasCls(el, 'bh-read')) S('blackholeend'); });
    });

    /* secrets: chip appears in #cx-hud; decoder chatter when its text node is rebuilt */
    obs($('#cx-hud') || doc.body, { childList: true, subtree: !$('#cx-hud') }, function (l) {
      for (var i = 0; i < l.length; i++) for (var j = 0; j < l[i].addedNodes.length; j++) {
        var n = l[i].addedNodes[j];
        if (n.nodeType !== 1 || !hasCls(n, 'cx-chip')) continue;
        S(hasCls(n, 'all') ? 'secretall' : 'secret');
      }
    });
    var stxt = $('#cx-sec .cx-stxt'); if (stxt) stxt.__snw = 1;
    obs(stxt, { childList: true }, function (l) {
      if (!stxt.firstChild) return;
      chatter(14, 42);
    });
    /* cipher (drag-select) decrypt */
    var chip = $('#cf-chip'); if (chip) chip.__snw = 1;
    obs(chip, AO, function (l) { onClassAdded(l, 'on', function () { chatter(8, 55); }); onClassAdded(l, 'ok', function () { chatter(10, 40); }); });
    /* hmm: #cf-chip is created lazily by cipher.js on init; re-look shortly */

    /* palette / terminal / overlays (kp-*) */
    obs(doc.body, { childList: true }, function (l) {
      for (var i = 0; i < l.length; i++) for (var j = 0; j < l[i].addedNodes.length; j++) {
        var n = l[i].addedNodes[j];
        if (n.nodeType !== 1) continue;
        if (hasCls(n, 'kp-ov')) S('panel', { v: 0.8 });
        else if (hasCls(n, 'kp-toast')) S('tick', { v: 1.2 });
        else if (hasCls(n, 'kp-term')) watchOpen(n, 'terminal', 'panelclose');
        else if (hasCls(n, 'kp-pal')) watchOpen(n, 'panel', 'panelclose');
      }
      for (var k = 0; k < l.length; k++) for (var m = 0; m < l[k].removedNodes.length; m++) {
        var rn = l[k].removedNodes[m];
        if (rn.nodeType === 1 && hasCls(rn, 'kp-ov')) S('panelclose', { v: 0.8 });
      }
    });
    var existing = doc.querySelectorAll('.kp-term,.kp-pal');
    for (var q = 0; q < existing.length; q++) watchOpen(existing[q], hasCls(existing[q], 'kp-term') ? 'terminal' : 'panel', 'panelclose');
    /* terminal typing ticks */
    doc.addEventListener('keydown', function (e) {
      if (!enabled || !e.target || !e.target.classList) return;
      if (e.target.classList.contains('kp-term__in') && e.key.length === 1) S('type');
      else if (e.target.classList.contains('kp-pal__in') && e.key.length === 1) S('type', { v: 0.8 });
    }, true);

    /* contact gate (mission.js) */
    var ms = $('#mission');
    obs(ms, { attributes: true, attributeOldValue: true, attributeFilter: ['data-state'] }, function (l) {
      var st = ms.getAttribute('data-state');
      if (st === 'running') S('verify', { v: 0.8 });
      else if (st === 'blocked') S('blocked');
      else if (st === 'approved' || st === 'ready') S('approve');
    });
    var mc = $('#msChecks'), mcN = 0;
    obs(mc, ao({ subtree: true }), function (l) {
      onClassAdded(l, 'is-pass', function () { S('check', { i: mcN++ % 4 }); });
      onClassAdded(l, 'is-fail', function () { S('blocked', { v: 0.8 }); });
      onClassAdded(l, 'is-run', function () { if (mcN > 3) mcN = 0; });
    });

    /* homage terminal: typing ticks, throttled and only while the section is on screen */
    var hm = $('#homage'), hmVis = false, lastType = 0;
    if (hm) {
      if (win.IntersectionObserver) new IntersectionObserver(function (en) { hmVis = en[0].isIntersecting; }).observe(hm); else hmVis = true;
      obs(hm, { childList: true, subtree: true, characterData: true }, function () {
        if (!hmVis) return;
        var t = performance.now(); if (t - lastType < 85) return;
        lastType = t; S('type', { v: 0.7 });
      });
    }
  }

  function watchOpen(el, onName, offName) {
    if (el.__snw) return; el.__snw = 1;
    obs(el, AO, function (l) {
      onClassAdded(l, 'is-open', function () { S(onName); });
      onClassRemoved(l, 'is-open', function () { S(offName, { v: 0.8 }); });
    });
    if (hasCls(el, 'is-open')) S(onName);
  }

  var chatT = 0;
  function chatter(n, gap) {
    clearInterval(chatT);
    var i = 0;
    chatT = setInterval(function () {
      if (!enabled || ++i > n) { clearInterval(chatT); return; }
      S('decrypt');
    }, gap);
  }

  /* ---------------------------------------------------------------- interludes */
  var scenes = [];                         // [{el, key, lastP, fired:{}, beds:{}}]
  var visible = [];
  var rafId = 0;

  function beatsFor(key) {
    var b = [], i;
    switch (key) {
      case 'launch': b.push([0.065, 'check', { i: 0 }], [0.13, 'check', { i: 1 }], [0.195, 'check', { i: 2 }], [0.2, 'ignition']); break;
      case 'handoff': b.push([0.45, 'slam'], [0.5, 'check', { i: 0 }], [0.56, 'check', { i: 1 }], [0.62, 'check', { i: 2 }], [0.68, 'check', { i: 3 }], [0.76, 'approve']); break;
      case 'hangar': b.push([0.015, 'servo']); for (i = 0; i < 8; i++) b.push([0.08 + i * 0.105, 'baypass']); break;
      case 'breach': b.push([0.25, 'klaxon']); for (i = 0; i < 6; i++) b.push([0.5 + i * 0.05, 'clunk']); break;
      case 'rewind': b.push([0.88, 'stamp']); break;
      case 'powerup': b.push([0.228, 'thunk']); for (i = 0; i < 14; i++) b.push([0.27 + i * 0.018, 'relay']); break;
      case 'warp': b.push([0.8, 'flashburst']); break;
      case 'bell': b.push([0.475, 'bell'], [0.52, 'bell', { v: 0.85 }], [0.7, 'jab']); break;
      case 'transmit':
        b.push([0.08, 'servo', { v: 0.7 }]);
        for (i = 0; i < 10; i++) b.push([0.29 + i * 0.018, 'chirp']);
        for (i = 0; i < 9; i++) b.push([0.5 + i * 0.03, 'chirp', { v: 0.8 }]);
        b.push([0.75, 'ack']); break;
      default: break;
    }
    return b;
  }
  function bedFor(st, key, p) {
    var B = st.beds;
    if (key === 'launch') {
      var lv = sm(0.19, 0.3, p) * (1 - sm(0.6, 0.86, p));
      if (!B.launch && lv > 0.01) B.launch = bed({ n: { type: 'lowpass', f0: 120, f1: 1100, q: 0.7, vol: 0.9 }, o: { type: 'sine', f0: 42, f1: 62, vol: 0.7 } });
      if (B.launch) B.launch.set(0.28 * lv, sm(0.2, 0.6, p), 0.1);
    } else if (key === 'rewind') {
      var lr = sm(0.1, 0.15, p) * (1 - sm(0.84, 0.88, p));
      if (!B.rewind && lr > 0.01) B.rewind = bed({ n: { type: 'bandpass', f0: 1400, f1: 2400, q: 4, vol: 0.5 }, o: { type: 'sawtooth', f0: 140, f1: 300, vol: 0.12, lp: 600 }, lfo: { f: 17, d: 0.015 } });
      if (B.rewind) B.rewind.set(0.09 * lr, sm(0.12, 0.82, p), 0.1);
    } else if (key === 'warp') {
      var lw = sm(0.14, 0.32, p) * (1 - sm(0.8, 0.84, p));
      if (!B.warp && lw > 0.01) B.warp = bed({ n: { type: 'bandpass', f0: 250, f1: 3600, q: 1.1, vol: 0.9 }, o: { type: 'sine', f0: 70, f1: 380, vol: 0.4 } });
      if (B.warp) B.warp.set(0.2 * lw, Math.pow(p, 1.3), 0.1);
    }
    for (var k in B) if (B[k] && B[k].dead) delete B[k];
  }
  function endBeds(st) { for (var k in st.beds) if (st.beds[k]) st.beds[k].stop(0.3); st.beds = {}; }

  function readP(st) {
    var stage = st.stage; if (!stage) { stage = st.stage = st.el.querySelector('.il__stage'); if (!stage) return null; }
    var v = parseFloat(stage.style.getPropertyValue('--p'));
    return isNaN(v) ? null : v;
  }
  function loop() {
    rafId = 0;
    if (!enabled || !running() || !visible.length) { visible.forEach(endBeds); return; }
    for (var i = 0; i < visible.length; i++) {
      var st = visible[i], p = readP(st);
      if (p == null) continue;
      if (st.lastP == null) { st.lastP = p; continue; }
      var prev = st.lastP;
      if (p > prev && p - prev < 0.35) {
        var beats = st.beats || (st.beats = beatsFor(st.key));
        for (var b = 0; b < beats.length; b++) {
          var bt = beats[b];
          if (prev < bt[0] && p >= bt[0]) {
            var o = bt[2] || {}, oo = { v: o.v, i: o.i };
            S(bt[1], oo);
          }
        }
      }
      st.lastP = p;
      bedFor(st, st.key, p);
    }
    rafId = requestAnimationFrame(loop);
  }
  function kick() { if (!rafId && enabled && visible.length) rafId = requestAnimationFrame(loop); }

  function hookInterludes() {
    var els = doc.querySelectorAll('.interlude[data-scene]');
    if (!els.length) return;
    for (var i = 0; i < els.length; i++) scenes.push({ el: els[i], key: els[i].getAttribute('data-scene'), lastP: null, beds: {}, stage: null, beats: null });
    if (!win.IntersectionObserver) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        var st = null; for (var k = 0; k < scenes.length; k++) if (scenes[k].el === e.target) st = scenes[k];
        if (!st) return;
        var idx = visible.indexOf(st);
        if (e.isIntersecting && idx < 0) { st.lastP = null; visible.push(st); }
        else if (!e.isIntersecting && idx >= 0) { visible.splice(idx, 1); endBeds(st); }
      });
      kick();
    }, { threshold: 0 });
    scenes.forEach(function (s) { io.observe(s.el); });
    // re-arm the loop whenever sound is turned on
    win.addEventListener('scroll', kick, { passive: true });
  }

  /* ---------------------------------------------------------------- init */
  function init() {
    mount();
    hookPointer();
    hookSite();
    hookInterludes();
    if (lsGet() === '1' && AC) armFromStorage();
    // cipher chip is created by cipher.js on init: re-hook a moment later if it did not exist
    setTimeout(function () {
      var chip = doc.querySelector('#cf-chip');
      if (chip && !chip.__snw) {
        chip.__snw = 1;
        obs(chip, AO, function (l) { onClassAdded(l, 'on', function () { chatter(8, 55); }); onClassAdded(l, 'ok', function () { chatter(10, 40); }); });
      }
      var st = doc.querySelector('#cx-sec .cx-stxt');
      if (st && !st.__snw) { st.__snw = 1; obs(st, { childList: true }, function () { if (st.firstChild) chatter(14, 42); }); }
    }, 1500);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
