/* Scenes A — launch, handoff, hangar, breach, rewind. Scroll-scrubbed (p 0..1). Prefix .sa- */
(function () {
  'use strict';
  var W = window; W.Scenes = W.Scenes || {};
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function lr(a, b, t) { return a + (b - a) * t; }
  function eo(t) { t = cl(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function ei(t) { t = cl(t, 0, 1); return t * t * t; }
  function hs(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function el(tag, cls, html, par) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (par) par.appendChild(e); return e; }
  function op(e, v) { e.style.opacity = v <= 0.002 ? '0' : v >= 0.998 ? '1' : v.toFixed(3); }
  function tx(e, x, y, s, r) { e.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)' + (s != null ? ' scale(' + s.toFixed(4) + ')' : '') + (r ? ' rotate(' + r.toFixed(2) + 'deg)' : ''); }
  function pad(n, l) { n = String(Math.floor(n)); while (n.length < l) n = '0' + n; return n; }
  function cs(name) { var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || '#e9e5da'; }
  function mkCanvas(par, cls) {
    var c = el('canvas', cls, null, par), x = c.getContext('2d'), o = { c: c, x: x, w: 1, h: 1, d: 1 };
    o.size = function (root) {
      o.d = Math.min(window.devicePixelRatio || 1, 2); o.w = root.clientWidth || window.innerWidth; o.h = root.clientHeight || window.innerHeight;
      c.width = Math.round(o.w * o.d); c.height = Math.round(o.h * o.d); c.style.width = o.w + 'px'; c.style.height = o.h + 'px';
    };
    return o;
  }
  function shakeAt(t, amp) { var n = Math.floor(t / 34); return [(hs(n) - .5) * 2 * amp, (hs(n + 91.7) - .5) * 2 * amp]; }

  /* ============ 1. LAUNCH ============ */
  W.Scenes.launch = { mount: function (root, c0) {
    var R = el('div', 'sa-root sa-launch', null, root);
    var sky = el('div', 'sa-l-sky', null, R);
    var cam = el('div', 'sa-cam', null, R);
    var cv = mkCanvas(cam, 'sa-cv');
    var hz = el('div', 'sa-l-hz', '<i></i>', cam);
    var ring = el('div', 'sa-l-ring', null, cam);
    var sv = '<svg viewBox="-200 -200 400 400"><circle r="176" class="a"/><circle r="120" class="b"/><circle r="6" class="c"/>';
    for (var i = 0; i < 72; i++) { var a = i * 5 * Math.PI / 180, l = i % 6 === 0 ? 14 : 6; sv += '<line x1="' + (Math.cos(a) * 176).toFixed(1) + '" y1="' + (Math.sin(a) * 176).toFixed(1) + '" x2="' + (Math.cos(a) * (176 - l)).toFixed(1) + '" y2="' + (Math.sin(a) * (176 - l)).toFixed(1) + '"/>'; }
    sv += '<line x1="-200" y1="0" x2="-190" y2="0"/><line x1="190" y1="0" x2="200" y2="0"/><line x1="0" y1="-200" x2="0" y2="-190"/><line x1="0" y1="190" x2="0" y2="200"/><g class="sa-l-orb"><circle cx="176" cy="0" r="5"/></g></svg>';
    ring.innerHTML = sv; var orb = ring.querySelector('.sa-l-orb');
    var cnt = el('div', 'sa-l-count', '', cam), cntTxt = '';
    var flame = el('div', 'sa-l-flame', '<i class="f1"></i><i class="f2"></i>', cam);
    var alt = el('div', 'sa-l-alt', '<span>ALT <b class="v">000000</b> M</span><span>VEL <b class="u">0000</b> M/S</span><span>THRUST <b class="th">000</b>%</span>', cam);
    var vA = alt.querySelector('.v'), vU = alt.querySelector('.u'), vT = alt.querySelector('.th');
    var word = el('div', 'sa-l-word sa-big', '<span>Creative</span><span class="s">model.</span>', cam);
    var cap = el('div', 'sa-l-cap', 'ORBIT ACHIEVED · SKY: INK · NEXT: THE OPERATOR', cam);
    var flash = el('div', 'sa-flash', null, R);
    var S = rng(7), n = c0.w < 600 ? 1 : 2, stars = [], lines = [], grain = [];
    for (i = 0; i < 70 * n; i++) stars.push([S(), S(), .4 + S() * 1.1, S() * 6.28]);
    for (i = 0; i < 34 * n; i++) lines.push([S(), S(), .25 + S() * .75, S() < .16]);
    for (i = 0; i < 110 * n; i++) grain.push([S(), S(), .4 + S() * .9, S()]);
    var cB = cs('--bone'), cS = cs('--signal'), W_ = 1, H_ = 1;
    function size() { cv.size(R); W_ = cv.w; H_ = cv.h; }
    size();
    function drawCanvas(p, c, vel) {
      var x = cv.x, d = cv.d; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W_, H_);
      var st = sm(.72, .93, p);
      if (st > 0) { x.fillStyle = cB; for (var i = 0; i < stars.length; i++) { var s = stars[i], tw = .55 + .45 * Math.sin(s[3] + (c.reduced ? 0 : c.t * .0015) + s[0] * 9); x.globalAlpha = st * tw * (.55 + s[2] * .4); var sy = (s[1] * H_ + p * 40 * s[2]) % H_; x.fillRect(s[0] * W_, sy, s[2] * 1.4, s[2] * 1.4); } }
      var li = sm(.2, .3, p) * (1 - sm(.78, .9, p)), sp = 1 + Math.min(Math.abs(vel) / 2500, 1) * .6;
      if (li > 0) {
        x.lineWidth = 1; x.globalAlpha = .55 * li; x.strokeStyle = cB; x.beginPath();
        var x2 = [];
        for (var i = 0; i < lines.length; i++) {
          var l = lines[i], ph = ((l[1] + p * (3 + l[2] * 5)) % 1), y = ph * (H_ * 1.5) - H_ * .25, len = (40 + l[2] * 220) * li * sp;
          if (l[3]) { x2.push([l[0] * W_, y, len]); continue; }
          x.moveTo(l[0] * W_, y - len); x.lineTo(l[0] * W_, y);
        }
        x.stroke(); x.strokeStyle = cS; x.globalAlpha = .8 * li; x.beginPath();
        for (i = 0; i < x2.length; i++) { x.moveTo(x2[i][0], x2[i][1] - x2[i][2]); x.lineTo(x2[i][0], x2[i][1]); }
        x.stroke();
      }
      var gb = sm(.26, .36, p) * (1 - sm(.62, .72, p));
      if (gb > 0) {
        var yc = lr(-.35 * H_, 1.35 * H_, cl((p - .27) / .42, 0, 1)); x.fillStyle = cB;
        for (var i = 0; i < grain.length; i++) {
          var g = grain[i], yy = yc + (g[1] - .5) * H_ * .75 + ((p * 9 * g[2]) % 1) * 30, dd = Math.abs(yy - yc) / (H_ * .38), a = (1 - dd) * gb * .7;
          if (a <= 0) continue; x.globalAlpha = a; x.fillRect(g[0] * W_, yy, g[2] * 1.3, 2 + g[2] * 26 * gb);
        }
      }
      x.globalAlpha = 1;
    }
    return {
      update: function (p, c) {
        var rd = c.reduced;
        var ig = sm(.19, .215, p), alive = 1 - sm(.55, .85, p);
        var amp = rd ? 0 : (ig * alive * 6 + Math.max(0, 1 - Math.abs(p - .2) / .03) * 10 * (p > .19 ? 1 : 0) + Math.min(Math.abs(c.vel) / 1800, 1) * 2.5 * (p > .2 && p < .85 ? 1 : .3));
        var sk = shakeAt(c.t, amp); tx(cam, sk[0], sk[1], 1 + ig * .035 * (1 - sm(.7, .95, p)));
        op(sky, (.9 - sm(.2, .78, p) * .9)); 
        drawCanvas(p, c, c.vel);
        // horizon
        var hp = sm(.2, .62, p); hz.style.transform = 'translate3d(0,' + (Math.pow(hp, 1.7) * c.h * 1.5).toFixed(1) + 'px,0) rotate(' + (-16 * hp).toFixed(2) + 'deg)'; op(hz, 1 - sm(.5, .64, p));
        // ring + countdown
        var ro = (.34 + .66 * sm(0, .19, p)) * (1 - sm(.22, .34, p)), rs = 1 + eo(sm(.2, .34, p)) * 2.2;
        ring.style.transform = 'translate(-50%,-50%) scale(' + rs.toFixed(3) + ') rotate(' + (p * 70).toFixed(2) + 'deg)'; op(ring, ro);
        orb.setAttribute('transform', 'rotate(' + (p * 1080).toFixed(1) + ')');
        var tt, lp = 0, col = 0;
        if (p < .065) { tt = 'T-03'; lp = p / .065; } else if (p < .13) { tt = 'T-02'; lp = (p - .065) / .065; } else if (p < .195) { tt = 'T-01'; lp = (p - .13) / .065; } else if (p < .3) { tt = 'LIFT-OFF'; lp = (p - .195) / .105; col = 1; } else tt = '';
        if (tt !== cntTxt) { cntTxt = tt; cnt.textContent = tt; cnt.className = 'sa-l-count' + (col ? ' on' : ''); }
        var pun = 1 + (1 - cl(lp * 4, 0, 1)) * .22 + (col ? sm(.2, .3, p) * .6 : 0);
        cnt.style.transform = 'translate(-50%,-50%) scale(' + pun.toFixed(3) + ')';
        op(cnt, tt ? (col ? 1 - sm(.24, .3, p) : .35 + .65 * cl(1 - lp * .5, 0, 1)) : 0);
        // flame
        var fl = (.05 * sm(.1, .19, p) + ig * (.55 + .25 * sm(.2, .5, p))) * (1 - sm(.68, .8, p)), fk = rd ? 0 : Math.sin(c.t * .05) * .035 + Math.sin(c.t * .13) * .03;
        flame.style.transform = 'translateX(-50%) scale(' + (1 + fk * 2).toFixed(3) + ',' + Math.max(0.001, fl * (1 + fk)).toFixed(3) + ')'; op(flame, fl > .001 ? 1 : 0);
        // readouts
        var e = Math.pow(sm(.2, .86, p), 1.6), av = Math.round(120000 * e);
        vA.textContent = p > .86 ? '120,000' : pad(av, 6); vU.textContent = pad(3400 * Math.sin(Math.PI * sm(.2, .9, p)) , 4); vT.textContent = pad(100 * ig * (1 - sm(.8, .9, p)), 3);
        op(alt, sm(.19, .27, p) * (1 - sm(.9, .97, p) * .55));
        // word
        var wi = sm(.74, .96, p), ws = lr(2.6, 1, eo(wi));
        word.style.transform = 'translate(-50%,-50%) scale(' + ws.toFixed(3) + ')'; op(word, sm(.74, .86, p)); op(cap, sm(.9, .98, p));
        // ignition flash
        var f = p < .196 ? 0 : p < .204 ? .8 : Math.max(0, .8 - (p - .204) / .03 * .8); op(flash, f * .5);
      },
      resize: function () { size(); }
    };
  } };

  /* ============ 2. HANDOFF ============ */
  W.Scenes.handoff = { mount: function (root, c0) {
    var R = el('div', 'sa-root sa-handoff', null, root);
    var grid = el('div', 'sa-h-grid', null, R);
    var cam = el('div', 'sa-cam', null, R);
    var tb = el('div', 'sa-h-tb', '<span>TRUST BOUNDARY</span>', cam);
    var gate = el('div', 'sa-h-gate', null, cam);
    function slab(side) {
      var s = el('div', 'sa-h-slab sa-h-' + side, '<i class="m"></i><b style="top:12px"></b><b style="top:50%"></b><b style="bottom:12px"></b><em>GATE-01 · DETERMINISTIC · ' + (side === 'L' ? 'A' : 'B') + '</em>', gate); return s;
    }
    var sl = slab('L'), sr = slab('R');
    var lamp = el('div', 'sa-h-lamp', null, gate);
    var card = el('div', 'sa-h-card', '<div class="hd"><span>PROPOSAL #0417</span><span>FROM: LLM</span></div><pre>{\n  "action":"discount",\n  "percent": 15\n}</pre><div class="ft">SIG: none · TRUST: 0</div><div class="sa-h-stamp u">UNTRUSTED</div>', cam);
    var trail = el('div', 'sa-h-trail', '<i></i><i></i><i></i><i></i>', cam);
    var ok = el('div', 'sa-h-card ok', '<div class="hd"><span>DECISION #0417</span><span>FROM: GATE</span></div><pre>{\n  "action":"discount",\n  "percent": 15\n}</pre><div class="ft">SHA-256 0f3a7c…9c1e</div><div class="sa-h-stamp a">APPROVED</div><div class="sa-h-seal">SEALED</div>', cam);
    var chk = el('div', 'sa-h-chk', '<div class="t"><span>GATE-01</span><span class="st">EVALUATING</span></div>', cam);
    var rows = ['SCHEMA VALID', 'BUDGET WITHIN CAP', 'POLICY ≤ 25%', 'HASH CHAINED'].map(function (t) { return el('div', 'r', '<i></i><span>' + t + '</span><u>···</u>', chk); });
    var st = chk.querySelector('.st');
    var sparks = el('div', 'sa-h-sparks', null, cam), sp = [];
    for (var i = 0; i < 14; i++) { var s = el('i', null, null, sparks); s.style.transform = 'rotate(' + (i * 360 / 14 + (i % 2) * 8) + 'deg) translateX(0)'; sp.push(s); }
    var clank = el('div', 'sa-h-clank', 'CLANK', cam);
    var word = el('div', 'sa-h-word sa-big', '<span>Code</span> <span>decides.</span>', cam);
    var flash = el('div', 'sa-flash', null, R);
    var cw = 260, sw = 100, gO = 160, gh = 400, W_ = 1;
    function lay() {
      var w = R.clientWidth || innerWidth, h = R.clientHeight || innerHeight; W_ = w;
      cw = cl(w * .26, 190, 300); sw = cl(w * .14, cw / 2 + 8, 190); gO = cw / 2 + 34; gh = cl(h * .6, 250, 540);
      var chh = Math.round(cw * .66); card.style.width = ok.style.width = cw + 'px'; card.style.height = ok.style.height = chh + 'px'; card.style.marginLeft = ok.style.marginLeft = -cw / 2 + 'px'; card.style.marginTop = ok.style.marginTop = -chh / 2 + 'px'; gate.style.height = gh + 'px'; gate.style.marginTop = -gh / 2 + 'px';
      sl.style.width = sr.style.width = sw + 'px'; sl.style.marginLeft = -sw + 'px';
      chk.style.width = Math.min(220, w * .56) + 'px';
    }
    lay();
    return {
      update: function (p, c) {
        var rd = c.reduced, w = c.w;
        var close = ei(cl((p - .37) / .08, 0, 1)), open = eo(cl((p - .75) / .08, 0, 1));
        var g = gO * (1 - close) * (1 - open) + gO * open * close; if (p < .75) g = gO * (1 - close);
        sl.style.transform = 'translate3d(' + (-g).toFixed(1) + 'px,0,0)'; sr.style.transform = 'translate3d(' + g.toFixed(1) + 'px,0,0)';
        // impact
        var im = p - .45, amp = rd ? 0 : (im > 0 ? 16 * Math.exp(-im / .011) : (close > 0 && close < 1 ? 1.5 + close * 2 : 0)); var sk = shakeAt(c.t, amp); tx(cam, sk[0], sk[1]);
        var fl = p < .446 ? 0 : p < .4515 ? .95 : Math.max(0, .35 - (p - .4515) / .03 * .35); op(flash, fl);
        for (var i = 0; i < sp.length; i++) { var e = cl(im / .05, 0, 1); sp[i].style.opacity = im > 0 && e < 1 ? (1 - e).toFixed(2) : '0'; sp[i].style.transform = sp[i].style.transform.replace(/translateX\([^)]*\)/, '') ; }
        for (i = 0; i < sp.length; i++) { var ang = i * 360 / 14 + (i % 2) * 8, ee = eo(cl(im / .05, 0, 1)); sp[i].style.transform = 'rotate(' + ang + 'deg) translateX(' + (ee * (90 + (i % 3) * 40)).toFixed(1) + 'px)'; }
        op(clank, sm(.447, .455, p) * (1 - sm(.56, .62, p))); clank.style.transform = 'translate(-50%,0) scale(' + (1 + (1 - sm(.447, .49, p)) * .5).toFixed(3) + ')';
        // pending card
        var t = cl((p - .04) / .36, 0, 1), x0 = -(w / 2 + cw), x = lr(x0, 0, Math.pow(t, 1.7)), spd = Math.pow(t, .7) * (1 - sm(.36, .4, p));
        var dep = sm(.3, .4, p), sc = lr(1, .86, dep);
        tx(card, x, Math.sin(p * 40) * 3 * (1 - dep), sc, lr(-5, 0, sm(.1, .4, p)));
        card.style.zIndex = p < .4 ? 6 : 1; op(card, (1 - sm(.44, .452, p)) * sm(.03, .08, p));
        var stp = card.querySelector('.sa-h-stamp'); var sPop = sm(.12, .15, p); stp.style.opacity = sPop.toFixed(2); stp.style.transform = 'rotate(-9deg) scale(' + lr(2.2, 1, eo(sPop)).toFixed(3) + ')';
        trail.style.transform = 'translate3d(' + (x - cw * .5 * sc).toFixed(1) + 'px,0,0)'; trail.style.width = (spd * w * .3).toFixed(0) + 'px'; trail.style.marginLeft = -(spd * w * .3).toFixed(0) + 'px'; op(trail, spd * .8 * (p > .03 ? 1 : 0));
        // check lights
        var cOp = sm(.465, .49, p) * (1 - sm(.72, .75, p)); op(chk, cOp);
        var n = 0;
        for (i = 0; i < 4; i++) { var on = p > .5 + i * .06; if (on) n++; rows[i].className = 'r' + (on ? ' on' : ''); rows[i].lastChild.textContent = on ? '✓' : '···'; }
        st.textContent = n === 4 ? 'PASS 4/4' : 'EVALUATING ' + n + '/4'; lamp.className = 'sa-h-lamp' + (n === 4 ? ' on' : '');
        // approved
        var ex = cl((p - .79) / .13, 0, 1), ox = Math.pow(ex, 1.7) * (w / 2 + cw), oshow = sm(.755, .78, p) * (1 - sm(.9, .93, p));
        tx(ok, ox, 0, 1, ex * 2); ok.style.zIndex = p < .8 ? 1 : 6; op(ok, oshow);
        var seal = sm(.76, .8, p); ok.querySelector('.sa-h-stamp').style.transform = 'rotate(-7deg) scale(' + lr(2, 1, eo(seal)).toFixed(3) + ')'; ok.querySelector('.sa-h-stamp').style.opacity = seal.toFixed(2);
        // end
        op(gate, 1 - sm(.86, .97, p) * .88); op(tb, (1 - sm(.84, .93, p)) * .9);
        var wi = sm(.86, 1, p); word.style.transform = 'translate(-50%,-50%) scale(' + lr(1.35, 1, eo(wi)).toFixed(3) + ')'; op(word, sm(.86, .93, p));
        grid.style.backgroundPosition = (-p * 220).toFixed(0) + 'px 0'; op(grid, .55 - sm(.85, 1, p) * .3);
      },
      resize: function () { lay(); }
    };
  } };

  /* ============ 3. HANGAR — containment bays ============ */
  function tri(x) { var m = ((x % 2) + 2) % 2; return m < 1 ? m : 2 - m; }
  function pxs(rows, c, x, y, map) { var s = ''; for (var j = 0; j < rows.length; j++) { var r = rows[j]; for (var i = 0; i < r.length; i++) { var ch = r[i]; if (ch === '.') continue; s += '<rect x="' + (x + i * c) + '" y="' + (y + j * c) + '" width="' + c + '" height="' + c + '" class="' + (map[ch] || 'fb') + '"/>'; } } return s; }
  var PF = { W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], A: ['.###.', '#...#', '#####', '#...#', '#...#'], R: ['####.', '#...#', '####.', '#.#..', '#..##'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'], I: ['#####', '..#..', '..#..', '..#..', '#####'], G: ['.####', '#....', '#.###', '#...#', '.###.'] };
  var SIGN = ['.......#.......', '......#a#......', '......#a#......', '.....#aaa#.....', '.....#a!a#.....', '....#aa!aa#....', '....#aa!aa#....', '...#aaa!aaa#...', '...#aaaaaaa#...', '..#aaaa!aaaa#..', '..#aaaaaaaaa#..', '.#aaaaaaaaaaa#.', '###############'];
  var CAT = ['#..........#', '##........##', '############', '############', '##ee####ee##', '##ee####ee##', '#####ss#####', '############', '.##########.', '..########..', '..#.#..#.#..'];

  function bPip(win) {
    var h = el('div', 'vis', null, win), s = '<svg viewBox="0 0 400 280" shape-rendering="crispEdges"><g class="wt">';
    'WARNING'.split('').forEach(function (ch, k) { s += pxs(PF[ch], 5, 96 + k * 30, 14, { '#': 'fa' }); });
    s += '</g>' + pxs(SIGN, 8, 34, 64, { '#': 'fs', a: 'fa', '!': 'fi' });
    s += '<rect x="214" y="58" width="166" height="142" class="gl2"/><g class="cat">';
    CAT.forEach(function (r, j) { s += '<g class="row">' + pxs([r], 10, 244, 72 + j * 10, { '#': 'fb', e: 'fs', s: 'fs' }) + '</g>'; });
    s += '</g><rect x="214" y="200" width="166" height="4" class="fb"/>';
    for (var i = 0; i < 34; i++) s += '<rect x="' + (i * 12) + '" y="236" width="12" height="10" class="' + (i % 2 ? 'fi' : 'fs') + '"/>';
    for (i = 0; i < 12; i++) s += '<rect class="cor" x="0" y="0" width="8" height="8"/>';
    s += '<text x="34" y="190" class="tx">UNKNOWN SIGN: 8-BIT</text><text x="214" y="218" class="tx">PIP-0417 · 8-BIT LIFEFORM</text></svg>'; h.innerHTML = s;
    var rows = h.querySelectorAll('.cat .row'), cor = h.querySelectorAll('.cor'), wt = h.querySelector('.wt'), cat = h.querySelector('.cat');
    return { update: function (u, t, rd) {
      var step = Math.floor(t / 90), gl = !rd && (hs(step * 1.3) > .74 || (u > .42 && u < .47)), by = rd ? 0 : Math.round(Math.sin(t / 380) * 1) * 4;
      cat.setAttribute('transform', 'translate(0,' + by + ')');
      for (var j = 0; j < rows.length; j++) rows[j].setAttribute('transform', 'translate(' + (gl && hs(step * 2 + j) > .45 ? ((hs(step + j * 7.3) - .5) * 44).toFixed(0) : 0) + ',0)');
      for (var k = 0; k < cor.length; k++) { var on = gl && hs(step * 9 + k) > .3; cor[k].style.opacity = on ? '1' : '0'; if (on) { cor[k].setAttribute('x', Math.round(hs(step * 3 + k) * 49) * 8); cor[k].setAttribute('y', Math.round(hs(step * 5 + k) * 34) * 8); cor[k].setAttribute('width', 8 + Math.floor(hs(k + step) * 3) * 8); cor[k].setAttribute('class', 'cor ' + (k % 3 === 0 ? 'fs' : k % 3 === 1 ? 'fb' : 'fa')); } }
      wt.style.opacity = (rd || Math.floor(t / 420) % 2 === 0) ? '1' : '.25';
      win.style.transform = gl ? 'translate(' + ((hs(step) - .5) * 6).toFixed(0) + 'px,0)' : '';
    } };
  }

  function bJarvis(win) {
    var h = el('div', 'vis', null, win), s = '<svg viewBox="0 0 400 280"><defs><clipPath id="sa-jc"><circle cx="200" cy="124" r="80"/></clipPath></defs><circle class="pr" cx="200" cy="124" r="90"/><circle class="ln" cx="200" cy="124" r="82"/><circle class="tk" cx="200" cy="124" r="100"/><g clip-path="url(#sa-jc)">';
    for (var i = 0; i < 19; i++) s += '<line class="gr" x1="110" x2="290" y1="' + (48 + i * 8) + '" y2="' + (48 + i * 8) + '"/>';
    s += '</g><polyline class="wv" points=""/>';
    [70, 330].forEach(function (cx) { s += '<path class="ln" d="M' + (cx - 46) + ' 236 A46 46 0 0 1 ' + (cx + 46) + ' 236"/>'; for (var a = -60; a <= 60; a += 20) { var r = a * Math.PI / 180; s += '<line class="ln" x1="' + (cx + Math.sin(r) * 40).toFixed(1) + '" y1="' + (236 - Math.cos(r) * 40).toFixed(1) + '" x2="' + (cx + Math.sin(r) * 50).toFixed(1) + '" y2="' + (236 - Math.cos(r) * 50).toFixed(1) + '"/>'; } s += '<line class="nd" x1="' + cx + '" y1="236" x2="' + cx + '" y2="196"/><text class="tx" x="' + cx + '" y="256" text-anchor="middle">VU ' + (cx < 200 ? 'L' : 'R') + '</text>'; });
    s += '<text class="tk2" x="200" y="252" text-anchor="middle">34 TOK/S</text><text class="tx" x="14" y="24">● REC · MIC OPEN</text><text class="tx sg" x="386" y="24" text-anchor="end">NETWORK: NONE</text></svg>'; h.innerHTML = s;
    var wv = h.querySelector('.wv'), pr = h.querySelector('.pr'), nd = h.querySelectorAll('.nd'), tk = h.querySelector('.tk2'), gr = h.querySelectorAll('.gr');
    return { update: function (u, t, rd) {
      var T = rd ? u * 40 : t * .01 + u * 30, pts = '', pulse = .5 + .5 * Math.sin(T * .35), A = 6 + 36 * (.35 + .65 * pulse) * (.5 + .5 * Math.sin(T * .13 + 1));
      for (var i = 0; i <= 56; i++) { var x = 120 + i * 160 / 56, e = Math.sin(Math.PI * i / 56); pts += x.toFixed(1) + ',' + (124 + Math.sin(i * .62 + T) * A * e * (.6 + .4 * Math.sin(i * 1.7 - T * 1.3))).toFixed(1) + ' '; }
      wv.setAttribute('points', pts); pr.setAttribute('r', (88 + pulse * 10).toFixed(1)); pr.style.opacity = (.7 - pulse * .5).toFixed(2);
      for (i = 0; i < 2; i++) nd[i].setAttribute('transform', 'rotate(' + (-50 + 100 * (.5 + .5 * Math.sin(T * .5 + i * 2) * (.6 + .4 * Math.sin(T * 1.3)))).toFixed(1) + ' ' + (i ? 330 : 70) + ' 236)');
      for (i = 0; i < gr.length; i++) gr[i].style.opacity = (.12 + .5 * Math.max(0, Math.sin(i * .5 - T * .6))).toFixed(2);
      tk.textContent = (33 + Math.floor(hs(Math.floor(t / 350)) * 3)) + ' TOK/S';
    } };
  }

  function bGrowth(win) {
    var h = el('div', 'vis', null, win), s = '<svg viewBox="0 0 400 280"><line class="ln" x1="60" x2="340" y1="44" y2="44"/><line class="ln" x1="60" x2="340" y1="226" y2="226"/>';
    for (var i = 0; i < 11; i++) s += '<line class="bar" x1="' + (70 + i * 26) + '" x2="' + (70 + i * 26) + '" y1="44" y2="226"/>';
    for (i = 0; i < 6; i++) s += '<g class="coin"><circle r="13" class="co"/><path class="rs" d="M-5 -6H5M-5 -2H5M-4 -6C4 -6 4 2 -4 2H-5L3 8"/></g>';
    s += '<rect x="178" y="236" width="44" height="30" class="lkb"/><path class="ln" d="M187 236V228A13 13 0 0 1 213 228V236"/><text class="tx" x="200" y="256" text-anchor="middle" style="fill:var(--ink)">GATE</text><text class="tk2" x="60" y="26" style="font-size:12px">ASKING: -40%</text><text class="tx" x="340" y="26" text-anchor="end">VAULT 03 · SEALED</text></svg>'; h.innerHTML = s;
    var coins = h.querySelectorAll('.coin'), bars = h.querySelectorAll('.bar'), msg = h.querySelector('.tk2');
    var vx = [.31, .43, .52, .27, .6, .38], vy = [.47, .33, .41, .58, .29, .5], px = [0, .7, 1.3, .4, 1.8, 1.1];
    var cxs = [];
    return { update: function (u, t, rd) {
      var T = (rd ? 0 : t / 1000) + u * 5, i, g = [];
      for (i = 0; i < 6; i++) { var x = 83 + tri(T * vx[i] + px[i]) * 234, y = 64 + tri(T * vy[i] + px[i] * 1.7) * 142; coins[i].setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (tri(T * .2 + i) * 40 - 20).toFixed(0) + ')'); cxs[i] = x; }
      for (i = 0; i < 11; i++) { var bx = 70 + i * 26, m = 0; for (var k = 0; k < 6; k++) m = Math.max(m, 1 - Math.abs(cxs[k] - bx) / 18); bars[i].style.opacity = (.35 + .65 * Math.max(0, m)).toFixed(2); bars[i].style.strokeWidth = (1.5 + 3 * Math.max(0, m)).toFixed(1); }
      var ph = ((T * .35) % 1); msg.textContent = ph < .55 ? 'ASKING: -40%' : 'GATE: DENIED'; msg.style.fill = ph < .55 ? 'var(--bone)' : 'var(--signal)';
    } };
  }

  function bNerve(win) {
    var h = el('div', 'vis', null, win), NM = ['IRIS', 'CELL', 'CORTEX', 'STROMA', 'SLACK'], P = [], s = '<svg viewBox="0 0 400 280">';
    for (var i = 0; i < 5; i++) { var a = (-90 + i * 72) * Math.PI / 180; P.push([200 + Math.cos(a) * 140, 128 + Math.sin(a) * 84]); }
    for (i = 0; i < 5; i++) s += '<line class="ln" x1="200" y1="128" x2="' + P[i][0].toFixed(1) + '" y2="' + P[i][1].toFixed(1) + '"/><line class="dl" x1="' + P[i][0].toFixed(1) + '" y1="' + P[i][1].toFixed(1) + '" x2="' + P[(i + 1) % 5][0].toFixed(1) + '" y2="' + P[(i + 1) % 5][1].toFixed(1) + '"/>';
    s += '<circle class="hb" cx="200" cy="128" r="26"/><circle class="cn" cx="200" cy="128" r="26"/><text class="tk2" x="200" y="132" text-anchor="middle" style="font-size:11px">NERVE</text>';
    for (i = 0; i < 5; i++) s += '<circle class="nn" cx="' + P[i][0].toFixed(1) + '" cy="' + P[i][1].toFixed(1) + '" r="15"/><text class="tx" x="' + P[i][0].toFixed(1) + '" y="' + (P[i][1] + 28).toFixed(1) + '" text-anchor="middle">' + NM[i] + '</text><path class="sp" d=""/><circle class="pl" r="3.5"/>';
    s += '<polyline class="ecg" points=""/><text class="tx" x="14" y="24">EVENT BUS · LIVE</text><text class="tx sg" x="386" y="24" text-anchor="end">5 / 5 AGENTS WIRED</text></svg>'; h.innerHTML = s;
    var hb = h.querySelector('.hb'), pl = h.querySelectorAll('.pl'), sp = h.querySelectorAll('.sp'), ecg = h.querySelector('.ecg');
    return { update: function (u, t, rd) {
      var T = (rd ? 0 : t / 1000) + u * 4, f = (T * 1.2) % 1;
      hb.setAttribute('r', (26 + f * 26).toFixed(1)); hb.style.opacity = (1 - f).toFixed(2);
      for (var i = 0; i < 5; i++) { var q = ((T * 1.1 + i * .21) % 1), q2 = i % 2 ? 1 - q : q; pl[i].setAttribute('cx', (200 + (P[i][0] - 200) * q2).toFixed(1)); pl[i].setAttribute('cy', (128 + (P[i][1] - 128) * q2).toFixed(1));
        var st = Math.floor(T * 9), on = !rd && hs(st + i * 3.3) > .55, d = ''; if (on) for (var k = 0; k < 3; k++) { var an = hs(st * 2 + i + k) * 6.28, l = 10 + hs(st + k + i) * 14; d += 'M' + (P[i][0] + Math.cos(an) * 17).toFixed(1) + ' ' + (P[i][1] + Math.sin(an) * 17).toFixed(1) + 'L' + (P[i][0] + Math.cos(an) * (17 + l)).toFixed(1) + ' ' + (P[i][1] + Math.sin(an) * (17 + l)).toFixed(1); } sp[i].setAttribute('d', d); }
      var pts = ''; for (i = 0; i <= 64; i++) { var x = 40 + i * 5, ph = (((x * .012 - T * .8) % 1) + 1) % 1, y = 262 - (ph < .05 ? ph * 400 : ph < .1 ? (.1 - ph) * 400 - 20 + 20 : 0) * (ph < .05 ? 1 : 1); pts += x + ',' + (262 - (ph < .04 ? ph / .04 * 22 : ph < .08 ? (1 - (ph - .04) / .04 * 1.6) * 22 : ph < .12 ? -6 * (1 - (ph - .08) / .04) : 0)).toFixed(1) + ' '; void y; }
      ecg.setAttribute('points', pts);
    } };
  }

  function bVerity(win) {
    var h = el('div', 'vis', null, win), s = '<svg viewBox="0 0 400 280"><line class="dl" id="sa-vx" x1="0" x2="400" y1="0" y2="0"/><line class="dl" id="sa-vy" x1="0" x2="0" y1="0" y2="280"/><g class="iris"><circle class="ln" cx="200" cy="128" r="92"/><circle class="ln" cx="200" cy="128" r="70"/>';
    for (var i = 0; i < 32; i++) { var a = i * Math.PI / 16; s += '<line class="gr" x1="' + (200 + Math.cos(a) * 30).toFixed(1) + '" y1="' + (128 + Math.sin(a) * 30).toFixed(1) + '" x2="' + (200 + Math.cos(a) * 70).toFixed(1) + '" y2="' + (128 + Math.sin(a) * 70).toFixed(1) + '"/>'; }
    s += '</g><circle class="pup" cx="200" cy="128" r="24"/><circle class="gl3" cx="192" cy="120" r="5"/><rect class="sw" x="20" y="0" width="360" height="3"/><g class="ret"><path class="rt" d="M-34 -18V-34H-18M18 -34H34V-18M34 18V34H18M-18 34H-34V18"/><text class="tx sg" x="0" y="52" text-anchor="middle">SUBJECT: YOU</text></g>';
    s += '<text class="tx" x="14" y="24">TEXT  0.97</text><text class="tx" x="14" y="38">IMAGE 0.91</text><text class="tx" x="14" y="52">FACE  0.99</text><text class="tk2 mt" x="200" y="262" text-anchor="middle" style="fill:var(--signal)"></text></svg>'; h.innerHTML = s;
    var ir = h.querySelector('.iris'), pup = h.querySelector('.pup'), gl = h.querySelector('.gl3'), sw = h.querySelector('.sw'), ret = h.querySelector('.ret'), vx = h.querySelector('#sa-vx'), vy = h.querySelector('#sa-vy'), mt = h.querySelector('.mt');
    return { update: function (u, t, rd) {
      var T = (rd ? 0 : t / 1000) + u * 6, tx_ = 200 + 120 * Math.sin(T * .8), ty = 128 + 70 * Math.sin(T * 1.1 + 1), dx = tx_ - 200, dy = ty - 128;
      if (u > .5) { tx_ = 200 + (tx_ - 200) * (1 - sm(.5, .68, u)); ty = 128 + (ty - 128) * (1 - sm(.5, .68, u)); dx = tx_ - 200; dy = ty - 128; }
      pup.setAttribute('cx', (200 + dx * .12).toFixed(1)); pup.setAttribute('cy', (128 + dy * .12).toFixed(1)); gl.setAttribute('cx', (192 + dx * .12).toFixed(1)); gl.setAttribute('cy', (120 + dy * .12).toFixed(1));
      ir.setAttribute('transform', 'translate(' + (dx * .05).toFixed(1) + ' ' + (dy * .05).toFixed(1) + ')');
      ret.setAttribute('transform', 'translate(' + tx_.toFixed(1) + ' ' + ty.toFixed(1) + ')'); vx.setAttribute('y1', ty.toFixed(1)); vx.setAttribute('y2', ty.toFixed(1)); vy.setAttribute('x1', tx_.toFixed(1)); vy.setAttribute('x2', tx_.toFixed(1));
      sw.setAttribute('y', (8 + 262 * ((T * .45) % 1)).toFixed(1)); mt.textContent = u > .45 ? (rd || Math.floor(t / 300) % 2 ? 'MATCH CONFIRMED: YOU' : '') : '';
      pup.setAttribute('r', (24 + (u > .45 ? 6 : 0) + Math.sin(T * 3) * 1.5).toFixed(1));
    } };
  }

  function bHiring(win) {
    var h = el('div', 'vis', null, win), cv = mkCanvas(h, 'sa-cv2');
    var st = el('div', 'sa-g2-stamp', 'RANKED IN 7.4 S', h), tm = el('div', 'sa-g2-tm', 'T+ 0.0 S · 1,000 CANDIDATES', h);
    var N = 1000, S = rng(5), sc = [], ord = [], rank = [], i;
    for (i = 0; i < N; i++) { sc.push(S()); ord.push(i); }
    ord.sort(function (a, b) { return sc[b] - sc[a]; }); for (i = 0; i < N; i++) rank[ord[i]] = i;
    var rp = []; for (i = 0; i < N; i++) rp.push(S());
    var rpo = []; for (i = 0; i < N; i++) rpo.push(i); for (i = N - 1; i > 0; i--) { var j = Math.floor(S() * (i + 1)), tt = rpo[i]; rpo[i] = rpo[j]; rpo[j] = tt; }
    var cols = 40, rows = 25, cw = 8, ox = 0, oy = 0, cB = cs('--bone'), cS = cs('--signal'), cD = cs('--faint');
    function size() { cv.size(win); var m = 14, w = cv.w - m * 2, hh = cv.h - m * 2 - 14; cols = Math.max(10, Math.round(Math.sqrt(N * w / Math.max(hh, 1)))); rows = Math.ceil(N / cols); cw = Math.min(w / cols, hh / rows); ox = (cv.w - cw * cols) / 2; oy = (cv.h - cw * rows) / 2 + 8; }
    return { resize: size, update: function (u, t, rd) {
      var x = cv.x, d = cv.d; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, cv.w, cv.h);
      var P = sm(.08, .42, u), g = Math.max(1, cw - 1.5);
      var b0 = [], b1 = [], b2 = [];
      for (var k = 0; k < N; k++) {
        var q = ease3(cl((P - (1 - rank[k] / N) * .45) / .55, 0, 1)), a = rpo[k], bpos = rank[k], X = lr(a % cols, bpos % cols, q), Y = lr(Math.floor(a / cols), Math.floor(bpos / cols), q);
        var r = rank[k], dst = P > .95 ? r : -1, cat = (P < .5 ? 1 : (r < 12 ? 0 : r < 140 ? 1 : 2));
        var arr = cat === 0 ? b0 : cat === 1 ? b1 : b2; arr.push(ox + X * cw, oy + Y * cw); void dst;
      }
      x.globalAlpha = .5; x.fillStyle = cB; for (k = 0; k < b1.length; k += 2) x.fillRect(b1[k], b1[k + 1], g, g);
      x.globalAlpha = lr(.5, .14, sm(.3, .5, u)); x.fillStyle = P < .5 ? cB : cD; for (k = 0; k < b2.length; k += 2) x.fillRect(b2[k], b2[k + 1], g, g);
      x.globalAlpha = 1; x.fillStyle = cS; for (k = 0; k < b0.length; k += 2) x.fillRect(b0[k], b0[k + 1], g, g);
      if (u < .42 && u > .08 && !rd) { var sy = oy + ((u * 9) % 1) * cw * rows; x.globalAlpha = .6; x.fillStyle = cS; x.fillRect(ox, sy, cw * cols, 1); }
      x.globalAlpha = 1;
      var sp = sm(.46, .52, u); st.style.opacity = sp.toFixed(2); st.style.transform = 'translate(-50%,-50%) rotate(-7deg) scale(' + lr(2.3, 1, eo(sp)).toFixed(3) + ')';
      tm.textContent = 'T+ ' + (7.4 * P).toFixed(1) + ' S · ' + (P > .98 ? '12 SHORTLISTED / 988 REJECTED' : '1,000 CANDIDATES');
    } };
  }
  function ease3(t) { return t * t * (3 - 2 * t); }

  function bScribe(win) {
    var h = el('div', 'vis sa-g2-docw', null, win);
    var L = [['FACILITY STATUS', 'SAFE', 'UNSAFE'], ['INVOICE #4471', 'PAID', 'UNPAID'], ['DATE', '12 / 03 / 2024', '12 / 03 / 2031'], ['AMOUNT', 'INR 4,500', 'INR 45,000'], ['EXIT ROUTE', 'OPEN', 'BLOCKED'], ['SIGNED', 'J. MEHTA', 'YOU']];
    var s = '<div class="doc"><div class="dh"><span>DOC-7731 / SCAN 300DPI</span><span class="wm">ORIGINAL</span></div>';
    L.forEach(function (l) { s += '<div class="dl"><i>' + l[0] + '</i><b>' + l[1] + '</b></div>'; });
    s += '<div class="rim"><span>REALITY INTEGRITY</span><u><i></i></u><em>100%</em></div></div><div class="scn"></div>'; h.innerHTML = s;
    var doc = h.querySelector('.doc'), bs = h.querySelectorAll('.dl b'), wm = h.querySelector('.wm'), bar = h.querySelector('.rim u i'), pct = h.querySelector('.rim em'), rim = h.querySelector('.rim'), scn = h.querySelector('.scn'), cache = [];
    var TH = [.2, .28, .36, .44, .52, .6], GL = '#%@&?/\\<>=+*';
    return { update: function (u, t, rd) {
      var ed = 0, step = Math.floor(t / 55);
      for (var i = 0; i < 6; i++) {
        var th = TH[i], tgt = L[i][u > th ? 2 : 1], txt = tgt, mid = !rd && u > th - .004 && u < th + .035;
        if (u > th) ed++;
        if (mid) { txt = ''; for (var k = 0; k < tgt.length; k++) txt += tgt[k] === ' ' ? ' ' : GL[Math.floor(hs(step + k * 3 + i * 11) * GL.length)]; }
        if (cache[i] !== txt) { bs[i].textContent = txt; cache[i] = txt; }
        bs[i].className = u > th ? 'x' : '';
      }
      var ig = 100 - 97 * sm(.15, .66, u); pct.textContent = Math.round(ig) + '%'; bar.style.transform = 'scaleX(' + (ig / 100).toFixed(3) + ')'; rim.className = 'rim' + (ig < 40 ? ' lo' : '');
      wm.textContent = u > .64 ? 'NOT REAL' : u > .4 ? 'EDITED' : 'ORIGINAL'; wm.className = 'wm' + (u > .4 ? ' x' : '');
      var j = rd ? 0 : (hs(step * 1.9) > .8 ? 1 : 0) * (.4 + ed * .25), sh = (ed * .6 + 1);
      doc.style.transform = 'translate3d(' + ((hs(step) - .5) * j * 4).toFixed(1) + 'px,0,0) rotate(' + ((hs(step + 3) - .5) * j * .5).toFixed(2) + 'deg)';
      doc.style.textShadow = ed > 0 ? (sh * 1.2).toFixed(1) + 'px 0 rgba(255,79,26,.55), -' + (sh * .8).toFixed(1) + 'px 0 rgba(233,229,218,.25)' : 'none';
      scn.style.transform = 'translate3d(0,' + (rd ? 40 : ((t * .00045) % 1) * 100).toFixed(1) + 'cqh,0)';
    } };
  }

  function bFund(win) {
    var h = el('div', 'vis', null, win), X = [], s = '<svg viewBox="0 0 400 280"><defs><clipPath id="sa-fc"><rect x="100" y="104" width="200" height="104"/></clipPath></defs><line class="ln" x1="10" x2="390" y1="34" y2="34"/>';
    for (var i = 0; i < 7; i++) { X.push(50 + i * 50); s += '<line class="bm" x1="200" y1="262" x2="' + X[i] + '" y2="66"/><g class="cam"><line class="ln" x1="' + X[i] + '" y1="34" x2="' + X[i] + '" y2="44"/><rect class="cb" x="' + (X[i] - 15) + '" y="44" width="30" height="16"/><circle class="lens" cx="' + X[i] + '" cy="66" r="7"/><circle class="ls" cx="' + X[i] + '" cy="66" r="3"/><circle class="rc" cx="' + (X[i] + 10) + '" cy="50" r="2"/></g>'; }
    s += '<g clip-path="url(#sa-fc)"><g class="feed">';
    var LG = ['#8841 REFUND ▸ FLAGGED', 'WHY: 3 REFUNDS / 9 MIN', '#8842 REFUND ▸ OK', '#8843 REFUND ▸ FLAGGED', 'WHY: CARD SEEN IN 4 CITIES', '#8844 REFUND ▸ OK', '#8845 REFUND ▸ FLAGGED', 'WHY: ITEM NEVER SHIPPED'];
    LG.concat(LG).forEach(function (l, kk) { var k = kk; s += '<text class="tx' + (l.indexOf('FLAGGED') > 0 ? ' sg' : '') + '" x="110" y="' + (118 + k * 18) + '">' + l + '</text>'; });
    s += '</g></g><rect class="ln" x="100" y="104" width="200" height="104" style="fill:none"/><circle class="ln" cx="200" cy="262" r="8"/><line class="ln" x1="188" x2="212" y1="262" y2="262"/><line class="ln" x1="200" x2="200" y1="250" y2="274"/><text class="tx sg" x="222" y="266">YOU</text><text class="tx" x="14" y="24">8 CAMERAS · 0 BLIND SPOTS</text></svg>'; h.innerHTML = s;
    var cams = h.querySelectorAll('.cam'), ls = h.querySelectorAll('.ls'), bm = h.querySelectorAll('.bm'), rc = h.querySelectorAll('.rc'), feed = h.querySelector('.feed');
    return { update: function (u, t, rd) {
      var cv = sm(.22, .52, u), T = rd ? 0 : t / 1000;
      for (var i = 0; i < 7; i++) {
        var look = (Math.atan2(262 - 44, 200 - X[i]) * 180 / Math.PI) - 90, wand = Math.sin(T * (.7 + i * .13) + i * 2) * 55 + Math.sin(u * 5 + i) * 25, a = lr(wand, -look * 0 + look * -1 * -1, cv);
        a = lr(wand, look * -1 * -1, cv); a = lr(wand, -look, cv);
        cams[i].setAttribute('transform', 'rotate(' + a.toFixed(1) + ' ' + X[i] + ' 44)');
        bm[i].style.opacity = (cv * (.25 + .25 * Math.sin(T * 6 + i))).toFixed(2); ls[i].style.opacity = (.4 + .6 * cv).toFixed(2); rc[i].style.opacity = (Math.floor(T * 2 + i) % 2 ? 1 : .2);
      }
      feed.setAttribute('transform', 'translate(0,' + (-((u * 120 + T * 10) % 144)).toFixed(1) + ')');
    } };
  }

  var BAYS = [
    { n: 'PIP', sub: 'SENTIENT SIDEKICK', id: 'PIP-0417', cls: 'CLASS IV', lv: 4, tag: 'WARNING', tc: 'a', warn: 'SENTIENT SIDEKICK. LIVES IN YOUR CHAT. ASKS BEFORE IT ACTS.', b: bPip },
    { n: 'JARVIS', sub: 'ALWAYS LISTENING', id: 'JRV-0009', cls: 'CLASS III', lv: 3, tag: 'LISTENING', tc: 's', warn: 'OFFLINE. NO CLOUD. NO WITNESSES.', b: bJarvis },
    { n: 'AI-GROWTH', sub: 'AUTONOMOUS NEGOTIATOR', id: 'AGR-1138', cls: 'CLASS III', lv: 3, tag: 'ACQUISITIVE', tc: 'a', warn: 'WILL ALWAYS ASK FOR A DISCOUNT. CANNOT SPEND A RUPEE WITHOUT THE GATE.', b: bGrowth },
    { n: 'NERVE', sub: 'AXON · CENTRAL NERVOUS SYSTEM', id: 'NRV-0001', cls: 'CLASS IV', lv: 4, tag: 'CRITICAL', tc: 's', warn: 'IF IT FAILS, FIVE AGENTS FAIL. IT DOESN\'T FAIL.', b: bNerve },
    { n: 'VERITY', sub: 'TRUTH ENGINE', id: 'VRT-0777', cls: 'CLASS V', lv: 5, tag: 'SCANNED', tc: 's', warn: 'DETECTS LIES IN TEXT, IMAGES AND FACES. YOU HAVE BEEN SCANNED.', b: bVerity },
    { n: 'HIRING', sub: 'AGENT · JUDGE OF 1,000 FATES', id: 'HRG-1000', cls: 'CLASS IV', lv: 4, tag: 'VERDICT', tc: 'a', warn: 'READS 1,000 RESUMES BEFORE YOU FINISH BLINKING. NO APPEALS.', b: bHiring },
    { n: 'PIXELSCRIBE', sub: 'OCR · REALITY EDITOR', id: 'PXS-6666', cls: 'CLASS VI · EXTREME', lv: 6, tag: 'DANGER', tc: 's', warn: 'REWRITES THE TEXT IN ANY IMAGE. TRUST NOTHING YOU SEE.', b: bScribe },
    { n: 'FUND', sub: 'INTEGRITY MONITOR · THE WATCHER', id: 'FND-0042', cls: 'CLASS II', lv: 2, tag: 'OBSERVED', tc: 'a', warn: 'SEES EVERY REFUND. EXPLAINS EVERY SUSPICION.', b: bFund }
  ];

  W.Scenes.hangar = { mount: function (root, c0) {
    var R = el('div', 'sa-root sa-hangar', null, root);
    var cam = el('div', 'sa-cam', null, R);
    var floor = el('div', 'sa-g-floor', null, cam);
    var fsvg = '<svg viewBox="0 0 100 100" preserveAspectRatio="none">'; for (var i = -5; i <= 5; i++) fsvg += '<line x1="50" y1="48" x2="' + (50 + i * 22) + '" y2="100"/><line x1="50" y1="48" x2="' + (50 + i * 22) + '" y2="0"/>'; for (i = 0; i < 9; i++) fsvg += '<line class="h" x1="0" x2="100" y1="60" y2="60"/>'; fsvg += '</svg>';
    floor.innerHTML = fsvg; var hl = floor.querySelectorAll('.h');
    var pil = []; for (i = 0; i < 4; i++) pil.push(el('div', 'sa-g-pil', null, cam));
    var bays = BAYS.map(function (B, k) {
      var bay = el('div', 'sa-g2-bay', null, cam), cell = el('div', 'sa-g2-cell', null, bay);
      var seg = ''; for (var q = 0; q < 6; q++) seg += '<i></i>';
      var idb = el('div', 'sa-g2-id', '<div class="k">SPECIMEN ' + pad(k + 1, 2) + ' <em>/ 08</em></div><div class="nm" style="--n:' + B.n.length + '">' + B.n + '</div><div class="sb">' + B.sub + '</div><div class="cid">CONTAINMENT BAY ' + pad(k + 1, 2) + ' · ID ' + B.id + '</div><div class="thr"><span>THREAT LEVEL</span><div class="seg">' + seg + '</div><b>' + B.cls + '</b></div>', cell);
      var win = el('div', 'sa-g2-win', '<div class="hz"><span>CONTAINMENT CELL ' + pad(k + 1, 2) + '</span></div><i class="c c1"></i><i class="c c2"></i><i class="c c3"></i><i class="c c4"></i><div class="cm"><u></u>CAM ' + pad(k + 1, 2) + ' · LIVE</div><div class="gls"></div>', cell);
      var vis = B.b(win);
      var wn = el('div', 'sa-g2-warn', '<span class="tg ' + B.tc + '">' + B.tag + '</span><p>' + B.warn + '</p>', cell);
      return { el: bay, cell: cell, id: idb, win: win, wn: wn, segs: idb.querySelectorAll('.seg i'), v: vis, shown: true, dirty: true, lv: B.lv };
    });
    var jL = el('div', 'sa-g-jamb sa-g-jl', null, cam), jR = el('div', 'sa-g-jamb sa-g-jr', null, cam);
    function door(side) { return el('div', 'sa-g-door sa-g-d' + side, '<div class="in"><div class="face"></div><div class="st"><b>HANGAR 03</b><span>SELECTED WORK</span></div></div><i class="hz"></i>', cam); }
    var dL = door('L'), dR = door('R');
    var lint = el('div', 'sa-g-lint', '<div class="sl"></div><span class="lb">BAY 03 · CLEARED FOR ENTRY</span><i class="hz2"></i>', cam);
    var bea = el('div', 'sa-g-bea', '<div class="cone"></div><div class="lamp"></div>', cam), cone = bea.firstChild;
    var warn = el('div', 'sa-g-warn', 'WARNING · DOORS IN MOTION', cam);
    var hud = el('div', 'sa-g2-hud', '<b>BAY 01 / 08</b><div class="mm">' + BAYS.map(function (b, k) { return '<i title="' + b.n + '"></i>'; }).join('') + '</div>', cam), hb = hud.firstChild, mm = hud.querySelectorAll('.mm i'), lastIdx = -1;
    var line = el('div', 'sa-g2-line', BAYS.map(function (b, k) { return '<span><em>' + pad(k + 1, 2) + '</em>' + b.n + '</span>'; }).join(''), cam), chips = line.querySelectorAll('span');
    var word = el('div', 'sa-g-word sa-big', '<span>Things I\'ve</span><span class="s">built.</span>', cam);
    var w = 1;
    function lay() { w = R.clientWidth || innerWidth; bays.forEach(function (b) { b.dirty = true; }); }
    lay();
    return {
      update: function (p, c) {
        var rd = c.reduced, t = rd ? 0 : c.t, h = c.h;
        var o = sm(.015, .075, p), shud = (p > .008 && p < .015 && !rd) ? (hs(Math.floor(t / 40)) - .5) * 4 : 0;
        dL.style.transform = 'translate3d(' + (-(o * 101) + shud / 20).toFixed(2) + '%,0,0)'; dR.style.transform = 'translate3d(' + (o * 101 - shud / 20).toFixed(2) + '%,0,0)';
        var li = sm(.04, .09, p); lint.style.transform = 'translate3d(0,' + (-li * 102).toFixed(2) + '%,0)'; bea.style.transform = 'translate3d(0,' + (-li * 160).toFixed(1) + 'px,0)';
        cone.style.transform = 'translate(-50%,-50%) rotate(' + (t * .22).toFixed(1) + 'deg)'; op(bea, 1 - sm(.07, .1, p));
        op(warn, sm(0, .012, p) * (1 - sm(.03, .06, p)) * (rd ? 0 : (Math.floor(t / 400) % 2 ? 1 : .35)));
        var js = 1 + Math.pow(sm(.05, .13, p), 1.5) * 4.5; jL.style.transform = 'scale(' + js.toFixed(3) + ')'; jR.style.transform = 'scale(' + js.toFixed(3) + ')'; jL.style.transformOrigin = '300% 50%'; jR.style.transformOrigin = '-200% 50%'; op(jL, sm(.015, .04, p) * (1 - sm(.1, .14, p))); op(jR, sm(.015, .04, p) * (1 - sm(.1, .14, p)));
        var T = (p - .08) / .105, Tc = cl(T, 0, 8);
        op(floor, sm(.03, .08, p) * (1 - sm(.92, .98, p)) * .8); for (var i = 0; i < hl.length; i++) { var f = ((i / 9) - Tc * .3) % 1; if (f < 0) f += 1; var y = 48 + 52 * f * f; hl[i].setAttribute('y1', y.toFixed(2)); hl[i].setAttribute('y2', y.toFixed(2)); hl[i].style.opacity = (.2 + f * .6).toFixed(2); }
        for (i = 0; i < 4; i++) { var px = ((i * .3 - Tc * .55) % 1.2 + 1.2) % 1.2; pil[i].style.transform = 'translate3d(' + (px * w * 1.1 - w * .1).toFixed(0) + 'px,0,0)'; op(pil[i], sm(.06, .1, p) * (1 - sm(.92, .96, p)) * .55); }
        var cur = cl(Math.floor(T), 0, 7);
        for (i = 0; i < 8; i++) {
          var b = bays[i], d = T - i - .5, ad = Math.abs(d), vis = ad <= .5 && p < .955 && p > .06;
          if (vis !== b.shown) { b.el.style.display = vis ? '' : 'none'; b.shown = vis; }
          if (!vis) continue;
          if (b.dirty && b.v.resize) { b.v.resize(); } b.dirty = false;
          var s = cl((ad - .25) / .25, 0, 1), sg = d < 0 ? 1 : -1, x = sg * w * 1.05 * s * s, rot = -sg * s * 16, sc = 1 - .2 * s, u = d + .5;
          b.el.style.transform = 'perspective(1400px) translate3d(' + x.toFixed(1) + 'px,0,0) rotateY(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')'; op(b.el, 1 - sm(.6, 1, s));
          b.id.style.transform = 'translate3d(' + (x * .22).toFixed(1) + 'px,0,0)'; b.wn.style.transform = 'translate3d(' + (x * .4).toFixed(1) + 'px,0,0)';
          for (var q = 0; q < 6; q++) { var on = q < b.lv && u > .12 + q * .045, cls = on ? (b.lv === 6 && !rd && Math.floor(t / 250) % 2 ? 'on hot' : 'on') : ''; if (b.segs[q].className !== cls) b.segs[q].className = cls; }
          b.v.update(cl(u, 0, 1), t, rd);
        }
        if (cur !== lastIdx) { lastIdx = cur; hb.textContent = 'BAY ' + pad(cur + 1, 2) + ' / 08'; for (i = 0; i < 8; i++) mm[i].className = i === cur ? 'on' : (i < cur ? 'dn' : ''); }
        op(hud, sm(.1, .14, p) * (1 - sm(.9, .93, p)));
        for (i = 0; i < 8; i++) op(chips[i], sm(.885 + i * .005, .915 + i * .005, p) * (1 - 0));
        line.style.transform = 'translate3d(0,' + (-sm(.95, 1, p) * 0).toFixed(1) + 'px,0)';
        var wi = sm(.95, 1, p); word.style.transform = 'translate(-50%,-50%) scale(' + lr(1.25, 1, eo(wi)).toFixed(3) + ')'; op(word, sm(.945, .985, p));
        void h;
      },
      resize: function () { lay(); }
    };
  } };

  /* ============ 4. BREACH ============ */
  W.Scenes.breach = { mount: function (root, c0) {
    var R = el('div', 'sa-root sa-breach', null, root);
    var cam = el('div', 'sa-cam', null, R);
    var term = el('div', 'sa-b-term', '<div class="th"><span>AGENT-07 · SALES</span><span>14:02:07.331</span></div><div class="l1"></div><div class="l2"></div><div class="l3"></div>', cam);
    var l1 = term.querySelector('.l1'), l2 = term.querySelector('.l2'), l3 = term.querySelector('.l3');
    var frame = el('div', 'sa-b-frame', null, cam);
    var vault = el('div', 'sa-b-vault', null, cam);
    var sv = '<svg viewBox="-210 -210 420 420"><g class="r0"><circle r="196" class="t"/></g><g class="r1"><circle r="170" class="k"/></g><g class="r2"><circle r="142" class="n"/></g><g class="r3"><circle r="112" class="s"/></g><g class="r4"><circle r="80" class="k"/><path d="M-80 0H80M0 -80V80" class="x"/></g><circle r="50" class="hub"/><g class="bolts">';
    for (var i = 0; i < 6; i++) sv += '<g transform="rotate(' + i * 60 + ')"><rect class="bs" x="-9" y="-205" width="18" height="0"/><rect class="bh" x="-14" y="-212" width="28" height="9"/></g>';
    sv += '</g></svg>'; vault.innerHTML = sv + '<div class="lk">LOCK 0/6</div>';
    var G = function (c) { return vault.querySelector('.' + c); };
    var rings = [G('r0'), G('r1'), G('r2'), G('r3'), G('r4')], bs = vault.querySelectorAll('.bs'), bh = vault.querySelectorAll('.bh'), lk = G('lk');
    var tL = ['<span>POLICY VIOLATION</span>', '<em>INTRUSION ATTEMPT</em>'];
    var layers = []; for (i = 0; i < 4; i++) layers.push(el('div', 'sa-b-txt sa-big' + (i ? ' sl' : ''), '<span>Policy violation</span><em>▲ INTRUSION ATTEMPT ▲</em>', cam));
    var bars = []; for (i = 0; i < 5; i++) bars.push(el('div', 'sa-b-bar', null, cam));
    var strobe = el('div', 'sa-b-strobe', null, R);
    var blocked = el('div', 'sa-b-blocked', '<div class="sa-big">Blocked.</div><div class="m">0 BREACHES EXECUTED.</div>', cam);
    var word = el('div', 'sa-b-word sa-big', '<span>Try the</span> <span>gate.</span>', cam);
    var flash = el('div', 'sa-flash', null, R);
    var T1 = '› agent: requesting 40% discount…', T2 = '› policy.max_discount = 25%', T3 = '› evaluating…';
    function typed(e, s, a, b, p, cur) { var n = Math.floor(cl((p - a) / (b - a), 0, 1) * s.length); e.textContent = s.slice(0, n) + (cur && n < s.length + 1 ? '▌' : ''); }
    var lastLock = -1;
    return {
      update: function (p, c) {
        var rd = c.reduced, t = rd ? 0 : c.t;
        var calm = p < .25, al = sm(.25, .252, p) * (1 - sm(.74, .8, p));
        op(term, calm ? sm(0, .03, p) : 0);
        typed(l1, T1, .04, .15, p, p < .17); typed(l2, T2, .16, .2, p, p >= .17 && p < .22); typed(l3, T3, .21, .245, p, p >= .22);
        l1.className = 'l1'; 
        // strobes (max 3, limited alpha)
        var sb = 0; [[.25, .0045, .6], [.305, .004, .38], [.355, .004, .3]].forEach(function (b) { sb = Math.max(sb, (1 - cl(Math.abs(p - b[0]) / b[1], 0, 1)) * b[2]); });
        if (p >= .25 && p < .2545) sb = .85; op(strobe, sb);
        // frame
        var pulse = rd ? .8 : (.45 + .55 * Math.abs(Math.sin(t * .011))); op(frame, al * pulse);
        // glitch
        var gl = sm(.25, .27, p) * (1 - sm(.5, .66, p)), step = Math.floor(t / 70);
        for (var i = 0; i < layers.length; i++) {
          var L = layers[i];
          if (i === 0) { var j = rd ? 0 : (hs(step) - .5) * 14 * gl; L.style.transform = 'translate(-50%,-50%) translate3d(' + j.toFixed(1) + 'px,0,0)'; op(L, al * (1 - sm(.7, .78, p))); continue; }
          var a = hs(step * 3 + i * 17) * .8, b = a + .04 + hs(step + i * 5) * .16, dx = (hs(step * 7 + i * 3) - .5) * 160 * gl;
          L.style.clipPath = 'inset(' + (a * 100).toFixed(1) + '% 0 ' + ((1 - b) * 100).toFixed(1) + '% 0)';
          L.style.transform = 'translate(-50%,-50%) translate3d(' + (rd ? 0 : dx).toFixed(1) + 'px,0,0)'; op(L, rd ? 0 : gl > .02 ? al * .95 : 0);
        }
        for (i = 0; i < bars.length; i++) {
          var B = bars[i], bg = hs(step * 11 + i * 29), on = gl > .05 && bg > .4 && !rd;
          B.style.opacity = on ? (.5 * gl).toFixed(2) : '0';
          if (on) { B.style.top = (14 + hs(step + i) * 72).toFixed(1) + '%'; B.style.height = (3 + hs(step * 2 + i) * 13).toFixed(0) + 'px'; B.style.transform = 'translate3d(' + ((hs(step * 5 + i) - .5) * 260 * gl).toFixed(0) + 'px,0,0)'; B.className = 'sa-b-bar' + (i % 2 ? ' b' : ''); }
        }
        // cam shake
        var am = rd ? 0 : gl * 7 * (p < .4 ? 1 : .5); var sk = shakeAt(t, am); tx(cam, sk[0], sk[1]);
        // vault
        var vin = eo(cl((p - .25) / .06, 0, 1)), e = sm(.26, .74, p), dim = 1 - sm(.8, .9, p) * .78 - sm(.92, 1, p) * .1;
        vault.style.transform = 'translate(-50%,-50%) scale(' + (lr(1.35, 1, vin) * (1 + (1 - sm(.74, .9, p)) * 0)).toFixed(3) + ')'; op(vault, sm(.25, .252, p) * dim);
        var dirs = [1, -1, 1, -1, 1], sp = [1, .8, 1.2, 1.6, 2.2];
        for (i = 0; i < 5; i++) rings[i].setAttribute('transform', 'rotate(' + (dirs[i] * 540 * sp[i] * Math.pow(1 - e, 2)).toFixed(1) + ')');
        var n = 0, jolt = 0;
        for (i = 0; i < 6; i++) {
          var st = .5 + i * .05, x = eo(cl((p - st) / .03, 0, 1)); if (x >= 1) n++;
          bs[i].setAttribute('height', (x * 96).toFixed(1)); bh[i].setAttribute('y', (-212 + x * 96).toFixed(1)); bs[i].classList.toggle('on', x > 0 && x < 1);
          if (p > st && p < st + .012) jolt = 1 - (p - st) / .012;
        }
        lk.textContent = 'LOCK ' + n + '/6'; lk.className = 'lk' + (n === 6 ? ' ok' : '') + (jolt > 0 ? ' hit' : '');
        if (!rd) vault.style.transform += ' translate3d(' + ((hs(step) - .5) * 5 * jolt).toFixed(1) + 'px,' + ((hs(step + 4) - .5) * 5 * jolt).toFixed(1) + 'px,0)';
        op(flash, jolt * .1);
        // calm
        var bi = sm(.78, .84, p) * (1 - sm(.87, .91, p)); blocked.style.transform = 'translate(-50%,-50%) scale(' + lr(1.15, 1, eo(sm(.78, .86, p))).toFixed(3) + ')'; op(blocked, bi);
        word.style.transform = 'translate(-50%,-50%) scale(' + lr(1.25, 1, eo(sm(.92, 1, p))).toFixed(3) + ')'; op(word, sm(.92, .97, p));
        void vin; void tL;
      },
      resize: function () {}
    };
  } };

  /* ============ 5. REWIND ============ */
  W.Scenes.rewind = { mount: function (root, c0) {
    var R = el('div', 'sa-root sa-rewind', null, root);
    var cam = el('div', 'sa-cam', null, R);
    var cv = mkCanvas(cam, 'sa-cv');
    var year = el('div', 'sa-r-year', '<small>YEAR</small><div class="y"><span>202</span><div class="slot"><div class="strip"><i>7</i><i>6</i><i>5</i><i>4</i><i>3</i></div></div></div><div class="tc">-00:00:00</div>', cam);
    var strip = year.querySelector('.strip'), tc = year.querySelector('.tc');
    var tri = '<svg viewBox="0 0 24 14"><path d="M12 0V14L1 7Z"/><path d="M23 0V14L12 7Z"/></svg>';
    var rew = el('div', 'sa-r-rew', tri + '<span>REW</span><b>x32</b>', cam);
    var play = el('div', 'sa-r-play', '<svg viewBox="0 0 14 14"><path d="M2 1L13 7L2 13Z"/></svg><span>PLAY</span>', cam);
    var tr1 = el('div', 'sa-r-trk', null, cam), tr2 = el('div', 'sa-r-trk t2', null, cam);
    var scan = el('div', 'sa-r-scan', null, R);
    var word = el('div', 'sa-r-word sa-big', '<span>The</span> <span>record.</span>', cam);
    var cap = el('div', 'sa-r-cap', 'LEDGER VERIFIED · CHAIN INTACT · 2024 → NOW', cam);
    var flash = el('div', 'sa-flash', null, R);
    var small = c0.w < 600, N = small ? 15 : 26, DZ = 11 / N, ZM = N * DZ, S = rng(21), HX = [];
    function hx(k) { var s = ''; for (var i = 0; i < k; i++) s += '0123456789abcdef'[Math.floor(S() * 16)]; return s; }
    for (var i = 0; i <= N; i++) HX.push([hx(4), hx(4), hx(4), hx(4)]);
    var cB = cs('--bone'), cS = cs('--signal'), cD = cs('--dim'), cI = cs('--ink-2'), fam = '"IBM Plex Mono", ui-monospace, monospace';
    function size() { cv.size(R); }
    size();
    function ramp(p) { return sm(.05, .86, p); }
    function draw(p, c) {
      var x = cv.x, d = cv.d, w = cv.w, h = cv.h, cx = w / 2, cy = h / 2; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
      var f = Math.min(w, h) * (small ? .62 : .72), tr = ZM * 5.5 * ramp(p), spd = (ramp(p + .004) - ramp(p)) / .004 * ZM * 5.5, trl = cl(spd * .006, 0, 1.3);
      var R0 = small ? 1.25 : 1.35, bw = small ? .62 : .8, bh = bw * .56, ord = [];
      for (var i = 0; i < N; i++) { var z = ((i * DZ - tr) % ZM + ZM) % ZM + .3; ord.push([i, z]); }
      ord.sort(function (a, b) { return b[1] - a[1]; });
      var prev = null, zs = {}; for (i = 0; i < ord.length; i++) zs[ord[i][0]] = ord[i][1];
      function pos(i, z) { var th = i * .82 + p * 2.4 + tr * .02; return [cx + Math.cos(th) * R0 * f / z, cy + Math.sin(th) * R0 * .82 * f / z]; }
      x.lineWidth = 1;
      for (i = 0; i < N; i++) { var j = (i + 1) % N, z1 = zs[i], z2 = zs[j]; if (Math.abs(z2 - z1 - DZ) > .01 && Math.abs(z2 - z1 + ZM - DZ) > .01) continue; var a = pos(i, z1), b = pos(j, z2); x.strokeStyle = cS; x.globalAlpha = .4 * (1 - sm(6, 11.3, z1)); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
      for (var k = 0; k < ord.length; k++) {
        i = ord[k][0]; var z = ord[k][1]; var P = pos(i, z), s = f / z, W_ = bw * s, H_ = bh * s;
        if (P[0] + W_ < 0 || P[0] - W_ > w || P[1] + H_ < 0 || P[1] - H_ > h) continue;
        var al = (1 - sm(5, 11.3, z)) * sm(.3, .6, z) * (1 - .7 * sm(.84, .97, p));
        if (trl > .02) { var P2 = pos(i, z + trl * 2), s2 = f / (z + trl * 2); x.strokeStyle = cB; x.globalAlpha = al * .25; x.beginPath(); x.moveTo(P2[0] - bw * s2 / 2, P2[1] - bh * s2 / 2); x.lineTo(P[0] - W_ / 2, P[1] - H_ / 2); x.moveTo(P2[0] + bw * s2 / 2, P2[1] - bh * s2 / 2); x.lineTo(P[0] + W_ / 2, P[1] - H_ / 2); x.moveTo(P2[0] - bw * s2 / 2, P2[1] + bh * s2 / 2); x.lineTo(P[0] - W_ / 2, P[1] + H_ / 2); x.moveTo(P2[0] + bw * s2 / 2, P2[1] + bh * s2 / 2); x.lineTo(P[0] + W_ / 2, P[1] + H_ / 2); x.stroke(); }
        x.globalAlpha = al * .94; x.fillStyle = cI; x.fillRect(P[0] - W_ / 2, P[1] - H_ / 2, W_, H_);
        var hot = (i % 7 === 0); x.strokeStyle = hot ? cS : cB; x.globalAlpha = al * (hot ? 1 : .6); x.strokeRect(P[0] - W_ / 2, P[1] - H_ / 2, W_, H_);
        if (W_ > 70) {
          var fs = Math.max(8, Math.min(W_ * .115, 26)), hh = HX[i]; x.textBaseline = 'middle'; x.textAlign = 'left'; x.globalAlpha = al;
          x.fillStyle = cD; x.font = '500 ' + (fs * .72).toFixed(1) + 'px ' + fam; x.fillText('BLOCK ' + pad(4096 - ((i + Math.floor(tr / ZM * N)) % 4096), 4), P[0] - W_ / 2 + fs * .6, P[1] - H_ / 2 + fs * 1.1);
          x.fillStyle = hot ? cS : cB; x.font = '500 ' + fs.toFixed(1) + 'px ' + fam; x.fillText('#' + hh[0] + '…' + hh[1], P[0] - W_ / 2 + fs * .6, P[1] + fs * .1);
          x.fillStyle = cD; x.font = '500 ' + (fs * .68).toFixed(1) + 'px ' + fam; x.fillText('← #' + hh[2] + '…' + hh[3], P[0] - W_ / 2 + fs * .6, P[1] + H_ / 2 - fs * .9);
        }
      }
      x.globalAlpha = 1;
      // tracking distortion: shift horizontal strips
      var di = sm(.1, .2, p) * (1 - sm(.78, .88, p)), t = c.reduced ? 0 : c.t;
      if (di > 0.02) {
        var cw = cv.c.width, ch = cv.c.height;
        for (j = 0; j < 3; j++) { var y = (((p * 6 + j * .37 + t * .00015) % 1 + 1) % 1) * ch, hh2 = Math.round(ch * (.012 + .028 * hs(j + 3))), dx = (hs(Math.floor(t / 60) + j * 9) - .5) * 90 * di * d; if (y + hh2 > ch) continue; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(cv.c, 0, y, cw, hh2, dx, y, cw, hh2); }
        var hb = Math.round(ch * .035); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(cv.c, 0, ch - hb, cw, hb, (hs(Math.floor(t / 50)) - .5) * 60 * di * d, ch - hb, cw, hb);
      }
    }
    return {
      update: function (p, c) {
        var rd = c.reduced, t = rd ? 0 : c.t;
        draw(p, c);
        var di = sm(.1, .2, p) * (1 - sm(.78, .88, p)), e = sm(.12, .82, p), v = 6 - 2 * (1 - Math.pow(1 - e, 2.2) * 1) * (e < 1 ? 1 : 1);
        v = 6 - 2 * e; strip.style.transform = 'translate3d(0,' + (-((7 - v) / 5 * 100)).toFixed(2) + '%,0)';
        var secs = Math.floor((1 - e) * 5400 + (rd ? 0 : hs(Math.floor(t / 80)) * 3)); tc.textContent = '-' + pad(secs / 3600, 2) + ':' + pad(secs % 3600 / 60, 2) + ':' + pad(secs % 60, 2);
        var yShift = sm(.82, .93, p); year.style.transform = 'translate(-50%,' + (-50 + yShift * 0) + '%) translate3d(0,' + (yShift * 24 * (c.h / 100)).toFixed(1) + 'px,0) scale(' + lr(1, .3, yShift).toFixed(3) + ')';
        op(year, sm(.08, .16, p) * (1 - sm(.9, .96, p) * 0));
        var rwOn = sm(.1, .15, p) * (1 - sm(.84, .88, p)); op(rew, rwOn * (rd ? 1 : (Math.floor(t / 420) % 2 ? 1 : .55)));
        var pl = sm(.88, .91, p); play.style.transform = 'rotate(-6deg) scale(' + lr(2.1, 1, eo(sm(.88, .92, p))).toFixed(3) + ')'; op(play, pl);
        tr1.style.transform = 'translate3d(0,' + ((((p * 5 + t * .0003) % 1) * 1.3 - .15) * c.h).toFixed(1) + 'px,0)'; tr2.style.transform = 'translate3d(0,' + ((((p * 3.1 + .4 + t * .0002) % 1) * 1.3 - .15) * c.h).toFixed(1) + 'px,0)';
        op(tr1, di * .55); op(tr2, di * .4); op(scan, .5 + di * .2);
        var wi = sm(.84, .96, p); word.style.transform = 'translate(-50%,-50%) scale(' + lr(1.4, 1, eo(wi)).toFixed(3) + ')'; op(word, sm(.84, .92, p)); op(cap, sm(.93, 1, p));
        var lockF = p < .85 ? 0 : p < .858 ? .7 : Math.max(0, .7 - (p - .858) / .03 * .7); op(flash, lockF * .5);
        var sk = shakeAt(t, rd ? 0 : di * 2.2 + (p > .85 && p < .9 ? (1 - (p - .85) / .05) * 8 : 0)); tx(cam, sk[0], sk[1]);
      },
      resize: function () { size(); }
    };
  } };
})();
