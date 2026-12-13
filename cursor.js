/* cursor.js — "CX" context-aware cursor. No deps. Namespace: cx */
(function () {
  'use strict';
  var mqFine = window.matchMedia('(pointer: fine) and (hover: hover)');
  var mqRM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var RM = mqRM.matches;
  if (mqRM.addEventListener) mqRM.addEventListener('change', function (e) { RM = e.matches; });

  var doc = document, root = doc.documentElement;
  var abs = Math.abs, exp = Math.exp, min = Math.min, max = Math.max, hyp = Math.hypot, PI = Math.PI;

  /* =====================================================================
   * SX — secret decoder (shared by the lens cursor and touch long-press)
   * ===================================================================== */
  var TOTAL = 10, LS_KEY = 'cx.secrets', LS_DONE = 'cx.secrets.done';
  var found = {}, foundN = 0, doneShown = false;
  try {
    var arr = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    if (Array.isArray(arr)) arr.forEach(function (k) { if (!found[k]) { found[k] = 1; foundN++; } });
    doneShown = localStorage.getItem(LS_DONE) === '1';
  } catch (e) {}
  function saveFound() { try { localStorage.setItem(LS_KEY, JSON.stringify(Object.keys(found))); } catch (e) {} }

  var sec = doc.createElement('div');
  sec.id = 'cx-sec'; sec.setAttribute('aria-hidden', 'true');
  var grooves = '', orbit = '', ORB = '01›#/<>_+*0›1', HR = 66;
  (function () {
    for (var k = 0; k < 12; k++) {
      var a0 = k * Math.PI / 6, d = 'M0 0';
      for (var j = 1; j <= 14; j++) {
        var r = j * 6, th = a0 + 1.25 * (r / 84);
        d += 'L' + (Math.cos(th) * r).toFixed(1) + ' ' + (Math.sin(th) * r).toFixed(1);
      }
      grooves += '<path d="' + d + '" stroke="' + (k % 3 === 0 ? '#ff4f1a' : '#e9e5da') + '" stroke-opacity="' + (k % 3 === 0 ? 1 : .55) + '"/>';
    }
    for (var m = 0; m < ORB.length; m++) {
      var an = m / ORB.length * 360;
      orbit += '<text transform="rotate(' + an.toFixed(1) + ') translate(0 -70.2)" fill="' + (m % 3 === 0 ? '#ff4f1a' : '#e9e5da') + '" fill-opacity=".85">' + ORB.charAt(m) + '</text>';
    }
  })();
  sec.innerHTML =
    '<div class="cx-sbg"></div><div class="cx-stxt"></div><div class="cx-scn"></div>' +
    '<svg class="cx-iris" viewBox="-75 -75 150 150"><defs><mask id="cx-im" maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="160">' +
    '<rect x="-80" y="-80" width="160" height="160" fill="#fff"/><circle class="cx-ih" r="0" fill="#000"/></mask></defs>' +
    '<g mask="url(#cx-im)"><circle r="80" fill="#0b0b0a"/><g class="cx-ig" fill="none" stroke-width=".8">' + grooves + '</g>' +
    '<g class="cx-orb" font-family="IBM Plex Mono,monospace" font-size="6.5" text-anchor="middle">' + orbit + '</g></g>' +
    '<circle class="cx-ir" r="0" fill="none" stroke="#ff4f1a" stroke-width="1.2"/>' +
    '<circle class="cx-pl" r="66" fill="none" stroke="#ff4f1a" stroke-width="2"/>' +
    '<rect class="cx-id" x="-3" y="-3" width="6" height="6" fill="#ff4f1a"/></svg>';
  var hud = doc.createElement('div');
  hud.id = 'cx-hud'; hud.setAttribute('aria-hidden', 'true');
  var hint = doc.createElement('div');
  hint.id = 'cx-hint'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = 'HOVER THE BIG WORDS';

  var sTxt = sec.querySelector('.cx-stxt'), sIris = sec.querySelector('.cx-iris');
  var sIh = sec.querySelector('.cx-ih'), sIr = sec.querySelector('.cx-ir'), sIg = sec.querySelector('.cx-ig'), sId = sec.querySelector('.cx-id'), sOrb = sec.querySelector('.cx-orb');
  var X = { on: false, node: null, text: '', id: '', first: false, t0: 0, rect: null, a: 0, last: 0, lastScr: 0, done: false, clip: '', chars: [], res: 0, px: 0, py: 0, jit: false, scn: false, lock: false };
  var GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>_+*';
  function ease(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return 1 - Math.pow(1 - t, 3); }
  function easeIO(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function clamp01(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }
  function RMQ() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function buildText(text) {
    sTxt.textContent = ''; X.chars = []; X.res = 0;
    var words = text.split(' ');
    for (var w = 0; w < words.length; w++) {
      var ws = doc.createElement('span'); ws.className = 'w';
      for (var i = 0; i < words[w].length; i++) {
        var b = doc.createElement('b'); b.textContent = '·';
        ws.appendChild(b); X.chars.push({ el: b, ch: words[w].charAt(i), r: false });
      }
      sTxt.appendChild(ws);
      if (w < words.length - 1) sTxt.appendChild(doc.createTextNode(' '));
    }
  }
  function placeText() {
    var r = X.rect; if (!r) return;
    var w = Math.min(Math.max(r.w - 24, 220), 560);
    sTxt.style.width = w + 'px';
    var tx = r.x + (r.w - w) / 2, ty = r.y + r.h / 2;
    sTxt.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) translateY(-50%)';
  }
  var SX = {
    start: function (node) {
      var t = node && node.getAttribute('data-secret');
      if (!t) { SX.stop(); return; }
      if (X.node === node && X.on) return;
      X.node = node; X.text = t; X.id = t; X.on = true;
      X.first = !found[t]; X.done = false; X.t0 = performance.now();
      X.rect = rectOf(node); buildText(t); placeText();
      sec.classList.remove('lock', 'jit', 'scn'); X.jit = X.scn = X.lock = false;
      var rm = RMQ(); sIris.style.visibility = rm ? 'hidden' : 'visible';
    },
    stop: function () { X.on = false; X.node = null; },
    refresh: function () { if (X.on && X.node) { X.rect = rectOf(X.node); placeText(); } },
    active: function () { return X.on || X.a > .004; },
    frame: function (now, x, y, sc) {
      var dt = (now - X.last) / 1000; X.last = now; if (dt > .05 || dt <= 0) dt = .016;
      X.a += ((X.on ? 1 : 0) - X.a) * (1 - exp(-dt * (X.on ? 18 : 24)));
      if (X.a < .004 && !X.on) {
        if (sec.style.visibility !== 'hidden') sec.style.visibility = 'hidden';
        return;
      }
      if (sec.style.visibility !== 'visible') sec.style.visibility = 'visible';
      X.px = x; X.py = y;
      var r = 75 * sc * X.a;
      var clip = 'circle(' + r.toFixed(1) + 'px at ' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px)';
      if (clip !== X.clip) { X.clip = clip; sec.style.clipPath = clip; }
      if (!X.on) return;
      var u = now - X.t0, rm = RMQ();
      var dStart = rm ? 0 : (X.first ? 440 : 40), dDur = rm ? 1 : (X.first ? 460 : 200);
      // iris: opens to a rifled rim that keeps turning while the lens is open
      if (!rm) {
        var o, dotP, rot;
        if (X.first) { dotP = ease(u / 250); o = easeIO((u - 250) / 480); rot = 300 * ease(u / 900) + (u > 900 ? (u - 900) * .012 : 0); }
        else { dotP = 1; o = easeIO(u / 250); rot = 110 * ease(u / 250) + (u > 250 ? (u - 250) * .012 : 0); }
        var ir = HR * o;
        sIh.setAttribute('r', ir.toFixed(1));
        sIr.setAttribute('r', ir.toFixed(1)); sIr.setAttribute('stroke-opacity', (1 - .65 * o).toFixed(2));
        sIg.setAttribute('transform', 'rotate(' + rot.toFixed(1) + ')');
        sOrb.setAttribute('transform', 'rotate(' + (-u * .02).toFixed(1) + ')');
        sId.setAttribute('x', (-3 + (-75 * (1 - dotP))).toFixed(1));
        sId.setAttribute('opacity', X.first ? clamp01(1 - o * 5).toFixed(2) : '0');
        sIris.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + (r / 75).toFixed(3) + ')';
        // CRT scanlines + chromatic jitter for the first 300ms of decoding
        var inJ = u >= dStart && u < dStart + 300 && X.first;
        if (inJ !== X.jit) { X.jit = inJ; sec.classList.toggle('jit', inJ); sec.classList.toggle('scn', inJ); }
      }
      // split-flap decode: chars resolve left-to-right, each flips in
      var p = clamp01((u - dStart) / dDur), n = X.chars.length;
      var res = p >= 1 ? n : Math.floor(p * n * 1.1);
      for (var i = X.res; i < res && i < n; i++) {
        var c = X.chars[i]; c.el.textContent = c.ch; c.el.className = rm ? 'r s' : 'r'; c.r = true;
      }
      X.res = res > n ? n : res;
      if (p < 1 && now - X.lastScr > 40) {
        X.lastScr = now;
        for (var j = X.res; j < n; j++) X.chars[j].el.textContent = (p <= 0 ? '·' : GL.charAt((Math.random() * GL.length) | 0));
      }
      if (p >= 1 && !X.lock && !rm) { X.lock = true; sec.classList.remove('lock'); void sec.offsetWidth; sec.classList.add('lock'); }
      if (!X.done && u >= dStart + dDur + 20) { X.done = true; discover(X.id, X.px, X.py); }
    }
  };

  function chip(text, cls, life, from) {
    var c = doc.createElement('div');
    c.className = 'cx-chip ' + (cls || '');
    var t = doc.createElement('span'); t.textContent = text; c.appendChild(t);
    if (cls !== 'all') {
      var pips = doc.createElement('i'); pips.className = 'cx-pips';
      for (var i = 0; i < TOTAL; i++) { var b = doc.createElement('b'); if (i < foundN) b.className = 'on' + (i === foundN - 1 ? ' new' : ''); pips.appendChild(b); }
      c.appendChild(pips);
    }
    var fly = from && !RMQ();
    if (fly) { c.style.opacity = '0'; c.classList.remove('stamp'); }
    hud.appendChild(c);
    if (fly) {
      var rc = c.getBoundingClientRect();
      var dx = from.x - (rc.left + rc.width / 2), dy = from.y - (rc.top + rc.height / 2);
      c.style.transition = 'none';
      c.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(.25)';
      void c.offsetWidth;
      c.style.transition = 'transform .62s cubic-bezier(.3,.8,.25,1), opacity .15s linear';
      c.style.opacity = '1'; c.style.transform = 'none';
      setTimeout(function () { c.style.transition = ''; c.style.transform = ''; c.classList.add('land'); }, 640);
    }
    setTimeout(function () { c.classList.add('out'); setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 500); }, (life || 3200) + (fly ? 640 : 0));
  }
  function discover(id, fx, fy) {
    if (found[id]) return;
    found[id] = 1; foundN++; saveFound();
    hint.classList.remove('on');
    chip('SECRET ' + foundN + '/' + TOTAL + ' FOUND', 'stamp', 3200, { x: fx, y: fy });
    if (foundN >= TOTAL && !doneShown) {
      doneShown = true; try { localStorage.setItem(LS_DONE, '1'); } catch (e) {}
      setTimeout(function () { chip('ALL SECRETS FOUND — YOU\'D MAKE A GOOD QA ENGINEER', 'all', 6500); }, 2800);
    }
  }
  function ensureHomage(node) {
    if (node && !node.getAttribute('data-secret') && node.closest && node.closest('#homage') && node.classList.contains('hm-h'))
      node.setAttribute('data-secret', 'THIS SITE TYPED ITSELF. MOSTLY.');
  }
  function mountSX() {
    if (!doc.body) return;
    doc.body.appendChild(sec); doc.body.appendChild(hud);
    if (!foundN) {
      doc.body.appendChild(hint);
      setTimeout(function () { if (!foundN) hint.classList.add('on'); }, 3500);
      window.addEventListener('scroll', function () { hint.classList.toggle('far', (window.scrollY || 0) > window.innerHeight * .8); }, { passive: true });
    }
    // homage heading is rendered later by homage.js
    var tries = 0, iv = setInterval(function () {
      var h = doc.querySelector('#homage .hm-h'); ensureHomage(h);
      if ((h && h.getAttribute('data-secret')) || ++tries > 40) clearInterval(iv);
    }, 500);
  }

  /* ---- touch: long-press a big heading ---- */
  (function () {
    var timer = 0, sx0 = 0, sy0 = 0, open = false, raf = 0, tx = 0, ty = 0;
    function pick(x, y) {
      var els = doc.querySelectorAll('[data-secret]');
      for (var i = 0; i < els.length; i++) {
        var r = els[i].getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return els[i];
      }
      return null;
    }
    function loop(ts) { if (!open) return; SX.frame(ts, tx, ty, 1.5); raf = requestAnimationFrame(loop); }
    function close() {
      if (!open) return; open = false; SX.stop();
      var f = function (ts) { SX.frame(ts, tx, ty, 1.5); if (SX.active()) raf = requestAnimationFrame(f); };
      raf = requestAnimationFrame(f);
    }
    doc.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return;
      clearTimeout(timer);
      if (open) { close(); return; }
      sx0 = e.clientX; sy0 = e.clientY;
      timer = setTimeout(function () {
        ensureHomage(doc.querySelector('#homage .hm-h'));
        var n = pick(sx0, sy0); if (!n) return;
        tx = sx0; ty = Math.max(110, sy0 - 70);
        open = true; X.last = performance.now(); SX.start(n);
        cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      }, 500);
    }, { passive: true });
    doc.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' && timer && Math.hypot(e.clientX - sx0, e.clientY - sy0) > 10) { clearTimeout(timer); timer = 0; }
    }, { passive: true });
    function end(e) { if (e.pointerType === 'touch') { clearTimeout(timer); timer = 0; } }
    doc.addEventListener('pointerup', end, { passive: true });
    doc.addEventListener('pointercancel', end, { passive: true });
    doc.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('[data-secret]') && !mqFine.matches) e.preventDefault(); });
    window.addEventListener('scroll', function () { if (open) close(); }, { passive: true });
  })();
  if (doc.body) mountSX(); else doc.addEventListener('DOMContentLoaded', mountSX);
  if (!mqFine.matches) return;

  /* ---------------- DOM ---------------- */
  var cx = doc.createElement('div');
  cx.id = 'cx'; cx.setAttribute('aria-hidden', 'true');
  cx.innerHTML =
    '<div class="cx-r">' +
      '<div class="cx-rot">' +
        '<div class="cx-frame">' +
          '<i class="cx-t n"></i><i class="cx-t e"></i><i class="cx-t s"></i><i class="cx-t w"></i>' +
          '<i class="cx-c tl"></i><i class="cx-c tr"></i><i class="cx-c br"></i><i class="cx-c bl"></i>' +
        '</div>' +
        '<div class="cx-disc">' +
          '<svg class="cx-disc-ring" viewBox="0 0 104 104"><defs><path id="cx-circ" d="M52 52m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0"/></defs>' +
          '<text><textPath href="#cx-circ" textLength="236" lengthAdjust="spacing">OPEN PROJECT · OPEN PROJECT · </textPath></text></svg>' +
          '<svg class="cx-arrow" viewBox="-15 -15 30 30"><path d="M-8 8L8-8M-1.5-8H8V1.5" fill="none" stroke="#0b0b0a" stroke-width="2.4" stroke-linecap="square"/></svg>' +
        '</div>' +
        '<div class="cx-radar"><div class="cx-sweep"></div><i class="cx-rl h"></i><i class="cx-rl v"></i><div class="cx-brg"><i></i></div></div>' +
        '<div class="cx-scan"><div class="cx-sc-r"><i></i><i></i><i></i><i></i></div><div class="cx-sl"></div></div>' +
      '</div>' +
      '<div class="cx-tag"></div><div class="cx-readout"></div>' +
    '</div>' +
    '<div class="cx-p">' +
      '<div class="cx-dot"></div><div class="cx-ib"></div>' +
      '<i class="cx-ar l"></i><i class="cx-ar r"></i>' +
      '<b class="cx-cb cx-cbl">{</b><b class="cx-cb cx-cbr">}</b>' +
      '<div class="cx-plug"><svg viewBox="0 0 46 16"><path d="M0 8H14" stroke="#e9e5da" stroke-width="2" fill="none"/>' +
        '<rect x="14" y="3" width="15" height="10" fill="#0b0b0a" stroke="#e9e5da"/><rect x="20" y="3" width="3" height="10" fill="#ff4f1a"/>' +
        '<rect x="29" y="5" width="3" height="6" fill="#e9e5da"/><path class="cx-tipc" d="M32 6.2H42Q46 8 42 9.8H32Z" fill="#e9e5da"/></svg></div>' +
    '</div>';
  var lens = doc.createElement('div');
  lens.id = 'cx-lens'; lens.setAttribute('aria-hidden', 'true');
  lens.innerHTML = '<div class="cx-lens-d"></div>';

  var q = function (s) { return cx.querySelector(s); };
  var elR = q('.cx-r'), elRot = q('.cx-rot'), elP = q('.cx-p'), elFrame = q('.cx-frame');
  var elTag = q('.cx-tag'), elRead = q('.cx-readout'), elIb = q('.cx-ib');
  var elCbl = q('.cx-cbl'), elCbr = q('.cx-cbr'), elPlug = q('.cx-plug');
  var elArrow = q('.cx-arrow'), elBrg = q('.cx-brg'), elLensD = lens.firstChild;

  /* ---------------- state ---------------- */
  var shown = false, enabled = true, running = false, rafId = 0;
  var px = -100, py = -100, ppx = -100, ppy = -100;
  var rx = 0, ry = 0, rvx = 0, rvy = 0;            // ring spring
  var sp = 0, ang = -PI / 4, st = 0;               // speed, direction, stretch
  var pr = 1, pv = 0, down = false;                // press spring
  var mag = 0;                                     // magnet amount
  var idleRot = 0, lastMoveT = 0, idleOn = false;
  var lastSY = 0, prevSY = 0, sv = 0, scrOn = false, scrF = 0, scrT = 0;
  var lensA = 0, last = 0, dirty = false;
  var mode = '', modeNode = null, lastTarget = null;
  var lockEl = null, lockR = { x: 0, y: 0, w: 0, h: 0 }, gap = 7;
  var heroEl = null, heroActive = false, heroIn = false, heroR = null, canvasEl = null, canvasR = null;
  var dragEl = null, readTxt = '', lastTf = {}, lastRot = '';
  var arrowAng = -45, plugAng = 0, tagBelow = false, lastPoll = 0, lockW = 28, lockH = 28;

  /* ---------------- helpers ---------------- */
  function pad(n, l) { n = String(Math.max(0, Math.round(n))); while (n.length < l) n = '0' + n; return n; }
  function setTf(el, key, v) { if (lastTf[key] !== v) { lastTf[key] = v; el.style.transform = v; } }
  function toggle(el, c, on) { if (on !== el.classList.contains(c)) el.classList[on ? 'add' : 'remove'](c); }
  function rectOf(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
  function setFrame(w, h) {
    elFrame.style.setProperty('--w', Math.round(w) + 'px');
    elFrame.style.setProperty('--h', Math.round(h) + 'px');
  }
  function place(el, x, y) { el.style.setProperty('--x', x + 'px'); el.style.setProperty('--y', y + 'px'); }

  /* ---------------- mode resolution ---------------- */
  var LOCK = 'a,button,[role="button"],summary';
  var HEAD = '.h-xl,.h-l,.contact__big,.hero__name,.beyond__quote';
  var READ = 'p,li,blockquote,.tl__item h3,.repo span';
  var KNOWN = { crosshair: 1, lock: 1, open: 1, read: 1, radar: 1, drag: 1, lens: 1, scan: 1, plug: 1, code: 1, native: 1 };

  function resolve(t) {
    if (!t || !t.closest) return ['crosshair', null];
    var n = t.closest('[data-cx]');
    if (n) { var m = n.getAttribute('data-cx'); return [KNOWN[m] ? m : 'crosshair', n]; }
    if (t.closest('input[type="text"],input[type="email"],input[type="search"],input[type="url"],input[type="tel"],input[type="number"],input:not([type]),textarea,[contenteditable="true"]')) return ['native', null];
    if ((n = t.closest('input[type="range"]'))) return ['drag', n];
    if ((n = t.closest(LOCK)) && !n.closest('.proj:not(.proj--more)')) return ['lock', n];
    if ((n = t.closest('.proj:not(.proj--more)'))) return ['open', n];
    if ((n = t.closest('pre,code'))) return ['code', n];
    if ((n = t.closest('.console,[data-demo],.demo'))) return ['scan', n];
    if ((n = t.closest(HEAD))) return ['lens', n];
    if (heroIn && heroEl) return ['lens', heroEl];
    if ((n = t.closest(READ))) return ['read', n];
    if (t.closest('#heroCanvas')) return ['radar', t.closest('#heroCanvas')];
    return ['crosshair', null];
  }

  function lockTag(el) {
    var href = el.getAttribute('href') || '';
    var tgt = el.getAttribute('target');
    if (/resume\.pdf/i.test(href) || /\.pdf($|[?#])/i.test(href)) return '↓ PDF';
    if (/^mailto:/i.test(href)) return '✉ MAIL';
    if (tgt === '_blank') return '↗ EXTERNAL';
    if (href.charAt(0) === '#') {
      var name = '';
      if (href.length > 1) {
        try {
          var s = doc.querySelector(href);
          var sec = s && (s.hasAttribute('data-section') ? s : s.closest('[data-section]'));
          if (sec) name = sec.getAttribute('data-section').replace(/\s*\/\s*/, ' ');
        } catch (e) {}
      }
      return name ? 'JUMP → ' + name : 'JUMP ↑';
    }
    if (el.tagName === 'SUMMARY') return 'TOGGLE';
    if (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button') return el.getAttribute('data-cursor') || 'EXECUTE';
    return el.getAttribute('data-cursor') || 'FOLLOW';
  }

  function setMode(m, node) {
    if (m === mode && node === modeNode) return;
    var old = mode;
    mode = m; modeNode = node;
    if (old) cx.classList.remove('cx-m-' + old);
    cx.classList.add('cx-m-' + m);
    lockEl = null; dragEl = null;
    var tag = '', w = 28, h = 28, ro = [20, 18], to = [14, 14];
    switch (m) {
      case 'lock':
        lockEl = node; lockR = rectOf(node);
        w = max(28, lockR.w + 12); h = max(28, lockR.h + 12);
        tag = lockTag(node); lockW = w; lockH = h; tagBelow = lockR.y - h / 2 + lockR.h / 2 - 22 < 2; to = [-w / 2, tagBelow ? h / 2 + 6 : -h / 2 - 20];
        break;
      case 'open': w = h = 104; break;
      case 'read': {
        var cs = getComputedStyle(node), lh = parseFloat(cs.lineHeight);
        if (!(lh > 0)) lh = (parseFloat(cs.fontSize) || 16) * 1.3;
        elIb.style.setProperty('--lh', Math.round(min(40, max(14, lh))) + 'px');
        break;
      }
      case 'radar': w = h = 70; ro = [42, 38]; canvasEl = node; canvasR = rectOf(node); break;
      case 'drag': dragEl = node; ro = [-20, 20]; break;
      case 'lens': w = h = 168; ensureHomage(node); break;
      case 'scan': w = h = 48; tag = 'SCAN'; to = [-24, -24 - 20]; break;
      case 'plug': tag = (node && node.getAttribute('data-cx-label')) || ''; to = [16, 12]; break;
    }
    if (m === 'lens' && node && node.getAttribute('data-secret')) { X.last = performance.now(); SX.start(node); } else SX.stop();
    setFrame(w, h);
    place(elRead, ro[0], ro[1]); place(elTag, to[0], to[1]);
    elTag.textContent = tag; toggle(elTag, 'on', !!tag);
    readTxt = '';
  }

  function applyTarget(t) {
    lastTarget = t;
    var inHero = !!(t && t.closest && t.closest('#top'));
    if (inHero !== heroActive || (inHero && !heroR)) {
      heroActive = inHero;
      if (!heroEl) heroEl = doc.querySelector('.hero__name');
      heroR = (inHero && heroEl) ? rectOf(heroEl) : null;
      if (!inHero) heroIn = false;
    }
    var r = resolve(t);
    setMode(r[0], r[1]);
  }

  /* ---------------- events ---------------- */
  function show() {
    if (shown) return;
    shown = true;
    rx = px; ry = py; rvx = rvy = 0; ppx = px; ppy = py;
    root.classList.add('cx-on');
    cx.classList.add('cx-show'); lens.classList.add('cx-show');
    start();
  }
  function hide() {
    if (!shown) return;
    shown = false; down = false; SX.stop();
    cx.classList.remove('cx-show', 'cx-down'); lens.classList.remove('cx-show');
    stop();
  }
  function start() { if (!running && shown && !doc.hidden) { running = true; last = performance.now(); rafId = requestAnimationFrame(frame); } }
  function stop() { running = false; if (rafId) cancelAnimationFrame(rafId); rafId = 0; }

  function onMove(e) {
    if (e.pointerType === 'touch') { hide(); return; }
    px = e.clientX; py = e.clientY;
    lastMoveT = e.timeStamp || performance.now();
    if (!shown) { applyTarget(e.target); show(); }
  }
  function reresolve() { var t = doc.elementFromPoint(px, py); if (t) applyTarget(t); }

  var scrollTimer = 0;
  function onScroll() {
    lastSY = window.scrollY || window.pageYOffset || 0;
    dirty = true; clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () { if (shown) { dirty = true; reresolve(); } }, 140);
  }

  doc.addEventListener('pointermove', onMove, { passive: true, capture: true });
  doc.addEventListener('pointerover', function (e) {
    if (e.pointerType === 'touch') return;
    px = e.clientX; py = e.clientY;
    applyTarget(e.target);
  }, { passive: true, capture: true });
  doc.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') return;
    down = true; toggle(cx, 'cx-down', true);
  }, { passive: true, capture: true });
  function up() { down = false; toggle(cx, 'cx-down', false); }
  doc.addEventListener('pointerup', up, { passive: true, capture: true });
  doc.addEventListener('pointercancel', up, { passive: true, capture: true });
  window.addEventListener('blur', up);
  doc.addEventListener('click', function () { setTimeout(function () { if (shown) reresolve(); }, 80); }, { passive: true, capture: true });
  root.addEventListener('mouseleave', hide);
  doc.addEventListener('mouseout', function (e) { if (!e.relatedTarget) hide(); }, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { dirty = true; if (shown) reresolve(); }, { passive: true });
  doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
  if (mqFine.addEventListener) mqFine.addEventListener('change', function (e) {
    enabled = e.matches;
    if (!enabled) { hide(); root.classList.remove('cx-on'); cx.style.display = lens.style.display = 'none'; }
    else cx.style.display = lens.style.display = '';
  });

  /* ---------------- frame loop ---------------- */
  function frame(ts) {
    if (!running) return;
    rafId = requestAnimationFrame(frame);
    var dt = (ts - last) / 1000; last = ts;
    if (dt <= 0) return;
    if (dt > .05) dt = .05;

    // cached-rect maintenance (once, only when scroll/resize flagged)
    if (dirty) {
      dirty = false;
      if (heroActive && heroEl) heroR = rectOf(heroEl);
      if (mode === 'radar' && canvasEl) canvasR = rectOf(canvasEl);
      if (mode === 'lens') SX.refresh();
    }
    // hero name has pointer-events:none -> test pointer against its cached rect
    if (heroActive && heroR) {
      var inn = px >= heroR.x && px <= heroR.x + heroR.w && py >= heroR.y && py <= heroR.y + heroR.h;
      if (inn !== heroIn) { heroIn = inn; applyTarget(lastTarget); }
    }
    // locked element: single rect read per frame (magnetic buttons move)
    if (mode === 'lock' && lockEl) {
      if (!lockEl.isConnected) { reresolve(); }
      else {
        var r = lockEl.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) { reresolve(); }
        else {
          if (abs(r.width - lockR.w) > .5 || abs(r.height - lockR.h) > .5) {
            var w = max(28, r.width + 12), h = max(28, r.height + 12);
            setFrame(w, h); lockW = w; lockH = h; tagBelow = null;
          }
          lockR.x = r.left; lockR.y = r.top; lockR.w = r.width; lockR.h = r.height;
          var tb = r.top + r.height / 2 - lockH / 2 - 22 < 2;
          if (tb !== tagBelow) { tagBelow = tb; place(elTag, -lockW / 2, tb ? lockH / 2 + 6 : -lockH / 2 - 20); }
        }
      }
    }

    // content may move under a still pointer (reveals, panels): cheap 4Hz re-resolve
    if (ts - lastPoll > 250) { lastPoll = ts; if (sp < 30 && mode !== 'lock') reresolve(); }

    // pointer kinematics
    var dx = px - ppx, dy = py - ppy; ppx = px; ppy = py;
    var inst = hyp(dx, dy) / dt;
    sp += (inst - sp) * (1 - exp(-dt * 10));
    if (inst > 80) {
      var d = Math.atan2(dy, dx) - ang;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      ang += d * (1 - exp(-dt * 13));
    }

    // idle
    var now = performance.now();
    var idleMs = now - lastMoveT;
    idleOn = idleMs > 2500 && mode !== 'lock' && mode !== 'open';
    if (!RM) {
      if (idleOn) idleRot += 18 * dt;
      else {
        var tg = Math.round(idleRot / 90) * 90;
        idleRot += (tg - idleRot) * (1 - exp(-dt * 8));
        if (abs(tg - idleRot) < .02) idleRot = tg % 360;
      }
    }

    // scroll velocity
    if (lastSY !== prevSY) { var v = (lastSY - prevSY) / dt; prevSY = lastSY; sv += (v - sv) * (1 - exp(-dt * 14)); scrT = now; }
    else sv *= exp(-dt * 7);
    var asv = abs(sv);
    if (!scrOn && asv > 900) scrOn = true; else if (scrOn && asv < 500) scrOn = false;
    var sTarget = (!RM && scrOn) ? min(asv / 4500, .32) : 0;
    scrF += (sTarget - scrF) * (1 - exp(-dt * 12));

    // ring spring: critically damped, exact solution, dt-normalised
    var tx = px, ty = py;
    if (mode === 'lock' && lockEl) { tx = lockR.x + lockR.w / 2; ty = lockR.y + lockR.h / 2; }
    var wn = mode === 'lock' ? 44 : 62, e = exp(-wn * dt);
    var ddx = rx - tx, ddy = ry - ty;
    var jx = rvx + wn * ddx, jy = rvy + wn * ddy;
    rx = tx + (ddx + jx * dt) * e; ry = ty + (ddy + jy * dt) * e;
    rvx = (rvx - wn * jx * dt) * e; rvy = (rvy - wn * jy * dt) * e;

    // press spring (under-damped on release -> overshoot)
    var pt = down ? (mode === 'lock' ? .92 : .8) : 1;
    var pw = 48, pz = down ? .9 : .34, n = max(1, Math.ceil(dt / .004)), hh = dt / n;
    for (var i = 0; i < n; i++) { pv += (-pw * pw * (pr - pt) - 2 * pz * pw * pv) * hh; pr += pv * hh; }

    // magnet
    mag += ((mode === 'lock' ? 1 : 0) - mag) * (1 - exp(-dt * 16));
    var dotX = px, dotY = py;
    if (mag > .003 && lockEl) {
      dotX += (lockR.x + lockR.w / 2 - px) * .22 * mag;
      dotY += (lockR.y + lockR.h / 2 - py) * .22 * mag;
    }
    setTf(elP, 'p', 'translate3d(' + dotX.toFixed(2) + 'px,' + dotY.toFixed(2) + 'px,0)');
    setTf(elR, 'r', 'translate3d(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px,0)');

    // reticle shape: directional stretch (screen-space), idle rotation, press, scroll
    var stT = (!RM && mode === 'crosshair') ? min(sp / 2200, 1) : 0;
    st += (stT - st) * (1 - exp(-dt * 16));
    var tf = '';
    if (scrF > .004) tf += 'scale(1,' + (1 + scrF).toFixed(3) + ') ';
    if (st > .008) {
      var a = (ang * 180 / PI).toFixed(1);
      tf += 'rotate(' + a + 'deg) scale(' + (1 + .6 * st).toFixed(3) + ',' + (1 - .25 * st).toFixed(3) + ') rotate(-' + a + 'deg) ';
    }
    if (idleRot) tf += 'rotate(' + idleRot.toFixed(2) + 'deg) ';
    tf += 'scale(' + (pr * (mode === 'lens' && !RM ? 1 + min(sp / 2400, 1) * .14 : 1)).toFixed(3) + ')';
    setTf(elRot, 'rot', tf);

    // mode-specific direct writes
    var deg = ang * 180 / PI;
    switch (mode) {
      case 'open':
        arrowAng = RM ? -45 : deg; setTf(elArrow, 'arr', 'rotate(' + (arrowAng + 45).toFixed(1) + 'deg)');
        break;
      case 'plug':
        plugAng = RM ? -22 : deg; setTf(elPlug, 'plug', 'rotate(' + plugAng.toFixed(1) + 'deg)');
        break;
      case 'code':
        var g = 6 + min(sp / 55, 16);
        gap += (g - gap) * (1 - exp(-dt * 14));
        setTf(elCbl, 'cbl', 'translateX(' + (-gap).toFixed(1) + 'px)');
        setTf(elCbr, 'cbr', 'translateX(' + gap.toFixed(1) + 'px)');
        break;
    }

    // lens (sibling element so mix-blend-mode sees the page)
    var lT = mode === 'lens' ? 1 : 0;
    lensA += (lT - lensA) * (1 - exp(-dt * (lT ? 14 : 20)));
    if (lensA > .004) {
      setTf(lens, 'lensp', 'translate3d(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px,0)');
      var grow = RM ? 0 : min(sp / 2400, 1) * .14;
      var ls = (.2 + .8 * lensA) * (1 + grow) * (pr < 1 ? pr : 1 + (pr - 1) * .5);
      elLensD.style.opacity = lensA.toFixed(3);
      SX.frame(ts, rx, ry, ls);
      setTf(elLensD, 'lensd', 'scale(' + ls.toFixed(3) + ')');
    } else { if (elLensD.style.opacity !== '0') elLensD.style.opacity = '0'; if (SX.active()) SX.frame(ts, rx, ry, 0.2); }

    // radar bearing / readout text
    var txt = '';
    if (mode === 'radar' && canvasR) {
      var ccx = canvasR.x + canvasR.w * (window.innerWidth >= 820 ? .62 : .5), ccy = canvasR.y + canvasR.h / 2;
      var brg = Math.atan2(px - ccx, -(py - ccy)) * 180 / PI; if (brg < 0) brg += 360;
      setTf(elBrg, 'brg', 'rotate(' + brg.toFixed(1) + 'deg)');
      txt = 'BRG ' + pad(brg % 360, 3) + '° · CLICK TO PULSE';
    } else if (mode === 'drag' && dragEl) {
      txt = 'VAL ' + dragEl.value;
    }
    if (scrOn && (mode === 'crosshair' || mode === 'radar' || mode === 'drag')) {
      txt = 'SCR ' + (sv > 0 ? '↓' : '↑') + ' ' + Math.round(asv / 10) * 10 + ' px/s';
    } else if (mode === 'crosshair') {
      if (idleOn) { var s = Math.round(idleMs / 1000); txt = 'IDLE 00:' + pad(s % 60, 2); }
      else txt = 'X' + pad(px, 4) + ' Y' + pad(py, 4);
    }
    if (txt !== readTxt) { readTxt = txt; elRead.textContent = txt; }
  }

  /* ---------------- mount ---------------- */
  function mount() {
    if (!doc.body) return;
    doc.body.appendChild(lens); doc.body.appendChild(sec); doc.body.appendChild(cx);
    lastSY = prevSY = window.scrollY || 0;
  }
  if (doc.body) mount(); else doc.addEventListener('DOMContentLoaded', mount);
})();
