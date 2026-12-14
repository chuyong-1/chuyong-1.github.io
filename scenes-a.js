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

  /* ============ 3. HANGAR — containment bays (living specimens) ============ */
  function tri(x) { var m = ((x % 2) + 2) % 2; return m < 1 ? m : 2 - m; }
  function ease3(t) { return t * t * (3 - 2 * t); }
  function pxs(rows, c, x, y, map) { var s = ''; for (var j = 0; j < rows.length; j++) { var r = rows[j]; for (var i = 0; i < r.length; i++) { var ch = r[i]; if (ch === '.') continue; s += '<rect x="' + (x + i * c) + '" y="' + (y + j * c) + '" width="' + c + '" height="' + c + '" class="' + (map[ch] || 'fb') + '"/>'; } } return s; }
  /* episode envelope: a burst of agitation every few seconds */
  function ep(t, seed) { var per = 4300 + seed * 700, e = ((t + seed * 1913) % per) / 1100; return e < 1 ? Math.sin(e * Math.PI) : 0; }
  /* irregular blink 0..1 (1 = fully closed) */
  function blink(t, seed, per, dur) { var o = t + seed * 977, k = Math.floor(o / per), st = hs(k + seed) * (per - dur * 2), ph = ((o % per) - st) / dur; return ph > 0 && ph < 1 ? Math.sin(ph * Math.PI) : 0; }
  function tw(t, seed, rate, ms) { return hs(Math.floor(t / ms) + seed * 13.7) > 1 - rate ? 1 : 0; }
  var PF = { W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], A: ['.###.', '#...#', '#####', '#...#', '#...#'], R: ['####.', '#...#', '####.', '#.#..', '#..##'], N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'], I: ['#####', '..#..', '..#..', '..#..', '#####'], G: ['.####', '#....', '#.###', '#...#', '.###.'] };
  var SIGN = ['.......#.......', '......#a#......', '......#a#......', '.....#aaa#.....', '.....#a!a#.....', '....#aa!aa#....', '....#aa!aa#....', '...#aaa!aaa#...', '...#aaaaaaa#...', '..#aaaa!aaaa#..', '..#aaaaaaaaa#..', '.#aaaaaaaaaaa#.', '###############'];
  var CAT = ['#..........#', '##........##', '############', '#iii####iii#', '#iii####iii#', '#iii####iii#', '#####ss#####', '############', '.##########.', '..########..', '..#.#..#.#..'];
  CAT[3] = '#iii####iii#'; CAT[0] = '#..........#';

  function bPip(win) {
    var h = el('div', 'vis', null, win), s = '<svg viewBox="0 0 400 280" shape-rendering="crispEdges"><g class="wt">';
    'WARNING'.split('').forEach(function (ch, k) { s += pxs(PF[ch], 5, 96 + k * 30, 14, { '#': 'fa' }); });
    s += '</g>' + pxs(SIGN, 8, 34, 64, { '#': 'fs', a: 'fa', '!': 'fi' });
    s += '<rect x="214" y="58" width="166" height="142" class="gl2"/><g class="cat">';
    CAT.forEach(function (r, j) { s += '<g class="row">' + pxs([r], 10, 244, 72 + j * 10, { '#': 'fb', i: 'fi', s: 'fs' }) + '</g>'; });
    s += '<rect class="pl fs" x="254" y="102" width="20" height="20"/><rect class="pr fs" x="324" y="102" width="20" height="20"/></g><rect x="214" y="200" width="166" height="4" class="fb"/>';
    for (var i = 0; i < 34; i++) s += '<rect x="' + (i * 12) + '" y="236" width="12" height="10" class="' + (i % 2 ? 'fi' : 'fs') + '"/>';
    for (i = 0; i < 12; i++) s += '<rect class="cor" x="0" y="0" width="8" height="8"/>';
    s += '<text x="34" y="190" class="tx">UNKNOWN SIGN: 8-BIT</text><text x="214" y="218" class="tx">PIP-0417 · 8-BIT LIFEFORM</text></svg>'; h.innerHTML = s;
    var rows = h.querySelectorAll('.cat .row'), cor = h.querySelectorAll('.cor'), wt = h.querySelector('.wt'), cat = h.querySelector('.cat'), pl = h.querySelector('.pl'), pr = h.querySelector('.pr');
    return { update: function (u, t, rd, I) {
      var step = Math.floor(t / 90), gl = !rd && (hs(step * 1.3) > .74 - I.agit * .4 - I.epi * .2 || (u > .42 && u < .47) || I.lunge > .15), by = rd ? 0 : Math.round(Math.sin(t / 380) * 1) * 4;
      var sc = 1 + .12 * I.lunge;
      cat.setAttribute('transform', 'translate(300 ' + (128 + by - 6 * I.lunge) + ') scale(' + sc.toFixed(3) + ') translate(-300 -128)');
      var ear = !rd && tw(t, 2, .08, 110) ? -10 : 0;
      for (var j = 0; j < rows.length; j++) rows[j].setAttribute('transform', 'translate(' + (gl && hs(step * 2 + j) > .45 ? ((hs(step + j * 7.3) - .5) * 44).toFixed(0) : 0) + ',' + (j < 2 ? ear : 0) + ')');
      for (var k = 0; k < cor.length; k++) { var on = gl && hs(step * 9 + k) > .3; cor[k].style.opacity = on ? '1' : '0'; if (on) { cor[k].setAttribute('x', Math.round(hs(step * 3 + k) * 49) * 8); cor[k].setAttribute('y', Math.round(hs(step * 5 + k) * 34) * 8); cor[k].setAttribute('width', 8 + Math.floor(hs(k + step) * 3) * 8); cor[k].setAttribute('class', 'cor ' + (k % 3 === 0 ? 'fs' : k % 3 === 1 ? 'fb' : 'fa')); } }
      var wide = I.lunge > .05, ox = I.cx > 300 ? 10 : 0, oy = I.cy > 128 ? 10 : 0, bl = blink(t, 4, 3600, 220) > .5 && !rd;
      var ps = wide ? 30 : 20, px0 = wide ? 0 : ox, py0 = wide ? 0 : oy;
      pl.setAttribute('x', 254 + px0); pl.setAttribute('y', 102 + py0 + (bl ? 10 : 0)); pl.setAttribute('width', ps); pl.setAttribute('height', bl ? 10 : ps);
      pr.setAttribute('x', 324 + px0); pr.setAttribute('y', 102 + py0 + (bl ? 10 : 0)); pr.setAttribute('width', ps); pr.setAttribute('height', bl ? 10 : ps);
      wt.style.opacity = (rd || Math.floor(t / 420) % 2 === 0) ? '1' : '.25';
      I.jit = gl ? 6 : 0;
    } };
  }

  var WH = ['…i heard that.', 'still listening.', "say 'hey jarvis'"];
  function bJarvis(win) {
    var h = el('div', 'vis', null, win), s = '<svg viewBox="0 0 400 280"><defs><clipPath id="sa-jc"><circle cx="200" cy="124" r="80"/></clipPath></defs><circle class="pr" cx="200" cy="124" r="90"/><circle class="ln" cx="200" cy="124" r="82"/><circle class="tk" cx="200" cy="124" r="100"/><g clip-path="url(#sa-jc)"><g class="grg">';
    for (var i = 0; i < 19; i++) s += '<line class="gr" x1="100" x2="300" y1="' + (48 + i * 8) + '" y2="' + (48 + i * 8) + '"/>';
    s += '</g><g class="gz"><polyline class="wv" points=""/><circle class="pp" cx="200" cy="124" r="6"/></g><rect class="lid" x="100" y="40" width="200" height="0"/><line class="lidl" x1="100" x2="300" y1="40" y2="40"/></g>';
    [70, 330].forEach(function (cx) { s += '<path class="ln" d="M' + (cx - 46) + ' 236 A46 46 0 0 1 ' + (cx + 46) + ' 236"/>'; for (var a = -60; a <= 60; a += 20) { var r = a * Math.PI / 180; s += '<line class="ln" x1="' + (cx + Math.sin(r) * 40).toFixed(1) + '" y1="' + (236 - Math.cos(r) * 40).toFixed(1) + '" x2="' + (cx + Math.sin(r) * 50).toFixed(1) + '" y2="' + (236 - Math.cos(r) * 50).toFixed(1) + '"/>'; } s += '<line class="nd" x1="' + cx + '" y1="236" x2="' + cx + '" y2="196"/><text class="tx" x="' + cx + '" y="256" text-anchor="middle">VU ' + (cx < 200 ? 'L' : 'R') + '</text>'; });
    s += '<text class="tk2" x="200" y="246" text-anchor="middle">34 TOK/S</text><text class="tx sg wh" x="200" y="268" text-anchor="middle"></text><text class="tx" x="14" y="24">● REC · MIC OPEN</text><text class="tx sg" x="386" y="24" text-anchor="end">NETWORK: NONE</text></svg>'; h.innerHTML = s;
    var wv = h.querySelector('.wv'), pr = h.querySelector('.pr'), nd = h.querySelectorAll('.nd'), tk = h.querySelector('.tk2'), gr = h.querySelectorAll('.gr'), gz = h.querySelector('.gz'), grg = h.querySelector('.grg'), pp = h.querySelector('.pp'), lid = h.querySelector('.lid'), lidl = h.querySelector('.lidl'), wh = h.querySelector('.wh'), g = [0, 0], whT = '';
    return { update: function (u, t, rd, I) {
      var T = rd ? u * 40 : t * .01 + u * 30, pts = '', pulse = .5 + .5 * Math.sin(T * .35) + I.lunge * .6, A = 6 + 36 * (.35 + .65 * pulse) * (.5 + .5 * Math.sin(T * .13 + 1)) + I.speed * 30 + I.agit * 10;
      for (var i = 0; i <= 56; i++) { var x = 120 + i * 160 / 56, e = Math.sin(Math.PI * i / 56); pts += x.toFixed(1) + ',' + (124 + Math.sin(i * .62 + T) * A * e * (.6 + .4 * Math.sin(i * 1.7 - T * 1.3))).toFixed(1) + ' '; }
      wv.setAttribute('points', pts); pr.setAttribute('r', (88 + pulse * 10).toFixed(1)); pr.style.opacity = (.7 - pulse * .4).toFixed(2);
      var tgx = cl((I.cx - 200) * .12, -16, 16), tgy = cl((I.cy - 124) * .1, -12, 12);
      if (Math.abs(tgx - g[0]) + Math.abs(tgy - g[1]) > 7) { g[0] = tgx; g[1] = tgy; } else { g[0] += (tgx - g[0]) * .06; g[1] += (tgy - g[1]) * .06; }
      var jx = rd ? 0 : (hs(Math.floor(t / 70)) - .5) * I.agit * 3;
      gz.setAttribute('transform', 'translate(' + (g[0] + jx).toFixed(1) + ' ' + g[1].toFixed(1) + ')'); grg.setAttribute('transform', 'translate(' + (g[0] * .4).toFixed(1) + ' ' + (g[1] * .4).toFixed(1) + ')');
      var bl = rd ? 0 : Math.max(blink(t, 1, 3300, 240), blink(t, 7, 9000, 160));
      var lh = 165 * bl; lid.setAttribute('height', lh.toFixed(1)); lidl.setAttribute('y1', (40 + lh).toFixed(1)); lidl.setAttribute('y2', (40 + lh).toFixed(1)); lidl.style.opacity = bl > .02 ? '1' : '0';
      for (i = 0; i < 2; i++) nd[i].setAttribute('transform', 'rotate(' + (-50 + 100 * cl(.5 + .5 * Math.sin(T * .5 + i * 2) * (.6 + .4 * Math.sin(T * 1.3)) + I.speed * .4, 0, 1)).toFixed(1) + ' ' + (i ? 330 : 70) + ' 236)');
      for (i = 0; i < gr.length; i++) gr[i].style.opacity = (.12 + .5 * Math.max(0, Math.sin(i * .5 - T * .6))).toFixed(2);
      tk.textContent = (33 + Math.floor(hs(Math.floor(t / 350)) * 3) + Math.round(I.agit * 8)) + ' TOK/S';
      var tx_ = '';
      if (I.lunge > .05) tx_ = WH[0]; else if (!rd) { var k = Math.floor(t / 6500), ph = t % 6500; if (hs(k) > .1 && ph < 4800) { var m = WH[k % 3]; tx_ = m.slice(0, Math.min(m.length, Math.floor(ph / 70))); } }
      if (tx_ !== whT) { whT = tx_; wh.textContent = tx_; }
    } };
  }

  function bGrowth(win) {
    var h = el('div', 'vis', null, win), s = '<svg viewBox="0 0 400 280"><line class="ln" x1="60" x2="340" y1="44" y2="44"/><line class="ln" x1="60" x2="340" y1="226" y2="226"/>';
    for (var i = 0; i < 11; i++) s += '<path class="bar" d="M' + (70 + i * 26) + ' 44V226"/>';
    for (i = 0; i < 6; i++) s += '<g class="coin"><circle r="13" class="co"/><path class="rs" d="M-5 -6H5M-5 -2H5M-4 -6C4 -6 4 2 -4 2H-5L3 8"/></g>';
    s += '<g class="zap">';
    for (i = 0; i < 7; i++) s += '<line class="zl" x1="200" y1="236" x2="200" y2="236"/>';
    s += '</g><rect x="178" y="236" width="44" height="30" class="lkb"/><path class="ln" d="M187 236V228A13 13 0 0 1 213 228V236"/><text class="tx" x="200" y="256" text-anchor="middle" style="fill:var(--ink)">GATE</text><text class="tk2" x="60" y="26" style="font-size:12px">ASKING: -40%</text><text class="tx" x="340" y="26" text-anchor="end">VAULT 03 · SEALED</text><text class="tk2 dn" x="250" y="250" style="fill:var(--signal);font-size:12px"></text></svg>'; h.innerHTML = s;
    var coins = h.querySelectorAll('.coin'), bars = h.querySelectorAll('.bar'), msg = h.querySelector('.tk2'), zl = h.querySelectorAll('.zl'), dn = h.querySelector('.dn'), zap = h.querySelector('.zap');
    var vx = [.31, .43, .52, .27, .6, .38], vy = [.47, .33, .41, .58, .29, .5], px = [0, .7, 1.3, .4, 1.8, 1.1], X = [], Y = [], init = false, cxs = [], HG = ['-40%?', '-35%?', '-30%?', '-25%?', '-20%??'];
    return { update: function (u, t, rd, I) {
      var Tm = (rd ? 0 : t / 1000) + u * 5, i, dt = Math.min(I.dt || 16, 50), live = !rd && I.has;
      var cyc = rd ? 0 : (t / 1000) % 9, esc = cyc > 5 && cyc < 7.1;
      for (i = 0; i < 6; i++) {
        var rx = 83 + tri(Tm * vx[i] + px[i]) * 234, ry = 64 + tri(Tm * vy[i] + px[i] * 1.7) * 142, tx2 = rx, ty2 = ry;
        if (live) { var bi = cl(Math.round((I.cx - 70) / 26), 0, 10); tx2 = 70 + bi * 26 + (i % 2 ? 10 : -10); ty2 = cl(I.cy, 64, 208) + (i - 2.5) * 13; }
        if (I.lunge > .05) { tx2 = cl(I.cx, 80, 320) + (i - 2.5) * 6; ty2 = cl(I.cy, 64, 208); }
        if (!init) { X[i] = rx; Y[i] = ry; }
        var k = 1 - Math.exp(-dt / (rd ? 1 : 260 + i * 70)); X[i] += (tx2 - X[i]) * k; Y[i] += (ty2 - Y[i]) * k;
        var rat = rd ? 0 : (I.agit + I.lunge) * 3, x = X[i] + (hs(Math.floor(t / 60) + i) - .5) * rat, y = Y[i] + (hs(Math.floor(t / 60) + i * 3 + 7) - .5) * rat;
        if (i === 0 && esc) { var q = sm(5, 5.9, cyc), qq = cyc > 6.45 ? 1 - sm(6.45, 7.1, cyc) : 1; x = lr(x, 200, q); y = lr(y, 233, q * qq) + (cyc > 6 && cyc < 6.45 ? (hs(Math.floor(t / 40)) - .5) * 6 : 0); if (cyc > 6.45) { x = lr(200, X[0], 1 - qq); } }
        coins[i].setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (tri(Tm * .2 + i) * 40 - 20).toFixed(0) + ')'); cxs[i] = x; cxs[i + 6] = y;
      }
      init = true;
      for (i = 0; i < 11; i++) {
        var bx = 70 + i * 26, m = 0, off = 0;
        for (var kk = 0; kk < 6; kk++) { var dx = cxs[kk] - bx, ad = Math.abs(dx); if (ad < 22) { var f = 1 - ad / 22; m = Math.max(m, f); off += (dx > 0 ? -1 : 1) * f * (4 + I.agit * 5) * (cl(cxs[kk + 6], 44, 226) > 80 ? 1 : .6); } }
        off += rd ? 0 : Math.sin(t * .04 + i * 1.3) * (I.agit + I.lunge) * 3;
        bars[i].setAttribute('d', 'M' + bx + ' 44Q' + (bx + off * 2).toFixed(1) + ' 135 ' + bx + ' 226'); bars[i].style.opacity = (.35 + .65 * m).toFixed(2); bars[i].style.strokeWidth = (1.5 + 3 * m).toFixed(1);
      }
      var zp = esc && cyc > 6 && cyc < 6.5, i2;
      for (i2 = 0; i2 < 7; i2++) { if (zp) { var an = -Math.PI * (i2 / 6), l = 14 + hs(Math.floor(t / 45) + i2) * 22; zl[i2].setAttribute('x2', (200 + Math.cos(an) * l).toFixed(1)); zl[i2].setAttribute('y2', (236 + Math.sin(an) * l).toFixed(1)); zl[i2].style.opacity = '1'; } else zl[i2].style.opacity = '0'; }
      dn.textContent = zp || I.lunge > .2 ? 'DENIED' : '';
      var hg = Math.floor(((rd ? 0 : t) / 900)) % 6;
      msg.textContent = zp ? 'GATE: DENIED' : hg < 5 ? 'ASKING: ' + HG[hg] : 'GATE: DENIED'; msg.style.fill = (hg < 5 && !zp) ? 'var(--bone)' : 'var(--signal)';
    } };
  }

  function bNerve(win) {
    var h = el('div', 'vis', null, win), NM = ['IRIS', 'CELL', 'CORTEX', 'STROMA', 'SLACK'], P = [], s = '<svg viewBox="0 0 400 280">';
    for (var i = 0; i < 5; i++) { var a = (-90 + i * 72) * Math.PI / 180; P.push([200 + Math.cos(a) * 140, 128 + Math.sin(a) * 84]); }
    for (i = 0; i < 5; i++) s += '<line class="dl" x1="' + P[i][0].toFixed(1) + '" y1="' + P[i][1].toFixed(1) + '" x2="' + P[(i + 1) % 5][0].toFixed(1) + '" y2="' + P[(i + 1) % 5][1].toFixed(1) + '"/><path class="wr" d=""/>';
    s += '<circle class="hb" cx="200" cy="128" r="26"/><circle class="cn" cx="200" cy="128" r="26"/><text class="tk2" x="200" y="132" text-anchor="middle" style="font-size:11px">NERVE</text><text class="tx bp" x="200" y="172" text-anchor="middle">72 BPM</text>';
    for (i = 0; i < 5; i++) s += '<circle class="nn" cx="' + P[i][0].toFixed(1) + '" cy="' + P[i][1].toFixed(1) + '" r="15"/><text class="tx" x="' + P[i][0].toFixed(1) + '" y="' + (P[i][1] + 28).toFixed(1) + '" text-anchor="middle">' + NM[i] + '</text><path class="sp" d=""/><circle class="pl" r="3.5"/><circle class="fp" r="6"/>';
    s += '<polyline class="ecg" points=""/><text class="tx" x="14" y="24">EVENT BUS · LIVE</text><text class="tx sg" x="386" y="24" text-anchor="end">5 / 5 AGENTS WIRED</text></svg>'; h.innerHTML = s;
    var hb = h.querySelector('.hb'), cn = h.querySelector('.cn'), pl = h.querySelectorAll('.pl'), fp = h.querySelectorAll('.fp'), sp = h.querySelectorAll('.sp'), ecg = h.querySelector('.ecg'), wr = h.querySelectorAll('.wr'), nn = h.querySelectorAll('.nn'), bp = h.querySelector('.bp'), ph = 0, lastBp = 0, CT = [];
    return { update: function (u, t, rd, I) {
      var dt = Math.min(I.dt || 16, 50), bpm = 58 + cl(Math.abs(I.vel || 0) / 22, 0, 90) + I.agit * 25 + I.lunge * 40; if (rd) bpm = 60; ph += dt * bpm / 60000;
      var f = ph % 1, thump = Math.exp(-f * 9) + .6 * Math.exp(-Math.abs(f - .22) * 14), T = (rd ? 0 : t / 1000) + u * 4;
      hb.setAttribute('r', (26 + f * 30).toFixed(1)); hb.style.opacity = (1 - f).toFixed(2); cn.setAttribute('r', (26 + 3.5 * thump).toFixed(1));
      var b2 = Math.round(bpm); if (b2 !== lastBp) { lastBp = b2; bp.textContent = b2 + ' BPM'; }
      var amp = 5 + I.agit * 12 + I.lunge * 14;
      for (var i = 0; i < 5; i++) {
        var dx = P[i][0] - 200, dy = P[i][1] - 128, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, mx = 200 + dx / 2, my = 128 + dy / 2, und = rd ? 0 : amp * Math.sin(T * 3 + i * 1.7) + 3 * Math.sin(T * 7.3 + i);
        var cx = mx + nx * und, cy = my + ny * und, dxc = I.cx - mx, dyc = I.cy - my, dc = Math.hypot(dxc, dyc);
        if (dc < 130 && !rd) { var pu = (1 - dc / 130) * .55; cx += dxc * pu; cy += dyc * pu; }
        CT[i] = [cx, cy];
        wr[i].setAttribute('d', 'M200 128Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + P[i][0].toFixed(1) + ' ' + P[i][1].toFixed(1));
        var q = ((T * 1.1 + i * .21) % 1), q2 = i % 2 ? 1 - q : q, m = 1 - q2;
        pl[i].setAttribute('cx', (m * m * 200 + 2 * m * q2 * cx + q2 * q2 * P[i][0]).toFixed(1)); pl[i].setAttribute('cy', (m * m * 128 + 2 * m * q2 * cy + q2 * q2 * P[i][1]).toFixed(1));
        /* stateless synapse fires */
        var fl = -1, k0 = Math.floor(t / 700);
        if (!rd) for (var kk = k0; kk >= k0 - 1; kk--) if (hs(kk * 1.7) > .38 && Math.floor(hs(kk * 3.1 + 9) * 5) === i) fl = t - kk * 700;
        if (I.lunge > .05) fl = Math.max(fl, 420 + (1 - I.lunge) * 300);
        var nx2 = P[i][0], ny2 = P[i][1], r = 15, st2 = '', dd = '';
        if (fl >= 0 && fl < 400) { var qq = fl / 400, mm = 1 - qq; fp[i].setAttribute('cx', (mm * mm * 200 + 2 * mm * qq * cx + qq * qq * P[i][0]).toFixed(1)); fp[i].setAttribute('cy', (mm * mm * 128 + 2 * mm * qq * cy + qq * qq * P[i][1]).toFixed(1)); fp[i].style.opacity = '1'; } else fp[i].style.opacity = '0';
        if (fl >= 400 && fl < 800) { var fa = 1 - (fl - 400) / 400; nx2 += (hs(Math.floor(t / 40) + i) - .5) * 9 * fa; ny2 += (hs(Math.floor(t / 40) + i + 5) - .5) * 9 * fa; r = 15 + 4 * fa; st2 = 'var(--signal)'; for (var k3 = 0; k3 < 4; k3++) { var an = hs(Math.floor(t / 50) + i + k3) * 6.28, l = 8 + fa * 16; dd += 'M' + (nx2 + Math.cos(an) * 18).toFixed(1) + ' ' + (ny2 + Math.sin(an) * 18).toFixed(1) + 'L' + (nx2 + Math.cos(an) * (18 + l)).toFixed(1) + ' ' + (ny2 + Math.sin(an) * (18 + l)).toFixed(1); } }
        nn[i].setAttribute('cx', nx2.toFixed(1)); nn[i].setAttribute('cy', ny2.toFixed(1)); nn[i].setAttribute('r', r.toFixed(1)); nn[i].style.stroke = st2; sp[i].setAttribute('d', dd);
      }
      var pts = ''; for (i = 0; i <= 64; i++) { var x = 40 + i * 5, p2 = (((x * .012 - ph * 1.1) % 1) + 1) % 1; pts += x + ',' + (262 - (p2 < .04 ? p2 / .04 * 22 : p2 < .08 ? (1 - (p2 - .04) / .04 * 1.6) * 22 : p2 < .12 ? -6 * (1 - (p2 - .08) / .04) : 0)).toFixed(1) + ' '; }
      ecg.setAttribute('points', pts);
    } };
  }

  function bVerity(win) {
    var h = el('div', 'vis', null, win), s = '<svg viewBox="0 0 400 280"><defs><clipPath id="sa-vc"><circle cx="200" cy="128" r="92"/></clipPath></defs><line class="dl vx" x1="0" x2="400" y1="0" y2="0"/><line class="dl vy" x1="0" x2="0" y1="0" y2="280"/><g class="iris"><circle class="ln" cx="200" cy="128" r="92"/><circle class="ln" cx="200" cy="128" r="70"/>';
    for (var i = 0; i < 32; i++) s += '<line class="gr fb2" x1="200" y1="128" x2="200" y2="128"/>';
    s += '</g><circle class="pup" cx="200" cy="128" r="24"/><circle class="gl3" cx="192" cy="120" r="5"/><g clip-path="url(#sa-vc)"><rect class="lidv" x="100" y="30" width="200" height="0"/></g><rect class="sw" x="20" y="0" width="360" height="3"/><g class="ret"><path class="rt" d="M-34 -18V-34H-18M18 -34H34V-18M34 18V34H18M-18 34H-34V18"/><text class="tx sg" x="0" y="50" text-anchor="middle">YOU</text></g>';
    s += '<text class="tx" x="14" y="24">TEXT  0.97</text><text class="tx" x="14" y="38">IMAGE 0.91</text><text class="tx" x="14" y="52">FACE  0.99</text><text class="tk2 mt" x="200" y="266" text-anchor="middle" style="fill:var(--signal);font-size:11px"></text></svg>'; h.innerHTML = s;
    var ir = h.querySelector('.iris'), fib = h.querySelectorAll('.fb2'), pup = h.querySelector('.pup'), gl = h.querySelector('.gl3'), sw = h.querySelector('.sw'), ret = h.querySelector('.ret'), vx = h.querySelector('.vx'), vy = h.querySelector('.vy'), mt = h.querySelector('.mt'), lv = h.querySelector('.lidv'), pr = 24, g = [0, 0], mtT = '';
    return { update: function (u, t, rd, I) {
      var dt = Math.min(I.dt || 16, 50), T = (rd ? 0 : t / 1000) + u * 6, tx_ = I.cx, ty = I.cy;
      var dx = cl(tx_ - 200, -200, 200), dy = cl(ty - 128, -128, 128), tgx = dx * .12, tgy = dy * .12;
      if (Math.abs(tgx - g[0]) + Math.abs(tgy - g[1]) > 4) { g[0] = tgx; g[1] = tgy; } else { g[0] += (tgx - g[0]) * .1 + (rd ? 0 : (hs(Math.floor(t / 130)) - .5) * .6); g[1] += (tgy - g[1]) * .1; }
      var tgtR = 22 + 13 * cl(I.still / 1.6, 0, 1) - 10 * I.speed - 9 * I.lunge; pr += (tgtR - pr) * (1 - Math.exp(-dt / 140));
      pup.setAttribute('cx', (200 + g[0]).toFixed(1)); pup.setAttribute('cy', (128 + g[1]).toFixed(1)); pup.setAttribute('r', pr.toFixed(1)); gl.setAttribute('cx', (192 + g[0]).toFixed(1)); gl.setAttribute('cy', (120 + g[1]).toFixed(1));
      var st = Math.floor(t / 80), tw2 = I.agit * 4 + 1.2;
      for (var i = 0; i < 32; i++) { var a = i * Math.PI / 16 + (rd ? 0 : (hs(st + i * 3.3) - .5) * .05 * tw2), r0 = pr + 4, r1 = 70 + (rd ? 0 : (hs(st * .5 + i) - .5) * 5 * tw2) - (tw(t, i, .03, 140) ? 8 : 0); fib[i].setAttribute('x1', (200 + g[0] + Math.cos(a) * r0).toFixed(1)); fib[i].setAttribute('y1', (128 + g[1] + Math.sin(a) * r0).toFixed(1)); fib[i].setAttribute('x2', (200 + Math.cos(a) * r1).toFixed(1)); fib[i].setAttribute('y2', (128 + Math.sin(a) * r1).toFixed(1)); }
      ir.setAttribute('transform', 'translate(' + (dx * .03).toFixed(1) + ' ' + (dy * .03).toFixed(1) + ')');
      var bl = rd ? 0 : Math.max(blink(t, 3, 4200, 280), blink(t, 9, 11000, 200)); lv.setAttribute('height', (200 * bl).toFixed(1));
      ret.setAttribute('transform', 'translate(' + tx_.toFixed(1) + ' ' + ty.toFixed(1) + ') scale(' + (1 - .25 * I.lunge + .1 * Math.sin(T * 5)).toFixed(3) + ')'); vx.setAttribute('y1', ty.toFixed(1)); vx.setAttribute('y2', ty.toFixed(1)); vy.setAttribute('x1', tx_.toFixed(1)); vy.setAttribute('x2', tx_.toFixed(1));
      sw.setAttribute('y', (8 + 262 * ((T * .45) % 1)).toFixed(1));
      var lp = Math.round(cl(12 + hs(Math.floor(t / 800)) * 18 + I.agit * 45 + I.lunge * 30, 1, 99)), m = 'SUBJECT: YOU · LIE PROBABILITY ' + lp + '%'; if (u > .45 && (rd || Math.floor(t / 600) % 4)) { /* keep */ } if (m !== mtT) { mtT = m; mt.textContent = m; }
    } };
  }

  function bHiring(win) {
    var h = el('div', 'vis', null, win), cv = mkCanvas(h, 'sa-cv2');
    var st = el('div', 'sa-g2-stamp', 'RANKED IN 7.4 S', h), tm = el('div', 'sa-g2-tm', 'T+ 0.0 S · 1,000 CANDIDATES', h);
    var N = 1000, S = rng(5), sc = [], ord = [], rank = [], i;
    for (i = 0; i < N; i++) { sc.push(S()); ord.push(i); }
    ord.sort(function (a, b) { return sc[b] - sc[a]; }); for (i = 0; i < N; i++) rank[ord[i]] = i;
    var rpo = []; for (i = 0; i < N; i++) rpo.push(i); for (i = N - 1; i > 0; i--) { var j = Math.floor(S() * (i + 1)), tt = rpo[i]; rpo[i] = rpo[j]; rpo[j] = tt; }
    var cols = 40, rows = 25, cw = 8, ox = 0, oy = 0, cB = cs('--bone'), cS = cs('--signal'), cD = cs('--faint'), cI = cs('--ink-2'), PXa = new Float32Array(N), PYa = new Float32Array(N), tmT = '';
    function size() { cv.size(win); var m = 14, w = cv.w - m * 2, hh = cv.h - m * 2 - 14; cols = Math.max(10, Math.round(Math.sqrt(N * w / Math.max(hh, 1)))); rows = Math.ceil(N / cols); cw = Math.min(w / cols, hh / rows); ox = (cv.w - cw * cols) / 2; oy = (cv.h - cw * rows) / 2 + 8; }
    return { resize: size, update: function (u, t, rd, I) {
      var x = cv.x, d = cv.d; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, cv.w, cv.h);
      var P = sm(.08, .42, u), g = Math.max(1, cw - 1.5), mx = I.ox + I.cx * I.sc, my = I.oy + I.cy * I.sc - 0, R = cw * 7 + I.lunge * cw * 8, gy = oy + (((t * .00016) + u) % 1) * cw * rows, step = Math.floor(t / 70), jt = rd ? 0 : (I.agit + I.lunge) * 2.2;
      var b0 = [], b1 = [], b2 = [], b3 = [], k;
      for (k = 0; k < N; k++) {
        var q = ease3(cl((P - (1 - rank[k] / N) * .45) / .55, 0, 1)), a = rpo[k], bp = rank[k], X = ox + lr(a % cols, bp % cols, q) * cw, Y = oy + lr(Math.floor(a / cols), Math.floor(bp / cols), q) * cw;
        if (jt > .05) { X += (hs(step * .7 + k) - .5) * jt; Y += (hs(step * .9 + k * 1.3) - .5) * jt; }
        var lit = false;
        if (!rd) { var ddx = X - mx, ddy = Y - my, dd2 = ddx * ddx + ddy * ddy; if (dd2 < R * R) { var dist = Math.sqrt(dd2), fo = 1 - dist / R; Y -= fo * (cw * .9) + Math.sin(dist * .12 - t * .012) * fo * cw * .5; lit = true; } if (Math.abs(Y - gy) < cw * 1.6) lit = true; }
        PXa[k] = X; PYa[k] = Y;
        var r = bp, cat = lit ? 3 : (P < .5 ? 1 : (r < 12 ? 0 : r < 140 ? 1 : 2)), arr = cat === 0 ? b0 : cat === 1 ? b1 : cat === 2 ? b2 : b3; arr.push(X, Y);
      }
      x.globalAlpha = .5; x.fillStyle = cB; for (k = 0; k < b1.length; k += 2) x.fillRect(b1[k], b1[k + 1], g, g);
      x.globalAlpha = lr(.5, .14, sm(.3, .5, u)); x.fillStyle = P < .5 ? cB : cD; for (k = 0; k < b2.length; k += 2) x.fillRect(b2[k], b2[k + 1], g, g);
      x.globalAlpha = 1; x.fillStyle = cS; for (k = 0; k < b0.length; k += 2) x.fillRect(b0[k], b0[k + 1], g, g);
      x.fillStyle = cB; for (k = 0; k < b3.length; k += 2) x.fillRect(b3[k] - .5, b3[k + 1] - .5, g + 1, g + 1);
      /* rejections: tiles flash red, then fall away */
      if (!rd && P > .6) for (var kk = Math.floor(t / 450), n = 0; n < 3; n++, kk--) {
        var age = t - kk * 450, ix = Math.floor(hs(kk * 2.3) * N); if (age > 900 || rank[ix] < 20) continue;
        var f = age / 900, X2 = PXa[ix], Y2 = PYa[ix];
        x.globalAlpha = 1; x.fillStyle = cI; x.fillRect(X2 - .5, Y2 - .5, g + 1, g + 1);
        x.globalAlpha = 1 - f; x.fillStyle = age < 260 ? cS : cB; x.fillRect(X2 + (hs(kk) - .5) * f * 8, Y2 + f * f * cw * 7, g, g);
        if (age < 140) { x.globalAlpha = 1 - age / 140; x.strokeStyle = cS; x.lineWidth = 1; x.strokeRect(X2 - 3, Y2 - 3, g + 6, g + 6); }
      }
      x.globalAlpha = 1;
      if (u < .42 && u > .08 && !rd) { var sy = oy + ((u * 9) % 1) * cw * rows; x.globalAlpha = .6; x.fillStyle = cS; x.fillRect(ox, sy, cw * cols, 1); x.globalAlpha = 1; }
      var th = rd ? 0 : ((t % 2400) < 180 ? Math.sin((t % 2400) / 180 * Math.PI) : 0) + I.lunge * .8;
      var sp = sm(.46, .52, u); st.style.opacity = sp.toFixed(2); st.style.transform = 'translate(-50%,-50%) rotate(-7deg) scale(' + (lr(2.3, 1, eo(sp)) * (1 + .09 * th)).toFixed(3) + ')';
      var tt2 = 'T+ ' + (7.4 * P).toFixed(1) + ' S · ' + (P > .98 ? '12 SHORTLISTED / 988 REJECTED' : '1,000 CANDIDATES'); if (tt2 !== tmT) { tmT = tt2; tm.textContent = tt2; }
    } };
  }

  var SV = [['SAFE', 'UNSAFE', 'NEVER SAFE', 'SAFE'], ['PAID', 'UNPAID', 'OVERDUE', 'PAID'], ['12 / 03 / 2024', '12 / 03 / 2031', '00 / 00 / 0000', '12 / 03 / 2024'], ['INR 4,500', 'INR 45,000', 'INR 450,000', 'INR 4,500'], ['OPEN', 'BLOCKED', 'WHICH EXIT?', 'OPEN'], ['J. MEHTA', 'YOU', 'YOU (AGAIN)', 'J. MEHTA']];
  function bScribe(win) {
    var h = el('div', 'vis sa-g2-docw', null, win), LB = ['FACILITY STATUS', 'INVOICE #4471', 'DATE', 'AMOUNT', 'EXIT ROUTE', 'SIGNED'];
    var s = '<div class="doc"><div class="dh"><span>DOC-7731 / SCAN 300DPI</span><span class="wm">ORIGINAL</span></div>';
    LB.forEach(function (l, i) { s += '<div class="dl"><i>' + l + '</i><b>' + SV[i][0] + '</b></div>'; });
    s += '<div class="rim"><span>REALITY INTEGRITY</span><u><i></i></u><em>100%</em></div><div class="whp"></div></div><div class="scn"></div>'; h.innerHTML = s;
    var doc = h.querySelector('.doc'), dls = h.querySelectorAll('.dl'), bs = h.querySelectorAll('.dl b'), wm = h.querySelector('.wm'), bar = h.querySelector('.rim u i'), pct = h.querySelector('.rim em'), rim = h.querySelector('.rim'), scn = h.querySelector('.scn'), whp = h.querySelector('.whp'), cache = [], last = [], chT = [], rm = [], rh = [], dl_ = 0, dr_ = 0, whT = '', fl0 = false;
    var TH = [.2, .28, .36, .44, .52, .6], GL = '#%@&?/\\<>=+*';
    function size() { var oT = doc.offsetTop; dl_ = doc.offsetLeft; dr_ = dl_ + doc.offsetWidth; for (var i = 0; i < 6; i++) { rm[i] = oT + dls[i].offsetTop + dls[i].offsetHeight / 2; rh[i] = dls[i].offsetHeight; } }
    return { resize: size, update: function (u, t, rd, I) {
      var ed = 0, step = Math.floor(t / 55), flick = !rd && hs(Math.floor(t / 120) * 1.9 + 3) > .985, wasFlip = flick;
      var pyv = I.ox !== undefined ? I.oy + I.cy * I.sc : -999, pxv = I.ox + I.cx * I.sc, liveC = I.live;
      for (var i = 0; i < 6; i++) {
        var th = TH[i], inf = !rd && liveC && rm[i] !== undefined && Math.abs(pyv - rm[i]) < rh[i] * .75 && pxv > dl_ && pxv < dr_, hot = inf || I.lunge > .3, idx;
        if (u < th) idx = 0; else if (u < .6 && !hot) idx = 1; else idx = 1 + (Math.floor(((rd ? 0 : t) * (hot ? 4 : 1) + i * 1700) / (2600 + i * 330)) % 3);
        if (last[i] !== idx) { last[i] = idx; chT[i] = t; }
        var tgt = SV[i][flick ? 2 : idx], txt = tgt;
        if (!rd && t - chT[i] < 380 && idx !== 0 || (!rd && u > th - .004 && u < th + .035)) { txt = ''; for (var k = 0; k < tgt.length; k++) txt += tgt[k] === ' ' ? ' ' : GL[Math.floor(hs(step + k * 3 + i * 11) * GL.length)]; }
        if (idx !== 0 && idx !== 3) ed++;
        if (cache[i] !== txt) { bs[i].textContent = txt; cache[i] = txt; }
        var cls = (SV[i][idx] !== SV[i][0] ? 'x' : '') + (inf ? ' inf' : ''); if (bs[i].className !== cls) bs[i].className = cls;
      }
      var ig = 100 - 97 * sm(.15, .66, u); if (u > .6 && !rd) ig += 3 + 5 * (.5 + .5 * Math.sin(t / 700)) * 1 - I.lunge * 3; ig = cl(ig, 1, 100);
      pct.textContent = Math.round(ig) + '%'; bar.style.transform = 'scaleX(' + (ig / 100).toFixed(3) + ')'; rim.className = 'rim' + (ig < 40 ? ' lo' : '');
      wm.textContent = u > .64 ? 'NOT REAL' : u > .4 ? 'EDITED' : 'ORIGINAL'; wm.className = 'wm' + (u > .4 ? ' x' : '');
      if (wasFlip !== fl0) { fl0 = wasFlip; doc.classList.toggle('flip', wasFlip); }
      var j = rd ? 0 : (hs(step * 1.9) > .8 ? 1 : 0) * (.4 + ed * .25 + I.agit * 1.5), sh = (ed * .6 + 1);
      var br = rd ? 0 : Math.sin(t / 800) * .012 + I.agit * .012 * Math.sin(t / 70) + I.lunge * .05 * Math.sin(t / 25);
      doc.style.transform = 'translate3d(' + ((hs(step) - .5) * j * 4).toFixed(1) + 'px,0,0) rotate(' + ((hs(step + 3) - .5) * j * .5).toFixed(2) + 'deg) scale(1,' + (1 + br).toFixed(4) + ') skewX(' + (rd ? 0 : Math.sin(t / 1300) * .5 * (1 + I.agit * 2)).toFixed(2) + 'deg)';
      doc.style.textShadow = ed > 0 ? (sh * 1.2).toFixed(1) + 'px 0 rgba(255,79,26,.55), -' + (sh * .8).toFixed(1) + 'px 0 rgba(233,229,218,.25)' : 'none';
      scn.style.transform = 'translate3d(0,' + (rd ? 40 : ((t * .00045) % 1) * 100).toFixed(1) + 'cqh,0)';
      var wt = '', cy2 = Math.floor(t / 9000), ph = t % 9000; if (!rd && u > .5 && hs(cy2 + 4) > .25 && ph < 5200) { var m = 'this was always here.'; wt = m.slice(0, Math.min(m.length, Math.floor(ph / 90))); }
      if (wt !== whT) { whT = wt; whp.textContent = wt; }
    } };
  }

  function bFund(win) {
    var h = el('div', 'vis', null, win), X = [], s = '<svg viewBox="0 0 400 280"><defs><clipPath id="sa-fc"><rect x="100" y="104" width="200" height="104"/></clipPath></defs><line class="ln" x1="10" x2="390" y1="34" y2="34"/>';
    for (var i = 0; i < 7; i++) { X.push(50 + i * 50); s += '<line class="bm" x1="' + X[i] + '" y1="66" x2="200" y2="262"/><g class="cam"><line class="ln" x1="' + X[i] + '" y1="34" x2="' + X[i] + '" y2="44"/><rect class="cb" x="' + (X[i] - 15) + '" y="44" width="30" height="16"/><rect class="zb" x="' + (X[i] - 5) + '" y="62" width="10" height="0"/><circle class="lens" cx="' + X[i] + '" cy="66" r="7"/><circle class="ls" cx="' + X[i] + '" cy="66" r="3"/><circle class="rc" cx="' + (X[i] + 10) + '" cy="50" r="2"/></g>'; }
    s += '<g clip-path="url(#sa-fc)"><g class="feed">';
    var LG = ['#8841 REFUND ▸ FLAGGED', 'WHY: 3 REFUNDS / 9 MIN', '#8842 REFUND ▸ OK', '#8843 REFUND ▸ FLAGGED', 'WHY: CARD SEEN IN 4 CITIES', '#8844 REFUND ▸ OK', '#8845 REFUND ▸ FLAGGED', 'WHY: ITEM NEVER SHIPPED'];
    LG.concat(LG).forEach(function (l, k) { s += '<text class="tx' + (l.indexOf('FLAGGED') > 0 ? ' sg' : '') + '" x="110" y="' + (118 + k * 18) + '">' + l + '</text>'; });
    s += '</g></g><rect class="ln" x="100" y="104" width="200" height="104" style="fill:none"/><g class="you"><circle class="ln" r="8"/><line class="ln" x1="-12" x2="12" y1="0" y2="0"/><line class="ln" x1="0" x2="0" y1="-12" y2="12"/><text class="tx sg" x="14" y="4">YOU</text></g><text class="tx" x="14" y="24">8 CAMERAS · 0 BLIND SPOTS</text><text class="tx sg fg" x="386" y="24" text-anchor="end"></text></svg>'; h.innerHTML = s;
    var cams = h.querySelectorAll('.cam'), ls = h.querySelectorAll('.ls'), bm = h.querySelectorAll('.bm'), rc = h.querySelectorAll('.rc'), feed = h.querySelector('.feed'), you = h.querySelector('.you'), zb = h.querySelectorAll('.zb'), lens = h.querySelectorAll('.lens'), fg = h.querySelector('.fg'), ang = [], off = 0, fgT = '';
    return { update: function (u, t, rd, I) {
      var cv = sm(.22, .52, u), T = rd ? 0 : t / 1000, dt = Math.min(I.dt || 16, 50), zi = Math.floor(hs(Math.floor(t / 4200) * 3) * 7), zph = (t % 4200) / 1300, zen = !rd && zph < 1 ? Math.sin(zph * Math.PI) : 0;
      var tx_ = rd ? 200 : I.cx, ty = rd ? 262 : I.cy;
      for (var i = 0; i < 7; i++) {
        var wand = Math.sin(T * (.7 + i * .13) + i * 2) * 55 + Math.sin(u * 5 + i) * 25, look = Math.atan2(-(tx_ - X[i]), ty - 44) * 180 / Math.PI;
        look = cl(look, -85, 85);
        var want = lr(wand, look, cv), k = 1 - Math.exp(-dt / 1000 * (2.2 + i * .75)); if (ang[i] === undefined) ang[i] = want; ang[i] += (want - ang[i]) * (rd ? 1 : k);
        var a = ang[i] + (rd ? 0 : (hs(Math.floor(t / 60) + i * 5) - .5) * (I.agit * 9 + I.lunge * 14));
        cams[i].setAttribute('transform', 'rotate(' + a.toFixed(1) + ' ' + X[i] + ' 44)');
        bm[i].setAttribute('x2', tx_.toFixed(1)); bm[i].setAttribute('y2', ty.toFixed(1)); bm[i].style.opacity = (cv * (.2 + .25 * Math.sin(T * 6 + i) + I.lunge * .5 + (i === zi ? zen * .6 : 0))).toFixed(2);
        ls[i].style.opacity = (.4 + .6 * cv).toFixed(2); var per = 700 + 137 * i; rc[i].style.opacity = rd ? 1 : (((t + i * 311) % per) < per * .45 ? 1 : .15);
        var z = i === zi ? zen : 0; zb[i].setAttribute('height', (14 * z).toFixed(1)); lens[i].setAttribute('r', (7 + 2.5 * z).toFixed(1));
      }
      you.setAttribute('transform', 'translate(' + tx_.toFixed(1) + ' ' + ty.toFixed(1) + ')');
      off += rd ? 0 : dt * (.008 + I.speed * .07 + I.agit * .02); feed.setAttribute('transform', 'translate(0,' + (-((u * 120 + off) % 144)).toFixed(1) + ')');
      var ft = I.lunge > .1 ? 'ALL CAMERAS: FLAGGED' : (zen > .3 ? 'CAM ' + pad(zi + 1, 2) + ' ZOOM' : ''); if (ft !== fgT) { fgT = ft; fg.textContent = ft; }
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
    var inp = { mx: 0, my: 0, has: false, touch: false, last: -1e9, sp: 0, pt: 0, click: null }, gA = 0;
    var bays = BAYS.map(function (B, k) {
      var bay = el('div', 'sa-g2-bay', null, cam), cell = el('div', 'sa-g2-cell', null, bay);
      var seg = ''; for (var q = 0; q < 6; q++) seg += '<i></i>';
      var idb = el('div', 'sa-g2-id', '<div class="k">SPECIMEN ' + pad(k + 1, 2) + ' <em>/ 08</em></div><div class="nm" style="--n:' + B.n.length + '">' + B.n + '</div><div class="sb">' + B.sub + '</div><div class="cid">CONTAINMENT BAY ' + pad(k + 1, 2) + ' · ID ' + B.id + '</div><div class="thr"><span>THREAT LEVEL</span><div class="seg">' + seg + '</div><b>' + B.cls + '</b></div>', cell);
      var win = el('div', 'sa-g2-win', '<div class="hz"><span>CONTAINMENT CELL ' + pad(k + 1, 2) + '</span></div><i class="c c1"></i><i class="c c2"></i><i class="c c3"></i><i class="c c4"></i><div class="cm"><u></u>CAM ' + pad(k + 1, 2) + ' · LIVE</div><div class="gls"></div>', cell);
      var vis = B.b(win);
      var crk = el('div', 'sa-g2-crk', '<svg viewBox="0 0 100 100" preserveAspectRatio="none">' + '<polyline points=""/>'.repeat(7) + '</svg>', win), pls = crk.querySelectorAll('polyline');
      var stEl = el('div', 'sa-g2-st', '', win);
      var wn = el('div', 'sa-g2-warn', '<span class="tg ' + B.tc + '">' + B.tag + '</span><p>' + B.warn + '</p>', cell);
      return { el: bay, cell: cell, id: idb, win: win, wn: wn, segs: idb.querySelectorAll('.seg i'), v: vis, shown: true, dirty: true, lv: B.lv, rect: null, hit: -1e9, crk: crk, pls: pls, stEl: stEl, stV: 6, stT: '', cop: 0, jx: 0, I: { cx: 200, cy: 140, sc: 1, ox: 0, oy: 0, agit: 0, epi: 0, lunge: 0, speed: 0, still: 3, dt: 16, vel: 0, has: false, live: false, jit: 0 } };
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
    var w = 1, rdm = c0.reduced;
    function onMove(e) { if (e.pointerType === 'touch') { inp.touch = true; return; } var now = performance.now(); if (inp.has) { var dtm = Math.max(8, now - inp.pt); inp.sp += (Math.hypot(e.clientX - inp.mx, e.clientY - inp.my) / dtm * 1000 - inp.sp) * .3; } inp.mx = e.clientX; inp.my = e.clientY; inp.has = true; inp.touch = false; inp.pt = now; inp.last = now; }
    function onDown(e) { inp.click = { x: e.clientX, y: e.clientY, t: performance.now() }; }
    if (!rdm) { window.addEventListener('pointermove', onMove, { passive: true }); window.addEventListener('pointerdown', onDown, { passive: true }); }
    function lay() { w = R.clientWidth || innerWidth; bays.forEach(function (b) { b.dirty = true; b.rect = null; }); }
    lay();
    function genCrack(b, hx, hy, seed) {
      for (var i = 0; i < b.pls.length; i++) {
        var a = i * 51.4 * Math.PI / 180 + hs(seed + i) * .6, len = 18 + hs(seed + i * 3) * 30, p = hx.toFixed(1) + ',' + hy.toFixed(1);
        for (var k = 1; k <= 4; k++) { var aa = a + (hs(seed + i * 7 + k) - .5) * .7, r = len * k / 4; p += ' ' + (hx + Math.cos(aa) * r).toFixed(1) + ',' + (hy + Math.sin(aa) * r).toFixed(1); }
        b.pls[i].setAttribute('points', p);
      }
    }
    return {
      update: function (p, c) {
        var rd = c.reduced, t = rd ? 0 : c.t, dt = c.dt || 16;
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
        /* viewer state */
        inp.sp *= Math.exp(-dt / 320); var spn = cl(inp.sp / 2600, 0, 1), still = inp.has ? cl((c.t - inp.last) / 1000, 0, 6) : 3;
        gA += ((cl(Math.abs(c.vel) / 2200, 0, 1) * .9 + spn * .6) - gA) * (1 - Math.exp(-dt / 450)); if (rd) gA = 0;
        for (i = 0; i < 8; i++) {
          var b = bays[i], d = T - i - .5, ad = Math.abs(d), vis = ad <= .5 && p < .955 && p > .06;
          if (vis !== b.shown) { b.el.style.display = vis ? '' : 'none'; b.shown = vis; if (!vis) b.rect = null; }
          if (!vis) continue;
          var s = cl((ad - .25) / .25, 0, 1), sg = d < 0 ? 1 : -1, x = sg * w * 1.05 * s * s, rot = -sg * s * 16, sc = 1 - .2 * s, u = d + .5, I = b.I;
          if (b.dirty && b.v.resize) { b.v.resize(); } b.dirty = false;
          b.el.style.transform = 'perspective(1400px) translate3d(' + x.toFixed(1) + 'px,0,0) rotateY(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')'; op(b.el, 1 - sm(.6, 1, s));
          b.id.style.transform = 'translate3d(' + (x * .22).toFixed(1) + 'px,0,0)'; b.wn.style.transform = 'translate3d(' + (x * .4).toFixed(1) + 'px,0,0)';
          for (var q = 0; q < 6; q++) { var on = q < b.lv && u > .12 + q * .045, cls = on ? (b.lv === 6 && !rd && Math.floor(t / 250) % 2 ? 'on hot' : 'on') : ''; if (b.segs[q].className !== cls) b.segs[q].className = cls; }
          /* cursor mapping (cached rect, read once while holding) */
          if (s > .12) b.rect = null; else if (!b.rect && s === 0 && !rd) { var rr = b.win.getBoundingClientRect(); b.rect = { l: rr.left, t: rr.top, w: rr.width, h: rr.height }; }
          var live = !rd && inp.has && !inp.touch && !!b.rect, tgx, tgy;
          if (b.rect) { var vh = b.rect.h - 14, scl = Math.min(b.rect.w / 400, vh / 280); I.sc = scl; I.ox = (b.rect.w - 400 * scl) / 2; I.oy = (vh - 280 * scl) / 2; } else { I.sc = 1; I.ox = 0; I.oy = 0; }
          if (live) { tgx = (inp.mx - b.rect.l - I.ox) / I.sc; tgy = (inp.my - b.rect.t - 14 - I.oy) / I.sc; tgx = cl(tgx, -30, 430); tgy = cl(tgy, -20, 300); }
          else { tgx = 200 + 150 * Math.sin(t / 2300 + i * 3); tgy = 140 + 85 * Math.sin(t / 1900 + i * 5 + 1); if (rd) { tgx = 200; tgy = 140; } }
          var kk = 1 - Math.exp(-dt / 100); I.cx += (tgx - I.cx) * kk; I.cy += (tgy - I.cy) * kk;
          I.live = live; I.has = live; I.dt = dt; I.vel = c.vel; I.speed = live ? spn : spn * .3; I.still = live ? still : .4; I.epi = rd ? 0 : ep(t, i);
          /* click on the glass */
          if (inp.click && b.rect && s === 0 && inp.click.x > b.rect.l && inp.click.x < b.rect.l + b.rect.w && inp.click.y > b.rect.t && inp.click.y < b.rect.t + b.rect.h) { b.hit = c.t; genCrack(b, (inp.click.x - b.rect.l) / b.rect.w * 100, (inp.click.y - b.rect.t) / b.rect.h * 100, Math.floor(c.t)); inp.click = null; }
          var lunge = rd ? 0 : Math.max(0, 1 - (c.t - b.hit) / 1100); I.lunge = lunge * lunge * (3 - 2 * lunge);
          var agT = cl(gA + I.epi * .55 + I.lunge * .8, 0, 1); I.agit += (agT - I.agit) * (1 - Math.exp(-dt / 250));
          I.jit = 0;
          b.v.update(cl(u, 0, 1), t, rd, I);
          /* containment stress + glass crack + shake */
          var tgS = cl(6 + I.agit * 30 + I.epi * 12 + I.lunge * 66, 0, 99); b.stV += (tgS - b.stV) * (1 - Math.exp(-dt / (tgS > b.stV ? 70 : 700)));
          var stt = b.stV > 18 ? 'CONTAINMENT STRESS ' + Math.round(b.stV) + '%' : ''; if (stt !== b.stT) { b.stT = stt; b.stEl.textContent = stt; b.stEl.className = 'sa-g2-st' + (b.stV > 50 ? ' hi' : ''); }
          var co = cl((c.t - b.hit) < 1700 ? 1 - (c.t - b.hit) / 1700 : 0, 0, 1); if (Math.abs(co - b.cop) > .03 || (co === 0 && b.cop !== 0)) { b.cop = co; b.crk.style.opacity = co.toFixed(2); }
          var shk = (I.jit + I.lunge * 14 + I.agit * 1.6), step = Math.floor(t / 45);
          if (shk > .05 && !rd) { b.win.style.transform = 'translate3d(' + ((hs(step) - .5) * shk).toFixed(1) + 'px,' + ((hs(step + 17) - .5) * shk * .6).toFixed(1) + 'px,0)'; b.jx = 1; } else if (b.jx) { b.win.style.transform = ''; b.jx = 0; }
        }
        if (inp.click && c.t - inp.click.t > 400) inp.click = null;
        if (cur !== lastIdx) { lastIdx = cur; hb.textContent = 'BAY ' + pad(cur + 1, 2) + ' / 08'; for (i = 0; i < 8; i++) mm[i].className = i === cur ? 'on' : (i < cur ? 'dn' : ''); }
        op(hud, sm(.1, .14, p) * (1 - sm(.9, .93, p)));
        for (i = 0; i < 8; i++) op(chips[i], sm(.885 + i * .005, .915 + i * .005, p));
        var wi = sm(.95, 1, p); word.style.transform = 'translate(-50%,-50%) scale(' + lr(1.25, 1, eo(wi)).toFixed(3) + ')'; op(word, sm(.945, .985, p));
      },
      resize: function () { lay(); },
      destroy: function () { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onDown); }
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
