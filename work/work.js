(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // reveal on scroll
  var rv = [].slice.call(document.querySelectorAll('.wk-rv'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('is-in'); });
  }

  // reading progress
  var fill = document.querySelector('.wk-rail__fill');
  var pct = document.querySelector('.wk-pct');
  var ticking = false;
  function update() {
    ticking = false;
    var h = root.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(1, Math.max(0, window.pageYOffset / h)) : 1;
    if (fill) fill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
    if (pct) pct.textContent = 'READ ' + String(Math.round(p * 100)).padStart(3, '0') + '%';
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  // copy-link buttons
  function copy(text, btn, doneLabel) {
    function ok() {
      var old = btn.getAttribute('data-label') || btn.textContent;
      btn.setAttribute('data-label', old);
      btn.textContent = doneLabel;
      btn.classList.add('is-done');
      setTimeout(function () { btn.textContent = old; btn.classList.remove('is-done'); }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, function () { fallback(text); ok(); });
    } else { fallback(text); ok(); }
  }
  function fallback(text) {
    var t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(t);
  }
  [].slice.call(document.querySelectorAll('[data-copy]')).forEach(function (b) {
    b.addEventListener('click', function () {
      var base = (document.querySelector('link[rel=canonical]') || {}).href || location.href.split('#')[0];
      var hash = b.getAttribute('data-copy');
      copy(hash ? base + '#' + hash : base, b, hash ? 'COPIED' : 'LINK COPIED');
      if (hash && history.replaceState) history.replaceState(null, '', '#' + hash);
    });
  });
})();
