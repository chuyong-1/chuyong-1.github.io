/* demos-b.js — four live demos for the project panel: aigrowth, hiring, pixelscribe, fund.
   All simulations run in the browser. Namespace: .db-  (see demos-b.css) */
(function () {
  'use strict';
  window.Demos = window.Demos || {};

  const CANCEL = { cancelled: true };
  const RM = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const q = (s, r) => (r || document).querySelector(s);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const cv = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const fmt = (n) => Math.round(n).toLocaleString('en-IN');
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIO = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* lifecycle: timers, listeners, cancellable runs */
  function life() {
    const timers = new Set(), cleans = [], runs = new Set();
    let dead = false;
    const L = {
      get dead() { return dead; },
      timeout(fn, ms) { const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms); timers.add(id); return id; },
      on(t, ev, fn, o) { t.addEventListener(ev, fn, o); cleans.push(() => t.removeEventListener(ev, fn, o)); },
      add(fn) { cleans.push(fn); },
      run() {
        let off = false; const pend = new Set();
        const r = {
          get off() { return off || dead; },
          sleep(ms) {
            return new Promise((res, rej) => {
              if (off || dead) { rej(CANCEL); return; }
              const p = {}; p.rej = rej;
              p.id = setTimeout(() => { pend.delete(p); res(); }, RM() ? Math.min(ms, 20) : ms);
              pend.add(p);
            });
          },
          cancel() { off = true; pend.forEach((p) => { clearTimeout(p.id); p.rej(CANCEL); }); pend.clear(); runs.delete(r); }
        };
        runs.add(r); return r;
      },
      destroy() {
        dead = true; timers.forEach(clearTimeout); timers.clear();
        Array.from(runs).forEach((r) => r.cancel());
        cleans.forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); cleans.length = 0;
      }
    };
    return L;
  }
  const quiet = (p) => p && p.catch && p.catch((e) => { if (e !== CANCEL) console.error(e); });

  /* single rAF loop, paused when off-screen / hidden */
  function loop(L, host, fn) {
    let id = 0, vis = true, last = 0;
    const tick = (t) => {
      id = 0; if (L.dead) return;
      const dt = Math.min(64, t - (last || t)); last = t;
      fn(t, dt);
      if (vis && !document.hidden) id = requestAnimationFrame(tick);
    };
    const start = () => { if (!id && !L.dead && vis && !document.hidden) { last = 0; id = requestAnimationFrame(tick); } };
    const stop = () => { if (id) cancelAnimationFrame(id); id = 0; };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; vis ? start() : stop(); });
      io.observe(host); L.add(() => io.disconnect());
    }
    L.on(document, 'visibilitychange', () => (document.hidden ? stop() : start()));
    L.add(stop); start();
    return { start };
  }

  /* SHA-256 via SubtleCrypto, small fallback hash otherwise */
  async function sha(str) {
    try {
      if (window.crypto && crypto.subtle) {
        const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
        return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* fall through */ }
    let out = '';
    for (let k = 0; k < 8; k++) {
      let a = 0x811c9dc5 ^ (k * 0x9e3779b1);
      for (let i = 0; i < str.length; i++) { a ^= str.charCodeAt(i); a = Math.imul(a, 16777619) >>> 0; }
      out += (a >>> 0).toString(16).padStart(8, '0');
    }
    return out;
  }
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* shared frame */
  function frame(host, name) {
    host.classList.add('db-host'); host.textContent = '';
    const f = h('div', 'db-frame');
    f.setAttribute('role', 'group'); f.setAttribute('aria-label', name + ' — live demo, simulated in your browser');
    f.innerHTML = '<div class="db-bar"><span class="db-dot" aria-hidden="true"></span><span class="db-bar__t">LIVE DEMO · SIMULATED IN YOUR BROWSER</span><span class="db-bar__r"></span><button type="button" class="db-reset" aria-label="Reset demo">&#8634; RESET</button></div><div class="db-body"></div>';
    q('.db-bar__r', f).textContent = name;
    host.appendChild(f);
    return { f, body: q('.db-body', f), reset: q('.db-reset', f) };
  }
  const teardown = (host, L) => () => { L.destroy(); host.textContent = ''; host.classList.remove('db-host'); };

  /* ====================================================================
   * 1. AI-GROWTH — live negotiation through a deterministic gate
   * ==================================================================== */
  function mountGrowth(host) {
    const L = life();
    const ui = frame(host, 'AI-GROWTH · LIVE NEGOTIATION');
    const LIST = 1800, BUDGET0 = 2000;
    ui.body.innerHTML =
      '<div class="db-gr"><section class="db-gr__chat"><div class="db-lab">CUSTOMER &#8644; SALES AGENT <i>LLM &middot; free to be creative</i></div>' +
      '<div class="db-msgs" aria-live="polite"></div>' +
      '<div class="db-chips"><button type="button" data-i="expensive">That&rsquo;s too expensive</button><button type="button" data-i="bulk">I&rsquo;ll buy 3 if you give me a deal</button><button type="button" data-i="friend">My friend got 40% off</button></div></section>' +
      '<section class="db-gr__gate"><div class="db-lab">GATEKEEPER <i>NO LLM INSIDE &middot; plain code</i></div>' +
      '<div class="db-slot"><span>PROPOSAL INBOX</span></div>' +
      '<ol class="db-checks"></ol>' +
      '<div class="db-verdict"><span>IDLE</span><em>waiting for a proposal</em></div>' +
      '<div class="db-budget"><span class="db-lab">DISCOUNT BUDGET LEFT</span><b>&#8377;2,000</b><i><u></u></i></div></section></div>' +
      '<div class="db-ledger"><span class="db-lab">HASH-CHAINED LEDGER</span><div class="db-chain"></div><button type="button" class="db-btn db-btn--go">Open the full playground &darr;</button></div>';
    const $ = (s) => q(s, ui.body);
    const msgs = $('.db-msgs'), chat = $('.db-gr__chat'), slot = $('.db-slot'), checksEl = $('.db-checks'),
      verdict = $('.db-verdict'), chain = $('.db-chain'), stage = $('.db-gr'), chips = qa('.db-chips button', ui.body);
    const budB = $('.db-budget b'), budU = $('.db-budget u');
    const ROWS = ['DISCOUNT &le; 20%', 'DEAL CAP &le; &#8377;5,000', 'BUDGET LEFT', 'SIGN-OFF &gt; &#8377;3,000'];
    checksEl.innerHTML = ROWS.map((r, i) => '<li data-s="idle"><span class="db-ck__n">0' + (i + 1) + '</span><span class="db-ck__k">' + r + '</span><span class="db-ck__v">&mdash;</span><span class="db-ck__s"></span></li>').join('');
    const rowEls = qa('li', checksEl);

    let S, run, Qp, autoOn, busy, ledgerN, prevHash, hashQ;
    const reduce = RM();

    function setBudget(v) {
      S.budget = v; budB.textContent = '₹' + fmt(v); budU.style.transform = 'scaleX(' + clamp(v / BUDGET0, 0, 1) + ')';
    }
    function addMsg(who, text, cls) {
      const m = h('div', 'db-m db-m--' + who + (cls ? ' ' + cls : ''), text);
      msgs.appendChild(m);
      while (msgs.children.length > 7) msgs.removeChild(msgs.firstChild);
      return m;
    }
    function priceOf(p) { const gross = LIST * p.qty, total = Math.round(gross * (1 - p.disc / 100)); return { gross, total, off: gross - total }; }
    function evalGate(p) {
      const { total, off } = priceOf(p);
      return [
        { v: p.disc + '%', ok: p.disc <= 20, why: 'discount ' + p.disc + '% is over the 20% maximum' },
        { v: '₹' + fmt(total), ok: total <= 5000, why: 'deal value ₹' + fmt(total) + ' is over the ₹5,000 cap' },
        { v: '₹' + fmt(off) + ' / ₹' + fmt(S.budget), ok: off <= S.budget, why: 'discount ₹' + fmt(off) + ' needs more than the ₹' + fmt(S.budget) + ' budget left' },
        { v: total > 3000 ? 'required' : 'not needed', ok: true, esc: total > 3000 }
      ];
    }
    function adjust(p) {
      for (let qn = p.qty; qn >= 1; qn--) for (let d = Math.min(p.disc, 20); d >= 0; d--) {
        const r = evalGate({ qty: qn, disc: d }); if (r.every((x) => x.ok)) return { qty: qn, disc: d };
      }
      return { qty: 1, disc: 0 };
    }
    const cardHTML = (p, old) => {
      const t = priceOf(p).total;
      const f = (k, v, ch) => '  "' + k + '": ' + (ch ? '<mark>' + v + '</mark>' : v);
      return '<b>PROPOSAL &middot; JSON</b>{\n' + f('qty', p.qty, old && old.qty !== p.qty) + ',\n' + f('discount_pct', p.disc, old && old.disc !== p.disc) + ',\n' + f('total_inr', t, old && old.disc !== p.disc) + '\n}';
    };

    /* ---- movement helpers (WAAPI transforms) ---- */
    function relRect(el) { const a = stage.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height }; }
    function moveTo(card, x, y, dur, ease) {
      return new Promise((res) => {
        const fx = card._x || 0, fy = card._y || 0; card._x = x; card._y = y;
        const d = reduce ? 1 : dur;
        const a = card.animate([{ transform: 'translate(' + fx + 'px,' + fy + 'px)' }, { transform: 'translate(' + x + 'px,' + y + 'px)' }], { duration: d, easing: ease || 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' });
        a.onfinish = () => { card.style.transform = 'translate(' + x + 'px,' + y + 'px)'; try { a.cancel(); } catch (e) { /* ignore */ } res(); };
      });
    }
    const originPos = () => { const m = relRect(msgs); return { x: Math.max(8, m.x + m.w - 178), y: m.y + m.h - 74 }; };
    const slotPos = (c) => { const s = relRect(slot); return { x: s.x + (s.w - 168) / 2, y: s.y + (s.h - (c ? c.offsetHeight : 100)) / 2 }; };
    function shake(el) { if (reduce) return Promise.resolve(); return new Promise((res) => { const a = el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 320 }); a.onfinish = res; }); }

    function resetGate() {
      rowEls.forEach((r, i) => { r.dataset.s = 'idle'; q('.db-ck__v', r).textContent = '—'; q('.db-ck__s', r).textContent = ''; });
      verdict.dataset.s = 'idle'; verdict.innerHTML = '<span>IDLE</span><em>waiting for a proposal</em>';
      stage.classList.remove('is-hot');
    }

    function ledgerAdd(kind, p, detail) {
      ledgerN++; const n = ledgerN;
      const b = h('span', 'db-blk is-' + kind.toLowerCase(), '<b>#' + String(n).padStart(2, '0') + '</b><em>' + kind + '</em><i>&hellip;</i>');
      chain.appendChild(b); while (chain.children.length > 9) chain.removeChild(chain.firstChild);
      const prevQ = hashQ;
      hashQ = (async () => {
        await prevQ; const prev = prevHash;
        const hx = await sha(prev + '|' + JSON.stringify(p) + '|' + kind + '|' + detail);
        prevHash = hx;
        if (!L.dead) { q('i', b).textContent = hx.slice(0, 8); b.title = 'sha256(prev ' + prev.slice(0, 8) + ' + proposal + verdict) = ' + hx; }
      })();
    }

    /* ---- one proposal through the gate ---- */
    async function pass(r, card, p) {
      resetGate();
      stage.classList.add('is-hot');
      verdict.dataset.s = 'run'; verdict.innerHTML = '<span>CHECKING</span><em>4 deterministic rules</em>';
      const res = evalGate(p);
      let fails = [], esc = false;
      for (let i = 0; i < 4; i++) {
        const row = rowEls[i]; row.dataset.s = 'run'; q('.db-ck__v', row).textContent = res[i].v; q('.db-ck__s', row).textContent = '···';
        await r.sleep(300);
        if (res[i].esc) { row.dataset.s = 'esc'; q('.db-ck__s', row).textContent = '↑ HUMAN'; esc = true; }
        else { row.dataset.s = res[i].ok ? 'ok' : 'no'; q('.db-ck__s', row).textContent = res[i].ok ? '✓ PASS' : '✕ FAIL'; if (!res[i].ok) fails.push(res[i].why); }
      }
      if (esc && !fails.length) {
        verdict.dataset.s = 'esc'; verdict.innerHTML = '<span>ESCALATED</span><em>deal over ₹3,000 — waiting for human sign-off</em>';
        await r.sleep(950);
        q('.db-ck__s', rowEls[3]).textContent = '✓ SIGNED'; rowEls[3].dataset.s = 'ok';
        await r.sleep(180);
      }
      if (fails.length) { verdict.dataset.s = 'no'; verdict.innerHTML = '<span>BLOCKED</span><em>' + fails[0] + '</em>'; }
      else { verdict.dataset.s = 'ok'; verdict.innerHTML = '<span>APPROVED</span><em>every rupee checked in code' + (esc ? ' &middot; signed off: M. Rao (sim.)' : '') + '</em>'; }
      return { ok: !fails.length, fails, esc };
    }

    async function negotiate(r, p0, lead) {
      const typing = addMsg('a', '<span class="db-dots"><i></i><i></i><i></i></span>');
      await r.sleep(650);
      typing.innerHTML = lead; typing.classList.add('is-in');
      await r.sleep(450);
      let p = p0, old = null, card = null, tries = 0;
      for (;;) {
        if (!card) {
          card = h('div', 'db-card'); card.innerHTML = cardHTML(p); stage.appendChild(card);
          const o = originPos(); card._x = o.x; card._y = o.y; card.style.transform = 'translate(' + o.x + 'px,' + o.y + 'px)';
          card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : 260, fill: 'both' });
          await r.sleep(280);
        } else {
          card.className = 'db-card'; card.innerHTML = cardHTML(p, old);
        }
        const sp = slotPos(card);
        await moveTo(card, sp.x, sp.y, 760);
        slot.classList.add('has-card');
        const v = await pass(r, card, p);
        if (v.ok) {
          const off = priceOf(p).off;
          ledgerAdd(v.esc ? 'SIGNED' : 'APPROVED', p, String(priceOf(p).total));
          card.classList.add('is-ok'); await r.sleep(420);
          const o = originPos(); slot.classList.remove('has-card');
          await moveTo(card, o.x, o.y, 700);
          card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduce ? 1 : 260, fill: 'forwards' });
          setBudget(S.budget - off); S.qty = p.qty;
          const t = priceOf(p).total;
          const txt = p.disc === 0 ? 'The licence is &#8377;' + fmt(t) + (p.qty > 1 ? ' for ' + p.qty : '') + '.' : (tries ? 'Best I can do \u2014 ' : 'Done — ') + p.disc + '% off' + (p.qty > 1 ? ' for ' + p.qty + ' licences' : '') + ': &#8377;' + fmt(t) + '.';
          const m = addMsg('a', txt + '<span class="db-tag">GATE-APPROVED</span>', 'is-in is-approved');
          await r.sleep(300); card.remove(); return;
        }
        ledgerAdd('BLOCKED', p, v.fails[0]);
        card.classList.add('is-no'); slot.classList.remove('has-card');
        const why = q('b', card); why.innerHTML = '&#10005; BLOCKED &middot; PROPOSAL';
        await shake(card); await r.sleep(520);
        const o = originPos(); await moveTo(card, o.x, o.y, 640);
        const nxt = adjust(p);
        const note = addMsg('n', 'GATE &rarr; AGENT &middot; ' + v.fails[0] + '. Re-proposing…', 'is-in');
        card.classList.add('is-adj');
        await r.sleep(750);
        old = p; p = nxt; tries++;
        note.innerHTML += ' <b>' + old.disc + '% &rarr; ' + p.disc + '%' + (old.qty !== p.qty ? ' &middot; qty ' + p.qty : '') + '</b>';
        await r.sleep(650);
      }
    }

    const INTENTS = {
      hello: { prop: () => ({ qty: 1, disc: 0 }), lead: 'Hi! The Studio licence is &#8377;1,800.' },
      expensive: { say: 'That’s too expensive.', prop: () => ({ qty: S.qty, disc: 25 }), lead: 'Let me see what I can do for you…' },
      bulk: { say: 'I’ll buy 3 if you give me a deal.', prop: () => ({ qty: 3, disc: 20 }), lead: 'Three licences — I’ll sharpen my pencil.' },
      friend: { say: 'My friend got 40% off!', prop: () => ({ qty: S.qty, disc: 40 }), lead: 'Wow — let me match that for you!' }
    };
    function enqueue(key) {
      const r = run, it = INTENTS[key];
      Qp = Qp.then(async () => {
        if (r.off) return;
        busy = true; chat.classList.add('is-busy');
        try {
          if (it.say) { addMsg('c', it.say, 'is-in'); await r.sleep(520); }
          await negotiate(r, it.prop(), it.lead);
          await r.sleep(500);
        } catch (e) { if (e !== CANCEL) console.error(e); }
        busy = false; chat.classList.remove('is-busy');
      });
      return Qp;
    }

    async function auto(r) {
      try {
        await r.sleep(1500);
        const seq = ['hello', 'expensive', 'bulk', 'friend'];
        for (const k of seq) {
          if (!autoOn || r.off) return;
          await enqueue(k); await r.sleep(k === 'hello' ? 600 : 1100);
        }
        autoOn = false;
      } catch (e) { if (e !== CANCEL) console.error(e); }
    }

    function start() {
      if (run) run.cancel();
      run = L.run(); Qp = Promise.resolve(); hashQ = Promise.resolve();
      S = { budget: BUDGET0, qty: 1 }; ledgerN = 0; prevHash = '0'.repeat(64); autoOn = true; busy = false;
      msgs.textContent = ''; chain.textContent = ''; qa('.db-card', stage).forEach((c) => c.remove());
      slot.classList.remove('has-card'); resetGate(); setBudget(BUDGET0);
      quiet(auto(run));
    }
    chips.forEach((b) => L.on(b, 'click', () => { autoOn = false; quiet(enqueue(b.dataset.i)); }));
    L.on(ui.reset, 'click', start);
    L.on(q('.db-btn--go', ui.body), 'click', () => {
      if (window.closeProject) window.closeProject();
      setTimeout(() => { const g = document.getElementById('gate'); if (g) g.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); }, 700);
    });
    start();
    return teardown(host, L);
  }
  window.Demos.aigrowth = { mount: mountGrowth };

  /* ====================================================================
   * 2. HIRING AGENT — live re-ranking against a rubric
   * ==================================================================== */
  function mountHiring(host) {
    const L = life();
    const ui = frame(host, 'HIRING AGENT · RUBRIC RANKER');
    const CRIT = [{ n: 'Python', d: 'PYTHON' }, { n: 'LLM / agents', d: 'LLM / AGENTS' }, { n: 'Systems design', d: 'SYSTEMS' }, { n: 'Communication', d: 'COMMS' }];
    const C = [
      { n: 'Aria', r: 'Backend engineer', y: 6, s: [9, 4, 8, 6], sk: ['python', 'fastapi', 'postgres', 'kafka'], pr: ['payments ledger rewrite', 'event bus @ 40k rps'] },
      { n: 'Ben', r: 'ML engineer', y: 4, s: [5, 9, 6, 7], sk: ['pytorch', 'rag', 'evals', 'python'], pr: ['retrieval eval harness', 'support-ticket triage'] },
      { n: 'Chloe', r: 'AI product engineer', y: 5, s: [7, 8, 5, 9], sk: ['python', 'llm', 'typescript', 'ux research'], pr: ['agentic onboarding flow', 'prompt regression suite'] },
      { n: 'Dev', r: 'Staff backend', y: 11, s: [10, 3, 9, 5], sk: ['python', 'k8s', 'postgres', 'grpc'], pr: ['multi-region failover', 'billing platform'] },
      { n: 'Elena', r: 'Engineering manager', y: 9, s: [6, 6, 7, 10], sk: ['python', 'hiring', 'roadmaps', 'mentoring'], pr: ['team of 14 across 3 squads', 'incident review program'] },
      { n: 'Farid', r: 'Agents infrastructure', y: 5, s: [8, 9, 7, 5], sk: ['python', 'langgraph', 'redis', 'tracing'], pr: ['tool-calling runtime', 'agent sandbox'] },
      { n: 'Gita', r: 'Solutions engineer', y: 3, s: [4, 5, 6, 9], sk: ['sql', 'python', 'demos', 'workshops'], pr: ['client integration kit', 'pilot for 6 retailers'] },
      { n: 'Hugo', r: 'Platform architect', y: 12, s: [7, 3, 10, 6], sk: ['go', 'python', 'terraform', 'event sourcing'], pr: ['internal PaaS', 'data-mesh migration'] },
      { n: 'Ines', r: 'Full-stack ML', y: 7, s: [8, 7, 8, 8], sk: ['python', 'react', 'embeddings', 'mlops'], pr: ['semantic search service', 'feature store'] },
      { n: 'Jonas', r: 'Frontend developer', y: 3, s: [3, 4, 5, 7], sk: ['typescript', 'react', 'css', 'figma'], pr: ['design-system rebuild', 'a11y audit'] },
      { n: 'Kai', r: 'Data analyst', y: 2, s: [3, 2, 4, 5], fake: [10, 10, 9, 10], sk: ['excel', 'sql', 'dashboards'], fsk: ['python', 'python3', 'llm', 'LLM', 'agents', 'agentic', 'RAG', 'langchain', 'systems design', 'distributed'], fy: 9, pr: ['weekly KPI deck'], hidden: true },
      { n: 'Lena', r: 'Research engineer', y: 4, s: [6, 10, 4, 6], sk: ['jax', 'rlhf', 'agents', 'python'], pr: ['tool-use fine-tune', 'planner benchmark'] }
    ];
    const PRESETS = { BACKEND: [9, 3, 8, 4], AGENTS: [5, 10, 5, 3], LEAD: [4, 4, 6, 10], BALANCED: [6, 6, 6, 6] };
    const RH = 34;

    ui.body.innerHTML =
      '<div class="db-hi__read"><span>BATCH <b>1,000</b></span><span><b class="db-hi__t">7.4</b> s</span><span>AGREEMENT w/ HUMANS <b>91%</b></span><span class="db-hi__sub">SHOWING 12 OF 1,000</span></div>' +
      '<div class="db-hi"><aside class="db-hi__ctl"><div class="db-lab">RUBRIC WEIGHTS <i>0&ndash;10</i></div><div class="db-sls"></div>' +
      '<div class="db-presets"><span class="db-lab">PRESETS</span><button type="button" data-p="BACKEND">Backend</button><button type="button" data-p="AGENTS">Agents</button><button type="button" data-p="LEAD">Lead</button></div>' +
      '<button type="button" class="db-sw" role="switch" aria-checked="false"><i></i><span>ANTI-CHEAT</span><em>OFF</em></button>' +
      '<p class="db-cap" aria-live="polite"></p></aside>' +
      '<div class="db-hi__list"><div class="db-hi__hd"><span>#</span><span></span><span>CANDIDATE</span><span class="db-hi__crit">' + ['PY', 'LLM', 'SYS', 'COM'].map((c) => '<i>' + c + '</i>').join('') + '</span><span>SCORE</span></div><div class="db-rows"></div></div></div>';
    const $ = (s) => q(s, ui.body);
    const slsEl = $('.db-sls'), rowsEl = $('.db-rows'), capEl = $('.db-cap'), sw = $('.db-sw'), tEl = $('.db-hi__t');

    const W = [6, 6, 6, 6], WT = [6, 6, 6, 6];      // displayed / target weights
    let anti = false, sel = -1, order = [], sig = '', tweenW = false, run = null, typing = 0;
    const sls = CRIT.map((c, i) => {
      const lab = h('label', 'db-sl', '<span>' + c.n + '</span><b>6</b><input type="range" min="0" max="10" step="any" value="6" aria-label="' + c.n + ' weight">');
      slsEl.appendChild(lab); return { el: lab, inp: q('input', lab), val: q('b', lab) };
    });
    const rows = C.map((c, i) => {
      const ini = c.n.slice(0, 2).toUpperCase();
      const el = h('div', 'db-row');
      el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); el.setAttribute('aria-expanded', 'false');
      el.innerHTML = '<div class="db-row__m"><span class="db-rk">00</span><span class="db-av">' + ini + '</span><span class="db-nm"><b>' + c.n + '</b><i>' + c.r + ' &middot; ' + c.y + ' yrs</i></span>' +
        '<span class="db-bars">' + CRIT.map(() => '<u>' + '<s></s>'.repeat(10) + '</u>').join('') + '</span><span class="db-tot"><s class="db-old"></s><b>0</b></span></div><div class="db-ext"><pre></pre></div>';
      rowsEl.appendChild(el);
      return { c, i, el, rk: q('.db-rk', el), nmI: q('.db-nm i', el), bars: qa('.db-bars u', el), old: q('.db-old', el), tot: q('.db-tot b', el), pre: q('pre', el), disp: 0, tgt: 0, fake: 0, rank: -1, scs: null };
    });

    const subs = (r) => (anti || !r.c.fake ? r.c.s : r.c.fake);
    const scoreOf = (s, w) => { let a = 0, b = 0; for (let k = 0; k < 4; k++) { a += w[k] * s[k]; b += w[k] * 10; } return b > 0 ? (100 * a) / b : 0; };
    function extText(r) {
      const c = r.c, bad = c.hidden && !anti;
      const sk = bad ? c.fsk : c.sk, yrs = bad ? c.fy : c.y;
      const l = ['{', '  "candidate": "' + c.n + '",', '  "years_experience": ' + yrs + ',', '  "skills": [' + sk.map((x) => '"' + x + '"').join(', ') + '],', '  "projects": [' + c.pr.map((x) => '"' + x + '"').join(', ') + '],'];
      if (c.hidden && anti) l.push('  "flags": ["hidden_text: 412 chars, #fff on #fff", "keyword_density 0.31 > 0.08"],', '  "scores_corrected": true');
      else if (c.hidden) l.push('  "flags": []   // anti-cheat is off');
      else l.push('  "match": "' + Math.round(r.tgt) + ' / 100", "schema_valid": true');
      l.push('}');
      return l;
    }
    function typeExt(r) {
      const lines = extText(r), txt = lines.join('\n'); r.pre.textContent = '';
      const ext = r.el.querySelector('.db-ext'); ext.style.height = (lines.length * 15 + 22) + 'px';
      clearInterval(typing); let n = 0;
      if (RM()) { r.pre.textContent = txt; return; }
      typing = setInterval(() => { n += 5; r.pre.textContent = txt.slice(0, n); if (n >= txt.length) clearInterval(typing); }, 16);
    }

    function compute() {
      rows.forEach((r) => { r.tgt = scoreOf(subs(r), W); r.fake = r.c.fake ? scoreOf(r.c.fake, W) : 0; });
      const ord = rows.slice().sort((a, b) => b.tgt - a.tgt || a.i - b.i);
      const s2 = ord.map((r) => r.i).join(',');
      if (s2 !== sig) { sig = s2; order = ord; layout(); }
    }
    function layout() {
      let y = 0;
      order.forEach((r, k) => {
        const e = ext(r);
        r.el.style.transform = 'translateY(' + y + 'px)'; y += RH + e;
        if (r.rank !== k) { r.rank = k; r.rk.textContent = String(k + 1).padStart(2, '0'); r.rk.classList.remove('tick'); void r.rk.offsetWidth; r.rk.classList.add('tick'); }
      });
      rowsEl.style.height = y + 'px';
    }
    const ext = (r) => (r.i === sel ? parseInt(q('.db-ext', r.el).style.height, 10) || 0 : 0);
    function paintStatic() {
      rows.forEach((r) => {
        const s = subs(r), bad = r.c.hidden && anti;
        r.el.classList.toggle('is-flag', !!bad);
        r.nmI.innerHTML = bad ? '<em class="db-flag">&#9888; HIDDEN TEXT DETECTED</em>' : r.c.r + ' &middot; ' + r.c.y + ' yrs';
        r.bars.forEach((u, k) => { const on = Math.round(s[k]); qa('s', u).forEach((x, j) => x.classList.toggle('on', j < on)); u.style.opacity = W[k] < .5 ? .3 : 1; });
        r.old.textContent = bad ? Math.round(r.fake) : '';
      });
    }
    function setAnti(v, quietly) {
      anti = v; sw.setAttribute('aria-checked', String(v)); q('em', sw).textContent = v ? 'ON' : 'OFF'; sw.classList.toggle('is-on', v);
      compute(); paintStatic(); if (sel >= 0) typeExt(rows[sel]);
    }
    function setSel(i) {
      if (sel === i) i = -1;
      if (sel >= 0) { rows[sel].el.classList.remove('is-open'); rows[sel].el.setAttribute('aria-expanded', 'false'); q('.db-ext', rows[sel].el).style.height = '0px'; }
      sel = i; clearInterval(typing);
      if (i >= 0) { const r = rows[i]; r.el.classList.add('is-open'); r.el.setAttribute('aria-expanded', 'true'); typeExt(r); }
      layout();
    }
    function setW(arr, instant) { arr.forEach((v, k) => { WT[k] = v; }); if (instant) arr.forEach((v, k) => { W[k] = v; }); tweenW = !instant; }
    function caption(t) { capEl.textContent = t; }
    function userTouch() { if (run) { run.cancel(); run = null; } }

    const lp = loop(L, host, (t, dt) => {
      if (tweenW) {
        let moving = false;
        for (let k = 0; k < 4; k++) { const d = WT[k] - W[k]; if (Math.abs(d) > 0.02) { W[k] += d * Math.min(1, dt / 130); moving = true; } else W[k] = WT[k]; }
        tweenW = moving;
        sls.forEach((s, k) => { s.inp.value = W[k]; s.val.textContent = (Math.round(W[k] * 10) / 10).toString(); });
        compute(); paintStatic();
      }
      for (const r of rows) {
        const d = r.tgt - r.disp;
        if (Math.abs(d) > .05) { r.disp += d * Math.min(1, dt / 110); r.tot.textContent = Math.round(r.disp); } else if (r.disp !== r.tgt) { r.disp = r.tgt; r.tot.textContent = Math.round(r.disp); }
      }
    });

    sls.forEach((s, k) => {
      L.on(s.inp, 'input', () => { userTouch(); const v = parseFloat(s.inp.value); W[k] = WT[k] = v; s.val.textContent = (Math.round(v * 10) / 10).toString(); tweenW = false; compute(); paintStatic(); caption('Re-ranked live — every weight change re-scores the whole batch.'); lp.start(); });
    });
    qa('.db-presets button', ui.body).forEach((b) => L.on(b, 'click', () => { userTouch(); setW(PRESETS[b.dataset.p]); lp.start(); caption('Preset “' + b.textContent + '”: rubric weights glide, ranks follow.'); }));
    L.on(sw, 'click', () => { userTouch(); setAnti(!anti); caption(anti ? 'Anti-cheat ON: hidden text and keyword stuffing are scored as-found, not as-claimed.' : 'Anti-cheat OFF: a stuffed résumé climbs the ranking.'); lp.start(); });
    rows.forEach((r) => {
      L.on(r.el, 'click', (e) => { if (e.target.closest('.db-ext')) return; userTouch(); setSel(r.i); });
      L.on(r.el, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); userTouch(); setSel(r.i); } });
    });

    async function auto(r) {
      try {
        caption('Anti-cheat is OFF. Watch the rubric re-rank 1,000 résumés as weights move…');
        await r.sleep(1500);
        setW(PRESETS.AGENTS); lp.start(); caption('Weighting LLM / agents: Kai’s résumé looks like a perfect fit.');
        await r.sleep(1700);
        setW(PRESETS.BACKEND); lp.start(); caption('Shift to backend: Dev and Aria rise… but Kai’s inflated Python score holds on.');
        await r.sleep(1700);
        setW(PRESETS.AGENTS); lp.start();
        await r.sleep(1500);
        caption('Anti-cheat ON — hidden white text is detected; the inflated score is struck and corrected.');
        setAnti(true); lp.start();
        await r.sleep(2200);
        setSel(10); caption('Click any candidate to see the schema-constrained extraction.');
        await r.sleep(5200);
        setSel(-1);
        setW(PRESETS.BALANCED); lp.start();
      } catch (e) { if (e !== CANCEL) console.error(e); }
    }
    function start() {
      if (run) run.cancel();
      userTouch(); setSel(-1); sig = ''; setAnti(false); setW([6, 6, 6, 6], true);
      sls.forEach((s, k) => { s.inp.value = 6; s.val.textContent = '6'; });
      rows.forEach((r) => { r.disp = 0; });
      compute(); paintStatic();
      rows.forEach((r) => { r.disp = 0; r.tot.textContent = '0'; });
      rows.forEach((r, k) => { r.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: RM() ? 1 : 360, delay: RM() ? 0 : k * 40, fill: 'backwards' }); });
      run = L.run(); lp.start(); quiet(auto(run));
    }
    L.on(ui.reset, 'click', start);
    L.add(() => clearInterval(typing));
    let tt = 0;
    L.on(host, 'pointerdown', () => { /* any touch stops the scripted demo */ }, true);
    start();
    return teardown(host, L);
  }
  window.Demos.hiring = { mount: mountHiring };

  /* ====================================================================
   * 3. PIXELSCRIBE — edit text inside an image, all in-browser
   * ==================================================================== */
  function mountPixel(host) {
    const L = life();
    const ui = frame(host, 'PIXELSCRIBE · IN-IMAGE TEXT EDITOR');
    const PW = 640, PH = 400, S = 2;
    ui.body.innerHTML =
      '<div class="db-px"><div class="db-px__main"><div class="db-pw"><div class="db-stage"><canvas class="db-lyr db-lyr--bg" aria-hidden="true"></canvas><canvas class="db-lyr db-lyr--tx" role="img" aria-label="Poster reading GRAND OPENING, SAT 10 AM, 50% OFF"></canvas><canvas class="db-lyr db-lyr--fx" aria-hidden="true"></canvas><div class="db-boxes"></div>' +
      '<span class="db-lname db-lname--0">BACKGROUND &middot; inpainted</span><span class="db-lname db-lname--1">TEXT LAYER &middot; font-matched</span><span class="db-lname db-lname--2">OCR BOXES</span></div></div>' +
      '<div class="db-px__hint"><span class="db-hint__a">HOVER TO SEE OCR &middot; CLICK TEXT TO EDIT</span></div></div>' +
      '<aside class="db-px__side"><div class="db-badge"><b>0 SERVERS</b><i></i><b>0 BYTES UPLOADED</b></div>' +
      '<ol class="db-pipe">' + ['OCR|glyphs, boxes, confidence', 'INPAINT|fill from nearby texture', 'FONT MATCH|family, weight, angle', 'RENDER|new text, same style'].map((s, i) => '<li data-s="idle"><span>0' + (i + 1) + '</span><b>' + s.split('|')[0] + '</b><em>' + s.split('|')[1] + '</em><i></i></li>').join('') + '</ol>' +
      '<div class="db-fontbox"><span class="db-lab">DETECTED</span><b class="db-fb__f">&mdash;</b><span class="db-fb__d">&mdash;</span></div>' +
      '<div class="db-px__row"><button type="button" class="db-btn db-btn--lay" aria-pressed="false">Show layers</button><span class="db-px__rt">WASM &middot; runs locally</span></div></aside></div>';
    const $ = (s) => q(s, ui.body);
    const bgC = $('.db-lyr--bg'), txC = $('.db-lyr--tx'), fxC = $('.db-lyr--fx'), boxesEl = $('.db-boxes'), stage = $('.db-stage'), pw = $('.db-pw');
    [bgC, txC, fxC].forEach((c) => { c.width = PW * S; c.height = PH * S; });
    const bg = bgC.getContext('2d'), tx = txC.getContext('2d'), fx = fxC.getContext('2d');
    const pipe = qa('.db-pipe li', ui.body), fbF = $('.db-fb__f'), fbD = $('.db-fb__d'), layBtn = $('.db-btn--lay'), hint = $('.db-hint__a');
    const cs = { ink: cv('--ink') || '#0b0b0a', ink3: cv('--ink-3') || '#1a1a17', bone: cv('--bone') || '#e9e5da', sig: cv('--signal') || '#ff4f1a', dim: cv('--dim') || '#8b8779' };
    const disp = cv('--f-display') || 'Impact, sans-serif', mono = cv('--f-mono') || 'monospace';
    const paper = '#d9d3c3';

    /* ---------- procedural poster background (no text in it) ---------- */
    function drawBG() {
      const r = rng(7), g = bg;
      g.setTransform(S, 0, 0, S, 0, 0);
      g.fillStyle = paper; g.fillRect(0, 0, PW, PH);
      // paper fibre
      for (let i = 0; i < 5200; i++) { g.fillStyle = r() < .5 ? 'rgba(120,108,84,' + (r() * .10) + ')' : 'rgba(255,250,235,' + (r() * .14) + ')'; g.fillRect(r() * PW, r() * PH, 1 + r() * 5, .6); }
      // ink wedge top-left + bottom bar
      g.fillStyle = cs.ink; g.beginPath(); g.moveTo(0, 0); g.lineTo(PW * .46, 0); g.lineTo(0, PH * .34); g.closePath(); g.fill();
      g.fillRect(0, PH - 38, PW, 38);
      // sun
      const cx = 470, cy = 252, R = 112;
      g.fillStyle = cs.sig; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      // stripes cut from the sun (paper showing through)
      g.fillStyle = paper;
      for (let k = 0; k < 6; k++) { const yy = cy + 20 + k * 17, hh = 2 + k * 1.6; g.fillRect(cx - R - 2, yy, R * 2 + 4, hh); }
      // re-ink under-bar so stripes stop at the bottom bar
      g.fillStyle = cs.ink; g.fillRect(0, PH - 38, PW, 38);
      // ink sign block for SAT 10 AM
      g.save(); g.translate(165, 300); g.rotate(-4 * Math.PI / 180); g.fillStyle = cs.ink; g.fillRect(-122, -30, 244, 60); g.strokeStyle = cs.bone; g.globalAlpha = .55; g.lineWidth = 1; g.strokeRect(-117, -25, 234, 50); g.restore();
      // halftone field
      g.fillStyle = 'rgba(11,11,10,.55)';
      for (let yy = 0; yy < 7; yy++) for (let xx = 0; xx < 16; xx++) { const rad = 1.2 + (yy / 7) * 2.4; g.beginPath(); g.arc(24 + xx * 9 + (yy % 2) * 4.5, 168 + yy * 9, rad * .55, 0, 7); g.fill(); }
      // frame + registration marks
      g.strokeStyle = cs.ink; g.lineWidth = 1.2; g.strokeRect(12, 12, PW - 24, PH - 24);
      g.fillStyle = cs.bone; for (let i = 0; i < 18; i++) g.fillRect(20 + i * 8, PH - 24, 4, 3);
      g.fillStyle = cs.ink; g.beginPath(); g.arc(PW - 30, 30, 6, 0, 7); g.fill(); g.strokeStyle = paper; g.beginPath(); g.moveTo(PW - 38, 30); g.lineTo(PW - 22, 30); g.moveTo(PW - 30, 22); g.lineTo(PW - 30, 38); g.stroke();
      // misregistered print offset (orange ghost)
      g.strokeStyle = 'rgba(255,79,26,.5)'; g.strokeRect(14, 14.5, PW - 24, PH - 24);
      // grain, creases, scuffs
      for (let i = 0; i < 26000; i++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,' + (r() * .22) + ')' : 'rgba(255,255,255,' + (r() * .18) + ')'; g.fillRect(r() * PW, r() * PH, 1, 1); }
      g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 200); g.lineTo(PW, 196); g.moveTo(320, 0); g.lineTo(324, PH); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(0, 201); g.lineTo(PW, 197); g.moveTo(321, 0); g.lineTo(325, PH); g.stroke();
      for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(233,229,218,' + (r() * .35) + ')'; g.lineWidth = .6; const x0 = r() * PW, y0 = r() * PH; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + r() * 22 - 11, y0 + r() * 8 - 4); g.stroke(); }
      const vg = g.createRadialGradient(PW / 2, PH / 2, PH * .35, PW / 2, PH / 2, PW * .72); vg.addColorStop(0, 'rgba(11,11,10,0)'); vg.addColorStop(1, 'rgba(11,11,10,.42)');
      g.fillStyle = vg; g.fillRect(0, 0, PW, PH);
    }
    // ink-dropout speckle used to make the text look printed, not typed
    const noise = document.createElement('canvas'); noise.width = PW * S; noise.height = PH * S;
    (function () { const n = noise.getContext('2d'), r = rng(31); n.fillStyle = '#000'; for (let i = 0; i < 9000; i++) { n.globalAlpha = .25 + r() * .6; const s = r() < .12 ? 2.4 : 1.2; n.fillRect(r() * PW * S, r() * PH * S, s, s); } })();

    const EL = [
      { id: 'a', orig: 'GRAND OPENING', tw: 410, x: 318, y: 96, size: 70, rot: 0, fam: disp, wt: 900, col: cs.ink, ls: 2, font: 'Condensed grotesque 900', conf: 98.4, fc: 96 },
      { id: 'b', orig: '50% OFF', tw: 190, x: 470, y: 232, size: 62, rot: 0, fam: disp, wt: 900, col: cs.ink, ls: 2, font: 'Condensed grotesque 900', conf: 95.1, fc: 94 },
      { id: 'c', orig: 'SAT 10 AM', tw: 190, x: 165, y: 300, size: 28, rot: -4, fam: mono, wt: 700, col: cs.bone, ls: 3, font: 'Monospace caps 700', conf: 97.2, fc: 91 }
    ];
    EL.forEach((e) => { e.text = e.orig; });
    const fontStr = (e, size) => e.wt + ' ' + (size || e.size) + 'px ' + e.fam;
    function measure(e, text, size) { tx.save(); tx.setTransform(1, 0, 0, 1, 0, 0); tx.font = fontStr(e, size); if ('letterSpacing' in tx) tx.letterSpacing = e.ls + 'px'; const w = tx.measureText(text).width; tx.restore(); return w; }
    function fit(e, text) { let sz = e.size; const w0 = measure(e, text, sz); if (e.maxW && w0 > e.maxW) sz = Math.floor(sz * e.maxW / w0); return sz; }
    function refit() {
      EL.forEach((e) => {
        e.size = e.size0 || (e.size0 = e.size); e.size = e.size0; const w0 = measure(e, e.orig, e.size0);
        e.size = clamp(e.size0 * e.tw / w0, e.size0 * .5, e.size0 * 1.5); e.w = measure(e, e.text, e.fsz || e.size); e.maxW = e.tw * 1.08;
      });
    }
    refit();

    // draw one element; o: {text, size, from, to} clip is a fraction of its width
    function drawEl(g, e, o) {
      const text = o && o.text != null ? o.text : e.text, size = o && o.size ? o.size : (e.fsz || e.size);
      g.save(); g.setTransform(S, 0, 0, S, 0, 0); g.translate(e.x, e.y); g.rotate(e.rot * Math.PI / 180);
      g.font = fontStr(e, size); if ('letterSpacing' in g) g.letterSpacing = e.ls + 'px';
      const w = g.measureText(text).width;
      if (o && o.from != null) { g.beginPath(); g.rect(-w / 2 + w * o.from, -size, w * (o.to - o.from), size * 2); g.clip(); }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = e.col; g.fillText(text, 0, 0);
      g.restore(); return w;
    }
    function renderText(ov) {
      tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, PW * S, PH * S);
      EL.forEach((e) => { if (ov && ov.id === e.id) { if (ov.draw) drawEl(tx, e, ov.draw); } else drawEl(tx, e); });
      tx.save(); tx.globalCompositeOperation = 'destination-out'; tx.drawImage(noise, 0, 0); tx.restore();
    }
    function placeBoxes() {
      EL.forEach((e) => {
        const w = (e.bw = measure(e, e.text, e.fsz || e.size) + 14), hh = (e.bh = (e.fsz || e.size) * 1.02 + 6);
        const b = e.box; b.style.left = ((e.x - w / 2) / PW * 100) + '%'; b.style.top = ((e.y - hh / 2) / PH * 100) + '%';
        b.style.width = (w / PW * 100) + '%'; b.style.height = (hh / PH * 100) + '%'; b.style.transform = 'rotate(' + e.rot + 'deg)';
        const cc = q('.db-ocr__c', b); if (cc) cc.textContent = e.conf.toFixed(1) + '%';
        b.setAttribute('aria-label', 'Edit text: ' + e.text);
      });
    }
    EL.forEach((e) => {
      const b = h('button', 'db-ocr', '<span class="db-ocr__t">TEXT &middot; <span class="db-ocr__c"></span></span><i></i><i></i><i></i><i></i>');
      b.type = 'button'; boxesEl.appendChild(b); e.box = b;
    });

    /* ---------- pipeline ---------- */
    let run = null, raf = 0, input = null, busy = false, userMoved = false;
    const tweenP = (ms, fn) => new Promise((res) => {
      const t0 = performance.now(); const d = RM() ? 1 : ms;
      const st = (t) => { const p = clamp((t - t0) / d, 0, 1); fn(p); if (p < 1) raf = requestAnimationFrame(st); else { raf = 0; res(); } };
      raf = requestAnimationFrame(st);
    });
    L.add(() => cancelAnimationFrame(raf));
    function pipeSet(i, s, ms) { pipe.forEach((li, k) => { if (k === i) { li.dataset.s = s; if (ms != null) q('i', li).textContent = ms; } }); }
    function pipeReset() { pipe.forEach((li) => { li.dataset.s = 'idle'; q('i', li).textContent = ''; }); }
    function clearFx() { fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, PW * S, PH * S); }
    const rotLocal = (g, e) => { g.setTransform(S, 0, 0, S, 0, 0); g.translate(e.x, e.y); g.rotate(e.rot * Math.PI / 180); };
    const typeInto = (el, text, r) => new Promise((res) => { let n = 0; const id = setInterval(() => { n += 2; el.textContent = text.slice(0, n); if (n >= text.length || r.off) { clearInterval(id); res(); } }, RM() ? 1 : 18); });

    async function pipeline(e, newText) {
      const r = (run = L.run()); busy = true; stage.classList.add('is-busy');
      const old = e.text, rng2 = rng(11 + newText.length);
      try {
        hint.textContent = 'PIPELINE RUNNING · NOTHING LEAVES THIS TAB'; pipeReset();
        // 1 OCR
        let t0 = performance.now(); pipeSet(0, 'on'); e.box.classList.add('is-read'); q('.db-ocr__t', e.box).innerHTML = 'READ &ldquo;' + old + '&rdquo; &middot; ' + e.conf.toFixed(1) + '%';
        await r.sleep(520); pipeSet(0, 'done', Math.round(performance.now() - t0) + ' ms');
        // 2 INPAINT
        t0 = performance.now(); pipeSet(1, 'on');
        const w = e.w, hh = (e.fsz || e.size) * 1.1, TS = 7;
        await tweenP(1150, (p0) => {
          const p = easeIO(p0), sx = -w / 2 + w * p;
          renderText({ id: e.id, draw: { from: p, to: 1, text: old } });
          clearFx(); rotLocal(fx, e);
          // patch-match shimmer: tiles copied from texture above/below, fading behind the scan line
          for (let u = Math.max(-w / 2 - 8, sx - 46); u < Math.min(w / 2 + 8, sx); u += TS) {
            const a = clamp(1 - (sx - u) / 46, 0, 1);
            for (let v = -hh / 2; v < hh / 2; v += TS) {
              if (rng2() > .62) continue;
              const off = (rng2() < .5 ? -1 : 1) * (6 + rng2() * 10);
              const wx = e.x + u, wy = e.y + v;
              fx.globalAlpha = a * .95; fx.drawImage(bgC, clamp(wx + off, 0, PW - TS) * S, clamp(wy, 0, PH - TS) * S, TS * S, TS * S, u, v, TS, TS);
            }
          }
          fx.globalAlpha = 1; fx.strokeStyle = cs.sig; fx.lineWidth = 1.5; fx.beginPath(); fx.moveTo(sx, -hh / 2 - 8); fx.lineTo(sx, hh / 2 + 8); fx.stroke();
          fx.fillStyle = cs.sig; fx.fillRect(sx - 3, -hh / 2 - 9, 6, 2); fx.fillRect(sx - 3, hh / 2 + 7, 6, 2);
        });
        renderText({ id: e.id, draw: null }); clearFx(); pipeSet(1, 'done', Math.round(performance.now() - t0) + ' ms');
        // 3 FONT MATCH
        t0 = performance.now(); pipeSet(2, 'on'); fbF.textContent = ''; fbD.textContent = '';
        const sz = fit(e, newText);
        const line1 = 'Detected: ' + e.font + ' · ' + e.fc + '%';
        const line2 = 'angle ' + e.rot.toFixed(1) + '° · size ' + Math.round(sz) + 'px · fill ' + (e.col === cs.bone ? 'bone' : 'ink');
        const guide = tweenP(700, (p) => {
          clearFx(); rotLocal(fx, e); fx.strokeStyle = cs.sig; fx.lineWidth = 1; fx.globalAlpha = .9; fx.setLineDash([4, 3]);
          const ww = (measure(e, newText, sz) / 2 + 10) * easeOut(p);
          [-sz * .34, sz * .34, -sz * .5, sz * .5].forEach((yy, k) => { fx.beginPath(); fx.moveTo(-ww, yy); fx.lineTo(ww, yy); fx.globalAlpha = k < 2 ? .95 : .4; fx.stroke(); });
          fx.setLineDash([]);
        });
        await typeInto(fbF, line1, r); fbD.textContent = line2; await guide; clearFx();
        pipeSet(2, 'done', Math.round(performance.now() - t0) + ' ms');
        // 4 RENDER
        t0 = performance.now(); pipeSet(3, 'on'); e.fsz = sz;
        await tweenP(620, (p0) => {
          const p = easeOut(p0);
          renderText({ id: e.id, draw: { text: newText, size: sz, from: 0, to: p } });
          clearFx(); rotLocal(fx, e); const ww = measure(e, newText, sz), xx = -ww / 2 + ww * p;
          fx.fillStyle = cs.sig; fx.globalAlpha = 1 - p0 * .8; fx.fillRect(xx - 1, -sz * .55, 2, sz * 1.1);
        });
        e.text = newText; e.w = measure(e, newText, sz); renderText(); clearFx(); placeBoxes();
        pipeSet(3, 'done', Math.round(performance.now() - t0) + ' ms');
        e.conf = 97 + rng2() * 2.4; placeBoxes();
        e.box.classList.remove('is-read'); q('.db-ocr__t', e.box).innerHTML = 'TEXT &middot; <span class="db-ocr__c">' + e.conf.toFixed(1) + '%</span>';
        hint.textContent = 'DONE · CLICK ANY TEXT TO EDIT · NOTHING WAS UPLOADED';
      } catch (err) { if (err !== CANCEL) console.error(err); }
      busy = false; stage.classList.remove('is-busy');
    }

    /* ---------- inline editor ---------- */
    function closeInput() { if (input) { input.remove(); input = null; } qa('.db-ocr.is-edit', boxesEl).forEach((b) => b.classList.remove('is-edit')); }
    function openInput(e, ghost) {
      if (busy || stage.classList.contains('is-exploded')) return null;
      closeInput(); e.box.classList.add('is-edit');
      const inp = h('input', 'db-edit'); inp.type = 'text'; inp.value = e.text; inp.maxLength = 18; inp.spellcheck = false; inp.setAttribute('aria-label', 'New text for ' + e.text);
      const k = pw.clientWidth / PW;
      inp.style.left = (e.x / PW * 100) + '%'; inp.style.top = (e.y / PH * 100) + '%';
      inp.style.width = Math.max(e.bw * k, 130) + 'px'; inp.style.fontSize = Math.max(12, Math.min(22, (e.fsz || e.size) * k * .5)) + 'px';
      inp.style.transform = 'translate(-50%,-50%) rotate(' + e.rot + 'deg)';
      stage.appendChild(inp); input = inp;
      if (!ghost) { inp.focus(); inp.select(); }
      let done = false;
      const commit = (ok) => {
        if (done) return; done = true;
        const v = inp.value.trim().toUpperCase();
        closeInput();
        if (ok && v && v !== e.text) quiet(pipeline(e, v));
      };
      L.on(inp, 'keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); commit(true); } else if (ev.key === 'Escape') { commit(false); } });
      L.on(inp, 'blur', () => { if (!ghost) commit(true); });
      inp._commit = commit; inp._ghost = !!ghost; return inp;
    }
    EL.forEach((e) => { L.on(e.box, 'click', () => { userMoved = true; if (run) { /* let running pipeline finish */ } autoRun && autoRun.cancel(); openInput(e); }); });
    L.on(pw, 'pointerdown', () => { if (input && input._ghost) { if (autoRun) autoRun.cancel(); closeInput(); } }, true);
    L.on(layBtn, 'click', () => {
      const on = !stage.classList.contains('is-exploded'); closeInput();
      stage.classList.toggle('is-exploded', on); pw.classList.toggle('is-exploded', on); layBtn.setAttribute('aria-pressed', String(on)); layBtn.textContent = on ? 'Hide layers' : 'Show layers';
    });

    /* ---------- auto-play ---------- */
    let autoRun = null;
    async function auto(r) {
      try {
        await r.sleep(1500);
        const e = EL[1]; if (busy) return;
        const inp = openInput(e, true); if (!inp) return;
        inp.value = ''; inp.focus({ preventScroll: true });
        const t = '70% OFF';
        for (let i = 1; i <= t.length; i++) { await r.sleep(120); inp.value = t.slice(0, i); }
        await r.sleep(380); if (inp._commit) { inp.value = t; inp._commit(true); }
      } catch (err) { if (err !== CANCEL) console.error(err); }
    }
    function reset() {
      if (autoRun) autoRun.cancel(); if (run) run.cancel(); cancelAnimationFrame(raf); closeInput(); busy = false; stage.classList.remove('is-busy');
      EL.forEach((e) => { e.text = e.orig; e.fsz = 0; e.conf = { a: 98.4, b: 95.1, c: 97.2 }[e.id]; e.w = measure(e, e.text, e.size); e.box.classList.remove('is-read'); q('.db-ocr__t', e.box).innerHTML = 'TEXT &middot; <span class="db-ocr__c"></span>'; });
      renderText(); clearFx(); placeBoxes(); pipeReset(); fbF.textContent = '—'; fbD.textContent = '—';
      hint.textContent = 'HOVER TO SEE OCR · CLICK TEXT TO EDIT';
      autoRun = L.run(); quiet(auto(autoRun));
    }
    drawBG(); renderText(); placeBoxes();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!L.dead && !busy && EL.every((e) => e.text === e.orig)) { refit(); renderText(); placeBoxes(); } });
    L.on(ui.reset, 'click', reset);
    L.on(window, 'resize', () => { if (input) closeInput(); });
    reset();
    return teardown(host, L);
  }
  window.Demos.pixelscribe = { mount: mountPixel };

  /* ====================================================================
   * 4. FUND — staff refund / discount / void anomaly flags
   * ==================================================================== */
  function mountFund(host) {
    const L = life();
    const ui = frame(host, 'FUND · STAFF-ANOMALY FLAGS');
    const N = 40;
    const TABS = [
      { k: 'refunds', n: 'Refunds', max: 8, verb: 'refunds', a: .3, b: .1, seed: 5, why: ['refunds after closing time', 'refunds back to the same card', 'refunds with no receipt scanned'] },
      { k: 'discounts', n: 'Discounts', max: 14, verb: 'discounts', a: .55, b: .1, seed: 17, why: ['manager-override discounts above 30%', 'discounts keyed with no customer attached', 'discounts applied right before a void'] },
      { k: 'voids', n: 'Voids', max: 5, verb: 'voids', a: .2, b: .1, seed: 29, why: ['voids after the payment was taken', 'voids in the last 10 minutes of a shift', 'voids on cash-only tills'] }
    ];
    ui.body.innerHTML =
      '<div class="db-fu__read"><span>FLAGS WITH A REASON: <b>100%</b></span><span class="db-fu__cnt">FLAGGED <b>0</b> / ' + N + '</span><span class="db-fu__head">AUDIT HEAD <b>&mdash;</b></span></div>' +
      '<div class="db-fu"><div class="db-fu__l"><div class="db-fu__tabs" role="tablist">' + TABS.map((t, i) => '<button type="button" role="tab" aria-selected="' + (i === 0) + '" data-t="' + i + '">' + t.n + '</button>').join('') + '</div>' +
      '<div class="db-fu__cv"><canvas aria-label="Scatter plot: each point is an employee, own usual rate on x, this week on y" role="img"></canvas><div class="db-tip" hidden></div></div>' +
      '<label class="db-fu__sl"><span>SENSITIVITY <i>flag beyond</i> <b>3.0</b><em>&sigma;</em> <i>of own history</i></span><input type="range" min="1.5" max="5" step="0.1" value="3" aria-label="Z-score threshold"></label></div>' +
      '<aside class="db-fu__r"><div class="db-lab">CURRENT FLAGS <i>plain-English reason &middot; hash</i></div><ol class="db-flags"></ol></aside></div>';
    const $ = (s) => q(s, ui.body);
    const cvs = $('canvas'), ctx = cvs.getContext('2d'), tip = $('.db-tip'), wrap = $('.db-fu__cv'), list = $('.db-flags'), slider = $('.db-fu__sl input'), thrB = $('.db-fu__sl b');
    const cntB = $('.db-fu__cnt b'), headB = $('.db-fu__head b'), tabBtns = qa('.db-fu__tabs button', ui.body);
    const col = { bone: cv('--bone') || '#e9e5da', dim: cv('--dim') || '#8b8779', sig: cv('--signal') || '#ff4f1a', amber: cv('--amber') || '#f2b300', faint: cv('--faint') || '#4a4840', mono: cv('--f-mono') || 'monospace' };

    /* data: one stable set of employees, different behaviour per tab */
    const sigma = (T, x) => T.a + T.b * x;
    const emps = [];
    for (let i = 0; i < N; i++) emps.push({ id: 'E-' + (101 + i), store: 'Store ' + String(1 + ((i * 5) % 8)).padStart(2, '0'), x: [], y: [], z: [], cx: 0, cy: 0, f: 0, ph: i * .17 });
    const gauss = (r) => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) / .707; };
    const peerMed = [];
    TABS.forEach((T, ti) => {
      const r = rng(T.seed * 977);
      const planted = {}; [[0, 6.4], [1, 4.8], [2, 3.7], [3, 3.1], [4, 2.5], [5, 2.0]].forEach((p) => { planted[Math.floor(r() * N)] = p[1]; });
      emps.forEach((e, i) => {
        const x = T.max * (.08 + r() * .62), s = sigma(T, x);
        let z = planted[i] != null ? planted[i] : gauss(r) * .55;
        z = Math.min(z, 2.1 + (planted[i] != null ? 5 : 0));
        e.x[ti] = x; e.y[ti] = Math.max(.02, x + z * s); e.z[ti] = z;
        if (planted[i] == null && z > 1.5) { e.y[ti] = x + 1.2 * s; e.z[ti] = 1.2; }
        e.n = e.n || [];
      });
      const ys = emps.map((e) => e.y[ti]).sort((a, b) => a - b); peerMed[ti] = (ys[N / 2 - 1] + ys[N / 2]) / 2;
    });
    emps.forEach((e, i) => { e.cx = e.x[0]; e.cy = e.y[0]; });
    const reasonOf = (e, ti) => {
      const T = TABS[ti], own = e.y[ti] / e.x[ti], peers = e.y[ti] / peerMed[ti], z = e.z[ti];
      const n = Math.max(3, Math.round(2 + z * 0.9)), w = T.why[(i2(e) + ti) % 3];
      return T.verb + ' ' + own.toFixed(1) + '× own usual and ' + peers.toFixed(1) + '× peers — ' + n + ' ' + w;
    };
    const i2 = (e) => parseInt(e.id.slice(2), 10);

    /* state */
    let tab = 0, thr = 3, hover = null, pinned = null, W = 0, Hh = 0, dpr = 1, axMax = TABS[0].max, axFrom = axMax, axTo = axMax, trans = null, run = null, chainQ = Promise.resolve(), head = '0'.repeat(64);
    const items = new Map();
    const PAD = { l: 44, r: 14, t: 14, b: 34 };
    const px = (x) => PAD.l + (x / axMax) * (W - PAD.l - PAD.r);
    const py = (y) => Hh - PAD.b - (y / axMax) * (Hh - PAD.t - PAD.b);

    function resize() {
      const r = wrap.getBoundingClientRect(); W = Math.max(200, r.width); Hh = Math.max(200, r.height); dpr = Math.min(2, window.devicePixelRatio || 1);
      cvs.width = Math.round(W * dpr); cvs.height = Math.round(Hh * dpr); cvs.style.width = W + 'px'; cvs.style.height = Hh + 'px';
    }
    function flagged(ti, t) { return emps.filter((e) => e.z[ti] > t).sort((a, b) => b.z[ti] - a.z[ti]); }

    /* flag list: diff, slide in / out, chain hashes */
    function syncList() {
      const fl = flagged(tab, thr), want = new Set(fl.map((e) => tab + ':' + e.id));
      items.forEach((li, key) => { if (!want.has(key)) { items.delete(key); li.classList.add('is-out'); setTimeout(() => li.remove(), RM() ? 0 : 320); } });
      let prev = null;
      fl.forEach((e) => {
        const key = tab + ':' + e.id; let li = items.get(key);
        if (!li) {
          const reason = reasonOf(e, tab);
          li = h('li', 'db-flag-i', '<div><b>' + e.id + ' &middot; ' + e.store + '</b><span>z ' + e.z[tab].toFixed(1) + '</span></div><p>' + reason + '</p><i>#&hellip;</i>');
          li.tabIndex = 0; items.set(key, li); li._e = e;
          const kk = key;
          chainQ = chainQ.then(async () => { const hx = await sha(head + '|' + kk + '|' + reason); head = hx; if (!L.dead) { q('i', li).textContent = '#' + hx.slice(0, 8); li.title = 'sha256 = ' + hx; headB.textContent = '#' + hx.slice(0, 8); } });
          L.on(li, 'click', () => { auto && auto.cancel(); pin(e); });
          L.on(li, 'pointerenter', () => { hover = e; });
          L.on(li, 'pointerleave', () => { if (hover === e) hover = null; });
          if (prev && prev.nextSibling) list.insertBefore(li, prev.nextSibling); else if (prev) list.appendChild(li); else list.insertBefore(li, list.firstChild);
          if (!RM()) li.animate([{ opacity: 0, transform: 'translateX(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
        } else {
          // keep sorted order
          if (prev ? prev.nextSibling !== li : list.firstChild !== li) { if (prev && prev.nextSibling) list.insertBefore(li, prev.nextSibling); else if (prev) list.appendChild(li); else list.insertBefore(li, list.firstChild); }
        }
        prev = li;
      });
      cntB.textContent = fl.length;
      if (!fl.length && !list.querySelector('.db-empty')) { /* empty note handled by CSS :empty */ }
    }

    /* tooltip */
    function showTip(e) {
      if (!e) { tip.hidden = true; return; }
      const z = e.z[tab], flag = z > thr;
      tip.hidden = false; tip.classList.toggle('is-flag', flag);
      tip.innerHTML = '<b>' + e.id + ' &middot; ' + e.store + '</b><p>' + (flag ? reasonOf(e, tab) : TABS[tab].verb + ' within the normal range — ' + (e.y[tab] / e.x[tab]).toFixed(1) + '× own usual, ' + (e.y[tab] / peerMed[tab]).toFixed(1) + '× peers') + '</p><i>usual ' + e.x[tab].toFixed(1) + '% &rarr; this week ' + e.y[tab].toFixed(1) + '% &middot; z ' + z.toFixed(1) + '</i>';
      const tx = px(e.cx), ty = py(e.cy), tw = tip.offsetWidth || 230, th = tip.offsetHeight || 90;
      let l = tx + 14; if (l + tw > W - 4) l = tx - tw - 14; l = clamp(l, 4, W - tw - 4);
      let t = ty - th / 2; t = clamp(t, 4, Hh - th - 4);
      tip.style.transform = 'translate(' + Math.round(l) + 'px,' + Math.round(t) + 'px)';
    }
    function pin(e) { pinned = pinned === e ? null : e; showTip(pinned || hover); }

    /* draw */
    function draw(t) {
      if (!W) return;
      const g = ctx; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh);
      const T = TABS[tab], pl = PAD.l, pr = W - PAD.r, pt = PAD.t, pb = Hh - PAD.b;
      g.font = '10px ' + col.mono; g.textBaseline = 'middle';
      // grid + ticks
      const step = axMax / 4;
      for (let i = 0; i <= 4; i++) {
        const v = i * step, X = px(v), Y = py(v);
        g.strokeStyle = 'rgba(233,229,218,.07)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X + .5, pt); g.lineTo(X + .5, pb); g.moveTo(pl, Y + .5); g.lineTo(pr, Y + .5); g.stroke();
        g.fillStyle = col.dim; g.textAlign = 'right'; g.fillText(v.toFixed(v % 1 ? 1 : 0), pl - 7, Y);
        g.textAlign = 'center'; g.fillText(v.toFixed(v % 1 ? 1 : 0), X, pb + 12);
      }
      g.strokeStyle = 'rgba(233,229,218,.3)'; g.beginPath(); g.moveTo(pl + .5, pt); g.lineTo(pl + .5, pb + .5); g.lineTo(pr, pb + .5); g.stroke();
      g.fillStyle = col.dim; g.textAlign = 'center'; g.fillText('OWN USUAL RATE (% of sales)', (pl + pr) / 2, Hh - 6);
      g.save(); g.translate(11, (pt + pb) / 2); g.rotate(-Math.PI / 2); g.fillText('THIS WEEK (%)', 0, 0); g.restore();
      // band
      g.save(); g.beginPath(); g.rect(pl, pt, pr - pl, pb - pt); g.clip();
      const xs = [0, axMax], up = (x) => x + thr * sigma(T, x), lo = (x) => Math.max(0, x - thr * sigma(T, x));
      g.beginPath(); g.moveTo(px(0), py(lo(0))); xs.forEach((x) => g.lineTo(px(x), py(lo(x)))); g.lineTo(px(axMax), py(up(axMax))); g.lineTo(px(0), py(up(0))); g.closePath();
      g.fillStyle = 'rgba(233,229,218,.055)'; g.fill();
      g.strokeStyle = 'rgba(233,229,218,.34)'; g.setLineDash([5, 4]); g.lineWidth = 1;
      g.beginPath(); g.moveTo(px(0), py(up(0))); g.lineTo(px(axMax), py(up(axMax))); g.stroke();
      g.beginPath(); g.moveTo(px(0), py(lo(0))); g.lineTo(px(axMax), py(lo(axMax))); g.stroke();
      g.setLineDash([]); g.strokeStyle = 'rgba(233,229,218,.2)'; g.beginPath(); g.moveTo(px(0), py(0)); g.lineTo(px(axMax), py(axMax)); g.stroke();
      // peer median
      const pm = py(peerMed[tab]); g.strokeStyle = col.amber; g.globalAlpha = .55; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(pl, pm); g.lineTo(pr, pm); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      g.restore();
      g.fillStyle = col.amber; g.textAlign = 'right'; g.fillText('PEER MEDIAN ' + peerMed[tab].toFixed(1) + '%', pr - 2, pm - 8);
      g.fillStyle = col.dim; g.textAlign = 'left'; const bx = px(axMax * .62), by = py(up(axMax * .62)); g.fillText('+' + thr.toFixed(1) + 'σ BAND', bx + 6, by - 8);
      // points
      const hot = pinned || hover;
      emps.forEach((e) => {
        const fl = e.z[tab] > thr; e.f += ((fl ? 1 : 0) - e.f) * .14; if (Math.abs(e.f - (fl ? 1 : 0)) < .01) e.f = fl ? 1 : 0;
        const X = px(e.cx), Y = py(e.cy);
        if (e.f > .02) {
          const ph = ((t / 1500) + e.ph) % 1; g.globalAlpha = (1 - ph) * .55 * e.f; g.strokeStyle = col.sig; g.lineWidth = 1; g.beginPath(); g.arc(X, Y, 5 + ph * 13 * (RM() ? 0 : 1), 0, 7); g.stroke(); g.globalAlpha = 1;
        }
        g.fillStyle = col.bone; g.globalAlpha = .72 * (1 - e.f); g.beginPath(); g.arc(X, Y, 3, 0, 7); g.fill();
        g.globalAlpha = e.f; g.fillStyle = col.sig; g.beginPath(); g.arc(X, Y, 3 + 2.2 * e.f, 0, 7); g.fill(); g.globalAlpha = 1;
        if (hot === e) { g.strokeStyle = col.bone; g.lineWidth = 1; g.strokeRect(X - 8.5, Y - 8.5, 17, 17); }
      });
    }

    const lp = loop(L, host, (t, dt) => {
      if (trans) {
        const p = (t - trans.t0) / 800; let busy = false;
        axMax = lerp(axFrom, axTo, easeIO(clamp(p, 0, 1)));
        emps.forEach((e, i) => { const pp = clamp((p * 800 - i * 7) / 560, 0, 1), k = easeOut(pp); e.cx = lerp(trans.fx[i], e.x[tab], k); e.cy = lerp(trans.fy[i], e.y[tab], k); if (pp < 1) busy = true; });
        if (!busy && p >= 1) { trans = null; axMax = axTo; }
        if (hover || pinned) showTip(pinned || hover);
      }
      draw(t);
    });

    function setTab(i) {
      if (i === tab && !trans) return;
      tab = i; tabBtns.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
      trans = { t0: performance.now(), fx: emps.map((e) => e.cx), fy: emps.map((e) => e.cy) };
      axFrom = axMax; axTo = TABS[i].max; if (RM()) { trans = null; axMax = axTo; emps.forEach((e) => { e.cx = e.x[i]; e.cy = e.y[i]; }); }
      pinned = null; showTip(hover); syncList(); lp.start();
    }
    function setThr(v) { thr = clamp(v, 1.5, 5); slider.value = thr; thrB.textContent = thr.toFixed(1); syncList(); if (pinned || hover) showTip(pinned || hover); lp.start(); }

    /* input */
    let auto = null;
    const nearest = (ev) => { const r = cvs.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top; let best = null, bd = 18 * 18; emps.forEach((e) => { const dx = px(e.cx) - mx, dy = py(e.cy) - my, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = e; } }); return best; };
    L.on(cvs, 'pointermove', (ev) => { if (ev.pointerType === 'touch') return; const e = nearest(ev); if (e !== hover) { hover = e; cvs.style.cursor = e ? 'pointer' : 'default'; if (!pinned) showTip(e); } });
    L.on(cvs, 'pointerleave', () => { hover = null; if (!pinned) showTip(null); });
    L.on(cvs, 'pointerdown', (ev) => { if (auto) auto.cancel(); const e = nearest(ev); if (e) { hover = e; pin(e); } else { pinned = null; showTip(null); } });
    L.on(slider, 'input', () => { if (auto) auto.cancel(); setThr(parseFloat(slider.value)); });
    tabBtns.forEach((b, i) => L.on(b, 'click', () => { if (auto) auto.cancel(); setTab(i); }));
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => { resize(); lp.start(); }); ro.observe(wrap); L.add(() => ro.disconnect()); }
    L.on(window, 'resize', resize);

    async function script(r) {
      try {
        await r.sleep(1500);
        const sweep = async (to, ms) => { const from = thr, n = Math.max(1, Math.round(ms / 50)); for (let i = 1; i <= n; i++) { await r.sleep(50); setThr(from + (to - from) * easeIO(i / n)); } };
        await sweep(1.9, 1500); await r.sleep(500);
        await sweep(4.6, 1900); await r.sleep(400);
        await sweep(3.0, 1100); await r.sleep(500);
        const top = flagged(tab, thr)[0]; if (top) pin(top);
      } catch (e) { if (e !== CANCEL) console.error(e); }
    }
    function start() {
      if (auto) auto.cancel();
      pinned = null; hover = null; showTip(null); items.forEach((li) => li.remove()); items.clear(); list.textContent = '';
      tab = 0; trans = null; axMax = TABS[0].max; emps.forEach((e) => { e.cx = e.x[0]; e.cy = e.y[0]; e.f = 0; });
      tabBtns.forEach((b, k) => b.setAttribute('aria-selected', String(k === 0)));
      thr = 3; slider.value = 3; thrB.textContent = '3.0';
      chainQ = chainQ.then(() => { head = '0'.repeat(64); }); headB.textContent = '—';
      resize(); syncList(); lp.start();
      auto = L.run(); quiet(script(auto));
    }
    L.on(ui.reset, 'click', start);
    start();
    return teardown(host, L);
  }
  window.Demos.fund = { mount: mountFund };
})();
