/* LAYLATNA — sage leaf frame, drawn in code (canvas). No image file. */
(function () {
  'use strict';
  function rng(s) { return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  function kit(cv, W, H, seed) {
    var k = cv.width / W; cv.height = Math.round(H * k);
    var g = cv.getContext('2d'); g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round';
    var R = rng(seed || 11), r = function (a, b) { return a + R() * (b - a); }, PI = Math.PI;
    var PAL = { olive: ['#b6cbb0', '#7a9b7e'], euc: ['#bcd5ca', '#86ad9e'], fern: ['#acc7a1', '#68926a'], oak: ['#dadd9c', '#93ac60'], beech: ['#9bb78b', '#58825a'], lance: ['#d6d28e', '#97aa5a'], sky: ['#abc6b6', '#76a08b'] };
    var INK = 'rgba(48,68,44,.7)';
    function fillG(len, wid, c, flip) { var gr = g.createLinearGradient(0, -wid, 0, wid); gr.addColorStop(flip ? 1 : 0, c[0]); gr.addColorStop(flip ? 0 : 1, c[1]); return gr; }
    function shade(wid, len) { g.save(); g.clip(); g.fillStyle = 'rgba(46,78,50,.14)'; g.fillRect(-4, 0, len + 8, wid * 1.3); g.restore(); }
    function rib(len, a) { g.beginPath(); g.moveTo(len * .04, 0); g.lineTo(len * .93, 0); g.strokeStyle = a || 'rgba(255,255,255,.5)'; g.lineWidth = 1.1; g.stroke(); }
    function lance(x, y, a, len, wid, c) {
      g.save(); g.translate(x, y); g.rotate(a);
      g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * .22, -wid, len * .7, -wid * .95, len, 0); g.bezierCurveTo(len * .7, wid * .95, len * .22, wid, 0, 0);
      g.fillStyle = fillG(len, wid, c, R() < .5); g.fill(); shade(wid, len); g.lineWidth = .9; g.strokeStyle = INK; g.stroke(); rib(len); g.restore();
    }
    function round(x, y, a, d, c) {
      g.save(); g.translate(x, y); g.rotate(a);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(d * .12, 0); g.ellipse(d * .58, 0, d * .46, d * .44, 0, 0, PI * 2);
      g.fillStyle = fillG(d, d * .45, c, R() < .5); g.fill(); shade(d * .45, d); g.lineWidth = .9; g.strokeStyle = INK; g.stroke();
      g.beginPath(); g.moveTo(d * .12, 0); g.lineTo(d * .9, 0); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1; g.stroke(); g.restore();
    }
    function lobed(x, y, a, len, c, lobes, serr) {            // oak (lobes) / beech (serrated)
      var wid = len * (lobes ? .36 : .34), pts = [], N = 48, i, t, w;
      for (i = 0; i <= N; i++) { t = i / N; w = wid * Math.pow(Math.sin(PI * Math.pow(t, .78)), .8); if (lobes) w *= .6 + .4 * Math.pow(Math.abs(Math.cos(lobes * PI * t + .3)), .55); else if (i % 2) w *= 1 - serr; pts.push([len * t, w]); }
      g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0);
      pts.forEach(function (p) { g.lineTo(p[0], -p[1]); }); for (i = N; i >= 0; i--) g.lineTo(pts[i][0], pts[i][1]); g.closePath();
      g.fillStyle = fillG(len, wid, c, R() < .5); g.fill(); shade(wid, len); g.lineWidth = .9; g.strokeStyle = INK; g.stroke(); rib(len, 'rgba(255,255,255,.55)');
      g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = .8;
      for (i = 1; i < 9; i++) { t = i / 10; w = pts[Math.round(t * N)][1]; g.beginPath(); g.moveTo(len * t, 0); g.lineTo(len * (t + .1), -w * .8); g.moveTo(len * t, 0); g.lineTo(len * (t + .1), w * .8); g.stroke(); }
      g.restore();
    }
    function along(x, y, a, len, bend, step, cb, col) {       // stem + callback on each step
      var dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, cx = x + dx * len * .5 + nx * bend, cy = y + dy * len * .5 + ny * bend, ex = x + dx * len, ey = y + dy * len;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(cx, cy, ex, ey); g.strokeStyle = col || 'rgba(112,96,64,.8)'; g.lineWidth = 2.2; g.stroke();
      for (var i = 1, n = Math.floor(len / step); i <= n; i++) {
        var t = i / n, u = 1 - t, px = u * u * x + 2 * u * t * cx + t * t * ex, py = u * u * y + 2 * u * t * cy + t * t * ey,
            tx = 2 * u * (cx - x) + 2 * t * (ex - cx), ty = 2 * u * (cy - y) + 2 * t * (ey - cy);
        cb(px, py, Math.atan2(ty, tx), t, i);
      }
    }
    function olives(x, y, a, len, bend, sc) {
      along(x, y, a, len, bend, 36 * sc, function (px, py, ta, t, i) {
        var s = 1 - t * .3, sd = i % 2 ? 1 : -1;
        lance(px, py, ta + sd * r(.4, .62), 150 * sc * s * r(.9, 1.1), 19 * sc * s, PAL.olive);
        if (i === 3 || i === 5 || i === 7) { var oa = ta + sd * 1.3; g.save(); g.translate(px, py); g.rotate(oa);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(18, 0); g.strokeStyle = 'rgba(112,96,64,.8)'; g.lineWidth = 1.6; g.stroke();
          var og = g.createRadialGradient(34, -6, 2, 34, 0, 24); og.addColorStop(0, '#d5dc92'); og.addColorStop(1, '#798b43');
          g.beginPath(); g.ellipse(38, 0, 24 * sc, 16 * sc, 0, 0, PI * 2); g.fillStyle = og; g.fill(); g.lineWidth = .9; g.strokeStyle = INK; g.stroke();
          g.beginPath(); g.ellipse(31, -6, 8, 3.5, 0, 0, PI * 2); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); g.restore(); }
      });
    }
    function fern(x, y, a, len, bend, sc) {
      sc = sc || 1;
      along(x, y, a, len, bend, 11 * sc, function (px, py, ta, t) {
        var pl = (74 * (1 - t * .7) + 10) * sc;
        lance(px, py, ta - 1.0, pl, 9 * sc, PAL.fern); lance(px, py, ta + 1.0, pl, 9 * sc, PAL.fern);
      }, 'rgba(100,120,80,.85)');
    }
    function euc(x, y, a, len, bend, d) {
      along(x, y, a, len, bend, d * .66, function (px, py, ta, t, i) { var s = 1 - t * .25; round(px, py, ta + (i % 2 ? .85 : -.85), d * s * r(.9, 1.08), PAL.euc); });
    }
    function oakBranch(x, y, a, len, bend, sz) {
      along(x, y, a, len, bend, sz * .42, function (px, py, ta, t, i) { lobed(px, py, ta + (i % 2 ? .8 : -.8), sz * (1 - t * .26) * r(.92, 1.08), R() < .5 ? PAL.oak : ['#cbd286', '#86a455'], 3.5, 0); });
    }
    function beechFan(x, y, base, n, spread, len) {
      for (var i = 0; i < n; i++) lobed(x, y, base + (i / (n - 1) - .5) * spread + r(-.1, .1), len * r(.8, 1.1), R() < .55 ? PAL.beech : ['#a9c48c', '#5c8a52'], 0, .07);
    }
    function sprig(x, y, a, len, bend, c, ls, berries) {
      along(x, y, a, len, bend, ls * .34, function (px, py, ta, t, i) {
        var sd = i % 2 ? 1 : -1, s = 1 - t * .3; lance(px, py, ta + sd * r(.5, .78), ls * s * r(.9, 1.1), ls * .15 * s, c);
        if (berries && i % 3 === 0) { g.beginPath(); g.arc(px + Math.cos(ta - sd * 1.2) * 16, py + Math.sin(ta - sd * 1.2) * 16, 5.5, 0, PI * 2); g.fillStyle = '#a8b36a'; g.fill(); g.lineWidth = .8; g.strokeStyle = INK; g.stroke(); }
      });
    }
    function tendril(x, y, a, sz) {
      g.beginPath(); var th = a, rad = sz, px = x, py = y; g.moveTo(px, py);
      for (var i = 0; i < 46; i++) { th += .26; rad *= .955; px += Math.cos(th) * rad * .55; py += Math.sin(th) * rad * .55; g.lineTo(px, py); }
      g.strokeStyle = 'rgba(150,175,120,.9)'; g.lineWidth = 1.6; g.stroke();
    }

    function rose(x, y, rr, pal) {
      g.save(); g.translate(x, y); var rot = r(0, 6.28), i, a, d;
      for (i = 0; i < 6; i++) { a = rot + i / 6 * PI * 2; d = rr * .52; petal(Math.cos(a) * d, Math.sin(a) * d, rr * .6, rr * .5, a, pal, .0); }
      for (i = 0; i < 5; i++) { a = rot + .5 + i / 5 * PI * 2; d = rr * .3; petal(Math.cos(a) * d, Math.sin(a) * d, rr * .4, rr * .34, a, [pal[0], pal[1]], .08); }
      g.beginPath(); for (var t = 0; t < 12.5; t += .25) { var q = rr * (.04 + .07 * t / 4); g.lineTo(Math.cos(t + rot) * q, Math.sin(t + rot) * q); }
      g.strokeStyle = 'rgba(150,60,70,.55)'; g.lineWidth = 1.2; g.stroke(); g.restore();
    }
    function petal(x, y, w, h, a, pal, dark) {
      g.save(); g.translate(x, y); g.rotate(a); var gr = g.createRadialGradient(-w * .2, 0, 1, 0, 0, w); gr.addColorStop(0, pal[0]); gr.addColorStop(1, pal[1]);
      g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, PI * 2); g.fillStyle = gr; g.fill(); g.lineWidth = .9; g.strokeStyle = 'rgba(130,55,65,' + (.55 + dark) + ')'; g.stroke(); g.restore();
    }
    function hydrangea(x, y, rr) {
      for (var i = 0; i < 46; i++) { var a = r(0, 6.28), d = Math.sqrt(R()) * rr, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, s = rr * r(.11, .17);
        for (var j = 0; j < 4; j++) { var aa = j / 4 * PI * 2 + i; g.beginPath(); g.ellipse(px + Math.cos(aa) * s * .55, py + Math.sin(aa) * s * .55, s * .6, s * .5, aa, 0, PI * 2); g.fillStyle = i % 5 ? '#fbf7f0' : '#e9efe0'; g.fill(); g.lineWidth = .6; g.strokeStyle = 'rgba(110,120,95,.55)'; g.stroke(); }
        g.beginPath(); g.arc(px, py, s * .22, 0, PI * 2); g.fillStyle = '#d9d79a'; g.fill(); }
    }
    function breath(x, y, a, len) {
      var ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.strokeStyle = 'rgba(110,140,100,.75)'; g.lineWidth = 1; g.stroke();
      for (var i = 0; i < 4; i++) { var t = .45 + i * .18, px = x + (ex - x) * t + r(-6, 6), py = y + (ey - y) * t + r(-6, 6); g.beginPath(); g.arc(px, py, r(2.6, 4.2), 0, PI * 2); g.fillStyle = '#fffaf2'; g.fill(); g.lineWidth = .6; g.strokeStyle = 'rgba(120,130,100,.6)'; g.stroke(); }
    }
    var ROSE = [['#f9d2d3', '#e58e9c'], ['#fbd8c2', '#ee9b86'], ['#fdeee2', '#e8c9b3'], ['#f6c3cb', '#dd7f92']];
    return { g: g, r: r, R: R, PI: PI, PAL: PAL, lance: lance, round: round, lobed: lobed, along: along, olives: olives, fern: fern, euc: euc, oakBranch: oakBranch, beechFan: beechFan, sprig: sprig, tendril: tendril, rose: rose, hydrangea: hydrangea, breath: breath, ROSE: ROSE };
  }

  /* ---------- hero frame: height follows the container (hero + couple) ---------- */
  window.drawSageLeaves = function (cv, Hh) {
    Hh = Math.max(1977, Hh || 1977); var K = kit(cv, 1000, Hh, 11), dy = Hh - 1977, PAL = K.PAL, i, j;
    var fern = K.fern, euc = K.euc, sprig = K.sprig, olives = K.olives, oakBranch = K.oakBranch, beechFan = K.beechFan, tendril = K.tendril, lobed = K.lobed;
    // top group
    fern(-8, 300, .92, 340, -40, 1.15); fern(-8, 420, .4, 200, 20, .95); euc(-8, 520, 1.0, 330, 30, 60); euc(-8, 610, .62, 130, 10, 50);
    sprig(205, -10, .66, 340, 40, PAL.sky, 125); sprig(110, -10, .95, 260, -30, PAL.sky, 118); sprig(300, -10, .5, 260, 20, PAL.sky, 112);
    tendril(330, 340, 3.6, 18); tendril(445, 205, 2.6, 16);
    sprig(520, -10, 1.0, 310, 36, PAL.lance, 118, true); sprig(610, -10, 1.3, 230, -20, PAL.lance, 105, true); sprig(690, -10, 1.7, 180, 15, PAL.lance, 98, true);
    olives(10, 8, .86, 500, 40, 1.1); olives(130, -8, .98, 330, -30, .9);
    oakBranch(1010, 340, 2.48, 270, 30, 150); oakBranch(1010, 450, 2.9, 150, -10, 120); olives(1008, 640, 2.75, 240, -25, .8);
    // middle group, repeated to fill the extra height
    for (j = 0; j <= Math.ceil(dy / 600); j++) { var m = j * 600;
      sprig(-8, 880 + m, .15, 200, 25, PAL.sky, 110); sprig(-8, 960 + m, .5, 190, -20, PAL.sky, 100, true); tendril(210, 1010 + m, 3.4, 16);
      oakBranch(-8, 1225 + m, -.5, 230, 30, 150); oakBranch(-8, 1180 + m, -.2, 110, 10, 120);
      sprig(1008, 760 + m, 3.0, 230, 20, PAL.sky, 120); euc(1008, 1060 + m, 3.62, 330, -30, 60); euc(1008, 1130 + m, 3.2, 130, 10, 50); sprig(1008, 1180 + m, 3.4, 230, -20, PAL.sky, 115, true);
    }
    // bottom group (anchored to the bottom edge)
    sprig(-8, 1390 + dy, .25, 260, 25, PAL.sky, 120); sprig(-8, 1470 + dy, -.1, 230, -20, PAL.sky, 105); sprig(-8, 1560 + dy, .6, 260, 25, PAL.sky, 125);
    fern(-8, 1780 + dy, -1.12, 540, 50, 1.4); fern(-8, 1700 + dy, -.7, 330, -20, 1.1);
    oakBranch(1010, 1380 + dy, 2.5, 200, 20, 145); fern(1010, 1700 + dy, 4.05, 440, 40, 1.4); fern(1010, 1560 + dy, 3.75, 280, -20, 1.0); sprig(1008, 1480 + dy, 3.5, 250, -20, PAL.sky, 118);
    sprig(190, 1990 + dy, -1.3, 260, 25, PAL.sky, 118); sprig(780, 1990 + dy, -1.85, 260, -25, PAL.sky, 118);
    euc(380, 1990 + dy, -1.18, 250, 30, 60); euc(330, 1990 + dy, -1.5, 160, 10, 52); fern(640, 1990 + dy, -1.72, 270, -20, 1.0); fern(560, 1990 + dy, -1.45, 220, 20, .85);
    // corners
    beechFan(1008, -8, 2.12, 6, 1.15, 300); lobed(842, 70, 2.1, 220, PAL.oak, 3.5, 0); lobed(960, 190, 2.5, 170, PAL.oak, 3.5, 0);
    beechFan(1010, 1990 + dy, 3.7, 6, 1.2, 320); beechFan(-10, 1990 + dy, -.6, 6, 1.2, 320); lobed(480, 1995 + dy, -1.55, 150, PAL.beech, 0, .07);
  };

  /* ---------- wide floral garland (replaces the old band photo) ---------- */
  window.drawSageGarland = function (cv) {
    var W = 1100, H = 235, K = kit(cv, W, H, 5), g = K.g, r = K.r, R = K.R, PAL = K.PAL, PI = K.PI, i, bell = function (x) { return Math.exp(-Math.pow((x - W / 2) / (W * .3), 2)); }, yb = function (x) { return H * .54 + Math.sin(x / W * PI * 2) * 8; };
    for (i = 0; i < 40; i++) { var x = 40 + i / 39 * (W - 80), b = bell(x), y = yb(x) + r(-20, 20) * (.5 + b);
      if (R() < .55) K.round(x, y, r(-1.2, 1.2) + (R() < .5 ? 0 : PI), (44 + 36 * b) * r(.85, 1.1), PAL.euc); else K.lance(x, y, (x < W / 2 ? PI : 0) + r(-.7, .7), (74 + 60 * b) * r(.8, 1.1), 14, R() < .5 ? PAL.olive : PAL.sky); }
    [[.15, 62], [.85, 62], [.35, 78], [.65, 78]].forEach(function (p) { K.hydrangea(W * p[0], yb(W * p[0]) - 4, p[1]); });
    var rs = [[.08, 34], [.19, 50], [.3, 58], [.41, 68], [.5, 84], [.59, 68], [.7, 58], [.81, 50], [.92, 34]];
    rs.forEach(function (p, n) { var x2 = W * p[0]; K.rose(x2, yb(x2) + r(-12, 12), p[1], K.ROSE[(n * 3) % 4]); });
    for (i = 0; i < 56; i++) { var x3 = r(60, W - 60); K.breath(x3, yb(x3) + r(-8, 20), r(-2.6, -.5), r(40, 80)); }
    for (i = 0; i < 14; i++) { var x4 = r(40, W - 40); K.lance(x4, yb(x4) + r(-8, 24), r(-3.4, .3), r(40, 60), 8, PAL.olive); }
  };

  /* ---------- heart wreath (replaces the old rings photo) ---------- */
  window.drawSageWreath = function (cv) {
    var S = 900, K = kit(cv, S, S, 9), g = K.g, r = K.r, R = K.R, PAL = K.PAL, PI = K.PI, i, sc = 18, cx = S / 2, cy = S * .455;
    function hp(t) { return [cx + sc * 16 * Math.pow(Math.sin(t), 3), cy - sc * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }
    function nrm(t) { var a = hp(t - .01), b = hp(t + .01), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; }
    var N = 240;
    for (i = 0; i < N; i++) { var t = i / N * PI * 2, p = hp(t), n = nrm(t), o = r(-26, 26), px = p[0] + n[0] * o, py = p[1] + n[1] * o, ang = Math.atan2(n[1], n[0]) + r(-1.2, 1.2);
      if (i % 3) K.lance(px, py, ang, r(78, 112), 14, i % 2 ? PAL.olive : PAL.sky); else K.round(px, py, ang, r(52, 70), PAL.euc); }
    for (i = 0; i < 6; i++) { var th = (i + .5) / 6 * PI * 2, q = hp(th); K.hydrangea(q[0], q[1], 54); }
    for (i = 0; i < 16; i++) { var tr = (i + .3) / 16 * PI * 2, pr = hp(tr), nr = nrm(tr); K.rose(pr[0] + nr[0] * r(-8, 8), pr[1] + nr[1] * r(-8, 8), r(40, 56), K.ROSE[i % 4]); }
    for (i = 0; i < 70; i++) { var tb = r(0, PI * 2), pb = hp(tb), nb = nrm(tb); K.breath(pb[0] + nb[0] * 12, pb[1] + nb[1] * 12, Math.atan2(nb[1], nb[0]) + r(-.6, .6), r(50, 85)); }
  };
})();
