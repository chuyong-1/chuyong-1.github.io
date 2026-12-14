/* ==========================================================================
   HOMAGE — an agent works through ten different coding stories; each ends
   with the code turning into a live, interactive interface.  Namespace .hm-
   Plain ES2020, no network. One rAF loop, paused when off-screen / hidden.
   ========================================================================== */
(function () {
  'use strict';

  const host = document.getElementById('homage');
  if (!host) return;
  const section = host.closest('section') || host;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helpers ---------- */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const pad2 = (n) => (n < 10 ? '0' : '') + n;
  const mmss = (ms) => { const s = Math.floor(ms / 1000); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = (a) => a[ri(0, a.length - 1)];
  const hex = (n) => { let s = ''; for (let i = 0; i < n; i++) s += '0123456789abcdef'[ri(0, 15)]; return s; };
  const hash1 = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rootCS = getComputedStyle(document.documentElement);
  const cv = (n, d) => (rootCS.getPropertyValue(n).trim() || d);
  const COL = [cv('--signal', '#ff4f1a'), cv('--bone', '#e9e5da'), cv('--dim', '#8b8779'), cv('--faint', '#4a4840')];
  const INK2 = cv('--ink-2', '#121210'), INK3 = cv('--ink-3', '#1a1a17');
  const isNarrow = () => window.innerWidth < 700;

  /* ==========================================================================
     EPISODES — ten stories. `code` is the final file; the UI matches it.
     ========================================================================== */
  const EPS = [
    { key: 'tel', title: 'Telemetry card', story: 'fail', tr: 'particles', dirs: ['components', 'ui', 'widgets'], file: 'Telemetry.tsx', reads: ['lib/feed.ts', 'lib/sim.ts'],
      tools: ['read_file', 'edit', 'run tests', 'build'], msg: 'feat(telemetry): live card with sparkline',
      code: ['import { useFeed } from "./feed";', 'import { Spark } from "./Spark";', '', 'export function Telemetry() {', '  const t = useFeed("sim-{{id}}", 48);', '', '  return (', '    <Card title="TELEMETRY · LIVE">', '      <Stat label="ALT" v={t.alt} />', '      <Stat label="SPD" v={t.spd} />', '      <Stat label="HDG" v={t.hdg} />', '      <Spark data={t.series} />', '      <Badge ok={t.nominal}>NOMINAL</Badge>', '    </Card>', '  );', '}'] },
    { key: 'pal', title: 'Command palette', story: 'tserr', tr: 'fold', dirs: ['components', 'ui', 'overlays'], file: 'Palette.tsx', reads: ['lib/commands.ts', 'lib/search.ts'],
      tools: ['read_file', 'edit', 'tsc', 'build'], msg: 'feat(palette): fuzzy command search',
      code: ['import { search } from "./search";', '', 'export function Palette() {', '  const [q, setQ] = useState("");', '  const hits = search(CMDS, q);', '', '  return (', '    <Dialog open>', '      <Input', '        placeholder="Type a command…"', '        onChange={e => setQ(e.target.value)}', '      />', '      <List items={hits} limit={5} />', '      <Hint>↑↓ navigate  ⏎ run</Hint>', '    </Dialog>', '  );', '}'] },
    { key: 'gra', title: 'Agent pipeline', story: 'conflict', tr: 'slide', dirs: ['components', 'graphs', 'ui'], file: 'Pipeline.tsx', reads: ['lib/graph.ts', 'lib/layout.ts'],
      tools: ['git merge', 'read_file', 'edit', 'build'], msg: 'feat(pipeline): animated agent graph',
      code: ['import { Graph } from "./Graph";', '', 'const nodes = [', '  "plan", "css", "js",', '  "tests", "verify", "commit",', '];', '', 'const edges = [', '  ["plan", "css"], ["plan", "js"],', '  ["plan", "tests"],', '  ["css", "verify"], ["js", "verify"],', '  ["tests", "verify"],', '  ["verify", "commit"],', '];', '', 'export const Pipeline = () => (', '  <Graph nodes={nodes} edges={edges}', '         animated />', ');'] },
    { key: 'rad', title: 'Radar scope', story: 'refactor', tr: 'print', dirs: ['components', 'scopes', 'ui'], file: 'Radar.tsx', reads: ['lib/contacts.ts', 'lib/polar.ts'],
      tools: ['read_file', 'refactor', 'edit', 'build'], msg: 'refactor(radar): hooks + declarative blips',
      old: ['export function Radar(props) {', '  var out = [];', '  var n = 0;', '  for (var i = 0; i < props.contacts.length; i++) {', '    var c = props.contacts[i];', '    n = n + 1;', '    out.push(', '      <Blip key={c.id} {...c}', '        onClick={function () {', '          select(c);', '        }}', '      />', '    );', '  }', '  var a = useSweep(3200);', '  return <Scope rings={3} sweep={a}>{out}</Scope>;', '}'],
      code: ['export function Radar({ contacts }) {', '  const a = useSweep(3200);', '', '  return (', '    <Scope rings={3} sweep={a}>', '      {contacts.map(c => (', '        <Blip key={c.id} {...c}', '          onClick={() => select(c)} />', '      ))}', '    </Scope>', '  );', '}'] },
    { key: 'kan', title: 'Kanban board', story: 'deps', tr: 'glitch', dirs: ['components', 'boards', 'ui'], file: 'Board.tsx', reads: ['lib/cards.ts', 'package.json'],
      tools: ['npm install', 'edit', 'run tests', 'build'], msg: 'feat(board): drag cards between columns',
      code: ['import { Drag } from "@dnd/core";', 'const cols = ["todo", "doing", "done"];', '', 'export function Board({ cards }) {', '  const [state, move] = useBoard(cards);', '', '  return (', '    <Columns names={cols}>', '      {state.map(c => (', '        <Card key={c.id} draggable', '          onDrop={col => move(c.id, col)}>', '          {c.title}', '        </Card>', '      ))}', '    </Columns>', '  );', '}'] },
    { key: 'eq', title: 'Equaliser', story: 'lint', tr: 'pixel', dirs: ['components', 'audio', 'ui'], file: 'Equalizer.tsx', reads: ['lib/analyser.ts', 'lib/levels.ts'],
      tools: ['edit', 'lint', 'format', 'build'], msg: 'feat(audio): 16-band equaliser',
      code: ['const BANDS = 16;', '', 'export function Equalizer({ analyser }) {', '  const [muted, toggle] = useSet();', '  const levels = useLevels(analyser, BANDS);', '', '  return (', '    <Bars>', '      {levels.map((v, i) => (', '        <Bar key={i} level={v}', '          muted={muted.has(i)}', '          onClick={() => toggle(i)} />', '      ))}', '    </Bars>', '  );', '}'] },
    { key: 'frm', title: 'Validated form', story: 'multi', tr: 'particles', dirs: ['components', 'forms', 'ui'], file: 'Form.tsx', reads: ['lib/useForm.ts', 'lib/fields.ts'],
      tools: ['read_file', 'open', 'edit', 'build'], msg: 'feat(form): live validation',
      files: [{ n: 'rules.ts', c: ['export const rules = {', '  name: v => v.length >= 3,', '  email: v => /\\S+@\\S+\\.\\S+/.test(v),', '};'] }, { n: 'form.css', c: ['.field.bad { border-color: var(--signal); }', '.field.ok  { border-color: var(--bone); }'] }],
      code: ['import { rules } from "./rules";', '', 'export function Form() {', '  const f = useForm(rules);', '', '  return (', '    <form onSubmit={f.submit}>', '      <Field name="name" {...f} />', '      <Field name="email" {...f} />', '      <Button disabled={!f.valid}>', '        SEND', '      </Button>', '    </form>', '  );', '}'] },
    { key: 'snk', title: 'Snake', story: 'grep', tr: 'fold', dirs: ['games', 'components', 'ui'], file: 'Snake.tsx', reads: ['src/game/loop.ts', 'src/game/grid.ts'],
      tools: ['grep', 'read_file', 'edit', 'build'], msg: 'feat(game): playable snake',
      hook: ['export function useKeys(onKey) {', '  useEffect(() => {', '    addEventListener("keydown", onKey);', '  }, []);', '}'],
      code: ['const GRID = [24, 14];', '', 'export function Snake() {', '  const g = useGame(GRID, 8);', '  useKeys(g.turn);', '', '  return (', '    <Canvas draw={g.draw} onTap={g.aim}>', '      <Score value={g.score} />', '    </Canvas>', '  );', '}'] },
    { key: 'git', title: 'Commit timeline', story: 'fork', tr: 'print', dirs: ['components', 'git', 'ui'], file: 'Timeline.tsx', reads: ['lib/gitlog.ts', 'lib/lanes.ts'],
      tools: ['spawn', 'edit', 'merge', 'build'], msg: 'feat(git): commit timeline view',
      minis: [{ n: 'log.ts', c: ['export const useGit = (b, n) =>', '  gitLog(b).slice(-n);', '// 8 commits, 2 lanes'] }, { n: 'Commit.tsx', c: ['export const Commit = (c) => (', '  <g><circle r={5} />', '  <text>{c.sha}</text></g>', ');'] }, { n: 'graph.css', c: ['.lane { stroke: var(--line-2); }', '.commit:hover {', '  fill: var(--signal);', '}'] }],
      code: ['const log = useGit("main", 8);', '', 'export function Timeline() {', '  return (', '    <Graph lanes={2}>', '      {log.map(c => (', '        <Commit key={c.sha} {...c}', '          onClick={() => open(c)} />', '      ))}', '      <Merge from="agent/ui" to="main" />', '    </Graph>', '  );', '}'] },
    { key: 'gau', title: 'Weather station', story: 'rethink', tr: 'pixel', dirs: ['components', 'station', 'ui'], file: 'Station.tsx', reads: ['lib/sensors.ts', 'lib/units.ts'],
      tools: ['edit', 'undo', 'run tests', 'build'], msg: 'feat(station): gauge cluster',
      hack: ['const el = document.getElementById("g");', 'setInterval(() => {', '  el.innerHTML = "";', '  for (const k of sensors) {', '    el.innerHTML += "<b>" + read(k) + "</b>";', '  }', '}, 100);'],
      code: ['const sensors = ["temp", "wind", "press", "hum"];', '', 'export function Station() {', '  const s = useSensors(sensors);', '', '  return (', '    <Cluster>', '      {sensors.map(k => (', '        <Gauge key={k} id={k} value={s[k]}', '          onClick={() => cycleUnit(k)} />', '      ))}', '    </Cluster>', '  );', '}'] }
  ];

  /* ---------- syntax colouring (site palette only) ---------- */
  const RX = /(\/\/.*$)|("[^"]*"|'[^']*')|(\b(?:import|export|from|function|const|var|for|return|useState)\b)|(<\/?[A-Z][A-Za-z]*|<\/?[a-z]+)|(\b\d+\b)|([A-Za-z_]\w*(?=\())|([{}()[\];,<>=\/.:])/g;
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
  function lineHTML(txt, sq) {
    const toks = tokenize(txt); let pos = 0, h = '';
    for (let i = 0; i < toks.length; i++) {
      const tk = toks[i], a = pos, b = pos + tk.t.length; pos = b;
      const sp = (s, bad) => { if (!s) return ''; const x = '<span class="c-' + tk.c + '">' + esc(s) + '</span>'; return bad ? '<u class="hm-sq">' + x + '</u>' : x; };
      if (!sq || sq[1] <= a || sq[0] >= b) { h += sp(tk.t, false); continue; }
      const s0 = clamp(sq[0] - a, 0, tk.t.length), s1 = clamp(sq[1] - a, 0, tk.t.length);
      h += sp(tk.t.slice(0, s0), false) + sp(tk.t.slice(s0, s1), true) + sp(tk.t.slice(s1), false);
    }
    return h;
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
    '<div class="hm-stage" data-ph="edit" role="group" aria-label="Animated replay: an agent works on a component, then it renders as a live interface">' +
      '<div class="hm-bar">' +
        '<span class="hm-dot"></span><span class="hm-sess">agent://session-0x2a · autonomous</span>' +
        '<span class="hm-chips"></span>' +
      '</div>' +
      '<div class="hm-tabs"><div class="hm-tabsl"></div><span class="hm-status"></span></div>' +
      '<div class="hm-view">' +
        '<div class="hm-main">' +
          '<div class="hm-code"><div class="hm-panes" data-n="1"></div></div>' +
          '<div class="hm-bdg"></div>' +
          '<div class="hm-dr"><div class="hm-dr__h"><span></span><i class="hm-dr__bar"><b></b></i></div><div class="hm-dr__b"></div></div>' +
          '<div class="hm-sweep"></div>' +
          '<div class="hm-ui"></div>' +
          '<canvas class="hm-fx" aria-hidden="true"></canvas>' +
          '<div class="hm-tip"></div>' +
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
        '<span class="hm-sb__i hm-sb__ctx">CTX <span class="hm-cbar"><i></i></span> <b class="hm-ctx">0k</b>/200K</span>' +
        '<span class="hm-sb__i hm-sb__t">T+ <b class="hm-el">00:00</b></span>' +
      '</div>' +
      '<span class="hm-cn hm-cn--tl"></span><span class="hm-cn hm-cn--tr"></span><span class="hm-cn hm-cn--bl"></span><span class="hm-cn hm-cn--br"></span>' +
    '</div>' +
    '</div>' +
    '<div class="hm-ctl">' +
      '<button type="button" class="hm-btn hm-btn--p" data-a="next">▶ Next episode</button>' +
      '<button type="button" class="hm-btn" data-a="pause" aria-pressed="false">⏸ Pause</button>' +
      '<button type="button" class="hm-btn" data-a="speed" aria-pressed="false">Speed <b>1×</b></button>' +
      '<span class="hm-ep"><b class="hm-ep__n">EP 01/10</b><span class="hm-ep__t"></span></span>' +
      '<span class="hm-ctl__hint">Click the stage to fast-forward</span>' +
    '</div>';

  const $ = (s, r) => (r || host).querySelector(s);
  const stage = $('.hm-stage'), main = $('.hm-main'), codeBox = $('.hm-code'), panesEl = $('.hm-panes');
  const sweep = $('.hm-sweep'), uiBox = $('.hm-ui'), fx = $('.hm-fx'), flash = $('.hm-flash'), tip = $('.hm-tip'), bdg = $('.hm-bdg');
  const flashSub = $('.hm-flash span'), logList = $('.hm-log__l'), statusEl = $('.hm-status'), tabsEl = $('.hm-tabsl'), chipsEl = $('.hm-chips');
  const headEl = $('.hm-h'), wipe = $('.hm-wipe');
  const H = { ln: $('.hm-rln'), col: $('.hm-rcol'), tst: $('.hm-tst'), tok: $('.hm-tok'), tps: $('.hm-tps'), ctx: $('.hm-ctx'), cbar: $('.hm-cbar i'), el: $('.hm-el'), br: $('.hm-br'), epn: $('.hm-ep__n'), ept: $('.hm-ep__t') };
  const btnNext = $('[data-a="next"]'), btnPause = $('[data-a="pause"]'), btnSpeed = $('[data-a="speed"]');
  const DR = { el: $('.hm-dr'), h: $('.hm-dr__h span'), barW: $('.hm-dr__bar'), bar: $('.hm-dr__bar b'), b: $('.hm-dr__b'), key: '' };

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
  const NS = 'http://www.w3.org/2000/svg';
  const mkS = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const hdr = (t, r) => '<header><span data-t="text">' + t + '</span><span class="hm-live"><i></i><span data-t="text">' + r + '</span></span></header>';

  function uiTel() {
    const root = el('div', 'hm-p hm-p--tel'); root.setAttribute('data-t', 'box');
    root.innerHTML = hdr('TELEMETRY · LIVE', 'SIM-01') +
      '<div class="hm-tiles">' + ['ALT', 'SPD', 'HDG'].map((k, i) => '<button type="button" class="hm-tile' + (i === 0 ? ' on' : '') + '" data-t="box" data-i="' + i + '"><span class="k" data-t="text">' + k + '</span><b class="v" data-t="text">0</b><span class="u">' + ['ft', 'kt', '°'][i] + '</span></button>').join('') + '</div>' +
      '<svg class="hm-spark" viewBox="0 0 600 110" preserveAspectRatio="none" aria-hidden="true"><path class="a"/><path class="l" data-t="path"/></svg>' +
      '<footer><button type="button" class="hm-badge" data-t="box"><i></i><span data-t="text">NOMINAL</span></button><span class="hm-sel">series ▸ <b>ALT</b></span></footer>';
    const N = 48, W = 600, Hh = 110, bases = [12480, 248, 87], steps = [38, .9, 1.4];
    const S0 = bases.map((b, i) => rw(b, N, steps[i]));
    const vEls = root.querySelectorAll('.v'), tiles = root.querySelectorAll('.hm-tile');
    const pl = root.querySelector('.l'), pa = root.querySelector('.a'), sel = root.querySelector('.hm-sel b');
    const badge = root.querySelector('.hm-badge'), badgeT = badge.querySelector('span');
    let cur = 0, lastT = 0, caution = false;
    const showV = (i, v) => { vEls[i].textContent = i === 2 ? String(Math.round((v % 360 + 360) % 360)).padStart(3, '0') : fmt(v); };
    function draw() {
      const a = S0[cur]; let mn = Infinity, mx = -Infinity;
      for (let i = 0; i < a.length; i++) { if (a[i] < mn) mn = a[i]; if (a[i] > mx) mx = a[i]; }
      const rg = (mx - mn) || 1; let d = '';
      for (let i = 0; i < a.length; i++) d += (i ? 'L' : 'M') + (i * W / (N - 1)).toFixed(1) + ' ' + (Hh - 8 - (a[i] - mn) / rg * (Hh - 16)).toFixed(1);
      pl.setAttribute('d', d); pa.setAttribute('d', d + 'L' + W + ' ' + Hh + 'L0 ' + Hh + 'Z');
    }
    function all() { for (let i = 0; i < 3; i++) showV(i, S0[i][N - 1]); draw(); }
    tiles.forEach((t) => t.addEventListener('click', () => { cur = +t.dataset.i; tiles.forEach((x) => x.classList.toggle('on', x === t)); sel.textContent = ['ALT', 'SPD', 'HDG'][cur]; draw(); root.classList.remove('pulse'); void root.offsetWidth; root.classList.add('pulse'); }));
    badge.addEventListener('click', () => { caution = !caution; badge.classList.toggle('warn', caution); badgeT.textContent = caution ? 'CAUTION' : 'NOMINAL'; });
    all();
    return { key: 'tel', root, setInst(i) { root.querySelector('.hm-live span').textContent = 'SIM-' + i.id; }, start() { lastT = 0; }, stop() {}, touch() {},
      tick(now) { if (now - lastT < 130) return; lastT = now; for (let i = 0; i < 3; i++) { const a = S0[i]; a.shift(); const l = a[a.length - 1]; a.push(l + (Math.random() - .5) * steps[i] * 2 + (bases[i] - l) * .05); } all(); } };
  }

  function uiPal() {
    const CMDS = ['Open section: Work', 'Run: deploy --staging', 'Spawn sub-agent: tests', 'Jump: Contact', 'Copy: resume link', 'Run: npm test', 'Open section: Skills'];
    const root = el('div', 'hm-p hm-p--pal'); root.setAttribute('data-t', 'box');
    root.innerHTML = '<div class="hm-pin" data-t="box"><span class="pr" data-t="text">›</span><input type="text" placeholder="Type a command…" maxlength="24" autocomplete="off" spellcheck="false" aria-label="Command palette"></div><ul class="hm-pres"></ul><div class="hm-phint" data-t="text">↑↓ navigate  ⏎ run</div>';
    const inp = root.querySelector('input'), ul = root.querySelector('.hm-pres'), hint = root.querySelector('.hm-phint');
    let hits = [], selI = 0, interacted = false, t0 = 0, hintT = 0;
    function render() {
      const q = inp.value.trim().toLowerCase();
      hits = CMDS.filter((c) => !q || c.toLowerCase().indexOf(q) >= 0).slice(0, 5);
      selI = clamp(selI, 0, Math.max(0, hits.length - 1));
      ul.innerHTML = hits.length ? hits.map((c, i) => '<li class="' + (i === selI ? 'on' : '') + '" data-i="' + i + '"><span data-t="text">' + c + '</span><kbd>⏎</kbd></li>').join('') : '<li class="none"><span>No match. Ask the agent ▸</span></li>';
    }
    function run(i) { const li = ul.children[i]; if (!li || li.classList.contains('none')) return; li.classList.add('ran'); li.querySelector('kbd').textContent = '✓'; hint.textContent = 'ran ▸ ' + hits[i]; hintT = performance.now(); }
    inp.addEventListener('input', () => { interacted = true; selI = 0; render(); });
    inp.addEventListener('focus', () => { interacted = true; });
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation(); interacted = true;
      if (e.key === 'ArrowDown') { selI = Math.min(hits.length - 1, selI + 1); render(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { selI = Math.max(0, selI - 1); render(); e.preventDefault(); }
      else if (e.key === 'Enter') run(selI);
    });
    ul.addEventListener('pointermove', (e) => { const li = e.target.closest('li'); if (li && li.dataset.i != null && +li.dataset.i !== selI) { selI = +li.dataset.i; Array.prototype.forEach.call(ul.children, (c, i) => c.classList.toggle('on', i === selI)); } });
    ul.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li && li.dataset.i != null) { interacted = true; selI = +li.dataset.i; run(selI); } });
    render();
    return { key: 'pal', root, start(now) { interacted = false; t0 = now || performance.now(); inp.value = ''; selI = 0; render(); hint.textContent = '↑↓ navigate  ⏎ run'; }, stop() { inp.blur(); }, touch() { interacted = true; },
      tick(now) {
        if (hintT && now - hintT > 1600) { hintT = 0; hint.textContent = '↑↓ navigate  ⏎ run'; }
        if (interacted || reduced) return;
        const e = now - t0, word = 'deploy'; let n = e < 700 ? 0 : Math.min(word.length, Math.floor((e - 700) / 240)); if (e > 4600) n = 0;
        const tgt = word.slice(0, n); if (inp.value !== tgt) { inp.value = tgt; selI = 0; render(); }
        if (e > 3200 && e < 3260) run(0);
      } };
  }

  function uiGra() {
    const root = el('div', 'hm-p hm-p--gra');
    const NODES = { plan: [64, 150], css: [250, 56], js: [250, 150], tests: [250, 244], verify: [430, 150], commit: [570, 150] };
    const EDGES = [['plan', 'css'], ['plan', 'js'], ['plan', 'tests'], ['css', 'verify'], ['js', 'verify'], ['tests', 'verify'], ['verify', 'commit']];
    const svg = mkS('svg', { viewBox: '0 0 640 300', class: 'hm-graph', role: 'img', 'aria-label': 'Agent pipeline: plan, three sub-agents, verify, commit' });
    const eEls = EDGES.map(([a, b]) => {
      const x1 = NODES[a][0] + 46, y1 = NODES[a][1], x2 = NODES[b][0] - 46, y2 = NODES[b][1], dx = (x2 - x1) / 2;
      const p = mkS('path', { d: 'M' + x1 + ' ' + y1 + 'C' + (x1 + dx) + ' ' + y1 + ' ' + (x2 - dx) + ' ' + y2 + ' ' + x2 + ' ' + y2, class: 'hm-edge', 'data-t': 'path' }); svg.appendChild(p); return p;
    });
    const gEls = {};
    Object.keys(NODES).forEach((k) => {
      const g = mkS('g', { class: 'hm-gn', tabindex: '0', role: 'button', 'aria-label': 'Run ' + k });
      g.appendChild(mkS('rect', { x: NODES[k][0] - 46, y: NODES[k][1] - 19, width: 92, height: 38, 'data-t': 'box' }));
      const t = mkS('text', { x: NODES[k][0], y: NODES[k][1] + 4, 'text-anchor': 'middle', 'data-t': 'text' }); t.textContent = k.toUpperCase();
      g.appendChild(t); svg.appendChild(g); gEls[k] = { g, hit: 0 };
    });
    root.appendChild(svg);
    const cap = el('div', 'hm-gcap', '<span data-t="text">PIPELINE ▸ <b>idle</b></span>'); root.appendChild(cap);
    const capB = cap.querySelector('b');
    let pulses = [], arrivals = 0, idleAt = 0, running = false, lastNow = 0;
    const lens = eEls.map((p) => p.getTotalLength());
    function fire(from, now) {
      EDGES.forEach((e, i) => { if (e[0] === from) { const r = mkS('rect', { class: 'hm-pulse', width: 7, height: 7, x: -3.5, y: -3.5 }); svg.appendChild(r); pulses.push({ i, t: 0, dur: 650 + Math.random() * 200, r, to: e[1] }); } });
      gEls[from].hit = now; capB.textContent = from; if (from === 'plan') arrivals = 0;
    }
    function arrive(p, now) {
      gEls[p.to].hit = now;
      if (p.to === 'verify') { arrivals++; if (arrivals >= 3) { arrivals = 0; fire('verify', now); } }
      if (p.to === 'commit') { capB.textContent = 'shipped'; idleAt = now; }
    }
    Object.keys(gEls).forEach((k) => {
      const g = gEls[k].g, go = () => fire(k, performance.now());
      g.addEventListener('click', go);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      g.addEventListener('pointerenter', () => { EDGES.forEach((e, i) => eEls[i].classList.toggle('on', e[0] === k || e[1] === k)); });
      g.addEventListener('pointerleave', () => eEls.forEach((p) => p.classList.remove('on')));
    });
    return { key: 'gra', root, start(now) { running = true; idleAt = (now || performance.now()) - 800; lastNow = 0; },
      stop() { running = false; pulses.forEach((p) => p.r.remove()); pulses = []; }, touch() { idleAt = performance.now() + 2500; },
      tick(now) {
        const dt = lastNow ? now - lastNow : 16; lastNow = now;
        for (let k = pulses.length - 1; k >= 0; k--) {
          const p = pulses[k]; p.t += dt;
          const u = clamp(p.t / p.dur, 0, 1), pt = eEls[p.i].getPointAtLength(ease(u) * lens[p.i]);
          p.r.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
          if (u >= 1) { p.r.remove(); pulses.splice(k, 1); arrive(p, now); }
        }
        if (!reduced && !pulses.length && now - idleAt > 1500 && running) { fire('plan', now); idleAt = now + 1e6; }
        Object.keys(gEls).forEach((k) => { const on = gEls[k].hit && now - gEls[k].hit < 450; gEls[k].g.classList.toggle('hit', !!on); });
      } };
  }

  /* ---- radar ---- */
  function uiRad() {
    const root = el('div', 'hm-p hm-p--rad');
    root.innerHTML = hdr('RADAR · SECTOR 7', 'SCAN') + '<div class="hm-radrow"><div class="hm-radw"></div><div class="hm-radinfo"><div class="k" data-t="text">CONTACTS</div><b class="n" data-t="text">0</b><div class="k" data-t="text">SELECTED</div><div class="rs" data-t="text">tap a blip</div><div class="sub">BRG · RNG · SPD</div></div></div>';
    const svg = mkS('svg', { viewBox: '-100 -100 200 200', class: 'hm-radar', role: 'img', 'aria-label': 'Radar scope with clickable contacts' });
    [30, 60, 92].forEach((r) => svg.appendChild(mkS('circle', { r, class: 'ring', 'data-t': 'path' })));
    svg.appendChild(mkS('path', { d: 'M-92 0H92M0-92V92', class: 'cross' }));
    const sw = mkS('g', { class: 'sw' }); sw.appendChild(mkS('path', { d: 'M0 0L92 0A92 92 0 0 0 80 -45Z', class: 'wedge' })); sw.appendChild(mkS('line', { x1: 0, y1: 0, x2: 92, y2: 0, class: 'beam' })); svg.appendChild(sw);
    const blips = []; const N = 7;
    const info = { n: root.querySelector('.n'), sel: root.querySelector('.rs'), sub: root.querySelector('.sub') };
    let selI = -1;
    function mkBlips() {
      blips.forEach((b) => b.g.remove()); blips.length = 0;
      for (let i = 0; i < N; i++) {
        const a = rnd(0, 360), r = rnd(18, 84), x = Math.cos(a * Math.PI / 180) * r, y = Math.sin(a * Math.PI / 180) * r;
        const g = mkS('g', { class: 'bl', tabindex: '0', role: 'button', 'aria-label': 'Contact ' + (i + 1) });
        g.appendChild(mkS('circle', { cx: x, cy: y, r: 9, class: 'hitc' })); g.appendChild(mkS('circle', { cx: x, cy: y, r: 3.4, class: 'dot', 'data-t': 'path' })); g.appendChild(mkS('circle', { cx: x, cy: y, r: 7, class: 'ring2' }));
        const o = { g, a, r, brg: Math.round((a + 90) % 360), rng: (r / 92 * 12).toFixed(1), spd: ri(120, 480) };
        const pick1 = () => { selI = blips.indexOf(o); blips.forEach((b, j) => b.g.classList.toggle('on', j === selI)); info.sel.textContent = 'CONTACT ' + pad2(selI + 1); info.sub.textContent = String(o.brg).padStart(3, '0') + '° · ' + o.rng + ' NM · ' + o.spd + ' KT'; };
        g.addEventListener('click', () => { auto = 1e12; pick1(); }); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick1(); } });
        o.pick = pick1; svg.appendChild(g); blips.push(o);
      }
      info.n.textContent = pad2(N);
    }
    let ang = 0, lastN = 0, auto = 0;
    root.querySelector('.hm-radw').appendChild(svg); mkBlips();
    function paintR() {
      sw.setAttribute('transform', 'rotate(' + ang.toFixed(1) + ')');
      blips.forEach((b) => { const d = ((ang - b.a) % 360 + 360) % 360; b.g.style.opacity = (.28 + .72 * Math.max(0, 1 - d / 260)).toFixed(2); });
    }
    paintR();
    return { key: 'rad', root, start() { lastN = 0; auto = 0; }, stop() {}, touch() { auto = 1e12; },
      tick(now) {
        const dt = lastN ? now - lastN : 16; lastN = now; ang = (ang + dt * 360 / 3400) % 360; paintR();
        if (!auto) auto = now + 2200; if (now > auto && auto < 1e11) { auto = now + 2400; blips[ri(0, N - 1)].pick(); }
      } };
  }

  /* ---- kanban ---- */
  function uiKan() {
    const root = el('div', 'hm-p hm-p--kan');
    const COLS = ['TODO', 'DOING', 'DONE'];
    root.innerHTML = hdr('BOARD · SPRINT 12', 'DRAG') + '<div class="hm-cols">' + COLS.map((c, i) => '<div class="hm-col" data-c="' + i + '" data-t="box"><div class="ch"><span data-t="text">' + c + '</span><em>0</em></div><div class="cards"></div></div>').join('') + '</div>';
    const cols = root.querySelectorAll('.hm-col'), lists = root.querySelectorAll('.cards');
    const TITLES = [['Wire feed', 0], ['Design tiles', 0], ['Fix ALT bug', 0], ['Write tests', 1], ['Ship preview', 2]];
    let auto = 0, step = 0; const base = [0, 0, 0, 1, 2];
    const cards = TITLES.map((t) => { const c = el('div', 'hm-card'); c.setAttribute('data-t', 'box'); c.innerHTML = '<span data-t="text">' + t[0] + '</span>'; c.dataset.col = t[1]; return c; });
    function count() { cols.forEach((c, i) => { c.querySelector('em').textContent = lists[i].children.length; }); }
    function layout() { cards.forEach((c) => lists[+c.dataset.col].appendChild(c)); count(); }
    function moveTo(card, ci) {
      const a = card.getBoundingClientRect(); card.dataset.col = ci; lists[ci].appendChild(card); const b = card.getBoundingClientRect();
      card.style.transition = 'none'; card.style.transform = 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px)'; void card.offsetWidth;
      card.style.transition = 'transform .45s cubic-bezier(.16,1,.3,1)'; card.style.transform = ''; count();
      card.classList.remove('landed'); void card.offsetWidth; card.classList.add('landed');
    }
    cards.forEach((card) => {
      let sx = 0, sy = 0, drag = false, id = -1;
      card.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; drag = false; id = e.pointerId; card.setPointerCapture(id); auto = 1e12; });
      card.addEventListener('pointermove', (e) => {
        if (id !== e.pointerId) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!drag && Math.hypot(dx, dy) > 6) { drag = true; card.classList.add('drag'); card.style.transition = 'none'; }
        if (drag) { card.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; const t = document.elementFromPoint(e.clientX, e.clientY), c = t && t.closest && t.closest('.hm-col'); cols.forEach((x) => x.classList.toggle('over', x === c)); }
      });
      card.addEventListener('pointerup', (e) => {
        if (id !== e.pointerId) return; id = -1;
        const t = document.elementFromPoint(e.clientX, e.clientY), c = t && t.closest && t.closest('.hm-col');
        cols.forEach((x) => x.classList.remove('over'));
        if (drag) { card.classList.remove('drag'); card.style.transform = ''; card.style.transition = ''; if (c) moveTo(card, +c.dataset.c); else count(); }
        else moveTo(card, (+card.dataset.col + 1) % 3);
      });
      card.addEventListener('pointercancel', () => { id = -1; card.classList.remove('drag'); card.style.transform = ''; cols.forEach((x) => x.classList.remove('over')); });
    });
    layout();
    return { key: 'kan', root, start(now) { cards.forEach((c, i) => { c.dataset.col = base[i]; c.style.transform = ''; c.style.transition = ''; }); layout(); auto = (now || performance.now()) + 1400; step = 0; }, stop() {}, touch() { auto = 1e12; },
      tick(now) {
        if (reduced || now < auto || auto > 1e11) return;
        auto = now + 1700; const seq = [[0, 1], [3, 2], [1, 1]]; const s = seq[step % seq.length]; step++; if (step > 3) { auto = 1e12; return; }
        moveTo(cards[s[0]], s[1]);
      } };
  }

  /* ---- equaliser ---- */
  function uiEq() {
    const root = el('div', 'hm-p hm-p--eq'); const NB = 16;
    root.innerHTML = hdr('EQUALIZER · 16 BANDS', 'LIVE') + '<div class="hm-eq">' + Array.apply(null, Array(NB)).map((_, i) => '<button type="button" class="hm-eqb" data-i="' + i + '" data-t="box" aria-label="Band ' + (i + 1) + '"><i></i></button>').join('') + '</div><footer><span class="hm-m" data-t="text">MUTED <b>0</b></span><button type="button" class="hm-badge" data-t="box"><i></i><span data-t="text">ALL ON</span></button></footer>';
    const bars = root.querySelectorAll('.hm-eqb'), fills = root.querySelectorAll('.hm-eqb i'), mut = root.querySelector('.hm-m b'), muted = new Array(NB).fill(false);
    const lv = new Array(NB).fill(.1); let lastT = 0, auto = 0;
    function count() { mut.textContent = muted.filter(Boolean).length; }
    bars.forEach((b, i) => b.addEventListener('click', () => { muted[i] = !muted[i]; b.classList.toggle('off', muted[i]); count(); auto = 1e12; }));
    root.querySelector('.hm-badge').addEventListener('click', () => { muted.fill(false); bars.forEach((b) => b.classList.remove('off')); count(); });
    function frameEq(now) { const t = now / 1000; for (let i = 0; i < NB; i++) { const tgt = muted[i] ? .04 : clamp(.5 + .32 * Math.sin(t * 2.1 + i * .7) + .22 * Math.sin(t * 3.7 + i * 1.9) + (hash1(Math.floor(t * 8) + i * 3) - .5) * .3, .06, 1); lv[i] += (tgt - lv[i]) * .35; fills[i].style.transform = 'scaleY(' + lv[i].toFixed(3) + ')'; } }
    frameEq(1234);
    return { key: 'eq', root, start(now) { muted.fill(false); bars.forEach((b) => b.classList.remove('off')); count(); auto = (now || performance.now()) + 1800; }, stop() {}, touch() { auto = 1e12; },
      tick(now) {
        if (now - lastT < 33) return; lastT = now; frameEq(now);
        if (!reduced && now > auto && auto < 1e11) { auto = now + 700; const i = ri(0, NB - 1); muted[i] = !muted[i]; bars[i].classList.toggle('off', muted[i]); count(); }
      } };
  }

  /* ---- form ---- */
  function uiFrm() {
    const root = el('div', 'hm-p hm-p--frm');
    root.innerHTML = hdr('DEPLOY REQUEST', 'FORM') +
      '<label class="hm-fld" data-t="box"><span class="k" data-t="text">NAME</span><input data-f="name" placeholder="callsign, 3+ chars" autocomplete="off" spellcheck="false"><em class="st" data-t="text">·</em></label>' +
      '<label class="hm-fld" data-t="box"><span class="k" data-t="text">EMAIL</span><input data-f="email" placeholder="you@site.dev" autocomplete="off" spellcheck="false"><em class="st" data-t="text">·</em></label>' +
      '<button type="button" class="hm-send" data-t="box" disabled><span data-t="text">SEND</span></button><div class="hm-fmsg" data-t="text">fill both fields</div>';
    const inps = root.querySelectorAll('input'), flds = root.querySelectorAll('.hm-fld'), sts = root.querySelectorAll('.st'), send = root.querySelector('.hm-send'), msg = root.querySelector('.hm-fmsg');
    const rules = [(v) => v.length >= 3 ? '' : 'min 3 chars', (v) => /\S+@\S+\.\S+/.test(v) ? '' : 'not an email'];
    let t0 = 0, interacted = false;
    function check() {
      let ok = 0;
      inps.forEach((inp, i) => { const v = inp.value, e = v ? rules[i](v) : null; flds[i].classList.toggle('ok', !!(v && !e)); flds[i].classList.toggle('bad', !!(v && e)); sts[i].textContent = !v ? '·' : (e ? '✕ ' + e : '✓'); if (v && !e) ok++; });
      send.disabled = ok < 2; msg.textContent = ok < 2 ? 'fill both fields' : 'ready ▸ press send';
    }
    inps.forEach((i) => { i.addEventListener('input', () => { interacted = true; check(); }); i.addEventListener('keydown', (e) => { e.stopPropagation(); interacted = true; }); i.addEventListener('focus', () => { interacted = true; }); });
    send.addEventListener('click', () => { msg.textContent = '✓ REQUEST SENT ▸ agent/ui'; send.classList.remove('sent'); void send.offsetWidth; send.classList.add('sent'); });
    check();
    return { key: 'frm', root, start(now) { t0 = now || performance.now(); interacted = false; inps.forEach((i) => { i.value = ''; }); check(); }, stop() { inps.forEach((i) => i.blur()); }, touch() { interacted = true; },
      tick(now) {
        if (interacted || reduced) return;
        const e = now - t0, a = 'kwt-07', b = 'agent@site.dev'; let na = e < 500 ? 0 : Math.min(a.length, Math.floor((e - 500) / 170)), nb = e < 1900 ? 0 : Math.min(b.length, Math.floor((e - 1900) / 130));
        if (e > 6800) { na = 0; nb = 0; }
        const va = a.slice(0, na), vb = b.slice(0, nb);
        if (inps[0].value !== va || inps[1].value !== vb) { inps[0].value = va; inps[1].value = vb; check(); }
      } };
  }

  /* ---- snake ---- */
  function uiSnk() {
    const root = el('div', 'hm-p hm-p--snk'); const GW = 24, GH = 14, CS = 14;
    root.innerHTML = hdr('SNAKE · SCORE <b class="sc">00</b>', '<b class="md">AUTOPILOT</b>') + '<div class="hm-cvw" data-t="box" tabindex="0" role="group" aria-label="Snake game. Click, then use arrow keys or tap to steer. Tab leaves the game."><canvas aria-hidden="true" width="' + GW * CS + '" height="' + GH * CS + '"></canvas></div><div class="hm-sh" data-t="text">click · arrows / WASD · tap to steer</div>';
    const cvs = root.querySelector('canvas'), g = cvs.getContext('2d'), wrap = root.querySelector('.hm-cvw'), sc = root.querySelector('.sc'), md = root.querySelector('.md');
    let snake, dir, food, score, player = false, lastStep = 0, dead = 0;
    const V = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
    function reset() { snake = [[8, 7], [7, 7], [6, 7], [5, 7]]; dir = [1, 0]; score = 0; sc.textContent = '00'; spawn(); draw(); }
    function spawn() { do { food = [ri(0, GW - 1), ri(0, GH - 1)]; } while (snake.some((s) => s[0] === food[0] && s[1] === food[1])); }
    const hits = (x, y) => x < 0 || y < 0 || x >= GW || y >= GH || snake.some((s, i) => i < snake.length - 1 && s[0] === x && s[1] === y);
    function steer(d) { if (d[0] + dir[0] === 0 && d[1] + dir[1] === 0) return; dir = d; }
    function auto() {
      const h = snake[0]; let best = null, bd = 1e9;
      Object.keys(V).forEach((k) => { const d = V[k]; if (d[0] + dir[0] === 0 && d[1] + dir[1] === 0) return; const x = h[0] + d[0], y = h[1] + d[1]; if (hits(x, y)) return; const m = Math.abs(x - food[0]) + Math.abs(y - food[1]); if (m < bd) { bd = m; best = d; } });
      if (best) dir = best;
    }
    function step() {
      if (!player) auto();
      const h = snake[0], x = h[0] + dir[0], y = h[1] + dir[1];
      if (hits(x, y)) { dead = 6; return; }
      snake.unshift([x, y]);
      if (x === food[0] && y === food[1]) { score++; sc.textContent = pad2(score); spawn(); } else snake.pop();
    }
    function draw() {
      g.fillStyle = INK2; g.fillRect(0, 0, cvs.width, cvs.height);
      g.fillStyle = COL[3]; for (let x = 0; x < GW; x++) for (let y = 0; y < GH; y++) g.fillRect(x * CS + 6, y * CS + 6, 2, 2);
      g.strokeStyle = COL[0]; g.lineWidth = 2; g.strokeRect(food[0] * CS + 3, food[1] * CS + 3, CS - 6, CS - 6);
      snake.forEach((s, i) => { g.fillStyle = i === 0 ? COL[0] : COL[1]; g.fillRect(s[0] * CS + 1, s[1] * CS + 1, CS - 2, CS - 2); });
      if (dead) { g.fillStyle = 'rgba(11,11,10,.55)'; g.fillRect(0, 0, cvs.width, cvs.height); }
    }
    function setPlayer() { if (!player) { player = true; md.textContent = 'PLAYER'; } }
    wrap.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase(), m = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd' }[k];
      if (m) { e.preventDefault(); e.stopPropagation(); setPlayer(); steer(V[m]); }
    });
    wrap.addEventListener('pointerdown', (e) => {
      setPlayer(); wrap.focus({ preventScroll: true });
      const r = cvs.getBoundingClientRect(), tx = (e.clientX - r.left) / r.width * GW, ty = (e.clientY - r.top) / r.height * GH, h = snake[0], dx = tx - h[0] - .5, dy = ty - h[1] - .5;
      steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? V.r : V.l) : (dy > 0 ? V.d : V.u));
    });
    reset();
    return { key: 'snk', root, start() { player = false; md.textContent = 'AUTOPILOT'; dead = 0; lastStep = 0; reset(); }, stop() { wrap.blur(); }, touch() {},
      tick(now) {
        if (now - lastStep < 105) return; lastStep = now;
        if (dead) { dead--; if (!dead) reset(); else draw(); return; }
        step(); draw();
      } };
  }

  /* ---- git timeline ---- */
  function uiGit() {
    const root = el('div', 'hm-p hm-p--git');
    root.innerHTML = hdr('TIMELINE · main', 'HEAD') + '<div class="hm-gw"></div><div class="hm-gi" data-t="text"><b></b> <span></span></div>';
    const svg = mkS('svg', { viewBox: '0 0 640 180', class: 'hm-gsvg', role: 'img', 'aria-label': 'Git commit timeline with a merged feature branch' });
    const M = [[40, 60], [140, 60], [240, 60], [440, 60], [560, 60]], F = [[310, 130], [375, 130], [440, 130]];
    const path = (d) => { const p = mkS('path', { d, class: 'ln', 'data-t': 'path' }); svg.appendChild(p); return p; };
    path('M40 60H560'); path('M240 60C270 60 280 130 310 130'); path('M310 130H440'); path('M440 130C480 130 480 60 520 60');
    const ALL = M.concat(F), MSG = ['init: scaffold repo', 'feat: feed + sim', 'feat: sparkline', 'merge agent/ui → main', 'chore: release', 'feat: tiles', 'feat: badge', 'test: 12 cases'];
    const nodes = ALL.map((p, i) => {
      const g = mkS('g', { class: 'gc' + (i === 4 ? ' head' : ''), tabindex: '0', role: 'button', 'aria-label': 'Commit ' + (i + 1) + ' of 8', transform: 'translate(' + p[0] + ' ' + p[1] + ')' });
      g.appendChild(mkS('circle', { r: 14, class: 'hitc' })); g.appendChild(mkS('circle', { r: 6.5, class: 'dot', 'data-t': 'path' }));
      const t = mkS('text', { y: 28, 'text-anchor': 'middle', 'data-t': 'text' }); g.appendChild(t); svg.appendChild(g); return { g, t, i };
    });
    root.querySelector('.hm-gw').appendChild(svg);
    const info = root.querySelector('.hm-gi'), ib = info.querySelector('b'), is = info.querySelector('span');
    let shas = ALL.map(() => hex(7)), selI = 4, auto = 0;
    function sel(i) { selI = i; nodes.forEach((n) => n.g.classList.toggle('on', n.i === i)); ib.textContent = shas[i]; is.textContent = MSG[i] + ' · ' + (i + 1) * 3 + 'h ago'; }
    nodes.forEach((n) => { const go = () => { auto = 1e12; sel(n.i); }; n.g.addEventListener('click', go); n.g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); n.t.textContent = shas[n.i].slice(0, 5); });
    sel(4);
    return { key: 'git', root, setInst(i) { shas[4] = i.hash; nodes[4].t.textContent = i.hash.slice(0, 5); sel(4); }, start(now) { auto = (now || performance.now()) + 1500; sel(4); }, stop() {}, touch() { auto = 1e12; },
      tick(now) { if (reduced || now < auto || auto > 1e11) return; auto = now + 1300; sel((selI + 7) % 8); } };
  }

  /* ---- gauge cluster ---- */
  function uiGau() {
    const root = el('div', 'hm-p hm-p--gau'); root.innerHTML = hdr('STATION · KRDV-7', 'LIVE') + '<div class="hm-gg"></div>';
    const G = [
      { k: 'TEMP', u: [['°C', (v) => v, 0, 40, 1], ['°F', (v) => v * 1.8 + 32, 32, 104, 0]], v: 21, d: .4, lo: 0, hi: 40 },
      { k: 'WIND', u: [['KT', (v) => v, 0, 40, 0], ['KM/H', (v) => v * 1.852, 0, 74, 0]], v: 14, d: 1.2, lo: 0, hi: 40 },
      { k: 'PRESS', u: [['HPA', (v) => v, 980, 1040, 0], ['INHG', (v) => v * .02953, 28.9, 30.7, 2]], v: 1013, d: 1.4, lo: 980, hi: 1040 },
      { k: 'HUM', u: [['%', (v) => v, 0, 100, 0], ['DEW°C', (v) => v / 5, 0, 20, 1]], v: 58, d: 2, lo: 0, hi: 100 }
    ];
    const gw = root.querySelector('.hm-gg'), A0 = 150, SP = 240, R = 40;
    const pt = (a, r) => [60 + r * Math.cos(a * Math.PI / 180), 62 + r * Math.sin(a * Math.PI / 180)];
    const arc = (a0, a1) => { const p0 = pt(a0, R), p1 = pt(a1, R); return 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + 'A' + R + ' ' + R + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2); };
    function paintG(o) {
      const un = o.u[o.ui], f = clamp((un[1](o.v) - un[2]) / (un[3] - un[2]), 0, 1);
      o.val.setAttribute('stroke-dasharray', (f * 100).toFixed(1) + ' 100'); o.nd.setAttribute('transform', 'translate(60 62) rotate(' + (A0 + f * SP).toFixed(1) + ')');
      o.vt.textContent = un[1](o.v).toFixed(un[4]);
    }
    G.forEach((o) => {
      o.ui = 0; const b = el('button', 'hm-gauge'); b.type = 'button'; b.setAttribute('data-t', 'box'); b.setAttribute('aria-label', o.k + ' gauge, click to change unit');
      b.innerHTML = '<svg viewBox="0 0 120 96"><path class="bg" d="' + arc(A0, A0 + SP) + '" data-t="path"/><path class="val" d="' + arc(A0, A0 + SP) + '" pathLength="100"/><g class="nd"><line x1="0" y1="0" x2="' + (R - 8) + '" y2="0"/></g><circle cx="60" cy="62" r="3"/></svg><b class="v" data-t="text">0</b><span class="k" data-t="text">' + o.k + ' · <u>' + o.u[0][0] + '</u></span>';
      o.b = b; o.val = b.querySelector('.val'); o.nd = b.querySelector('.nd'); o.vt = b.querySelector('.v'); o.ut = b.querySelector('u');
      b.addEventListener('click', () => { o.ui = (o.ui + 1) % o.u.length; o.ut.textContent = o.u[o.ui][0]; paintG(o); });
      gw.appendChild(b);
    });
    G.forEach(paintG);
    let lastT = 0;
    return { key: 'gau', root, start() { lastT = 0; }, stop() {}, touch() {},
      tick(now) { if (now - lastT < 120) return; lastT = now; G.forEach((o) => { o.v = clamp(o.v + (Math.random() - .5) * o.d + (Math.sin(now / 2600 + o.d * 9) * o.d) * .08, o.lo, o.hi); paintG(o); }); } };
  }

  const UIS = [uiTel(), uiPal(), uiGra(), uiRad(), uiKan(), uiEq(), uiFrm(), uiSnk(), uiGit(), uiGau()];
  UIS.forEach((u) => { u.root.classList.add('hm-uiwrap'); u.root.style.display = 'none'; uiBox.appendChild(u.root); });
  const uiOf = (k) => UIS.filter((u) => u.key === k)[0];

  /* ==========================================================================
     EDITOR — panes with a line model
     ========================================================================== */
  const PN = []; const caret = el('span', 'hm-caret');
  function setPanes(n, titles) {
    panesEl.textContent = ''; PN.length = 0; panesEl.dataset.n = n;
    for (let i = 0; i < n; i++) {
      const box = el('div', 'hm-pane'), t = el('div', 'hm-pane__t'), ls = el('div', 'hm-lines'); t.textContent = (titles && titles[i]) || '';
      box.appendChild(t); box.appendChild(ls); panesEl.appendChild(box);
      PN.push({ box, t, ls, doc: [], els: [], keys: [], caret: -1 });
    }
  }
  function paint(pn) {
    const doc = pn.doc;
    while (pn.els.length < doc.length) { const d = el('div', 'hm-ln'), n = el('span', 'hm-n', String(pn.els.length + 1)), t = el('span', 'hm-t'); d.appendChild(n); d.appendChild(t); pn.ls.appendChild(d); pn.els.push({ d, t }); pn.keys.push(null); }
    while (pn.els.length > doc.length) { pn.els.pop().d.remove(); pn.keys.pop(); }
    for (let i = 0; i < doc.length; i++) {
      const L = doc[i], k = L.t + '|' + (L.c || '') + '|' + (L.sq ? L.sq.join(',') : '');
      if (pn.keys[i] !== k) { pn.keys[i] = k; pn.els[i].d.className = 'hm-ln' + (L.c ? ' ' + L.c : ''); pn.els[i].t.innerHTML = lineHTML(L.t, L.sq); }
    }
    if (pn.caret >= 0 && pn.els[pn.caret]) { pn.els[pn.caret].t.appendChild(caret); H.ln.textContent = pn.caret + 1; H.col.textContent = doc[pn.caret].t.length + 1; }
  }
  function paintAll() { PN.forEach(paint); }
  function noCaret() { PN.forEach((pn) => { pn.caret = -1; }); if (caret.parentNode) caret.remove(); }
  const P0 = () => PN[0];
  function mkDoc(lines) { return lines.map((t) => ({ t })); }
  function lineEls() { const a = []; PN.forEach((pn) => pn.els.forEach((o) => a.push(o.d))); return a; }

  /* ---------- HUD / chips / log / status / drawer ---------- */
  const HUD = { tokens: 0, ctx: 0, tps: 0, el: 0, shown: {}, _acc: 0 };
  function setTxt(k, node, v) { if (HUD.shown[k] !== v) { HUD.shown[k] = v; node.textContent = v; } }
  function hudDraw() {
    setTxt('tok', H.tok, fmt(HUD.tokens)); setTxt('tps', H.tps, String(Math.round(HUD.tps)));
    setTxt('ctx', H.ctx, (HUD.ctx / 1000).toFixed(1) + 'k'); setTxt('el', H.el, mmss(HUD.el));
    const w = (HUD.ctx / 200000).toFixed(4); if (HUD.shown.w !== w) { HUD.shown.w = w; H.cbar.style.transform = 'scaleX(' + w + ')'; }
  }
  function addTokens(n, model) { HUD.tokens += model ? n : 0; HUD.ctx += n; HUD._acc += model ? n : 0; }
  const chipMap = {};
  function setChips(names) {
    chipsEl.textContent = ''; for (const k in chipMap) delete chipMap[k];
    names.forEach((n) => { const i = el('i', '', esc(n) + '<b>0</b>'); chipsEl.appendChild(i); chipMap[n] = { e: i, b: i.querySelector('b'), n: 0 }; });
  }
  function chip(k, n) { const c = chipMap[k]; if (!c) return; c.n += (n == null ? 1 : n); c.b.textContent = c.n; c.e.classList.remove('fire'); void c.e.offsetWidth; c.e.classList.add('fire'); }
  function logEv(txt, cls) {
    const li = el('li', cls || '', '<i>' + mmss(HUD.el) + '</i><span></span>'); li.lastChild.textContent = txt; logList.appendChild(li);
    while (logList.children.length > 14) logList.removeChild(logList.firstChild);
    if (reduced) li.classList.add('in'); else requestAnimationFrame(() => li.classList.add('in'));
  }
  function status(txt, car) { statusEl.innerHTML = '<span>agent</span> ▸ <b></b>' + (car ? '<i class="hm-scar"></i>' : ''); statusEl.querySelector('b').textContent = txt; }
  function setTabs(names, active) {
    tabsEl.textContent = '';
    names.forEach((n, i) => { const t = el('span', 'hm-tab' + (i === (active == null ? names.length - 1 : active) ? ' on' : ''), '<i class="hm-unsaved on"></i><b></b>'); t.querySelector('b').textContent = n; tabsEl.appendChild(t); });
  }
  function tabsSaved() { tabsEl.querySelectorAll('.hm-unsaved').forEach((u) => u.classList.remove('on')); }
  function drOpen(title) { DR.el.classList.add('on'); codeBox.classList.add('dr'); DR.h.textContent = title; drLines([]); drBar(-1); }
  function drClose() { DR.el.classList.remove('on'); codeBox.classList.remove('dr'); }
  function drLines(arr) { const k = arr.map((a) => (a[1] || '') + a[0]).join('\n'); if (k === DR.key) return; DR.key = k; DR.b.innerHTML = arr.map((a) => '<div class="' + (a[1] || '') + '">' + esc(a[0]) + '</div>').join(''); }
  function drBar(p) { DR.barW.style.display = p < 0 ? 'none' : ''; DR.bar.style.transform = 'scaleX(' + clamp(p, 0, 1) + ')'; }
  function showTip(html) {
    const sq = codeBox.querySelector('.hm-sq'); if (!sq) return; const r = sq.getBoundingClientRect(), m = main.getBoundingClientRect();
    tip.innerHTML = html; tip.style.left = clamp(r.left - m.left - 20, 8, Math.max(8, m.width - 340)) + 'px'; tip.style.top = (r.bottom - m.top + 8) + 'px'; tip.classList.add('on');
  }
  const hideTip = () => tip.classList.remove('on');

  /* ==========================================================================
     BEATS — building blocks for stories
     ========================================================================== */
  let S;   // phase state (assigned below)
  function typer(pi, idx0, lines, cps, o) {
    o = o || {}; let prev = 0, lastEdit = -9;
    const total = lines.reduce((a, l) => a + l.length + 1, 0);
    return { dur: Math.max(350, total / cps * 1000),
      s() { const pn = PN[pi]; pn.doc.splice.apply(pn.doc, [idx0, 0].concat(lines.map(() => ({ t: '' })))); prev = 0; status('writing ' + (o.name || ''), true); },
      u(p) {
        const pn = PN[pi], q = clamp(p + Math.sin(p * 46) * .012, 0, 1), n = Math.floor(total * q); let off = 0, cl = 0;
        for (let k = 0; k < lines.length; k++) { const c = clamp(n - off, 0, lines[k].length); pn.doc[idx0 + k].t = lines[k].slice(0, c); if (n >= off) cl = k; off += lines[k].length + 1; }
        pn.caret = idx0 + cl; addTokens((n - prev) / 3.1, true); prev = n; paint(pn);
        if (o.chip !== false && cl % 5 === 3 && cl !== lastEdit) { lastEdit = cl; chip('edit'); }
      },
      e() { const pn = PN[pi]; lines.forEach((l, k) => { pn.doc[idx0 + k].t = l; }); pn.caret = -1; if (caret.parentNode) caret.remove(); paint(pn); } };
  }
  const wait = (ms, s) => ({ dur: ms, s: s || null, u: null, e: null });
  const act = (fn) => ({ dur: 1, s: fn, u: null, e: null });
  function editLine(pi, li, from, to, dur) {
    let a, pre, post;
    return { dur: dur || 1100,
      s() { const L = PN[pi].doc[li], orig = L.t; a = orig.indexOf(from); pre = orig.slice(0, a); post = orig.slice(a + from.length); L.c = 'hit'; L.sq = null; },
      u(p) { const pn = PN[pi], L = pn.doc[li]; let t; if (p < .45) t = pre + from.slice(0, Math.floor(from.length * (1 - p / .45))) + post; else t = pre + to.slice(0, Math.ceil(to.length * ((p - .45) / .55))) + post; L.t = t; L.c = 'hit'; pn.caret = li; paint(pn); },
      e() { const pn = PN[pi], L = pn.doc[li]; L.t = pre + to + post; L.c = ''; pn.caret = -1; if (caret.parentNode) caret.remove(); paint(pn); addTokens(40, true); } };
  }
  function streamB(title, lines, dur, o) {
    o = o || {};
    return { dur, s() { drOpen(title); if (o.chip) chip(o.chip); if (o.log) logEv(o.log, o.cls); if (o.status) status(o.status, false); addTokens(lines.length * 30, false); },
      u(p) { const k = Math.min(lines.length, Math.ceil(p * lines.length * 1.0001)); drLines(lines.slice(0, k)); if (o.bar) drBar(p); if (o.each) o.each(p); },
      e() { drLines(lines); if (o.bar) drBar(1); if (o.end) o.end(); } };
  }
  function messify(l) { if (!l.trim()) return l; return l.replace(/"/g, "'").replace(/^(\s*)/, (m, s) => ' '.repeat(Math.max(0, s.length + pick([0, 0, 1, 3, 5, -1, 2])))); }

  /* ---------- the stories ---------- */
  const STORIES = {
    fail(ep, I) {
      const bug = I.code.slice(); bug[8] = bug[8].replace('t.alt', 't.altitude');
      const k = I.tests, f = ri(1, k - 2);
      const run = (p, pass) => {
        const d = []; const shown = Math.floor(clamp(p / .55, 0, 1) * k);
        for (let i = 0; i < shown; i++) d.push(!pass && i === f ? 'x' : '·');
        const L = [['RUN  ' + ep.file.replace('.tsx', '.test.tsx'), 'dim'], [d.join(' ') || ' ', pass ? 'ok' : '']];
        if (!pass && p > .6) { L.push(['✕ Telemetry › renders ALT stat', 'err']); L.push(['  Expected: 12480   Received: undefined', 'dim']); }
        if (!pass && p > .8) L.push(['  at Telemetry (' + I.file + ':9:21)', 'trace']);
        if (pass && p > .6) L.push(['Tests: ' + k + ' passed, 0 failed', 'ok']);
        return L;
      };
      return [
        { dur: 800, s() { setPanes(1); setTabs([I.file]); status('reading ' + I.read, false); chip('read_file'); logEv('read_file  ' + I.read); addTokens(3100, false); } },
        typer(0, 0, bug, I.cps, { name: I.file }),
        { dur: 2300, s() { chip('run tests'); logEv('run  npm test'); drOpen('$ npm test'); status('running tests…', false); }, u(p) { drLines(run(p, false)); }, e() { logEv('1 failed · ✕ renders ALT stat', 'warn'); } },
        { dur: 1500, s() { PN[0].doc[8].c = 'hit'; paint(PN[0]); chip('read_file'); status('reading the stack trace', false); logEv('stack trace → Telemetry.tsx:9  t.altitude is undefined', 'warn'); }, u(p) { const L = run(1, false); if (p > .5) L[4] = [L[4][0], 'trace sel']; drLines(L); } },
        editLine(0, 8, 't.altitude', 't.alt', 1200),
        { dur: 1700, s() { chip('run tests'); logEv('run  npm test  → green'); drOpen('$ npm test'); status('re-running tests', false); }, u(p) { drLines(run(p, true)); }, e() { drClose(); } }
      ];
    },
    tserr(ep, I) {
      const bug = I.code.slice(); bug[12] = bug[12].replace('{5}', '"5"');
      const at = bug[12].indexOf('"5"');
      return [
        { dur: 800, s() { setPanes(1); setTabs([I.file]); status('reading ' + I.read, false); chip('read_file'); logEv('read_file  ' + I.read); addTokens(2800, false); } },
        typer(0, 0, bug, I.cps, { name: I.file }),
        streamB('$ tsc --noEmit', [[I.file + '(13,' + (at + 1) + '): error TS2322:', 'err'], ["  Type 'string' is not assignable to type 'number'.", 'dim'], ['', ''], ['Found 1 error.', 'err']], 1500, { chip: 'tsc', log: 'tsc  → 1 error (TS2322)', cls: 'warn', status: 'type-checking…', each(p) { const L = PN[0].doc[12]; if (p > .35 && !L.sq) { L.sq = [at, at + 3]; paint(PN[0]); } } }),
        { dur: 1500, s() { status('hovering the error', false); logEv('hover  line 13 · limit expects number'); showTip('<b>TS2322</b> Type &#39;string&#39; is not assignable to type &#39;number&#39;.<em>Quick fix ▸ replace "5" with {5}</em>'); }, e() { hideTip(); } },
        editLine(0, 12, '"5"', '{5}', 1000),
        streamB('$ tsc --noEmit', [['Found 0 errors.', 'ok']], 800, { chip: 'tsc', log: 'tsc  → clean ✓', cls: 'ok', end() { drClose(); } })
      ];
    },
    conflict(ep, I) {
      const c = I.code, theirs = c.slice(2, 6), ours = ['const nodes = ["plan", "js", "verify"];'];
      const doc = c.slice(0, 2).concat(['<<<<<<< HEAD'], ours, ['======='], theirs, ['>>>>>>> ' + I.branch], c.slice(6));
      const cls = (i) => (i === 2 || i === 4 || i === 9) ? 'cm' : (i === 3 ? 'co' : ((i >= 5 && i <= 8) ? 'ct' : ''));
      const delLine = (idx, ms, log) => ({ dur: ms, s() { PN[0].doc[idx].c = 'del'; paint(PN[0]); if (log) logEv(log); }, e() { PN[0].doc.splice(idx, 1); paint(PN[0]); } });
      return [
        { dur: 700, s() { setPanes(1); setTabs([I.file]); status('reading ' + I.read, false); chip('read_file'); logEv('read_file  ' + I.read); addTokens(2500, false); } },
        typer(0, 0, c, I.cps, { name: I.file }),
        streamB('$ git merge ' + I.branch, [['Auto-merging ' + I.file, 'dim'], ['CONFLICT (content): Merge conflict in', 'err'], ['  ' + I.file, 'err'], ['Automatic merge failed; fix conflicts and commit.', 'err']], 1700, { chip: 'git merge', log: 'git merge  → CONFLICT in ' + ep.file, cls: 'warn', status: 'merge conflict' }),
        { dur: 900, s() { drClose(); status('resolving conflict', false); const pn = PN[0]; pn.doc = doc.map((t, i) => ({ t, c: cls(i) })); paint(pn); logEv('conflict  HEAD (1 line) vs incoming (4 lines)', 'warn'); } },
        { dur: 1100, s() { logEv('compare both sides → keep incoming nodes[] (6 entries)'); chip('edit'); status('comparing both sides', false); } },
        delLine(2, 420, null), delLine(2, 420, 'resolve  drop HEAD side'), delLine(2, 420, null),
        { dur: 600, s() { const pn = PN[0]; pn.doc.forEach((L) => { if (L.c === 'ct') L.c = ''; }); const i = pn.doc.findIndex((L) => L.t.indexOf('>>>>>>>') === 0); if (i >= 0) pn.doc[i].c = 'del'; paint(pn); }, e() { const pn = PN[0]; const i = pn.doc.findIndex((L) => L.t.indexOf('>>>>>>>') === 0); if (i >= 0) pn.doc.splice(i, 1); paint(pn); logEv('conflict resolved · git add', 'ok'); } }
      ];
    },
    refactor(ep, I) {
      const old = ep.old, nw = I.code;
      return [
        { dur: 700, s() { setPanes(1); setTabs([I.file]); status('reading ' + I.file, false); chip('read_file'); logEv('read_file  ' + I.file + '  (' + old.length + ' lines)'); addTokens(2200, false); P0().doc = mkDoc(old); paint(P0()); } },
        wait(900, () => { status('this loop can be declarative', false); logEv('plan  replace loop with .map()'); }),
        { dur: 1100, s() { chip('refactor'); status('selecting Radar()', false); logEv('select  Radar()  lines 1–' + old.length); }, u(p) { const pn = P0(), k = Math.floor(p * old.length); pn.doc.forEach((L, i) => { L.c = i <= k ? 'sel' : ''; }); paint(pn); } },
        { dur: 1900, s() { status('rewriting in place', true); },
          u(p) { const pn = P0(), m = Math.max(old.length, nw.length); const out = [];
            for (let i = 0; i < m; i++) { const q = clamp(p * 1.5 - i / m * .5, 0, 1); let t; if (i < nw.length) { const kk = Math.floor(q * nw[i].length); t = nw[i].slice(0, kk) + (old[i] ? old[i].slice(kk) : ''); } else t = old[i].slice(0, Math.ceil(old[i].length * (1 - q))); out.push({ t, c: 'sel' }); }
            pn.doc = out; pn.caret = Math.min(nw.length - 1, Math.floor(p * m)); paint(pn); addTokens(6, true); },
          e() { const pn = P0(); pn.doc = mkDoc(nw); pn.caret = -1; if (caret.parentNode) caret.remove(); paint(pn); bdg.textContent = '−' + (old.length - nw.length) + ' LINES'; bdg.classList.add('on'); logEv('refactor  −' + (old.length - nw.length) + ' lines · behaviour unchanged', 'ok'); chip('edit'); } },
        wait(900)
      ];
    },
    deps(ep, I) {
      const pk = ['@dnd/core', '@dnd/sortable', 'tslib', 'nanoid', 'use-sync-external-store'];
      const lines = [['npm http fetch GET 200 registry/' + pk[0] + ' ' + ri(20, 90) + 'ms', 'dim']];
      for (let i = 0; i < 14; i++) lines.push([pick(['npm http fetch GET 200 ', 'reify:', 'idealTree: ', 'cache hit ']) + pick(pk) + (i % 3 ? '' : ' ' + ri(12, 180) + 'ms'), 'dim']);
      lines.push(['added 4 packages, audited ' + ri(380, 620) + ' in ' + ri(2, 4) + 's', 'ok']);
      const diff = [['package-lock.json', 'dim'], ['+  "node_modules/@dnd/core": {', 'add'], ['+    "version": "3.4.1",', 'add'], ['+    "integrity": "sha512-' + hex(8) + '…"', 'add'], ['-  "node_modules/tslib": "2.5.0"', 'del'], ['+  "node_modules/tslib": "2.6.2"', 'add']];
      return [
        { dur: 700, s() { setPanes(1); setTabs(['package.json']); status('need a drag-and-drop dependency', false); chip('edit', 0); logEv('read_file  package.json'); P0().doc = mkDoc(['{', '  "dependencies": {', '    "react": "^18.3.0"', '  }', '}']); paint(P0()); } },
        streamB('$ npm install @dnd/core', lines, 2300, { chip: 'npm install', log: 'npm install  @dnd/core', status: 'installing @dnd/core', bar: true }),
        streamB('lockfile diff', diff, 1500, { log: 'lockfile  +3 −1', status: 'reviewing lockfile diff', end() { PN[0].doc = mkDoc(['{', '  "dependencies": {', '    "@dnd/core": "^3.4.1",', '    "react": "^18.3.0"', '  }', '}']); PN[0].doc[2].c = 'hit'; paint(PN[0]); } }),
        { dur: 800, s() { drClose(); chip('edit'); logEv('edit  package.json  +1'); }, e() { setTabs([I.file]); P0().doc = []; paint(P0()); } },
        typer(0, 0, I.code, I.cps, { name: I.file })
      ];
    },
    lint(ep, I) {
      const clean = I.code, messy = clean.map(messify); const bad = []; clean.forEach((l, i) => { if (l !== messy[i]) bad.push(i); });
      const msgs = bad.slice(0, 6).map((i) => ['  ' + (i + 1) + ':1  error  ' + (messy[i].indexOf("'") >= 0 ? 'Strings must use doublequote   quotes' : 'Expected indentation of ' + (clean[i].search(/\S|$/)) + ' spaces   indent'), 'err']);
      return [
        { dur: 700, s() { setPanes(1); setTabs([I.file]); status('quick draft first', false); logEv('edit  ' + I.file + '  (draft)'); addTokens(1200, false); } },
        typer(0, 0, messy, I.cps * 1.25, { name: I.file }),
        streamB('$ eslint ' + I.dir + ' --fix', [['/' + I.file, 'dim']].concat(msgs, [['✖ ' + bad.length + ' problems (' + bad.length + ' errors, 0 warnings)', 'err']]), 1700, { chip: 'lint', log: 'eslint  → ' + bad.length + ' style errors', cls: 'warn', status: 'linting', each(p) { if (p > .4) { const pn = P0(); bad.forEach((i) => { if (!pn.doc[i].sq) pn.doc[i].sq = [messy[i].search(/\S|$/), messy[i].length]; }); paint(pn); } } }),
        { dur: 2300, s() { chip('format'); logEv('format  prettier --write  (' + bad.length + ' lines)'); status('formatting', false); sweep.style.opacity = 1; drOpen('$ prettier --write'); drLines([['reflowing ' + I.file + '…', 'dim']]); },
          u(p) { const pn = P0(), n = clamp(p / .88, 0, 1) * clean.length, k = Math.floor(n);
            pn.doc.forEach((L, i) => { if (i < k && L.t !== clean[i]) { L.t = clean[i]; L.sq = null; L.c = 'chk'; } });
            if (pn.els[0]) { const m = main.getBoundingClientRect(), r0 = pn.els[0].d.getBoundingClientRect(); sweep.style.transform = 'translateY(' + (r0.top - m.top + n * (r0.height || 22)).toFixed(1) + 'px)'; }
            paint(pn); },
          e() { const pn = P0(); pn.doc.forEach((L, i) => { L.t = clean[i]; L.sq = null; L.c = ''; }); paint(pn); sweep.style.opacity = 0; drLines([['✔ ' + bad.length + ' lines reformatted', 'ok']]); } },
        wait(600, () => { drClose(); })
      ];
    },
    multi(ep, I) {
      const F = ep.files, tabs = [];
      return [
        { dur: 700, s() { setPanes(1); tabs.length = 0; tabs.push('rules.ts'); setTabs(tabs); chip('read_file'); logEv('read_file  ' + I.read); status('rules first, then the form', false); addTokens(2400, false); } },
        typer(0, 0, F[0].c, I.cps, { name: 'rules.ts' }),
        act(() => { logEv('open  form.css'); chip('open'); tabs.push('form.css'); setTabs(tabs); P0().doc = []; paint(P0()); }),
        typer(0, 0, F[1].c, I.cps, { name: 'form.css' }),
        act(() => { logEv('open  ' + ep.file); chip('open'); tabs.push(I.file); setTabs(tabs); P0().doc = []; paint(P0()); }),
        typer(0, 0, I.code, I.cps, { name: I.file }),
        { dur: 1700, s() { chip('open'); logEv('split view  rules.ts ↔ ' + ep.file); status('cross-checking rules.ts against Form.tsx', false); setPanes(2, ['rules.ts', ep.file]); PN[0].doc = mkDoc(F[0].c); PN[1].doc = mkDoc(I.code); paintAll(); },
          u(p) { PN[0].doc.forEach((L, i) => { L.c = (i === 1 || i === 2) && p > .15 ? 'sel' : ''; }); PN[1].doc.forEach((L, i) => { L.c = i === 0 && p > .45 ? 'sel' : ''; }); paintAll(); },
          e() { logEv('rules match imports ✓', 'ok'); } },
        act(() => { setPanes(1); P0().doc = mkDoc(I.code); paint(P0()); setTabs([I.file]); })
      ];
    },
    grep(ep, I) {
      const hits = [['src/hooks/useKeys.ts:14:export function useKeys(onKey) {', ''], ['src/game/Menu.tsx:9:  useKeys(menuKeys);', 'dim'], ['src/game/Pause.tsx:21:  useKeys(pauseKeys);', 'dim'], ['src/ui/Palette.tsx:33:  // useKeys not needed', 'dim'], ['src/game/loop.ts:7:import { useKeys } from "../hooks";', 'dim'], ['tests/keys.test.ts:4:describe("useKeys", () => {', 'dim']];
      return [
        { dur: 700, s() { setPanes(1); setTabs([I.file]); status('does a key handler already exist?', false); logEv('plan  reuse existing key handling if any'); } },
        streamB('$ grep -rn "useKeys" src/ tests/', hits, 1900, { chip: 'grep', log: 'grep  "useKeys" → ' + hits.length + ' hits', status: 'searching the codebase' }),
        { dur: 1100, s() { chip('read_file'); status('opening the first hit', false); logEv('open  src/hooks/useKeys.ts:14'); }, u(p) { drLines(hits.map((h, i) => [h[0], i === 0 && p > .3 ? 'sel' : h[1]])); } },
        act(() => { drClose(); setTabs(['src/hooks/useKeys.ts']); P0().doc = []; paint(P0()); }),
        typer(0, 0, ep.hook, 160, { name: 'src/hooks/useKeys.ts', chip: false }),
        wait(900, () => { logEv('reuse  useKeys(onKey) for steering'); status('good, reuse it', false); }),
        act(() => { setTabs([I.file]); P0().doc = []; paint(P0()); }),
        typer(0, 0, I.code, I.cps, { name: I.file })
      ];
    },
    fork(ep, I) {
      const M = ep.minis; const rates = [rnd(.8, 1.1), rnd(.55, .8), rnd(.7, .95)];
      const prev = [0, 0, 0];
      const tot = M.map((m) => m.c.reduce((a, l) => a + l.length + 1, 0));
      return [
        { dur: 900, s() { setPanes(1); setTabs([I.file]); status('splitting the work', false); chip('spawn', 0); logEv('plan  3 independent files → fork'); addTokens(1800, false); } },
        { dur: 700, s() { chip('spawn', 3); logEv('spawn  sub-agents: log · commit · css', 'ok'); status('spawned 3 sub-agents', false); setPanes(3, M.map((m) => m.n + '  ▸ writing')); PN.forEach((pn) => { pn.doc = [{ t: '' }]; paint(pn); }); } },
        { dur: Math.max.apply(null, tot) / (I.cps * .62) * 1000,
          u(p) { M.forEach((m, i) => { const pn = PN[i], q = clamp(p * rates[i] * 1.25, 0, 1), n = Math.floor(tot[i] * q); let off = 0; const doc = []; m.c.forEach((l) => { const c = clamp(n - off, 0, l.length); if (n >= off) doc.push({ t: l.slice(0, c) }); off += l.length + 1; }); pn.doc = doc.length ? doc : [{ t: '' }]; pn.caret = pn.doc.length - 1; paint(pn); addTokens((n - prev[i]) / 3.1, true); prev[i] = n; pn.t.textContent = m.n + (q >= 1 ? '  ✓ done' : '  ▸ writing'); }); if (Math.random() < .03) chip('edit'); },
          e() { M.forEach((m, i) => { PN[i].doc = mkDoc(m.c); PN[i].t.textContent = m.n + '  ✓ done'; paint(PN[i]); }); noCaret(); logEv('3 sub-agents finished ✓', 'ok'); } },
        { dur: 1100, s() { chip('merge'); status('merging 3 branches', false); logEv('merge  log + commit + css → ' + ep.file); PN.forEach((pn) => pn.box.classList.add('merging')); } },
        act(() => { setPanes(1); setTabs([I.file]); }),
        typer(0, 0, I.code, I.cps * 1.6, { name: I.file, chip: false })
      ];
    },
    rethink(ep, I) {
      const hack = ep.hack; let removed = 0;
      return [
        { dur: 700, s() { setPanes(1); setTabs([I.file]); status('first idea', false); chip('edit'); logEv('read_file  ' + I.read); addTokens(2000, false); } },
        typer(0, 0, hack, I.cps * 1.3, { name: I.file }),
        wait(900, () => { status('hmm, that re-renders everything every 100 ms', false); logEv('rethinking: simpler approach', 'warn'); }),
        { dur: 1000, s() { chip('undo'); status('backing out', false); removed = hack.reduce((a, l) => a + l.length + 1, 0); },
          u(p) { const pn = P0(), keep = Math.floor(removed * (1 - p)); let off = 0; const doc = []; hack.forEach((l) => { const c = clamp(keep - off, 0, l.length); if (keep >= off) doc.push({ t: l.slice(0, c) }); off += l.length + 1; }); pn.doc = doc.length ? doc : [{ t: '' }]; pn.caret = pn.doc.length - 1; paint(pn); },
          e() { const pn = P0(); pn.doc = []; pn.caret = -1; paint(pn); if (caret.parentNode) caret.remove(); logEv('undo  −' + hack.length + ' lines'); } },
        wait(500, () => { status('declarative: one hook, one component', false); logEv('plan  useSensors() + <Gauge/> per sensor'); }),
        typer(0, 0, I.code, I.cps, { name: I.file })
      ];
    }
  };

  /* ==========================================================================
     PARTICLES — code characters become the interface
     ========================================================================== */
  const PT = { n: 0, sx: null, sy: null, tx: null, ty: null, dl: null, ox: null, oy: null, ch: null, co: null, w: 0, h: 0, dpr: 1, g: null };
  function sizeFx() {
    const r = main.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, 2);
    PT.w = Math.round(r.width); PT.h = Math.round(r.height); PT.dpr = dpr;
    fx.width = PT.w * dpr; fx.height = PT.h * dpr; PT.g = fx.getContext('2d'); PT.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function measureCw(pane) {
    const pr = el('span', 'hm-probe', '0000000000000000000000000000000000000000'); const t = pane.els[0] && pane.els[0].t;
    (t || pane.ls).appendChild(pr); const w = pr.getBoundingClientRect().width / 40; pr.remove(); return w;
  }
  function buildParticles(ui) {
    sizeFx(); const m = main.getBoundingClientRect(); const src = [];
    PN.forEach((pn) => {
      if (!pn.els.length) return; const cw = measureCw(pn);
      pn.doc.forEach((L, i) => {
        const o = pn.els[i]; if (!o) return; const r = o.d.getBoundingClientRect(), tr = o.t.getBoundingClientRect(), y = r.top - m.top + r.height / 2, x0 = tr.left - m.left;
        const toks = tokenize(L.t); let col = 0;
        toks.forEach((tk) => { for (let k = 0; k < tk.t.length; k++, col++) { const c = tk.t[k]; if (c === ' ') continue; src.push({ x: x0 + (col + .5) * cw, y, c, k: COLIDX[tk.c] }); } });
      });
    });
    const tgt = []; const step = isNarrow() ? 8 : 6;
    ui.root.querySelectorAll('[data-t]').forEach((n) => {
      const kind = n.getAttribute('data-t');
      if (kind === 'path') {
        if (!n.getTotalLength) return; const len = n.getTotalLength(), ctm = n.getScreenCTM(), svg = n.ownerSVGElement; if (!ctm || !svg || !len) return;
        for (let d = 0; d <= len; d += step * .9) { const pt = svg.createSVGPoint(), q = n.getPointAtLength(d); pt.x = q.x; pt.y = q.y; const s = pt.matrixTransform(ctm); tgt.push({ x: s.x - m.left, y: s.y - m.top }); }
        return;
      }
      const r = n.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      const x = r.left - m.left, y = r.top - m.top;
      if (kind === 'box') {
        for (let d = 0; d < r.width; d += step) { tgt.push({ x: x + d, y }); tgt.push({ x: x + d, y: y + r.height }); }
        for (let d = step; d < r.height - step * .5; d += step) { tgt.push({ x, y: y + d }); tgt.push({ x: x + r.width, y: y + d }); }
      } else { const rows = r.height > 26 ? 2 : 1; for (let rr = 0; rr < rows; rr++) for (let d = 0; d < r.width; d += step * .75) tgt.push({ x: x + d, y: y + r.height * (rows === 1 ? .5 : (rr + 1) / 3) }); }
    });
    if (!src.length || !tgt.length) return false;
    const key = (a) => a.y + a.x * .35; src.sort((a, b) => key(a) - key(b)); tgt.sort((a, b) => key(a) - key(b));
    const cap = isNarrow() ? 650 : 1250, n = Math.min(cap, Math.max(src.length, tgt.length)); PT.n = n;
    PT.sx = new Float32Array(n); PT.sy = new Float32Array(n); PT.tx = new Float32Array(n); PT.ty = new Float32Array(n); PT.dl = new Float32Array(n); PT.ox = new Float32Array(n); PT.oy = new Float32Array(n); PT.ch = new Array(n); PT.co = new Uint8Array(n);
    for (let j = 0; j < n; j++) {
      const s = src[Math.floor(j * src.length / n)], t = tgt[Math.floor(j * tgt.length / n)]; const jx = src.length < n ? (Math.random() - .5) * 8 : 0;
      PT.sx[j] = s.x + jx; PT.sy[j] = s.y; PT.tx[j] = t.x; PT.ty[j] = t.y; PT.ch[j] = s.c; PT.co[j] = s.k; PT.dl[j] = (j / n) * .38 + Math.random() * .06;
      const dx = t.x - s.x, dy = t.y - s.y, dd = Math.hypot(dx, dy) || 1, sw = (Math.random() - .5) * 150; PT.ox[j] = -dy / dd * sw; PT.oy[j] = dx / dd * sw;
    }
    return true;
  }
  function drawParticles(p) {
    const g = PT.g; if (!g) return; g.clearRect(0, 0, PT.w, PT.h); if (!PT.n || p <= .005 || p >= .999) return;
    const fade = 1 - smooth((p - .84) / .16);
    g.font = '12px "IBM Plex Mono", ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; let last = -1;
    for (let j = 0; j < PT.n; j++) {
      const lt = clamp((p - PT.dl[j]) / .58, 0, 1), e = ease(lt), sw = Math.sin(Math.PI * e);
      const x = lerp(PT.sx[j], PT.tx[j], e) + PT.ox[j] * sw, y = lerp(PT.sy[j], PT.ty[j], e) + PT.oy[j] * sw;
      if (PT.co[j] !== last) { last = PT.co[j]; g.fillStyle = COL[last]; }
      g.globalAlpha = (lt > 0 && lt < 1 ? .55 + .45 * sw : 1) * fade;
      if (lt > .86) g.fillRect(x - 1, y - 1, 2.2, 2.2); else g.fillText(PT.ch[j], x, y);
    }
    g.globalAlpha = 1;
  }
  function clearFx() { if (PT.g) PT.g.clearRect(0, 0, PT.w, PT.h); }

  /* ==========================================================================
     TRANSITIONS — code → interface (update(q): 0 = code, 1 = interface)
     ========================================================================== */
  function resetTr() {
    lineEls().forEach((d) => { d.style.transform = ''; d.style.opacity = ''; d.style.clipPath = ''; });
    codeBox.style.opacity = ''; codeBox.style.clipPath = ''; codeBox.style.perspective = ''; codeBox.style.transform = '';
    uiBox.style.opacity = 0; uiBox.style.clipPath = ''; uiBox.style.transform = '';
    UIS.forEach((u) => { u.root.style.transform = ''; u.root.style.opacity = ''; Array.prototype.forEach.call(u.root.children, (c) => { c.style.transform = ''; c.style.opacity = ''; }); });
    sweep.style.opacity = 0; clearFx(); PT.n = 0;
  }
  const TR = {
    particles: { dur: 1900, start(ui) { return buildParticles(ui); },
      update(q) { drawParticles(q); uiBox.style.opacity = smooth((q - .66) / .34).toFixed(3); codeBox.style.opacity = lerp(1, .08, smooth(q / .25)).toFixed(3); } },
    fold: { dur: 1600, start() { return true; },
      update(q) {
        const ls = lineEls(), n = ls.length || 1; codeBox.style.perspective = '700px';
        ls.forEach((d, i) => { const t = clamp((q * 1.7 - (i / n) * .7) / .45, 0, 1); d.style.transformOrigin = '50% 0'; d.style.transform = t ? 'rotateX(' + (t * 84).toFixed(1) + 'deg) scaleY(' + (1 - t * .55).toFixed(2) + ')' : ''; d.style.opacity = (1 - t).toFixed(2); });
        const u = smooth((q - .5) / .5), r = S.ui && S.ui.root; uiBox.style.opacity = clamp(u * 2.5, 0, 1).toFixed(2);
        if (r) { r.style.transformOrigin = '50% 0'; r.style.transform = u < 1 ? 'perspective(900px) rotateX(' + (-(1 - u) * 78).toFixed(1) + 'deg)' : ''; }
      } },
    print: { dur: 1800, start() { S.H = main.clientHeight; return true; },
      update(q) {
        const Hh = S.H || main.clientHeight, edge = q * Hh;
        if (q <= 0) { uiBox.style.opacity = 0; uiBox.style.clipPath = ''; codeBox.style.clipPath = ''; codeBox.style.opacity = 1; sweep.style.opacity = 0; return; }
        if (q >= 1) { uiBox.style.opacity = 1; uiBox.style.clipPath = ''; codeBox.style.clipPath = ''; codeBox.style.opacity = .08; sweep.style.opacity = 0; return; }
        uiBox.style.opacity = 1; uiBox.style.clipPath = 'inset(0 0 ' + (Hh - edge).toFixed(1) + 'px 0)'; codeBox.style.opacity = 1; codeBox.style.clipPath = 'inset(' + edge.toFixed(1) + 'px 0 0 0)';
        sweep.style.opacity = 1; sweep.style.transform = 'translateY(' + edge.toFixed(1) + 'px)';
      } },
    glitch: { dur: 1200, start() { return true; },
      update(q) {
        const ui = uiBox, cd = codeBox;
        if (q <= 0) { ui.style.opacity = 0; ui.style.transform = ''; ui.style.clipPath = ''; cd.style.opacity = 1; cd.style.transform = ''; cd.style.clipPath = ''; return; }
        if (q >= .92) { ui.style.opacity = 1; ui.style.transform = ''; ui.style.clipPath = ''; cd.style.opacity = .08; cd.style.transform = ''; cd.style.clipPath = ''; return; }
        const st = Math.floor(q * 26), r = hash1(st), r2 = hash1(st + 99), r3 = hash1(st + 7), showUI = q > .8 || (q > .22 && r > .5);
        const on = showUI ? ui : cd, off = showUI ? cd : ui;
        on.style.opacity = 1; off.style.opacity = showUI ? .1 : 0;
        on.style.transform = 'translateX(' + ((r2 - .5) * 30).toFixed(1) + 'px) skewX(' + ((r3 - .5) * 9).toFixed(1) + 'deg)'; off.style.transform = '';
        on.style.clipPath = r3 > .55 ? 'inset(' + (r * 60).toFixed(0) + '% 0 ' + (r2 * 30).toFixed(0) + '% 0)' : ''; off.style.clipPath = '';
      } },
    pixel: { dur: 1700, start() { sizeFx(); const cs = isNarrow() ? 14 : 18, cols = Math.ceil(PT.w / cs), rows = Math.ceil(PT.h / cs); const th = new Float32Array(cols * rows); for (let i = 0; i < th.length; i++) th[i] = Math.random(); S.px = { cs, cols, rows, th }; return true; },
      update(q) {
        const g = PT.g, px = S.px; if (!g || !px) return; g.clearRect(0, 0, PT.w, PT.h);
        if (q <= 0) { uiBox.style.opacity = 0; codeBox.style.opacity = 1; return; }
        if (q >= 1) { uiBox.style.opacity = 1; codeBox.style.opacity = .08; return; }
        uiBox.style.opacity = q >= .5 ? 1 : 0; codeBox.style.opacity = q >= .5 ? .08 : 1;
        const cs = px.cs, cols = px.cols, th = px.th;
        for (let i = 0; i < th.length; i++) {
          const t = th[i], cov = q < .5 ? t < q * 2 : t > (q - .5) * 2; if (!cov) continue;
          const h = (t * 91) % 1; g.fillStyle = h < .05 ? COL[0] : (h < .25 ? COL[3] : (h < .6 ? INK3 : INK2));
          g.fillRect((i % cols) * cs, Math.floor(i / cols) * cs, cs - 1, cs - 1);
        }
      } },
    slide: { dur: 1600, start() { const r = S.ui && S.ui.root; S.kids = r ? Array.prototype.slice.call(r.children) : []; return true; },
      update(q) {
        const ls = lineEls(), n = ls.length || 1;
        ls.forEach((d, i) => { const t = clamp((q * 1.5 - (i / n) * .5) / .5, 0, 1); d.style.transform = t ? 'translateX(' + ((i % 2 ? 1 : -1) * ease(t) * 520).toFixed(0) + 'px)' : ''; d.style.opacity = (1 - t).toFixed(2); });
        const u = smooth((q - .4) / .6), r = S.ui && S.ui.root; uiBox.style.opacity = q > .38 ? 1 : 0;
        if (r) { r.style.opacity = clamp(u * 3, 0, 1).toFixed(2); r.style.transform = u < 1 ? 'translateY(' + ((1 - u) * 36).toFixed(1) + 'px)' : ''; }
        (S.kids || []).forEach((c, j) => { const uj = clamp((q - .42 - j * .06) / .32, 0, 1); c.style.opacity = uj.toFixed(2); c.style.transform = uj < 1 ? 'translateX(' + (-(1 - ease(uj)) * 90).toFixed(1) + 'px)' : ''; });
      } }
  };

  /* ==========================================================================
     PHASE MACHINE
     ========================================================================== */
  S = { ep: 0, ph: 'edit', t: 0, dur: 1, speed: 1, paused: false, started: false, manual: null, inst: null, ui: null, trn: 'particles', beats: [], bi: 0, bt: 0, cleared: false, extra: 0 };
  let bag = [], lastEp = -1;
  function nextIndex() {
    if (!bag.length) { bag = EPS.map((_, i) => i); for (let i = bag.length - 1; i > 0; i--) { const j = ri(0, i), t = bag[i]; bag[i] = bag[j]; bag[j] = t; } if (bag[bag.length - 1] === lastEp) { const t = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = t; } }
    lastEp = bag.pop(); return lastEp;
  }
  function makeInst(ep) {
    const dir = pick(ep.dirs), tn = ri(4, 12);
    const I = { dir, file: dir + '/' + ep.file, id: pad2(ri(1, 29)), tests: tn, ms: ri(190, 640) + ' ms', hash: hex(7), branch: 'agent/' + ep.key + '-' + hex(3), ctx0: ri(18000, 52000), cps: ri(88, 135), read: pick(ep.reads), live: ri(8000, 10500) };
    I.code = ep.code.map((l) => l.replace('{{id}}', I.id));
    I.tr = Math.random() < .35 ? pick(Object.keys(TR)) : ep.tr;
    return I;
  }
  function showEp() {
    const ep = EPS[S.ep]; H.epn.textContent = 'EP ' + pad2(S.ep + 1) + '/' + pad2(EPS.length); H.ept.textContent = ep.title; stage.dataset.ep = ep.key;
  }
  function runBeats(simdt) {
    let rem = simdt;
    while (S.bi < S.beats.length) {
      const b = S.beats[S.bi]; if (!b._s) { b._s = 1; if (b.s) b.s(); }
      S.bt += rem; rem = 0; const p = clamp(S.bt / b.dur, 0, 1); if (b.u) b.u(p);
      if (S.bt >= b.dur) { if (b.e) b.e(); rem = S.bt - b.dur; S.bi++; S.bt = 0; if (rem <= 0) break; } else break;
    }
    return S.bi >= S.beats.length;
  }
  function enter(name) {
    S.ph = name; S.t = 0; stage.dataset.ph = name; const ep = EPS[S.ep], I = S.inst;
    switch (name) {
      case 'edit': {
        showEp(); const inst = S.inst = makeInst(ep); S.ui = uiOf(ep.key); HUD.shown = {}; HUD.ctx = inst.ctx0; HUD.el = 0;
        setChips(ep.tools); logList.textContent = ''; H.br.textContent = inst.branch; H.tst.textContent = '—';
        setPanes(1); resetTr(); codeBox.classList.remove('dr'); drClose(); bdg.classList.remove('on'); hideTip(); flash.classList.remove('on');
        UIS.forEach((u) => { u.root.style.display = 'none'; }); uiBox.classList.remove('live'); stage.classList.remove('is-live');
        setTabs([inst.file]); noCaret();
        S.beats = STORIES[ep.story](ep, inst); S.bi = 0; S.bt = 0; S.beats.forEach((b) => { b._s = 0; });
        break;
      }
      case 'build':
        noCaret(); drClose(); hideTip(); S.dur = 1900; S.flashed = false; S.lastChk = -1; status('run build · tsc --noEmit', false); chip('build'); chip('run tests');
        logEv('run  build'); sweep.style.opacity = 1; addTokens(1200, false); H.tst.textContent = '0/' + I.tests; tabsSaved(); paintAll();
        break;
      case 'fly': {
        sweep.style.opacity = 0; flash.classList.remove('on'); H.tst.textContent = I.tests + '/' + I.tests + ' ✓';
        const ui = S.ui; ui.root.style.display = ''; if (ui.setInst) ui.setInst(I); uiBox.classList.add('live'); bdg.classList.remove('on');
        let trn = TR[I.tr]; S.trn = I.tr; uiBox.style.opacity = 0;
        if (!trn.start(ui)) { S.trn = 'fold'; trn = TR.fold; trn.start(ui); }
        S.dur = trn.dur; status('build ok · mounting preview', false); logEv('mount  <' + ep.file.replace('.tsx', '') + '/>  (' + S.trn + ')'); logEv('✓ ' + I.tests + ' passed  ·  ' + I.ms, 'ok');
        break;
      }
      case 'live':
        S.dur = I.live; S.extra = 0; TR[S.trn].update(1); clearFx(); uiBox.style.opacity = 1; stage.classList.add('is-live');
        status('shipped · commit ' + I.hash + ' · try the preview', false); logEv('⏎ commit  ' + I.hash + '  ' + ep.msg, 'ok');
        if (S.ui) S.ui.start(performance.now());
        break;
      case 'rewind':
        stage.classList.remove('is-live'); if (S.ui) S.ui.stop();
        if (S.trn === 'particles') TR.particles.start(S.ui); else if (S.trn === 'pixel') TR.pixel.start(); else if (S.trn === 'slide') TR.slide.start(); else if (S.trn === 'print') TR.print.start();
        S.dur = 1150; status('revert · next task', false); logEv('git checkout .  → next task');
        break;
      case 'clear':
        S.dur = 760; S.cleared = false; stage.classList.remove('is-live'); if (S.ui) S.ui.stop(); void wipe.offsetWidth; wipe.classList.add('go');
        break;
    }
  }
  wipe.addEventListener('animationend', () => wipe.classList.remove('go'));

  function phaseUpdate(p) {
    const I = S.inst;
    switch (S.ph) {
      case 'build': {
        const sp = clamp(p / .6, 0, 1), els = lineEls(), n = els.length;
        sweep.style.transform = 'translateY(' + (sp * codeBox.clientHeight).toFixed(1) + 'px)';
        const k = Math.floor(sp * n); if (k !== S.lastChk) { for (let i = Math.max(0, S.lastChk); i < k && i < n; i++) { els[i].classList.remove('chk'); void els[i].offsetWidth; els[i].classList.add('chk'); } S.lastChk = k; }
        H.tst.textContent = Math.min(I.tests, Math.floor(clamp((p - .1) / .5, 0, 1) * I.tests + .0001)) + '/' + I.tests;
        if (p > .62 && !S.flashed) { S.flashed = true; flashSub.textContent = I.ms + ' · ' + I.tests + '/' + I.tests + ' tests'; flash.classList.add('on'); sweep.style.opacity = 0; }
        break;
      }
      case 'fly': TR[S.trn].update(p); if (p > .15) flash.classList.remove('on'); break;
      case 'rewind': TR[S.trn].update(1 - p); break;
      case 'clear':
        if (p > .46 && !S.cleared) { S.cleared = true; resetTr(); UIS.forEach((u) => { u.root.style.display = 'none'; }); setPanes(1); logList.textContent = ''; bdg.classList.remove('on'); }
        break;
    }
  }
  function leave() {
    switch (S.ph) {
      case 'edit': enter('build'); break;
      case 'build': enter('fly'); break;
      case 'fly': enter('live'); break;
      case 'live': enter('rewind'); break;
      case 'rewind': enter('clear'); break;
      case 'clear': S.ep = S.manual != null ? S.manual : nextIndex(); S.manual = null; enter('edit'); break;
    }
  }
  function advance(simdt, now) {
    HUD.el += simdt;
    if (S.ph === 'edit') { if (runBeats(simdt)) leave(); return; }
    S.t += simdt; const p = clamp(S.t / S.dur, 0, 1);
    if (S.ph === 'live') { if (S.ui) S.ui.tick(now); } else phaseUpdate(p);
    if (S.t >= S.dur) leave();
  }
  function skip() {
    if (S.ph === 'clear') return;
    if (S.ph === 'edit') { const b = S.beats[S.bi]; if (b) { S.bt = b.dur; runBeats(0); } if (S.bi >= S.beats.length) leave(); return; }
    S.t = S.dur; if (S.ph !== 'live') phaseUpdate(1); leave();
  }
  function gotoEpisode(i) {
    if (reduced) { S.ep = i; staticEpisode(); return; }
    S.manual = i;
    if (S.ph === 'live') enter('rewind'); else if (S.ph !== 'rewind' && S.ph !== 'clear') enter('clear');
    S.paused = false; syncPause(); kick();
  }

  /* ---------- static (reduced motion) ---------- */
  function staticEpisode() {
    const ep = EPS[S.ep], I = S.inst = makeInst(ep); showEp(); setChips(ep.tools); logList.textContent = ''; H.br.textContent = I.branch;
    setPanes(1); setTabs([I.file]); tabsSaved(); P0().doc = mkDoc(I.code); paint(P0()); noCaret(); drClose(); bdg.classList.remove('on');
    S.ui = uiOf(ep.key); UIS.forEach((u) => { u.root.style.display = u === S.ui ? '' : 'none'; }); if (S.ui.setInst) S.ui.setInst(I);
    S.trn = 'particles'; codeBox.style.opacity = .08; uiBox.style.opacity = 1; uiBox.classList.add('live'); stage.classList.add('is-live'); stage.dataset.ph = 'live';
    HUD.ctx = I.ctx0 + 7600; HUD.tokens = 1480; HUD.tps = 0; HUD.el = 17000; HUD.shown = {}; hudDraw(); H.tst.textContent = I.tests + '/' + I.tests + ' ✓';
    status('shipped · commit ' + I.hash, false); ep.tools.forEach((t) => chip(t)); logEv('read_file  ' + I.read); logEv('✓ ' + I.tests + ' passed  ·  ' + I.ms, 'ok'); logEv('⏎ commit  ' + I.hash + '  ' + ep.msg, 'ok');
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
      g.clearRect(0, 0, w, h); const top = section.getBoundingClientRect().top, vh = window.innerHeight, y0 = -top - 40, y1 = -top + vh + 40, t = now / 1000, sc = -top;
      g.font = '12px "IBM Plex Mono", ui-monospace, monospace'; g.textAlign = 'center';
      for (let ci = 0; ci < cols.length; ci++) {
        const c0 = cols[ci], K = Math.floor(h / c0.st), shift = c0.off + t * c0.sp - sc * c0.par;
        for (let k = 0; k < K; k++) { const y = (((k * c0.st + shift) % h) + h) % h; if (y < y0 || y > y1) continue; g.globalAlpha = c0.a * (.45 + .55 * Math.sin(t * .7 + k * 1.9 + ci)); g.fillStyle = (k + ci) % 9 === 0 ? COL[0] : COL[1]; g.fillText(TOK[(k * 7 + c0.o) % TOK.length], c0.x, y); }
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
    raf = 0; if (document.hidden || (!vis.stage && !vis.sec)) return;
    const dt = Math.min(50, now - (last || now)); last = now;
    if (vis.sec) rain.draw(now);
    if (vis.stage && S.started) {
      if (!S.paused) advance(dt * S.speed, now); else if (S.ph === 'live' && S.ui) S.ui.tick(now);
      tpsAcc += HUD._acc; HUD._acc = 0; tpsT += dt;
      if (tpsT > 120) { HUD.tps += ((tpsAcc / (tpsT / 1000)) - HUD.tps) * .35; tpsAcc = 0; tpsT = 0; if (HUD.tps < .5) HUD.tps = 0; }
      hudDraw();
    }
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && !document.hidden && (vis.stage || vis.sec) && !reduced) { last = 0; raf = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; } else kick(); });
  function begin() { if (S.started) return; S.started = true; S.ep = nextIndex(); if (!reduced) enter('edit'); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => { vis.sec = e.isIntersecting; if (vis.sec) kick(); }), { rootMargin: '120px' }).observe(section);
    new IntersectionObserver((es) => es.forEach((e) => { vis.stage = e.isIntersecting; if (vis.stage) { begin(); kick(); } }), { threshold: .25 }).observe(stage);
  } else { vis.stage = vis.sec = true; begin(); kick(); }

  if (reduced) { S.started = true; S.ep = nextIndex(); staticEpisode(); rain.still(); }

  /* ---------- controls ---------- */
  function syncPause() { btnPause.innerHTML = S.paused ? '▶ Resume' : '⏸ Pause'; btnPause.setAttribute('aria-pressed', S.paused ? 'true' : 'false'); stage.classList.toggle('is-paused', S.paused); }
  btnNext.addEventListener('click', () => { if (!S.started) begin(); else gotoEpisode(nextIndex()); });
  btnPause.addEventListener('click', () => { S.paused = !S.paused; syncPause(); });
  btnSpeed.addEventListener('click', () => { S.speed = S.speed === 1 ? 3 : 1; btnSpeed.querySelector('b').textContent = S.speed + '×'; btnSpeed.setAttribute('aria-pressed', S.speed === 3 ? 'true' : 'false'); });
  if (reduced) { btnPause.disabled = true; btnSpeed.disabled = true; const h = $('.hm-ctl__hint'); if (h) h.textContent = 'Reduced motion: showing the finished interface'; }

  stage.addEventListener('click', (e) => { if (reduced) return; if (e.target.closest('.hm-uiwrap') && S.ph === 'live') return; skip(); });
  uiBox.addEventListener('pointerdown', () => { if (S.ph === 'live') { S.t = Math.min(S.t, Math.max(0, S.dur - 6500)); if (S.ui) S.ui.touch(); S.extra++; if (S.extra > 6) S.t = Math.max(S.t, S.dur - 3000); } });
  uiBox.addEventListener('keydown', () => { if (S.ph === 'live') S.t = Math.min(S.t, Math.max(0, S.dur - 6500)); });

  let rt = 0;
  const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { rain.resize(); if (reduced) rain.still(); sizeFx(); }, 180); };
  window.addEventListener('resize', onSize);
  if ('ResizeObserver' in window) new ResizeObserver(onSize).observe(section);
  sizeFx();

})();
