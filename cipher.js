/* cipher.js — while drag-selecting text, the selected glyphs are covered by live cipher text (canvas overlay);
   on release they decrypt left-to-right. The DOM and the real selection are never touched, so copy gives the original. */
(function () {
  'use strict';
  if (!window.matchMedia('(pointer: fine)').matches) return;
  var doc = document, win = window, MAX = 600;
  var EXCL = 'input,textarea,select,[contenteditable],.console,[data-demo],.demo,#cx,#cx-sec,#cx-hud,#bh-layer,#bh-count,#cf-chip,script,style,noscript';
  var GL = '01#$%&*+<>/\\|=?ÆØ§¶∆Ωµ≠≈◊▓▒░';
  var HEX = '0123456789ABCDEF';
  var RM = function () { return win.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var rs = getComputedStyle(doc.documentElement);
  function col(n, fb) { var v = (rs.getPropertyValue(n) || '').trim(); return /^#[0-9a-f]{6}$/i.test(v) ? v : fb; }
  var SIG = col('--signal', '#ff4f1a'), INK = col('--ink', '#0b0b0a'), BONE = col('--bone', '#e9e5da');

  var cv, ctx, chip, l1, l2, W = 0, H = 0, dpr = 1;
  var chars = new Map(), cache = new WeakMap(), ids = new WeakMap(), idN = 0, mr = doc.createRange();
  var down = false, session = false, suppress = false, raf = 0, pending = false;
  var mx = 0, my = 0, startSY = 0, count = 0, tooMuch = false, released = false, lastHex = 0, doneAt = 0, chipHide = 0;

  function init() {
    cv = doc.createElement('canvas'); cv.id = 'cf-canvas'; cv.setAttribute('aria-hidden', 'true');
    chip = doc.createElement('div'); chip.id = 'cf-chip'; chip.setAttribute('aria-hidden', 'true');
    chip.innerHTML = '<span class="cf-l1"></span><span class="cf-hex"></span>';
    l1 = chip.firstChild; l2 = chip.lastChild;
    doc.body.appendChild(cv); doc.body.appendChild(chip);
    ctx = cv.getContext('2d'); size();
  }
  function size() {
    dpr = Math.min(win.devicePixelRatio || 1, 2); W = win.innerWidth; H = win.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function hexLine() { var s = ''; for (var i = 0; i < 6; i++) s += HEX.charAt((Math.random() * 16) | 0) + HEX.charAt((Math.random() * 16) | 0) + ' '; return s; }

  /* ---------- selection -> char list ---------- */
  function nodeInfo(node) {
    var inf = cache.get(node);
    if (!inf) {
      var el = node.parentElement, cs = el ? getComputedStyle(el) : null;
      inf = { fs: cs ? parseFloat(cs.fontSize) || 16 : 16, ex: !el || !!el.closest(EXCL), r: [] };
      cache.set(node, inf);
    }
    return inf;
  }
  function collect(rg, out) {
    var root = rg.commonAncestorContainer, nodes = [];
    if (root.nodeType === 3) nodes.push(root);
    else {
      var w = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
      while ((n = w.nextNode())) { if (n.nodeValue.trim() && rg.intersectsNode(n)) nodes.push(n); if (nodes.length > 400) break; }
    }
    for (var k = 0; k < nodes.length; k++) {
      var node = nodes[k], inf = nodeInfo(node); if (inf.ex) continue;
      var s = node === rg.startContainer ? rg.startOffset : 0, e = node === rg.endContainer ? rg.endOffset : node.nodeValue.length;
      var id = ids.get(node); if (!id) { id = ++idN; ids.set(node, id); }
      for (var i = s; i < e; i++) {
        var ch = node.nodeValue.charAt(i); if (/\s/.test(ch)) continue;
        var r = inf.r[i];
        if (!r) {
          mr.setStart(node, i); mr.setEnd(node, i + 1);
          var q = mr.getClientRects()[0];
          r = inf.r[i] = q && q.width > 1 ? [q.left, q.top, q.width, q.height] : 0;
        }
        if (r && r[1] > 64 - 4 && r[1] < H && r[0] < W) out.push({ key: id + ':' + i, r: r, ch: ch, fs: inf.fs });
        else if (r && r[1] <= 60) { /* under the fixed HUD: leave plain */ }
      }
    }
  }
  function update() {
    pending = false;
    if (!session || suppress) return;
    var sel = win.getSelection(), next = [], now = performance.now();
    tooMuch = false;
    if (sel && sel.rangeCount && !sel.isCollapsed) {
      var rg = sel.getRangeAt(0);
      if (rg.toString().length > MAX) tooMuch = true; else collect(rg, next);
    }
    var seen = {}, ord = 0, fresh = 0;
    for (var i = 0; i < next.length; i++) {
      var o = next[i], c = chars.get(o.key); seen[o.key] = 1;
      if (!c) { c = { x: o.r[0], y: o.r[1], w: o.r[2], h: o.r[3], ch: o.ch, fs: o.fs, st: 'enc', t0: now + Math.min(fresh++ * 7, 200), tr: 0, gl: '', gt: 0, ord: 0, hx: false }; chars.set(o.key, c); }
      else if (c.st === 'dec') { c.st = 'enc'; c.t0 = now; }
      c.ord = ord++;
    }
    chars.forEach(function (c, k) {
      if (!seen[k] && c.st === 'enc') { c.st = 'dec'; c.t0 = now; c.tr = now + (RM() ? 100 : 110 + Math.random() * 140); }
    });
    count = next.length;
    wake();
  }
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(update); } }

  /* ---------- render ---------- */
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }
  function cleanAll() {
    chars.clear(); count = 0; tooMuch = false; cv.classList.remove('on'); ctx.clearRect(0, 0, W, H);
    chip.classList.remove('on', 'ok', 'warn'); released = false;
  }
  function frame(now) {
    raf = 0;
    var rm = RM();
    ctx.clearRect(0, 0, W, H);
    var live = 0, enc = 0;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    chars.forEach(function (c, k) {
      var age = now - c.t0;
      if (c.st === 'dec' && now >= c.tr + 200) { chars.delete(k); return; }
      live++;
      if (c.st === 'enc') enc++;
      if (age < 0) return;
      var resolved = c.st === 'dec' && now >= c.tr;
      if (rm) {
        if (!resolved) { ctx.fillStyle = 'rgba(255,79,26,.22)'; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.fillStyle = SIG; ctx.fillRect(c.x, c.y + c.h - 1, c.w, 1); }
        return;
      }
      if (resolved) {                       // lock-on flash after decrypt
        var f = 1 - (now - c.tr) / 200;
        ctx.strokeStyle = 'rgba(255,79,26,' + (f * .9).toFixed(2) + ')'; ctx.lineWidth = 1;
        ctx.strokeRect(c.x + .5, c.y + .5, c.w - 1, c.h - 1);
        return;
      }
      ctx.fillStyle = INK; ctx.fillRect(c.x - .5, c.y, c.w + 1, c.h);
      var every = c.st === 'enc' ? 55 : 32;
      if (now - c.gt > every) {
        c.gt = now; c.hx = Math.random() < .12;
        c.gl = c.hx ? HEX.charAt((Math.random() * 16) | 0) + HEX.charAt((Math.random() * 16) | 0) : GL.charAt((Math.random() * GL.length) | 0);
      }
      var fresh = c.st === 'enc' && age < 220;
      ctx.font = '500 ' + (c.fs * (c.hx ? .52 : .9)).toFixed(1) + 'px "IBM Plex Mono", monospace';
      var cx = c.x + c.w / 2, cy = c.y + c.h / 2 + 1;
      if (Math.random() < .06) { ctx.fillStyle = 'rgba(233,229,218,.5)'; ctx.fillText(c.gl, cx + (Math.random() < .5 ? -1.6 : 1.6), cy); }
      ctx.fillStyle = (fresh || c.st === 'dec') ? BONE : SIG;
      if (fresh && age > 110) ctx.fillStyle = SIG;
      ctx.fillText(c.gl, cx, cy, c.w + 1);
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(c.x, c.y + c.h * .34, c.w, 1); ctx.fillRect(c.x, c.y + c.h * .68, c.w, 1);
    });
    // readout chip
    var showChip = session && (down || released || tooMuch);
    if (showChip) {
      if (!chip.classList.contains('on')) chip.classList.add('on');
      var tx = Math.min(mx + 18, W - 290), ty = Math.min(my + 24, H - 50);
      chip.style.transform = 'translate3d(' + Math.max(8, tx).toFixed(0) + 'px,' + Math.max(8, ty).toFixed(0) + 'px,0)';
      var t1;
      if (tooMuch) t1 = 'TOO MUCH PLAINTEXT';
      else if (released) t1 = live ? 'DECRYPTING · ' + count + ' CHARS' : 'DECRYPTED ✓';
      else t1 = 'ENCRYPTING · AES-256 · ' + count + ' CHARS';
      if (l1.textContent !== t1) l1.textContent = t1;
      chip.classList.toggle('warn', tooMuch); chip.classList.toggle('ok', released && !live);
      if (now - lastHex > 90) { lastHex = now; l2.textContent = (tooMuch ? '— — — — — — ' : hexLine()); }
    }
    cv.classList.toggle('on', live > 0);
    if (released && !live && !tooMuch) {
      if (!doneAt) doneAt = now;
      if (now - doneAt > 650) { chip.classList.remove('on', 'ok'); session = false; released = false; doneAt = 0; return; }
    } else doneAt = 0;
    if (live || showChip) raf = requestAnimationFrame(frame);
    else { cv.classList.remove('on'); chip.classList.remove('on'); }
  }

  /* ---------- lifecycle ---------- */
  function hardStop() {
    if (!cv) return;
    session = false; down = false; released = false; cleanAll();
  }
  function begin(e) {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    if (!cv) init();
    suppress = false; mx = e.clientX; my = e.clientY; startSY = win.scrollY || 0;
    var t = e.target;
    if (t && t.closest && t.closest(EXCL)) { session = false; down = true; return; }
    cleanAll(); cache = new WeakMap();
    down = true; session = true; released = false; doneAt = 0;
  }
  function end(e) {
    if (!down) return;
    down = false;
    if (!session) return;
    update();                              // capture the final selection
    var now = performance.now(), n = 0;
    chars.forEach(function (c) { if (c.st === 'enc') n++; });
    var span = Math.min(650, Math.max(400, 380 + n * 1.6)), rm = RM(), i = 0;
    chars.forEach(function (c) {
      if (c.st !== 'enc') return;
      c.st = 'dec'; c.t0 = Math.min(c.t0, now);
      c.tr = rm ? now + 160 : Math.max(now + 60, now + (c.ord / Math.max(n, 1)) * span + Math.random() * 70);
    });
    released = true; wake();
  }
  doc.addEventListener('pointerdown', begin, { passive: true, capture: true });
  doc.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true, capture: true });
  win.addEventListener('pointerup', end, { passive: true, capture: true });
  win.addEventListener('pointercancel', function () { suppress = true; hardStop(); }, { passive: true });
  doc.addEventListener('selectionchange', function () { if (down && session) schedule(); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') { suppress = true; hardStop(); } });
  win.addEventListener('blur', function () { suppress = true; hardStop(); });
  win.addEventListener('scroll', function () {
    if (!session && !chars.size) return;
    if (Math.abs((win.scrollY || 0) - startSY) > 2) { suppress = true; hardStop(); cache = new WeakMap(); }
  }, { passive: true });
  win.addEventListener('resize', function () { if (cv) { size(); cache = new WeakMap(); hardStop(); } }, { passive: true });
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { if (!cv) init(); }); else init();
})();
