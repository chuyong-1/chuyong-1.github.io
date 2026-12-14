/* blackhole.js — random "transmissions" that you can click to collapse into a black hole. Namespace: bh */
(function () {
  'use strict';
  var doc = document, win = window;
  var TEXTS = [
    'incoming: are you still scrolling?', 'note to self: ship it', '3 tabs open, 0 regrets', 'rate limit reached on vibes',
    'this message will self-destruct', 'git push --force (just kidding)', 'the gate says no', 'tokens are not free',
    'hello from 0x2a', 'click me. I dare you.', 'agent #4 is thinking. loudly.', 'jab, jab, cross, merge',
    'works on my machine (and my gloves)', 'temperature: 0.0. mood: 0.9', 'the model proposes. you dispose.',
    'guard up. tests green.', 'hallucination detected. politely declined', 'sparring partner: the linter',
    'retry with backoff. then retry with style', 'context window: 1 coffee', 'TODO: touch grass',
    'latency budget: one deep breath', 'unit test failed. so did my knee', 'cache invalidated. feelings cached',
    'round 12 of 12: still deploying', 'no LLM was harmed in this message'
  ];
  var BAD = '.interlude,#panel,#hud,#menu,#boot,a,button,p,li,h1,h2,h3,h4,h5,blockquote,input,textarea,select,label,canvas,svg,img,video,pre,code,' +
    '.proj,.console,.demo,[data-demo],.label,.btn,span,b,i,em,strong,small,td,th,[data-secret],[data-cx],.hero__name,.hm-stage,.hm-stagewrap,#cx,#cx-sec,#cx-hud,#bh-layer';
  var TUG_SEL = '.label,p,li,h3,h4,.btn,.idx,.pill,dt,dd,small,.proj__n,.proj__stat,.tl__item,.repo,.hero__meta,.sec__head span';

  var layer = null, counter = null, count = 0, chips = [], timer = 0, countT = 0;
  try { count = parseInt(localStorage.getItem('bh.count') || '0', 10) || 0; } catch (e) {}
  var RM = function () { return win.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp01 = function (t) { return t < 0 ? 0 : t > 1 ? 1 : t; };
  var ease = function (t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); };

  function mount() {
    if (layer || !doc.body) return;
    layer = doc.createElement('div'); layer.id = 'bh-layer'; layer.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(layer);
    counter = doc.createElement('div'); counter.id = 'bh-count'; counter.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(counter);
  }
  function showCount() {
    counter.innerHTML = 'MESSAGES CONSUMED: <b>' + count + '</b>';
    counter.classList.add('on'); clearTimeout(countT);
    countT = setTimeout(function () { counter.classList.remove('on'); }, 3400);
  }

  /* ---------------- spawning ---------------- */
  function hasText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    return false;
  }
  function spotOK(x, y, w, h) {
    var vw = win.innerWidth, vh = win.innerHeight, pad = 10;
    if (x < 8 || y < 84 || x + w > vw - 8 || y + h > vh - 70) return false;
    var X = [x - pad, x + w / 2, x + w + pad], Y = [y - pad, y + h / 2, y + h + pad];
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      var el = doc.elementFromPoint(X[i], Y[j]);
      if (!el) return false;
      var hero = el.id === 'heroCanvas';           // the hero instrument's empty sky is fair game
      if ((!hero && el.closest(BAD)) || hasText(el)) return false;
    }
    // never over the hero's text blocks (they're pointer-events:none, so elementFromPoint skips them)
    var keep = doc.querySelectorAll('.hero__name,.hero__bottom,.hero__meta,.hero__scroll');
    for (var q = 0; q < keep.length; q++) {
      var r = keep[q].getBoundingClientRect();
      if (x < r.right + pad && x + w > r.left - pad && y < r.bottom + pad && y + h > r.top - pad) return false;
    }
    return true;
  }
  function spawn() {
    if (!layer || doc.hidden || chips.length >= 2 || !doc.body.classList.contains('is-loaded')) return false;
    if (doc.querySelector('#panel.is-open,#menu.is-open')) return false;
    var text = TEXTS[(Math.random() * TEXTS.length) | 0];
    var b = doc.createElement('button');
    b.type = 'button'; b.tabIndex = -1; b.className = 'bh-chip'; b.setAttribute('data-cursor', 'DECODE');
    b.setAttribute('aria-label', 'Transmission: ' + text + '. Activate to collapse it.');
    b.innerHTML = '<span class="bh-float"><i class="bh-dot"></i><span class="bh-txt">› ' + text + '</span></span>';
    if (RM()) b.classList.add('static');
    b.style.visibility = 'hidden'; b.style.left = '0px'; b.style.top = '0px'; layer.appendChild(b);
    var w = b.offsetWidth, h = b.offsetHeight, sx = win.scrollX || 0, sy = win.scrollY || 0, ok = false, x = 0, y = 0;
    for (var k = 0; k < 28 && !ok; k++) {
      x = rnd(8, win.innerWidth - w - 8); y = rnd(84, win.innerHeight - h - 70);
      ok = spotOK(x, y, w, h);
    }
    if (!ok) {
      // fallback dock: just above the bottom HUD, centred — so a transmission always gets through
      x = (win.innerWidth - w) / 2 + rnd(-60, 60); y = win.innerHeight - h - 96;
      var under = doc.elementFromPoint(x + w / 2, y + h / 2);
      if (!under || under.closest('#panel,#menu,input,textarea,select,.console,[data-demo]')) { layer.removeChild(b); return false; }
    }
    b.style.left = Math.round(x + sx) + 'px'; b.style.top = Math.round(y + sy) + 'px'; b.style.visibility = '';
    chips.push(b);
    void b.offsetWidth; b.classList.add('in');
    b.addEventListener('click', function () { consume(b); });
    b._life = setTimeout(function () { retire(b); }, 15000);
    return true;
  }
  function retire(b) {
    var i = chips.indexOf(b); if (i < 0) return;
    chips.splice(i, 1); b.classList.add('out'); b.style.pointerEvents = 'none';
    setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 800);
  }
  function schedule(first) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var ok = false;
      try { ok = spawn(); } catch (e) {}
      if (ok) schedule(false); else timer = setTimeout(function retry() {
        var ok2 = false; try { ok2 = spawn(); } catch (e) {}
        if (ok2) schedule(false); else timer = setTimeout(retry, 2500);
      }, 2500);
    }, first ? 4000 : rnd(9000, 15000));
  }

  /* ---------------- the black hole ---------------- */
  function parseColor(v, fb) {
    v = (v || '').trim(); var m = /^#([0-9a-f]{6})$/i.exec(v);
    return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4), 16)] : fb;
  }
  function consume(chip) {
    var i = chips.indexOf(chip); if (i < 0) return;
    chips.splice(i, 1); clearTimeout(chip._life); chip.style.pointerEvents = 'none';
    if (RM()) {
      count++; try { localStorage.setItem('bh.count', String(count)); } catch (e) {}
      chip.classList.add('out'); setTimeout(function () { if (chip.parentNode) chip.parentNode.removeChild(chip); }, 800);
      showCount(); return;
    }
    var txtEl = chip.querySelector('.bh-txt'), text = txtEl.textContent;
    var cs = getComputedStyle(txtEl);
    var font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    var rs = getComputedStyle(doc.documentElement);
    var BONE = parseColor(rs.getPropertyValue('--bone'), [233, 229, 218]);
    var SIG = parseColor(rs.getPropertyValue('--signal'), [255, 79, 26]);
    // letters -> spans, measure once
    txtEl.textContent = '';
    var spans = [];
    for (var c = 0; c < text.length; c++) { var s = doc.createElement('span'); s.textContent = text.charAt(c); s.style.whiteSpace = 'pre'; txtEl.appendChild(s); spans.push(s); }
    var cr = chip.getBoundingClientRect();
    var vx = cr.left + cr.width / 2, vy = cr.top + cr.height / 2;
    var sx = win.scrollX || 0, sy = win.scrollY || 0, px = vx + sx, py = vy + sy;
    var P = [], maxD = 0;
    for (c = 0; c < spans.length; c++) {
      if (text.charAt(c) === ' ') continue;
      var r = spans[c].getBoundingClientRect();
      var x = r.left + r.width / 2 - vx, y = r.top + r.height / 2 - vy, d = Math.hypot(x, y);
      if (d > maxD) maxD = d;
      P.push({ ch: text.charAt(c), r0: d, th0: Math.atan2(y, x), x: x, y: y, px: x, py: y, delay: 0, dur: 0, rot: 0 });
    }
    P.sort(function (a, b) { return a.r0 - b.r0; });
    var n = P.length, maxEnd = 0;
    P.forEach(function (p, k) { p.delay = 200 + k * 15; p.dur = 1000 + p.r0 * 1.1; maxEnd = Math.max(maxEnd, p.delay + p.dur); });
    var tC = maxEnd + 60, tFlash = tC + 240, tEnd = tFlash + 1000;
    // nearby small elements get tugged (visual only, via individual transform properties)
    var tug = [];
    var cand = doc.querySelectorAll(TUG_SEL);
    for (c = 0; c < cand.length && tug.length < 60; c++) {
      var el = cand[c];
      if (el.closest('#bh-layer,#cx,#cx-sec,#cx-hud,#panel,#hud')) continue;
      var q = el.getBoundingClientRect();
      if (q.width > 420 || q.height > 140 || q.width < 4 || q.bottom < -140 || q.top > win.innerHeight + 140) continue;
      var ex = Math.max(q.left - vx, 0, vx - q.right), ey = Math.max(q.top - vy, 0, vy - q.bottom), dd = Math.hypot(ex, ey);
      if (dd > 120) continue;
      var ecx = q.left + q.width / 2 - vx, ecy = q.top + q.height / 2 - vy, el_d = Math.hypot(ecx, ecy) || 1;
      var nested = false;
      for (var z = 0; z < tug.length; z++) if (tug[z].el.contains(el) || el.contains(tug[z].el)) { nested = true; break; }
      if (nested) continue;
      tug.push({ el: el, f: 1 - dd / 130, ux: -ecx / el_d, uy: -ecy / el_d, st: el.style.translate, sr: el.style.rotate, ss: el.style.scale });
    }
    tug = tug.slice(0, 26);
    // canvas around the hole
    var S = 2 * Math.ceil(Math.max(260, maxD + 100)), dpr = Math.min(win.devicePixelRatio || 1, 2);
    var cv = doc.createElement('canvas'); cv.className = 'bh-cv';
    cv.width = cv.height = Math.round(S * dpr);
    cv.style.cssText = 'left:' + Math.round(px - S / 2) + 'px;top:' + Math.round(py - S / 2) + 'px;width:' + S + 'px;height:' + S + 'px';
    layer.appendChild(cv);
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    var rd = doc.createElement('div'); rd.className = 'bh-read';
    rd.style.left = Math.round(px) + 'px'; rd.style.top = Math.round(py + 38) + 'px';
    rd.textContent = 'EVENT HORIZON · ' + (tC / 1000).toFixed(1) + 's · ' + n + ' chars consumed';
    layer.appendChild(rd);
    chip.classList.add('eat');
    var C = S / 2, R0 = 26, t0 = performance.now(), raf = 0, last = t0, readOn = false, counted = false;

    function rgba(col, a) { return 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + a.toFixed(3) + ')'; }
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round); }

    function finish() {
      cancelAnimationFrame(raf);
      for (var k = 0; k < tug.length; k++) { var u = tug[k]; u.el.style.translate = u.st; u.el.style.rotate = u.sr; u.el.style.scale = u.ss; }
      if (cv.parentNode) cv.parentNode.removeChild(cv);
      if (rd.parentNode) rd.parentNode.removeChild(rd);
      if (chip.parentNode) chip.parentNode.removeChild(chip);
    }
    function frame(now) {
      var t = now - t0, dt = now - last; last = now;
      ctx.clearRect(0, 0, S, S);
      var form = ease(t / 380);
      var cu = clamp01((t - tC) / 240), fu = clamp01((t - tFlash) / 260), su = clamp01((t - tFlash) / 700);
      var alive = 1 - ease(cu);
      var eaten = 0;
      for (var k = 0; k < n; k++) if (t > P[k].delay + P[k].dur * .92) eaten++;
      var R = R0 * form * (1 + .35 * eaten / n) * alive;
      var tilt = -.38, ang = t * .0011;
      // ---- back half of disk + lensed arcs
      if (alive > .01) {
        ctx.save(); ctx.translate(C, C);
        ctx.lineCap = 'round';
        for (var rg = 0; rg < 4; rg++) {
          var rx = R * (1.9 + .6 * rg), ry = rx * .3, a = (.9 - rg * .2) * form * alive;
          ctx.save(); ctx.rotate(tilt);
          ctx.setLineDash(rg % 2 ? [3, 6] : [26, 9]); ctx.lineDashOffset = -t * (.05 + (3 - rg) * .02);
          ctx.strokeStyle = rgba(rg === 0 ? SIG : BONE, a * (rg === 0 ? 1 : .7)); ctx.lineWidth = rg === 0 ? 1.4 : 1;
          ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        // lensing bulge: far side of the disk bent over the top of the hole
        ctx.setLineDash([]);
        for (rg = 0; rg < 2; rg++) {
          ctx.strokeStyle = rgba(rg ? BONE : SIG, (rg ? .4 : .9) * form * alive); ctx.lineWidth = rg ? 1 : 1.5;
          ctx.beginPath(); ctx.ellipse(0, -R * .05, R * (2.15 + rg * .8), R * (1.18 + rg * .38), 0, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke();
        }
        ctx.restore();
      }
      // ---- the hole
      if (R > .4) {
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(C, C, R, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = rgba(BONE, .9 * alive); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(C, C, R * 1.05, 0, 6.2832); ctx.stroke();
        ctx.strokeStyle = rgba(SIG, .55 * alive); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(C, C, R * 1.2, 0, 6.2832); ctx.stroke();
      }
      // ---- front half of disk
      if (alive > .01) {
        ctx.save(); ctx.translate(C, C); ctx.rotate(tilt); ctx.lineCap = 'round';
        for (rg = 0; rg < 4; rg++) {
          var fx = R * (1.9 + .6 * rg), a2 = (.9 - rg * .2) * form * alive;
          ctx.setLineDash(rg % 2 ? [3, 6] : [26, 9]); ctx.lineDashOffset = t * (.05 + (3 - rg) * .02);
          ctx.strokeStyle = rgba(rg === 0 ? SIG : BONE, a2 * (rg === 0 ? 1 : .7)); ctx.lineWidth = rg === 0 ? 1.8 : 1.1;
          ctx.beginPath(); ctx.ellipse(0, 0, fx, fx * .3, 0, 0, Math.PI); ctx.stroke();
        }
        ctx.restore();
      }
      // ---- letters: spiral in, stretched along their path, redshifting
      ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (k = 0; k < n; k++) {
        var p = P[k], u = clamp01((t - p.delay) / p.dur);
        if (u >= 1 || t > tC + 80) continue;
        var e = u * u, r = 2 + (p.r0 - 2) * (1 - e);
        var th = p.th0 + 3.4 * Math.PI * Math.pow(u, 2.3) + .5 * u;
        var x = Math.cos(th) * r, y = Math.sin(th) * r;
        var vxp = x - p.x, vyp = y - p.y; p.x = x; p.y = y;
        var sp = Math.hypot(vxp, vyp) / Math.max(dt, 8) * 16;
        if (u > 0 && sp > .2) p.rot = Math.atan2(vyp, vxp) * clamp01(u * 7);
        var st = 1 + Math.min(6, sp * .1 + 2.2 * e), sc = 1 - .78 * e;
        var al = 1 - clamp01((u - .8) / .2);
        ctx.save(); ctx.translate(C + x, C + y); ctx.rotate(p.rot); ctx.scale(st * sc, sc / (1 + (st - 1) * .22));
        ctx.fillStyle = rgba(mix(BONE, SIG, clamp01(e * 1.7)), al); ctx.fillText(p.ch, 0, 0); ctx.restore();
      }
      // ---- flash + shock rings
      if (t >= tFlash) {
        var fa = 1 - fu;
        if (fa > 0) {
          ctx.fillStyle = rgba(BONE, fa * .95); ctx.beginPath(); ctx.arc(C, C, 3 + 34 * ease(fu), 0, 6.2832); ctx.fill();
          ctx.fillStyle = rgba(SIG, fa * .5); ctx.beginPath(); ctx.arc(C, C, 6 + 70 * ease(fu), 0, 6.2832); ctx.fill();
        }
        ctx.strokeStyle = rgba(SIG, (1 - su) * .95); ctx.lineWidth = 2.4 * (1 - su) + .4;
        ctx.beginPath(); ctx.arc(C, C, 6 + 125 * ease(su), 0, 6.2832); ctx.stroke();
        var su2 = clamp01((t - tFlash - 120) / 700);
        if (su2 > 0 && su2 < 1) { ctx.strokeStyle = rgba(BONE, (1 - su2) * .55); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(C, C, 4 + 95 * ease(su2), 0, 6.2832); ctx.stroke(); }
        if (!readOn) { readOn = true; rd.classList.add('on'); }
        if (!counted) { counted = true; count++; try { localStorage.setItem('bh.count', String(count)); } catch (er) {} showCount(); }
      }
      if (t > tEnd - 350 && readOn) { rd.classList.remove('on'); readOn = false; }
      // ---- tug on nearby labels: ramps up, snaps back with an outward kick at the flash
      var env = t < tC ? ease(t / 1500) : (1 - ease(cu));
      if (t >= tFlash) env = -.5 * Math.exp(-(t - tFlash) / 140) * Math.cos((t - tFlash) / 60);
      for (k = 0; k < tug.length; k++) {
        var g = tug[k], m = 15 * g.f * env;
        g.el.style.translate = (g.ux * m).toFixed(2) + 'px ' + (g.uy * m).toFixed(2) + 'px';
        g.el.style.rotate = (3.5 * g.f * env * (g.ux > 0 ? 1 : -1)).toFixed(2) + 'deg';
        g.el.style.scale = (1 - .05 * g.f * env).toFixed(3);
      }
      if (t >= tEnd) { finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  function init() {
    mount();
    schedule(true);
    doc.addEventListener('visibilitychange', function () { /* spawn() itself skips while hidden */ });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
  win.__bh = { spawn: function () { return spawn(); } };   // dev hook (harmless)
})();
