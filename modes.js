/* modes — CINEMA / QUICK toggle + auto LITE mode */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, win = window;
  var KEY = 'kwt.mode';
  var mode = 'cinema';
  var lite = false;
  var autoLiteOff = false;
  var params;
  try { params = new URLSearchParams(win.location.search); } catch (e) { params = null; }

  function lsGet() { try { return win.localStorage.getItem(KEY); } catch (e) { return null; } }
  function lsSet(v) { try { win.localStorage.setItem(KEY, v); } catch (e) { /* ignore */ } }

  /* ---- early apply (before first paint of deferred content) ---- */
  var stored = lsGet();
  if (stored === 'quick' || stored === 'cinema') mode = stored;
  if (params) {
    if (params.get('quick') === '1') { mode = 'quick'; lsSet('quick'); }
    else if (params.get('cinema') === '1') { mode = 'cinema'; lsSet('cinema'); }
  }
  root.classList.toggle('is-quick', mode === 'quick');
  if (mode === 'quick') { try { win.sessionStorage.setItem('booted', '1'); } catch (e) { /* ignore */ } }
  if (params && params.get('lite') === '1') { lite = true; root.classList.add('is-lite'); }

  function emitLite() {
    try { win.dispatchEvent(new CustomEvent('kwt:lite', { detail: lite })); } catch (e) { /* ignore */ }
  }

  /* ---- keep place across layout change ---- */
  function currentSection() {
    var secs = doc.querySelectorAll('[data-section]');
    var mid = win.innerHeight / 2, best = null, bestD = Infinity;
    for (var i = 0; i < secs.length; i++) {
      var r = secs[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom >= mid) return { el: secs[i], top: r.top };
      var d = Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
      if (d < bestD) { bestD = d; best = { el: secs[i], top: r.top }; }
    }
    return best;
  }
  function restore(anchor) {
    if (!anchor) return;
    var dy = anchor.el.getBoundingClientRect().top - anchor.top;
    if (Math.abs(dy) > 1) win.scrollTo({ top: win.scrollY + dy, left: 0, behavior: 'instant' });
  }
  function relayout(anchor) {
    restore(anchor);
    win.dispatchEvent(new Event('resize'));
    win.requestAnimationFrame(function () {
      win.requestAnimationFrame(function () {
        win.dispatchEvent(new Event('resize'));
        win.requestAnimationFrame(function () { restore(anchor); });
      });
    });
  }

  /* ---- UI ---- */
  var switches = [];
  var pill = null, tip = null, tipTimer = 0;

  function buildSwitch(cls) {
    var wrap = doc.createElement('div');
    wrap.className = 'md-switch ' + (cls || '');
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Viewing mode');
    wrap.innerHTML =
      '<span class="md-ind" aria-hidden="true"></span>' +
      '<button type="button" class="md-btn" data-mode="cinema" aria-pressed="false" title="Full cinematic experience"><span class="md-dot"></span>CINEMA</button>' +
      '<button type="button" class="md-btn" data-mode="quick" aria-pressed="false" title="Fast lane: skip the scenes"><span class="md-dot"></span>QUICK</button>';
    wrap.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.md-btn') : null;
      if (b) { api.set(b.getAttribute('data-mode'), true); }
    });
    switches.push(wrap);
    return wrap;
  }
  function paint() {
    for (var i = 0; i < switches.length; i++) {
      var btns = switches[i].querySelectorAll('.md-btn');
      for (var j = 0; j < btns.length; j++) {
        var on = btns[j].getAttribute('data-mode') === mode;
        btns[j].setAttribute('aria-pressed', on ? 'true' : 'false');
        btns[j].classList.toggle('is-on', on);
      }
      switches[i].setAttribute('data-mode', mode);
    }
  }

  function hideTip() {
    if (!tip) return;
    clearTimeout(tipTimer);
    tip.classList.remove('is-show');
    var t = tip; tip = null;
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 600);
  }
  function showTip() {
    var seen = null;
    try { seen = win.localStorage.getItem('kwt.modeTip'); } catch (e) { /* ignore */ }
    if (seen || mode === 'quick') return;
    try { win.localStorage.setItem('kwt.modeTip', '1'); } catch (e) { /* ignore */ }
    tip = doc.createElement('div');
    tip.className = 'md-tip';
    tip.setAttribute('role', 'note');
    tip.innerHTML = 'IN A HURRY? <b>&rarr; QUICK</b>';
    doc.body.appendChild(tip);
    win.requestAnimationFrame(function () { if (tip) tip.classList.add('is-show'); });
    tipTimer = setTimeout(hideTip, 6000);
  }

  function mount() {
    var read = doc.querySelector('.hud__read');
    if (read) read.insertBefore(buildSwitch('md-switch--hud'), read.firstChild);
    var menu = doc.getElementById('menu');
    if (menu) {
      var holder = doc.createElement('div');
      holder.className = 'md-menu';
      holder.innerHTML = '<span class="md-menu__l">VIEWING MODE</span>';
      holder.appendChild(buildSwitch('md-switch--menu'));
      menu.appendChild(holder);
    }
    var sc = doc.getElementById('skipCine');
    if (sc) sc.addEventListener('click', function () { api.set('quick', true); });
    pill = buildSwitch('md-switch--pill');
    pill.setAttribute('role', 'region');
    doc.body.appendChild(pill);
    paint();
    // show the tip once the boot overlay is out of the way
    var delay = mode === 'quick' ? 0 : 3200;
    setTimeout(showTip, delay);
  }

  /* ---- public API ---- */
  var api = {
    get: function () { return mode; },
    set: function (m, fromUi) {
      if (m !== 'cinema' && m !== 'quick') return mode;
      if (m === mode) return mode;
      var anchor = currentSection();
      mode = m;
      lsSet(m);
      root.classList.toggle('is-quick', m === 'quick');
      if (m === 'quick') { try { win.sessionStorage.setItem('booted', '1'); } catch (e) { /* ignore */ } }
      paint();
      hideTip();
      relayout(anchor);
      try { win.dispatchEvent(new CustomEvent('kwt:mode', { detail: m })); } catch (e) { /* ignore */ }
      return mode;
    },
    get lite() { return lite; },
    setLite: function (v) {
      v = !!v;
      if (v === lite) return;
      lite = v;
      root.classList.toggle('is-lite', v);
      emitLite();
    }
  };
  win.KWTMode = api;

  /* ---- FPS monitor ---- */
  var toastEl = null, toastTimer = 0;
  function toast() {
    if (toastEl) return;
    toastEl = doc.createElement('div');
    toastEl.className = 'md-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.innerHTML = '<i class="md-toast__dot"></i><span>LOW FPS DETECTED &middot; LITE MODE ON</span><button type="button" class="md-toast__undo">UNDO</button>';
    toastEl.querySelector('button').addEventListener('click', function () {
      autoLiteOff = true;
      api.setLite(false);
      dismiss();
    });
    doc.body.appendChild(toastEl);
    win.requestAnimationFrame(function () { if (toastEl) toastEl.classList.add('is-show'); });
    toastTimer = setTimeout(dismiss, 8000);
  }
  function dismiss() {
    clearTimeout(toastTimer);
    var t = toastEl; toastEl = null;
    if (!t) return;
    t.classList.remove('is-show');
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 500);
  }

  function monitor() {
    var t0 = performance.now();
    var last = 0;
    var frames = [];       // timestamps in the rolling 2s window
    var lowSince = 0;
    var lastCheck = 0;
    var running = true;

    function reset() { frames.length = 0; lowSince = 0; last = 0; }
    doc.addEventListener('visibilitychange', reset);
    win.addEventListener('blur', reset);

    function tick(now) {
      if (!running) return;
      win.requestAnimationFrame(tick);
      if (doc.hidden || lite || autoLiteOff) { reset(); return; }
      if (now - last > 1000 && last) { reset(); }   // returned from background / stall: don't count
      last = now;
      if (now - t0 < 3000 || !doc.body.classList.contains('is-loaded')) { frames.length = 0; lowSince = 0; return; }
      frames.push(now);
      while (frames.length && now - frames[0] > 2000) frames.shift();
      if (now - lastCheck < 250) return;
      lastCheck = now;
      if (frames.length < 2 || now - frames[0] < 1800) return;   // need a full window
      var fps = (frames.length - 1) * 1000 / (now - frames[0]);
      if (fps < 40) {
        if (!lowSince) lowSince = now;
        if (now - lowSince >= 3000) {
          running = false;
          api.setLite(true);
          toast();
        }
      } else { lowSince = 0; }
    }
    win.requestAnimationFrame(tick);
  }

  function init() {
    mount();
    if (lite) emitLite();
    if (!(params && params.get('lite') === '1')) monitor();
    if (mode === 'quick') win.dispatchEvent(new Event('resize'));
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
