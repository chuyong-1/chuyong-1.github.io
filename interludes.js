/* Interludes — cinematic scroll-scrubbed sequences between sections.
   Each <div class="interlude" data-scene="key"> becomes a tall scroll track with a
   sticky 100vh stage. Scenes register: window.Scenes[key] = { mount(sceneEl, ctx) -> { update(p, ctx), destroy?() } }
   p = 0..1 progress through the interlude (0 = stage just pinned, 1 = about to release). */
(function () {
  'use strict';
  var doc = document, win = window;
  var reduced = win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els = Array.prototype.slice.call(doc.querySelectorAll('.interlude'));
  if (!els.length) return;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function pad(n, l) { n = String(Math.floor(n)); while (n.length < l) n = '0' + n; return n; }

  var items = els.map(function (el, i) {
    var stage = doc.createElement('div'); stage.className = 'il__stage';
    var scene = doc.createElement('div'); scene.className = 'il__scene il__scene--' + (el.dataset.scene || '');
    var chap = el.dataset.chapter || pad(i + 1, 2);
    stage.innerHTML =
      '<div class="il__bar il__bar--t"></div><div class="il__bar il__bar--b"></div>' +
      '<div class="il__card"><span class="il__chap">CHAPTER ' + chap + '</span><span class="il__title">' + (el.dataset.title || '') + '</span></div>' +
      '<div class="il__meta il__meta--l"><span class="il__rec"></span>REC · SCENE ' + chap + '</div>' +
      '<div class="il__meta il__meta--r"><b class="il__tc">00:00:00:00</b> · 24 FPS</div>' +
      '<div class="il__prog"><i></i></div>';
    stage.insertBefore(scene, stage.firstChild);
    // cinema-style skip: jumps to the end of this sequence (mouse/touch convenience; keyboard users have the skip links)
    var skip = doc.createElement('button');
    skip.type = 'button'; skip.className = 'il__skip'; skip.tabIndex = -1;
    skip.setAttribute('data-cursor', 'SKIP');
    skip.innerHTML = 'SKIP SCENE <b>▸▸</b>';
    skip.addEventListener('click', function () {
      var r = el.getBoundingClientRect();
      win.scrollTo({ top: r.top + win.scrollY + el.offsetHeight - win.innerHeight * 0.15, behavior: 'smooth' });
    });
    stage.appendChild(skip);
    stage.setAttribute('aria-hidden', 'true');
    // the stage is decorative; expose a short text equivalent instead
    var sr = doc.createElement('p'); sr.className = 'sr-only';
    sr.textContent = 'Cinematic interlude: ' + (el.dataset.title ? el.dataset.title.charAt(0) + el.dataset.title.slice(1).toLowerCase() : 'scene ' + chap) + (el.dataset.desc ? ' \u2014 ' + el.dataset.desc : '') + '. Decorative; skip ahead to continue.';
    el.appendChild(sr);
    el.appendChild(stage);
    return {
      el: el, stage: stage, scene: scene, key: el.dataset.scene, inst: null, mounted: false,
      card: stage.querySelector('.il__card'), tc: stage.querySelector('.il__tc'),
      prog: stage.querySelector('.il__prog i'), top: 0, h: 0, lastP: -1
    };
  });

  var vh = win.innerHeight, vw = win.innerWidth, lastY = win.scrollY, vel = 0, lastT = performance.now();
  function measure() {
    vh = win.innerHeight; vw = win.innerWidth;
    items.forEach(function (it) {
      var r = it.el.getBoundingClientRect();
      it.top = r.top + win.scrollY; it.h = it.el.offsetHeight;
    });
  }

  function ctx(it, dt, t) { return { w: vw, h: vh, dt: dt, t: t, vel: vel, reduced: reduced, stage: it.stage, el: it.el }; }

  function mount(it, t) {
    if (it.mounted) return;
    it.mounted = true;
    var S = win.Scenes && win.Scenes[it.key];
    if (S && typeof S.mount === 'function') {
      try { it.inst = S.mount(it.scene, ctx(it, 16, t)) || null; } catch (e) { console.error('[interlude ' + it.key + ']', e); }
    }
  }

  function frame(t) {
    var dt = Math.min(64, t - lastT); lastT = t;
    var y = win.scrollY;
    vel += ((y - lastY) / Math.max(dt, 1) * 1000 - vel) * 0.2; lastY = y;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var start = it.top, end = it.top + it.h - vh;
      var near = y + vh * 2 > start && y < it.top + it.h + vh;
      if (!near) continue;
      mount(it, t);
      var visible = y + vh > start && y < it.top + it.h;
      if (!visible) continue;
      var p = reduced ? 1 : clamp((y - start) / Math.max(1, end - start), 0, 1);
      var lb = reduced ? 0 : smooth(0, 0.1, p) * (1 - smooth(0.9, 1, p));
      it.stage.style.setProperty('--lb', lb.toFixed(3));
      it.stage.style.setProperty('--p', p.toFixed(4));
      var ps = reduced ? 0.1 : (y - start) / vh; // card timing in viewport units so long scenes don't keep it up
      var cardIn = smooth(0.03, 0.09, ps) * (1 - smooth(0.19, 0.25, ps));
      it.card.style.opacity = cardIn.toFixed(3);
      it.card.style.transform = 'translate(-50%,' + ((1 - cardIn) * 14).toFixed(1) + 'px)';
      it.prog.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      var frames = Math.floor(p * 24 * 6);
      it.tc.textContent = '00:00:' + pad(frames / 24, 2) + ':' + pad(frames % 24, 2);
      if (it.inst && typeof it.inst.update === 'function') {
        try { it.inst.update(p, ctx(it, dt, t)); } catch (e) { console.error('[interlude ' + it.key + ']', e); it.inst = null; }
      }
    }
    requestAnimationFrame(frame);
  }

  function init() {
    measure();
    requestAnimationFrame(frame);
    win.addEventListener('resize', function () { measure(); items.forEach(function (it) { if (it.inst && it.inst.resize) try { it.inst.resize(ctx(it, 16, performance.now())); } catch (e) {} }); }, { passive: true });
    win.addEventListener('load', measure);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure);
    setInterval(measure, 2000); // cheap safety net for late layout shifts (patch bay, demos)
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
