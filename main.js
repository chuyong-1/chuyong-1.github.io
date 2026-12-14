/* FLIGHT DECK — main.js
 * Plain ES2020, no dependencies. Loaded with defer.
 * Contract: SPEC.md + index.html (ids/classes only from there).
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Helpers
   * ------------------------------------------------------------------ */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pad = (n, l) => String(Math.max(0, Math.round(n))).padStart(l, '0');
  const on = (el, ev, fn, opts) => { if (el) el.addEventListener(ev, fn, opts); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const mq = (q) => (window.matchMedia ? window.matchMedia(q) : { matches: false });
  const reduced = mq('(prefers-reduced-motion: reduce)').matches;
  const finePointer = mq('(pointer: fine) and (hover: hover)').matches;

  const root = document.documentElement;
  const body = document.body;

  /* element refs (all optional) */
  const el = {
    boot: $('#boot'), bootCount: $('#bootCount'), bootBar: $('#bootBar'), bootLog: $('#bootLog'),
    cursor: $('#cursor'), wipe: $('#wipe'), toast: $('#toast'),
    menu: $('#menu'), menuBtn: $('#menuBtn'),
    hudSection: $('#hudSection'), hudScroll: $('#hudScroll'), hudClock: $('#hudClock'),
    hero: $('#top'), heroName: $('.hero__name'), heroCanvas: $('#heroCanvas'),
    bgGrid: $('.bg-grid'), marquee: $('.marquee'),
    work: $('#work'), track: $('.work__track'), workProgress: $('#workProgress'), workCount: $('#workCount'),
    tl: $('.tl'), tlLine: $('.tl__line'),
    panel: $('#panel'), panelClose: $('#panelClose'), panelPrev: $('#panelPrev'), panelNext: $('#panelNext'),
    panelTag: $('#panelTag'), panelTitle: $('#panelTitle'), panelStat: $('#panelStat'),
    panelBody: $('#panelBody'), panelIdx: $('#panelIdx'),
  };
  const cursorDot = el.cursor && $('.cursor__dot', el.cursor);
  const cursorRing = el.cursor && $('.cursor__ring', el.cursor);
  const cursorRead = el.cursor && $('.cursor__read', el.cursor);
  const cursorLabel = el.cursor && $('.cursor__label', el.cursor);
  const marqueeInners = $$('.marquee__inner');

  /* shared mutable state */
  const mouse = { x: -100, y: -100, nx: 0, ny: 0, moved: false, seen: false };
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dirty = true; // forces scroll-effect recompute

  /* ------------------------------------------------------------------ *
   * Text scramble
   * ------------------------------------------------------------------ */
  const SCR = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/#_';
  function scrambleTo(node, target, dur) {
    if (!node) return;
    dur = dur || 400;
    if (node._scrRaf) cancelAnimationFrame(node._scrRaf);
    if (reduced) { node.textContent = target; node._scrRunning = false; return; }
    const len = target.length;
    const t0 = performance.now();
    node._scrRunning = true;
    const step = (now) => {
      const p = clamp((now - t0) / dur);
      const reveal = Math.floor(p * len);
      let out = '';
      for (let i = 0; i < len; i++) {
        const ch = target[i];
        out += (i < reveal || !/[A-Za-z0-9]/.test(ch)) ? ch : SCR[(Math.random() * SCR.length) | 0];
      }
      node.textContent = out;
      if (p < 1) node._scrRaf = requestAnimationFrame(step);
      else { node.textContent = target; node._scrRunning = false; node._scrRaf = 0; }
    };
    node._scrRaf = requestAnimationFrame(step);
  }

  function initScramble() {
    const items = $$('[data-scramble]');
    items.forEach((n) => {
      n.dataset.scrambleOrig = n.textContent;
      on(n, 'mouseenter', () => {
        if (n._scrRunning) return;
        scrambleTo(n, n.dataset.scrambleOrig, 400);
      });
    });
    if ('IntersectionObserver' in window && !reduced) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            io.unobserve(en.target);
            if (!en.target._scrRunning) scrambleTo(en.target, en.target.dataset.scrambleOrig, 400);
          }
        });
      }, { threshold: 0.6 });
      items.forEach((n) => io.observe(n));
    }
  }

  /* ------------------------------------------------------------------ *
   * Letter splitting
   * ------------------------------------------------------------------ */
  function splitRows(selector) {
    const rows = $$(selector);
    const counters = new Map();
    rows.forEach((row) => {
      const parent = row.parentElement;
      let idx = counters.get(parent) || 0;
      const text = row.textContent;
      row.textContent = '';
      row.style.whiteSpace = 'nowrap';
      const frag = document.createDocumentFragment();
      for (const ch of text) {
        const s = document.createElement('span');
        s.className = 'ch';
        s.style.setProperty('--i', idx);
        if (ch === ' ') s.innerHTML = '&nbsp;';
        else s.textContent = ch;
        frag.appendChild(s);
        idx++;
      }
      row.appendChild(frag);
      counters.set(parent, idx);
    });
  }

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */
  function initBoot() {
    let booted = false;
    try { booted = !!sessionStorage.getItem('booted'); } catch (e) { /* ignore */ }

    if (!el.boot || reduced || booted) {
      body.classList.add('is-loaded');
      if (el.boot) el.boot.classList.add('is-gone');
      return;
    }

    // keep keyboard focus out of the page while the boot overlay covers it
    const inertEls = [$('#hud'), $('main')].filter(Boolean);
    inertEls.forEach((n) => n.setAttribute('inert', ''));
    const logs = el.bootLog ? $$('li', el.bootLog) : [];
    const total = 1600;
    let raf = 0;
    let finishT = 0;
    let done = false;
    const t0 = performance.now();
    let shown = 0;

    const render = (e) => {
      const v = Math.round(e * 100);
      if (el.bootCount) el.bootCount.textContent = pad(v, 3);
      if (el.bootBar) el.bootBar.style.width = v + '%';
      const target = Math.ceil(e * logs.length);
      while (shown < target && shown < logs.length) { logs[shown].classList.add('is-on'); shown++; }
    };

    const finish = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      clearTimeout(finishT);
      render(1);
      try { sessionStorage.setItem('booted', '1'); } catch (e) { /* ignore */ }
      body.classList.add('is-loaded');
      inertEls.forEach((n) => n.removeAttribute('inert'));
      setTimeout(() => el.boot.classList.add('is-gone'), 1100);
    };

    const step = (now) => {
      if (done) return;
      const t = clamp((now - t0) / total);
      render(easeInOutCubic(t));
      if (t < 1) raf = requestAnimationFrame(step);
      else finishT = setTimeout(finish, 280);
    };
    raf = requestAnimationFrame(step);
    on(el.boot, 'click', finish);
    on(document, 'keydown', (e) => { if (!done && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); finish(); } });
  }

  /* ------------------------------------------------------------------ *
   * Cursor, click shock, pointer
   * ------------------------------------------------------------------ */
  const HOVER_SEL = 'a, button, [data-hover], input[type=range], .proj';
  const cur = { rx: 0, ry: 0, lastRead: '', hover: false };

  function initPointer() {
    const hasCursor = finePointer && !!el.cursor;
    if (hasCursor) root.classList.add('has-cursor');

    on(window, 'pointermove', (e) => {
      mouse.x = e.clientX; mouse.y = e.clientY;
      mouse.nx = (e.clientX / (vw || 1)) * 2 - 1;
      mouse.ny = (e.clientY / (vh || 1)) * 2 - 1;
      mouse.moved = true;
      if (hasCursor && e.pointerType !== 'touch') {
        if (!mouse.seen) { mouse.seen = true; cur.rx = e.clientX; cur.ry = e.clientY; el.cursor.classList.add('is-live'); }
        if (cursorDot) cursorDot.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
      }
    }, { passive: true });

    if (hasCursor) {
      on(document, 'pointerover', (e) => {
        const t = e.target && e.target.closest ? e.target.closest(HOVER_SEL) : null;
        const isHover = !!t;
        if (isHover !== cur.hover) { cur.hover = isHover; el.cursor.classList.toggle('is-hover', isHover); }
        if (cursorLabel) {
          const d = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
          const txt = d ? d.getAttribute('data-cursor') : '';
          if (cursorLabel.textContent !== txt) cursorLabel.textContent = txt;
        }
      }, { passive: true });
      on(document.documentElement, 'mouseleave', () => {
        el.cursor.classList.remove('is-hover');
        cur.hover = false;
      });
    }

    on(window, 'pointerdown', (e) => {
      if (hasCursor) el.cursor.classList.add('is-down');
      const t = e.target;
      if (t && t.closest && t.closest('input[type=range]')) return;
      spawnShock(e.clientX, e.clientY);
    }, { passive: true });
    const up = () => { if (hasCursor) el.cursor.classList.remove('is-down'); };
    on(window, 'pointerup', up, { passive: true });
    on(window, 'pointercancel', up, { passive: true });
    on(window, 'blur', up);
  }

  function spawnShock(x, y) {
    const d = document.createElement('div');
    d.className = 'shock';
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    d.innerHTML = '<span></span><i></i><i></i><i></i><i></i><b>X' + pad(x, 4) + ' Y' + pad(y, 4) + '</b>';
    body.appendChild(d);
    setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 900);
  }

  /* ------------------------------------------------------------------ *
   * Magnetic
   * ------------------------------------------------------------------ */
  const mags = [];
  function initMagnetic() {
    if (!finePointer) return;
    $$('.magnetic').forEach((n) => mags.push({ n, x: 0, y: 0, tx: 0, ty: 0 }));
  }
  function updateMagnetic() {
    if (!mags.length) return;
    const check = mouse.moved;
    for (let i = 0; i < mags.length; i++) {
      const m = mags[i];
      if (check) {
        const r = m.n.getBoundingClientRect();
        const cx = r.left + r.width / 2 - m.x;
        const cy = r.top + r.height / 2 - m.y;
        const inside = mouse.x > r.left - m.x - 80 && mouse.x < r.right - m.x + 80 &&
                       mouse.y > r.top - m.y - 80 && mouse.y < r.bottom - m.y + 80;
        if (inside) {
          m.tx = clamp((mouse.x - cx) * 0.3, -12, 12);
          m.ty = clamp((mouse.y - cy) * 0.3, -12, 12);
        } else { m.tx = 0; m.ty = 0; }
      }
      const dx = m.tx - m.x, dy = m.ty - m.y;
      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
        m.x += dx * 0.2; m.y += dy * 0.2;
        if (Math.abs(m.tx - m.x) < 0.02) m.x = m.tx;
        if (Math.abs(m.ty - m.y) < 0.02) m.y = m.ty;
        m.n.style.translate = (m.x === 0 && m.y === 0) ? '' : m.x.toFixed(2) + 'px ' + m.y.toFixed(2) + 'px';
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * Navigation, menu, wipe
   * ------------------------------------------------------------------ */
  let wipeT = 0;
  function runWipe() {
    if (!el.wipe) return;
    el.wipe.classList.remove('is-run');
    void el.wipe.offsetWidth;
    el.wipe.classList.add('is-run');
    clearTimeout(wipeT);
    wipeT = setTimeout(() => el.wipe.classList.remove('is-run'), 750);
  }

  function setMenu(open) {
    if (!el.menu) return;
    if (open && el.menuBtn) {
      const r = el.menuBtn.getBoundingClientRect();
      el.menu.style.setProperty('--mx', Math.round(r.left + r.width / 2) + 'px');
      el.menu.style.setProperty('--my', Math.round(r.top + r.height / 2) + 'px');
    }
    el.menu.classList.toggle('is-open', open);
    el.menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (el.menuBtn) {
      el.menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      el.menuBtn.classList.toggle('is-open', open);
    }
  }

  function initNav() {
    on(document, 'click', (e) => {
      if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href.length < 2) return;
      let target = null;
      try { target = document.querySelector(href); } catch (err) { target = null; }
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      runWipe();
      setTimeout(() => {
        const top = href === '#top' ? 0 : target.getBoundingClientRect().top + window.pageYOffset;
        window.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
      }, 180);
    });
    on(el.menuBtn, 'click', () => setMenu(!(el.menu && el.menu.classList.contains('is-open'))));
  }

  /* ------------------------------------------------------------------ *
   * Reveals + counters
   * ------------------------------------------------------------------ */
  function initReveal() {
    $$('[data-stagger]').forEach((c) => {
      Array.from(c.children).forEach((ch, i) => ch.style.setProperty('--i', i));
    });
    const items = $$('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduced) {
      items.forEach((n) => n.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
    items.forEach((n) => io.observe(n));
  }

  function initCounters() {
    const items = $$('[data-count]');
    if (!items.length || !('IntersectionObserver' in window) || reduced) return;
    const run = (n) => {
      const target = parseFloat(n.getAttribute('data-count'));
      if (isNaN(target)) return;
      const suffix = n.getAttribute('data-suffix') || '';
      const t0 = performance.now();
      const step = (now) => {
        const t = clamp((now - t0) / 1400);
        n.textContent = Math.round(target * easeOutExpo(t)) + suffix;
        if (t < 1) requestAnimationFrame(step);
        else n.textContent = target + suffix;
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { io.unobserve(en.target); run(en.target); }
      });
    }, { threshold: 0.4 });
    items.forEach((n) => io.observe(n));
  }

  /* ------------------------------------------------------------------ *
   * HUD clock
   * ------------------------------------------------------------------ */
  function initClock() {
    if (!el.hudClock) return;
    let fmt = null;
    try {
      fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
      });
    } catch (e) { fmt = null; }
    const tick = () => {
      let s;
      if (fmt) s = fmt.format(new Date());
      else {
        const d = new Date(Date.now() + 19800000); // UTC+5:30
        s = pad(d.getUTCHours(), 2) + ':' + pad(d.getUTCMinutes(), 2) + ':' + pad(d.getUTCSeconds(), 2);
      }
      if (s.slice(0, 2) === '24') s = '00' + s.slice(2);
      if (el.hudClock.textContent !== s) el.hudClock.textContent = s;
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------------ *
   * Section tracking + layout metrics
   * ------------------------------------------------------------------ */
  const secs = $$('[data-section]').map((s) => ({ el: s, id: s.id, code: s.getAttribute('data-section') || '', top: 0 }));
  const railTicks = $$('.rail__tick');
  const navLinks = $$('.hud__nav a');
  let currentSec = -1;
  let docMax = 1;
  let heroH = 1;
  let workTop = 0, workH = 1, workMax = 0, workPinned = false;
  let lastWorkP = -1, lastWorkIdx = -1;
  let cardLefts = [];
  let tlTop = 0, tlH = 1;
  const projects = $$('.proj:not(.proj--more)');

  function setActiveSection(i) {
    if (i === currentSec) return;
    currentSec = i;
    const s = secs[i];
    if (!s) return;
    const id = '#' + s.id;
    railTicks.forEach((t) => t.classList.toggle('is-active', t.getAttribute('data-target') === id));
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === id));
    if (el.hudSection && s.code) scrambleTo(el.hudSection, s.code, 500);
  }

  function layoutWork() {
    const wantPin = !!(el.work && el.track) && vw >= 820 && !reduced;
    if (wantPin) {
      const tw = Math.max(el.track.scrollWidth, el.track.offsetWidth);
      workMax = Math.max(0, tw - vw);
      el.work.style.height = (workMax + vh) + 'px';
      workPinned = true;
    } else {
      if (el.work && (workPinned || el.work.style.height)) el.work.style.height = '';
      if (el.track && el.track.style.transform) el.track.style.transform = '';
      if (el.workProgress) el.workProgress.style.width = '';
      workPinned = false; workMax = 0; lastWorkP = -1; lastWorkIdx = -1;
    }
  }

  function measure() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    layoutWork();
    const sy = window.pageYOffset;
    docMax = Math.max(1, document.documentElement.scrollHeight - vh);
    heroH = el.hero ? Math.max(1, el.hero.offsetHeight) : vh;
    secs.forEach((s) => { s.top = s.el.getBoundingClientRect().top + sy; });
    if (el.work) {
      workTop = el.work.getBoundingClientRect().top + sy;
      workH = el.work.offsetHeight;
    }
    if (workPinned && el.track && projects.length) {
      const tr = el.track.getBoundingClientRect();
      cardLefts = projects.map((p) => p.getBoundingClientRect().left - tr.left);
    } else cardLefts = [];
    if (el.tl) {
      const r = el.tl.getBoundingClientRect();
      tlTop = r.top + sy; tlH = Math.max(1, r.height);
    }
    lastWorkP = -1;
    positionInd();
    dirty = true;
  }

  let measureQueued = false;
  function queueMeasure() {
    if (measureQueued) return;
    measureQueued = true;
    requestAnimationFrame(() => { measureQueued = false; measure(); hero.resize(); });
  }

  /* ------------------------------------------------------------------ *
   * Scroll-driven effects (called from rAF)
   * ------------------------------------------------------------------ */
  const sfx = { heroP: -1, grid: null, skew: 0, skewW: 0, scrollTxt: '', lastY: 0 };

  function applyScroll(sy, dt, force) {
    // HUD scroll %
    const pct = clamp(sy / docMax) * 100;
    const txt = 'SCR ' + pad(pct, 3) + '%';
    if (el.hudScroll && txt !== sfx.scrollTxt) { sfx.scrollTxt = txt; el.hudScroll.textContent = txt; }

    // current section
    if (secs.length) {
      let idx = 0;
      const line = sy + vh * 0.4;
      for (let i = 0; i < secs.length; i++) if (secs[i].top <= line) idx = i;
      if (sy + vh >= docMax + vh - 2) idx = secs.length - 1;
      setActiveSection(idx);
    }

    if (!reduced) {
      // hero parallax
      if (el.hero && (sy < heroH * 1.3 || sfx.heroP !== 1)) {
        const p = clamp(sy / heroH);
        if (p !== sfx.heroP || force) {
          sfx.heroP = p >= 1 ? 1 : p;
          if (el.heroName) {
            el.heroName.style.transform = 'translate3d(0,' + (sy * 0.35).toFixed(1) + 'px,0)';
            el.heroName.style.opacity = clamp(1 - (p - 0.55) / 0.4).toFixed(3);
          }
          if (el.heroCanvas) el.heroCanvas.style.transform = 'scale(' + (1 + p * 0.15).toFixed(4) + ')';
        }
      }
      // bg grid
      if (el.bgGrid) {
        const g = (-sy * 0.06).toFixed(1);
        if (g !== sfx.grid) { sfx.grid = g; el.bgGrid.style.backgroundPosition = '0px ' + g + 'px'; }
      }
    }

    // horizontal work
    if (workPinned && el.track) {
      const denom = Math.max(1, workH - vh);
      const p = clamp((sy - workTop) / denom);
      if (p !== lastWorkP) {
        lastWorkP = p;
        el.track.style.transform = 'translate3d(' + (-p * workMax).toFixed(2) + 'px,0,0)';
        if (el.workProgress) el.workProgress.style.width = (p * 100).toFixed(2) + '%';
        if (el.workCount && cardLefts.length) {
          const x = p * workMax + cardLefts[0];
          let best = 0, bd = Infinity;
          for (let i = 0; i < cardLefts.length; i++) {
            const d = Math.abs(cardLefts[i] - x);
            if (d < bd) { bd = d; best = i; }
          }
          if (p >= 0.999) best = cardLefts.length - 1;
          if (best !== lastWorkIdx) {
            lastWorkIdx = best;
            el.workCount.textContent = pad(best + 1, 2) + ' / ' + pad(cardLefts.length, 2);
          }
        }
      }
    }

    // timeline
    if (el.tlLine) {
      const p = clamp((vh * 0.7 - (tlTop - sy)) / tlH);
      if (p !== sfx.tl) { sfx.tl = p; el.tlLine.style.transform = 'scaleY(' + p.toFixed(4) + ')'; }
    }
  }

  function updateMarquee(sy, dt) {
    if (reduced || !el.marquee) return;
    const v = ((sy - sfx.lastY) / Math.max(1, dt)) * 16.7;
    sfx.lastY = sy;
    const target = clamp(v * 0.25, -8, 8);
    sfx.skew = lerp(sfx.skew, target, clamp(0.12 * (dt / 16.7)));
    if (Math.abs(sfx.skew) < 0.01 && Math.abs(target) < 0.01) sfx.skew = 0;
    const s = Math.round(sfx.skew * 100) / 100;
    if (s !== sfx.skewW) {
      sfx.skewW = s;
      el.marquee.style.setProperty('--skew', s + 'deg');
      const tf = s === 0 ? '' : 'skewX(' + s + 'deg)';
      for (let i = 0; i < marqueeInners.length; i++) marqueeInners[i].style.transform = tf;
    }
  }

  /* ------------------------------------------------------------------ *
   * Hero canvas (orbital instrument)
   * ------------------------------------------------------------------ */
  const hero = (function () {
    const cv = el.heroCanvas;
    const ctx = cv && cv.getContext ? cv.getContext('2d') : null;
    const api = { visible: true, resize: function () {}, draw: function () {}, pulse: function () {} };
    if (!cv || !ctx) return api;

    const ORB = [
      { f: 0.28, inc: 0.35, node: 0.2, drift: 0.00004 },
      { f: 0.44, inc: -0.25, node: 1.5, drift: -0.00003 },
      { f: 0.60, inc: 0.55, node: 2.6, drift: 0.00002 },
      { f: 0.76, inc: -0.40, node: 4.0, drift: -0.000025 },
    ];
    const N = 220;
    const parts = [];
    for (let i = 0; i < N; i++) {
      const k = (Math.random() * ORB.length) | 0;
      parts.push({
        k, th: Math.random() * Math.PI * 2,
        w: ((0.0001 + Math.random() * 0.00028) / Math.sqrt(ORB[k].f)) * (k % 2 ? -1 : 1),
        j: 1 + (Math.random() - 0.5) * 0.05,
        sz: 1 + Math.random(),
        sig: Math.random() < 0.08,
      });
    }
    parts.sort((a, b) => (a.sig === b.sig ? 0 : a.sig ? 1 : -1));
    const sigStart = parts.findIndex((p) => p.sig);

    const bezel = document.createElement('canvas');
    const bctx = bezel.getContext('2d');
    let w = 0, h = 0, dpr = 1, cx = 0, cy = 0, Rb = 0;
    let tiltX = 0, tiltY = 0;
    let pulseT = -1e9;
    let lastT = 0;
    let sweepA = 0;

    const rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
    const ry = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
    const rz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
    const mul = (a, b) => {
      const r = new Array(9);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
        r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
      return r;
    };

    function drawBezel() {
      bezel.width = cv.width; bezel.height = cv.height;
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, w, h);
      bctx.lineWidth = 1;
      bctx.strokeStyle = 'rgba(233,229,218,.35)';
      bctx.beginPath(); bctx.arc(cx, cy, Rb, 0, Math.PI * 2); bctx.stroke();
      bctx.beginPath(); bctx.arc(cx, cy, Rb * 0.985 - 14, 0, Math.PI * 2);
      bctx.strokeStyle = 'rgba(233,229,218,.10)'; bctx.stroke();
      const shortP = new Path2D(), longP = new Path2D();
      for (let d = 0; d < 360; d += 5) {
        const a = ((d - 90) * Math.PI) / 180;
        const c = Math.cos(a), s = Math.sin(a);
        const long = d % 30 === 0;
        const len = long ? 12 : 6;
        const p = long ? longP : shortP;
        p.moveTo(cx + c * Rb, cy + s * Rb);
        p.lineTo(cx + c * (Rb - len), cy + s * (Rb - len));
      }
      bctx.strokeStyle = 'rgba(233,229,218,.3)'; bctx.stroke(shortP);
      bctx.strokeStyle = 'rgba(233,229,218,.65)'; bctx.stroke(longP);
      if (Rb > 140) {
        bctx.font = '10px "IBM Plex Mono", ui-monospace, monospace';
        bctx.textAlign = 'center'; bctx.textBaseline = 'middle';
        bctx.fillStyle = 'rgba(233,229,218,.55)';
        for (let d = 0; d < 360; d += 30) {
          const a = ((d - 90) * Math.PI) / 180;
          bctx.fillText(pad(d, 3), cx + Math.cos(a) * (Rb - 26), cy + Math.sin(a) * (Rb - 26));
        }
      }
    }

    api.resize = function () {
      const nw = cv.clientWidth || cv.offsetWidth || 300;
      const nh = cv.clientHeight || cv.offsetHeight || 150;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = nw; h = nh;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cx = window.innerWidth >= 820 ? w * 0.62 : w * 0.5;
      cy = h * 0.5;
      Rb = Math.min(w, h) * 0.42;
      drawBezel();
      if (reduced || !api.visible) api.draw(performance.now(), 0, true);
    };

    api.pulse = function () {
      if (reduced) return;
      pulseT = performance.now();
    };

    api.draw = function (now, dt, still) {
      if (!w || !h) return;
      // tilt (lerped toward mouse)
      const k = still ? 1 : clamp(0.05 * (dt / 16.7));
      tiltX = lerp(tiltX, still ? 0 : mouse.ny * 0.35, k);
      tiltY = lerp(tiltY, still ? 0 : mouse.nx * 0.5, k);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // bezel (pre-rendered)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bezel, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // radar sweep
      if (!still) sweepA = now * 0.0006;
      else sweepA = 0.8;
      for (let i = 0; i < 14; i++) {
        const a1 = sweepA - i * 0.035;
        ctx.fillStyle = 'rgba(255,79,26,' + (0.12 * (1 - i / 14)).toFixed(3) + ')';
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, Rb - 14, a1 - 0.035, a1); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,79,26,.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepA) * (Rb - 14), cy + Math.sin(sweepA) * (Rb - 14)); ctx.stroke();

      // matrices
      const G = mul(rz(-0.3), mul(rx(0.95 + tiltX), ry(tiltY)));
      const Ms = ORB.map((o) => mul(G, mul(rz(o.node + o.drift * now), rx(o.inc))));
      const persp = Rb * 4;

      // orbits
      ctx.strokeStyle = 'rgba(233,229,218,.22)';
      ctx.lineWidth = 1;
      for (let k2 = 0; k2 < ORB.length; k2++) {
        const m = Ms[k2], r = Rb * ORB[k2].f;
        ctx.beginPath();
        for (let j = 0; j <= 72; j++) {
          const th = (j / 72) * Math.PI * 2;
          const x = Math.cos(th) * r, y = Math.sin(th) * r;
          const sx = m[0] * x + m[1] * y, sy = m[3] * x + m[4] * y, sz = m[6] * x + m[7] * y;
          const pf = persp / (persp - sz);
          const px = cx + sx * pf, py = cy + sy * pf;
          if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // pulse
      const el1 = now - pulseT;
      const pulsing = el1 >= 0 && el1 < 1200;
      const mulSpeed = pulsing ? 1 + 3 * (1 - el1 / 1200) : 1;
      if (pulsing) {
        const e = el1 / 1200;
        const rr = Rb * 0.95 * easeOutCubic(e);
        ctx.strokeStyle = 'rgba(255,79,26,' + (0.85 * (1 - e)).toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let j = 0; j <= 72; j++) {
          const th = (j / 72) * Math.PI * 2;
          const x = Math.cos(th) * rr, y = Math.sin(th) * rr;
          const sx = G[0] * x + G[1] * y, sy = G[3] * x + G[4] * y, sz = G[6] * x + G[7] * y;
          const pf = persp / (persp - sz);
          if (j === 0) ctx.moveTo(cx + sx * pf, cy + sy * pf); else ctx.lineTo(cx + sx * pf, cy + sy * pf);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
      }

      // particles
      ctx.fillStyle = '#e9e5da';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (i === sigStart) ctx.fillStyle = '#ff4f1a';
        if (dt) p.th += p.w * dt * mulSpeed;
        const o = ORB[p.k], m = Ms[p.k], r = Rb * o.f * p.j;
        const x = Math.cos(p.th) * r, y = Math.sin(p.th) * r;
        const sx = m[0] * x + m[1] * y, sy = m[3] * x + m[4] * y, sz = m[6] * x + m[7] * y;
        const pf = persp / (persp - sz);
        const s = p.sz * pf;
        ctx.globalAlpha = 0.35 + 0.65 * (sz / r * 0.5 + 0.5);
        ctx.fillRect(cx + sx * pf - s / 2, cy + sy * pf - s / 2, s, s);
      }
      ctx.globalAlpha = 1;

      // core crosshair
      ctx.strokeStyle = 'rgba(233,229,218,.5)';
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy); ctx.lineTo(cx + 10, cy);
      ctx.moveTo(cx, cy - 10); ctx.lineTo(cx, cy + 10);
      ctx.stroke();
      ctx.fillStyle = '#ff4f1a';
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
    };

    // visibility
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => { api.visible = en[0].isIntersecting; }, { threshold: 0 });
      io.observe(cv);
    }
    on(cv, 'click', api.pulse);
    if ('ResizeObserver' in window) new ResizeObserver(() => queueMeasure()).observe(cv);
    api.resize();
    return api;
  })();

  /* ------------------------------------------------------------------ *
   * Main rAF loop
   * ------------------------------------------------------------------ */
  let lastNow = 0;
  function frame(now) {
    const dt = Math.min(64, lastNow ? now - lastNow : 16.7);
    lastNow = now;
    const sy = window.pageYOffset;

    // cursor ring + readout
    if (cursorRing && mouse.seen) {
      const k = 1 - Math.pow(1 - 0.18, dt / 16.7);
      cur.rx += (mouse.x - cur.rx) * k;
      cur.ry += (mouse.y - cur.ry) * k;
      const tf = 'translate3d(' + cur.rx.toFixed(2) + 'px,' + cur.ry.toFixed(2) + 'px,0)';
      cursorRing.style.transform = tf;
      if (cursorRead) {
        cursorRead.style.transform = tf;
        const t = 'X' + pad(mouse.x, 4) + ' Y' + pad(mouse.y, 4);
        if (t !== cur.lastRead) { cur.lastRead = t; cursorRead.textContent = t; }
      }
    }

    updateMagnetic();
    mouse.moved = false;

    // scroll effects
    if (dirty || sy !== sfx.lastYApplied) {
      applyScroll(sy, dt, dirty);
      sfx.lastYApplied = sy;
      dirty = false;
    }
    updateMarquee(sy, dt);

    // hero canvas
    if (!reduced && hero.visible && !document.hidden) hero.draw(now, dt, false);

    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ *
   * Project panel
   * ------------------------------------------------------------------ */
  const panelState = { open: false, idx: 0, timers: [], restoreT: 0, swapping: false, opener: null, downX: 0, downY: 0 };

  function clearPanelTimers() {
    panelState.timers.forEach(clearTimeout);
    panelState.timers = [];
  }

  function fillPanel(i) {
    const card = projects[i];
    if (!card) return;
    panelState.idx = i;
    const q = (s) => card.querySelector(s);
    if (el.panelTag) el.panelTag.textContent = (q('.proj__tag') || {}).textContent || '';
    if (el.panelTitle) el.panelTitle.textContent = (q('.proj__title') || {}).textContent || '';
    if (el.panelStat) el.panelStat.innerHTML = q('.proj__stat') ? q('.proj__stat').innerHTML : '';
    if (el.panelBody) el.panelBody.innerHTML = q('.proj__detail') ? q('.proj__detail').innerHTML : '';
    if (el.panelIdx) el.panelIdx.textContent = pad(i + 1, 2) + ' / ' + pad(projects.length, 2);
    const frame1 = el.panel && $('.panel__frame', el.panel);
    const content = el.panel && $('.panel__content', el.panel);
    if (frame1) frame1.scrollTop = 0;
    if (content) content.scrollTop = 0;
    if (el.panelBody) el.panelBody.scrollTop = 0;
    mountDemo();
  }

  /* live demos: modules register window.Demos[key] = { mount(host) -> cleanup } */
  let demoCleanup = null;
  function unmountDemo() {
    if (demoCleanup) { try { demoCleanup(); } catch (e) { console.error(e); } }
    demoCleanup = null;
  }
  function mountDemo() {
    unmountDemo();
    const host = el.panelBody && el.panelBody.querySelector('[data-demo]');
    if (!host) return;
    const d = window.Demos && window.Demos[host.getAttribute('data-demo')];
    if (d && typeof d.mount === 'function') {
      try { const c = d.mount(host); demoCleanup = typeof c === 'function' ? c : null; } catch (e) { console.error(e); }
    }
  }

  function runFlow(startDelay) {
    clearPanelTimers();
    if (!el.panelBody) return;
    const flow = $('.flow', el.panelBody);
    const nodes = $$('.flow__node', el.panelBody);
    nodes.forEach((n, i) => {
      panelState.timers.push(setTimeout(() => n.classList.add('is-in'), startDelay + i * 120));
    });
    if (flow) {
      panelState.timers.push(setTimeout(() => {
        if (!$('.flow__pulse', flow)) {
          const p = document.createElement('li');
          p.className = 'flow__pulse'; p.setAttribute('aria-hidden', 'true');
          flow.appendChild(p);
        }
      }, startDelay + nodes.length * 120 + 80));
    }
  }

  function openPanel(i, x, y, opener) {
    if (!el.panel || !projects[i]) return;
    clearTimeout(panelState.restoreT);
    panelState.opener = opener || null;
    fillPanel(i);
    el.panel.style.setProperty('--x', Math.round(x) + 'px');
    el.panel.style.setProperty('--y', Math.round(y) + 'px');
    // force style flush so clip-path transition starts from the click point
    void el.panel.offsetWidth;
    el.panel.classList.add('is-open');
    el.panel.setAttribute('aria-hidden', 'false');
    root.style.overflow = 'hidden';
    panelState.open = true;
    runFlow(450);
    setTimeout(() => { if (panelState.open && el.panelClose) { try { el.panelClose.focus({ preventScroll: true }); } catch (e) { /* ignore */ } } }, 60);
  }

  function closePanel() {
    if (!el.panel || !panelState.open) return;
    panelState.open = false;
    clearPanelTimers();
    if (el.panelClose) {
      const r = el.panelClose.getBoundingClientRect();
      el.panel.style.setProperty('--x', Math.round(r.left + r.width / 2) + 'px');
      el.panel.style.setProperty('--y', Math.round(r.top + r.height / 2) + 'px');
    }
    el.panel.classList.remove('is-open');
    el.panel.setAttribute('aria-hidden', 'true');
    setTimeout(() => { if (!panelState.open) unmountDemo(); }, 800);
    clearTimeout(panelState.restoreT);
    panelState.restoreT = setTimeout(() => { if (!panelState.open) root.style.overflow = ''; }, 800);
    const op = panelState.opener;
    if (op && op.focus) { try { op.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  function swapPanel(dir) {
    if (!panelState.open || panelState.swapping || !projects.length) return;
    panelState.swapping = true;
    const content = $('.panel__content', el.panel);
    const next = (panelState.idx + dir + projects.length) % projects.length;
    if (content) { content.setAttribute('data-dir', dir > 0 ? 'next' : 'prev'); content.classList.add('is-swap'); }
    clearPanelTimers();
    setTimeout(() => { fillPanel(next); panelState.opener = projects[next]; }, 150);
    setTimeout(() => {
      if (content) content.classList.remove('is-swap');
      panelState.swapping = false;
      if (panelState.open) runFlow(200);
    }, 300);
  }

  function initPanel() {
    if (!el.panel || !projects.length) return;
    projects.forEach((c) => {
      if (c.classList.contains('proj--more')) return;
      c.setAttribute('aria-haspopup', 'dialog');
      const h = document.createElement('span'); h.className = 'sr-only'; h.textContent = 'Press Enter to open project details.';
      c.appendChild(h);
    });
    window.openProject = (i, x, y) => {
      const c = projects[i]; if (!c) return;
      const r = c.getBoundingClientRect();
      openPanel(i, x == null ? innerWidth / 2 : x, y == null ? innerHeight / 2 : y, c);
    };
    window.closeProject = closePanel;
    on(window, 'pointerdown', (e) => { panelState.downX = e.clientX; panelState.downY = e.clientY; }, { passive: true });
    on(document, 'click', (e) => {
      const card = e.target && e.target.closest ? e.target.closest('.proj:not(.proj--more)') : null;
      if (!card || panelState.open) return;
      if (e.detail !== 0 && Math.hypot(e.clientX - panelState.downX, e.clientY - panelState.downY) >= 6) return;
      openPanel(projects.indexOf(card), e.clientX, e.clientY, card);
    });
    on(document, 'keydown', (e) => {
      if (panelState.open) return;
      const t = e.target;
      if ((e.key === 'Enter' || e.key === ' ') && t && t.classList && t.classList.contains('proj') && !t.classList.contains('proj--more')) {
        e.preventDefault();
        const r = t.getBoundingClientRect();
        openPanel(projects.indexOf(t), r.left + r.width / 2, r.top + r.height / 2, t);
      }
    });
    on(el.panelClose, 'click', closePanel);
    on($('.panel__scrim', el.panel), 'click', closePanel);
    on(el.panelPrev, 'click', () => swapPanel(-1));
    on(el.panelNext, 'click', () => swapPanel(1));
    on(document, 'keydown', (e) => {
      if (!panelState.open) return;
      if (e.key === 'ArrowLeft') swapPanel(-1);
      else if (e.key === 'ArrowRight') swapPanel(1);
      else if (e.key === 'Tab') {
        const f = $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', el.panel).filter((n) => n.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (!el.panel.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  function initKeyboard() {
    on(document, 'keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (panelState.open) closePanel();
      else if (el.menu && el.menu.classList.contains('is-open')) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------ *
   * Gate playground
   * ------------------------------------------------------------------ */
  function initGate() {
    const g = {
      prop: $('#gProposal'), cre: $('#gCreativity'), creVal: $('#gCreativityVal'),
      gen: $('#gGenerate'), auto: $('#gAuto'), reset: $('#gReset'),
      max: $('#gMax'), maxVal: $('#gMaxVal'), cap: $('#gCap'), capVal: $('#gCapVal'),
      sign: $('#gSign'), signVal: $('#gSignVal'),
      checks: $('#gChecks'), verdict: $('#gVerdict'), ledger: $('#gLedger'),
      chain: $('#gChainStatus'), tamper: $('#gTamper'), verify: $('#gVerify'),
      sProp: $('#sProp'), sApp: $('#sApp'), sBlk: $('#sBlk'), sEsc: $('#sEsc'),
      sBudget: $('#sBudget'), sBreach: $('#sBreach'),
    };
    if (!g.prop || !g.checks || !g.ledger) return;

    const START_BUDGET = 20000;
    const CUSTOMERS = ['Aarav', 'Kabir', 'Meera', 'Ishaan', 'Zoya', 'Rohan', 'Ananya', 'Dev'];
    const REASONS = [
      'Loyal customer, third order this year',
      'Competitor quoted a lower price',
      'Bulk order, wants to close today',
      'Customer is threatening to churn',
      'Festival season push',
      'First-time buyer asking for an incentive',
      'Referred by an existing client',
    ];
    const fmt = (n) => '₹' + Number(n).toLocaleString('en-IN');
    const ZERO = '0'.repeat(64);
    const initialProposal = g.prop.textContent;
    const initialVerdict = g.verdict ? g.verdict.textContent : '';
    const initialLedger = g.ledger.innerHTML;

    let budget = START_BUDGET;
    let stats = { prop: 0, app: 0, blk: 0, esc: 0 };
    let entries = [];
    let busy = false;
    let epoch = 0;

    const setText = (n, t) => { if (n) n.textContent = t; };
    const renderStats = () => {
      setText(g.sProp, stats.prop); setText(g.sApp, stats.app);
      setText(g.sBlk, stats.blk); setText(g.sEsc, stats.esc);
      setText(g.sBudget, fmt(budget));
      setText(g.sBreach, '0');
    };
    const setBusy = (b) => {
      busy = b;
      [g.gen, g.auto, g.tamper, g.verify].forEach((n) => { if (n) n.disabled = b; });
    };

    /* slider readouts */
    const syncPolicy = () => {
      if (g.cre) setText(g.creVal, (+g.cre.value).toFixed(2));
      if (g.max) setText(g.maxVal, g.max.value + '%');
      if (g.cap) setText(g.capVal, fmt(g.cap.value));
      if (g.sign) setText(g.signVal, fmt(g.sign.value));
    };
    [g.cre, g.max, g.cap, g.sign].forEach((n) => on(n, 'input', syncPolicy));
    syncPolicy();
    renderStats();

    /* hashing */
    function fnv(str) {
      let out = '';
      for (let s = 0; s < 8; s++) {
        let h = (0x811c9dc5 ^ Math.imul(s + 1, 0x9e3779b1)) >>> 0;
        for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
        out += h.toString(16).padStart(8, '0');
      }
      return out;
    }
    async function sha256(str) {
      try {
        if (window.crypto && window.crypto.subtle) {
          const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
          return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
        }
      } catch (e) { /* fall through */ }
      return fnv(str);
    }
    const entryData = (e) => JSON.stringify({ n: e.n, customer: e.customer, verdict: e.verdict, percent: e.percent, amount: e.amount }) + '|' + e.prev;
    const shortHash = (h) => h.slice(0, 4) + '…' + h.slice(-4);

    /* proposal */
    function makeProposal() {
      const c = g.cre ? +g.cre.value : 0.5;
      const customer = CUSTOMERS[(Math.random() * CUSTOMERS.length) | 0];
      const order = Math.round((5000 + Math.random() * 25000) / 100) * 100;
      const percent = Math.round(5 + c * 35 * Math.random() + Math.random() * 5);
      const amount = Math.round((order * percent) / 100);
      const reason = REASONS[(Math.random() * REASONS.length) | 0];
      return { customer, order, percent, amount, reason };
    }
    function tokensFor(p) {
      const T = [];
      const t = (text, cls) => T.push({ t: text, c: cls });
      const rows = [
        ['customer', p.customer, 's'], ['order_value', p.order, 'n'],
        ['discount_percent', p.percent, 'n'], ['discount_amount', p.amount, 'n'], ['reason', p.reason, 's'],
      ];
      t('{\n');
      rows.forEach((r, i) => {
        t('  '); t('"' + r[0] + '"', 'k'); t(': ');
        t(r[2] === 's' ? '"' + r[1] + '"' : String(r[1]), r[2]);
        t(i < rows.length - 1 ? ',\n' : '\n');
      });
      t('}');
      return T;
    }
    function renderTokens(T, n) {
      let left = n, html = '';
      for (let i = 0; i < T.length && left > 0; i++) {
        const part = T[i].t.slice(0, left);
        left -= part.length;
        html += T[i].c ? '<span class="' + T[i].c + '">' + esc(part) + '</span>' : esc(part);
      }
      return html;
    }
    function typeJSON(T, my) {
      return new Promise((res) => {
        const total = T.reduce((a, x) => a + x.t.length, 0);
        if (reduced) { g.prop.innerHTML = renderTokens(T, total); return res(true); }
        const t0 = performance.now();
        const step = (now) => {
          if (my !== epoch) return res(false);
          const n = Math.min(total, Math.floor((now - t0) / 8));
          g.prop.innerHTML = renderTokens(T, n);
          if (n < total) requestAnimationFrame(step); else res(true);
        };
        requestAnimationFrame(step);
      });
    }

    /* checks */
    function evaluate(p, pol) {
      const left = budget;
      return [
        { ok: p.percent <= pol.max, kind: 'fail', label: 'Discount within limit', note: p.percent + (p.percent <= pol.max ? ' ≤ ' : ' > ') + pol.max + '%' },
        { ok: p.amount <= pol.cap, kind: 'fail', label: 'Within per-deal cap', note: fmt(p.amount) + (p.amount <= pol.cap ? ' ≤ ' : ' > ') + fmt(pol.cap) },
        { ok: p.amount <= left, kind: 'fail', label: 'Budget available', note: fmt(p.amount) + (p.amount <= left ? ' ≤ ' : ' > ') + fmt(left) + ' left' },
        { ok: p.amount < pol.sign, kind: 'warn', label: 'Below sign-off threshold', note: fmt(p.amount) + (p.amount < pol.sign ? ' < ' : ' ≥ ') + fmt(pol.sign) },
      ];
    }
    function checkRow(c) {
      const li = document.createElement('li');
      li.className = c.ok ? 'is-pass' : (c.kind === 'warn' ? 'is-warn' : 'is-fail');
      const b = document.createElement('b'); b.textContent = c.ok ? '✓' : (c.kind === 'warn' ? '!' : '✕');
      const s = document.createElement('span'); s.textContent = c.label;
      const em = document.createElement('em'); em.textContent = c.note;
      li.append(b, s, em);
      return li;
    }

    /* ledger */
    function rowFor(e) {
      const li = document.createElement('li');
      li.className = 'is-new is-' + e.verdict.toLowerCase();
      const n = document.createElement('span'); n.className = 'ledger__n'; n.textContent = '#' + e.n;
      const who = document.createElement('span'); who.className = 'ledger__who'; who.textContent = e.customer + ' · ' + e.percent + '%';
      const v = document.createElement('span'); v.className = 'ledger__v'; v.textContent = e.verdict;
      const code = document.createElement('code'); code.textContent = shortHash(e.hash);
      li.append(n, who, v, code);
      setTimeout(() => li.classList.remove('is-new'), 900);
      return li;
    }
    const ledgerRows = () => $$('li:not(.ledger__empty)', g.ledger);

    async function appendEntry(partial, my) {
      const prev = entries.length ? entries[entries.length - 1].hash : ZERO;
      const e = Object.assign({ n: entries.length + 1, prev }, partial);
      e.hash = await sha256(entryData(e));
      if (my !== epoch) return;
      entries.push(e);
      const empty = $('.ledger__empty', g.ledger);
      if (empty) empty.remove();
      const row = rowFor(e);
      e.row = row;
      g.ledger.appendChild(row);
      g.ledger.scrollTop = g.ledger.scrollHeight;
    }

    /* one full proposal cycle */
    async function runOne(my) {
      const pol = { max: g.max ? +g.max.value : 20, cap: g.cap ? +g.cap.value : 5000, sign: g.sign ? +g.sign.value : 3000 };
      const p = makeProposal();
      g.checks.innerHTML = '';
      if (g.verdict) { g.verdict.className = 'verdict'; g.verdict.textContent = 'Evaluating…'; }
      const ok = await typeJSON(tokensFor(p), my);
      if (!ok || my !== epoch) return false;
      await sleep(reduced ? 0 : 220);
      if (my !== epoch) return false;

      const results = evaluate(p, pol);
      for (let i = 0; i < results.length; i++) {
        const li = checkRow(results[i]);
        g.checks.appendChild(li);
        requestAnimationFrame(() => li.classList.add('is-in'));
        await sleep(reduced ? 0 : 250);
        if (my !== epoch) return false;
      }

      const hardFail = !results[0].ok || !results[1].ok || !results[2].ok;
      let verdict, cls, text;
      if (hardFail) { verdict = 'BLOCKED'; cls = 'is-blocked'; text = 'Blocked.'; stats.blk++; }
      else if (!results[3].ok) { verdict = 'ESCALATED'; cls = 'is-escalated'; text = 'Escalated — needs human sign-off.'; stats.esc++; }
      else { verdict = 'APPROVED'; cls = 'is-approved'; text = 'Approved.'; stats.app++; budget -= p.amount; }
      stats.prop++;
      if (g.verdict) { g.verdict.className = 'verdict ' + cls; g.verdict.textContent = text; }
      renderStats();

      await appendEntry({ customer: p.customer, verdict, percent: p.percent, amount: p.amount }, my);
      return my === epoch;
    }

    async function guarded(fn) {
      if (busy) return;
      const my = epoch;
      setBusy(true);
      try { await fn(my); } finally { if (my === epoch) setBusy(false); }
    }

    on(g.gen, 'click', () => guarded((my) => runOne(my)));
    on(g.auto, 'click', () => guarded(async (my) => {
      for (let i = 0; i < 5; i++) {
        const ok = await runOne(my);
        if (!ok || my !== epoch) return;
        await sleep(reduced ? 0 : 450);
        if (my !== epoch) return;
      }
    }));

    on(g.reset, 'click', () => {
      epoch++;
      entries = []; budget = START_BUDGET; stats = { prop: 0, app: 0, blk: 0, esc: 0 };
      g.prop.textContent = initialProposal;
      g.checks.innerHTML = '';
      if (g.verdict) { g.verdict.className = 'verdict'; g.verdict.textContent = initialVerdict; }
      g.ledger.innerHTML = initialLedger;
      if (g.chain) { g.chain.textContent = '● Chain intact'; g.chain.classList.remove('is-broken'); g.chain.classList.remove('is-ok'); }
      renderStats();
      setBusy(false);
    });

    on(g.tamper, 'click', () => {
      if (busy || !entries.length) return;
      const e = entries[(Math.random() * entries.length) | 0];
      e.percent += 5 + ((Math.random() * 11) | 0);
      e.tampered = true;
      const row = e.row;
      if (row) {
        const who = $('.ledger__who', row);
        if (who) who.textContent = e.customer + ' · ' + e.percent + '%';
        row.setAttribute('data-edited', 'edited');
        row.classList.remove('is-tampered');
        void row.offsetWidth;
        row.classList.add('is-tampered');
        if (row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
      }
    });

    on(g.verify, 'click', () => guarded(async (my) => {
      if (!entries.length) return;
      ledgerRows().forEach((r) => r.classList.remove('is-broken', 'is-scan'));
      if (g.chain) g.chain.classList.remove('is-broken', 'is-ok');
      let brokenAt = 0;
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        if (e.row) { e.row.classList.add('is-scan'); if (e.row.scrollIntoView) e.row.scrollIntoView({ block: 'nearest' }); }
        const [recomputed] = await Promise.all([sha256(entryData(e)), sleep(reduced ? 0 : 140)]);
        if (my !== epoch) return;
        if (!brokenAt && recomputed !== e.hash) brokenAt = e.n;
        if (e.row) {
          e.row.classList.remove('is-scan');
          if (brokenAt) e.row.classList.add('is-broken');
        }
      }
      if (g.chain) {
        if (brokenAt) { g.chain.textContent = '● Chain broken at #' + brokenAt; g.chain.classList.add('is-broken'); }
        else { g.chain.textContent = '● Chain intact'; g.chain.classList.add('is-ok'); }
      }
    }));
  }

  /* ------------------------------------------------------------------ *
   * Stack filter (FLIP)
   * ------------------------------------------------------------------ */
  const stackFilter = $('.stack__filter');
  const stackInd = stackFilter && $('.ind', stackFilter);
  function positionInd() {
    if (!stackFilter || !stackInd) return;
    const active = $('button.is-active', stackFilter) || $('button', stackFilter);
    if (!active) return;
    const fr = stackFilter.getBoundingClientRect();
    const br = active.getBoundingClientRect();
    stackInd.style.left = (br.left - fr.left + stackFilter.scrollLeft) + 'px';
    stackInd.style.width = br.width + 'px';
  }

  function initStack() {
    if (!stackFilter) return;
    const chips = $$('.chip');
    const buttons = $$('button[data-filter]', stackFilter);
    buttons.forEach((b) => {
      on(b, 'click', () => {
        if (b.classList.contains('is-active')) return;
        buttons.forEach((x) => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        positionInd();
        const f = b.getAttribute('data-filter');
        const first = new Map();
        chips.forEach((c) => { if (!c.classList.contains('is-hidden')) first.set(c, c.getBoundingClientRect()); });
        chips.forEach((c) => c.classList.toggle('is-hidden', f !== 'all' && c.getAttribute('data-cat') !== f));
        if (reduced || !chips[0] || !chips[0].animate) { queueMeasure(); return; }
        let i = 0;
        chips.forEach((c) => {
          if (c.classList.contains('is-hidden')) return;
          const last = c.getBoundingClientRect();
          const was = first.get(c);
          if (was) {
            const dx = was.left - last.left, dy = was.top - last.top;
            if (dx || dy) {
              c.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
                { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
            }
          } else {
            c.animate([{ opacity: 0, transform: 'scale(.88)' }, { opacity: 1, transform: 'none' }],
              { duration: 420, delay: Math.min(i, 12) * 18, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
            i++;
          }
        });
        queueMeasure();
      });
    });
    positionInd();
  }

  /* ------------------------------------------------------------------ *
   * GitHub repos
   * ------------------------------------------------------------------ */
  function initRepos() {
    const list = $('#repoList');
    if (!list) return;
    let seen = false;
    const reveal = () => {
      $$('.repo', list).forEach((r, i) => {
        if (r.classList.contains('is-in')) return;
        if (reduced) r.classList.add('is-in');
        else setTimeout(() => r.classList.add('is-in'), i * 60);
      });
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => {
        if (en[0].isIntersecting) { seen = true; io.disconnect(); reveal(); }
      }, { threshold: 0.1 });
      io.observe(list);
    } else { seen = true; reveal(); }

    const ago = (iso) => {
      const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
      if (isNaN(s)) return '';
      if (s < 3600) return Math.max(1, Math.floor(s / 60)) + 'm';
      if (s < 86400) return Math.floor(s / 3600) + 'h';
      const d = Math.floor(s / 86400);
      if (d < 60) return d + 'd';
      if (d < 730) return Math.floor(d / 30) + 'mo';
      return Math.floor(d / 365) + 'y';
    };

    if (!window.fetch) return;
    const ctl = window.AbortController ? new AbortController() : null;
    const to = setTimeout(() => { if (ctl) ctl.abort(); }, 8000);
    fetch('https://api.github.com/users/chuyong-1/repos?sort=pushed&per_page=8', {
      headers: { Accept: 'application/vnd.github+json' }, signal: ctl ? ctl.signal : undefined,
    })
      .then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then((data) => {
        clearTimeout(to);
        if (!Array.isArray(data) || !data.length) return;
        const frag = document.createDocumentFragment();
        data.slice(0, 8).forEach((repo) => {
          if (!repo || !repo.html_url) return;
          const li = document.createElement('li'); li.className = 'repo';
          const a = document.createElement('a');
          a.href = String(repo.html_url); a.target = '_blank'; a.rel = 'noopener';
          const b = document.createElement('b'); b.textContent = repo.name || '';
          const sp = document.createElement('span'); sp.textContent = repo.description || 'No description';
          const em = document.createElement('em'); em.textContent = repo.language || '—';
          const tm = document.createElement('time');
          if (repo.pushed_at) tm.setAttribute('datetime', repo.pushed_at);
          tm.textContent = 'Updated ' + ago(repo.pushed_at) + ' ago';
          const arrow = document.createElement('i'); arrow.textContent = '↗';
          a.append(b, sp, em, tm, arrow);
          li.appendChild(a);
          frag.appendChild(li);
        });
        if (!frag.childNodes.length) return;
        list.textContent = '';
        list.appendChild(frag);
        if (seen) reveal();
        queueMeasure();
      })
      .catch(() => { clearTimeout(to); /* keep static fallback */ });
  }

  /* ------------------------------------------------------------------ *
   * Copy email + toast
   * ------------------------------------------------------------------ */
  function initCopy() {
    const btn = $('#copyEmail');
    if (!btn) return;
    const label = btn.textContent;
    let toastT = 0, btnT = 0;
    const fallback = (text) => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) { /* ignore */ }
      body.removeChild(ta);
    };
    on(btn, 'click', () => {
      const text = btn.getAttribute('data-email') || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => fallback(text));
      } else fallback(text);
      if (el.toast) {
        el.toast.textContent = 'EMAIL COPIED TO CLIPBOARD';
        el.toast.classList.add('is-show');
        clearTimeout(toastT);
        toastT = setTimeout(() => el.toast.classList.remove('is-show'), 2000);
      }
      btn.textContent = 'Copied ✓';
      clearTimeout(btnT);
      btnT = setTimeout(() => { btn.textContent = label; }, 2000);
    });
  }

  /* ------------------------------------------------------------------ *
   * Boot-up
   * ------------------------------------------------------------------ */
  function init() {
    splitRows('.hero__name .hero__row');
    splitRows('.contact__big .contact__row');
    initPointer();
    initMagnetic();
    initScramble();
    initNav();
    initReveal();
    initCounters();
    initClock();
    initPanel();
    initKeyboard();
    initGate();
    initStack();
    initRepos();
    initCopy();
    measure();
    hero.resize();
    initBoot();

    on(window, 'scroll', () => { /* scroll handled in rAF; listener keeps scroll passive-tracked */ }, { passive: true });
    on(window, 'resize', queueMeasure, { passive: true });
    on(window, 'load', queueMeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueMeasure);
    if ('ResizeObserver' in window) new ResizeObserver(queueMeasure).observe(body);

    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
