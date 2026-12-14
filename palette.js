/* palette.js — command palette (Ctrl/Cmd+K, "/"), hidden terminal (` or ~), red alert (Konami), jab. */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement;
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var T0 = Date.now();
  var GH = 'https://github.com/chuyong-1';
  var LI = 'https://www.linkedin.com/in/kwok-wai-taifa-242078387';
  /* contact address is read from the page itself (the Copy email button) so it lives in one place */
  function getEmail() {
    var b = doc.querySelector('#copyEmail[data-email]');
    if (b) return b.getAttribute('data-email');
    var a = doc.querySelector('a[href^="mailto:"]');
    return a ? a.getAttribute('href').replace(/^mailto:/, '') : 'the contact section';
  }

  function $(s, r) { return (r || doc).querySelector(s); }
  function el(tag, cls, txt) { var e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function isTyping(t) {
    if (!t || !t.tagName) return false;
    var n = t.tagName;
    return n === 'INPUT' || n === 'TEXTAREA' || n === 'SELECT' || !!t.isContentEditable;
  }

  /* ---------------- data (FACTS only) ---------------- */
  var SECTIONS = [
    { id: 'top', idx: '00', name: 'Start' }, { id: 'about', idx: '01', name: 'About' },
    { id: 'approach', idx: '02', name: 'Approach' }, { id: 'work', idx: '03', name: 'Selected work' },
    { id: 'gate', idx: '04', name: 'Gate playground' }, { id: 'experience', idx: '05', name: 'The record' },
    { id: 'stack', idx: '06', name: 'Stack' }, { id: 'skills', idx: '06.1', name: 'Skills patch bay' },
    { id: 'agents', idx: '\u221E', name: 'Homage' }, { id: 'beyond', idx: '07', name: 'Beyond code' },
    { id: 'contact', idx: '08', name: 'Contact' }
  ];
  var PROJECTS = [
    { slug: 'pip', name: 'Pip', alias: [], facts: ['Pip \u2014 private, always-on AI sidekick on a Windows laptop.', 'Talks via your own WhatsApp "Message yourself" chat.', 'Tasks & reminders, instant chat search, replies drafted for your yes,', 'read-only Gmail lookups, laptop control, Codex/Claude coding jobs.', 'Safety-first: it reads, you decide. JavaScript. repo: chuyong-1/project-pip (private)'] },
    { slug: 'jarvis', name: 'Jarvis', alias: [], facts: ['Jarvis \u2014 fully local/offline voice assistant. No cloud APIs, no Ollama.', 'Embeds llama.cpp directly via llama-cpp-python.', 'Wake word, speech-to-text, TTS, sandboxed file-system tools. Desktop app.', '7B LLM at ~34 tok/s on an RTX 4050 laptop GPU (6 GB VRAM), 16 GB RAM.', 'repo: chuyong-1/Jarvis'] },
    { slug: 'ai-growth', name: 'AI-Growth', alias: ['aigrowth', 'growth'], facts: ['AI-Growth \u2014 agentic commerce guardrail system.', 'LangGraph, FastAPI, DynamoDB, Anthropic API.', 'Untrusted LLM proposal layer + deterministic gatekeeper (optimistic locking):', '100% policy compliance on transaction limits, zero budget-overspend races.', 'SHA-256 hash-chained audit ledger, under 120 ms audit overhead.', 'repo: chuyong-1/AI-Growth-Agentic-Commerce'] },
    { slug: 'nerve-axon', name: 'NERVE \u00B7 AXON', alias: ['nerve', 'axon'], facts: ['NERVE \u00B7 AXON \u2014 Banao Technologies, internal (no public repo).', 'AXON: multi-agent meeting intelligence & workforce orchestration platform.', 'Five FastAPI services (IRIS, NERVE, CELL, CORTEX, STROMA) on shared PostgreSQL,', 'event-driven outbox pattern, seven-container Docker Compose deployment.', 'NERVE: deterministic event router & scheduler, no LLM calls. SKIP LOCKED outbox,', 'backoff retry, dead-letter promotion, circuit breakers.', 'Cut cross-agent orchestration latency by 35%.'] },
    { slug: 'verity', name: 'Verity', alias: [], facts: ['Verity \u2014 multimodal disinformation intelligence platform.', 'DistilBERT text forensics + SigLIP-2 deepfake detection + NLI claim', 'verification against Wikidata \u2192 one explainable credibility score.', '~4x smaller models via ONNX INT8 quantization, accuracy held.', 'Human-in-the-loop active learning. PyTorch, ONNX, Neo4j.', 'repo: chuyong-1/Deep_intelligence_app'] },
    { slug: 'hiring-agent', name: 'Hiring Agent', alias: ['hiring'], facts: ['Hiring Agent \u2014 rubric-based candidate ranking.', 'Sentence-Transformers, FAISS, Pydantic.', 'Ranks 1,000+ applications in under 8 seconds per batch.', '91% alignment with human evaluators on a hand-labelled validation set.', 'repo: chuyong-1/hiring-agent'] },
    { slug: 'pixelscribe', name: 'PixelScribe', alias: ['pixel'], facts: ['PixelScribe \u2014 offline, in-browser image text editor.', 'OCR, background inpainting and font recognition run locally via', 'WebAssembly. Zero servers. repo: chuyong-1/Ocr'] },
    { slug: 'fund-integrity-monitor', name: 'Fund Integrity Monitor', alias: ['fund', 'fim'], facts: ['Fund Integrity Monitor \u2014 flags unusual staff refunds, discounts and voids.', 'Explainable anomaly detection (each employee vs own history and peers),', 'hash-chained audit trail, plain-English reason on every flag.', 'repo: chuyong-1/ads'] }
  ];
  function findProject(q) {
    q = (q || '').toLowerCase().replace(/^projects\//, '').replace(/\/$/, '').trim();
    if (!q) return -1;
    for (var i = 0; i < PROJECTS.length; i++) {
      var p = PROJECTS[i];
      if (p.slug === q || p.name.toLowerCase() === q || p.alias.indexOf(q) > -1) return i;
    }
    return -1;
  }
  function findSection(q) {
    q = (q || '').toLowerCase().trim();
    if (q === 'home' || q === 'start') q = 'top';
    if (q === 'projects') q = 'work';
    if (q === 'record') q = 'experience';
    if (q === 'homage') q = 'agents';
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === q || SECTIONS[i].idx === q) return SECTIONS[i];
    return null;
  }

  /* ---------------- toast ---------------- */
  function toast(msg) {
    var old = $('.kp-toast'); if (old) old.remove();
    var t = el('div', 'kp-toast', msg); t.setAttribute('role', 'status');
    doc.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 2500);
  }

  /* ---------------- actions ---------------- */
  var A = {};
  A.panelOpen = function () { var p = $('#panel'); return !!(p && p.classList.contains('is-open')); };
  A.goto = function (id) {
    if (A.panelOpen()) { try { window.closeProject && window.closeProject(); } catch (e) { /* ignore */ } }
    var a = doc.createElement('a');
    a.href = '#' + id; a.setAttribute('data-nav', ''); a.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;';
    doc.body.appendChild(a); a.click(); a.remove();
  };
  A.project = function (i) {
    if (typeof window.openProject === 'function') window.openProject(i); else toast('Demo unavailable');
  };
  A.gate = function () {
    A.goto('gate');
    setTimeout(function () { var b = $('#gGenerate'); if (b && !b.disabled) b.click(); }, reduced ? 300 : 1200);
  };
  A.blackhole = function () {
    if (window.__bh && typeof window.__bh.spawn === 'function') { try { window.__bh.spawn(); toast('Transmission incoming'); } catch (e) { toast('Signal lost'); } }
    else toast('No signal');
  };
  A.mode = function (m) {
    if (window.KWTMode && typeof window.KWTMode.set === 'function') { window.KWTMode.set(m); toast(m.toUpperCase() + ' MODE'); }
    else toast('Mode switch unavailable');
  };
  A.sound = function () {
    if (window.KWTSound && typeof window.KWTSound.toggle === 'function') { window.KWTSound.toggle(); toast('Sound toggled'); }
    else toast('Sound unavailable');
  };
  A.copyEmail = function () {
    var addr = getEmail();
    function done() { toast('Copied \u00B7 ' + addr); }
    function fallback() {
      var ta = el('textarea'); ta.value = addr; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
      doc.body.appendChild(ta); ta.select(); try { doc.execCommand('copy'); } catch (e) { /* ignore */ } ta.remove(); done();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(done, fallback); else fallback();
  };
  A.open = function (url) { window.open(url, '_blank', 'noopener'); };

  /* ---------------- layers: one active at a time, focus trap ---------------- */
  var active = null;
  function focusables(root) {
    return Array.prototype.filter.call(root.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])'), function (n) { return !n.disabled && (n.offsetParent !== null || n === doc.activeElement); });
  }
  function openLayer(layer) {
    if (active && active !== layer) active.close(true);
    layer.prev = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null;
    active = layer;
  }
  function closeLayer(layer, noRestore) {
    if (active !== layer) return;
    active = null;
    if (!noRestore && layer.prev && layer.prev.focus && doc.contains(layer.prev)) { try { layer.prev.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  doc.addEventListener('keydown', function (e) {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); active.close(); return; }
    if (e.key === 'Tab' && !e.defaultPrevented) {
      var f = focusables(active.root);
      if (!f.length) { e.preventDefault(); return; }
      var first = f[0], last = f[f.length - 1];
      if (!active.root.contains(doc.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }, true);

  /* ---------------- small overlay dialogs ---------------- */
  function overlay(label, build) {
    var root = el('div', 'kp-ov'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', label);
    var box = el('div', 'kp-ov__box'); root.appendChild(box); doc.body.appendChild(root);
    var layer = { root: root, timers: [], dead: false };
    layer.close = function (noRestore) {
      if (layer.dead) return; layer.dead = true;
      layer.timers.forEach(clearTimeout);
      if (layer.onclose) layer.onclose();
      root.remove(); closeLayer(layer, noRestore);
    };
    layer.later = function (fn, ms) { var t = setTimeout(function () { if (!layer.dead) fn(); }, ms); layer.timers.push(t); };
    openLayer(layer);
    root.addEventListener('mousedown', function (e) { if (e.target === root) layer.close(); });
    build(box, layer);
    var f = focusables(root); if (f[0]) f[0].focus();
    return layer;
  }
  function button(txt, solid, fn) {
    var b = el('button', 'kp-btn' + (solid ? ' kp-btn--solid' : ''), txt); b.type = 'button'; b.addEventListener('click', fn); return b;
  }

  A.sudoHire = function () {
    overlay('Access granted', function (box, L) {
      box.appendChild(el('div', 'kp-ov__lab', 'sudo hire kwok \u00B7 authenticating\u2026 ok'));
      var s = el('div', 'kp-stamp', 'ACCESS GRANTED'); s.appendChild(el('small', null, 'OFFER PENDING')); box.appendChild(s);
      box.appendChild(el('p', 'kp-ov__txt', 'Next step is a message. LinkedIn only opens when you press the button.'));
      var row = el('div', 'kp-ov__btns');
      row.appendChild(button('Open LinkedIn \u2197', true, function () { A.open(LI); }));
      row.appendChild(button('Close', false, function () { L.close(); }));
      box.appendChild(row);
    });
  };
  A.rmDoubts = function () {
    overlay('Deleting doubts', function (box, L) {
      box.appendChild(el('div', 'kp-ov__lab', 'kwt-sh \u00B7 rm -rf doubts/'));
      var list = el('div', 'kp-rm'); box.appendChild(list);
      var names = ['can_he_ship.md', 'is_it_production_ready.log', 'does_it_scale.tmp', 'will_it_hold_under_load.txt', 'is_the_audit_trail_real.md', 'what_if_it_fails.md', 'imposter_syndrome.cfg', 'maybe_next_year.bak'];
      list.appendChild(el('div', 'is-sig', '$ rm -rf doubts/'));
      var rows = names.map(function (n) { var d = el('div', null, 'doubts/' + n); list.appendChild(d); return d; });
      var done = el('div', 'kp-big', '0 doubts remaining'); done.style.display = 'none'; done.setAttribute('role', 'status');
      var close = el('div', 'kp-ov__btns'); close.appendChild(button('Close', false, function () { L.close(); }));
      box.appendChild(done); box.appendChild(close); close.style.display = 'none';
      (async function () {
        for (var i = 0; i < rows.length; i++) {
          await sleep(reduced ? 20 : 150); if (L.dead) return;
          rows[i].classList.add('is-del'); rows[i].textContent = 'removed \u2018doubts/' + names[i] + '\u2019';
        }
        await sleep(reduced ? 20 : 450); if (L.dead) return;
        list.style.display = 'none'; done.style.display = ''; close.style.display = '';
        var f = focusables(box); if (f[0]) f[0].focus();
        L.later(function () { L.close(); }, 4500);
      })();
    });
  };
  A.selfDestruct = function () {
    overlay('Self destruct', function (box, L) {
      box.appendChild(el('div', 'kp-ov__lab', 'self-destruct sequence initiated'));
      var n = el('div', 'kp-count', '5'); n.setAttribute('aria-live', 'polite'); box.appendChild(n);
      var row = el('div', 'kp-ov__btns');
      row.appendChild(button('Abort', true, function () { finish(); })); box.appendChild(row);
      html.classList.add('kp-shake');
      L.onclose = function () { html.classList.remove('kp-shake'); };
      var c = 5, ended = false;
      function finish() {
        if (ended) return; ended = true;
        html.classList.remove('kp-shake');
        box.innerHTML = '';
        box.appendChild(el('div', 'kp-ov__lab', 'sequence cancelled'));
        var s = el('div', 'kp-stamp', 'ABORTED.'); s.appendChild(el('small', null, 'NICE TRY.')); box.appendChild(s);
        var r2 = el('div', 'kp-ov__btns'); r2.appendChild(button('Close', false, function () { L.close(); })); box.appendChild(r2);
        var f = focusables(box); if (f[0]) f[0].focus();
        L.later(function () { L.close(); }, 2600);
      }
      (function tick() {
        L.later(function () {
          if (ended) return; c--;
          if (c <= 0) { finish(); return; }
          n.textContent = String(c); tick();
        }, 1000);
      })();
    });
  };

  /* ---------------- red alert / jab ---------------- */
  var ra = { root: null, msg: null, timer: 0, clearTimer: 0 };
  function raBuild() {
    if (ra.root) return;
    var r = el('div', 'kp-ra'); r.setAttribute('aria-hidden', 'true');
    r.appendChild(el('div', 'kp-ra__tint')); r.appendChild(el('div', 'kp-ra__tint2')); r.appendChild(el('div', 'kp-ra__frame'));
    var b = el('div', 'kp-ra__beacon'); b.appendChild(el('i')); b.appendChild(el('b')); r.appendChild(b);
    ra.msg = el('div', 'kp-ra__msg', ''); r.appendChild(ra.msg);
    doc.body.appendChild(r); ra.root = r;
    var fl = el('div', 'kp-flash'); fl.setAttribute('aria-hidden', 'true'); doc.body.appendChild(fl);
  }
  function redAlert() {
    raBuild();
    if (html.classList.contains('is-redalert')) { standDown(); return; }
    clearTimeout(ra.clearTimer); html.classList.remove('kp-clear');
    html.classList.add('is-redalert');
    ra.msg.textContent = 'RED ALERT \u00B7 ALL AGENTS TO BATTLE STATIONS';
    clearTimeout(ra.timer); ra.timer = setTimeout(standDown, 15000);
  }
  function standDown() {
    clearTimeout(ra.timer);
    html.classList.remove('is-redalert'); html.classList.add('kp-clear');
    ra.msg.textContent = 'ALL CLEAR';
    clearTimeout(ra.clearTimer); ra.clearTimer = setTimeout(function () { html.classList.remove('kp-clear'); }, 2200);
  }
  function jab() {
    raBuild();
    if (reduced) { toast('JAB.'); return; }
    html.classList.remove('kp-jab'); void html.offsetWidth; html.classList.add('kp-jab');
    setTimeout(function () { html.classList.remove('kp-jab'); }, 460);
  }

  /* ---------------- command registry ---------------- */
  var CMDS = [];
  function add(group, title, kw, term, run, avail) { CMDS.push({ group: group, title: title, kw: kw || '', term: term || '', run: run, avail: avail, idx: '' }); return CMDS[CMDS.length - 1]; }
  SECTIONS.forEach(function (s) {
    var c = add('Navigate', 'Go to ' + s.name, 'goto section ' + s.id, 'goto ' + s.id, function () { A.goto(s.id); });
    c.idx = s.idx;
  });
  PROJECTS.forEach(function (p, i) {
    var c = add('Projects', 'Open demo \u00B7 ' + p.name, 'project demo open ' + p.slug, 'open ' + p.slug, function () { A.project(i); });
    c.idx = 'P0' + (i + 1);
  });
  add('Actions', 'Run the gate', 'gate generate proposal playground', '', A.gate);
  add('Actions', 'Summon a transmission', 'black hole transmission signal', '', A.blackhole);
  add('Actions', 'Cinema mode', 'mode cinema', '', function () { A.mode('cinema'); });
  add('Actions', 'Quick mode', 'mode quick fast', '', function () { A.mode('quick'); });
  add('Actions', 'Toggle sound', 'audio mute sfx', '', A.sound);
  add('Contact', 'Copy email', 'email mail copy', '', A.copyEmail);
  add('Contact', 'Open r\u00E9sum\u00E9', 'resume cv pdf', 'cat resume.pdf', function () { A.open('resume.pdf'); });
  add('Contact', 'Open GitHub', 'github code repos', '', function () { A.open(GH); });
  add('Contact', 'Open LinkedIn', 'linkedin social', '', function () { A.open(LI); });
  add('Tools', 'Open terminal', 'terminal shell console quake', '`', function () { TERM.open(); });
  add('Secrets', 'sudo hire kwok', 'hire offer job', 'sudo hire kwok', A.sudoHire);
  add('Secrets', 'rm -rf doubts', 'delete doubts', 'rm -rf doubts', A.rmDoubts);
  add('Secrets', 'self-destruct', 'countdown destroy', '', A.selfDestruct);
  add('Secrets', 'matrix', 'konami red alert', 'matrix', redAlert);
  add('Secrets', 'red alert', 'konami battle stations', 'red alert', redAlert);

  /* ---------------- palette ---------------- */
  var P = { open: false, sel: 0, shown: [] };
  var TERM = { isOpen: false, hist: [], hi: 0, busy: 0, root: null };
  var pDim, pRoot, pIn, pList, pCount, pLayer;
  function pBuild() {
    if (pRoot) return;
    pDim = el('div', 'kp-dim'); pDim.setAttribute('aria-hidden', 'true');
    pRoot = el('div', 'kp-pal'); pRoot.setAttribute('role', 'dialog'); pRoot.setAttribute('aria-modal', 'true'); pRoot.setAttribute('aria-label', 'Command palette');
    pRoot.appendChild(el('div', 'kp-scan'));
    var top = el('div', 'kp-pal__top'); top.appendChild(el('span', null, 'KWT / COMMANDS')); pCount = el('b', null, '00'); top.appendChild(pCount); pRoot.appendChild(top);
    var row = el('div', 'kp-pal__row'); row.appendChild(el('span', 'kp-pal__chev', '\u203A'));
    pIn = el('input', 'kp-pal__in'); pIn.type = 'text'; pIn.placeholder = 'type a command\u2026'; pIn.setAttribute('aria-label', 'Type a command');
    pIn.setAttribute('role', 'combobox'); pIn.setAttribute('aria-expanded', 'true'); pIn.setAttribute('aria-controls', 'kpList'); pIn.setAttribute('aria-autocomplete', 'list');
    pIn.autocomplete = 'off'; pIn.spellcheck = false; row.appendChild(pIn); pRoot.appendChild(row);
    pList = el('ul', 'kp-pal__list'); pList.id = 'kpList'; pList.setAttribute('role', 'listbox'); pList.setAttribute('aria-label', 'Commands'); pRoot.appendChild(pList);
    var foot = el('div', 'kp-pal__foot'); ['\u2191\u2193 navigate', '\u21B5 run', 'esc close'].forEach(function (t) { foot.appendChild(el('span', null, t)); }); pRoot.appendChild(foot);
    doc.body.appendChild(pDim); doc.body.appendChild(pRoot);
    pIn.addEventListener('input', function () { P.sel = 0; pRender(); });
    pIn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); pMove(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); pMove(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); pRun(P.sel); }
    });
    pList.addEventListener('mousemove', function (e) { var li = e.target.closest && e.target.closest('.kp-item'); if (li) { var i = +li.dataset.i; if (i !== P.sel) { P.sel = i; pMark(true); } } });
    pList.addEventListener('click', function (e) { var li = e.target.closest && e.target.closest('.kp-item'); if (li) pRun(+li.dataset.i); });
    pDim.addEventListener('mousedown', function () { pClose(); });
    pLayer = { root: pRoot, close: function (nr) { pClose(nr); } };
  }
  function score(q, c) {
    var hay = (c.title + ' ' + c.kw + ' ' + c.idx).toLowerCase(), s = 0;
    var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    for (var k = 0; k < toks.length; k++) {
      var t = toks[k], at = hay.indexOf(t);
      if (at > -1) { s += 100 - Math.min(at, 60) + (c.title.toLowerCase().indexOf(t) > -1 ? 30 : 0); continue; }
      var j = 0, gaps = 0, last = -1;
      for (var i = 0; i < hay.length && j < t.length; i++) if (hay[i] === t[j]) { if (last > -1) gaps += i - last - 1; last = i; j++; }
      if (j < t.length) return -1;
      s += 40 - Math.min(gaps, 35);
    }
    return s;
  }
  function pRender() {
    var q = pIn.value.trim(), list = CMDS.filter(function (c) { return !c.avail || c.avail(); }), out;
    if (q) {
      out = list.map(function (c) { return { c: c, s: score(q, c) }; }).filter(function (x) { return x.s >= 0; }).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.c; });
    } else out = list.filter(function (c) { return c.group !== 'Secrets'; });
    P.shown = out; if (P.sel >= out.length) P.sel = Math.max(0, out.length - 1);
    pList.innerHTML = '';
    pCount.textContent = (out.length < 10 ? '0' : '') + out.length + ' / ' + (list.length < 10 ? '0' : '') + list.length;
    if (!out.length) { pList.appendChild(el('li', 'kp-none', 'No matching command. Try \u201Cgate\u201D, \u201Cpip\u201D or \u201Cemail\u201D.')); return; }
    var lastG = '';
    out.forEach(function (c, i) {
      if (!q && c.group !== lastG) { lastG = c.group; var g = el('li', 'kp-grp', c.group); g.setAttribute('role', 'presentation'); pList.appendChild(g); }
      var li = el('li', 'kp-item'); li.dataset.i = i; li.id = 'kpi' + i; li.setAttribute('role', 'option');
      li.appendChild(el('span', 'kp-item__i', c.idx || '\u2022\u2022'));
      li.appendChild(el('span', 'kp-item__t', c.title));
      if (c.term) li.appendChild(el('span', 'kp-item__k', c.term === '`' ? '`' : '> ' + c.term));
      pList.appendChild(li);
    });
    pMark(true);
  }
  function pMark(noScroll) {
    var items = pList.querySelectorAll('.kp-item'), selEl = null;
    for (var i = 0; i < items.length; i++) { var on = +items[i].dataset.i === P.sel; items[i].classList.toggle('is-sel', on); items[i].setAttribute('aria-selected', on ? 'true' : 'false'); if (on) selEl = items[i]; }
    if (selEl) { pIn.setAttribute('aria-activedescendant', selEl.id); if (!noScroll) selEl.scrollIntoView({ block: 'nearest' }); }
  }
  function pMove(d) { var n = P.shown.length; if (!n) return; P.sel = (P.sel + d + n) % n; pMark(false); }
  function pOpen() {
    pBuild(); if (P.open) return;
    if (TERM.isOpen) TERM.close(true);
    openLayer(pLayer); P.open = true; P.sel = 0; pIn.value = ''; pRender();
    pDim.classList.add('is-open'); pRoot.classList.add('is-open');
    pIn.focus(); pList.scrollTop = 0;
  }
  function pClose(noRestore) {
    if (!P.open) return; P.open = false;
    pDim.classList.remove('is-open'); pRoot.classList.remove('is-open');
    closeLayer(pLayer, noRestore);
  }
  function pRun(i) {
    var c = P.shown[i]; if (!c) return;
    pClose(true);
    setTimeout(function () { try { c.run(); } catch (e) { toast('Command failed'); } }, 160);
  }

  /* ---------------- terminal ---------------- */
  var tOut, tIn, tPs, tLayer;
  var TCOMPLETE = ['help', 'whoami', 'ls', 'cat', 'open', 'goto', 'ping', 'history', 'clear', 'date', 'uptime', 'sudo', 'git', 'neofetch', 'matrix', 'exit'];
  function tBuild() {
    if (TERM.root) return;
    var r = el('div', 'kp-term'); r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', 'Terminal');
    var bar = el('div', 'kp-term__bar'); bar.appendChild(el('span', null, 'kwt-sh \u00B7 tty1')); bar.appendChild(el('b', null, 'esc to close')); r.appendChild(bar);
    tOut = el('div', 'kp-term__out'); tOut.setAttribute('role', 'log'); tOut.setAttribute('aria-live', 'polite'); r.appendChild(tOut);
    var row = el('div', 'kp-term__row'); tPs = el('span', 'kp-term__ps', 'guest@kwt:~$'); row.appendChild(tPs);
    tIn = el('input', 'kp-term__in'); tIn.type = 'text'; tIn.autocomplete = 'off'; tIn.spellcheck = false; tIn.setAttribute('autocapitalize', 'off'); tIn.setAttribute('aria-label', 'Terminal input'); row.appendChild(tIn); r.appendChild(row);
    doc.body.appendChild(r); TERM.root = r;
    r.addEventListener('mouseup', function (e) { if (e.target.tagName === 'A') return; var s = window.getSelection && window.getSelection(); if (TERM.isOpen && (!s || s.isCollapsed)) tIn.focus(); });
    tIn.addEventListener('keydown', tKey);
    tLayer = { root: r, close: function (nr) { TERM.close(nr); } };
    tPrint('kwt-sh 1.0 \u2014 FlightDeck. type \u2018help\u2019 for commands.', 'is-dim');
  }
  function tPrint(txt, cls) { var d = el('div', cls || null, txt); tOut.appendChild(d); tOut.scrollTop = tOut.scrollHeight; return d; }
  function tPre(txt, cls) { var d = el('div', cls || null); d.appendChild(el('pre', null, txt)); tOut.appendChild(d); tOut.scrollTop = tOut.scrollHeight; return d; }
  function tKey(e) {
    if (e.key === '`' || e.key === '~') { e.preventDefault(); TERM.close(); return; }
    if (e.key === 'Enter') { e.preventDefault(); var v = tIn.value; tIn.value = ''; tExec(v); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); if (TERM.hist.length) { TERM.hi = Math.max(0, TERM.hi - 1); tIn.value = TERM.hist[TERM.hi] || ''; } return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); if (TERM.hi < TERM.hist.length) { TERM.hi++; tIn.value = TERM.hist[TERM.hi] || ''; } return; }
    if (e.key === 'Tab') { e.preventDefault(); tComplete(); return; }
    if (e.ctrlKey && e.key.toLowerCase() === 'c') { if (TERM.busy) { e.preventDefault(); TERM.cancel = true; } return; }
    if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); tOut.innerHTML = ''; return; }
  }
  function common(arr) { var p = arr[0]; arr.forEach(function (s) { while (s.indexOf(p) !== 0) p = p.slice(0, -1); }); return p; }
  function tComplete() {
    var v = tIn.value, parts = v.split(/\s+/), cands, base;
    if (parts.length <= 1) { cands = TCOMPLETE; base = parts[0] || ''; }
    else {
      var c = parts[0].toLowerCase(); base = parts[parts.length - 1];
      if (c === 'cat') cands = ['about.txt', 'resume.pdf'].concat(PROJECTS.map(function (p) { return 'projects/' + p.slug; }));
      else if (c === 'open') cands = PROJECTS.map(function (p) { return p.slug; });
      else if (c === 'goto') cands = SECTIONS.map(function (s) { return s.id; });
      else if (c === 'ls') cands = ['projects'];
      else if (c === 'ping') cands = ['kwok'];
      else if (c === 'git') cands = ['log'];
      else return;
    }
    var m = cands.filter(function (s) { return s.indexOf(base.toLowerCase()) === 0; });
    if (!m.length) return;
    var pre = parts.slice(0, -1).join(' '); pre = pre ? pre + ' ' : '';
    if (m.length === 1) { tIn.value = pre + m[0] + ' '; return; }
    tIn.value = pre + common(m);
    tPrint(tPs.textContent + ' ' + v, 'is-cmd'); tPrint(m.join('   '), 'is-dim');
  }
  function sleepT(ms) { return sleep(reduced ? Math.min(ms, 20) : ms); }
  async function tExec(raw) {
    var line = raw.trim();
    tPrint(tPs.textContent + ' ' + raw, 'is-cmd');
    if (!line) return;
    if (TERM.hist[TERM.hist.length - 1] !== line) TERM.hist.push(line);
    TERM.hi = TERM.hist.length;
    if (TERM.busy) { tPrint('busy \u2014 ctrl+c to interrupt', 'is-warn'); return; }
    var parts = line.split(/\s+/), cmd = parts[0].toLowerCase(), args = parts.slice(1), arg = args.join(' ');
    TERM.busy = 1; TERM.cancel = false;
    try { await tRun(cmd, args, arg); } catch (e) { tPrint('kwt-sh: internal error', 'is-warn'); }
    TERM.busy = 0; if (TERM.cancel && TERM.isOpen) tPrint('^C', 'is-dim');
    tOut.scrollTop = tOut.scrollHeight;
  }
  var LOGO = [
    '\u2588\u2588\u2557  \u2588\u2588\u2557\u2588\u2588\u2557    \u2588\u2588\u2557\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2588\u2557',
    '\u2588\u2588\u2551 \u2588\u2588\u2554\u255D\u2588\u2588\u2551    \u2588\u2588\u2551\u255A\u2550\u2550\u2588\u2588\u2554\u2550\u2550\u255D',
    '\u2588\u2588\u2588\u2588\u2588\u2554\u255D \u2588\u2588\u2551 \u2588\u2557 \u2588\u2588\u2551   \u2588\u2588\u2551   ',
    '\u2588\u2588\u2554\u2550\u2588\u2588\u2557 \u2588\u2588\u2551\u2588\u2588\u2588\u2557\u2588\u2588\u2551   \u2588\u2588\u2551   ',
    '\u2588\u2588\u2551  \u2588\u2588\u2557\u255A\u2588\u2588\u2588\u2554\u2588\u2588\u2588\u2554\u255D   \u2588\u2588\u2551   ',
    '\u255A\u2550\u255D  \u255A\u2550\u255D \u255A\u2550\u2550\u255D\u255A\u2550\u2550\u255D    \u255A\u2550\u255D   '
  ];
  function uptime() {
    var s = Math.floor((Date.now() - T0) / 1000), m = Math.floor(s / 60);
    return m ? m + ' min ' + (s % 60) + ' s' : s + ' s';
  }
  function neofetch() {
    var info = ['guest@kwt', '---------', 'OS: FlightDeck', 'Host: chuyong-1.github.io', 'Shell: kwt-sh', 'Uptime: ' + uptime(), 'Agents: 5', 'Breaches: 0', 'Role: FDE Intern @ FreighAI', 'Location: Jaipur'];
    var out = [], n = Math.max(LOGO.length, info.length), w = 0;
    LOGO.forEach(function (l) { w = Math.max(w, l.length); });
    for (var i = 0; i < n; i++) out.push((LOGO[i] || '').padEnd(w + 4) + (info[i] || ''));
    tPre(out.join('\n'), 'is-sig');
  }
  var ART_GLOVE = ['      _______', '     /       \\___', '    |   ___     \\', '    |  |   \\__   |', '    |  |_____ \\  |', '    |        \\_| |', '     \\___________/', '      |_________|', '      |_________|'].join('\n');
  var ART_CUP = ['      ) )', '     ( (', '   ........', '   |      |]', '   \\      /', '    `----\''].join('\n');
  async function tRun(cmd, args, arg) {
    var p = tPrint, i;
    switch (cmd) {
      case 'help':
        ['whoami              who is behind this', 'ls [projects]        list sections / projects', 'cat <file>           about.txt | resume.pdf | projects/<name>', 'open <project>       open a live demo', 'goto <section>       scroll to a section', 'ping kwok            say hello', 'git log              career, stylised', 'neofetch             system info', 'history  clear  date  uptime  matrix  exit', 'tab completes, up/down history, ctrl+c interrupts'].forEach(function (l) { p(l); });
        break;
      case 'whoami': p('Kwok Wai Taifa (Chuyong)'); p('AI engineer \u00B7 FDE Intern at FreighAI'); p('Jaipur, India'); break;
      case 'ls':
        if (!arg) { p(SECTIONS.map(function (s) { return s.id + '/'; }).join('  ')); p('about.txt  resume.pdf  projects/', 'is-dim'); }
        else if (arg.replace(/\/$/, '') === 'projects') p(PROJECTS.map(function (x) { return x.slug; }).join('  '));
        else p('ls: cannot access \u2018' + arg + '\u2019: No such file or directory', 'is-warn');
        break;
      case 'cat':
        if (arg === 'about.txt') {
          ['Kwok Wai Taifa (Chuyong) \u2014 AI engineer, Jaipur.', 'FDE (forward-deployed engineer) Intern at FreighAI, current.', 'Previously AI Developer Intern at Banao Technologies, Jan\u2013Oct 2026.', 'B.Tech CSE (AI & ML), Manipal University Jaipur, 2024\u20132028, CGPA 8.5.', 'Boxer: district gold, state bronze, nationals.', 'Founded the MUJ Martial Arts & Self Defence Club (200+ students).'].forEach(function (l) { p(l); });
        } else if (arg === 'resume.pdf') {
          p('binary file \u2014 opening viewer\u2026', 'is-dim'); await sleepT(500);
          var d = el('div'); var a = el('a', null, '[ click to open resume.pdf \u2197 ]'); a.href = 'resume.pdf'; a.target = '_blank'; a.rel = 'noopener'; d.appendChild(a); tOut.appendChild(d); tOut.scrollTop = tOut.scrollHeight;
        } else if (/^projects\//.test(arg)) {
          i = findProject(arg);
          if (i < 0) p('cat: ' + arg + ': No such file or directory', 'is-warn'); else PROJECTS[i].facts.forEach(function (l) { p(l); });
        } else if (!arg) p('usage: cat <file>', 'is-warn');
        else p('cat: ' + arg + ': No such file or directory', 'is-warn');
        break;
      case 'open':
        i = findProject(arg);
        if (!arg) p('usage: open <project>  (try ls projects)', 'is-warn');
        else if (i < 0) p('open: no such project: ' + arg, 'is-warn');
        else { p('opening ' + PROJECTS[i].name + '\u2026', 'is-sig'); setTimeout(function () { TERM.close(true); A.project(i); }, reduced ? 0 : 350); }
        break;
      case 'goto':
        var sct = findSection(arg);
        if (!arg) p('usage: goto <section>  (try ls)', 'is-warn');
        else if (!sct) p('goto: no such section: ' + arg, 'is-warn');
        else { p('\u2192 ' + sct.id, 'is-sig'); setTimeout(function () { TERM.close(true); A.goto(sct.id); }, reduced ? 0 : 300); }
        break;
      case 'ping':
        if (arg.toLowerCase() !== 'kwok') { p('ping: unknown host ' + (arg || ''), 'is-warn'); break; }
        p('PING kwok (jaipur) 56 data bytes');
        var tot = 0;
        for (i = 1; i <= 4; i++) { await sleepT(380); if (TERM.cancel) return; var ms = (8 + Math.random() * 9).toFixed(1); tot += +ms; p('64 bytes from kwok: icmp_seq=' + i + ' ttl=64 time=' + ms + ' ms'); }
        await sleepT(250);
        p('--- kwok ping statistics ---', 'is-dim'); p('4 packets transmitted, 4 received, 0% packet loss, avg ' + (tot / 4).toFixed(1) + ' ms', 'is-dim');
        p('reply from kwok: let\u2019s talk \u2192 ' + getEmail(), 'is-sig');
        break;
      case 'history': TERM.hist.forEach(function (h, k) { p(String(k + 1).padStart(3) + '  ' + h); }); break;
      case 'clear': tOut.innerHTML = ''; break;
      case 'date': p(new Date().toString()); break;
      case 'uptime': p('up ' + uptime() + ', 1 user, load average: 0.00, 0.00, 0.00'); break;
      case 'sudo':
        if (/^hire\s+kwok$/i.test(arg)) { p('[sudo] authenticating\u2026 ok', 'is-sig'); setTimeout(function () { TERM.close(true); A.sudoHire(); }, reduced ? 0 : 400); }
        else if (!arg) p('usage: sudo <command>', 'is-warn');
        else { p('guest is not in the sudoers file. This incident will be reported.', 'is-warn'); p('(to nobody. relax.)', 'is-dim'); }
        break;
      case 'git':
        if (args[0] !== 'log') { p('usage: git log', 'is-warn'); break; }
        tPre(['commit freighai (HEAD -> main)', 'Date:   now', '    Forward-deployed engineer intern at FreighAI', '', 'commit banao', 'Date:   Jan\u2013Oct 2026', '    AI Developer Intern, Banao Technologies', '    AXON \u00B7 NERVE: owned data pipelines, ingestion, event router (-35% latency)', '', 'commit muj', 'Date:   2024', '    B.Tech CSE (AI & ML), Manipal University Jaipur, begins'].join('\n'));
        break;
      case 'neofetch': neofetch(); break;
      case 'matrix': p('wake up, kwok\u2026 entering Konami mode \u2014 red alert engaged.', 'is-sig'); redAlert(); break;
      case 'red':
        if (args[0] === 'alert') { p('red alert \u2014 all agents to battle stations.', 'is-sig'); redAlert(); } else p('command not found: red. try \u2018help\u2019', 'is-warn');
        break;
      case 'exit': p('logout', 'is-dim'); TERM.close(); break;
      case 'hack':
        p('initiating breach of mainframe\u2026', 'is-warn');
        var steps = ['scanning ports', 'bypassing firewall', 'cracking hash', 'exfiltrating nothing'];
        for (var s = 0; s < steps.length; s++) {
          var row = p(''), n;
          for (n = 0; n <= 10; n++) { if (TERM.cancel) return; row.textContent = (steps[s] + '                      ').slice(0, 22) + '[' + '#'.repeat(n) + '-'.repeat(10 - n) + '] ' + n * 10 + '%'; await sleepT(70); }
        }
        await sleepT(300); p('just kidding \u2014 I build guardrails, not exploits.', 'is-sig');
        break;
      case 'coffee': tPre(ART_CUP, 'is-sig'); p('brewing\u2026 done. ship something.'); break;
      case 'boxing': tPre(ART_GLOVE, 'is-sig'); p('jab. cross. deploy.', 'is-sig'); break;
      default: p('command not found: ' + cmd + '. try \u2018help\u2019', 'is-warn');
    }
  }
  TERM.open = function () {
    tBuild(); if (TERM.isOpen) return;
    if (P.open) pClose(true);
    openLayer(tLayer); TERM.isOpen = true;
    TERM.root.classList.add('is-open');
    tIn.focus({ preventScroll: true });
  };
  TERM.close = function (noRestore) {
    if (!TERM.isOpen) return; TERM.isOpen = false; TERM.cancel = true;
    TERM.root.classList.remove('is-open'); closeLayer(tLayer, noRestore);
  };

  /* ---------------- hint chip + mobile menu item ---------------- */
  function inject() {
    var nav = $('.hud__read');
    if (nav && !$('.kp-hint')) {
      var mac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '');
      var b = el('button', 'kp-hint', mac ? '\u2318K' : 'CTRL K'); b.type = 'button'; b.setAttribute('aria-label', (mac ? '\u2318K' : 'CTRL K') + ', open command palette'); b.setAttribute('data-cursor', 'COMMANDS');
      b.addEventListener('click', pOpen);
      nav.appendChild(b);
    }
    var ol = $('#menu .menu__list');
    if (ol && !$('.kp-menu-item')) {
      var li = el('li'); var a = el('a', 'kp-menu-item'); a.href = '#'; a.setAttribute('role', 'button');
      a.appendChild(el('span', 'idx', '\u2318')); a.appendChild(doc.createTextNode('Commands'));
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var mb = $('#menuBtn'); if (mb && mb.getAttribute('aria-expanded') === 'true') mb.click();
        setTimeout(pOpen, 350);
      });
      li.appendChild(a); ol.appendChild(li);
    }
  }

  /* ---------------- global keys ---------------- */
  var konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], kpos = 0, typed = '';
  doc.addEventListener('keydown', function (e) {
    var t = e.target, key = e.key || '';
    var inPanelInput = t && t.closest && t.closest('#panel') && isTyping(t);
    if ((e.ctrlKey || e.metaKey) && !e.altKey && key.toLowerCase() === 'k') {
      if (inPanelInput) return;
      e.preventDefault(); if (P.open) pClose(); else pOpen(); return;
    }
    if (active || isTyping(t) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (key === '/') { e.preventDefault(); pOpen(); return; }
    if (key === '`' || key === '~') { e.preventDefault(); TERM.isOpen ? TERM.close() : TERM.open(); return; }
    var k = key.length === 1 ? key.toLowerCase() : key;
    if (k === konami[kpos]) { kpos++; if (kpos === konami.length) { kpos = 0; redAlert(); } } else kpos = k === konami[0] ? 1 : 0;
    if (key.length === 1) { typed = (typed + key.toLowerCase()).slice(-3); if (typed === 'jab') { typed = ''; jab(); } }
  });

  function init() { raBuild(); inject(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();

  window.KWTPalette = { open: pOpen, close: pClose, terminal: function () { TERM.open(); }, commands: CMDS, redAlert: redAlert, jab: jab };
})();
