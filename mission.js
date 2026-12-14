/* mission — contact console: deterministic "gate" before opening your own mail app. No network. */
(function () {
  'use strict';
  var form = document.getElementById('mission');
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var name = $('msName'), org = $('msOrg'), brief = $('msBrief');
  var nameErr = $('msNameErr'), briefErr = $('msBriefErr'), count = $('msCount');
  var go = $('msGo'), send = $('msSend'), bar = $('msBar'), hashEl = $('msHash');
  var verdict = $('msVerdict'), vT = $('msVerdictT'), vS = $('msVerdictS'), stateEl = $('msState');
  var checks = form.querySelectorAll('#msChecks li');
  if (!name || !brief || !go || !send || !checks.length) return;

  var EMAIL = 'kwokwaitaifa@gmail.com';
  var LINKEDIN = 'https://www.linkedin.com/in/kwok-wai-taifa-242078387/';
  var MAX = 1000;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var token = 0, timers = [], ready = null, toastT = 0;

  var SECRET_RE = [
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
    /\bsk-[A-Za-z0-9_-]{16,}/,
    /\bAKIA[0-9A-Z]{16}\b/,
    /\bgh[pousr]_[A-Za-z0-9]{30,}/,
    /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
    /\bAIza[0-9A-Za-z_-]{30,}/,
    /\b(?:password|passwd|secret|api[_ -]?key|token)\s*[:=]\s*\S{6,}/i
  ];

  function channel() {
    var c = form.querySelector('input[name="channel"]:checked');
    return c ? c.value : 'email';
  }
  function later(fn, ms) { timers.push(setTimeout(fn, reduce ? 0 : ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function setState(s, label) {
    form.setAttribute('data-state', s);
    if (stateEl) stateEl.textContent = label;
  }
  function sendLabel() {
    send.firstChild.nodeValue = channel() === 'email' ? 'Send via email ' : 'Copy & open LinkedIn ';
  }

  function reset() {
    token++; clearTimers(); ready = null;
    checks.forEach(function (li) {
      li.className = '';
      li.querySelector('b').textContent = '·';
      li.querySelector('em').textContent = '—';
    });
    bar.style.transform = 'scaleX(0)';
    hashEl.textContent = 'HASH ————————';
    verdict.setAttribute('data-state', 'idle');
    vT.textContent = 'Awaiting transmission';
    vS.textContent = 'Fill the brief and press transmit.';
    send.hidden = true;
    go.disabled = false;
    setState('idle', 'STANDBY');
  }

  function updateCount() {
    var n = brief.value.length;
    count.textContent = n.toLocaleString('en-US') + ' / 1,000';
    count.classList.toggle('is-over', n > MAX);
  }

  function setErr(input, el, msg) {
    el.textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }

  function validate() {
    var ok = true, first = null;
    if (!name.value.trim()) { setErr(name, nameErr, 'Say who is calling.'); ok = false; first = first || name; }
    else setErr(name, nameErr, '');
    var b = brief.value.trim();
    if (!b) { setErr(brief, briefErr, 'The brief is empty. Say what you want to build.'); ok = false; first = first || brief; }
    else if (brief.value.length > MAX) { setErr(brief, briefErr, 'Over the limit by ' + (brief.value.length - MAX) + ' characters. Trim it to 1,000.'); ok = false; first = first || brief; }
    else setErr(brief, briefErr, '');
    if (first) first.focus();
    return ok;
  }

  function composeMessage() {
    var lines = ['Name: ' + name.value.trim()];
    if (org.value.trim()) lines.push('Organisation: ' + org.value.trim());
    lines.push('', brief.value.trim());
    return lines.join('\n');
  }

  function subject() { return 'Mission: ' + (org.value.trim() || name.value.trim()); }

  function buildMailto(msg) {
    var tail = '\n\n— Sent via the mission console at chuyong-1.github.io';
    var body = msg + tail, enc = encodeURIComponent(body);
    if (enc.length > 1800) {
      var cut = msg;
      while (cut.length > 20 && encodeURIComponent(cut + '…' + tail).length > 1800) cut = cut.slice(0, Math.floor(cut.length * 0.92));
      enc = encodeURIComponent(cut + '…' + tail);
    }
    return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject()) + '&body=' + enc;
  }

  function fallbackHash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57, i, c, out = '';
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    out = ((h2 >>> 0).toString(16) + (h1 >>> 0).toString(16)) + '00000000000000';
    return out.slice(0, 64);
  }
  function sha256(str) {
    try {
      if (window.crypto && crypto.subtle && window.TextEncoder) {
        return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
        });
      }
    } catch (e) { /* fall through */ }
    return Promise.resolve(fallbackHash(str));
  }

  function mark(li, cls, glyph, note) {
    li.className = cls;
    li.querySelector('b').textContent = glyph;
    li.querySelector('em').textContent = note;
  }

  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('is-show'); }, 3200);
  }

  function run() {
    var my = ++token;
    clearTimers();
    var msg = composeMessage();
    var secret = SECRET_RE.some(function (re) { return re.test(msg); });
    var tests = [
      { ok: msg.length > 0 && brief.value.trim().length > 0, note: brief.value.trim().length + ' CH' },
      { ok: brief.value.length <= MAX, note: brief.value.length + '/1000' },
      { ok: !secret, note: secret ? 'FOUND' : 'CLEAN' },
      { ok: true, note: 'YOU' }
    ];
    go.disabled = true; send.hidden = true; ready = null;
    setState('running', 'GATE RUNNING');
    verdict.setAttribute('data-state', 'running');
    vT.textContent = 'Checking payload'; vS.textContent = 'Gate policy v1 · deterministic';
    hashEl.textContent = 'HASH ········';
    checks.forEach(function (li) { li.className = ''; li.querySelector('b').textContent = '·'; li.querySelector('em').textContent = '—'; });
    bar.style.transform = 'scaleX(0)';
    var hashP = sha256(msg);
    var step = 0;

    function next() {
      if (my !== token) return;
      if (step >= tests.length) return finish(true);
      var li = checks[step], t = tests[step];
      mark(li, 'is-run', '›', '…');
      bar.style.transform = 'scaleX(' + ((step + .5) / tests.length) + ')';
      later(function () {
        if (my !== token) return;
        if (t.ok) {
          mark(li, 'is-pass', '✓', t.note);
          step++; next();
        } else {
          mark(li, 'is-fail', '✗', t.note);
          finish(false);
        }
      }, 460);
    }

    function finish(pass) {
      if (my !== token) return;
      bar.style.transform = 'scaleX(1)';
      if (!pass) {
        verdict.setAttribute('data-state', 'blocked');
        vT.textContent = 'Blocked';
        vS.textContent = 'Remove the secret-looking text and transmit again.';
        setState('blocked', 'BLOCKED');
        hashEl.textContent = 'HASH ————————';
        go.disabled = false;
        return;
      }
      hashP.then(function (hex) {
        if (my !== token) return;
        var short = hex.slice(0, 8).toUpperCase(), n = 0;
        function tick() {
          if (my !== token) return;
          if (n < 8 && !reduce) {
            var rnd = ''; for (var i = 0; i < 8; i++) rnd += '0123456789ABCDEF'[Math.floor(Math.random() * 16)];
            hashEl.textContent = 'SHA-256 ' + short.slice(0, n) + rnd.slice(n);
            n++; timers.push(setTimeout(tick, 55));
          } else {
            hashEl.textContent = 'SHA-256 ' + short;
            approve();
          }
        }
        tick();
      });
    }

    function approve() {
      if (my !== token) return;
      var ch = channel();
      ready = { msg: msg, channel: ch };
      if (ch === 'email') send.setAttribute('data-mailto', buildMailto(msg)); else send.removeAttribute('data-mailto');
      verdict.setAttribute('data-state', 'approved');
      vT.textContent = 'Approved · Ready to send';
      vS.textContent = ch === 'email' ? 'Channel: email · opens your mail app' : 'Channel: LinkedIn · copies message, opens profile';
      setState('approved', 'APPROVED');
      sendLabel();
      send.hidden = false;
      go.disabled = false;
      try { send.focus({ preventScroll: false }); } catch (e) { send.focus(); }
    }
    next();
  }

  function copyText(text) {
    var done = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.body.appendChild(ta); ta.select();
      done = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) { done = false; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
      done = true;
    }
    return done;
  }

  send.addEventListener('click', function () {
    if (!ready) return;
    if (ready.channel === 'email') {
      window.location.href = send.getAttribute('data-mailto') || buildMailto(ready.msg);
    } else {
      copyText(ready.msg);
      toast('MESSAGE COPIED — PASTE IT IN LINKEDIN');
      window.open(LINKEDIN, '_blank', 'noopener');
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (go.disabled) return;
    if (!validate()) return;
    run();
  });

  // any edit invalidates a previous approval
  [name, org, brief].forEach(function (el) {
    el.addEventListener('input', function () {
      if (el === brief) updateCount();
      if (el === name && name.value.trim()) setErr(name, nameErr, '');
      if (el === brief && brief.value.trim() && brief.value.length <= MAX) setErr(brief, briefErr, '');
      if (form.getAttribute('data-state') && form.getAttribute('data-state') !== 'idle') reset();
    });
  });
  form.querySelectorAll('input[name="channel"]').forEach(function (r) {
    r.addEventListener('change', function () {
      if (form.getAttribute('data-state') && form.getAttribute('data-state') !== 'idle') reset();
    });
  });

  updateCount();
  setState('idle', 'STANDBY');
})();
