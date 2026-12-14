/* PATCH BAY — skills.js
   Modular-synth style tool/project patch bay rendered into #patchbay. */
(function () {
  'use strict';
  const root = document.getElementById('patchbay');
  if (!root) return;

  /* ---------------- DATA ---------------- */
  const CATS = [
    { name: 'LLMs & agents', tools: ['LangGraph', 'LangChain', 'Claude API', 'OpenAI API', 'Gemini', 'Ollama', 'llama.cpp', 'MCP'] },
    { name: 'ML & vision', tools: ['PyTorch', 'Hugging Face', 'scikit-learn', 'ONNX', 'OpenCV', 'Whisper', 'Tesseract', 'NumPy'] },
    { name: 'Retrieval & data', tools: ['pandas', 'FAISS', 'Chroma', 'PostgreSQL', 'Neo4j', 'Redis', 'DynamoDB', 'SQLite'] },
    { name: 'Backend & apps', tools: ['Python', 'FastAPI', 'Django', 'Celery', 'Streamlit', 'JavaScript', 'Node.js', 'WebAssembly'] },
    { name: 'Infra & tools', tools: ['Docker', 'AWS', 'Nginx', 'GitHub Actions', 'Git', 'Linux'] }
  ];
  const PROJ = [
    { name: 'Pip', tools: ['JavaScript', 'Node.js', 'Claude API', 'Git'] },
    { name: 'Jarvis', tools: ['Python', 'llama.cpp', 'Whisper', 'Linux'] },
    { name: 'AI-Growth', tools: ['Python', 'Claude API', 'FastAPI', 'SQLite'] },
    { name: 'NERVE · AXON', tools: ['Python', 'Redis', 'PostgreSQL', 'Celery', 'MCP', 'Docker', 'Nginx'] },
    { name: 'Verity', tools: ['Python', 'PyTorch', 'Hugging Face', 'ONNX', 'OpenCV'] },
    { name: 'Hiring Agent', tools: ['Python', 'FAISS', 'Hugging Face', 'pandas', 'NumPy'] },
    { name: 'PixelScribe', tools: ['JavaScript', 'WebAssembly', 'Tesseract', 'OpenCV'] },
    { name: 'Fund Integrity Monitor', tools: ['Python', 'pandas', 'scikit-learn', 'NumPy'] }
  ];

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mq = window.matchMedia('(max-width: 819px)');
  let mobile = mq.matches;
  const pad2 = (n) => (n < 10 ? '0' : '') + n;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  /* ---------------- MODEL ---------------- */
  const tools = [];
  const byName = {};
  CATS.forEach((c, ci) => c.tools.forEach((n) => {
    const t = { id: tools.length, name: n, cat: ci, projs: [], el: null, sock: null };
    tools.push(t); byName[n] = t;
  }));
  const cables = [];
  PROJ.forEach((p, pi) => { p.idx = pi; p.tl = []; });
  // cables ordered by tool, then project -> plug sequence follows the rack
  tools.forEach((t) => PROJ.forEach((p, pi) => {
    if (p.tools.indexOf(t.name) < 0) return;
    t.projs.push(pi); p.tl.push(t.id);
    cables.push({ t: t.id, p: pi, id: cables.length, draw: 0, tw: null, ph: cables.length * 0.83 + 0.4, nextPulse: 0, lit: false, x1: 0, y1: 0, x2: 0, y2: 0, pts: null, el: null, hot: null });
  }));
  const catProjCount = CATS.map((c, ci) => {
    const s = new Set(); tools.forEach((t) => { if (t.cat === ci) t.projs.forEach((p) => s.add(p)); }); return s.size;
  });

  /* ---------------- DOM ---------------- */
  const modHTML = CATS.map((c, ci) => {
    const jacks = tools.filter((t) => t.cat === ci).map((t) => {
      const n = t.projs.length;
      const lab = n ? 'used in ' + n + ' project' + (n > 1 ? 's' : '') + ': ' + t.projs.map((p) => PROJ[p].name).join(', ') : 'spare patch point';
      return '<button type="button" class="pb-jack' + (n ? '' : ' is-spare') + '" data-cx="plug" data-cx-label="' + esc(t.name.toUpperCase()) + '" data-tool="' + t.id + '" aria-pressed="false" aria-label="' + esc(t.name) + ', ' + esc(lab) + '">' +
        '<span class="pb-sock"><i></i></span><span class="pb-jack__name">' + esc(t.name) + '</span></button>';
    }).join('');
    let seg = ''; for (let s = 0; s < 8; s++) seg += '<b' + (s < catProjCount[ci] ? ' class="on" style="--s:' + s + '"' : '') + '></b>';
    return '<div class="pb-mod" data-mod="' + ci + '" style="--i:' + ci + '">' +
      '<div class="pb-mod__plate"><span class="pb-screw s1"></span><span class="pb-screw s2"></span><span class="pb-screw s3"></span><span class="pb-screw s4"></span></div>' +
      '<div class="pb-mod__body"><div class="pb-mod__head"><span class="pb-mod__led"></span><span class="pb-mod__title">MOD-' + pad2(ci + 1) + ' / ' + esc(c.name.toUpperCase()) + '</span>' +
      '<span class="pb-vu" title="' + catProjCount[ci] + ' of 8 projects"><span class="pb-vu__n">' + catProjCount[ci] + '/8</span><span class="pb-vu__bar">' + seg + '</span></span></div>' +
      '<div class="pb-mod__jacks">' + jacks + '</div></div></div>';
  }).join('');

  const outHTML = PROJ.map((p, pi) =>
    '<button type="button" class="pb-oj" data-cx="plug" data-cx-label="' + esc(p.name.toUpperCase()) + '" data-proj="' + pi + '" aria-pressed="false" aria-label="OUT ' + pad2(pi + 1) + ' ' + esc(p.name) + ' ' + p.tools.length + ' IN, project output with ' + p.tools.length + ' inputs">' +
    '<span class="pb-sock pb-sock--lg"><i></i></span> <span class="pb-oj__txt"><span class="pb-oj__n">OUT ' + pad2(pi + 1) + '</span> <span class="pb-oj__name">' + esc(p.name) + '</span></span> ' +
    '<span class="pb-oj__c"><b>' + p.tools.length + '</b> IN</span></button>').join('');

  const tabsHTML = ['All'].concat(CATS.map((c) => c.name)).map((n, i) =>
    '<button type="button" class="pb-tab' + (i === 0 ? ' is-active' : '') + '" data-f="' + (i - 1) + '" aria-pressed="' + (i === 0) + '">' + esc(n) + '</button>').join('');

  root.innerHTML =
    '<div class="pb" data-focus="none">' +
    '<div class="pb-readout"><span class="pb-readout__led"></span><span class="pb-readout__v" aria-live="polite"></span><span class="pb-hint" aria-hidden="true">CLICK AGAIN TO OPEN <i>&#8599;</i></span></div>' +
    '<div class="pb-tabs" role="group" aria-label="Filter modules by category">' + tabsHTML + '<i class="pb-tabs__ind" aria-hidden="true"></i></div>' +
    '<div class="pb-rack"><div class="pb-mods">' + modHTML + '</div>' +
    '<div class="pb-out"><div class="pb-out__plate"><span class="pb-screw s1"></span><span class="pb-screw s2"></span><span class="pb-screw s3"></span><span class="pb-screw s4"></span></div>' +
    '<div class="pb-out__body"><div class="pb-mod__head"><span class="pb-mod__led"></span><span class="pb-mod__title">OUTPUT / BUS A &middot; 8 CH</span></div><div class="pb-out__list">' + outHTML + '</div></div></div>' +
    '<svg class="pb-wires" aria-hidden="true" focusable="false"><g class="pb-g-base"></g><g class="pb-g-hot"></g><g class="pb-g-pulse"></g></svg></div>' +
    '<div class="pb-stats"><div class="pb-stat"><b data-to="' + tools.length + '">0</b><span>TOOLS</span></div><div class="pb-stat"><b data-to="' + PROJ.length + '">0</b><span>PROJECTS</span></div><div class="pb-stat"><b data-to="' + cables.length + '">0</b><span>CONNECTIONS</span></div></div>' +
    '</div>';

  const $ = (s, r) => (r || root).querySelector(s);
  const pb = $('.pb'), rack = $('.pb-rack'), svg = $('.pb-wires');
  const gBase = $('.pb-g-base'), gHot = $('.pb-g-hot'), gPulse = $('.pb-g-pulse');
  const readV = $('.pb-readout__v'), tabsEl = $('.pb-tabs'), ind = $('.pb-tabs__ind');
  const mods = Array.from(root.querySelectorAll('.pb-mod'));
  const NS = 'http://www.w3.org/2000/svg';
  tools.forEach((t) => { t.el = $('.pb-jack[data-tool="' + t.id + '"]'); t.sock = t.el.querySelector('.pb-sock'); });
  PROJ.forEach((p, i) => { p.el = $('.pb-oj[data-proj="' + i + '"]'); p.sock = p.el.querySelector('.pb-sock'); });
  cables.forEach((c) => {
    c.el = document.createElementNS(NS, 'path'); c.el.setAttribute('class', 'pb-cab'); c.el.setAttribute('pathLength', '1');
    c.hot = document.createElementNS(NS, 'path'); c.hot.setAttribute('class', 'pb-cab-hot'); c.hot.setAttribute('pathLength', '1');
    gBase.appendChild(c.el); gHot.appendChild(c.hot);
  });

  /* ---------------- STATE ---------------- */
  const S = { hover: null, lock: null, filter: -1, revealed: false, lastAct: performance.now() };
  let visible = false, raf = 0, lastIdle = 0;
  const pulses = [];

  const modOn = (ci) => S.filter < 0 || S.filter === ci;
  const cabOn = (c) => modOn(tools[c.t].cat);
  const focus = () => S.hover || S.lock;

  /* ---------------- TEXT SCRAMBLE ---------------- */
  const GLY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/-+';
  let scrT = 0;
  function setReadout(text) {
    clearInterval(scrT);
    if (reduced) { readV.textContent = text; return; }
    let f = 0; const N = 11;
    scrT = setInterval(() => {
      f++;
      if (f >= N) { clearInterval(scrT); readV.textContent = text; return; }
      let o = ''; const k = text.length * f / N;
      for (let i = 0; i < text.length; i++) o += (i < k || text[i] === ' ' || text[i] === '·') ? text[i] : GLY[(Math.random() * GLY.length) | 0];
      readV.textContent = o;
    }, 30);
  }
  function listNames(arr, max) {
    const a = arr.slice(0, max).map((x) => x.toUpperCase());
    return a.join(', ') + (arr.length > max ? ', +' + (arr.length - max) : '');
  }
  function readoutFor(f) {
    if (!f) return 'PATCH: STANDBY · ' + (mobile ? 'TAP' : 'HOVER OR TAP') + ' A JACK TO TRACE ITS SIGNAL';
    if (f.k === 't') {
      const t = tools[f.i]; const n = t.projs.length;
      if (!n) return 'PATCH: ' + t.name.toUpperCase() + ' → NO OUTPUT · SPARE PATCH POINT';
      return 'PATCH: ' + t.name.toUpperCase() + ' → ' + n + ' OUTPUT' + (n > 1 ? 'S' : '') + ' · ' + listNames(t.projs.map((p) => PROJ[p].name), 3);
    }
    const p = PROJ[f.i]; const names = p.tl.filter((id) => modOn(tools[id].cat)).map((id) => tools[id].name);
    return 'PATCH: ' + p.name.toUpperCase() + ' ← ' + names.length + ' INPUT' + (names.length !== 1 ? 'S' : '') + ' · ' + listNames(names, 3);
  }

  /* ---------------- APPLY STATE TO DOM ---------------- */
  let lastKey = '';
  function apply() {
    const f = focus();
    const litT = new Set(), litP = new Set();
    cables.forEach((c) => {
      let on = false;
      if (f && cabOn(c)) on = f.k === 't' ? c.t === f.i : c.p === f.i;
      if (on !== c.lit) { c.lit = on; c.nextPulse = 0; }
      if (c.lit) { litT.add(c.t); litP.add(c.p); }
      c.hot.classList.toggle('is-on', c.lit);
      c.el.classList.toggle('is-dim', !!f && !c.lit);
    });
    if (f) { if (f.k === 't') litT.add(f.i); else litP.add(f.i); }
    pb.setAttribute('data-focus', f ? f.k : 'none');
    pb.classList.toggle('has-lock-p', !!(S.lock && S.lock.k === 'p'));
    let idx = 0;
    tools.forEach((t) => {
      const lit = litT.has(t.id), on = modOn(t.cat);
      t.el.classList.toggle('is-lit', lit);
      t.el.classList.toggle('is-hot', !!f && f.k === 't' && f.i === t.id);
      t.el.classList.toggle('is-dim', !!f && !lit);
      const lk = !!S.lock && S.lock.k === 't' && S.lock.i === t.id;
      t.el.classList.toggle('is-locked', lk); t.el.setAttribute('aria-pressed', lk);
      t.el.tabIndex = on ? 0 : -1; t.el.setAttribute('aria-disabled', !on);
      t.sock.classList.toggle('is-patched', S.revealed && on && t.projs.length > 0);
      idx++;
    });
    PROJ.forEach((p, i) => {
      const lit = litP.has(i);
      const conn = p.tl.some((id) => modOn(tools[id].cat));
      p.el.classList.toggle('is-lit', lit);
      p.el.classList.toggle('is-hot', !!f && f.k === 'p' && f.i === i);
      p.el.classList.toggle('is-dim', !!f && !lit);
      p.el.classList.toggle('is-idle', !conn);
      const lk = !!S.lock && S.lock.k === 'p' && S.lock.i === i;
      p.el.classList.toggle('is-locked', lk); p.el.setAttribute('aria-pressed', lk);
      p.sock.classList.toggle('is-patched', S.revealed && conn);
      const cnt = p.el.querySelector('.pb-oj__c b'); if (cnt) cnt.textContent = p.tl.filter((id) => modOn(tools[id].cat)).length;
    });
    const key = f ? f.k + f.i + '|' + S.filter : '-|' + S.filter;
    if (key !== lastKey) { lastKey = key; setReadout(readoutFor(f)); }
    ensureLoop();
  }

  /* ---------------- GEOMETRY ---------------- */
  function center(el) {
    let x = el.offsetWidth / 2, y = el.offsetHeight / 2, n = el;
    let guard = 0;
    while (n && n !== rack && guard++ < 12) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return n === rack ? [x, y] : null;
  }
  function layout() {
    if (mobile) return;
    const W = rack.offsetWidth, H = rack.offsetHeight;
    if (!W || !H) return;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    const tp = tools.map((t) => center(t.sock)), pp = PROJ.map((p) => center(p.sock));
    cables.forEach((c) => {
      const a = tp[c.t], b = pp[c.p]; if (!a || !b) return;
      c.x1 = a[0]; c.y1 = a[1]; c.x2 = b[0]; c.y2 = b[1];
    });
    renderCables(performance.now(), true);
  }
  function geom(c, tm) {
    const dx = c.x2 - c.x1, dy = c.y2 - c.y1, dist = Math.hypot(dx, dy);
    const sw = reduced ? 0 : Math.sin(tm * 0.0011 + c.ph) * 3.2 + Math.sin(tm * 0.0007 + c.ph * 1.9) * 1.8;
    const sag = 34 + dist * 0.09 + sw;
    const p = c.pts || (c.pts = [0, 0, 0, 0, 0, 0, 0, 0]);
    p[0] = c.x1; p[1] = c.y1;
    p[2] = c.x1 + dx * 0.10; p[3] = c.y1 + sag * 1.5;
    p[4] = c.x2 - dx * 0.38; p[5] = c.y2 + sag * 0.55;
    p[6] = c.x2; p[7] = c.y2;
    return 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'C' + p[2].toFixed(1) + ' ' + p[3].toFixed(1) + ' ' + p[4].toFixed(1) + ' ' + p[5].toFixed(1) + ' ' + p[6].toFixed(1) + ' ' + p[7].toFixed(1);
  }
  function ptAt(c, u, out) {
    const p = c.pts, m = 1 - u, a = m * m * m, b = 3 * m * m * u, d = 3 * m * u * u, e = u * u * u;
    out[0] = a * p[0] + b * p[2] + d * p[4] + e * p[6];
    out[1] = a * p[1] + b * p[3] + d * p[5] + e * p[7];
  }
  function renderCables(tm, force) {
    for (let i = 0; i < cables.length; i++) {
      const c = cables[i];
      if (c.draw <= 0.0005) {
        if (c.shown || force) { c.el.style.visibility = c.hot.style.visibility = 'hidden'; c.shown = false; }
        continue;
      }
      const d = geom(c, tm), off = (1 - c.draw).toFixed(4);
      c.el.setAttribute('d', d); c.hot.setAttribute('d', d);
      c.el.style.strokeDashoffset = c.hot.style.strokeDashoffset = off;
      if (!c.shown) { c.el.style.visibility = c.hot.style.visibility = 'visible'; c.shown = true; }
    }
  }

  /* ---------------- TWEENS / LOOP ---------------- */
  function setTarget(c, to, delay, dur) {
    if (reduced || mobile) { c.draw = to; c.tw = null; return; }
    c.tw = { from: c.draw, to: to, t0: performance.now() + delay, dur: dur };
  }
  function syncTargets(stagger) {
    cables.forEach((c, i) => {
      const to = S.revealed && cabOn(c) ? 1 : 0;
      if (c.draw === to && !c.tw) return;
      setTarget(c, to, to ? i * (stagger ? 14 : 0) : (i % 7) * 10, to ? 520 : 260);
    });
    if (reduced || mobile) renderCables(performance.now(), true);
    ensureLoop();
  }
  function spawnPulse(c, dir, now) {
    if (reduced || mobile || c.draw < 0.98) return;
    const els = [];
    for (let k = 0; k < 3; k++) {
      const e = document.createElementNS(NS, 'circle'); e.setAttribute('r', k === 0 ? 3.4 : 2.4 - k * 0.5);
      e.setAttribute('class', 'pb-pulse'); e.style.opacity = k === 0 ? 1 : 0.5 / k; gPulse.appendChild(e); els.push(e);
    }
    const len = Math.hypot(c.x2 - c.x1, c.y2 - c.y1) * 1.15;
    pulses.push({ c: c, dir: dir, t0: now, dur: Math.min(1100, Math.max(620, len * 1.6)), els: els });
  }
  const tmp = [0, 0];
  function stepPulses(now) {
    for (let i = pulses.length - 1; i >= 0; i--) {
      const q = pulses[i], u = (now - q.t0) / q.dur;
      if (u >= 1) {
        q.els.forEach((e) => e.remove()); pulses.splice(i, 1);
        const s = q.dir > 0 ? PROJ[q.c.p].sock : tools[q.c.t].sock;
        s.classList.remove('is-ping'); void s.offsetWidth; s.classList.add('is-ping');
        continue;
      }
      const k = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
      for (let j = 0; j < 3; j++) {
        let v = Math.max(0, k - j * 0.035); if (q.dir < 0) v = 1 - v;
        ptAt(q.c, v, tmp);
        q.els[j].setAttribute('cx', tmp[0].toFixed(1)); q.els[j].setAttribute('cy', tmp[1].toFixed(1));
      }
    }
  }
  function active() { return visible && !document.hidden && !mobile && cables[0].x2 > 0; }
  function needsLoop() {
    if (!active()) return false;
    if (!reduced) return true;
    return cables.some((c) => c.tw);
  }
  function ensureLoop() { if (!raf && needsLoop()) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    if (!needsLoop()) return;
    for (let i = 0; i < cables.length; i++) {
      const c = cables[i], tw = c.tw; if (!tw) continue;
      const p = (now - tw.t0) / tw.dur;
      if (p >= 1) { c.draw = tw.to; c.tw = null; }
      else if (p > 0) { const e = tw.to > tw.from ? 1 - Math.pow(1 - p, 3) : p * p; c.draw = tw.from + (tw.to - tw.from) * e; }
    }
    renderCables(now);
    if (!reduced) {
      const f = focus();
      if (f) {
        let k = 0;
        cables.forEach((c) => {
          if (!c.lit) return;
          if (!c.nextPulse) c.nextPulse = now + 40 + (k++) * 70;
          if (now >= c.nextPulse && c.draw >= 0.98) { spawnPulse(c, f.k === 't' ? 1 : -1, now); c.nextPulse = now + 1500; }
        });
      } else if (S.revealed && now - S.lastAct > 3000 && now - lastIdle > 1200) {
        const pool = cables.filter((c) => c.draw >= 0.98);
        if (pool.length) { spawnPulse(pool[(Math.random() * pool.length) | 0], 1, now); lastIdle = now; }
      }
      stepPulses(now);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ---------------- INTERACTION ---------------- */
  const touch = () => { S.lastAct = performance.now(); };
  function setHover(h) {
    touch();
    if (S.hover && h && S.hover.k === h.k && S.hover.i === h.i) return;
    S.hover = h; apply();
  }
  function openProj(i, e) {
    if (typeof window.openProject !== 'function') return;
    let x = e && e.clientX, y = e && e.clientY;
    if (!x && !y) { const r = PROJ[i].el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    window.openProject(i, x, y);
  }
  function onJack(k, i, e) {
    touch();
    const L = S.lock;
    if (L && L.k === k && L.i === i) {
      if (k === 'p') openProj(i, e); else { S.lock = null; apply(); }
      return;
    }
    S.lock = { k: k, i: i }; apply();
  }
  function bind(el, k, i) {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !el.disabled) setHover({ k: k, i: i }); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') setHover(null); });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) setHover({ k: k, i: i }); });
    el.addEventListener('blur', () => { if (S.hover && S.hover.k === k && S.hover.i === i) setHover(null); });
    el.addEventListener('click', (e) => {
      if (k === 't' && !modOn(tools[i].cat)) return;
      onJack(k, i, e);
    });
  }
  tools.forEach((t) => bind(t.el, 't', t.id));
  PROJ.forEach((p, i) => bind(p.el, 'p', i));
  document.addEventListener('click', (e) => {
    if (!S.lock) return;
    const n = e.target && e.target.closest ? e.target.closest('.pb-jack, .pb-oj, .pb-hint') : null;
    if (n) return;
    S.lock = null; apply();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.lock) { S.lock = null; apply(); } });
  root.addEventListener('pointermove', touch, { passive: true });

  function moveInd() {
    const b = tabsEl.querySelector('.is-active'); if (!b) return;
    ind.style.width = b.offsetWidth + 'px'; ind.style.transform = 'translateX(' + b.offsetLeft + 'px)';
  }
  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.pb-tab'); if (!b) return;
    touch();
    const f = parseInt(b.getAttribute('data-f'), 10);
    if (f === S.filter) return;
    S.filter = f;
    tabsEl.querySelectorAll('.pb-tab').forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on); });
    moveInd();
    if (S.lock && S.lock.k === 't' && !modOn(tools[S.lock.i].cat)) S.lock = null;
    mods.forEach((m, ci) => m.classList.toggle('is-off', !modOn(ci)));
    pb.classList.toggle('is-filtered', f >= 0);
    lastKey = ''; apply(); syncTargets(true); layout();
  });

  /* ---------------- REVEAL / COUNTERS ---------------- */
  function countUp() {
    const els = root.querySelectorAll('.pb-stat b');
    const t0 = performance.now();
    (function tick(now) {
      const u = reduced ? 1 : Math.min(1, (now - t0) / 1300), e = 1 - Math.pow(1 - u, 4);
      els.forEach((b) => { b.textContent = Math.round(parseInt(b.getAttribute('data-to'), 10) * e); });
      if (u < 1) requestAnimationFrame(tick);
    })(t0);
  }
  let revealStarted = false;
  function reveal() {
    if (revealStarted) return; revealStarted = true;
    pb.classList.add('is-in'); countUp();
    const go = () => { S.revealed = true; layout(); apply(); syncTargets(true); };
    if (reduced || mobile) { go(); return; }
    layout();
    setTimeout(go, 750);
  }

  /* ---------------- OBSERVERS ---------------- */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) { layout(); ensureLoop(); } }, { rootMargin: '80px' }).observe(root);
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); reveal(); } }, { threshold: 0.18 });
    io.observe(root);
  } else { visible = true; reveal(); }
  document.addEventListener('visibilitychange', ensureLoop);
  let rt = 0;
  const relayout = () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(() => { moveInd(); layout(); }); };
  if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(root);
  else window.addEventListener('resize', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  window.addEventListener('load', relayout);
  const onMq = () => {
    mobile = mq.matches;
    if (mobile) { cables.forEach((c) => { c.draw = S.revealed && cabOn(c) ? 1 : 0; c.tw = null; }); pulses.splice(0).forEach((q) => q.els.forEach((e) => e.remove())); }
    else { layout(); syncTargets(false); }
    lastKey = ''; apply(); relayout();
  };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);

  moveInd(); apply(); layout();
  window.__patchbay = { S: S, cables: cables, tools: tools };
})();
