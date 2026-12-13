/* ==========================================================================
   HOMAGE — an agent writes a component, builds it, and the code turns into
   the live UI. Three scripted episodes. Namespace: .hm-
   Plain ES2020, no network. One rAF loop, paused when off-screen / hidden.
   ========================================================================== */
(function () {
  'use strict';

  const host = document.getElementById('homage');
  if (!host) return;
  const section = host.closest('section') || host;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- tiny helpers ---------- */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const pad2 = (n) => (n < 10 ? '0' : '') + n;
  const mmss = (ms) => { const s = Math.floor(ms / 1000); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const rootCS = getComputedStyle(document.documentElement);
  const cv = (n, d) => (rootCS.getPropertyValue(n).trim() || d);
  const COL = [cv('--signal', '#ff4f1a'), cv('--bone', '#e9e5da'), cv('--dim', '#8b8779'), cv('--faint', '#4a4840')];
  const isNarrow = () => window.innerWidth < 700;

  /* ==========================================================================
     EPISODES — the code that gets typed matches the UI that gets rendered
     ========================================================================== */
  const EPISODES = [
    {
      key: 'tel', title: 'Telemetry card', file: 'components/Telemetry.tsx', branch: 'agent/telemetry',
      read: 'lib/feed.ts', tests: 4, ctx0: 24100, build: '412 ms',
      code: [
        'import { useFeed } from "./feed";',
        'import { Spark } from "./Spark";',
        '',
        'export function Telemetry() {',
        '  const t = useFeed("sim-01", 48);',
        '',
        '  return (',
        '    <Card title="TELEMETRY · LIVE">',
        '      <Stat label="ALT" v={t.alt} />',
        '      <Stat label="SPD" v={t.spd} />',
        '      <Stat label="HDG" v={t.hdg} />',
        '      <Spark data={t.series} />',
        '      <Badge ok={t.nominal}>',
        '        NOMINAL',
        '      </Badge>',
        '    </Card>',
        '  );',
        '}'
      ]
    },
    {
      key: 'pal', title: 'Command palette', file: 'components/Palette.tsx', branch: 'agent/palette',
      read: 'lib/commands.ts', tests: 5, ctx0: 31400, build: '388 ms',
      code: [
        'import { search } from "./search";',
        '',
        'export function Palette() {',
        '  const [q, setQ] = useState("");',
        '  const hits = search(CMDS, q);',
        '',
        '  return (',
        '    <Dialog open>',
        '      <Input',
        '        placeholder="Type a command…"',
        '        onChange={e => setQ(e.target.value)}',
        '      />',
        '      <List items={hits} limit={5} />',
        '      <Hint>↑↓ navigate  ⏎ run</Hint>',
        '    </Dialog>',
        '  );',
        '}'
      ]
    },
    {
      key: 'gra', title: 'Agent pipeline', file: 'components/Pipeline.tsx', branch: 'agent/pipeline',
      read: 'lib/graph.ts', tests: 6, ctx0: 38200, build: '451 ms',
      code: [
        'import { Graph } from "./Graph";',
        '',
        'const nodes = [',
        '  "plan", "css", "js",',
        '  "tests", "verify", "commit",',
        '];',
        '',
        'const edges = [',
        '  ["plan", "css"], ["plan", "js"],',
        '  ["plan", "tests"],',
        '  ["css", "verify"], ["js", "verify"],',
        '  ["tests", "verify"],',
        '  ["verify", "commit"],',
        '];',
        '',
        'export const Pipeline = () => (',
        '  <Graph nodes={nodes} edges={edges}',
        '         animated />',
        ');'
      ]
    }
  ];

  /* ---------- syntax colouring (site palette only) ---------- */
  const RX = /(\/\/.*$)|("[^"]*")|(\b(?:import|export|from|function|const|return|useState)\b)|(<\/?[A-Z][A-Za-z]*|<\/?[a-z]+)|(\b\d+\b)|([A-Za-z_]\w*(?=\())|([{}()[\];,<>=\/.:])/g;
  const CLS = ['c', 's', 'k', 't', 'n', 'f', 'p'];
  const COLIDX = { k: 0, n: 0, s: 1, t: 1, f: 1, d: 2, c: 3, p: 3 };
  function tokenize(line) {
    const out = []; let last = 0, m; RX.lastIndex = 0;
    while ((m = RX.exec(line))) {
      if (m.index > last) out.push({ t: line.slice(last, m.index), c: 'd' });
      let c = 'd'; for (let i = 0; i < 7; i++) if (m[i + 1] != null) { c = CLS[i]; break; }
      out.push({ t: m[0], c }); last = m.index + m[0].length;
      if (m[0].length === 0) RX.lastIndex++;
    }
    if (last < line.length) out.push({ t: line.slice(last), c: 'd' });
    return out;
  }

  /* ==========================================================================
     DOM
     ========================================================================== */
  host.innerHTML =
    '<h2 class="h-xl hm-h" aria-label="Built with agents.">' +
      '<span class="line"><span>Built with</span></span>' +
      '<span class="line"><span class="out">Agents<i class="sig">.</i></span></span>' +
    '</h2>' +
    '<div class="hm-stagewrap">' +
    '<div class="hm-stage" data-ph="type" role="group" aria-label="Animated replay: an agent writes a component, then it renders as a live interface">' +
      '<div class="hm-bar">' +
        '<span class="hm-dot"></span><span class="hm-sess">agent://session-0x2a · autonomous</span>' +
        '<span class="hm-chips">' +
          '<i data-c="read">read_file<b>0</b></i><i data-c="edit">edit<b>0</b></i><i data-c="test">run tests<b>0</b></i><i data-c="build">build<b>0</b></i>' +
        '</span>' +
      '</div>' +
      '<div class="hm-tabs"><span class="hm-tab"><i class="hm-unsaved"></i><b class="hm-file"></b></span><span class="hm-status"></span></div>' +
      '<div class="hm-view">' +
        '<div class="hm-main">' +
          '<div class="hm-code"><div class="hm-lines"></div></div>' +
          '<div class="hm-sweep"></div>' +
          '<div class="hm-ui"></div>' +
          '<canvas class="hm-fx"></canvas>' +
          '<div class="hm-flash"><b>⏎ BUILD OK</b><span></span></div>' +
          '<div class="hm-hintlive">LIVE · try it</div>' +
        '</div>' +
        '<aside class="hm-log" aria-hidden="true"><div class="hm-log__h">AGENT LOG</div><ol class="hm-log__l"></ol></aside>' +
        '<div class="hm-wipe"></div>' +
      '</div>' +
      '<div class="hm-sb">' +
        '<span class="hm-sb__i"><i>⎇</i> <b class="hm-br"></b></span>' +
        '<span class="hm-sb__i hm-sb__pos">Ln <b class="hm-rln">1</b> Col <b class="hm-rcol">1</b></span>' +
        '<span class="hm-sb__i">TESTS <b class="hm-tst">—</b></span>' +
        '<span class="hm-sb__sp"></span>' +
        '<span class="hm-sb__i">TOKENS <b class="hm-tok">0</b></span>' +
        '<span class="hm-sb__i">TOK/S <b class="hm-tps">0</b></span>' +
        '<span class="hm-sb__i hm-sb__ctx">CTX <span class="hm-cbar"><i></i></span> <b class="hm-ctx">0k</b>/200k</span>' +
        '<span class="hm-sb__i hm-sb__t">T+ <b class="hm-el">00:00</b></span>' +
      '</div>' +
      '<span class="hm-cn hm-cn--tl"></span><span class="hm-cn hm-cn--tr"></span><span class="hm-cn hm-cn--bl"></span><span class="hm-cn hm-cn--br"></span>' +
    '</div>' +
    '</div>' +
    '<div class="hm-ctl">' +
      '<button type="button" class="hm-btn hm-btn--p" data-a="next">▶ Next episode</button>' +
      '<button type="button" class="hm-btn" data-a="pause" aria-pressed="false">⏸ Pause</button>' +
      '<button type="button" class="hm-btn" data-a="speed" aria-pressed="false">Speed <b>1×</b></button>' +
      '<span class="hm-ep"><b class="hm-ep__n">EP 01/03</b><span class="hm-ep__t"></span></span>' +
      '<span class="hm-ctl__hint">Click the stage to fast-forward</span>' +
    '</div>';

  const $ = (s, r) => (r || host).querySelector(s);
  const stage = $('.hm-stage'), main = $('.hm-main'), linesBox = $('.hm-lines'), codeBox = $('.hm-code');
  const sweep = $('.hm-sweep'), uiBox = $('.hm-ui'), fx = $('.hm-fx'), flash = $('.hm-flash');
  const flashSub = $('.hm-flash span'), logList = $('.hm-log__l'), statusEl = $('.hm-status');
  const fileEl = $('.hm-file'), unsaved = $('.hm-unsaved'), headEl = $('.hm-h');
  const H = {
    ln: $('.hm-rln'), col: $('.hm-rcol'), tst: $('.hm-tst'), tok: $('.hm-tok'), tps: $('.hm-tps'),
    ctx: $('.hm-ctx'), cbar: $('.hm-cbar i'), el: $('.hm-el'), br: $('.hm-br'),
    epn: $('.hm-ep__n'), ept: $('.hm-ep__t')
  };
  const chips = {}; host.querySelectorAll('.hm-chips i').forEach((i) => { chips[i.dataset.c] = { e: i, b: i.querySelector('b'), n: 0 }; });
  const btnNext = $('[data-a="next"]'), btnPause = $('[data-a="pause"]'), btnSpeed = $('[data-a="speed"]');

  /* heading reveal (main.js only handles elements present at load) */
  if (headEl) {
    if (reduced || !('IntersectionObserver' in window)) headEl.classList.add('is-in');
    else {
      const hio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { headEl.classList.add('is-in'); hio.disconnect(); } }), { rootMargin: '0px 0px -10% 0px' });
      hio.observe(headEl);
    }
  }

  /* ==========================================================================
     LIVE UIs — real DOM, interactive
     ========================================================================== */
  function rw(base, n, step) { const a = []; let v = base; for (let i = 0; i < n; i++) { v += (Math.random() - .5) * step * 2; a.push(v); } return a; }

  function uiTel() {
    const root = el('div', 'hm-p hm-p--tel');
    root.setAttribute('data-t', 'box');
    root.innerHTML =
      '<header><span data-t="text">TELEMETRY · LIVE</span><span class="hm-live"><i></i><span data-t="text">SIM-01</span></span></header>' +
      '<div class="hm-tiles">' +
        ['ALT', 'SPD', 'HDG'].map((k, i) => '<button type="button" class="hm-tile' + (i === 0 ? ' on' : '') + '" data-t="box" data-i="' + i + '"><span class="k" data-t="text">' + k + '</span><b class="v" data-t="text">0</b><span class="u">' + ['ft', 'kt', '°'][i] + '</span></button>').join('') +
      '</div>' +
      '<svg class="hm-spark" viewBox="0 0 600 110" preserveAspectRatio="none" aria-hidden="true"><path class="a"/><path class="l" data-t="path"/></svg>' +
      '<footer><button type="button" class="hm-badge" data-t="box"><i></i><span data-t="text">NOMINAL</span></button><span class="hm-sel">series ▸ <b>ALT</b></span></footer>';
    const N = 48, W = 600, Hh = 110;
    const bases = [12480, 248, 87], steps = [38, .9, 1.4];
    const S = bases.map((b, i) => rw(b, N, steps[i]));
    const vEls = root.querySelectorAll('.v'), tiles = root.querySelectorAll('.hm-tile');
    const pl = root.querySelector('.l'), pa = root.querySelector('.a'), sel = root.querySelector('.hm-sel b');
    const badge = root.querySelector('.hm-badge'), badgeT = badge.querySelector('span');
    let cur = 0, lastT = 0, caution = false;
    const showV = (i, v) => { vEls[i].textContent = i === 2 ? pad2(0) + String(Math.round((v % 360 + 360) % 360)).padStart(3, '0').slice(-3) : fmt(v); if (i === 2) vEls[i].textContent = String(Math.round((v % 360 + 360) % 360)).padStart(3, '0'); };
    function draw() {
      const a = S[cur]; let mn = Infinity, mx = -Infinity;
      for (let i = 0; i < a.length; i++) { if (a[i] < mn) mn = a[i]; if (a[i] > mx) mx = a[i]; }
      const rg = (mx - mn) || 1; let d = '';
      for (let i = 0; i < a.length; i++) d += (i ? 'L' : 'M') + (i * W / (N - 1)).toFixed(1) + ' ' + (Hh - 8 - (a[i] - mn) / rg * (Hh - 16)).toFixed(1);
      pl.setAttribute('d', d); pa.setAttribute('d', d + 'L' + W + ' ' + Hh + 'L0 ' + Hh + 'Z');
    }
    function all() { for (let i = 0; i < 3; i++) showV(i, S[i][N - 1]); draw(); }
    tiles.forEach((t) => t.addEventListener('click', () => { cur = +t.dataset.i; tiles.forEach((x) => x.classList.toggle('on', x === t)); sel.textContent = ['ALT', 'SPD', 'HDG'][cur]; draw(); root.classList.remove('pulse'); void root.offsetWidth; root.classList.add('pulse'); }));
    badge.addEventListener('click', () => { caution = !caution; badge.classList.toggle('warn', caution); badgeT.textContent = caution ? 'CAUTION' : 'NOMINAL'; });
    all();
    return {
      key: 'tel', root,
      start() { lastT = 0; }, stop() {},
      tick(now) { if (now - lastT < 130) return; lastT = now; for (let i = 0; i < 3; i++) { const a = S[i]; a.shift(); const l = a[a.length - 1]; a.push(l + (Math.random() - .5) * steps[i] * 2 + (bases[i] - l) * .05); } all(); },
      touch() {}
    };
  }

  function uiPal() {
    const CMDS = ['Open section: Work', 'Run: deploy --staging', 'Spawn sub-agent: tests', 'Jump: Contact', 'Copy: resume link', 'Run: npm test', 'Open section: Skills'];
    const root = el('div', 'hm-p hm-p--pal');
    root.setAttribute('data-t', 'box');
    root.innerHTML =
      '<div class="hm-pin" data-t="box"><span class="pr" data-t="text">›</span><input type="text" placeholder="Type a command…" maxlength="24" autocomplete="off" spellcheck="false" aria-label="Command palette"></div>' +
      '<ul class="hm-pres"></ul>' +
      '<div class="hm-phint" data-t="text">↑↓ navigate  ⏎ run</div>';
    const inp = root.querySelector('input'), ul = root.querySelector('.hm-pres'), hint = root.querySelector('.hm-phint');
    let hits = [], selI = 0, interacted = false, t0 = 0, hintT = 0;
    function render() {
      const q = inp.value.trim().toLowerCase();
      hits = CMDS.filter((c) => !q || c.toLowerCase().indexOf(q) >= 0).slice(0, 5);
      selI = clamp(selI, 0, Math.max(0, hits.length - 1));
      ul.innerHTML = hits.length ? hits.map((c, i) => '<li class="' + (i === selI ? 'on' : '') + '" data-i="' + i + '"><span data-t="text">' + c + '</span><kbd>⏎</kbd></li>').join('') : '<li class="none"><span>No match. Ask the agent ▸</span></li>';
    }
    function run(i) {
      const li = ul.children[i]; if (!li || li.classList.contains('none')) return;
      li.classList.add('ran'); li.querySelector('kbd').textContent = '✓';
      hint.textContent = 'ran ▸ ' + hits[i]; hintT = performance.now();
    }
    inp.addEventListener('input', () => { interacted = true; selI = 0; render(); });
    inp.addEventListener('focus', () => { interacted = true; });
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation(); interacted = true;
      if (e.key === 'ArrowDown') { selI = Math.min(hits.length - 1, selI + 1); render(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { selI = Math.max(0, selI - 1); render(); e.preventDefault(); }
      else if (e.key === 'Enter') { run(selI); }
    });
    ul.addEventListener('pointermove', (e) => { const li = e.target.closest('li'); if (li && li.dataset.i != null && +li.dataset.i !== selI) { selI = +li.dataset.i; Array.prototype.forEach.call(ul.children, (c, i) => c.classList.toggle('on', i === selI)); } });
    ul.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li && li.dataset.i != null) { interacted = true; selI = +li.dataset.i; run(selI); } });
    render();
    return {
      key: 'pal', root,
      start(now) { interacted = false; t0 = now || performance.now(); inp.value = ''; selI = 0; render(); hint.textContent = '↑↓ navigate  ⏎ run'; },
      stop() { inp.blur(); },
      tick(now) {
        if (hintT && now - hintT > 1600) { hintT = 0; hint.textContent = '↑↓ navigate  ⏎ run'; }
        if (interacted || reduced) return;
        const e = now - t0, word = 'deploy';
        let n = e < 700 ? 0 : Math.min(word.length, Math.floor((e - 700) / 240));
        if (e > 4600) n = 0;
        const tgt = word.slice(0, n);
        if (inp.value !== tgt) { inp.value = tgt; selI = 0; render(); }
        if (e > 3200 && e < 3260) run(0);
      },
      touch() { interacted = true; }
    };
  }

  function uiGra() {
    const NS = 'http://www.w3.org/2000/svg';
    const root = el('div', 'hm-p hm-p--gra');
    const NODES = { plan: [64, 150], css: [250, 56], js: [250, 150], tests: [250, 244], verify: [430, 150], commit: [570, 150] };
    const EDGES = [['plan', 'css'], ['plan', 'js'], ['plan', 'tests'], ['css', 'verify'], ['js', 'verify'], ['tests', 'verify'], ['verify', 'commit']];
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 640 300'); svg.setAttribute('class', 'hm-graph'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Agent pipeline: plan, three sub-agents, verify, commit');
    const mk = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const eEls = EDGES.map(([a, b]) => {
      const x1 = NODES[a][0] + 46, y1 = NODES[a][1], x2 = NODES[b][0] - 46, y2 = NODES[b][1], dx = (x2 - x1) / 2;
      const p = mk('path', { d: 'M' + x1 + ' ' + y1 + 'C' + (x1 + dx) + ' ' + y1 + ' ' + (x2 - dx) + ' ' + y2 + ' ' + x2 + ' ' + y2, class: 'hm-edge', 'data-t': 'path' });
      svg.appendChild(p); return p;
    });
    const gEls = {};
    Object.keys(NODES).forEach((k) => {
      const g = mk('g', { class: 'hm-gn', tabindex: '0', role: 'button', 'aria-label': 'Run ' + k });
      g.appendChild(mk('rect', { x: NODES[k][0] - 46, y: NODES[k][1] - 19, width: 92, height: 38, 'data-t': 'box' }));
      const t = mk('text', { x: NODES[k][0], y: NODES[k][1] + 4, 'text-anchor': 'middle', 'data-t': 'text' }); t.textContent = k.toUpperCase();
      g.appendChild(t); svg.appendChild(g); gEls[k] = { g, hit: 0 };
    });
    root.appendChild(svg);
    const cap = el('div', 'hm-gcap', '<span data-t="text">PIPELINE ▸ <b>idle</b></span>'); root.appendChild(cap);
    const capB = cap.querySelector('b');
    let pulses = [], arrivals = 0, idleAt = 0, running = false;
    const lens = eEls.map((p) => p.getTotalLength());
    function fire(from, now) {
      EDGES.forEach((e, i) => { if (e[0] === from) pulses.push({ i, t: 0, dur: 650 + Math.random() * 200, r: mk('rect', { class: 'hm-pulse', width: 7, height: 7, x: -3.5, y: -3.5 }), to: e[1] }); });
      pulses.forEach((p) => { if (!p.r.parentNode) svg.appendChild(p.r); });
      gEls[from].hit = now; capB.textContent = from;
      if (from === 'plan') arrivals = 0;
    }
    function arrive(p, now) {
      gEls[p.to].hit = now;
      if (p.to === 'verify') { arrivals++; if (arrivals >= 3) { arrivals = 0; fire('verify', now); } }
      if (p.to === 'commit') { capB.textContent = 'shipped'; idleAt = now; }
    }
    Object.keys(gEls).forEach((k) => {
      const g = gEls[k].g;
      const go = () => fire(k, performance.now());
      g.addEventListener('click', go);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      g.addEventListener('pointerenter', () => { EDGES.forEach((e, i) => eEls[i].classList.toggle('on', e[0] === k || e[1] === k)); });
      g.addEventListener('pointerleave', () => eEls.forEach((p) => p.classList.remove('on')));
    });
    let lastNow = 0;
    return {
      key: 'gra', root,
      start(now) { running = true; idleAt = (now || performance.now()) - 800; lastNow = 0; },
      stop() { running = false; pulses.forEach((p) => p.r.remove()); pulses = []; },
      tick(now) {
        const dt = lastNow ? now - lastNow : 16; lastNow = now;
        for (let k = pulses.length - 1; k >= 0; k--) {
          const p = pulses[k]; p.t += dt;
          const u = clamp(p.t / p.dur, 0, 1), pt = eEls[p.i].getPointAtLength(ease(u) * lens[p.i]);
          p.r.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
          if (u >= 1) { p.r.remove(); pulses.splice(k, 1); arrive(p, now); }
        }
        if (!reduced && !pulses.length && now - idleAt > 1500 && running) { idleAt = now + 99999; fire('plan', now); setTimeout(() => { idleAt = 0; }, 0); }
        Object.keys(gEls).forEach((k) => { const on = gEls[k].hit && now - gEls[k].hit < 450; gEls[k].g.classList.toggle('hit', !!on); });
      },
      touch() { idleAt = performance.now() + 2500; }
    };
  }

  const UIS = [uiTel(), uiPal(), uiGra()];
  UIS.forEach((u) => { u.root.classList.add('hm-uiwrap'); u.root.style.display = 'none'; uiBox.appendChild(u.root); });

  /* ==========================================================================
     EDITOR — typing state
     ========================================================================== */
  const ED = { lines: [], total: 0, rendered: 0, caret: el('span', 'hm-caret'), probe: null };
  function loadCode(ep) {
    linesBox.textContent = '';
    ED.lines = []; let g = 0;
    ep.code.forEach((txt, i) => {
      const toks = tokenize(txt); let off = 0;
      toks.forEach((t) => { t.g = g + off; off += t.t.length; t.shown = -1; });
      ED.lines.push({ txt, toks, start: g, len: txt.length, el: null });
      g += txt.length + 1;
    });
    ED.total = g; ED.rendered = 0;
  }
  function ensureLine(i) {
    const L = ED.lines[i]; if (L.el) return;
    const d = el('div', 'hm-ln'), n = el('span', 'hm-n', String(i + 1)), t = el('span', 'hm-t');
    L.toks.forEach((tk) => { const s = el('span', 'c-' + tk.c); tk.el = s; t.appendChild(s); });
    d.appendChild(n); d.appendChild(t); linesBox.appendChild(d); L.el = d; L.tEl = t;
  }
  function lineOf(idx) { let lo = 0; for (let i = 0; i < ED.lines.length; i++) { if (ED.lines[i].start <= idx) lo = i; else break; } return lo; }
  let onNewLine = null;
  function renderTo(idx) {
    idx = clamp(idx, 0, ED.total);
    const a = lineOf(ED.rendered), b = lineOf(idx);
    for (let i = a; i <= b; i++) {
      ensureLine(i); const L = ED.lines[i];
      for (let k = 0; k < L.toks.length; k++) {
        const tk = L.toks[k], n = clamp(idx - tk.g, 0, tk.t.length);
        if (tk.shown !== n) { tk.el.textContent = tk.t.slice(0, n); tk.shown = n; }
      }
      if (i > a - 0 && onNewLine && ED.rendered < L.start) onNewLine(i);
    }
    const bl = ED.lines[b]; if (bl && bl.tEl) { bl.tEl.appendChild(ED.caret); }
    ED.rendered = idx;
    H.ln.textContent = b + 1; H.col.textContent = clamp(idx - ED.lines[b].start, 0, 999) + 1;
  }

  /* ==========================================================================
     HUD / chips / log
     ========================================================================== */
  const HUD = { tokens: 0, ctx: 0, tps: 0, el: 0, shown: {} };
  function setTxt(k, node, v) { if (HUD.shown[k] !== v) { HUD.shown[k] = v; node.textContent = v; } }
  function hudDraw() {
    setTxt('tok', H.tok, fmt(HUD.tokens));
    setTxt('tps', H.tps, String(Math.round(HUD.tps)));
    setTxt('ctx', H.ctx, (HUD.ctx / 1000).toFixed(1) + 'k');
    setTxt('el', H.el, mmss(HUD.el));
    const w = (HUD.ctx / 200000).toFixed(4);
    if (HUD.shown.w !== w) { HUD.shown.w = w; H.cbar.style.transform = 'scaleX(' + w + ')'; }
  }
  function addTokens(n, model) { HUD.tokens += model ? n : 0; HUD.ctx += n; HUD._acc = (HUD._acc || 0) + (model ? n : 0); }
  function chip(k, n) {
    const c = chips[k]; if (!c) return;
    c.n += (n == null ? 1 : n); c.b.textContent = c.n;
    c.e.classList.remove('fire'); void c.e.offsetWidth; c.e.classList.add('fire');
  }
  function resetChips() { for (const k in chips) { chips[k].n = 0; chips[k].b.textContent = '0'; chips[k].e.classList.remove('fire'); } }
  function logEv(txt, cls) {
    const li = el('li', cls || '', '<i>' + mmss(HUD.el) + '</i><span></span>');
    li.lastChild.textContent = txt; logList.appendChild(li);
    while (logList.children.length > 14) logList.removeChild(logList.firstChild);
    requestAnimationFrame(() => li.classList.add('in'));
    if (reduced) li.classList.add('in');
  }
  function status(txt, caret) { statusEl.innerHTML = '<span>agent</span> ▸ <b></b>' + (caret ? '<i class="hm-scar"></i>' : ''); statusEl.querySelector('b').textContent = txt; }

  /* ==========================================================================
     PARTICLES — code characters become the interface
     ========================================================================== */
  const P = { n: 0, sx: null, sy: null, tx: null, ty: null, dl: null, ox: null, oy: null, ch: null, co: null, w: 0, h: 0, dpr: 1, g: null, active: false };
  function sizeFx() {
    const r = main.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2);
    P.w = Math.round(r.width); P.h = Math.round(r.height); P.dpr = dpr;
    fx.width = P.w * dpr; fx.height = P.h * dpr; P.g = fx.getContext('2d'); P.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function measureCw() {
    const pr = el('span', 'hm-probe', '0000000000000000000000000000000000000000'); const t = ED.lines[0] && ED.lines[0].tEl;
    (t || linesBox).appendChild(pr); const w = pr.getBoundingClientRect().width / 40; pr.remove(); return w;
  }
  function buildParticles(ui) {
    const m = main.getBoundingClientRect(); sizeFx();
    // sources: every typed glyph
    const first = ED.lines[0]; if (!first || !first.el) return false;
    const cw = measureCw(), tr = first.tEl.getBoundingClientRect();
    const lh = first.el.getBoundingClientRect().height || 22;
    const x0 = tr.left - m.left, y0 = first.el.getBoundingClientRect().top - m.top + lh / 2;
    const src = [];
    ED.lines.forEach((L, i) => {
      let col = 0;
      L.toks.forEach((tk) => {
        for (let k = 0; k < tk.t.length; k++, col++) {
          const c = tk.t[k]; if (c === ' ') continue;
          src.push({ x: x0 + (col + .5) * cw, y: y0 + i * lh, c: c, k: COLIDX[tk.c] });
        }
      });
    });
    // targets: the rendered interface
    const tgt = []; const step = isNarrow() ? 8 : 6;
    ui.root.querySelectorAll('[data-t]').forEach((n) => {
      const kind = n.getAttribute('data-t');
      if (kind === 'path') {
        const len = n.getTotalLength(), ctm = n.getScreenCTM(), svg = n.ownerSVGElement;
        if (!ctm || !svg) return;
        for (let d = 0; d <= len; d += step * .9) {
          const pt = svg.createSVGPoint(); const q = n.getPointAtLength(d); pt.x = q.x; pt.y = q.y;
          const s = pt.matrixTransform(ctm); tgt.push({ x: s.x - m.left, y: s.y - m.top });
        }
        return;
      }
      const r = n.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      const x = r.left - m.left, y = r.top - m.top;
      if (kind === 'box') {
        for (let d = 0; d < r.width; d += step) { tgt.push({ x: x + d, y: y }); tgt.push({ x: x + d, y: y + r.height }); }
        for (let d = step; d < r.height - step * .5; d += step) { tgt.push({ x: x, y: y + d }); tgt.push({ x: x + r.width, y: y + d }); }
      } else {
        const rows = r.height > 26 ? 2 : 1;
        for (let rr = 0; rr < rows; rr++) for (let d = 0; d < r.width; d += step * .75) tgt.push({ x: x + d, y: y + r.height * (rows === 1 ? .5 : (rr + 1) / 3) });
      }
    });
    if (!src.length || !tgt.length) return false;
    const key = (a) => a.y + a.x * .35;
    src.sort((a, b) => key(a) - key(b)); tgt.sort((a, b) => key(a) - key(b));
    const cap = isNarrow() ? 650 : 1250, n = Math.min(cap, Math.max(src.length, tgt.length));
    P.n = n;
    P.sx = new Float32Array(n); P.sy = new Float32Array(n); P.tx = new Float32Array(n); P.ty = new Float32Array(n);
    P.dl = new Float32Array(n); P.ox = new Float32Array(n); P.oy = new Float32Array(n); P.ch = new Array(n); P.co = new Uint8Array(n);
    for (let j = 0; j < n; j++) {
      const s = src[Math.floor(j * src.length / n)], t = tgt[Math.floor(j * tgt.length / n)];
      const jx = src.length < n ? (Math.random() - .5) * 8 : 0;
      P.sx[j] = s.x + jx; P.sy[j] = s.y; P.tx[j] = t.x; P.ty[j] = t.y; P.ch[j] = s.c; P.co[j] = s.k;
      P.dl[j] = (j / n) * .38 + Math.random() * .06;
      const dx = t.x - s.x, dy = t.y - s.y, dd = Math.hypot(dx, dy) || 1, sw = (Math.random() - .5) * 150;
      P.ox[j] = -dy / dd * sw; P.oy[j] = dx / dd * sw;
    }
    return true;
  }
  function drawParticles(p) {
    const g = P.g; if (!g) return;
    g.clearRect(0, 0, P.w, P.h);
    if (!P.n) return;
    const fade = 1 - smooth((p - .84) / .16) * 1;
    g.font = '12px "IBM Plex Mono", ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let last = -1;
    for (let j = 0; j < P.n; j++) {
      const lt = clamp((p - P.dl[j]) / .58, 0, 1), e = ease(lt), sw = Math.sin(Math.PI * e);
      const x = lerp(P.sx[j], P.tx[j], e) + P.ox[j] * sw, y = lerp(P.sy[j], P.ty[j], e) + P.oy[j] * sw;
      if (P.co[j] !== last) { last = P.co[j]; g.fillStyle = COL[last]; }
      g.globalAlpha = (lt > 0 && lt < 1 ? .55 + .45 * sw : 1) * fade;
      if (lt > .86) g.fillRect(x - 1, y - 1, 2.2, 2.2); else g.fillText(P.ch[j], x, y);
    }
    g.globalAlpha = 1;
  }
  function clearFx() { if (P.g) P.g.clearRect(0, 0, P.w, P.h); }

  /* ==========================================================================
     PHASE MACHINE
     ========================================================================== */
  const S = { ep: 0, ph: 'type', t: 0, dur: 1, speed: 1, paused: false, started: false, manual: null, cps: 105, sessionT: 0, ui: null, edits: 0, flashed: false, cleared: false };
  const UI_LIVE = 9000;

  function showEp() {
    const ep = EPISODES[S.ep];
    fileEl.textContent = ep.file; H.br.textContent = ep.branch;
    H.epn.textContent = 'EP ' + pad2(S.ep + 1) + '/03'; H.ept.textContent = ep.title;
    stage.dataset.ep = ep.key;
  }
  function enter(name) {
    S.ph = name; S.t = 0; stage.dataset.ph = name;
    const ep = EPISODES[S.ep];
    switch (name) {
      case 'type':
        showEp(); loadCode(ep); resetChips(); logList.textContent = ''; HUD.shown = {};
        codeBox.classList.remove('ghost'); unsaved.classList.add('on'); flash.classList.remove('on'); sweep.style.opacity = 0;
        UIS.forEach((u) => { u.root.style.display = 'none'; });
        uiBox.style.opacity = 0; uiBox.classList.remove('live'); stage.classList.remove('is-live');
        HUD.ctx = ep.ctx0; HUD.el = 0; S.edits = 0; H.tst.textContent = '—'; clearFx();
        S.dur = Math.max(1500, ED.total / S.cps * 1000);
        status('writing ' + ep.file, true);
        chip('read'); logEv('read_file  ' + ep.read); addTokens(3100, false);
        logEv('edit  ' + ep.file + '  (new)');
        onNewLine = (i) => { if (i % 4 === 2) { chip('edit'); S.edits++; if (S.edits % 2 === 1) logEv('edit  ' + ep.file + '  +' + (i * 2 + 2)); } };
        renderTo(0);
        break;
      case 'build':
        renderTo(ED.total); if (ED.caret.parentNode) ED.caret.remove();
        S.dur = 1900; S.flashed = false; S.lastChk = -1;
        status('run build · tsc --noEmit', false); chip('build'); chip('test');
        logEv('run  tsc --noEmit'); sweep.style.opacity = 1;
        addTokens(1200, false); H.tst.textContent = '0/' + ep.tests;
        break;
      case 'fly': {
        sweep.style.opacity = 0; unsaved.classList.remove('on'); flash.classList.remove('on');
        H.tst.textContent = ep.tests + '/' + ep.tests + ' ✓';
        const ui = UIS.filter((u) => u.key === ep.key)[0]; S.ui = ui;
        ui.root.style.display = ''; uiBox.style.opacity = 0; uiBox.classList.add('live');
        codeBox.classList.add('ghost');
        S.fly = buildParticles(ui);
        S.dur = 1900; status('build ok · mounting preview', false); logEv('mount  <' + ep.file.replace(/.*\/|\.tsx/g, '') + '/>'); logEv('✓ ' + ep.tests + ' passed  ·  ' + ep.build, 'ok');
        break;
      }
      case 'live':
        S.dur = UI_LIVE; S.extra = 0; clearFx(); uiBox.style.opacity = 1; stage.classList.add('is-live');
        status('shipped · preview is live, try it', false); logEv('✓ shipped  ' + ep.branch, 'ok');
        if (S.ui) S.ui.start(performance.now());
        break;
      case 'rewind':
        stage.classList.remove('is-live'); if (S.ui) S.ui.stop();
        S.fly = buildParticles(S.ui || UIS[0]); S.dur = 1150;
        status('revert · next task', false); logEv('revert  → next task');
        break;
      case 'clear':
        S.dur = 760; S.cleared = false; codeBox.classList.remove('ghost');
        stage.classList.remove('is-live'); if (S.ui) S.ui.stop();
        void wipe.offsetWidth; wipe.classList.add('go');
        break;
    }
  }
  const wipe = $('.hm-wipe');
  wipe.addEventListener('animationend', () => wipe.classList.remove('go'));

  function phaseUpdate(p, dt, now) {
    const ep = EPISODES[S.ep];
    switch (S.ph) {
      case 'type': {
        const q = clamp(p + Math.sin(p * 46) * .012, 0, 1);
        const before = ED.rendered; renderTo(Math.floor(ED.total * q));
        addTokens((ED.rendered - before) / 3.1, true);
        break;
      }
      case 'build': {
        const sp = clamp(p / .6, 0, 1), n = ED.lines.length;
        sweep.style.transform = 'translateY(' + (sp * codeBox.clientHeight).toFixed(1) + 'px)';
        const k = Math.floor(sp * n);
        if (k !== S.lastChk) { for (let i = Math.max(0, S.lastChk); i < k && i < n; i++) if (ED.lines[i].el) ED.lines[i].el.classList.add('chk'); S.lastChk = k; }
        H.tst.textContent = Math.min(ep.tests, Math.floor(clamp((p - .1) / .5, 0, 1) * ep.tests + .0001)) + '/' + ep.tests;
        if (p > .62 && !S.flashed) { S.flashed = true; flashSub.textContent = ep.build + ' · ' + ep.tests + '/' + ep.tests + ' tests'; flash.classList.add('on'); sweep.style.opacity = 0; }
        break;
      }
      case 'fly': {
        if (S.fly) drawParticles(p); else uiBox.style.opacity = smooth(p);
        if (S.fly) uiBox.style.opacity = smooth((p - .66) / .34).toFixed(3);
        if (p > .15) flash.classList.remove('on');
        break;
      }
      case 'live':
        if (S.ui) S.ui.tick(now);
        break;
      case 'rewind': {
        drawParticles(1 - p); uiBox.style.opacity = (1 - smooth(p / .3)).toFixed(3);
        if (p > .98) { ED.lines.forEach((L) => L.el && L.el.classList.remove('chk')); }
        break;
      }
      case 'clear':
        if (p > .46 && !S.cleared) {
          S.cleared = true; clearFx(); P.n = 0; uiBox.style.opacity = 0; UIS.forEach((u) => { u.root.style.display = 'none'; });
          linesBox.textContent = ''; ED.lines = []; logList.textContent = '';
        }
        break;
    }
  }
  function leave() {
    switch (S.ph) {
      case 'type': enter('build'); break;
      case 'build': enter('fly'); break;
      case 'fly': enter('live'); break;
      case 'live': enter('rewind'); break;
      case 'rewind': enter('clear'); break;
      case 'clear':
        S.ep = S.manual != null ? S.manual : (S.ep + 1) % EPISODES.length; S.manual = null; enter('type'); break;
    }
  }
  function advance(simdt, dt, now) {
    S.t += simdt; HUD.el += simdt;
    let p = clamp(S.t / S.dur, 0, 1);
    phaseUpdate(p, dt, now);
    if (S.t >= S.dur) leave();
  }
  function skip() {
    if (S.ph === 'clear') return;
    S.t = S.dur; phaseUpdate(1, 16, performance.now());
    if (S.ph === 'live') HUD.el += 0; leave();
  }
  function nextEpisode() {
    S.manual = (S.ep + 1) % EPISODES.length;
    if (S.ph === 'live') { enter('rewind'); }
    else if (S.ph === 'fly' || S.ph === 'build' || S.ph === 'type') { enter('clear'); }
    S.paused = false; syncPause();
    if (reduced) { S.ep = S.manual; S.manual = null; staticEpisode(); }
    else if (!raf) kick();
  }

  /* ---------- static (reduced motion) ---------- */
  function staticEpisode() {
    const ep = EPISODES[S.ep]; showEp(); loadCode(ep); resetChips(); logList.textContent = '';
    renderTo(ED.total); if (ED.caret.parentNode) ED.caret.remove();
    ED.lines.forEach((L) => L.el && L.el.classList.add('chk'));
    codeBox.classList.add('ghost'); unsaved.classList.remove('on');
    UIS.forEach((u) => { u.root.style.display = u.key === ep.key ? '' : 'none'; if (u.key === ep.key) S.ui = u; });
    uiBox.style.opacity = 1; uiBox.classList.add('live'); stage.classList.add('is-live'); stage.dataset.ph = 'live';
    HUD.ctx = ep.ctx0 + 7600; HUD.tokens = 1480; HUD.tps = 0; HUD.el = 17000; HUD.shown = {}; hudDraw();
    H.tst.textContent = ep.tests + '/' + ep.tests + ' ✓'; status('shipped · preview is live, try it', false);
    chip('read'); chip('edit', 5); chip('test'); chip('build');
    logEv('read_file  ' + ep.read); logEv('edit  ' + ep.file); logEv('✓ ' + ep.tests + ' passed  ·  ' + ep.build, 'ok'); logEv('✓ shipped  ' + ep.branch, 'ok');
  }

  /* ==========================================================================
     TOKEN RAIN (very subtle)
     ========================================================================== */
  const rain = (function () {
    const c = el('canvas', 'hm-rain'); c.setAttribute('aria-hidden', 'true'); section.insertBefore(c, section.firstChild);
    const g = c.getContext('2d'); let w = 0, h = 0, cols = [], dpr = 1;
    const TOK = ['def', 'await', '{', '→', 'assert', 'tool_use', '</>', '=>', 'import', 'return', '0x2a', 'async', '};', 'diff', 'plan()', 'verify', '<Card/>', 'git'];
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5); w = section.clientWidth; h = section.clientHeight;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(4, Math.floor(w / (isNarrow() ? 90 : 120))); cols = [];
      for (let i = 0; i < n; i++) cols.push({ x: (i + .5) * w / n, sp: 10 + Math.random() * 26, off: Math.random() * h, st: 34 + Math.random() * 26, a: .035 + Math.random() * .05, par: .1 + Math.random() * .35, o: Math.floor(Math.random() * 99) });
    }
    function draw(now) {
      g.clearRect(0, 0, w, h);
      const top = section.getBoundingClientRect().top, vh = window.innerHeight;
      const y0 = -top - 40, y1 = -top + vh + 40, t = now / 1000, sc = -top;
      g.font = '12px "IBM Plex Mono", ui-monospace, monospace'; g.textAlign = 'center'; g.fillStyle = COL[1];
      for (let ci = 0; ci < cols.length; ci++) {
        const c0 = cols[ci], K = Math.floor(h / c0.st), shift = c0.off + t * c0.sp - sc * c0.par;
        for (let k = 0; k < K; k++) {
          const y = (((k * c0.st + shift) % h) + h) % h; if (y < y0 || y > y1) continue;
          g.globalAlpha = c0.a * (.45 + .55 * Math.sin(t * .7 + k * 1.9 + ci));
          g.fillStyle = (k + ci) % 9 === 0 ? COL[0] : COL[1];
          g.fillText(TOK[(k * 7 + c0.o) % TOK.length], c0.x, y);
        }
      }
      g.globalAlpha = 1;
    }
    resize();
    return { resize, draw, still() { resize(); draw(1000); } };
  })();

  /* ==========================================================================
     LOOP / visibility
     ========================================================================== */
  const vis = { stage: false, sec: false };
  let raf = 0, last = 0, tpsAcc = 0, tpsT = 0;
  function frame(now) {
    raf = 0;
    if (document.hidden || (!vis.stage && !vis.sec)) return;
    const dt = Math.min(50, now - (last || now)); last = now;
    if (vis.sec) rain.draw(now);
    if (vis.stage && S.started) {
      if (!S.paused) advance(dt * S.speed, dt, now);
      else if (S.ph === 'live' && S.ui) S.ui.tick(now);
      tpsAcc += HUD._acc || 0; HUD._acc = 0; tpsT += dt;
      if (tpsT > 120) { HUD.tps += ((tpsAcc / (tpsT / 1000)) - HUD.tps) * .35; tpsAcc = 0; tpsT = 0; if (HUD.tps < .5) HUD.tps = 0; }
      hudDraw();
    }
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && !document.hidden && (vis.stage || vis.sec) && !reduced) { last = 0; raf = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; } else kick(); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => { vis.sec = e.isIntersecting; if (vis.sec) kick(); }), { rootMargin: '120px' }).observe(section);
    new IntersectionObserver((es) => es.forEach((e) => {
      vis.stage = e.isIntersecting;
      if (vis.stage && !S.started) { S.started = true; if (!reduced) enter('type'); }
      if (vis.stage) kick();
    }), { threshold: .25 }).observe(stage);
  } else { vis.stage = vis.sec = true; S.started = true; if (!reduced) enter('type'); kick(); }

  if (reduced) { S.started = true; staticEpisode(); rain.still(); }

  /* ---------- controls ---------- */
  function syncPause() {
    btnPause.innerHTML = S.paused ? '▶ Resume' : '⏸ Pause'; btnPause.setAttribute('aria-pressed', S.paused ? 'true' : 'false');
    stage.classList.toggle('is-paused', S.paused);
  }
  btnNext.addEventListener('click', () => { if (!S.started) { S.started = true; if (!reduced) enter('type'); } nextEpisode(); });
  btnPause.addEventListener('click', () => { S.paused = !S.paused; syncPause(); });
  btnSpeed.addEventListener('click', () => { S.speed = S.speed === 1 ? 3 : 1; btnSpeed.querySelector('b').textContent = S.speed + '×'; btnSpeed.setAttribute('aria-pressed', S.speed === 3 ? 'true' : 'false'); S.cps = S.speed === 3 ? 105 : 105; });
  if (reduced) { btnPause.disabled = true; btnSpeed.disabled = true; const h = $('.hm-ctl__hint'); if (h) h.textContent = 'Reduced motion: showing the finished interface'; }

  stage.addEventListener('click', (e) => {
    if (reduced) return;
    if (e.target.closest('.hm-uiwrap') && S.ph === 'live') return;
    skip();
  });
  // interacting with the live UI keeps it on screen a bit longer
  uiBox.addEventListener('pointerdown', () => { if (S.ph === 'live') { S.t = Math.min(S.t, Math.max(0, S.dur - 6500)); if (S.ui) S.ui.touch(); S.extra = (S.extra || 0) + 1; if (S.extra > 6) S.t = Math.max(S.t, S.dur - 3000); } });
  uiBox.addEventListener('keydown', () => { if (S.ph === 'live') S.t = Math.min(S.t, Math.max(0, S.dur - 6500)); });

  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { rain.resize(); if (reduced) rain.still(); sizeFx(); }, 150); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { rain.resize(); sizeFx(); }, 200); }).observe(section);
  sizeFx();
})();
