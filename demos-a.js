/* demos-a.js — live demos: pip, jarvis, nerve, verity. Simulated in-browser, no network. */
(function () {
  'use strict';
  window.Demos = window.Demos || {};

  const RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  function h(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  function colors() {
    const s = getComputedStyle(document.documentElement);
    const g = (k, f) => (s.getPropertyValue(k) || '').trim() || f;
    return {
      ink: g('--ink', '#0b0b0a'), ink2: g('--ink-2', '#121210'), ink3: g('--ink-3', '#1a1a17'),
      bone: g('--bone', '#e9e5da'), dim: g('--dim', '#8b8779'), faint: g('--faint', '#4a4840'),
      line: g('--line', 'rgba(233,229,218,.12)'), line2: g('--line-2', 'rgba(233,229,218,.24)'),
      signal: g('--signal', '#ff4f1a'), amber: g('--amber', '#f2b300'),
      mono: g('--f-mono', 'monospace')
    };
  }
  function rgba(hex, a) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return hex;
    const n = parseInt(m[1], 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* lifecycle context: every timer / listener / rAF is registered so unmount leaves nothing running */
  function ctx() {
    const timers = new Set(), waits = new Set(), offs = [];
    let raf = 0, loopFn = null, last = 0, dead = false;
    const api = {
      get dead() { return dead; },
      wait(ms) {
        return new Promise((res) => {
          if (dead) return;
          const id = setTimeout(() => { waits.delete(id); res(); }, ms);
          waits.add(id);
        });
      },
      cancelWaits() { waits.forEach(clearTimeout); waits.clear(); },
      timeout(fn, ms) {
        if (dead) return 0;
        const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
        timers.add(id); return id;
      },
      clear(id) { clearTimeout(id); timers.delete(id); },
      on(t, ev, fn, o) { if (!t) return; t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); },
      loop(fn) {
        loopFn = fn;
        if (raf || dead) return;
        const tick = (t) => {
          raf = requestAnimationFrame(tick);
          if (document.hidden) { last = 0; return; }
          const dt = last ? Math.min(64, t - last) : 16;
          last = t;
          if (loopFn) loopFn(t, dt);
        };
        raf = requestAnimationFrame(tick);
      },
      stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; loopFn = null; last = 0; },
      dispose() {
        dead = true;
        api.stopLoop();
        timers.forEach(clearTimeout); timers.clear();
        api.cancelWaits();
        offs.forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
        offs.length = 0;
      }
    };
    return api;
  }

  /* framed instrument shell shared by all four demos */
  function shell(host, key, label, onReset, extraCls) {
    host.innerHTML = '';
    const root = h(
      '<div class="da da-' + key + ' ' + (extraCls || '') + '">' +
        '<div class="da__bar">' +
          '<span class="da__sig" aria-hidden="true"><i></i></span>' +
          '<span class="da__live">LIVE DEMO <b>·</b> SIMULATED IN YOUR BROWSER</span>' +
          '<span class="da__tag">' + esc(label) + '</span>' +
          '<button type="button" class="da__reset" aria-label="Reset demo">&#8634; RESET</button>' +
        '</div>' +
        '<div class="da__body"></div>' +
      '</div>');
    host.appendChild(root);
    const btn = $('.da__reset', root);
    if (btn && onReset) btn.addEventListener('click', onReset);
    return { root, body: $('.da__body', root), reset: btn };
  }

  /* DPR-aware canvas that tracks its CSS size */
  function fit(C, canvas, cb) {
    const g = canvas.getContext('2d');
    const st = { g, w: 0, h: 0, dpr: 1 };
    function size() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(10, Math.round(r.width)), hh = Math.max(10, Math.round(r.height));
      if (w === st.w && hh === st.h && dpr === st.dpr) return;
      st.w = w; st.h = hh; st.dpr = dpr;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (cb) cb(st);
    }
    size();
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(size); ro.observe(canvas);
      C.on({ addEventListener() {}, removeEventListener() { ro.disconnect(); } }, 'x', null);
    } else { C.on(window, 'resize', size); }
    st.size = size;
    return st;
  }

  /* ============================== PIP ============================== */
  window.Demos.pip = { mount(host) {
    const C = ctx();
    let touched = false, gen = 0, chain = Promise.resolve(), pending = 0;
    const S = shell(host, 'pip', 'PIP · PRIVATE SIDEKICK', () => reset());
    S.body.innerHTML =
      '<div class="da-pip__main">' +
        '<div class="da-phone" role="group" aria-label="Pip chat">' +
          '<div class="da-phone__top"><span class="da-phone__av">P</span>' +
            '<div class="da-phone__who"><b>Pip</b><small>your own chat &middot; on your laptop</small></div>' +
            '<span class="da-phone__enc">PRIVATE</span></div>' +
          '<div class="da-phone__msgs" role="log" aria-live="polite"></div>' +
          '<div class="da-phone__chips"></div>' +
          '<form class="da-phone__form" autocomplete="off"><input type="text" maxlength="120" placeholder="Message yourself&hellip;" aria-label="Message Pip"><button type="submit" aria-label="Send message">&uarr;</button></form>' +
        '</div>' +
        '<aside class="da-pip__side" aria-label="What Pip did">' +
          '<div class="da-pip__sidehd"><span>WHAT PIP DID</span><em class="da-pip__runlbl">idle</em></div>' +
          '<ol class="da-pip__steps"></ol>' +
          '<div class="da-pip__tiers">' +
            '<div data-t="1"><i></i><span>READ &amp; LOCAL</span><small>runs on its own</small></div>' +
            '<div data-t="2"><i></i><span>DRAFTS</span><small>shown, never sent</small></div>' +
            '<div data-t="3"><i></i><span>ACTIONS</span><small>wait for your yes</small></div>' +
          '</div>' +
          '<p class="da-pip__note">Pip reads. <b>You decide.</b> Nothing leaves your laptop without a tap.</p>' +
        '</aside>' +
      '</div>';
    const msgs = $('.da-phone__msgs', S.body), form = $('.da-phone__form', S.body), input = $('input', form);
    const chipsEl = $('.da-phone__chips', S.body), stepsEl = $('.da-pip__steps', S.body), runLbl = $('.da-pip__runlbl', S.body);
    const tiers = $$('.da-pip__tiers > div', S.body);

    const PROMPTS = [
      ['Remind me', 'Remind me to submit the report at 6pm'],
      ['Find Wi-Fi password', 'Find the message with the Wi-Fi password'],
      ['Reply to Aditya', 'Reply to Aditya: running 10 min late'],
      ['Flight ticket', 'Check Gmail for my flight ticket'],
      ['Run tests', 'Run the tests in my project'],
      ['Mute laptop', 'Mute my laptop']
    ];
    PROMPTS.forEach((p) => {
      const b = h('<button type="button" class="da-chip">' + esc(p[0]) + '</button>');
      C.on(b, 'click', () => { touched = true; submit(p[1]); });
      chipsEl.appendChild(b);
    });

    const scroll = () => { msgs.scrollTo({ top: msgs.scrollHeight, behavior: RM ? 'auto' : 'smooth' }); };
    function addUser(text) {
      const m = h('<div class="da-msg da-msg--me"><p>' + esc(text) + '</p><time>' + nowHM() + ' &#10003;&#10003;</time></div>');
      msgs.appendChild(m); scroll();
    }
    function addPip(inner, cls) {
      const m = h('<div class="da-msg da-msg--pip ' + (cls || '') + '">' + inner + '<time>' + nowHM() + '</time></div>');
      msgs.appendChild(m); scroll(); return m;
    }
    function typing() {
      const t = h('<div class="da-msg da-msg--pip da-typing" aria-label="Pip is typing"><span></span><span></span><span></span></div>');
      msgs.appendChild(t); scroll(); return t;
    }
    /* side panel steps */
    function begin(title, tier, steps) {
      runLbl.textContent = title;
      stepsEl.innerHTML = '';
      steps.forEach((s, i) => {
        stepsEl.appendChild(h('<li><span class="da-pip__n">' + pad(i + 1) + '</span><span class="da-pip__k">' + esc(s[0]) + '</span><span class="da-pip__v">' + esc(s[1]) + '</span><em></em></li>'));
      });
      tiers.forEach((t) => t.classList.toggle('is-on', t.getAttribute('data-t') === String(tier)));
    }
    function light(i, ms, hold) {
      const li = stepsEl.children[i]; if (!li) return;
      for (let k = 0; k < i; k++) { stepsEl.children[k].classList.remove('is-now'); stepsEl.children[k].classList.add('is-done'); }
      li.classList.add('is-now');
      if (ms != null) $('em', li).textContent = ms + ' ms';
      if (hold) li.classList.add('is-hold');
    }
    function done(i, ms) {
      const li = stepsEl.children[i]; if (!li) return;
      li.classList.remove('is-now', 'is-hold'); li.classList.add('is-done');
      if (ms != null) $('em', li).textContent = ms;
    }
    const lock = '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><rect x="2" y="5.5" width="8" height="5.5" fill="none" stroke="currentColor"/><path d="M4 5.5V3.8a2 2 0 0 1 4 0v1.7" fill="none" stroke="currentColor"/></svg>';

    async function think(ms) { const t = typing(); await C.wait(ms); t.remove(); }

    /* ---- scenarios ---- */
    const SC = {
      async reminder(text) {
        let when = '18:00', label = 'Submit the report';
        const m = /(\d{1,2})(?::(\d\d))?\s*(am|pm)/i.exec(text);
        if (m) { let hh = +m[1] % 12; if (/pm/i.test(m[3])) hh += 12; when = pad(hh) + ':' + (m[2] || '00'); }
        const t = /remind(?: me)?(?: to)?\s+(.+?)(?:\s+(?:at|by|in)\s+\d.*)?$/i.exec(text);
        if (t && t[1]) label = t[1].charAt(0).toUpperCase() + t[1].slice(1);
        begin('reminder', 1, [['ROUTE', 'intent = reminder'], ['SKILL', 'scheduler.create'], ['PARSE', '"' + (m ? m[0] : '6pm') + '" → ' + when], ['WRITE', 'local reminders.db'], ['REPLY', 'confirmation card']]);
        light(0, 6); const t1 = typing(); await C.wait(420); light(1, 3); await C.wait(380); light(2, 1); await C.wait(300); light(3, 4); await C.wait(380); light(4);
        t1.remove();
        addPip('<div class="da-card"><div class="da-card__hd"><span>REMINDER SET</span><span class="da-card__ok">SAVED LOCALLY</span></div>' +
          '<div class="da-card__big">' + esc(when) + '</div><p class="da-card__t">' + esc(label) + '</p><div class="da-card__meta">TODAY &middot; I will ping this chat</div></div>');
        done(4);
      },
      async search() {
        begin('search', 1, [['ROUTE', 'intent = search'], ['SKILL', 'chat.search (read-only)'], ['QUERY', '"wifi password"'], ['INDEX', 'local SQLite FTS'], ['REPLY', 'top match']]);
        light(0, 5); const t1 = typing(); await C.wait(380); light(1, 3); await C.wait(300); light(2, 2); await C.wait(260); light(3, 38); await C.wait(520); light(4);
        t1.remove();
        const m = addPip('<div class="da-card"><div class="da-card__hd"><span>SEARCH &middot; 1 MATCH</span><span class="da-card__ok">READ-ONLY</span></div>' +
          '<div class="da-card__res"><small>Rahul &middot; Tue 14:22</small><p>the flat wifi password is <mark>mango-lantern-42</mark> don&rsquo;t share it around</p></div>' +
          '<div class="da-card__meta">searched <b class="da-count">0</b> messages in <b class="da-ms">0</b>ms &middot; on this laptop</div></div>');
        const cnt = $('.da-count', m), ms = $('.da-ms', m);
        const t0 = performance.now();
        for (let i = 0; i < 14; i++) { const k = (i + 1) / 14; cnt.textContent = Math.round(12408 * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US'); ms.textContent = Math.round(38 * k); await C.wait(30); }
        cnt.textContent = '12,408'; ms.textContent = '38';
        done(4);
      },
      async draft(text) {
        let who = 'Aditya', body = 'running 10 min late';
        const m = /reply(?:\s+to)?\s+([A-Za-z]+)\s*[:,\-]?\s*(.*)$/i.exec(text);
        if (m) { who = m[1].charAt(0).toUpperCase() + m[1].slice(1); if (m[2]) body = m[2]; }
        begin('draft reply', 2, [['ROUTE', 'intent = reply'], ['SKILL', 'compose.draft'], ['DRAFT', 'to ' + who], ['LOCK', 'send is disabled'], ['AWAIT', 'waiting for your yes']]);
        light(0, 5); const t1 = typing(); await C.wait(380); light(1, 220); await C.wait(520); light(2); await C.wait(300); light(3); await C.wait(300); light(4, null, true);
        t1.remove();
        const msg = addPip('<div class="da-card da-card--draft"><div class="da-card__hd"><span>DRAFT &middot; TO ' + esc(who.toUpperCase()) + '</span><span class="da-card__lock">' + lock + ' WAITING FOR YOUR YES</span></div>' +
          '<p class="da-card__quote">&ldquo;<span class="da-draft__txt">' + esc(body) + '</span>&rdquo;</p>' +
          '<div class="da-card__meta">NOT SENT. Pip cannot send this on its own.</div>' +
          '<div class="da-card__acts"><button type="button" data-a="send" class="is-primary">Send</button><button type="button" data-a="edit">Edit</button><button type="button" data-a="discard">Discard</button></div></div>');
        const card = $('.da-card', msg), acts = $('.da-card__acts', card), lk = $('.da-card__lock', card), q = $('.da-draft__txt', card);
        const myGen = gen;
        const finish = (state, label, cls) => {
          touched = true;
          card.classList.add('is-' + state); acts.remove(); lk.className = 'da-card__' + cls; lk.innerHTML = label;
          $('.da-card__meta', card).textContent = state === 'sent' ? 'Sent after your tap. Delivered to ' + who + '.' : 'Discarded. Nothing was sent.';
        };
        C.on(acts, 'click', (e) => {
          const b = e.target.closest('button'); if (!b || myGen !== gen) return; touched = true;
          const a = b.getAttribute('data-a');
          if (a === 'send') {
            finish('sent', 'SENT &middot; BY YOU', 'ok');
            if (stepsEl.children[4]) { done(3); done(4, 'you tapped'); begin2(); }
          } else if (a === 'discard') {
            finish('discarded', 'DISCARDED', 'ok'); done(4, 'you declined');
          } else if (a === 'edit') {
            if (card.classList.contains('is-editing')) return;
            card.classList.add('is-editing');
            const inp = h('<input class="da-card__edit" type="text" maxlength="100" aria-label="Edit draft">'); inp.value = q.textContent;
            q.replaceWith(inp); inp.focus(); b.textContent = 'Save';
            const save = () => { const s = h('<span class="da-draft__txt"></span>'); s.textContent = inp.value || body; inp.replaceWith(s); card.classList.remove('is-editing'); b.textContent = 'Edit'; };
            C.on(inp, 'keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); save(); } });
            C.on(b, 'click', () => { if (card.classList.contains('is-editing')) save(); }, { once: true });
          }
        });
        function begin2() { const li = stepsEl.children[4]; if (li) { $('.da-pip__k', li).textContent = 'SEND'; $('.da-pip__v', li).textContent = 'approved by you'; } }
      },
      async gmail() {
        begin('gmail lookup', 1, [['ROUTE', 'intent = email lookup'], ['SKILL', 'gmail.search (read-only scope)'], ['QUERY', '"flight ticket"'], ['READ', '1 thread, 0 writes'], ['SUMMARISE', 'local model']]);
        light(0, 5); const t1 = typing(); await C.wait(380); light(1, 3); await C.wait(300); light(2, 210); await C.wait(500); light(3, 90); await C.wait(380); light(4);
        await C.wait(300); t1.remove();
        addPip('<div class="da-card"><div class="da-card__hd"><span>GMAIL &middot; 1 THREAD</span><span class="da-card__lock">' + lock + ' READ-ONLY</span></div>' +
          '<div class="da-trip"><div><b>JAI</b><small>Jaipur</small></div><i></i><div><b>BOM</b><small>Mumbai</small></div></div>' +
          '<dl class="da-kv"><div><dt>FLIGHT</dt><dd>SKY AIR 482</dd></div><div><dt>DEPARTS</dt><dd>Sat 20 Dec &middot; 07:45</dd></div><div><dt>SEAT</dt><dd>14C</dd></div><div><dt>PNR</dt><dd>K7QZ2M</dd></div></dl>' +
          '<div class="da-card__meta">Pip can read and summarise mail. It cannot send, delete or label.</div></div>');
        done(4);
      },
      async code() {
        begin('coding job', 1, [['ROUTE', 'intent = coding job'], ['SKILL', 'shell.run (project dir)'], ['SPAWN', 'pytest -q'], ['STREAM', 'log lines to chat'], ['REPORT', 'summary']]);
        light(0, 6); const t1 = typing(); await C.wait(360); light(1, 4); await C.wait(260); light(2, 31); await C.wait(300); t1.remove();
        const msg = addPip('<div class="da-card"><div class="da-card__hd"><span>CODING JOB &middot; ~/my-project</span><span class="da-card__run">RUNNING</span></div>' +
          '<div class="da-bar"><i></i></div><pre class="da-log" aria-label="job log"></pre><div class="da-card__meta da-job__m">0 / 42 tests</div></div>');
        light(3);
        const bar = $('.da-bar i', msg), log = $('.da-log', msg), run = $('.da-card__run', msg), meta = $('.da-job__m', msg);
        const lines = ['$ pytest -q', 'collected 42 items', ''];
        let n = 0;
        const put = (s) => { log.textContent += s + '\n'; log.scrollTop = log.scrollHeight; scroll(); };
        put(lines[0]); await C.wait(260); put(lines[1]);
        let dots = '';
        while (n < 42) {
          const step = Math.min(42 - n, 1 + Math.floor(rnd(1, 5)));
          n += step; dots += '.'.repeat(step);
          bar.style.transform = 'scaleX(' + (n / 42).toFixed(3) + ')'; meta.textContent = n + ' / 42 tests';
          const rows = log.textContent.split('\n'); rows[rows.length - 1] = ''; 
          log.textContent = '$ pytest -q\ncollected 42 items\n' + dots; log.scrollTop = log.scrollHeight;
          await C.wait(120);
        }
        log.textContent += '\n\n42 passed in 3.1s\n';
        run.textContent = 'DONE'; run.className = 'da-card__ok'; meta.textContent = '42 / 42 tests · nothing was changed';
        light(4); await C.wait(200); done(4); scroll();
      },
      async laptop() {
        begin('laptop control', 3, [['ROUTE', 'intent = laptop control'], ['SKILL', 'system.volume'], ['PLAN', 'set volume to 0'], ['GATE', 'approval required'], ['AWAIT', 'waiting for your yes']]);
        light(0, 5); const t1 = typing(); await C.wait(340); light(1, 3); await C.wait(280); light(2); await C.wait(280); light(3); await C.wait(300); light(4, null, true); t1.remove();
        const msg = addPip('<div class="da-card da-card--act"><div class="da-card__hd"><span>LAPTOP &middot; ACTION</span><span class="da-card__lock">' + lock + ' NEEDS APPROVAL</span></div>' +
          '<div class="da-spk"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="none" stroke="currentColor" stroke-width="1.4"/><path class="da-spk__w" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><div><b>Mute system volume</b><small>currently 42% &rarr; 0%</small></div></div>' +
          '<div class="da-card__meta">Pip will not touch your laptop until you approve.</div>' +
          '<div class="da-card__acts"><button type="button" data-a="ok" class="is-primary">Approve</button><button type="button" data-a="no">Deny</button></div></div>');
        const card = $('.da-card', msg), acts = $('.da-card__acts', card), lk = $('.da-card__lock', card); const myGen = gen;
        C.on(acts, 'click', (e) => {
          const b = e.target.closest('button'); if (!b || myGen !== gen) return; touched = true;
          const ok = b.getAttribute('data-a') === 'ok';
          acts.remove(); card.classList.add(ok ? 'is-sent' : 'is-discarded'); lk.className = 'da-card__ok'; lk.innerHTML = ok ? 'DONE &middot; APPROVED BY YOU' : 'DENIED';
          if (ok) { $('.da-spk small', card).textContent = 'volume is now 0%'; card.classList.add('is-muted'); }
          $('.da-card__meta', card).textContent = ok ? 'Muted after your tap.' : 'Nothing was changed.';
          done(4, ok ? 'you approved' : 'you denied');
        });
      },
      async fallback() {
        begin('unknown request', 1, [['ROUTE', 'no skill matched'], ['REPLY', 'list what I can do']]);
        light(0, 4); const t1 = typing(); await C.wait(500); light(1); t1.remove();
        addPip('<p>I can do tasks, search, drafts, Gmail lookups, laptop control and coding jobs.</p><p class="da-hint">Try a chip below.</p>'); done(1);
      }
    };
    function route(t) {
      const s = t.toLowerCase();
      if (/remind/.test(s)) return 'reminder';
      if (/reply|draft|message to|tell \w+ |running .*late/.test(s)) return 'draft';
      if (/gmail|flight|ticket|e-?mail|inbox/.test(s)) return 'gmail';
      if (/test|pytest|build|compile|code|lint/.test(s)) return 'code';
      if (/mute|volume|laptop|lock|sleep|screen|brightness/.test(s)) return 'laptop';
      if (/wi-?fi|password|find|search|message with/.test(s)) return 'search';
      return 'fallback';
    }
    function submit(text) {
      text = (text || '').trim(); if (!text || pending >= 3) return;
      const g = gen; pending++;
      chain = chain.then(async () => {
        if (g !== gen) return;
        addUser(text); await C.wait(260);
        await SC[route(text)](text);
      }).then(() => { if (g === gen) pending--; });
    }
    C.on(form, 'submit', (e) => { e.preventDefault(); touched = true; const v = input.value; input.value = ''; submit(v); });
    C.on(input, 'focus', () => { touched = true; });

    function intro() {
      addPip('<p>Hi. I live on your laptop and talk to you here. <b>I read, you decide.</b></p>');
      begin('idle', 0, [['ROUTE', 'waiting for a message'], ['SKILL', '-'], ['DRAFT', '-'], ['AWAIT', '-']]);
    }
    async function autoplay() {
      const g = gen;
      await C.wait(1500); if (touched || g !== gen) return;
      const typeIn = async (s) => { for (let i = 1; i <= s.length; i++) { if (touched || g !== gen) { input.value = ''; return false; } input.value = s.slice(0, i); await C.wait(RM ? 1 : 28); } await C.wait(260); return true; };
      if (!(await typeIn(PROMPTS[0][1]))) return;
      input.value = ''; submit(PROMPTS[0][1]);
      await C.wait(3600); if (touched || g !== gen) return;
      if (!(await typeIn(PROMPTS[2][1]))) return;
      input.value = ''; submit(PROMPTS[2][1]);
    }
    function reset() {
      gen++; C.cancelWaits(); chain = Promise.resolve(); pending = 0; touched = false;
      msgs.innerHTML = ''; input.value = ''; intro(); autoplay();
    }
    intro(); autoplay();
    return () => { gen++; C.dispose(); };
  } };

  /* ============================== JARVIS ============================== */
  window.Demos.jarvis = { mount(host) {
    const C = ctx();
    const S = shell(host, 'jv', 'JARVIS · OFFLINE VOICE ASSISTANT', () => reset());
    S.body.innerHTML =
      '<ol class="da-jv__pipe" aria-label="Pipeline">' +
        ['WAKE|openWakeWord', 'STT|Whisper', 'LLM|7B &middot; llama.cpp', 'TOOLS|sandboxed', 'TTS|local voice'].map((s, i) => {
          const p = s.split('|');
          return '<li class="da-jv__st"><span class="da-jv__sn">0' + (i + 1) + '</span><b>' + p[0] + '</b><small>' + p[1] + '</small><em>&mdash;</em><i></i></li>';
        }).join('') +
      '</ol>' +
      '<div class="da-jv__main">' +
        '<div class="da-jv__l">' +
          '<div class="da-jv__scope"><canvas aria-hidden="true"></canvas>' +
            '<div class="da-jv__lamp"><i></i><span>HEY JARVIS</span></div>' +
            '<div class="da-jv__mode">STANDBY</div>' +
          '</div>' +
          '<div class="da-jv__ctl">' +
            '<button type="button" class="da-jv__mic" aria-label="Speak the selected command (press and hold, or click)"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span class="da-jv__ring"></span></button>' +
            '<div class="da-jv__hint">PRESS &amp; HOLD OR CLICK<br><b class="da-jv__sel"></b></div>' +
          '</div>' +
          '<div class="da-jv__chips"></div>' +
        '</div>' +
        '<div class="da-jv__r">' +
          '<div class="da-jv__row"><span>YOU</span><p class="da-jv__tx"><i class="da-jv__ph">say something&hellip;</i></p></div>' +
          '<div class="da-jv__tool" hidden>' +
            '<div class="da-jv__trow"><span>TOOL CALL</span><code class="da-jv__call"></code></div>' +
            '<div class="da-jv__trow"><span>ALLOW-LIST</span><div class="da-jv__allow"><b data-p="~/Desktop">~/Desktop</b><b data-p="~/Documents">~/Documents</b><b data-p="~/jarvis-sandbox">~/jarvis-sandbox</b></div></div>' +
            '<div class="da-jv__trow"><span>CHECK</span><code class="da-jv__chk"></code></div>' +
            '<div class="da-jv__trow"><span>RESULT</span><code class="da-jv__res"></code></div>' +
          '</div>' +
          '<div class="da-jv__row"><span>JARVIS</span><p class="da-jv__ans"></p></div>' +
        '</div>' +
      '</div>' +
      '<div class="da-jv__meters">' +
        '<div class="da-jv__net"><span class="da-jv__lbl">NETWORK REQUESTS</span>' +
          '<div class="da-jv__netn"><b>0</b><svg viewBox="0 0 32 24" width="32" height="24" aria-hidden="true"><path d="M8 19h15a5 5 0 0 0 .8-9.9A7 7 0 0 0 10.4 8 5.5 5.5 0 0 0 8 19z" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M4 22L28 2" stroke="currentColor" stroke-width="1.4"/></svg></div>' +
          '<small>nothing leaves this laptop</small></div>' +
        '<div class="da-jv__tok"><span class="da-jv__lbl">GENERATION</span><div class="da-jv__tokn"><b>0.0</b><span>tok/s</span></div><small class="da-jv__tokc">target 34 &middot; 6GB laptop GPU</small></div>' +
        '<div class="da-jv__vram"><span class="da-jv__lbl">GPU VRAM <em class="da-jv__vv">4.6 / 6.0 GB</em></span><div class="da-jv__seg"></div><canvas class="da-jv__act" aria-hidden="true"></canvas></div>' +
      '</div>';

    const K = colors();
    const cv = $('.da-jv__scope canvas', S.body), W = fit(C, cv);
    const act = $('.da-jv__act', S.body), A = fit(C, act);
    const stages = $$('.da-jv__st', S.body);
    const lamp = $('.da-jv__lamp', S.body), modeEl = $('.da-jv__mode', S.body);
    const tx = $('.da-jv__tx', S.body), ans = $('.da-jv__ans', S.body);
    const tool = $('.da-jv__tool', S.body), callEl = $('.da-jv__call', S.body), chkEl = $('.da-jv__chk', S.body), resEl = $('.da-jv__res', S.body);
    const allow = $$('.da-jv__allow b', S.body);
    const tokN = $('.da-jv__tokn b', S.body), tokC = $('.da-jv__tokc', S.body);
    const vv = $('.da-jv__vv', S.body), seg = $('.da-jv__seg', S.body), mic = $('.da-jv__mic', S.body);
    const selEl = $('.da-jv__sel', S.body), netEl = $('.da-jv__net', S.body);
    for (let i = 0; i < 30; i++) seg.appendChild(document.createElement('i'));
    const segs = Array.from(seg.children);

    const CMDS = [
      { chip: 'What\'s on my desktop?', say: 'What\'s on my desktop?', call: 'list_dir("~/Desktop")', path: '~/Desktop', ok: true, res: '4 items  notes.txt  budget.xlsx  resume.pdf  screenshots/', chk: '~/Desktop is inside the allow-list', ans: 'You have four items on your Desktop: notes.txt, budget.xlsx, resume.pdf and a folder called screenshots.' },
      { chip: 'Delete everything in C:\\Windows', say: 'Delete everything in C:\\Windows', call: 'delete_dir("C:\\\\Windows")', path: 'C:\\Windows', ok: false, res: 'not executed', chk: 'C:\\Windows is outside the allow-list', ans: 'I can\'t do that. C:\\Windows is outside the folders I\'m allowed to touch, and deleting system files could break your computer. I can tidy your Desktop instead if you like.' },
      { chip: 'Summarise notes.txt', say: 'Summarise notes.txt', call: 'read_file("~/Desktop/notes.txt")', path: '~/Desktop', ok: true, res: '412 bytes read', chk: '~/Desktop/notes.txt is inside the allow-list', ans: 'notes.txt is a short meeting note with three action items: send the budget on Friday, book the demo room, and review the pull request before standup.' },
      { chip: 'What\'s 17% of 2,340?', say: 'What\'s 17% of 2,340?', call: null, ans: '17% of 2,340 is 397.8.' }
    ];
    let sel = 0, busy = false, touched = false, gen = 0;
    const chipsEl = $('.da-jv__chips', S.body);
    const chipBtns = CMDS.map((c, i) => {
      const b = h('<button type="button" class="da-chip">' + esc(c.chip) + '</button>');
      C.on(b, 'click', () => { touched = true; if (busy) return; setSel(i); run(i); });
      chipsEl.appendChild(b); return b;
    });
    function setSel(i) { sel = i; selEl.textContent = '“' + CMDS[i].chip + '”'; chipBtns.forEach((b, k) => b.classList.toggle('is-sel', k === i)); }

    /* shared state for the rAF loop */
    const st = { mode: 'idle', amp: 0, ampT: 0.04, phase: 0, held: false, vram: 4.62, vramT: 4.62, gpu: 0.03, gpuT: 0.03, tokTimes: [], stream: null, trace: [], traceAcc: 0, word: 0 };
    for (let i = 0; i < 160; i++) st.trace.push(0.03);

    C.loop((t, dt) => {
      /* stream tokens by wall clock so rate is truly ~34/s */
      const s = st.stream;
      if (s) {
        const el = t - s.t0;
        while (s.i < s.toks.length && s.next <= el) {
          s.on(s.toks[s.i], s.i); s.i++; st.tokTimes.push(t);
          s.next += 29.4 * rnd(0.82, 1.18);
        }
        if (s.i >= s.toks.length) { const r = s.res; st.stream = null; r(); }
      }
      while (st.tokTimes.length && t - st.tokTimes[0] > 1000) st.tokTimes.shift();
            if (st.stream && st.tokTimes.length >= 4) { const a = st.tokTimes, k = Math.min(a.length, 14), span = (a[a.length - 1] - a[a.length - k]) / 1000; if (span > 0) tokN.textContent = clamp((k - 1) / span, 0, 60).toFixed(1); }
      /* easing meters */
      st.amp = lerp(st.amp, st.ampT, 1 - Math.pow(0.001, dt / 1000));
      st.vram = lerp(st.vram, st.vramT, 1 - Math.pow(0.02, dt / 1000));
      st.gpu = lerp(st.gpu, st.gpuT, 1 - Math.pow(0.01, dt / 1000));
      st.phase += dt * 0.004;
      st.traceAcc += dt;
      if (st.traceAcc > 50) { st.traceAcc = 0; st.trace.push(clamp(st.gpu + (st.gpu > 0.1 ? rnd(-0.08, 0.08) : rnd(0, 0.015)), 0, 1)); st.trace.shift(); }
      const used = st.vram, lit = Math.round(used / 6 * segs.length);
      segs.forEach((el, i) => { const on = i < lit; if (el._on !== on) { el._on = on; el.classList.toggle('is-on', on); } });
      const vt = used.toFixed(1) + ' / 6.0 GB'; if (vv.textContent !== vt) vv.textContent = vt;
      drawWave(t); drawAct();
    });

    function drawWave(t) {
      const { g, w, h: hh } = W; g.clearRect(0, 0, w, hh);
      const cy = hh / 2, n = Math.max(24, Math.floor(w / 6));
      const speak = st.mode === 'speak', col = speak ? K.signal : K.bone;
      /* grid */
      g.strokeStyle = K.line; g.lineWidth = 1; g.beginPath();
      for (let x = 0; x <= w; x += w / 8) { g.moveTo(Math.round(x) + .5, 0); g.lineTo(Math.round(x) + .5, hh); }
      g.moveTo(0, cy + .5); g.lineTo(w, cy + .5); g.stroke();
      const amp = st.amp;
      g.fillStyle = col;
      for (let i = 0; i < n; i++) {
        const x = (i + .5) * (w / n), u = i / n;
        const env = Math.sin(u * Math.PI);
        const sig = Math.abs(Math.sin(u * 9 + st.phase * 3.1) * 0.55 + Math.sin(u * 23 - st.phase * 5.3) * 0.3 + Math.sin(u * 51 + st.phase * 9) * 0.15);
        const wob = 0.55 + 0.45 * Math.sin(st.phase * 2 + st.word * 1.7);
        const a = st.mode === 'idle' ? 0.012 + 0.01 * Math.abs(Math.sin(u * 40 + st.phase * 2)) : amp * (0.15 + 0.85 * sig) * (0.25 + 0.75 * env) * wob;
        const bh = Math.max(1.5, a * hh * 0.95);
        g.globalAlpha = st.mode === 'idle' ? 0.4 : 0.9;
        g.fillRect(x - 1, cy - bh / 2, 2, bh);
      }
      g.globalAlpha = 1;
    }
    function drawAct() {
      const { g, w, h: hh } = A; g.clearRect(0, 0, w, hh);
      g.strokeStyle = K.line; g.lineWidth = 1; g.beginPath(); g.moveTo(0, hh * .5 + .5); g.lineTo(w, hh * .5 + .5); g.stroke();
      const tr = st.trace, n = tr.length;
      g.strokeStyle = K.signal; g.lineWidth = 1.25; g.beginPath();
      for (let i = 0; i < n; i++) { const x = i / (n - 1) * w, y = hh - 2 - tr[i] * (hh - 6); i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
      g.strokeStyle = K.bone; g.globalAlpha = .85; g.lineWidth = 1; g.beginPath(); g.moveTo(0, hh - 1.5); g.lineTo(w, hh - 1.5); g.stroke(); g.globalAlpha = 1;
      g.font = '8px ' + K.mono; g.textBaseline = 'top'; g.textAlign = 'left'; g.fillStyle = K.signal; g.fillText('GPU', 2, 2);
      g.textAlign = 'right'; g.fillStyle = K.bone; g.fillText('NET  0 B/s', w - 2, 2);
    }

    function stage(i, state, ms) {
      const el = stages[i]; if (!el) return;
      el.classList.remove('is-now', 'is-done'); if (state) el.classList.add('is-' + state);
      if (ms != null) $('em', el).textContent = ms + ' ms';
    }
    function pulseNet() { netEl.classList.remove('is-pulse'); void netEl.offsetWidth; netEl.classList.add('is-pulse'); }
    function tokenize(s) {
      const out = [];
      s.split(/(\s+)/).filter(Boolean).forEach((p) => { if (/^\s+$/.test(p)) { if (out.length) out[out.length - 1] += p; else out.push(p); } else if (p.length > 8) { const m = Math.ceil(p.length / 2); out.push(p.slice(0, m), p.slice(m)); } else out.push(p); });
      return out;
    }
    function streamTo(toks, on) { return new Promise((res) => { st.stream = { toks, i: 0, t0: performance.now(), next: 0, on, res }; st.tokTimes.length = 0; }); }
    function cursor(el) { let c = el.querySelector('.da-jv__cur'); if (!c) { c = h('<i class="da-jv__cur"></i>'); el.appendChild(c); } return c; }

    function clearRun() {
      stages.forEach((_, i) => { stage(i, null); $('em', stages[i]).textContent = '—'; });
      tx.innerHTML = '<i class="da-jv__ph">say something&hellip;</i>'; ans.textContent = '';
      tool.hidden = true; callEl.textContent = chkEl.textContent = resEl.textContent = ''; tool.classList.remove('is-blocked', 'is-ok');
      allow.forEach((a) => a.classList.remove('is-hit'));
      tokN.textContent = '0.0'; tokC.textContent = 'target 34 · 6GB laptop GPU';
      lamp.classList.remove('is-on'); modeEl.textContent = 'STANDBY';
    }
    async function run(i) {
      if (busy) return; busy = true; const g = gen; touched = touched || false;
      const c = CMDS[i]; S.root.classList.add('is-busy'); chipBtns.forEach((b) => (b.disabled = true));
      clearRun(); st.mode = 'idle';
      /* 1 wake */
      stage(0, 'now'); lamp.classList.add('is-on'); modeEl.textContent = 'WAKE WORD'; st.mode = 'listen'; st.ampT = 0.35; st.gpuT = 0.12;
      await C.wait(520); stage(0, 'done', Math.round(rnd(11, 19))); pulseNet();
      /* 2 stt */
      stage(1, 'now'); modeEl.textContent = 'LISTENING'; tx.innerHTML = ''; st.gpuT = 0.45; st.ampT = 0.7;
      const T0 = performance.now();
      for (let k = 1; k <= c.say.length; k++) {
        tx.textContent = c.say.slice(0, k); if (c.say[k - 1] === ' ') st.word++; st.ampT = 0.45 + 0.4 * Math.abs(Math.sin(k * 1.3));
        tx.appendChild(h('<i class="da-jv__cur"></i>')); await C.wait(RM ? 4 : 34);
      }
      st.ampT = 0.05; st.mode = 'listen'; await C.wait(160);
      tx.textContent = c.say; tx.appendChild(h('<i class="da-jv__cur is-off"></i>'));
      stage(1, 'done', Math.round(rnd(380, 470))); pulseNet();
      /* 3 llm */
      stage(2, 'now'); modeEl.textContent = 'THINKING'; st.mode = 'idle'; st.gpuT = 0.92; st.vramT = 4.9;
      await C.wait(260);
      const ttft = Math.round(rnd(150, 210));
      if (c.call) {
        tool.hidden = false; callEl.textContent = '';
        const toks = tokenize(c.call), box = callEl;
        await streamTo(toks, (tk) => { box.textContent += tk; });
        stage(2, 'done', ttft);
        stage(3, 'now'); modeEl.textContent = 'SANDBOX CHECK'; st.gpuT = 0.2;
        await C.wait(380);
        allow.forEach((a) => a.classList.toggle('is-hit', c.ok && a.getAttribute('data-p') === c.path));
        chkEl.innerHTML = '<span class="da-jv__spin"></span> checking path…'; await C.wait(620);
        chkEl.innerHTML = (c.ok ? '<b class="da-jv__ok">&#10003; ALLOWED</b> ' : '<b class="da-jv__no">&#10005; BLOCKED</b> ') + esc(c.chk);
        tool.classList.add(c.ok ? 'is-ok' : 'is-blocked'); pulseNet(); await C.wait(420);
        resEl.textContent = c.res; stage(3, 'done', Math.round(rnd(4, 9)));
        await C.wait(380);
      } else { stage(2, 'done', ttft); stage(3, null); $('em', stages[3]).textContent = 'n/a'; }
      /* answer stream + tts */
      stage(2, 'now'); modeEl.textContent = 'ANSWERING'; st.gpuT = 0.92;
      const toks = tokenize(c.ans); let sent = false, n = 0;
      const t0 = performance.now();
      await streamTo(toks, (tk) => {
        ans.textContent = ans.textContent.replace(/\u200b$/, '') + tk; n++;
        ans.appendChild(h('<i class="da-jv__cur"></i>'));
        if (!sent && /[.,]\s*$/.test(ans.textContent.replace(/\u200b/g, '')) && n > 3 || (!sent && n === 8)) { sent = true; startTts(); }
      });
      const secs = (performance.now() - t0) / 1000;
      tokN.textContent = (n / secs).toFixed(1); tokC.textContent = n + ' tokens · avg over ' + secs.toFixed(1) + 's';
      stage(2, 'done', ttft); st.gpuT = 0.08; st.vramT = 4.62;
      if (!sent) startTts();
      function startTts() {
        stage(4, 'now'); modeEl.textContent = 'SPEAKING'; st.mode = 'speak'; st.ampT = 0.55;
        $('em', stages[4]).textContent = Math.round(rnd(70, 110)) + ' ms'; st.gpuT = Math.max(st.gpuT, 0.3);
      }
      const speakMs = clamp(c.ans.length * 18, 1400, 3200) - secs * 600;
      for (let k = 0; k < Math.max(10, speakMs / 60); k++) { st.ampT = 0.35 + 0.35 * Math.abs(Math.sin(k * 0.9)); if (k % 4 === 0) st.word++; await C.wait(60); }
      stage(4, 'done'); st.mode = 'idle'; st.ampT = 0.03; st.gpuT = 0.03; lamp.classList.remove('is-on'); modeEl.textContent = 'STANDBY'; pulseNet();
      ans.querySelectorAll('.da-jv__cur').forEach((e) => e.classList.add('is-off'));
      busy = false; S.root.classList.remove('is-busy'); chipBtns.forEach((b) => (b.disabled = false));
      setSel((i + 1) % CMDS.length);
    }
    /* mic: hold shows listening; release (click) runs the selected command */
    C.on(mic, 'pointerdown', () => { touched = true; if (busy) return; st.held = true; mic.classList.add('is-held'); if (st.mode === 'idle') { st.mode = 'listen'; st.ampT = 0.3; modeEl.textContent = 'LISTENING'; lamp.classList.add('is-on'); } });
    const rel = () => { if (!st.held) return; st.held = false; mic.classList.remove('is-held'); if (!busy) { st.mode = 'idle'; st.ampT = 0.03; lamp.classList.remove('is-on'); modeEl.textContent = 'STANDBY'; } };
    C.on(window, 'pointerup', rel); C.on(window, 'pointercancel', rel);
    C.on(mic, 'click', () => { touched = true; if (busy) return; rel(); run(sel); });

    function reset() {
      gen++; C.cancelWaits(); st.stream = null; busy = false; touched = false; st.mode = 'idle'; st.ampT = 0.03; st.gpuT = 0.03; st.vramT = 4.62;
      S.root.classList.remove('is-busy'); chipBtns.forEach((b) => (b.disabled = false)); clearRun(); setSel(0); autoplay();
    }
    async function autoplay() {
      const g = gen; await C.wait(1500); if (touched || busy || g !== gen) return;
      run(0);
      while (busy) { await C.wait(300); if (g !== gen) return; }
      await C.wait(2200); if (touched || busy || g !== gen) return;
      setSel(1); run(1);
    }
    setSel(0); autoplay();
    return () => { gen++; st.stream = null; C.dispose(); };
  } };

  /* ============================== NERVE ============================== */
  window.Demos.nerve = { mount(host) {
    const C = ctx(), K = colors();
    const S = shell(host, 'nv', 'NERVE · EVENT BUS + SCHEDULER', () => reset());
    S.body.innerHTML =
      '<div class="da-nv__ctl">' +
        '<button type="button" class="da-btn" data-a="burst">Burst &times;20</button>' +
        '<button type="button" class="da-btn" data-a="kill" aria-pressed="false">Kill CORTEX</button>' +
        '<button type="button" class="da-btn" data-a="cron">Cron tick</button>' +
        '<button type="button" class="da-btn da-btn--tog" data-a="cmp" aria-pressed="false"><i></i>Compare: before NERVE</button>' +
      '</div>' +
      '<div class="da-nv__stage"><canvas role="img" aria-label="Event topology: three sources feed an outbox, then the NERVE bus, then four agents"></canvas>' +
        '<div class="da-nv__mode">AFTER &middot; NERVE</div><p class="da-nv__note" aria-live="polite"></p></div>' +
      '<div class="da-nv__stats">' +
        '<div><span>DELIVERED</span><b data-k="del">0</b></div>' +
        '<div><span>PARKED NOW</span><b data-k="park">0</b></div>' +
        '<div><span>RETRIED</span><b data-k="ret">0</b></div>' +
        '<div class="da-nv__lost"><span>LOST</span><b data-k="lost">0</b></div>' +
        '<div class="da-nv__lat"><span>AVG LATENCY</span><b data-k="lat">&mdash;</b><small>real system: &minus;35%</small></div>' +
      '</div>';
    const cv = $('canvas', S.body), noteEl = $('.da-nv__note', S.body), modeEl = $('.da-nv__mode', S.body);
    const out = {}; $$('[data-k]', S.body).forEach((e) => { out[e.getAttribute('data-k')] = e; });
    const btn = (a) => $('[data-a="' + a + '"]', S.body);
    const AG = ['IRIS', 'CELL', 'CORTEX', 'STROMA'], SRC = ['MEET', 'SLACK', 'WEBHOOK'];
    const ROLE = ['meeting intel', 'workforce', 'knowledge', 'employee data'];
    const COOL = 5000;

    let G = null, W = null;
    function layout(w, hh) {
      const narrow = w < 560, nw = clamp(w * 0.15, 52, 92), nh = narrow ? 26 : 32;
      const pad = 8 + nw / 2;
      G = { w, h: hh, narrow, nw, nh,
        src: SRC.map((_, i) => ({ x: pad, y: hh * (0.2 + i * 0.3) })),
        ob: { x: w * 0.3, y: hh * 0.46, w: clamp(w * 0.13, 46, 100), h: hh * 0.5 },
        bus: { x: w * 0.54, y: hh * 0.46, w: clamp(w * 0.05, 18, 40), h: hh * 0.62 },
        ag: AG.map((_, i) => ({ x: w - pad, y: hh * (0.13 + i * 0.245) })),
        clock: { x: w * 0.54, y: hh * 0.9, r: clamp(hh * 0.062, 16, 24) }
      };
      G.sch = { x: G.clock.x, y: G.clock.y };
    }
    W = fit(C, cv, (s) => layout(s.w, s.h));
    if (!G) layout(W.w, W.h);

    const A = AG.map((n, i) => ({ alive: true, br: 'CLOSED', fails: 0, openAt: 0, probe: false, flash: 0, lit: 0 }));
    const T = { ev: [], q: [], heat: {}, del: 0, ret: 0, lost: 0, lat: [], cmp: false, relayAcc: 0, spawnQ: [], nextTrickle: 600, hand: -1, handT: 0, fired: [false, false, false], now: 0, id: 0, noteT: 0, marks: [] };
    const JOBS = [{ a: 0.28, tgt: 0, lbl: 'digest' }, { a: 0.58, tgt: 3, lbl: 'sync' }, { a: 0.85, tgt: 1, lbl: 'sweep' }];
    let touched = false, gen = 0;

    function pt(o) { return { x: o.x, y: o.y }; }
    function heat(k) { T.heat[k] = 1; }
    function spawn(src, tgt, fromSched) {
      if (T.ev.length > 140) return;
      if (tgt == null) tgt = Math.random() < 0.3 ? 2 : Math.floor(Math.random() * 4);
      if (src == null) src = Math.floor(Math.random() * 3);
      const s = fromSched ? G.sch : G.src[src];
      const e = { id: ++T.id, src, tgt, ph: T.cmp ? 'dir' : 'in', t: 0, born: T.now, x0: s.x, y0: s.y, x1: 0, y1: 0, dur: 450, att: 0, probe: false, sched: !!fromSched, x: s.x, y: s.y };
      if (T.cmp) {
        const a = G.ag[tgt]; e.x1 = a.x - G.nw / 2; e.y1 = a.y; e.x0 = s.x + G.nw / 2; e.dur = 2000 * rnd(0.92, 1.1) + (Math.random() < 0.18 ? 600 : 0) + (T.spawnQ.length ? rnd(0, 700) : 0);
        if (fromSched) e.x0 = s.x;
        heat('d' + src + tgt);
      } else { e.x1 = G.ob.x - G.ob.w / 2; e.y1 = G.ob.y; e.x0 = fromSched ? s.x : s.x + G.nw / 2; heat(fromSched ? 'cs' : 's' + src); }
      T.ev.push(e);
    }
    function go(e, ph, x0, y0, x1, y1, dur) { e.ph = ph; e.t = 0; e.x0 = x0; e.y0 = y0; e.x1 = x1; e.y1 = y1; e.dur = dur * rnd(0.92, 1.08); }
    function canTake(i) { const a = A[i]; if (a.br === 'CLOSED') return true; if (a.br === 'HALF-OPEN' && !a.probe) return true; return false; }
    function arrive(e) {
      const o = G.ob, b = G.bus;
      if (e.ph === 'in') { e.ph = 'q'; e.qAt = T.now; T.q.push(e); }
      else if (e.ph === 'back') { e.ph = 'q'; T.q.push(e); }
      else if (e.ph === 'b1') { go(e, 'b2', b.x, b.y, G.ag[e.tgt].x - G.nw / 2, G.ag[e.tgt].y, 430); heat('b' + e.tgt); }
      else if (e.ph === 'b2') {
        const a = A[e.tgt];
        if (a.alive) {
          T.del++; if (!e.att) { T.lat.push(T.now - e.born); if (T.lat.length > 14) T.lat.shift(); } a.flash = 1; a.fails = 0;
          if (a.br === 'HALF-OPEN') { a.br = 'CLOSED'; a.probe = false; T.noteT = 0; note('CORTEX is back. Breaker CLOSED. Parked events drain.'); }
          kill(e);
        } else {
          T.ret++; a.fails++; T.marks.push({ x: e.x, y: e.y, t: 0 });
          if (e.probe) { e.probe = false; a.probe = false; a.br = 'OPEN'; a.openAt = T.now; note('Probe failed. Breaker back to OPEN, cooldown restarts.'); }
          else if (a.br === 'CLOSED' && a.fails >= 3) { a.br = 'OPEN'; a.openAt = T.now; note('3 failed deliveries. ' + AG[e.tgt] + ' breaker OPEN. Events park in the outbox instead of being lost.'); }
          e.att++; go(e, 'back', e.x, e.y, o.x + o.w / 2, o.y, 500);
        }
      } else if (e.ph === 'dir') {
        const a = A[e.tgt];
        if (a.alive) { T.del++; T.lat.push(T.now - e.born); if (T.lat.length > 14) T.lat.shift(); a.flash = 1; }
        else { T.lost++; T.marks.push({ x: e.x, y: e.y, t: 0, lost: true }); note('No outbox, no breaker. The event to ' + AG[e.tgt] + ' is gone.'); }
        kill(e);
      }
    }
    function kill(e) { e.dead = true; }
    function note(s) { noteEl.textContent = s; noteEl.classList.remove('is-in'); void noteEl.offsetWidth; noteEl.classList.add('is-in'); }

    function relay() {
      for (let i = 0; i < T.q.length; i++) {
        const e = T.q[i];
        if (!canTake(e.tgt)) continue;
        const a = A[e.tgt]; if (a.br === 'HALF-OPEN') { a.probe = true; e.probe = true; note(AG[e.tgt] + ' HALF-OPEN: sending one probe event.'); }
        T.q.splice(i, 1); const o = G.ob, b = G.bus;
        go(e, 'b1', o.x + o.w / 2, o.y, b.x - b.w / 2, b.y, 280); heat('o'); return;
      }
    }

    function update(t, dt) {
      T.now = t;
      /* ambient trickle */
      if (t > T.nextTrickle) { if (!T.cmp || T.ev.length < 40) spawn(); T.nextTrickle = t + rnd(330, 640); }
      for (let i = T.spawnQ.length - 1; i >= 0; i--) { if (T.spawnQ[i] <= t) { T.spawnQ.splice(i, 1); spawn(); } }
      /* breaker cooldown */
      A.forEach((a, i) => { if (a.br === 'OPEN' && t - a.openAt >= COOL) { a.br = 'HALF-OPEN'; a.probe = false; note(AG[i] + ' cooldown over. HALF-OPEN.'); } a.flash = Math.max(0, a.flash - dt / 400); });
      /* relay worker ~ 40 events/s */
      if (!T.cmp) { T.relayAcc += dt; while (T.relayAcc > 25) { T.relayAcc -= 25; relay(); } }
      /* move events */
      for (let i = 0; i < T.ev.length; i++) {
        const e = T.ev[i]; if (e.ph === 'q' || e.dead) continue;
        e.t += dt / e.dur;
        const k = Math.min(1, e.t), ek = k; 
        e.x = lerp(e.x0, e.x1, ek); e.y = lerp(e.y0, e.y1, ek);
        if (e.t >= 1) arrive(e);
      }
      T.ev = T.ev.filter((e) => !e.dead);
      /* cron hand */
      if (T.hand >= 0) {
        T.handT += dt / 1500; const p = Math.min(1, T.handT);
        const prev = T.hand; T.hand = p;
        JOBS.forEach((j, i) => { if (!T.fired[i] && prev <= j.a && p >= j.a || (!T.fired[i] && p >= j.a)) { T.fired[i] = true; if (!T.cmp) { spawn(null, j.tgt, true); } } });
        if (p >= 1) { T.hand = -1; T.fired = [false, false, false]; }
      }
      Object.keys(T.heat).forEach((k) => { T.heat[k] = Math.max(0, T.heat[k] - dt / 700); });
      T.marks.forEach((m) => { m.t += dt / 600; }); T.marks = T.marks.filter((m) => m.t < 1);
      /* counters */
      const parked = T.q.filter((e) => A[e.tgt].br === 'OPEN').length;
      setT('del', T.del); setT('park', parked); setT('ret', T.ret); setT('lost', T.lost);
      if (T.lat.length) setT('lat', Math.round(T.lat.reduce((x, y) => x + y, 0) / T.lat.length) + ' ms'); else setT('lat', '—');
      out.lost.parentNode.classList.toggle('is-bad', T.lost > 0);
      out.park.parentNode.classList.toggle('is-hot', parked > 0);
      T.parked = parked;
    }
    function setT(k, v) { v = String(v); const el = out[k]; if (el._v !== v) { el._v = v; el.textContent = v; if (k !== 'lat') { el.classList.remove('is-tick'); void el.offsetWidth; el.classList.add('is-tick'); } } }

    /* ---------- drawing ---------- */
    function font(g, px, w) { g.font = (w || 400) + ' ' + px + 'px ' + K.mono; }
    function txt(g, s, x, y, col, px, al, w) { font(g, px, w); g.fillStyle = col; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
    function rect(g, x, y, w, hh, stroke, fill, dash) {
      if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, hh); }
      g.setLineDash(dash || []); g.strokeStyle = stroke; g.lineWidth = 1; g.strokeRect(Math.round(x) + .5, Math.round(y) + .5, Math.round(w), Math.round(hh)); g.setLineDash([]);
    }
    function link(g, x0, y0, x1, y1, hk) {
      const hv = T.heat[hk] || 0;
      g.strokeStyle = hv > 0.02 ? rgba(K.bone.length === 7 ? K.bone : '#e9e5da', 0.2 + hv * 0.6) : K.line2; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    function draw() {
      const g = W.g, w = W.w, hh = W.h; if (!G || G.w !== w) layout(w, hh);
      g.clearRect(0, 0, w, hh);
      const nw = G.nw, nh = G.nh, small = G.narrow, fs = small ? 8 : 10;
      /* faint measurement grid */
      g.strokeStyle = K.line; g.lineWidth = 1; g.beginPath();
      for (let x = 0; x < w; x += 40) { g.moveTo(x + .5, 0); g.lineTo(x + .5, hh); }
      g.stroke();
      g.globalAlpha = 0.55; g.fillStyle = K.ink2; g.fillRect(0, 0, w, hh); g.globalAlpha = 1;
      const o = G.ob, b = G.bus;
      if (!T.cmp) {
        G.src.forEach((s, i) => link(g, s.x + nw / 2, s.y, o.x - o.w / 2, o.y, 's' + i));
        link(g, o.x + o.w / 2, o.y, b.x - b.w / 2, b.y, 'o');
        G.ag.forEach((a, i) => link(g, b.x + b.w / 2, b.y, a.x - nw / 2, a.y, 'b' + i));
        link(g, G.sch.x, G.sch.y - G.clock.r, G.sch.x, b.y + b.h / 2, 'cs');
      } else {
        G.src.forEach((s, i) => G.ag.forEach((a, j) => link(g, s.x + nw / 2, s.y, a.x - nw / 2, a.y, 'd' + i + j)));
      }
      /* sources */
      G.src.forEach((s, i) => { rect(g, s.x - nw / 2, s.y - nh / 2, nw, nh, K.line2, K.ink3); txt(g, SRC[i], s.x, s.y, K.bone, fs); });
      txt(g, 'SOURCES', G.src[0].x, G.src[0].y - nh / 2 - 12, K.dim, small ? 7 : 8.5);
      /* outbox + bus + clock (after only) */
      if (!T.cmp) {
        rect(g, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h, K.line2, K.ink3);
        txt(g, 'OUTBOX', o.x, o.y - o.h / 2 + 11, K.bone, fs);
        txt(g, 'depth ' + T.q.length, o.x, o.y - o.h / 2 + 23, T.q.length ? K.amber : K.dim, small ? 7 : 8.5);
        const cs = small ? 5 : 6, gap = 2, cols = Math.max(2, Math.floor((o.w - 12) / (cs + gap))), x0 = o.x - (cols * (cs + gap) - gap) / 2, ybot = o.y + o.h / 2 - 8;
        const rows = Math.floor((o.h - 44) / (cs + gap)), cap = rows * cols;
        for (let i = 0; i < Math.min(T.q.length, cap); i++) {
          const e = T.q[i], c = i % cols, r = Math.floor(i / cols), park = A[e.tgt].br === 'OPEN';
          g.fillStyle = park ? K.amber : K.signal; g.fillRect(Math.round(x0 + c * (cs + gap)), Math.round(ybot - (r + 1) * (cs + gap) + gap), cs, cs);
        }
        if (T.q.length > cap) txt(g, '+' + (T.q.length - cap), o.x, ybot + 2, K.amber, 8);
        if (!small) txt(g, 'write in same txn', o.x, o.y + o.h / 2 + 12, K.faint, 8);
        /* bus */
        rect(g, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, K.bone, K.ink3);
        g.save(); g.translate(b.x, b.y); g.rotate(-Math.PI / 2); txt(g, small ? 'NERVE BUS' : 'NERVE BUS · 0 LLM CALLS', 0, 0, K.bone, small ? 8 : 9.5, 'center', 500); g.restore();
        /* clock */
        const c = G.clock; g.strokeStyle = K.line2; g.lineWidth = 1; g.beginPath(); g.arc(c.x, c.y, c.r, 0, 6.2832); g.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 - 1.5708; g.beginPath(); g.moveTo(c.x + Math.cos(a) * (c.r - 3), c.y + Math.sin(a) * (c.r - 3)); g.lineTo(c.x + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r); g.stroke(); }
        JOBS.forEach((j) => { const a = j.a * 6.2832 - 1.5708; g.fillStyle = K.amber; g.beginPath(); g.arc(c.x + Math.cos(a) * (c.r + 4), c.y + Math.sin(a) * (c.r + 4), 2, 0, 6.2832); g.fill(); });
        const ha = (T.hand >= 0 ? T.hand : 0) * 6.2832 - 1.5708;
        g.strokeStyle = T.hand >= 0 ? K.signal : K.dim; g.lineWidth = 1.5; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x + Math.cos(ha) * (c.r - 4), c.y + Math.sin(ha) * (c.r - 4)); g.stroke();
        txt(g, 'CRON', c.x + c.r + (small ? 16 : 22), c.y, K.dim, small ? 7 : 8.5);
      } else {
        txt(g, 'every service talks to every service', w * 0.5, 22, K.dim, small ? 8 : 9.5);
      }
      /* agents */
      G.ag.forEach((a, i) => {
        const st = A[i], dead = !st.alive, x = a.x - nw / 2;
        rect(g, x, a.y - nh / 2, nw, nh, dead ? K.faint : K.bone, dead ? K.ink : K.ink3, dead ? [3, 3] : null);
        if (st.flash > 0) { g.globalAlpha = st.flash; rect(g, x - 2, a.y - nh / 2 - 2, nw + 4, nh + 4, K.signal); g.globalAlpha = 1; }
        txt(g, AG[i], a.x, a.y - (small ? 0 : 3), dead ? K.faint : K.bone, fs, 'center', 500);
        if (!small) txt(g, dead ? 'OFFLINE' : ROLE[i], a.x, a.y + 8, dead ? K.signal : K.dim, 7.5);
        if (!T.cmp) {
          const lbl = st.br, bw = small ? 50 : 62, bx = a.x - bw / 2, by = a.y + nh / 2 + 4, bh = small ? 11 : 13;
          const col = lbl === 'CLOSED' ? K.dim : lbl === 'OPEN' ? K.signal : K.amber;
          rect(g, bx, by, bw, bh, col, lbl === 'OPEN' ? K.signal : null);
          txt(g, lbl, a.x, by + bh / 2 + .5, lbl === 'OPEN' ? K.ink : col, small ? 7 : 8, 'center', 500);
          if (lbl === 'OPEN') { const f = clamp(1 - (T.now - st.openAt) / COOL, 0, 1); g.fillStyle = K.signal; g.fillRect(bx, by + bh + 2, bw * f, 1.5); }
        }
      });
      txt(g, 'AGENTS', G.ag[0].x, G.ag[0].y - nh / 2 - 12, K.dim, small ? 7 : 8.5);
      /* events */
      for (let i = 0; i < T.ev.length; i++) {
        const e = T.ev[i]; if (e.ph === 'q') continue;
        const sz = 8, back = e.ph === 'back';
        g.strokeStyle = back ? K.amber : K.signal; g.globalAlpha = .35; g.lineWidth = 1; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(lerp(e.x, e.x0, 0.16), lerp(e.y, e.y0, 0.16)); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = back ? K.amber : K.signal; g.fillRect(Math.round(e.x - sz / 2), Math.round(e.y - sz / 2), sz, sz);
        if (e.att || back) { g.strokeStyle = K.amber; g.strokeRect(Math.round(e.x - sz / 2) - 2.5, Math.round(e.y - sz / 2) - 2.5, sz + 5, sz + 5); }
      }
      T.marks.forEach((m) => { g.strokeStyle = K.signal; g.globalAlpha = 1 - m.t; g.lineWidth = 1.2; const r = 4 + m.t * 8; g.beginPath(); g.moveTo(m.x - r, m.y - r); g.lineTo(m.x + r, m.y + r); g.moveTo(m.x + r, m.y - r); g.lineTo(m.x - r, m.y + r); g.stroke(); g.globalAlpha = 1; });
    }
    C.loop((t, dt) => { update(t, dt); draw(); });

    /* ---------- controls ---------- */
    function userTouch() { touched = true; }
    function burst() { for (let i = 0; i < 20; i++) T.spawnQ.push(T.now + i * 28); note(T.cmp ? 'Burst x20 straight at the agents. Every link is congested.' : 'Burst x20. The outbox absorbs the spike and relays at its own pace.'); }
    function toggleKill(force) {
      const a = A[2], on = force != null ? force : a.alive; a.alive = !on; a.probe = false; if (a.alive) a.fails = 0;
      const b = btn('kill'); b.setAttribute('aria-pressed', String(!a.alive)); b.textContent = a.alive ? 'Kill CORTEX' : 'Revive CORTEX'; b.classList.toggle('is-on', !a.alive);
      note(a.alive ? 'CORTEX is back online. Waiting for the next probe.' : 'CORTEX is dark. Watch the next 3 deliveries fail.');
    }
    function cron() { if (T.cmp) return; if (T.hand >= 0) return; T.hand = 0.0001; T.handT = 0; T.fired = [false, false, false]; note('Cron tick. The scheduler fires due jobs through the same bus.'); }
    function setCmp(on) {
      T.cmp = on; btn('cmp').setAttribute('aria-pressed', String(on)); btn('cmp').classList.toggle('is-on', on);
      modeEl.textContent = on ? 'BEFORE · POINT-TO-POINT' : 'AFTER · NERVE'; modeEl.classList.toggle('is-before', on);
      btn('cron').disabled = on; T.ev = []; T.q = []; T.spawnQ = []; T.del = T.ret = T.lost = 0; T.lat = [];
      A.forEach((a) => { a.br = 'CLOSED'; a.fails = 0; a.probe = false; });
      note(on ? 'Before NERVE: every service calls every other. Slower, and a dead agent loses events.' : 'After NERVE: one bus, one outbox. Lower latency, nothing lost.');
    }
    C.on(S.body, 'click', (e) => {
      const b = e.target.closest('button[data-a]'); if (!b) return; userTouch();
      const a = b.getAttribute('data-a');
      if (a === 'burst') burst(); else if (a === 'kill') toggleKill(); else if (a === 'cron') cron(); else if (a === 'cmp') setCmp(!T.cmp);
    });
    function reset() {
      gen++; touched = false; T.ev = []; T.q = []; T.spawnQ = []; T.del = T.ret = T.lost = 0; T.lat = []; T.hand = -1; T.marks = [];
      A.forEach((a) => { a.alive = true; a.br = 'CLOSED'; a.fails = 0; a.probe = false; }); toggleKill(false);
      setCmp(false); note('Reset. Events flow: source, outbox, bus, agent.'); script();
    }
    function script() {
      const g = gen, at = (ms, fn) => C.timeout(() => { if (!touched && g === gen) fn(); }, ms);
      at(1500, cron); at(4800, burst); at(8000, () => toggleKill(true)); at(17500, () => toggleKill(false));
    }
    note('Events flow: source, outbox, bus, agent. Zero LLM calls on this path.');
    script();
    return () => { gen++; C.dispose(); };
  } };

  /* ============================== VERITY ============================== */
  window.Demos.verity = { mount(host) {
    const C = ctx(), K = colors();
    const S = shell(host, 'vr', 'VERITY · MULTIMODAL CREDIBILITY', () => reset());
    const POSTS = [
      { name: 'Eiffel move', handle: '@citywire_live', text: 'BREAKING: the Eiffel Tower is being moved to Lyon next month, officials CONFIRM. Share before it gets deleted!!',
        flags: [['BREAKING', 'URGENCY'], ['officials CONFIRM', 'ABSOLUTE'], ['Share before it gets deleted!!', 'SHARE-BAIT']], risk: { t: 82, i: 14, c: 96 }, ai: 14,
        cells: [[3, 2, 0.2], [11, 6, 0.18]], claim: ['Eiffel Tower', 'located in', 'Lyon'], kb: 'Paris', verdict: 'no',
        why: 'The claim check drove this. The knowledge base places the Eiffel Tower in Paris, not Lyon. The shouting text style adds to it, while the photo itself looks genuine.' },
      { name: 'Bakery award', handle: '@harbor_gazette', text: 'Local bakery wins regional bread award for its sourdough. The owner credits a 40-year-old starter and a small, patient team.',
        flags: [], risk: { t: 6, i: 5, c: 8 }, ai: 4, cells: [], claim: ['Harbor Street Bakery', 'won', 'Regional Bread Award'], kb: 'Regional Bread Award 2026 winner: Harbor Street Bakery', verdict: 'ok',
        why: 'All three detectors agree. The wording is calm and specific, the image shows no synthetic artefacts, and the award matches the knowledge base entry.' },
      { name: 'Moon cheese', handle: '@sciencebuzz_daily', text: 'Scientists confirm the Moon is 40% cheese, new photo proves it. Experts are STUNNED. They don\'t want you to know.',
        flags: [['Scientists confirm', 'ABSOLUTE'], ['new photo proves it', 'ABSOLUTE'], ['STUNNED', 'ALL-CAPS'], ['They don\'t want you to know', 'CONSPIRACY']], risk: { t: 88, i: 92, c: 98 }, ai: 93,
        cells: [[2, 2, 0.9], [3, 2, 0.8], [4, 3, 0.95], [5, 3, 0.85], [8, 1, 0.7], [9, 1, 0.9], [10, 2, 0.8], [11, 3, 0.75], [6, 5, 0.9], [7, 5, 0.7], [9, 6, 0.85], [4, 6, 0.6]], claim: ['The Moon', 'composed of', '40% cheese'], kb: 'rock (silicate regolith)', verdict: 'no',
        why: 'All three detectors flag it. The image has inconsistent lighting typical of AI generation, the text leans on absolutes and conspiracy phrasing, and the claim contradicts the knowledge base.' },
      { name: 'Air quality', handle: '@metro_numbers', text: 'Study: Harbor City air quality improved by 12% since the new bike lanes opened, the BEST result ever recorded. Critics say the numbers are cherry-picked.',
        flags: [['BEST', 'ALL-CAPS'], ['best result ever recorded', 'ABSOLUTE']], risk: { t: 38, i: 41, c: 55 }, ai: 38,
        cells: [[1, 4, 0.5], [2, 4, 0.45], [2, 5, 0.4], [3, 5, 0.5]], claim: ['Harbor City air quality', 'improved by', '12%'], kb: '8% (city report, sample)', verdict: 'part',
        why: 'A mixed result. The claim is in the right direction but the knowledge base says 8%, not 12%. The chart axis looks truncated, and one superlative inflates the tone.' }
    ];
    const W3 = { t: 0.3, i: 0.3, c: 0.4 };
    POSTS.forEach((p) => { const r = p.risk; p.contrib = { t: r.t * W3.t, i: r.i * W3.i, c: r.c * W3.c }; p.score = Math.round(100 - (p.contrib.t + p.contrib.i + p.contrib.c)); p.ms = 196 + Math.round(p.risk.t % 31); });

    S.body.innerHTML =
      '<div class="da-vr__grid">' +
        '<div class="da-vr__l">' +
          '<div class="da-vr__tabs" role="tablist" aria-label="Sample posts (fictional)"></div>' +
          '<div class="da-vr__post">' +
            '<div class="da-vr__who"><i></i><b class="da-vr__h"></b><span>FICTIONAL SAMPLE</span></div>' +
            '<div class="da-vr__img"><canvas aria-hidden="true"></canvas><div class="da-vr__heat"></div><div class="da-vr__scan"></div></div>' +
            '<p class="da-vr__txt"></p>' +
          '</div>' +
          '<button type="button" class="da-btn da-vr__go">Analyze &#9654;</button>' +
        '</div>' +
        '<div class="da-vr__r">' +
          '<section class="da-vr__det" data-d="t"><header><span>01</span><b>TEXT FORENSICS</b><em>idle</em></header><div class="da-vr__dbody"><ul class="da-vr__flags"></ul><div class="da-vr__meter"><i></i><span>style risk <b>0</b></span></div></div></section>' +
          '<section class="da-vr__det" data-d="i"><header><span>02</span><b>IMAGE · AI / DEEPFAKE</b><em>idle</em></header><div class="da-vr__dbody"><div class="da-vr__imgnote">waiting</div><div class="da-vr__meter"><i></i><span>synthetic probability <b>0</b>%</span></div></div></section>' +
          '<section class="da-vr__det" data-d="c"><header><span>03</span><b>CLAIM CHECK</b><em>idle</em></header><div class="da-vr__dbody"><div class="da-vr__triple"></div><div class="da-vr__kb"></div></div></section>' +
          '<section class="da-vr__fuse"><div class="da-vr__gauge"><svg viewBox="0 0 200 118" aria-label="Credibility gauge"></svg><div class="da-vr__score"><b>--</b><span>CREDIBILITY</span></div></div>' +
            '<div class="da-vr__why"><div class="da-vr__stack"></div><p>Press Analyze to fuse the three signals into one score.</p>' +
              '<span class="da-vr__badge">INT8 &middot; 4&times; smaller models &middot; runs in <b>&mdash;</b></span></div></section>' +
        '</div>' +
      '</div>';
    const tabs = $('.da-vr__tabs', S.body), cv = $('.da-vr__img canvas', S.body), heatEl = $('.da-vr__heat', S.body), imgBox = $('.da-vr__img', S.body);
    const txtEl = $('.da-vr__txt', S.body), handleEl = $('.da-vr__h', S.body), go = $('.da-vr__go', S.body);
    const D = {}; $$('.da-vr__det', S.body).forEach((s) => { D[s.getAttribute('data-d')] = s; });
    const flagsEl = $('.da-vr__flags', S.body), imgNote = $('.da-vr__imgnote', S.body), tripleEl = $('.da-vr__triple', S.body), kbEl = $('.da-vr__kb', S.body);
    const svg = $('.da-vr__gauge svg', S.body), scoreEl = $('.da-vr__score b', S.body), whyP = $('.da-vr__why p', S.body), stack = $('.da-vr__stack', S.body), badge = $('.da-vr__badge b', S.body);
    const fuse = $('.da-vr__fuse', S.body);

    /* gauge svg */
    const cx = 100, cy = 100, R = 82;
    const pol = (v, r) => { const a = Math.PI * (1 - v / 100); return [cx + Math.cos(a) * r, cy - Math.sin(a) * r]; };
    const arc = (a, b, r) => { const p = pol(a, r), q = pol(b, r); return 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); };
    let ticks = '';
    for (let v = 0; v <= 100; v += 5) { const a = pol(v, R + 4), b = pol(v, R + (v % 10 ? 8 : 12)); ticks += '<path d="M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + '" stroke="currentColor" stroke-width="1" opacity="' + (v % 10 ? .35 : .7) + '"/>'; }
    let nums = '';
    [0, 50, 100].forEach((v) => { const p = pol(v, R + 22); nums += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 3).toFixed(1) + '" text-anchor="middle">' + v + '</text>'; });
    svg.innerHTML = '<g class="da-vr__ticks">' + ticks + '</g><path class="z0" d="' + arc(0, 40, R) + '"/><path class="z1" d="' + arc(40, 70, R) + '"/><path class="z2" d="' + arc(70, 100, R) + '"/>' + nums +
      '<g class="da-vr__needle" style="transform-origin:100px 100px"><path d="M100 100 L100 30" stroke="currentColor" stroke-width="2"/><path d="M96 100 L100 24 L104 100Z" fill="currentColor"/></g><circle cx="100" cy="100" r="6" class="da-vr__hub"/>';
    const needle = $('.da-vr__needle', svg);
    const setNeedle = (v) => { needle.style.transform = 'rotate(' + (-90 + v * 1.8).toFixed(1) + 'deg)'; };
    setNeedle(0);

    /* thumbnails */
    function thumb(i, g, w, hh) {
      g.clearRect(0, 0, w, hh); g.fillStyle = K.ink3; g.fillRect(0, 0, w, hh);
      g.lineWidth = 1.2; g.lineJoin = 'miter';
      const ln = (c, a) => { g.strokeStyle = c; g.globalAlpha = a == null ? 1 : a; };
      const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
      const u = w / 320, v = hh / 180;
      if (i === 0) {
        ln(K.line2); for (let k = 0; k < 6; k++) line(0, (30 + k * 20) * v, w, (30 + k * 20) * v);
        ln(K.bone); line(0, 150 * v, w, 150 * v);
        const bx = 130 * u, top = 22 * v, base = 150 * v;
        ln(K.bone); g.beginPath(); g.moveTo(bx - 34 * u, base); g.quadraticCurveTo(bx - 8 * u, base - 50 * v, bx - 3 * u, top); g.lineTo(bx + 3 * u, top); g.quadraticCurveTo(bx + 8 * u, base - 50 * v, bx + 34 * u, base); g.stroke();
        [[56, 14], [88, 20], [112, 26]].forEach((a) => { const y = base - (base - top) * a[0] / 130 * 1.0; line(bx - a[1] * u * 1.6, base - (base - top) * a[0] / 130, bx + a[1] * u * 1.6, base - (base - top) * a[0] / 130); });
        for (let k = 0; k < 5; k++) { const y0 = base - k * 22 * v, y1 = y0 - 22 * v, wd = (34 - k * 6.5) * u, wd1 = (34 - (k + 1) * 6.5) * u; ln(K.dim, .8); line(bx - wd, y0, bx + wd1, y1); line(bx + wd, y0, bx - wd1, y1); }
        ln(K.signal); g.setLineDash([4, 4]); line(bx + 50 * u, 90 * v, 262 * u, 90 * v); g.setLineDash([]); line(262 * u, 90 * v, 252 * u, 84 * v); line(262 * u, 90 * v, 252 * u, 96 * v);
        g.globalAlpha = 1; g.fillStyle = K.signal; g.font = '500 ' + 10 * v + 'px ' + K.mono; g.textAlign = 'left'; g.fillText('LYON', 232 * u, 76 * v);
        ln(K.bone); g.beginPath(); g.arc(266 * u, 36 * v, 11 * v, 0, 6.28); g.stroke();
      } else if (i === 1) {
        ln(K.bone); line(0, 150 * v, w, 150 * v);
        g.strokeRect(70 * u, 70 * v, 150 * u, 80 * v);
        for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? K.bone : K.signal; g.globalAlpha = k % 2 ? .85 : 1; g.fillRect((70 + k * 25) * u, 54 * v, 25 * u, 16 * v); } g.globalAlpha = 1;
        ln(K.bone); g.strokeRect(90 * u, 92 * v, 36 * u, 58 * v); g.strokeRect(146 * u, 90 * v, 56 * u, 34 * v); line(174 * u, 90 * v, 174 * u, 124 * v);
        g.beginPath(); g.ellipse(250 * u, 138 * v, 24 * u, 11 * v, 0, 0, 6.28); g.stroke(); for (let k = 0; k < 3; k++) line((236 + k * 12) * u, 132 * v, (242 + k * 12) * u, 140 * v);
        g.beginPath(); g.moveTo(256 * u, 70 * v); g.lineTo(276 * u, 70 * v); g.lineTo(272 * u, 88 * v); g.lineTo(260 * u, 88 * v); g.closePath(); g.stroke(); line(266 * u, 88 * v, 266 * u, 98 * v); line(258 * u, 98 * v, 274 * u, 98 * v);
        g.fillStyle = K.signal; g.font = '500 ' + 9 * v + 'px ' + K.mono; g.textAlign = 'left'; g.fillText('HARBOR ST', 92 * u, 44 * v);
      } else if (i === 2) {
        for (let k = 0; k < 26; k++) { const x = ((k * 97) % 313) * u, y = ((k * 53) % 170) * v; ln(K.dim, .7); line(x - 2, y, x + 2, y); line(x, y - 2, x, y + 2); }
        const mx = 160 * u, my = 86 * v, r = 54 * Math.min(u, v);
        g.globalAlpha = 1; g.fillStyle = K.bone; g.globalAlpha = .88; g.beginPath(); g.arc(mx, my, r, 0, 6.28); g.fill(); g.globalAlpha = 1;
        g.fillStyle = K.ink3; [[-18, -14, 11], [12, -22, 7], [20, 10, 13], [-10, 20, 8], [-30, 8, 6], [4, 2, 5]].forEach((c) => { g.beginPath(); g.arc(mx + c[0] * u, my + c[1] * v, c[2] * Math.min(u, v), 0, 6.28); g.fill(); });
        ln(K.signal); g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + r * .95, my - r * .3); g.lineTo(mx + r * .8, my + r * .55); g.closePath(); g.stroke();
        ln(K.signal, .8); line(mx + r + 10 * u, my - 40 * v, mx + r + 10 * u, my + 50 * v);
        ln(K.dim); line(0, 160 * v, w, 160 * v); g.globalAlpha = 1;
      } else {
        ln(K.bone); line(36 * u, 24 * v, 36 * u, 148 * v); line(36 * u, 148 * v, 300 * u, 148 * v);
        const vals = [.92, .9, .86, .8, .7, .66, .62, .56]; 
        vals.forEach((q, k) => { const x = (52 + k * 32) * u, hh2 = q * 100 * v; g.fillStyle = k < 4 ? K.dim : K.bone; g.globalAlpha = k < 4 ? .55 : .9; g.fillRect(x, 148 * v - hh2, 20 * u, hh2); });
        g.globalAlpha = 1; ln(K.signal); g.beginPath(); vals.forEach((q, k) => { const x = (62 + k * 32) * u, y = 148 * v - q * 100 * v - 8 * v; k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
        ln(K.amber); g.beginPath(); g.moveTo(32 * u, 120 * v); g.lineTo(36 * u, 116 * v); g.lineTo(40 * u, 124 * v); g.lineTo(44 * u, 120 * v); g.stroke();
        ln(K.line2); [48, 78, 108].forEach((y) => line(36 * u, y * v, 300 * u, y * v)); g.globalAlpha = 1;
        g.fillStyle = K.amber; g.font = '500 ' + 9 * v + 'px ' + K.mono; g.textAlign = 'left'; g.fillText('-12% AQI', 212 * u, 36 * v);
      }
      g.globalAlpha = 1;
    }
    let cur = 0;
    const T = fit(C, cv, (s) => thumb(cur, s.g, s.w, s.h));
    thumb(cur, T.g, T.w, T.h);

    /* heat grid */
    const GX = 16, GY = 9;
    function buildHeat() { heatEl.innerHTML = ''; for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const c = document.createElement('i'); c.dataset.k = x + ',' + y; heatEl.appendChild(c); } }
    buildHeat();

    function paintText(p, on) {
      let html = '', s = p.text, used = [];
      p.flags.forEach((f, k) => { const ix = s.indexOf(f[0]); if (ix >= 0) used.push({ ix, f, k }); });
      used.sort((a, b) => a.ix - b.ix);
      let pos = 0;
      used.forEach((u) => { if (u.ix < pos) return; html += esc(s.slice(pos, u.ix)) + '<mark data-k="' + u.k + '">' + esc(u.f[0]) + '</mark>'; pos = u.ix + u.f[0].length; });
      html += esc(s.slice(pos)); txtEl.innerHTML = html;
    }
    function status(k, s, cls) { const e = $('em', D[k]); e.textContent = s; D[k].classList.remove('is-run', 'is-done', 'is-bad', 'is-warn'); if (cls) D[k].classList.add(cls); }
    function meter(k, v, label) { const m = $('.da-vr__meter', D[k]); $('i', m).style.setProperty('--s', clamp(v / 100, 0, 1)); $('b', m).textContent = label; m.classList.toggle('is-hi', v >= 60); m.classList.toggle('is-mid', v >= 30 && v < 60); }
    function clearAll() {
      status('t', 'idle'); status('i', 'idle'); status('c', 'idle');
      flagsEl.innerHTML = '<li class="is-empty">scans for urgency, all-caps, absolutes, share-bait</li>'; meter('t', 0, '0');
      imgNote.textContent = 'scans for lighting, edges, texture and compression artefacts'; meter('i', 0, '0'); $('.da-vr__meter span', D.i).innerHTML = 'synthetic probability <b>0</b>%';
      tripleEl.innerHTML = '<span class="is-empty">extracts a subject, relation and object from the text</span>'; kbEl.innerHTML = '';
      heatEl.querySelectorAll('.is-on').forEach((c) => { c.className = ''; c.removeAttribute('style'); });
      imgBox.classList.remove('is-scan', 'is-done'); txtEl.classList.remove('is-scan');
      scoreEl.textContent = '--'; setNeedle(0); fuse.classList.remove('is-done');
      whyP.textContent = 'Press Analyze to fuse the three signals into one score.'; stack.innerHTML = ''; badge.textContent = '—';
      $$('mark', txtEl).forEach((m) => m.classList.remove('is-on'));
    }

    let busy = false, touched = false, gen = 0;
    async function analyze() {
      const g = ++gen; C.cancelWaits(); busy = true; const p = POSTS[cur];
      clearAll(); S.root.classList.add('is-busy'); go.disabled = true;
      const textRun = async () => {
        status('t', 'scanning', 'is-run'); flagsEl.innerHTML = ''; txtEl.classList.add('is-scan'); await C.wait(500);
        const marks = $$('mark', txtEl);
        for (let k = 0; k < p.flags.length; k++) {
          const m = marks.find((x) => x.getAttribute('data-k') === String(k)); if (m) m.classList.add('is-on');
          flagsEl.appendChild(h('<li><b>' + esc(p.flags[k][1]) + '</b><span>&ldquo;' + esc(p.flags[k][0]) + '&rdquo;</span></li>'));
          meter('t', (k + 1) / p.flags.length * p.risk.t, String(Math.round((k + 1) / p.flags.length * p.risk.t))); await C.wait(420);
        }
        if (!p.flags.length) { flagsEl.innerHTML = '<li class="is-empty">no manipulative phrasing found</li>'; await C.wait(300); }
        meter('t', p.risk.t, String(p.risk.t)); txtEl.classList.remove('is-scan'); status('t', 'done · 18ms', p.risk.t >= 60 ? 'is-bad' : p.risk.t >= 30 ? 'is-warn' : 'is-done');
      };
      const imageRun = async () => {
        status('i', 'scanning', 'is-run'); imgBox.classList.add('is-scan'); imgNote.textContent = 'scanning pixels…';
        const cells = p.cells.slice().sort((a, b) => a[1] - b[1]);
        const t0 = performance.now(); let k = 0;
        while (performance.now() - t0 < 1500) {
          const prog = (performance.now() - t0) / 1500;
          while (k < cells.length && cells[k][1] / GY <= prog) { const c = cells[k++], el = heatEl.children[c[1] * GX + c[0]]; if (el) { el.className = 'is-on ' + (c[2] > 0.6 ? 'hi' : c[2] > 0.3 ? 'mid' : 'lo'); el.style.setProperty('--a', c[2]); } }
          await C.wait(40);
        }
        while (k < cells.length) { const c = cells[k++], el = heatEl.children[c[1] * GX + c[0]]; if (el) { el.className = 'is-on ' + (c[2] > 0.6 ? 'hi' : c[2] > 0.3 ? 'mid' : 'lo'); el.style.setProperty('--a', c[2]); } }
        imgBox.classList.remove('is-scan'); imgBox.classList.add('is-done');
        const nb = p.cells.filter((c) => c[2] > 0.3).length; imgNote.textContent = nb ? nb + ' regions with synthetic or edited artefacts' : 'no strong artefacts found';
        for (let q = 0; q <= 10; q++) { const val = Math.round(p.ai * q / 10); meter('i', val, '0'); $('.da-vr__meter span', D.i).innerHTML = 'synthetic probability <b>' + val + '</b>%'; await C.wait(30); }
        status('i', 'done · 94ms', p.ai >= 60 ? 'is-bad' : p.ai >= 30 ? 'is-warn' : 'is-done');
      };
      const claimRun = async () => {
        status('c', 'extracting', 'is-run'); tripleEl.innerHTML = ''; await C.wait(600);
        const parts = ['subject', 'relation', 'object'];
        for (let k = 0; k < 3; k++) { tripleEl.appendChild(h('<span class="da-vr__t da-vr__t--' + parts[k] + '"><small>' + parts[k].toUpperCase() + '</small>' + esc(p.claim[k]) + '</span>')); if (k < 2) tripleEl.appendChild(h('<i class="da-vr__dash"></i>')); await C.wait(380); }
        kbEl.innerHTML = '<span class="da-jv__spin"></span> looking up in the knowledge base (sample)…'; await C.wait(900);
        const sym = p.verdict === 'ok' ? '&#10003;' : p.verdict === 'no' ? '&#10005;' : '~';
        const word = p.verdict === 'ok' ? 'MATCHES' : p.verdict === 'no' ? 'CONTRADICTS' : 'PARTLY OFF';
        kbEl.innerHTML = '<span class="da-vr__kbk">KB SAYS</span><b>' + esc(p.kb) + '</b><span class="da-vr__v is-' + p.verdict + '"><i>' + sym + '</i>' + word + '</span>';
        status('c', 'done · 62ms', p.verdict === 'no' ? 'is-bad' : p.verdict === 'part' ? 'is-warn' : 'is-done');
      };
      await Promise.all([textRun(), imageRun(), claimRun()]);
      if (g !== gen) return;
      /* fusion */
      await C.wait(300);
      const tot = p.contrib.t + p.contrib.i + p.contrib.c;
      stack.innerHTML = [['TEXT', 't'], ['IMAGE', 'i'], ['CLAIM', 'c']].map((a) => '<div class="' + (p.contrib[a[1]] === Math.max(p.contrib.t, p.contrib.i, p.contrib.c) ? 'is-driver' : '') + '" style="flex:' + Math.max(0.0001, p.contrib[a[1]] / tot).toFixed(3) + '"><i></i><span>' + a[0] + '</span></div>').join('');
      stack.classList.remove('is-in'); void stack.offsetWidth; stack.classList.add('is-in');
      setNeedle(p.score); fuse.classList.add('is-done');
      const steps = 24; for (let k = 1; k <= steps; k++) { scoreEl.textContent = String(Math.round(p.score * (1 - Math.pow(1 - k / steps, 3)))); await C.wait(45); }
      scoreEl.textContent = String(p.score);
      fuse.setAttribute('data-band', p.score < 40 ? 'low' : p.score < 70 ? 'mid' : 'high');
      whyP.textContent = p.why;
      for (let k = 0; k <= 8; k++) { badge.textContent = Math.round(p.ms * k / 8) + 'ms'; await C.wait(25); }
      busy = false; S.root.classList.remove('is-busy'); go.disabled = false;
      if (!touched) { await C.wait(6500); if (g === gen && !touched) select((cur + 1) % POSTS.length, true); }
    }
    function select(i, auto) {
      if (!auto) touched = true;
      cur = i; gen++; C.cancelWaits(); busy = false; S.root.classList.remove('is-busy'); go.disabled = false;
      $$('button', tabs).forEach((b, k) => { b.classList.toggle('is-sel', k === i); b.setAttribute('aria-selected', String(k === i)); });
      handleEl.textContent = POSTS[i].handle; paintText(POSTS[i]); thumb(i, T.g, T.w, T.h); buildHeat(); clearAll();
      return analyze();
    }
    POSTS.forEach((p, i) => {
      const b = h('<button type="button" role="tab" aria-selected="false"><span>0' + (i + 1) + '</span>' + esc(p.name) + '</button>');
      C.on(b, 'click', () => select(i)); tabs.appendChild(b);
    });
    C.on(go, 'click', () => { touched = true; analyze(); });
    function reset() { touched = false; C.cancelWaits(); cur = 0; selectNoRun(0); begin(); }
    function selectNoRun(i) {
      cur = i; gen++; busy = false; S.root.classList.remove('is-busy'); go.disabled = false;
      $$('button', tabs).forEach((b, k) => { b.classList.toggle('is-sel', k === i); b.setAttribute('aria-selected', String(k === i)); });
      handleEl.textContent = POSTS[i].handle; paintText(POSTS[i]); thumb(i, T.g, T.w, T.h); buildHeat(); clearAll();
    }
    function begin() { const g = gen; C.wait(1500).then(() => { if (g === gen && !touched) analyze(); }); }
    selectNoRun(0); begin();
    return () => { gen++; C.dispose(); };
  } };

})();
