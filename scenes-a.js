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

  /* ============ 3. HANGAR ============ */
  var CRAFT = [
    ['PIP', '<path d="M60 6 L72 40 L104 60 L72 56 L60 72 L48 56 L16 60 L48 40 Z"/><path d="M60 6 V56"/>'],
    ['JARVIS', '<path d="M60 6 L100 28 V52 L60 74 L20 52 V28 Z"/><circle cx="60" cy="40" r="14"/><path d="M60 26 V6 M60 54 V74"/>'],
    ['AI-GROWTH', '<path d="M12 70 H108"/><rect x="20" y="48" width="18" height="22"/><rect x="48" y="34" width="18" height="36"/><rect x="76" y="14" width="18" height="56"/><path d="M14 40 L50 22 L100 6"/>'],
    ['NERVE', '<circle cx="20" cy="56" r="7"/><circle cx="52" cy="20" r="7"/><circle cx="82" cy="52" r="7"/><circle cx="106" cy="22" r="7"/><circle cx="58" cy="66" r="7"/><path d="M26 52 L47 25 M59 22 L77 47 M88 50 L101 28 M64 64 L77 56 M25 60 L52 64"/>'],
    ['VERITY', '<path d="M8 40 Q60 -8 112 40 Q60 88 8 40 Z"/><circle cx="60" cy="40" r="16"/><circle cx="60" cy="40" r="5"/>'],
    ['HIRING', '<path d="M12 8 H108 L72 44 V70 H48 V44 Z"/><path d="M26 22 H94 M40 34 H80"/>'],
    ['PIXELSCRIBE', '<path d="M14 68 L22 44 L82 8 L100 24 L40 60 Z"/><path d="M22 44 L40 60 M70 16 L92 32"/><path d="M8 74 H48"/>'],
    ['FUND', '<circle cx="42" cy="40" r="28"/><circle cx="42" cy="40" r="18"/><path d="M42 30 V50 M36 36 H48 M36 44 H48"/><path d="M82 70 V48 M94 70 V32 M106 70 V18"/>']
  ];
  var CX = [-.62, .5, -.34, .66, -.58, .3, -.5, .02], CY = [.0, -.08, .1, .06, -.1, .12, .02, -.02];
  W.Scenes.hangar = { mount: function (root, c0) {
    var R = el('div', 'sa-root sa-hangar', null, root);
    var cam = el('div', 'sa-cam', null, R);
    var wall = el('div', 'sa-g-wall', null, cam);
    var floor = el('div', 'sa-g-floor', null, cam);
    var fsvg = '<svg viewBox="0 0 100 100" preserveAspectRatio="none">'; for (var i = -5; i <= 5; i++) fsvg += '<line x1="50" y1="48" x2="' + (50 + i * 22) + '" y2="100"/>'; for (i = 0; i < 9; i++) fsvg += '<line class="h" x1="0" x2="100" y1="60" y2="60"/>'; fsvg += '</svg>';
    floor.innerHTML = fsvg; var hl = floor.querySelectorAll('.h');
    var spill = el('div', 'sa-g-spill', null, cam);
    var cr = CRAFT.map(function (d, i) { return el('div', 'sa-g-craft', '<svg viewBox="0 0 120 80">' + d[1] + '</svg><span>' + d[0] + '</span><em>CRAFT ' + pad(i + 1, 2) + '</em>', cam); });
    var jL = el('div', 'sa-g-jamb sa-g-jl', null, cam), jR = el('div', 'sa-g-jamb sa-g-jr', null, cam);
    function door(side) {
      var d = el('div', 'sa-g-door sa-g-d' + side, '<div class="in"><div class="face"></div><div class="st"><b>HANGAR 03</b><span>SELECTED WORK</span></div></div><i class="hz"></i>', cam); return d;
    }
    var dL = door('L'), dR = door('R');
    var lint = el('div', 'sa-g-lint', '<div class="sl"></div><span class="lb">BAY 03 · CLEARED FOR ENTRY</span><i class="hz2"></i>', cam);
    var bea = el('div', 'sa-g-bea', '<div class="cone"></div><div class="lamp"></div>', cam), cone = bea.firstChild;
    var warn = el('div', 'sa-g-warn', 'WARNING · DOORS IN MOTION', cam);
    var word = el('div', 'sa-g-word sa-big', '<span>Things I\'ve</span><span class="s">built.</span>', cam);
    var flash = el('div', 'sa-flash', null, R);
    var w = 1, h = 1;
    function lay() { w = R.clientWidth || innerWidth; h = R.clientHeight || innerHeight; }
    lay();
    return {
      update: function (p, c) {
        var rd = c.reduced; var t = rd ? 0 : c.t;
        var o = sm(.2, .5, p), shud = (p > .15 && p < .2 && !rd) ? (hs(Math.floor(t / 40)) - .5) * 4 : 0;
        var dolly = cl((p - .34) / .56, 0, 1), cz = 7 * Math.pow(dolly, 1.15);
        var pre = 1 + sm(0, .2, p) * .05; tx(cam, 0, 0, pre);
        dL.style.transform = 'translate3d(' + (-(o * 101) + shud / 20).toFixed(2) + '%,0,0)'; dR.style.transform = 'translate3d(' + (o * 101 - shud / 20).toFixed(2) + '%,0,0)';
        var li = sm(.31, .52, p); lint.style.transform = 'translate3d(0,' + (-li * 102).toFixed(2) + '%,0)'; bea.style.transform = 'translate3d(0,' + (-li * 160).toFixed(1) + 'px,0)';
        cone.style.transform = 'translate(-50%,-50%) rotate(' + (t * .22).toFixed(1) + 'deg)'; op(bea, 1 - sm(.5, .56, p));
        op(warn, sm(.05, .12, p) * (1 - sm(.3, .38, p)) * (rd ? 0 : (Math.floor(t / 400) % 2 ? 1 : .35)));
        // jambs fly past
        var js = 1 + Math.pow(sm(.42, .86, p), 1.5) * 4.5; jL.style.transform = 'scale(' + js.toFixed(3) + ')'; jR.style.transform = 'scale(' + js.toFixed(3) + ')'; jL.style.transformOrigin = '300% 50%'; jR.style.transformOrigin = '-200% 50%'; op(jL, sm(.2, .32, p) * (1 - sm(.76, .9, p))); op(jR, sm(.2, .32, p) * (1 - sm(.76, .9, p)));
        // wall light adapts
        var wl = lr(.9, .2, sm(.28, .66, p)) * sm(.17, .24, p) * (1 - sm(.8, .94, p)), wdz = 11 - cz, wsc = 11 / wdz;
        wall.style.transform = 'translate(-50%,-50%) scale(' + wsc.toFixed(3) + ')'; op(wall, wl);
        op(floor, sm(.25, .45, p) * (1 - sm(.88, .98, p))); for (var i = 0; i < hl.length; i++) { var f = ((i / 9) - cz * .09) % 1; if (f < 0) f += 1; var y = 48 + 52 * f * f; hl[i].setAttribute('y1', y.toFixed(2)); hl[i].setAttribute('y2', y.toFixed(2)); hl[i].style.opacity = (.2 + f * .6).toFixed(2); }
        op(spill, sm(.22, .42, p) * (1 - sm(.8, .94, p)) * .5);
        // craft
        var K = w * .9, ks = 4 * cl(w / 1280, .6, 1.2), vpY = h * .47, end = 1 - sm(.88, .98, p);
        for (i = 0; i < cr.length; i++) {
          var dz = 2.9 + i * .75 - cz, e = cr[i];
          if (dz < .35) { e.style.opacity = '0'; continue; }
          var s = 1 / dz, px = CX[i] * K * s, py = CY[i] * K * s + h * .05 * s * 2, sc = ks * s;
          var a = (1 - sm(5.5, 10, dz) * .9) * sm(.4, .9, dz) * sm(.26, .44, p) * end;
          e.style.transform = 'translate3d(' + (w / 2 + px - 80).toFixed(1) + 'px,' + (vpY + py - 60).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
          op(e, a); e.classList.toggle('lb', sc > .75);
        }
        // word
        var wi = sm(.86, 1, p); word.style.transform = 'translate(-50%,-50%) scale(' + lr(1.3, 1, eo(wi)).toFixed(3) + ')'; op(word, sm(.86, .94, p));
        op(flash, 0);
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
