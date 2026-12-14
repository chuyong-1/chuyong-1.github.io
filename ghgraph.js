/* ghgraph.js — TELEMETRY panel: public GitHub events -> 12-week grid, sparkline, counters, ticker.
   Renders into #ghgraph. Unauthenticated client-side fetch, cached in sessionStorage for 10 minutes. */
(function () {
  'use strict';
  var host = document.getElementById('ghgraph');
  if (!host) return;

  var USER = 'chuyong-1';
  var EV_URL = 'https://api.github.com/users/' + USER + '/events/public?per_page=100';
  var REPO_URL = 'https://api.github.com/users/' + USER + '/repos?per_page=100&sort=pushed';
  var CACHE_KEY = 'ghg:v1', FAIL_KEY = 'ghg:fail', TTL = 10 * 60 * 1000, FAIL_TTL = 60 * 1000;
  var WEEKS = 12, DAY = 86400000;
  var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var DOW = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var staticRepos = document.querySelectorAll('#repoList .repo').length;
  var cells = [], active = -1, tipEl, gridEl, feedEl, timer = 0, started = false, model = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function svgEl(tag, attrs) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dayStart(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function mondayIdx(d) { return (d.getDay() + 6) % 7; }
  function ago(iso, now) {
    var s = Math.max(0, ((now || Date.now()) - new Date(iso).getTime()) / 1000);
    if (isNaN(s)) return '--';
    if (s < 90) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) { var h = Math.floor(s / 3600); return h + (h === 1 ? ' hour ago' : ' hours ago'); }
    var d = Math.floor(s / 86400);
    if (d < 60) return d + (d === 1 ? ' day ago' : ' days ago');
    return Math.floor(d / 30) + ' months ago';
  }
  function short(a) { return ago(a).replace(' minutes', ' min').replace(' hours', 'h').replace(' hour', 'h').replace(' days', 'd').replace(' day', 'd').replace(' ago', '').replace('just now', 'now'); }

  /* ---------- data ---------- */
  function norm(e) {
    if (!e || !e.created_at || !e.type) return null;
    var p = e.payload || {};
    var n = 1;
    if (e.type === 'PushEvent') n = typeof p.size === 'number' ? p.size : (Array.isArray(p.commits) ? p.commits.length : 1);
    var repo = e.repo && typeof e.repo.name === 'string' ? e.repo.name.split('/').pop() : '?';
    return { type: String(e.type), t: String(e.created_at), repo: repo.slice(0, 60), n: Math.max(0, n | 0), a: p.action ? String(p.action).slice(0, 20) : '', rt: p.ref_type ? String(p.ref_type).slice(0, 20) : '', merged: !!(p.pull_request && p.pull_request.merged) };
  }
  function getJSON(url) {
    var ctl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
    return fetch(url, { headers: { Accept: 'application/vnd.github+json' }, signal: ctl ? ctl.signal : undefined })
      .then(function (r) { clearTimeout(to); if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }
  function fetchEvents() {
    var all = [];
    function page(n) {
      return getJSON(n === 1 ? EV_URL : EV_URL + '&page=' + n).then(function (d) {
        if (!Array.isArray(d)) throw new Error('shape');
        all = all.concat(d);
        return d.length >= 100 && n < 3 ? page(n + 1) : { full: d.length >= 100 && n >= 3 };
      });
    }
    return page(1).then(function (m) {
      var ev = all.map(norm).filter(Boolean);
      return { ev: ev, capped: m.full || (all.length >= 100 && all.length % 100 === 0) };
    });
  }
  function load() {
    var now = Date.now();
    try {
      var c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (c && now - c.t < TTL && Array.isArray(c.ev)) return Promise.resolve({ ev: c.ev, capped: c.capped, repos: c.repos, cached: true });
      var f = Number(sessionStorage.getItem(FAIL_KEY) || 0);
      if (f && now - f < FAIL_TTL) return Promise.reject(new Error('recent failure'));
    } catch (e) { /* storage blocked */ }
    if (!window.fetch) return Promise.reject(new Error('nofetch'));
    return Promise.all([
      fetchEvents(),
      getJSON(REPO_URL).then(function (r) {
        if (!Array.isArray(r)) return null;
        var top = r[0] && r[0].pushed_at ? String(r[0].pushed_at) : '';
        return { count: r.length, pushed: top };
      }).catch(function () { return null; })
    ]).then(function (res) {
      var out = { ev: res[0].ev, capped: res[0].capped, repos: res[1], cached: false };
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: now, ev: out.ev, capped: out.capped, repos: out.repos })); sessionStorage.removeItem(FAIL_KEY); } catch (e) {}
      return out;
    }).catch(function (err) {
      try { sessionStorage.setItem(FAIL_KEY, String(Date.now())); } catch (e) {}
      throw err;
    });
  }

  /* ---------- model ---------- */
  function build(data) {
    var now = Date.now(), today = dayStart(now), td = new Date(today);
    var thisMon = today - mondayIdx(td) * DAY;
    var start = thisMon - (WEEKS - 1) * 7 * DAY;
    var counts = {}, byRepo = {}, pushes = 0, weekly = [], i;
    for (i = 0; i < WEEKS; i++) weekly.push(0);
    var oldest = now, lastPush = '';
    data.ev.forEach(function (e) {
      var t = new Date(e.t).getTime();
      if (isNaN(t)) return;
      if (t < oldest) oldest = t;
      var ds = dayStart(t);
      if (ds < start || ds > today) return;
      counts[ds] = (counts[ds] || 0) + 1;
      var w = Math.floor((ds - start) / (7 * DAY));
      if (w >= 0 && w < WEEKS) weekly[w]++;
      byRepo[e.repo] = (byRepo[e.repo] || 0) + 1;
      if (e.type === 'PushEvent') { pushes++; if (!lastPush || e.t > lastPush) lastPush = e.t; }
    });
    var days = [], max = 0;
    for (i = 0; i < WEEKS * 7; i++) {
      var ts = start + i * DAY;
      var d = new Date(ts);
      var future = ts > today;
      var c = counts[ts] || 0;
      if (c > max) max = c;
      // before the oldest event we actually received, a zero is "unknown", not "idle"
      var outside = data.capped && ts < dayStart(oldest);
      days.push({ ts: ts, d: d, c: c, future: future, outside: outside });
    }
    var top = '', topN = 0;
    Object.keys(byRepo).forEach(function (r) { if (byRepo[r] > topN) { topN = byRepo[r]; top = r; } });
    if (data.repos && data.repos.pushed && (!lastPush || data.repos.pushed > lastPush)) lastPush = data.repos.pushed;
    var total = 0; weekly.forEach(function (n) { total += n; });
    var feed = data.ev.slice().sort(function (a, b) { return a.t < b.t ? 1 : -1; }).slice(0, 6);
    return { days: days, max: max, weekly: weekly, pushes: pushes, repos: Object.keys(byRepo).length, top: top, topN: topN, lastPush: lastPush, total: total, feed: feed, repoCount: data.repos ? data.repos.count : null, cached: data.cached, capped: data.capped, oldest: oldest };
  }
  function level(c, max) {
    if (!c) return 0;
    if (max >= 2 && c === max) return 4;
    var r = c / Math.max(1, max);
    return r > 0.66 ? 3 : r > 0.33 ? 2 : 1;
  }
  function describe(e) {
    var t = e.type, n = e.n;
    switch (t) {
      case 'PushEvent': return ['PUSH', n + (n === 1 ? ' commit' : ' commits')];
      case 'CreateEvent': return ['CREATE', e.rt || 'ref'];
      case 'DeleteEvent': return ['DELETE', e.rt || 'ref'];
      case 'PullRequestEvent': return ['PR', e.merged ? 'merged' : (e.a || 'activity')];
      case 'IssuesEvent': return ['ISSUE', e.a || 'activity'];
      case 'IssueCommentEvent': case 'CommitCommentEvent': case 'PullRequestReviewCommentEvent': return ['COMMENT', 'note'];
      case 'PullRequestReviewEvent': return ['REVIEW', e.a || 'review'];
      case 'WatchEvent': return ['STAR', 'starred'];
      case 'ForkEvent': return ['FORK', 'forked'];
      case 'ReleaseEvent': return ['RELEASE', e.a || 'published'];
      case 'PublicEvent': return ['PUBLIC', 'made public'];
      default: return [t.replace(/Event$/, '').toUpperCase().slice(0, 12), 'activity'];
    }
  }

  /* ---------- render ---------- */
  function shell(status, statusCls, range) {
    host.textContent = '';
    var p = el('section', 'ghg');
    p.setAttribute('aria-label', 'GitHub telemetry');
    ['tl', 'tr', 'bl', 'br'].forEach(function (c) { p.appendChild(el('i', 'ghg__c ghg__c--' + c)); });
    var head = el('header', 'ghg__head');
    var l = el('span', 'label');
    var dot = el('span', 'ghg__dot ' + statusCls);
    l.appendChild(dot);
    l.appendChild(document.createTextNode(' TELEMETRY / GITHUB ACTIVITY'));
    var r = el('span', 'label ghg__status', status);
    head.appendChild(l); head.appendChild(r);
    p.appendChild(head);
    host.appendChild(p);
    return p;
  }

  function renderOffline(msg) {
    var p = shell('NO SIGNAL', 'is-off', '');
    p.classList.add('is-offline', 'is-live');
    var body = el('div', 'ghg__body');
    var left = el('div', 'ghg__left');
    var g = el('div', 'ghg__grid ghg__grid--off');
    g.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < WEEKS * 7; i++) { var c = el('i', 'ghg__cell is-in'); g.appendChild(c); }
    left.appendChild(g);
    var right = el('div', 'ghg__right ghg__offmsg');
    right.appendChild(el('h3', 'ghg__offt', 'TELEMETRY OFFLINE'));
    right.appendChild(el('p', 'ghg__offp', 'The public GitHub API did not answer (it may be rate-limited, blocked, or just offline). No figures are shown rather than made-up ones.'));
    right.appendChild(el('p', 'label ghg__offc', (staticRepos ? staticRepos + ' REPOS LISTED BELOW' : 'REPOS LISTED BELOW') + ' / GITHUB.COM/' + USER.toUpperCase()));
    var btn = el('button', 'btn ghg__retry', 'Retry signal');
    btn.type = 'button';
    btn.addEventListener('click', function () {
      try { sessionStorage.removeItem(FAIL_KEY); } catch (e) {}
      btn.disabled = true; btn.textContent = 'Scanning...';
      run(true);
    });
    right.appendChild(btn);
    body.appendChild(left); body.appendChild(right);
    p.appendChild(body);
    if (msg) p.setAttribute('data-reason', msg);
  }

  function counter(k, v, sub, sig) {
    var d = el('div', 'ghg__stat' + (sig ? ' is-sig' : '') + (/^\d+$/.test(v) ? '' : ' is-txt'));
    d.appendChild(el('dt', 'label', k));
    var dd = el('dd', null, v);
    d.appendChild(dd);
    if (sub) dd.appendChild(el('small', 'label', sub));
    return d;
  }

  function render(m) {
    model = m;
    var range = 'PUBLIC GITHUB EVENTS / LAST ~90 DAYS' + (m.capped ? ' (API WINDOW)' : '');
    var p = shell(m.cached ? 'CACHED' : 'LIVE', 'is-on', range);
    var body = el('div', 'ghg__body');

    /* left: grid */
    var left = el('div', 'ghg__left');
    var months = el('div', 'ghg__months');
    months.setAttribute('aria-hidden', 'true');
    var lastM = -1, w, i;
    for (w = 0; w < WEEKS; w++) {
      var dd = m.days[w * 7].d, s = el('span', null, '');
      if (dd.getMonth() !== lastM) {
        var nm = -1;
        for (var q = w + 1; q < WEEKS; q++) if (m.days[q * 7].d.getMonth() !== dd.getMonth()) { nm = q; break; }
        if (nm < 0 || nm - w >= 2) s.textContent = MON[dd.getMonth()];
        lastM = dd.getMonth();
      }
      months.appendChild(s);
    }
    var wrap = el('div', 'ghg__gridwrap');
    var dl = el('div', 'ghg__dows');
    dl.setAttribute('aria-hidden', 'true');
    ['MON', '', 'WED', '', 'FRI', '', 'SUN'].forEach(function (t) { dl.appendChild(el('span', null, t)); });
    var g = el('div', 'ghg__grid');
    g.setAttribute('role', 'group');
    g.tabIndex = 0;
    var tot = m.days.reduce(function (a, d) { return a + d.c; }, 0);
    g.setAttribute('aria-label', 'Daily public GitHub event counts for the last 12 weeks, ' + tot + ' events in total. Use arrow keys to inspect days.');
    cells = [];
    m.days.forEach(function (d, idx) {
      var c = el('i', 'ghg__cell');
      if (d.future) c.classList.add('is-future');
      else if (d.outside) c.classList.add('is-unk');
      else c.classList.add('l' + level(d.c, m.max));
      c.style.setProperty('--ghd', ((idx / 7 | 0) * 70 + (idx % 7) * 9) + 'ms');
      c.setAttribute('data-i', idx);
      cells.push(c); g.appendChild(c);
    });
    var sweep = el('i', 'ghg__sweep'); sweep.setAttribute('aria-hidden', 'true');
    g.appendChild(sweep);
    gridEl = g;
    tipEl = el('div', 'ghg__tip'); tipEl.setAttribute('aria-hidden', 'true'); tipEl.hidden = true;
    wrap.appendChild(dl); wrap.appendChild(g); wrap.appendChild(tipEl);
    var leg = el('div', 'ghg__legend label');
    leg.appendChild(el('span', null, 'LESS'));
    ['l0', 'l1', 'l2', 'l3', 'l4'].forEach(function (c) { leg.appendChild(el('i', 'ghg__cell ' + c + ' is-in')); });
    leg.appendChild(el('span', null, 'MORE'));
    if (m.capped) { var u = el('i', 'ghg__cell is-unk is-in'); leg.appendChild(u); leg.appendChild(el('span', null, 'BEYOND API WINDOW')); }
    left.appendChild(months); left.appendChild(wrap); left.appendChild(leg);
    left.appendChild(el('p', 'label ghg__cap', 'Squares count public GitHub events (pushes, branches, PRs, issues, stars). Private repos and the older history are not visible to the public events API.'));

    /* right: counters + sparkline */
    var right = el('div', 'ghg__right');
    var dl2 = el('dl', 'ghg__stats');
    dl2.appendChild(counter('Pushes', String(m.pushes), 'IN WINDOW', true));
    dl2.appendChild(counter('Repos touched', String(m.repos), m.repoCount != null ? m.repoCount + ' PUBLIC TOTAL' : 'IN WINDOW'));
    dl2.appendChild(counter('Most active', m.top || '--', m.topN ? m.topN + ' EVENTS' : ''));
    dl2.appendChild(counter('Last push', m.lastPush ? ago(m.lastPush) : '--', m.lastPush ? 'PUBLIC' : ''));
    right.appendChild(dl2);

    var sp = el('div', 'ghg__spark');
    var cap = el('div', 'ghg__sparkcap label');
    cap.appendChild(el('span', null, 'EVENTS / WEEK'));
    cap.appendChild(el('span', null, 'PEAK ' + Math.max.apply(null, m.weekly)));
    sp.appendChild(cap);
    var W = 240, H = 56, mx = Math.max(1, Math.max.apply(null, m.weekly));
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Weekly public event counts: ' + m.weekly.join(', ') });
    svg.appendChild(svgEl('line', { x1: 0, y1: H - 1, x2: W, y2: H - 1, class: 'ghg__base' }));
    var pts = m.weekly.map(function (n, k) { return [4 + k * ((W - 8) / (WEEKS - 1)), H - 4 - (n / mx) * (H - 12)]; });
    var poly = svgEl('polyline', { points: pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '), class: 'ghg__line', pathLength: 100 });
    svg.appendChild(poly);
    pts.forEach(function (q, k) {
      var last = k === pts.length - 1;
      svg.appendChild(svgEl('rect', { x: (q[0] - 2).toFixed(1), y: (q[1] - 2).toFixed(1), width: 4, height: 4, class: 'ghg__dotp' + (last ? ' is-last' : '') }));
    });
    sp.appendChild(svg);
    right.appendChild(sp);
    body.appendChild(left); body.appendChild(right);
    p.appendChild(body);

    /* ticker */
    var feed = el('div', 'ghg__feed');
    var fh = el('div', 'ghg__feedh label');
    fh.appendChild(el('span', null, 'LATEST SIGNALS'));
    fh.appendChild(el('span', 'ghg__cur', '_'));
    feed.appendChild(fh);
    var ol = el('ol', 'ghg__list');
    feedEl = ol;
    if (!m.feed.length) ol.appendChild(el('li', 'ghg__row', 'NO PUBLIC EVENTS RETURNED'));
    m.feed.forEach(function (e, k) {
      var d = describe(e);
      var li = el('li', 'ghg__row');
      li.style.setProperty('--rd', (k * 120) + 'ms');
      li.appendChild(el('b', 'ghg__ty', d[0]));
      li.appendChild(el('span', 'ghg__rp', e.repo));
      li.appendChild(el('span', 'ghg__det', d[1]));
      var tm = el('time', 'ghg__ago', short(e.t) );
      tm.setAttribute('datetime', e.t);
      tm.setAttribute('data-t', e.t);
      tm.title = new Date(e.t).toLocaleString();
      li.appendChild(tm);
      ol.appendChild(li);
    });
    feed.appendChild(ol);
    p.appendChild(feed);
    p.appendChild(el('div', 'ghg__scan'));

    bindGrid(g);
    observe(p);
  }

  /* ---------- interaction ---------- */
  function tipFor(i, pin) {
    if (!model || !cells[i] || !tipEl) return;
    var d = model.days[i];
    var txt = DOW[(d.d.getDay() + 6) % 7] + ' ' + pad(d.d.getDate()) + ' ' + MON[d.d.getMonth()] + ' / ' +
      (d.future ? 'NOT YET' : d.outside ? 'BEYOND API WINDOW' : d.c + (d.c === 1 ? ' EVENT' : ' EVENTS'));
    tipEl.textContent = txt;
    tipEl.hidden = false;
    var wr = tipEl.parentNode.getBoundingClientRect(), cr = cells[i].getBoundingClientRect();
    var x = cr.left - wr.left + cr.width / 2, tw = tipEl.offsetWidth;
    x = Math.max(tw / 2, Math.min(wr.width - tw / 2, x));
    tipEl.style.transform = 'translate(' + (x - tw / 2).toFixed(1) + 'px,' + (cr.top - wr.top - tipEl.offsetHeight - 8).toFixed(1) + 'px)';
    cells.forEach(function (c) { c.classList.remove('is-hot'); });
    cells[i].classList.add('is-hot');
    active = i;
  }
  function hideTip() {
    if (tipEl) tipEl.hidden = true;
    cells.forEach(function (c) { c.classList.remove('is-hot'); });
  }
  function bindGrid(g) {
    function idxOf(t) { var n = t && t.closest ? t.closest('.ghg__cell') : null; return n && n.hasAttribute('data-i') ? +n.getAttribute('data-i') : -1; }
    g.addEventListener('pointerover', function (e) { if (e.pointerType === 'touch') return; var i = idxOf(e.target); if (i >= 0) tipFor(i); });
    g.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') hideTip(); });
    g.addEventListener('click', function (e) { var i = idxOf(e.target); if (i >= 0) tipFor(i); else hideTip(); });
    g.addEventListener('blur', hideTip);
    g.addEventListener('keydown', function (e) {
      var k = e.key, i = active < 0 ? cells.length - 1 : active, nx = i;
      var last = -1; model.days.forEach(function (d, j) { if (!d.future) last = j; });
      if (k === 'ArrowRight') nx = i + 7; else if (k === 'ArrowLeft') nx = i - 7;
      else if (k === 'ArrowDown') nx = i + 1; else if (k === 'ArrowUp') nx = i - 1;
      else if (k === 'Escape') { hideTip(); return; } else return;
      e.preventDefault();
      if (active < 0) nx = last;
      nx = Math.max(0, Math.min(last, nx));
      tipFor(nx);
    });
    document.addEventListener('pointerdown', function (e) { if (gridEl && !gridEl.contains(e.target)) hideTip(); });
  }
  function observe(p) {
    function go() { if (gridEl) gridEl.style.setProperty('--ghw', (gridEl.offsetWidth - 2) + 'px'); p.classList.add('is-live'); if (!reduced) { p.classList.add('is-scan'); } startClock(); }
    if (reduced || !('IntersectionObserver' in window)) { p.classList.add('is-live'); startClock(); return; }
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); go(); }
    }, { threshold: 0.25 });
    io.observe(p);
  }
  function startClock() {
    if (timer) return;
    timer = setInterval(function () {
      if (document.hidden || !feedEl) return;
      [].forEach.call(feedEl.querySelectorAll('time[data-t]'), function (t) { t.textContent = short(t.getAttribute('data-t')); });
    }, 30000);
  }

  /* ---------- boot ---------- */
  function run(force) {
    if (!started && !force) return;
    load().then(function (d) { render(build(d)); }).catch(function (err) { renderOffline(err && err.message); });
  }
  function init() {
    // skeleton while idle
    var p = shell('STANDBY', 'is-idle', '');
    var b = el('div', 'ghg__body ghg__body--idle');
    b.appendChild(el('p', 'label', 'Telemetry arms when this section is in view'));
    p.appendChild(b);
    var go = function () { started = true; run(); };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '600px 0px' });
      io.observe(host);
    } else go();
  }
  init();
})();
