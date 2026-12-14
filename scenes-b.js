/* Interlude scenes B: powerup, warp, bell, transmit. Scroll-scrubbed (p 0..1), canvas + DOM. */
(function () {
  'use strict';
  var doc = document;
  window.Scenes = window.Scenes || {};

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function frac(x) { return x - Math.floor(x); }
  function mk(tag, cls, parent, html) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  function pal() {
    var s = getComputedStyle(doc.documentElement);
    function g(n, f) { return (s.getPropertyValue(n) || '').trim() || f; }
    return {
      ink: g('--ink', '#0b0b0a'), ink3: g('--ink-3', '#1a1a17'), bone: g('--bone', '#e9e5da'),
      dim: g('--dim', '#8b8779'), faint: g('--faint', '#4a4840'), signal: g('--signal', '#ff4f1a'),
      amber: g('--amber', '#f2b300'),
      fd: g('--f-display', 'Impact, sans-serif'), fm: g('--f-mono', 'monospace')
    };
  }
  function mkcv(parent) {
    var c = mk('canvas', 'sb-cv', parent), g = c.getContext('2d');
    var o = { c: c, g: g, w: 1, h: 1, dpr: 1 };
    o.size = function () {
      var w = parent.clientWidth || window.innerWidth, h = parent.clientHeight || window.innerHeight;
      o.dpr = Math.min(2, window.devicePixelRatio || 1);
      o.w = w; o.h = h;
      c.width = Math.round(w * o.dpr); c.height = Math.round(h * o.dpr);
    };
    o.begin = function () { g.setTransform(o.dpr, 0, 0, o.dpr, 0, 0); g.clearRect(0, 0, o.w, o.h); g.globalAlpha = 1; };
    o.size();
    return o;
  }
  function setT(el, s) { if (el._t !== s) { el._t = s; el.style.transform = s; } }
  function setO(el, v) { v = Math.round(v * 100) / 100; if (el._o !== v) { el._o = v; el.style.opacity = v; } }
  function setTx(el, s) { if (el._x !== s) { el._x = s; el.textContent = s; } }
  function eob(u) { var c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); }

  /* =====================================================================
     1. POWER-UP
     ===================================================================== */
  var NAMES = ['LANGGRAPH', 'PYTORCH', 'FAISS', 'FASTAPI', 'DOCKER', 'LLAMA.CPP', 'REDIS', 'MCP', 'POSTGRES', 'PYDANTIC', 'CUDA', 'GIT'];

  function powerup(el) {
    var C = pal(), root = mk('div', 'sb-root', el), cv = mkcv(root);
    var title = mk('div', 'sb-pu-title', el, '<span>TOOLS OF</span><span>THE TRADE<b>.</b></span>');
    var flash = mk('div', 'sb-flash', el);
    var small = false, cols = 4, rows = 3, rx = 0, ry = 0, rw = 0, rh = 0, gap = 10, mw = 0, mh = 0, hy = 0;

    function lay() {
      var w = cv.w, h = cv.h; small = w < 600;
      cols = small ? 2 : 4; rows = small ? 4 : 3; gap = small ? 8 : 12;
      rx = w * (small ? 0.05 : 0.06); rw = w - rx * 2;
      ry = h * 0.27; rh = h * (small ? 0.57 : 0.56);
      mw = (rw - gap * (cols - 1)) / cols; mh = (rh - gap * (rows - 1)) / rows;
      hy = h * 0.2;
    }
    lay();

    function flick(p, on, seed, tm) {
      var d = (p - on) / 0.06;
      if (d < 0) return 0;
      if (d < 1) return hash(Math.floor(p * 520) + seed * 13) < d * 0.8 + 0.08 ? 1 : 0.12;
      var a = 0.9 + 0.1 * hash(Math.floor(tm / 70) + seed);
      if (hash(Math.floor(tm / 420) + seed * 3) > 0.975) a *= 0.45;
      return a;
    }

    function drawSwitch(g, S, f, hot, lw) {
      g.lineWidth = lw; g.strokeStyle = C.bone;
      g.globalAlpha *= 1;
      var a0 = g.globalAlpha;
      g.fillStyle = C.ink; g.fillRect(-S / 2, -S * 0.75, S, S * 1.5);
      g.globalAlpha = a0 * 0.6; g.strokeRect(-S / 2, -S * 0.75, S, S * 1.5);
      g.globalAlpha = a0 * 0.3; g.strokeRect(-S / 2 + S * 0.05, -S * 0.75 + S * 0.05, S * 0.9, S * 1.4);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
        g.beginPath(); g.arc(q[0] * S * 0.4, q[1] * S * 0.66, S * 0.03, 0, 6.283); g.stroke();
      });
      g.globalAlpha = a0 * 0.4; g.strokeRect(-S * 0.1, -S * 0.4, S * 0.2, S * 0.8);
      // lever
      var ty = lerp(S * 0.34, -S * 0.34, f);
      g.globalAlpha = a0 * 0.9;
      g.beginPath(); g.moveTo(-S * 0.035, 0); g.lineTo(-S * 0.035, ty); g.moveTo(S * 0.035, 0); g.lineTo(S * 0.035, ty); g.stroke();
      g.beginPath(); g.arc(0, 0, S * 0.07, 0, 6.283); g.stroke();
      g.fillStyle = hot ? C.signal : C.ink; g.strokeStyle = hot ? C.signal : C.bone;
      g.beginPath(); g.arc(0, ty, S * 0.12, 0, 6.283); g.fill(); g.stroke();
      // labels
      g.font = '500 ' + Math.max(8, S * 0.075) + 'px ' + C.fm; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = hot ? C.signal : C.dim; g.globalAlpha = a0 * (hot ? 1 : 0.5);
      g.fillText('ON', 0, -S * 0.56);
      g.fillStyle = hot ? C.dim : C.bone; g.globalAlpha = a0 * (hot ? 0.4 : 0.8);
      g.fillText('OFF', 0, S * 0.56);
    }

    function mod(g, i, x, y, w, h, lt, p, tm) {
      var on = lt > 0;
      g.lineWidth = 1; g.strokeStyle = C.bone;
      g.globalAlpha = on ? 0.22 + 0.2 * lt : 0.1;
      g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      // header rule
      g.beginPath(); g.moveTo(x, y + 32); g.lineTo(x + w, y + 32); g.stroke();
      // neon name
      var a = on ? flick(p, p - lt * 0.17, i + 1, tm) : 0;
      g.font = '800 ' + (small ? 18 : 23) + 'px ' + C.fd; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      if (g.letterSpacing !== undefined) g.letterSpacing = '1px';
      g.globalAlpha = 0.16; g.fillStyle = C.bone; g.fillText(NAMES[i], x + 10, y + 24);
      if (a > 0) {
        g.globalAlpha = a; g.fillStyle = C.signal; g.fillText(NAMES[i], x + 10, y + 24);
        g.globalAlpha = a * 0.3; g.fillStyle = C.bone; g.fillText(NAMES[i], x + 10, y + 24);
      }
      if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
      // LED
      g.globalAlpha = on ? (lt > 0.5 ? (hash(Math.floor(tm / 260) + i) > 0.3 ? 1 : 0.25) : 1) : 0.15;
      g.fillStyle = on ? C.signal : C.bone; g.fillRect(x + w - 16, y + 12, 6, 6);

      var bx = x + 10, by = y + 42, bw = w - 20, bh = h - 52, k, r, c, n;
      var t = i % 4;
      if (t === 0) {
        var nc = small ? 8 : 12, nr = Math.max(2, Math.floor(bh / 13)), cs = bw / nc, cs2 = bh / nr;
        for (r = 0; r < nr; r++) for (c = 0; c < nc; c++) {
          var lit = ((c + r * 0.35) / nc) < lt * 1.15;
          if (lit && lt > 0.85 && hash(Math.floor(tm / 150) + c * 13 + r * 7 + i) < 0.4) lit = false;
          g.globalAlpha = lit ? 0.95 : 0.13; g.fillStyle = lit ? C.signal : C.bone;
          g.fillRect(bx + c * cs + 1, by + r * cs2 + 2, Math.max(3, cs - 5), Math.max(3, cs2 - 6));
        }
      } else if (t === 1) {
        var nb = small ? 6 : 8, sg = Math.max(5, Math.floor(bh / 9)), bwid = bw / nb;
        var jump = sm(0, 0.06, lt) * (1 - sm(0.06, 0.32, lt));
        for (k = 0; k < nb; k++) {
          var lvl = Math.max(jump * (0.85 + 0.15 * hash(k + i)), lt * (0.2 + 0.8 * hash(Math.floor(tm / 85) + k * 7 + i * 3)));
          for (n = 0; n < sg; n++) {
            var u = n / sg, lit2 = u < lvl;
            g.globalAlpha = lit2 ? 0.95 : 0.11; g.fillStyle = lit2 && u > 0.7 ? C.signal : C.bone;
            g.fillRect(bx + k * bwid + 1, by + bh - (n + 1) * (bh / sg) + 1, bwid - 4, bh / sg - 3);
          }
        }
      } else if (t === 2) {
        var cx = bx + bw / 2, cy = by + bh * 0.96, R = Math.min(bw * 0.44, bh * 0.92);
        g.lineWidth = 1; g.strokeStyle = C.bone;
        for (n = 0; n <= 10; n++) {
          var an = Math.PI * (0.96 + 1.08 * n / 10), c0 = Math.cos(an), s0 = Math.sin(an), ln = n % 5 === 0 ? 0.16 : 0.09;
          g.globalAlpha = on ? 0.5 : 0.14;
          g.beginPath(); g.moveTo(cx + c0 * R, cy + s0 * R); g.lineTo(cx + c0 * R * (1 - ln), cy + s0 * R * (1 - ln)); g.stroke();
        }
        g.globalAlpha = on ? 0.35 : 0.12; g.beginPath(); g.arc(cx, cy, R, Math.PI * 0.96, Math.PI * 2.04); g.stroke();
        var e = 1 - Math.exp(-6 * lt) * Math.cos(16 * lt);
        var val = 0.72 * e + (lt > 0.95 ? 0.025 * Math.sin(tm / 300 + i) : 0);
        var na = Math.PI * (0.96 + 1.08 * val);
        g.globalAlpha = 1; g.strokeStyle = on ? C.signal : C.faint; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(na) * R * 0.9, cy + Math.sin(na) * R * 0.9); g.stroke();
        g.fillStyle = C.ink; g.strokeStyle = C.bone; g.lineWidth = 1; g.globalAlpha = 0.7;
        g.beginPath(); g.arc(cx, cy, 4, 0, 6.283); g.fill(); g.stroke();
      } else {
        g.lineWidth = 1; g.strokeStyle = C.bone; g.globalAlpha = on ? 0.3 : 0.12; g.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        g.globalAlpha = on ? 0.1 : 0.05;
        g.beginPath();
        for (n = 1; n < 6; n++) { g.moveTo(bx + bw * n / 6, by); g.lineTo(bx + bw * n / 6, by + bh); }
        for (n = 1; n < 3; n++) { g.moveTo(bx, by + bh * n / 3); g.lineTo(bx + bw, by + bh * n / 3); }
        g.stroke();
        if (on) {
          var xm = bw * sm(0, 0.55, lt), amp = bh * 0.38 * sm(0, 0.3, lt), mid = by + bh / 2, yy;
          g.globalAlpha = 1; g.strokeStyle = C.signal; g.lineWidth = 1.5; g.beginPath();
          for (n = 0; n <= xm; n += 2) {
            var uu = n / bw;
            yy = mid + (Math.sin(uu * 15 + tm / 210) * 0.6 + Math.sin(uu * 37 - tm / 130) * 0.3 + Math.sin(uu * 5 + tm / 500) * 0.2) * amp;
            if (n === 0) g.moveTo(bx + n, yy); else g.lineTo(bx + n, yy);
          }
          g.stroke();
          g.fillStyle = C.bone; g.fillRect(bx + xm - 1.5, yy - 1.5, 3, 3);
        }
      }
    }

    function update(p, c) {
      var g = cv.g, w = cv.w, h = cv.h, tm = c.reduced ? 0 : c.t;
      cv.begin();
      var pk = 0.228, since = p - pk;
      var fl = since > 0 && since < 0.05 ? Math.exp(-since * 70) * 0.8 : 0;
      setO(flash, c.reduced ? 0 : fl);
      var shk = since > 0 && since < 0.1 ? 9 * Math.exp(-since * 38) : 0;
      var zoom = 1 + 0.05 * (1 - sm(0.3, 0.55, p)) * sm(0.2, 0.3, p);
      g.save();
      g.translate(w / 2 + (shk ? (hash(Math.floor(p * 700)) - 0.5) * shk : 0), h / 2 + (shk ? (hash(Math.floor(p * 700) + 9) - 0.5) * shk : 0));
      g.scale(zoom, zoom); g.translate(-w / 2, -h / 2);

      var fin = 1 - 0.78 * sm(0.86, 0.94, p);
      // modules
      var i, r, c0;
      var pw = sm(0.3, 0.8, p);
      for (i = 0; i < cols * rows; i++) {
        r = Math.floor(i / cols); c0 = i % cols;
        var tOn = 0.27 + (c0 / Math.max(1, cols - 1)) * 0.2 + r * (small ? 0.05 : 0.06);
        var lt = clamp((p - tOn) / 0.17, 0, 1);
        g.globalAlpha = 1;
        var rack = 0.5 + 0.5 * sm(0.04, 0.24, p);
        g.save();
        mod(g, i, rx + c0 * (mw + gap), ry + r * (mh + gap), mw, mh, lt, p, tm);
        g.restore();
        var dk = 0.72 * (1 - sm(0, 0.22, lt));
        if (dk > 0.01) { g.globalAlpha = dk; g.fillStyle = C.ink; g.fillRect(rx + c0 * (mw + gap) - 1, ry + r * (mh + gap) - 1, mw + 2, mh + 2); }
      }
      g.globalAlpha = 1;
      // fade overlay for end dim: redraw ink with alpha over modules
      if (fin < 1) { g.globalAlpha = 1 - fin; g.fillStyle = C.ink; g.fillRect(0, ry - 6, w, rh + 12); g.globalAlpha = 1; }

      // master switch
      var S = Math.min(w * 0.34, h * 0.2), ss = small ? 34 : 40;
      var tt = sm(0.3, 0.4, p), f;
      if (p < 0.17) f = 0; else if (p < 0.215) f = 0.22 * sm(0.17, 0.215, p); else if (p < 0.24) f = 0.22 + 0.78 * eob((p - 0.215) / 0.025); else f = 1;
      var swA = sm(0.04, 0.14, p) * fin;
      var hx = rx + ss * 0.55, sx = lerp(w / 2, hx, tt), sy = lerp(h / 2 - S * 0.05, hy, tt), sc = lerp(1, ss / S, tt);
      g.save(); g.translate(sx, sy); g.scale(sc, sc);
      g.globalAlpha = swA; drawSwitch(g, S, f, f > 0.95, 1.3 / sc);
      // burst ticks
      if (since > 0 && since < 0.06 && tt < 0.5) {
        g.globalAlpha = Math.exp(-since * 55); g.strokeStyle = C.signal; g.lineWidth = 1.5 / sc;
        g.beginPath();
        for (i = 0; i < 14; i++) {
          var an = i / 14 * 6.283 + 0.2, r0 = S * (0.78 + since * 6), r1 = r0 + S * 0.16;
          g.moveTo(Math.cos(an) * r0, Math.sin(an) * r0 * 1.1); g.lineTo(Math.cos(an) * r1, Math.sin(an) * r1 * 1.1);
        }
        g.stroke();
      }
      g.restore();
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      var capA = sm(0.1, 0.16, p) * (1 - sm(0.29, 0.34, p));
      g.font = '500 ' + (small ? 11 : 13) + 'px ' + C.fm;
      if (g.letterSpacing !== undefined) g.letterSpacing = '2px';
      g.fillStyle = C.bone; g.globalAlpha = capA * 0.9;
      g.fillText(f > 0.9 ? 'MASTER · ON' : 'MASTER · OFF → ON', w / 2, h / 2 - S * 0.05 + S * 0.75 + 34);
      g.fillStyle = f > 0.9 ? C.signal : C.dim; g.globalAlpha = capA * 0.8;
      g.fillText(f > 0.9 ? 'STATUS · LIVE' : 'STATUS · COLD', w / 2, h / 2 - S * 0.05 + S * 0.75 + 54);

      // header: label + power bar + status
      var hA = sm(0.34, 0.42, p) * fin;
      if (hA > 0) {
        var bx0 = hx + ss * 0.9 + 14, bx1 = rx + rw, by0 = hy + 4;
        g.textAlign = 'left'; g.globalAlpha = hA; g.fillStyle = C.dim;
        g.font = '500 ' + (small ? 10 : 11) + 'px ' + C.fm;
        g.fillText('MASTER · ON', bx0, hy - 12);
        g.textAlign = 'right'; g.fillStyle = C.bone;
        g.fillText('POWER ' + Math.round(pw * 100) + '%', bx1, hy - 12);
        g.strokeStyle = C.bone; g.globalAlpha = hA * 0.4; g.lineWidth = 1; g.strokeRect(bx0 + 0.5, by0 + 0.5, bx1 - bx0 - 1, 9);
        g.globalAlpha = hA; g.fillStyle = C.signal; g.fillRect(bx0 + 2, by0 + 2, (bx1 - bx0 - 4) * pw, 6);
        // segment ticks
        g.fillStyle = C.ink; g.globalAlpha = hA * 0.9;
        for (i = 1; i < 40; i++) g.fillRect(bx0 + (bx1 - bx0) * i / 40, by0 + 2, 1, 6);
        var ok = sm(0.8, 0.84, p);
        g.textAlign = 'left'; g.globalAlpha = hA; g.fillStyle = ok > 0.5 ? C.bone : C.dim;
        g.fillText(ok > 0.5 ? 'ALL INSTRUMENTS NOMINAL' : 'BRINGING INSTRUMENTS ONLINE …', bx0, by0 + 28);
        if (ok > 0.5) { g.fillStyle = C.signal; g.fillRect(bx1 - 8, by0 + 20, 8, 8); }
      }
      if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
      g.restore();

      // title
      var tA = sm(0.9, 0.97, p);
      setO(title, tA);
      setT(title, 'translate(-50%,calc(-50% + ' + ((1 - tA) * 24).toFixed(1) + 'px))');
    }
    return { update: update, resize: function () { cv.size(); lay(); } };
  }
  window.Scenes.powerup = { mount: function (el) { return powerup(el); } };

    /* =====================================================================
     2. WARP — dive into the caret, fly through a tunnel of code
     ===================================================================== */
  var TOK = ['def', 'await', '=>', '{', '}', 'tool_use', 'assert', 'return', '⏎', 'async', 'yield', 'None', '()', '::', 'if', 'else', 'import', 'raise', '0x1f', '->', '&&', 'state', 'plan', 'agent', '==', ';', 'self', 'try:'];
  var CODE = [
    [['async def ', 'k'], ['propose', 'b'], ['(state):', 'b']],
    [['plan = ', 'b'], ['await ', 'k'], ['model.invoke(state)', 'b']],
    [['assert ', 'k'], ['policy.allows(plan)', 'b']],
    [['for step in plan.steps:', 'b']],
    [['    result = ', 'b'], ['await ', 'k'], ['tool_use(step)', 'b']],
    [['return ', 'k'], ['Decision(ok=True, trace=trace)', 'b']],
    [['if not ', 'k'], ['gate.check(action): ', 'b'], ['raise ', 'k'], ['Denied', 'b']],
    [['const ', 'k'], ['run = (s) => agent.step(s);', 'b']]
  ];

  function warp(el) {
    var C = pal(), root = mk('div', 'sb-root', el), cv = mkcv(root);
    var hud = mk('div', 'sb-wp-hud', el, '<b>COMPILING…</b><span class="sb-wp-bar"><i></i></span><em></em>');
    var hudBar = hud.querySelector('i'), hudTx = hud.querySelector('em');
    var title = mk('div', 'sb-wp-title', el, '<span>BUILT WITH</span><span>AGENTS<b></b></span>');
    var flash = mk('div', 'sb-flash sb-flash--hot', el);
    var small = false, N = 150, f = 400, cx = 0, cy = 0;
    var tk = [], i, lines = [];
    var AX = 0.55, AY = 1.0;
    for (i = 0; i < 160; i++) {
      var wall = hash(i * 3.1) < 0.72, side, x, y;
      if (wall) {
        var per = (AX + AY) * 2, u = hash(i * 7.7) * per;
        if (u < AX * 2) { x = u - AX; y = hash(i * 1.3) < 0.5 ? -AY : AY; }
        else { y = (u - AX * 2) / 2 - AY * 0 - (u - AX * 2) / 2 + (hash(i * 5.9) * 2 - 1) * AY; x = hash(i * 1.9) < 0.5 ? -AX : AX; }
        x *= 0.94; y *= 0.94;
      } else { x = (hash(i * 2.7) * 2 - 1) * AX * 0.85; y = (hash(i * 4.1) * 2 - 1) * AY * 0.85; }
      tk.push({ x: x, y: y, z0: hash(i * 9.9), t: TOK[Math.floor(hash(i * 6.1) * TOK.length)], s: 0.7 + hash(i * 8.3) * 0.9, hot: hash(i * 2.2) < 0.16, z: 1 });
    }
    for (i = 0; i < CODE.length; i++) {
      lines.push({ x: (i % 2 ? 1 : -1) * (0.18 + hash(i * 4.4) * 0.22), y: (hash(i * 5.5) * 2 - 1) * 0.55, z0: i / CODE.length, parts: CODE[i], w: 0 });
    }
    var order = [];
    for (i = 0; i < tk.length; i++) order.push(i);
    function cmp(a, b) { return tk[b].z - tk[a].z; }
    function lay() { small = cv.w < 600; N = small ? 90 : 160; f = Math.min(cv.w, cv.h) * 0.55; cx = cv.w / 2; cy = cv.h / 2; }
    lay();
    function camAt(p) { return 16 * Math.pow(p, 2.3); }
    var lastHud = '';

    function update(p, c) {
      var g = cv.g, w = cv.w, h = cv.h, tm = c.reduced ? 0 : c.t;
      cv.begin();
      var cam = camAt(p), spd = 16 * 2.3 * Math.pow(p, 1.3);
      var streak = clamp(0.004 + spd * 0.0042 + Math.abs(c.vel || 0) * 0.00003, 0, 0.5);
      var tunnel = sm(0.16, 0.34, p) * (1 - sm(0.8, 0.84, p));
      var shk = tunnel * (0.5 + 3 * sm(0.5, 0.8, p)), ox = (hash(Math.floor(p * 900)) - 0.5) * shk, oy = (hash(Math.floor(p * 900) + 5) - 0.5) * shk;
      var roll = 0.06 * Math.sin(p * 9) * sm(0.35, 0.5, p) * (1 - sm(0.76, 0.82, p));
      g.save();
      g.translate(cx + ox, cy + oy); g.rotate(roll); g.translate(-cx, -cy);

      // ---------- caret
      var e = sm(0.1, 0.42, p), s = Math.exp(Math.log(small ? 110 : 70) * e);
      if (s < (small ? 100 : 60)) {
        var ch = h * (small ? 0.05 : 0.085) * s, cw = ch * 0.5;
        var blink = c.reduced ? 1 : (p < 0.14 ? (Math.floor(tm / 520) % 2 ? 0.0 : 1) : 1);
        g.save();
        g.lineWidth = 1.5; g.strokeStyle = C.bone;
        var fa = (1 - sm(0.12, 0.3, p)) * blink;
        if (fa > 0) { g.globalAlpha = fa; g.fillStyle = C.signal; g.fillRect(cx - cw / 2, cy - ch / 2, cw, ch); }
        g.globalAlpha = 0.9 * (1 - sm(0.36, 0.42, p)); g.strokeRect(cx - cw / 2, cy - ch / 2, cw, ch);
        // prompt
        g.font = '500 ' + (ch * 0.5) + 'px ' + C.fm; g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillStyle = C.dim;
        g.globalAlpha = 0.9 * (1 - sm(0.2, 0.4, p));
        g.fillText(small ? '$' : '~/agents $', cx - cw * 1.2, cy);
        // frame ticks (corner brackets of the caret)
        g.restore();
      }
      // ---------- tunnel
      if (tunnel > 0) {
        // rings (rect cross-sections)
        g.lineWidth = 1; g.strokeStyle = C.bone;
        var k, z;
        for (k = 0; k < 12; k++) {
          z = frac(k / 12 - cam * 0.5);
          z = 0.04 + z * 0.96;
          var ra = f / z;
          g.globalAlpha = tunnel * 0.42 * (1 - z) * sm(0.97, 0.8, z);
          g.strokeRect(cx - AX * ra, cy - AY * ra, AX * 2 * ra, AY * 2 * ra);
        }
        // warp streaks (radial)
        var wa = sm(0.5, 0.78, p) * tunnel;
        if (wa > 0.02) {
          g.strokeStyle = C.bone; g.lineWidth = 1;
          for (k = 0; k < 46; k++) {
            var an = hash(k * 1.37) * 6.283, zz = 0.04 + frac(hash(k * 2.9) - cam * 1.3) * 0.96;
            var r1 = f * 0.7 / zz, r2 = f * 0.7 / (zz + streak * 1.8 + 0.01);
            g.globalAlpha = wa * 0.5 * (1 - zz);
            g.beginPath(); g.moveTo(cx + Math.cos(an) * r2, cy + Math.sin(an) * r2 * 0.8); g.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1 * 0.8); g.stroke();
          }
        }
        // far vanishing glow-free marker: converging rails
        g.globalAlpha = tunnel * 0.12; g.beginPath();
        var rl = [[-AX, -AY], [AX, -AY], [-AX, AY], [AX, AY]];
        for (k = 0; k < 4; k++) { g.moveTo(cx + rl[k][0] * f * 0.9, cy + rl[k][1] * f * 0.9); g.lineTo(cx + rl[k][0] * f * 14, cy + rl[k][1] * f * 14); }
        g.stroke();
        // tokens
        g.textAlign = 'center'; g.textBaseline = 'middle';
        for (i = 0; i < N; i++) { tk[i].z = 0.03 + frac(tk[i].z0 - cam) * 0.97; }
        var ord = order; if (ord.length !== N) { ord = order.slice(0, N); }
        ord.sort(cmp);
        for (var q = 0; q < N; q++) {
          var o = tk[ord[q]]; z = o.z;
          var pr = f / z, sx = cx + o.x * pr, sy = cy + o.y * pr;
          if (sx < -200 || sx > w + 200 || sy < -200 || sy > h + 200) continue;
          var fs = 0.027 * pr * o.s;
          if (fs > 140) continue;
          var a = tunnel * clamp(1.25 - z * 1.05, 0.05, 1) * sm(1.0, 0.82, z) * sm(0.03, 0.09, z);
          var dz = streak * z * 1.0;
          var sx2 = cx + o.x * f / (z + dz), sy2 = cy + o.y * f / (z + dz);
          var len = Math.hypot(sx - sx2, sy - sy2);
          g.globalAlpha = a; g.fillStyle = o.hot ? C.signal : C.bone; g.strokeStyle = g.fillStyle;
          if (len > fs * 1.2) {
            g.lineWidth = Math.max(1, fs * 0.09);
            g.beginPath(); g.moveTo(sx2, sy2); g.lineTo(sx, sy); g.stroke();
            g.globalAlpha = a * 0.7;
          }
          if (fs < 3.5) { g.fillRect(sx - 1, sy - 1, 2, 2); }
          else { g.font = '500 ' + fs.toFixed(1) + 'px ' + C.fm; g.fillText(o.t, sx, sy); }
        }
        // close-up lines of real code
        for (i = 0; i < lines.length; i++) {
          var L = lines[i]; z = 0.06 + frac(L.z0 - cam * 0.62) * 0.94;
          var pr2 = f / z, fs2 = 0.024 * pr2;
          var a2 = tunnel * sm(0.75, 0.5, z) * sm(0.06, 0.14, z) * sm(0.2, 0.34, p);
          if (a2 <= 0.01 || fs2 > 120) continue;
          g.font = '500 ' + fs2.toFixed(1) + 'px ' + C.fm; g.textAlign = 'left'; g.textBaseline = 'middle';
          var lx = cx + L.x * pr2 - (L.x > 0 ? 0 : 0), ly = cy + L.y * pr2;
          if (!L.w || L.fs !== Math.round(fs2)) {
            L.fs = Math.round(fs2); L.w = 0;
            for (k = 0; k < L.parts.length; k++) L.w += g.measureText(L.parts[k][0]).width;
          }
          var xx = L.x > 0 ? lx : lx - L.w * 0.9; xx = lx - L.w * (L.x > 0 ? 0 : 1) * 0.6;
          var wc = Math.min(1, Math.max(0.1, L.w / (fs2 * 20))); void wc;
          var streakLen = Math.min(w * 0.4, streak * pr2 * 0.5);
          for (k = 0; k < L.parts.length; k++) {
            g.globalAlpha = a2; g.fillStyle = L.parts[k][1] === 'k' ? C.signal : C.bone;
            g.fillText(L.parts[k][0], xx, ly);
            xx += g.measureText(L.parts[k][0]).width;
          }
          if (streakLen > 4) {
            g.globalAlpha = a2 * 0.5; g.strokeStyle = C.bone; g.lineWidth = 1;
            g.beginPath(); g.moveTo(lx - streakLen * (L.x > 0 ? -0.2 : 1), ly + fs2 * 0.7); g.lineTo(lx + (L.x > 0 ? streakLen : 0), ly + fs2 * 0.7); g.stroke();
          }
        }
      }
      g.restore();
      g.globalAlpha = 1;

      // ---------- HUD
      var hA = sm(0.4, 0.46, p) * (1 - sm(0.74, 0.79, p));
      setO(hud, hA);
      if (hA > 0.01) {
        var pc = Math.round(sm(0.42, 0.76, p) * 100);
        setT(hudBar, 'scaleX(' + (pc / 100) + ')');
        var tx = 'TOKENS ' + (Math.round(p * 48213)).toLocaleString('en-US') + ' · AGENTS 7 · ERRORS 0 · ' + pc + '%';
        setTx(hudTx, tx);
      }
      // ---------- flash
      var fa2 = sm(0.775, 0.822, p) * (1 - sm(0.832, 0.9, p));
      setO(flash, c.reduced ? 0 : fa2);
      // ---------- title
      var ta = sm(0.9, 0.97, p);
      setO(title, ta);
      setT(title, 'translate(-50%,calc(-50% + ' + ((1 - ta) * 20).toFixed(1) + 'px)) scale(' + (1.12 - 0.12 * ta).toFixed(3) + ')');
    }
    return { update: update, resize: function () { cv.size(); lay(); } };
  }
  window.Scenes.warp = { mount: function (el) { return warp(el); } };

    /* =====================================================================
     3. BELL — ROUND SEVEN
     ===================================================================== */
  function bell(el) {
    var C = pal(), root = mk('div', 'sb-root', el), cv = mkcv(root);
    var card = mk('div', 'sb-bl-card', root, '<i class="sb-bl-pole"></i><div class="sb-bl-plate"><span>ROUND</span><b>7</b><em>OF 12 · 3 MIN</em></div>');
    var ding = mk('div', 'sb-bl-ding', root, 'DING');
    var fight = mk('div', 'sb-bl-fight', root, '<div class="sb-bl-t1">PROTECT YOURSELF</div><div class="sb-bl-t2">AT ALL TIMES.</div>');
    var t1 = fight.firstChild, t2 = fight.lastChild;
    var end = mk('div', 'sb-bl-end', root, '<span>SAME DISCIPLINE.</span><span>DIFFERENT ARENA.</span>');
    var flash = mk('div', 'sb-flash', el);
    var cph = 0, sph = 1, D = 4, f = 300, cx = 0, cy = 0, _x = 0, _y = 0;
    function lay() { cx = cv.w / 2; cy = cv.h * 0.5; }
    lay();
    function P(x, y, z) {
      var vv = y * cph - z * sph, dd = D - y * sph - z * cph;
      _x = cx + x * f / dd; _y = cy - vv * f / dd;
    }
    function perim(g, y, hh, u) {
      var cs = [[-hh, -hh], [hh, -hh], [hh, hh], [-hh, hh], [-hh, -hh]], n = clamp(u, 0, 1) * 4, k;
      if (n <= 0) return;
      P(cs[0][0], y, cs[0][1]); g.beginPath(); g.moveTo(_x, _y);
      for (k = 0; k < 4 && n > 0; k++) {
        var t = Math.min(1, n);
        P(lerp(cs[k][0], cs[k + 1][0], t), y, lerp(cs[k][1], cs[k + 1][1], t)); g.lineTo(_x, _y); n -= 1;
      }
      g.stroke();
    }
    function ringScene(g, p, a, tm) {
      var k;
      g.lineWidth = 1; g.strokeStyle = C.bone;
      // apron + floor
      g.globalAlpha = a * 0.22; perim(g, 0, 1.32, sm(0.0, 0.1, p)); perim(g, -0.02, 1.5, sm(0.02, 0.12, p));
      g.globalAlpha = a * 0.7; perim(g, 0, 1, sm(0.02, 0.12, p));
      // canvas centre mark
      var mk0 = sm(0.1, 0.2, p);
      if (mk0 > 0) {
        g.globalAlpha = a * 0.5 * mk0; g.strokeStyle = C.signal; g.beginPath();
        for (k = 0; k <= 48; k++) { var an = k / 48 * 6.283; P(Math.cos(an) * 0.38, 0, Math.sin(an) * 0.38); if (k) g.lineTo(_x, _y); else g.moveTo(_x, _y); }
        g.stroke(); g.strokeStyle = C.bone;
        g.globalAlpha = a * 0.25 * mk0; g.beginPath();
        P(-0.38, 0, 0); g.moveTo(_x, _y); P(0.38, 0, 0); g.lineTo(_x, _y); P(0, 0, -0.38); g.moveTo(_x, _y); P(0, 0, 0.38); g.lineTo(_x, _y); g.stroke();
      }
      // ropes
      for (k = 0; k < 3; k++) {
        g.globalAlpha = a * 0.85; g.strokeStyle = k === 1 ? C.signal : C.bone;
        perim(g, 0.2 + k * 0.17, 1, sm(0.04 + k * 0.03, 0.22 + k * 0.03, p));
      }
      // posts
      var pu = sm(0.05, 0.16, p);
      g.strokeStyle = C.bone; g.globalAlpha = a * 0.9 * pu;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q, ci) {
        P(q[0], 0, q[1]); var x0 = _x, y0 = _y; P(q[0], 0.58 * pu, q[1]);
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(_x, _y); g.stroke();
        g.fillStyle = ci % 2 ? C.bone : C.signal; g.fillRect(_x - 4, _y - 4, 8, 8);
        g.beginPath(); g.arc(x0, y0, 5, 0, 6.283); g.stroke();
      });
      // spotlight
      var rs = 0.95 * sm(0.12, 0.3, p), sa = sm(0.1, 0.2, p);
      if (rs > 0.01) {
        P(0, 2.5, 0); var lx = _x, ly = _y;
        var pts = [];
        for (k = 0; k < 56; k++) { var a2 = k / 56 * 6.283; P(Math.cos(a2) * rs, 0, Math.sin(a2) * rs); pts.push(_x, _y); }
        g.globalAlpha = a * 0.07 * sa; g.fillStyle = C.bone; g.beginPath();
        for (k = 0; k < 56; k++) { if (k) g.lineTo(pts[k * 2], pts[k * 2 + 1]); else g.moveTo(pts[0], pts[1]); }
        g.closePath(); g.fill();
        g.globalAlpha = a * 0.5 * sa; g.stroke();
        g.globalAlpha = a * 0.28 * sa; g.beginPath();
        for (k = 0; k < 56; k += 7) { g.moveTo(lx, ly); g.lineTo(pts[k * 2], pts[k * 2 + 1]); }
        g.stroke();
        g.fillStyle = C.bone; g.globalAlpha = a * 0.9 * sa; g.beginPath(); g.arc(lx, ly, 6, 0, 6.283); g.fill();
        g.strokeStyle = C.bone; g.globalAlpha = a * 0.5 * sa; g.beginPath(); g.arc(lx, ly, 12, 0, 6.283); g.stroke();
      }
    }
    function drawBell(g, B, ang) {
      g.save(); g.translate(0, -B * 1.1); g.rotate(ang); g.translate(0, B * 1.1);
      g.lineWidth = 1.8; g.strokeStyle = C.bone; g.fillStyle = C.ink;
      g.beginPath();
      g.moveTo(-B * 1.3, B * 0.85);
      g.bezierCurveTo(-B * 1.2, B * 0.3, -B * 0.95, -B * 0.95, 0, -B * 0.95);
      g.bezierCurveTo(B * 0.95, -B * 0.95, B * 1.2, B * 0.3, B * 1.3, B * 0.85);
      g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-B * 1.4, B * 0.85); g.lineTo(B * 1.4, B * 0.85); g.lineTo(B * 1.4, B * 1.0); g.lineTo(-B * 1.4, B * 1.0); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = C.signal; g.beginPath(); g.moveTo(-B * 1.08, B * 0.4); g.lineTo(B * 1.08, B * 0.4); g.stroke();
      g.strokeStyle = C.bone; g.beginPath(); g.arc(0, -B * 1.08, B * 0.14, 0, 6.283); g.stroke();
      g.fillStyle = C.bone; g.beginPath(); g.arc(0, B * 1.2, B * 0.17, 0, 6.283); g.fill();
      g.restore();
    }
    function glove(g, U, fillIt, lw) {
      g.save(); g.scale(U, U);
      g.lineWidth = lw / U; g.lineJoin = 'round';
      function rr(x, y, w, h, r) {
        g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
        g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
      }
      // cuff
      rr(-0.36, 0.38, 0.72, 0.42, 0.06); if (fillIt) { g.fillStyle = C.signal; g.fill(); } g.stroke();
      // thumb
      g.beginPath(); g.ellipse(-0.5, -0.02, 0.13, 0.27, -0.12, 0, 6.283); if (fillIt) { g.fillStyle = C.ink; g.fill(); } g.stroke();
      // fist
      rr(-0.48, -0.58, 0.96, 1.0, 0.3); if (fillIt) { g.fillStyle = C.ink; g.fill(); } g.stroke();
      g.beginPath();
      g.moveTo(-0.24, -0.56); g.lineTo(-0.24, -0.2); g.moveTo(0, -0.58); g.lineTo(0, -0.2); g.moveTo(0.24, -0.56); g.lineTo(0.24, -0.2);
      g.moveTo(-0.46, -0.12); g.quadraticCurveTo(0, -0.02, 0.46, -0.12);
      g.moveTo(-0.34, 0.38); g.lineTo(0.34, 0.38);
      g.stroke();
      g.restore();
    }

    var DINGS = [0.475, 0.52];
    function update(p, c) {
      var g = cv.g, w = cv.w, h = cv.h, tm = c.reduced ? 0 : c.t, i;
      cv.begin(); lay();
      var ph = (88 - 28 * sm(0.04, 0.3, p) + 16 * sm(0.78, 1, p)) * Math.PI / 180;
      cph = Math.cos(ph); sph = Math.sin(ph);
      var ext = Math.min(w * 0.4, h * 0.3);
      D = 4.8 - 1.3 * sm(0.04, 0.3, p) + 0.5 * sm(0.78, 1, p);
      f = ext * D / 1.2;
      var ra = 1 - 0.86 * sm(0.5, 0.56, p) + 0.34 * sm(0.84, 0.96, p);
      var tmm = tm;
      ringScene(g, p, ra, tmm);

      // ---- bell
      var bA = sm(0.447, 0.455, p) * (1 - sm(0.545, 0.56, p));
      var B = Math.min(w, h) * 0.12;
      if (bA > 0.01) {
        var sw = 0, d;
        for (i = 0; i < 2; i++) { d = p - DINGS[i]; if (d > 0) sw += 0.4 * Math.sin(d * 150 + i * 3) * Math.exp(-d * 22); }
        var pop = eob(clamp((p - 0.447) / 0.03, 0, 1));
        g.save(); g.globalAlpha = bA; g.translate(cx, cy - B * 0.1); g.scale(pop, pop);
        drawBell(g, B, sw); g.restore();
        // shockwaves
        for (i = 0; i < 2; i++) {
          for (var j = 0; j < 4; j++) {
            var age = (p - DINGS[i]) / 0.07 - j * 0.14;
            if (age > 0 && age < 1) {
              g.globalAlpha = (1 - age) * 0.85; g.lineWidth = 0.6 + 3.2 * (1 - age);
              g.strokeStyle = j === 0 ? C.bone : C.signal;
              g.beginPath(); g.arc(cx, cy - B * 0.1, B * 0.8 + age * Math.hypot(w, h) * 0.55, 0, 6.283); g.stroke();
            }
          }
        }
      }
      setO(ding, bA > 0.01 ? 1 : 0);
      if (bA > 0.01) {
        setTx(ding, p >= DINGS[1] ? 'DING DING' : p >= DINGS[0] ? 'DING' : '');
        var sd = Math.min(p - DINGS[0] < 0 ? 9 : p - DINGS[0], p >= DINGS[1] ? p - DINGS[1] : 9);
        setT(ding, 'translate(-50%,0) scale(' + (1 + 0.25 * Math.exp(-Math.max(0, sd) * 60)).toFixed(3) + ')');
      }

      // ---- card
      var rise = eob(clamp((p - 0.3) / 0.045, 0, 1)), drop = sm(0.432, 0.452, p);
      var cy1 = (1 - rise) * 120 + drop * 130;
      setO(card, p > 0.298 && p < 0.455 ? 1 : 0);
      setT(card, 'translate(-50%,' + cy1.toFixed(1) + '%) rotate(' + (-2 + (1 - rise) * 6).toFixed(2) + 'deg)');

      // ---- fight
      var tG = clamp((p - 0.615) / 0.085, 0, 1), since = p - 0.7, imp = since >= 0;
      var gA = sm(0.575, 0.6, p);
      var R = Math.hypot(w, h) * 0.55;
      if (gA > 0 && p < 0.77) {
        var Umax = Math.min(w, h) * 2.0, tR = sm(0.705, 0.752, p);
        var U = Math.min(w, h) * (0.04 + 0.05 * sm(0.575, 0.615, p)) + Umax * Math.pow(tG, 3.4);
        var px0 = cx + w * 0.2, py0 = cy + h * 0.16;
        var pxx = lerp(px0, cx, Math.pow(tG, 2)), pyy = lerp(py0, cy + h * 0.06, Math.pow(tG, 2));
        if (imp) { U = lerp(Umax, Math.min(w, h) * 0.12, tR); pxx = lerp(cx, px0, tR); pyy = lerp(cy + h * 0.06, py0, tR); }
        // speed lines
        var sl = tG * (imp ? 1 - sm(0.7, 0.735, p) : 1);
        if (sl > 0.2) {
          g.strokeStyle = C.bone; g.lineWidth = 1.4;
          for (i = 0; i < 38; i++) {
            var an = i / 38 * 6.283 + hash(i) * 0.1, in0 = R * (0.16 + 0.5 * (1 - tG) + hash(i + 3) * 0.2), out = R * (0.9 + hash(i + 9) * 0.5);
            g.globalAlpha = 0.55 * sl * (0.4 + hash(i + 11) * 0.6);
            g.beginPath(); g.moveTo(cx + Math.cos(an) * in0, cy + Math.sin(an) * in0); g.lineTo(cx + Math.cos(an) * out, cy + Math.sin(an) * out); g.stroke();
          }
        }
        // trail ghosts
        if (!imp && tG > 0.02) {
          for (i = 4; i >= 1; i--) {
            var tg = Math.max(0, tG - i * 0.045);
            var Ug = Math.min(w, h) * 0.09 + Umax * Math.pow(tg, 3.4);
            g.save(); g.translate(lerp(px0, cx, Math.pow(tg, 2)), lerp(py0, cy + h * 0.06, Math.pow(tg, 2)));
            g.globalAlpha = 0.28 / i * gA; g.strokeStyle = C.bone; glove(g, Ug, false, 1.5); g.restore();
          }
        }
        g.save(); g.translate(pxx, pyy); g.globalAlpha = gA * (imp ? 1 - tR : 1);
        g.strokeStyle = C.bone; glove(g, U, true, 2 + 3 * tG); g.restore();
      }
      // impact burst
      if (imp && since < 0.06) {
        var ab = Math.exp(-since * 55);
        g.strokeStyle = C.bone; g.lineWidth = 2 + 6 * ab;
        for (i = 0; i < 28; i++) {
          var an2 = i / 28 * 6.283 + hash(i * 2) * 0.12, r0 = R * (0.12 + since * 6 + hash(i + 5) * 0.12), r1 = r0 + R * (0.35 + hash(i + 1) * 0.5);
          g.globalAlpha = ab * 0.9;
          g.beginPath(); g.moveTo(cx + Math.cos(an2) * r0, cy + Math.sin(an2) * r0); g.lineTo(cx + Math.cos(an2) * r1, cy + Math.sin(an2) * r1); g.stroke();
        }
        g.strokeStyle = C.signal; g.lineWidth = 3 + 8 * ab; g.globalAlpha = ab;
        g.beginPath(); g.arc(cx, cy, R * since * 12, 0, 6.283); g.stroke();
      }
      g.globalAlpha = 1;

      // ---- text beats
      var t1a = sm(0.555, 0.565, p) * (1 - sm(0.82, 0.855, p));
      var wipe = 1 - sm(0.558, 0.605, p);
      setO(t1, t1a);
      if (t1._w !== Math.round(wipe * 100)) { t1._w = Math.round(wipe * 100); t1.style.clipPath = 'inset(0 ' + t1._w + '% 0 0)'; }
      var t2k = clamp((p - 0.722) / 0.022, 0, 1);
      setO(t2, p >= 0.722 ? (1 - sm(0.82, 0.855, p)) : 0);
      setT(t2, 'scale(' + (1.45 - 0.45 * (1 - Math.pow(1 - t2k, 3))).toFixed(3) + ')');
      var ea = sm(0.875, 0.94, p);
      setO(end, ea); setT(end, 'translate(-50%,calc(-50% + ' + ((1 - ea) * 18).toFixed(1) + 'px))');

      // ---- flash / shake / recoil
      var fa = 0;
      if (imp && !c.reduced) fa = since < 0.011 ? 1 : since < 0.019 ? 0.5 : since < 0.05 ? 0.5 * (1 - (since - 0.019) / 0.031) : 0;
      setO(flash, fa);
      var shk = 0, sc = 1, rot = 0;
      if (imp && since < 0.12) { shk = 26 * Math.exp(-since * 34); sc = 1 - 0.07 * Math.exp(-since * 22); rot = 0.02 * Math.exp(-since * 20); }
      shk += 3 * Math.pow(tG, 2) * (imp ? 0 : 1);
      for (i = 0; i < 2; i++) { var dd = p - DINGS[i]; if (dd > 0 && dd < 0.08) shk += 7 * Math.exp(-dd * 55); }
      if (c.reduced) { shk = 0; sc = 1; rot = 0; }
      var jx = shk ? (hash(Math.floor(p * 800)) - 0.5) * shk : 0, jy = shk ? (hash(Math.floor(p * 800) + 3) - 0.5) * shk : 0;
      setT(root, 'translate(' + jx.toFixed(1) + 'px,' + jy.toFixed(1) + 'px) scale(' + sc.toFixed(4) + ') rotate(' + rot.toFixed(4) + 'rad)');
    }
    return { update: update, resize: function () { cv.size(); lay(); } };
  }
  window.Scenes.bell = { mount: function (el) { return bell(el); } };

    /* =====================================================================
     4. TRANSMIT
     ===================================================================== */
  var MSG = "HELLO. LET'S BUILD SOMETHING.";
  var HEAD = ["LET'S BUILD", 'SOMETHING.'];

  function transmit(el) {
    var C = pal(), root = mk('div', 'sb-root', el), cv = mkcv(root);
    var col = mk('div', 'sb-tx-col', root,
      '<div class="sb-tx-msg"><b>&gt;</b> <span></span><i class="sb-tx-cur"></i></div>' +
      '<div class="sb-tx-row"><em>TRANSMITTING</em><span class="sb-tx-bar"><i></i></span><strong>0%</strong></div>' +
      '<div class="sb-tx-ack"></div>');
    var msgTx = col.querySelector('.sb-tx-msg span'), msgCur = col.querySelector('.sb-tx-cur'), msgEl = col.firstChild;
    var rowEl = col.children[1], barI = rowEl.querySelector('i'), pctEl = rowEl.querySelector('strong'), ack = col.lastChild;
    var endEl = mk('div', 'sb-tx-end', root);
    var chars = [], cur = mk('i', 'sb-cur'), lineEls = [];
    HEAD.forEach(function (ln) {
      var l = mk('span', 'sb-tx-hl', endEl);
      lineEls.push(l);
      for (var k = 0; k < ln.length; k++) { var s = mk('span', 'sb-tx-ch', l); s.textContent = ln[k] === ' ' ? ' ' : ln[k]; chars.push(s); }
    });
    var shown = -1;
    var W = 0, H = 0, hy = 0, dx = 0, DD = 0, curT = null, small = false;
    function lay() {
      W = cv.w; H = cv.h; small = W < 600; hy = H * 0.66; dx = W * (small ? 0.27 : 0.2); DD = Math.min(H * 0.15, W * 0.17);
    }
    function measure() {
      var sr = el.getBoundingClientRect(), r;
      var prev = shown; setCursor(0, true);
      r = cur.getBoundingClientRect();
      var fs = parseFloat(getComputedStyle(endEl).fontSize) || 100;
      curT = { x: r.left - sr.left, y: r.bottom - sr.top - 0.04 * fs - 0.72 * fs, w: 0.42 * fs, h: 0.72 * fs };
      setCursor(prev, true);
    }
    function setCursor(n, force) {
      if (!force && n === shown) return;
      shown = n;
      for (var k = 0; k < chars.length; k++) { var on = k < n ? 1 : 0; if (chars[k]._v !== on) { chars[k]._v = on; chars[k].style.opacity = on; } }
      var host = n <= 0 ? chars[0] : chars[n - 1];
      if (n <= 0) host.parentNode.insertBefore(cur, host); else host.parentNode.insertBefore(cur, host.nextSibling);
    }
    lay(); setCursor(0, true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); });
    measure();

    var stars = [], i;
    for (i = 0; i < 40; i++) stars.push([hash(i * 1.7), hash(i * 3.3) * 0.58, 0.5 + hash(i * 5.1)]);

    function dishAng(p) {
      var e = sm(0.08, 0.3, p), a = lerp(-Math.PI * 0.96, -0.62, e);
      if (p > 0.26) a += 0.05 * Math.sin((p - 0.26) * 95) * Math.exp(-(p - 0.26) * 28);
      return a;
    }

    function update(p, c) {
      var g = cv.g, w = cv.w, h = cv.h, tm = c.reduced ? 0 : c.t;
      cv.begin();
      if (w !== W || h !== H) lay();
      var fade = 1 - sm(0.8, 0.88, p), k, a;
      // ---------- stars + horizon + ground
      var intro = sm(0, 0.06, p);
      g.lineWidth = 1;
      g.fillStyle = C.bone;
      for (i = 0; i < stars.length; i++) {
        g.globalAlpha = fade * intro * stars[i][2] * (0.2 + 0.3 * (0.5 + 0.5 * Math.sin(tm / 700 + i * 2)));
        g.fillRect(stars[i][0] * w, 40 + stars[i][1] * (hy - 40), 1.5, 1.5);
      }
      g.strokeStyle = C.bone; g.globalAlpha = fade * 0.5 * intro;
      g.beginPath(); g.moveTo(0, hy + 0.5); g.lineTo(w, hy + 0.5); g.stroke();
      g.globalAlpha = fade * 0.1 * intro; g.beginPath();
      for (k = -6; k <= 6; k++) { g.moveTo(w / 2 + k * 6, hy); g.lineTo(w / 2 + k * w * 0.32, h); }
      for (k = 1; k < 5; k++) { var yy = hy + (h - hy) * (k * k) / 25; g.moveTo(0, yy); g.lineTo(w, yy); }
      g.stroke();

      // ---------- dish
      var ang = dishAng(p), hubx = dx, huby = hy - DD * 1.1, da = fade * intro;
      g.globalAlpha = da * 0.8; g.strokeStyle = C.bone; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(dx, hy); g.lineTo(hubx, huby);
      g.moveTo(dx - DD * 0.55, hy); g.lineTo(dx, hy - DD * 0.5); g.lineTo(dx + DD * 0.55, hy);
      g.moveTo(dx - DD * 0.2, hy - DD * 0.2); g.lineTo(dx + DD * 0.2, hy - DD * 0.2);
      g.stroke();
      g.save(); g.translate(hubx, huby); g.rotate(ang);
      g.lineWidth = 1.8; g.globalAlpha = da;
      g.beginPath();
      for (k = -20; k <= 20; k++) { var v = k / 20 * DD, xx = -0.32 * DD * (1 - (v / DD) * (v / DD)); if (k === -20) g.moveTo(xx, v); else g.lineTo(xx, v); }
      g.stroke();
      g.lineWidth = 1; g.globalAlpha = da * 0.45; g.beginPath();
      for (k = -20; k <= 20; k++) { var v2 = k / 20 * DD * 0.62, xx2 = -0.32 * DD * (1 - (v2 / DD) * (v2 / DD)) - DD * 0.05; if (k === -20) g.moveTo(xx2, v2); else g.lineTo(xx2, v2); }
      for (k = -2; k <= 2; k++) { g.moveTo(-0.32 * DD, 0); g.lineTo(-0.32 * DD * (1 - (k / 2) * (k / 2)), k / 2 * DD); }
      g.stroke();
      g.globalAlpha = da * 0.8; g.lineWidth = 1.2; g.beginPath();
      g.moveTo(0, -DD); g.lineTo(DD * 0.55, 0); g.lineTo(0, DD); g.moveTo(DD * 0.55, 0); g.lineTo(DD * 0.1, 0);
      g.stroke();
      g.fillStyle = C.signal; g.fillRect(DD * 0.52, -DD * 0.05, DD * 0.1, DD * 0.1);
      g.restore();
      g.fillStyle = C.ink; g.strokeStyle = C.bone; g.globalAlpha = da; g.beginPath(); g.arc(hubx, huby, 5, 0, 6.283); g.fill(); g.stroke();
      var hornx = hubx + Math.cos(ang) * DD * 0.57, horny = huby + Math.sin(ang) * DD * 0.57;

      // aim line + lock
      var lk = sm(0.28, 0.34, p) * fade;
      if (lk > 0) {
        g.globalAlpha = lk * 0.5; g.strokeStyle = C.signal; g.setLineDash([4, 8]); g.beginPath();
        g.moveTo(hornx, horny); g.lineTo(hornx + Math.cos(ang) * w * 0.5, horny + Math.sin(ang) * w * 0.5); g.stroke(); g.setLineDash([]);
        var rx0 = hornx + Math.cos(ang) * DD * 2.6, ry0 = horny + Math.sin(ang) * DD * 2.6;
        g.globalAlpha = lk; g.strokeRect(rx0 - 9, ry0 - 9, 18, 18);
        g.beginPath(); g.moveTo(rx0 - 15, ry0); g.lineTo(rx0 - 5, ry0); g.moveTo(rx0 + 5, ry0); g.lineTo(rx0 + 15, ry0); g.moveTo(rx0, ry0 - 15); g.lineTo(rx0, ry0 - 5); g.moveTo(rx0, ry0 + 5); g.lineTo(rx0, ry0 + 15); g.stroke();
        g.font = '500 10px ' + C.fm; g.fillStyle = C.signal; g.textAlign = 'left'; g.textBaseline = 'middle';
        if (g.letterSpacing !== undefined) g.letterSpacing = '2px';
        g.fillText('LOCK', rx0 + 22, ry0);
        if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
      }

      // ---------- HUD: signal bars + azimuth
      var hx0 = w * (small ? 0.06 : 0.07), hy0 = h * 0.2, hA = sm(0.1, 0.16, p) * fade;
      if (hA > 0) {
        var cnt = sm(0.2, 0.42, p) * 5.99, nb = Math.floor(cnt);
        g.font = '500 ' + (small ? 10 : 11) + 'px ' + C.fm; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        if (g.letterSpacing !== undefined) g.letterSpacing = '2px';
        g.globalAlpha = hA * 0.8; g.fillStyle = C.dim; g.fillText('SIGNAL', hx0, hy0 - 6);
        for (k = 0; k < 5; k++) {
          var lit = k < nb || (k === nb && hash(Math.floor(tm / 90) + k) > 0.5 && cnt > 0.05);
          g.globalAlpha = hA * (lit ? 1 : 0.2); g.fillStyle = lit ? C.signal : C.bone;
          g.fillRect(hx0 + k * 11, hy0 + 18 - (6 + k * 3.5), 7, 6 + k * 3.5);
        }
        g.textAlign = 'right'; g.fillStyle = C.bone; g.globalAlpha = hA * 0.8;
        var az = (47.2 - 160 * (1 - sm(0.08, 0.3, p))).toFixed(1), el2 = (35.1 - 80 * (1 - sm(0.08, 0.3, p))).toFixed(1);
        g.fillText('AZ ' + az + '° · EL ' + el2 + '°', w - hx0, hy0 - 6);
        g.fillStyle = lk > 0.5 ? C.signal : C.dim; g.fillText(lk > 0.5 ? 'LOCKED' : 'SLEWING', w - hx0, hy0 + 14);
        if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
      }

      // ---------- radio wavefronts
      var arc = 0.62;
      for (k = 0; k < 9; k++) {
        var pk = 0.5 + k * 0.03; if (pk > 0.78 || p < pk) continue;
        var rr = (p - pk) * w * 4.2 + 8, al = Math.pow(clamp(1 - rr / (w * 1.5), 0, 1), 1.1) * (k % 3 === 0 ? 1 : 0.7);
        if (al <= 0) continue;
        g.strokeStyle = C.signal; g.lineWidth = 1.6; g.globalAlpha = al * 0.9 * fade;
        g.beginPath(); g.arc(hornx, horny, rr, ang - arc, ang + arc); g.stroke();
        g.globalAlpha = al * 0.12 * fade; g.beginPath(); g.arc(hornx, horny, rr, 0, 6.283); g.stroke();
      }

      // ---------- carrier wave
      var cA = sm(0.46, 0.54, p), y0 = h * 0.79;
      if (cA > 0) {
        var m = sm(0.55, 0.62, p), amp0 = h * 0.014, am = 1 - sm(0.8, 0.85, p);
        var half = w * 0.46 * (1 - sm(0.84, 0.885, p));
        if (half > 1) {
          g.strokeStyle = C.signal; g.lineWidth = 1.6; g.globalAlpha = cA; g.beginPath();
          var first = true, step = 3;
          for (var x = -half; x <= half; x += step) {
            var sx = w / 2 + x, u = (sx / w) * 16 + p * 46, i0 = Math.floor(u), bl = u - i0; bl = bl * bl * (3 - 2 * bl);
            var v1 = (MSG.charCodeAt(i0 % MSG.length) % 9) / 9, v2 = (MSG.charCodeAt((i0 + 1) % MSG.length) % 9) / 9;
            var env = (0.5 * (1 - m)) + m * (0.25 + lerp(v1, v2, bl) * 3.2);
            var edge = sm(0, 1, clamp((half - Math.abs(x)) / 40, 0, 1));
            var yy2 = y0 + Math.sin(sx * 0.09 - p * 170 - tm / 500) * amp0 * env * am * edge;
            if (first) { g.moveTo(sx, yy2); first = false; } else g.lineTo(sx, yy2);
          }
          g.stroke();
          g.strokeStyle = C.bone; g.globalAlpha = cA * 0.14; g.lineWidth = 1;
          g.beginPath(); g.moveTo(w / 2 - half, y0 + 0.5); g.lineTo(w / 2 + half, y0 + 0.5); g.stroke();
        }
        // dot / cursor travel
        var d1 = sm(0.885, 0.9, p), d2 = sm(0.9, 0.935, p);
        if (d1 > 0 && p < 0.935 && curT) {
          var qx = lerp(w / 2, curT.x, d2), qy = lerp(y0, curT.y + curT.h / 2, d2) - 0, qw = lerp(7, curT.w, d2), qh = lerp(7, curT.h, d2);
          g.globalAlpha = 1; g.fillStyle = C.signal; g.fillRect(qx - (d2 < 1 ? qw / 2 * (1 - d2) : 0), qy - qh / 2, qw, qh);
        }
      }
      g.globalAlpha = 1;

      // ---------- DOM: message, transmitting, ack
      var n = Math.floor(MSG.length * sm(0.29, 0.47, p) + 0.001);
      setTx(msgTx, MSG.slice(0, n));
      var colA = sm(0.28, 0.32, p) * (1 - sm(0.8, 0.86, p));
      setO(col, colA);
      var typing = p < 0.47 && p > 0.29;
      if (msgCur._b !== typing) { msgCur._b = typing; msgCur.className = 'sb-tx-cur' + (typing ? ' is-typing' : ''); }
      var tp = sm(0.5, 0.74, p);
      setO(rowEl, sm(0.49, 0.52, p));
      setT(barI, 'scaleX(' + tp.toFixed(3) + ')');
      setTx(pctEl, Math.round(tp * 100) + '%');
      var ak = p >= 0.75 ? 1 : 0;
      var lat = Math.round(34 * sm(0.75, 0.775, p));
      setTx(ack, ak ? 'ACK ✓ · LATENCY ' + lat + ' MS' : '');
      setO(ack, ak ? (p < 0.77 ? (hash(Math.floor(p * 600)) > 0.4 ? 1 : 0.2) : 1) : 0);
      var done = p >= 0.74 ? 1 : 0;
      if (rowEl._d !== done) { rowEl._d = done; rowEl.classList.toggle('is-done', !!done); }

      // ---------- DOM: final heading
      var hn = Math.round(chars.length * sm(0.915, 0.99, p));
      if (p < 0.935) hn = 0;
      setCursor(hn);
      setO(endEl, p >= 0.935 ? 1 : 0);
      var blink = hn >= chars.length || hn === 0;
      if (cur._b !== blink) { cur._b = blink; cur.className = 'sb-cur' + (blink ? ' is-blink' : ''); }
    }
    return { update: update, resize: function () { cv.size(); lay(); measure(); } };
  }
  window.Scenes.transmit = { mount: function (el) { return transmit(el); } };



})();
