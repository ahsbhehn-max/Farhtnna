(function () {
  'use strict';
  /* ---- owner password lock (client-side: hides the page from visitors, see README note) ---- */
  var GC = window.STORE_CONFIG || {};
  if (GC.adminHash && GC.adminSalt) {
    document.documentElement.classList.add('locked');
    var KEY = 'laylatna:admin';
    var sha = function (s) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); };
    var unlock = function () { document.documentElement.classList.remove('locked'); var g = document.getElementById('gate'); if (g) g.remove(); };
    var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
    var g = document.createElement('div'); g.id = 'gate'; g.className = 'gate';
    g.innerHTML = '<form class="gate__box"><p class="gate__t">صفحة خاصة</p><input type="password" id="gate-pw" placeholder="كلمة السر" autocomplete="current-password"><button class="btn" type="submit">دخول</button><p class="err" id="gate-err"></p></form>';
    document.body.appendChild(g);
    if (!(window.crypto && crypto.subtle)) { document.getElementById('gate-err').textContent = 'افتح الصفحة عبر رابط https'; }
    else if (saved === GC.adminHash) unlock();
    g.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault(); var pw = document.getElementById('gate-pw').value;
      sha(GC.adminSalt + pw).then(function (hx) {
        if (hx === GC.adminHash) { try { localStorage.setItem(KEY, hx); } catch (e2) {} unlock(); }
        else { document.getElementById('gate-err').textContent = 'كلمة السر غير صحيحة'; document.getElementById('gate-pw').value = ''; }
      });
    });
  }
})();
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  function b64url(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function ytId(u) {
    try { var x = new URL(u.trim()); } catch (e) { return ''; }
    var h = x.hostname.replace(/^www\.|^m\./, ''), id = '';
    if (h === 'youtu.be') id = x.pathname.slice(1).split('/')[0];
    else if (h === 'youtube.com' || h === 'music.youtube.com') {
      id = x.searchParams.get('v') || ((x.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/) || [])[1] || '');
    }
    return /^[\w-]{11}$/.test(id) ? id : '';
  }
  function songUrl(u) {                       // turn share links into direct-play links
    u = u.trim(); if (!u) return '';
    try { var x = new URL(u); } catch (e) { return null; }
    if (x.protocol !== 'https:') return null;
    if (/(^|\.)(youtube\.com|youtu\.be)$/.test(x.hostname)) return null;   // a YouTube link without a valid video id
    if (/(^|\.)dropbox\.com$/.test(x.hostname)) { x.hostname = 'dl.dropboxusercontent.com'; x.searchParams.delete('dl'); x.searchParams.delete('raw'); return x.href; }
    if (x.hostname === 'drive.google.com') {
      var m = x.pathname.match(/\/file\/d\/([^/]+)/) || null, id = m ? m[1] : x.searchParams.get('id');
      return id ? 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id) : null;
    }
    return x.href;
  }
  function err(id, msg) { $('#e-' + id).textContent = msg || ''; return !msg; }

  $('#f').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var g = $('#g').value.trim(), b = $('#b').value.trim(), v = $('#v').value.trim();
    var date = $('#date').value, time = $('#time').value, mode = $('#mode').value;
    var w = $('#w').value.replace(/\D/g, ''), bt = $('#bt').value.trim(), bc = $('#bc').value.trim();
    var ok = true, first = null;
    function chk(id, cond, msg) { var r = err(id, cond ? '' : msg); if (!r && !first) first = $('#' + id); ok = ok && r; }
    chk('g', g.length >= 2, 'اكتب اسم العريس');
    chk('b', b.length >= 2, 'اكتب اسم العروس');
    chk('date', !!date, 'اختر تاريخ الحفل');
    chk('time', !!time, 'اختر وقت الحفل');
    chk('v', v.length >= 2, 'اكتب مكان الحفل');
    if (mode === 'wa') chk('w', w.length >= 8 && w.length <= 15, 'اكتب رقم واتساب بالصيغة الدولية مثل 970599123456');
    if (mode === 'tg') { chk('bt', /^\d{6,12}:[A-Za-z0-9_-]{30,50}$/.test(bt), 'التوكن غير صحيح، انسخه كاملاً من BotFather'); chk('bc', /^-?\d{4,15}$/.test(bc), 'الآيدي أرقام فقط'); }
    var yt = ytId($('#s').value), song = yt ? '' : songUrl($('#s').value); chk('s', song !== null, 'الرابط غير صحيح، لازم يبدأ بـ https://');
    if (!ok) { first && first.focus(); return; }

    var dp = date.split('-'), tp = time.split(':');
    var payload = { g: g, b: b, v: v, y: +dp[0], m: +dp[1], d: +dp[2], h: +tp[0], i: +tp[1], mu: $('#mu').checked ? 1 : 0 };
    var fam = $('#f2').value.trim(), txt = $('#t').value.trim();
    payload.cr = $('#cr').checked ? 1 : 0; if (!$('#bs').checked) payload.bs = 0;
    if (mode === 'wa') payload.w = w; if (mode === 'tg') { payload.bt = bt; payload.bc = bc; }
    if (yt) payload.yt = yt; else if (song) payload.s = song;
    var gf = $('#gf').value.trim(), bf = $('#bf').value.trim(); if (gf) payload.gf = gf; if (bf) payload.bf = bf;
    if (fam) payload.f = fam; if (txt) payload.t = txt;
    if (document.querySelector('input[name=lang]:checked').value === 'en') payload.l = 'en';
    var ac = $('#ac').value.trim(); if (ac) payload.a = ac;
    var tpl = document.querySelector('input[name=tpl]:checked').value;
    var im = {}; (SLOTS[tpl] || []).forEach(function (sl) { if (IMG[sl[0]]) im[sl[0]] = IMG[sl[0]]; }); if (Object.keys(im).length) payload.im = im;
    var url = new URL(tpl + '.html', location.href); url.search = '?d=' + b64url(JSON.stringify(payload)); url.hash = '';
    $('#out').value = url.href; $('#open').href = url.href;
    $('#share').href = 'https://wa.me/?text=' + encodeURIComponent('يسعدنا دعوتكم لحضور زفافنا 💍\n' + url.href);
    var r = $('#result'); r.hidden = false; r.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  ['g','b','date','time','v','w','s','bt','bc'].forEach(function (id) { $('#' + id).addEventListener('input', function () { err(id, ''); }); });
  /* ---- optional template photos (Supabase Storage, bucket for images) ---- */
  var SLOTS = { white: [['couple', 'صورة العروسين'], ['band', 'الصورة العريضة (الشموع)'], ['rings', 'صورة الخواتم'], ['seal', 'ختم الغلاف والنهاية']], lace: [['couple', 'صورة العروسين']] };
  var IMG = {};
  (function () {
    var C = window.STORE_CONFIG || {}; if (!(C.supabaseUrl && C.anonKey)) return;
    var box = $('#im-box'), list = $('#im-list'), base = C.supabaseUrl.replace(/\/$/, ''), bucket = C.imageBucket || 'images';
    function shrink(f, cb, fail) {
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        var k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u); c.toBlob(function (b) { b ? cb(b) : fail(); }, 'image/jpeg', 0.85);
      };
      im.onerror = function () { URL.revokeObjectURL(u); fail(); }; im.src = u;
    }
    function build(tpl) {
      list.innerHTML = ''; box.hidden = !(SLOTS[tpl] && SLOTS[tpl].length);
      (SLOTS[tpl] || []).forEach(function (sl) {
        var key = sl[0], row = document.createElement('div'); row.className = 'im-row';
        row.innerHTML = '<span class="im-t"></span><img class="im-prev" alt="" hidden><button type="button" class="btn btn--line im-pick">اختر صورة</button><button type="button" class="btn btn--line im-clr" hidden>رجّع الأصلية</button><input type="file" accept="image/*" hidden><small class="im-msg"></small>';
        row.querySelector('.im-t').textContent = sl[1];
        var file = row.querySelector('input'), pick = row.querySelector('.im-pick'), clr = row.querySelector('.im-clr'), msg = row.querySelector('.im-msg'), prev = row.querySelector('.im-prev');
        function show() { var on = !!IMG[key]; prev.hidden = !on; clr.hidden = !on; if (on) prev.src = IMG[key]; pick.textContent = on ? 'غيّر الصورة' : 'اختر صورة'; }
        show();
        clr.addEventListener('click', function () { delete IMG[key]; msg.textContent = ''; show(); });
        pick.addEventListener('click', function () { file.click(); });
        file.addEventListener('change', function () {
          var f = file.files && file.files[0]; if (!f) return; file.value = '';
          if (!/^image\//.test(f.type)) { msg.textContent = 'لازم يكون الملف صورة'; return; }
          msg.textContent = 'جاري تجهيز الصورة…';
          shrink(f, function (blob) {
            var id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2), path = id + '.jpg';
            var xhr = new XMLHttpRequest(); xhr.open('POST', base + '/storage/v1/object/' + bucket + '/' + path);
            xhr.setRequestHeader('apikey', C.anonKey); xhr.setRequestHeader('Authorization', 'Bearer ' + C.anonKey);
            xhr.setRequestHeader('Content-Type', 'image/jpeg'); xhr.setRequestHeader('x-upsert', 'false');
            xhr.upload.onprogress = function (e) { if (e.lengthComputable) msg.textContent = 'جاري الرفع ' + Math.round(e.loaded / e.total * 100) + '%'; };
            xhr.onerror = function () { msg.textContent = 'تعذّر الرفع، تأكد من الاتصال'; };
            xhr.onload = function () {
              if (xhr.status >= 200 && xhr.status < 300) { IMG[key] = base + '/storage/v1/object/public/' + bucket + '/' + path; msg.textContent = '✓ تم'; show(); }
              else msg.textContent = 'ما انرفعت (' + xhr.status + ')، تأكد من خطوة الصور في SETUP-UPLOAD.md';
            };
            xhr.send(blob);
          }, function () { msg.textContent = 'ما قدرت أقرأ الصورة'; });
        });
        list.appendChild(row);
      });
    }
    var cur = document.querySelector('input[name=tpl]:checked'); build(cur ? cur.value : 'white');
    document.querySelectorAll('input[name=tpl]').forEach(function (r) { r.addEventListener('change', function () { IMG = {}; build(r.value); }); });
  })();
  /* ---- optional song upload (Supabase Storage) ---- */
  var CFG = window.STORE_CONFIG || {};
  if (CFG.supabaseUrl && CFG.anonKey) {
    var box = $('#up-box'), file = $('#up'), uploading = false; box.hidden = false; $('#up-max').textContent = CFG.maxMB || 12;
    $('#up-btn').addEventListener('click', function () { if (!uploading) file.click(); });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return; err('up', '');
      var ext = ((f.name.match(/\.([A-Za-z0-9]{2,5})$/) || [])[1] || '').toLowerCase();
      var okType = /^audio\//.test(f.type) || ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'weba'].indexOf(ext) >= 0;
      if (!okType) { err('up', 'الملف لازم يكون صوت (MP3 أو M4A أو غيرها)'); file.value = ''; return; }
      var max = (CFG.maxMB || 12) * 1048576;
      if (f.size > max) { err('up', 'حجم الملف ' + (f.size / 1048576).toFixed(1) + ' ميجا، والحد ' + (CFG.maxMB || 12) + ' ميجا'); file.value = ''; return; }
      var id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
      var path = id + '.' + (ext || 'mp3'), base = CFG.supabaseUrl.replace(/\/$/, '');
      var xhr = new XMLHttpRequest(); uploading = true;
      $('#bar').hidden = false; $('#bar-i').style.width = '0%'; $('#up-btn').textContent = 'جاري الرفع…';
      xhr.open('POST', base + '/storage/v1/object/' + (CFG.bucket || 'songs') + '/' + path);
      xhr.setRequestHeader('apikey', CFG.anonKey); xhr.setRequestHeader('Authorization', 'Bearer ' + CFG.anonKey);
      xhr.setRequestHeader('Content-Type', f.type || 'audio/mpeg'); xhr.setRequestHeader('x-upsert', 'false');
      xhr.upload.onprogress = function (e) { if (e.lengthComputable) $('#bar-i').style.width = Math.round(e.loaded / e.total * 100) + '%'; };
      xhr.onerror = function () { uploading = false; $('#up-btn').textContent = 'اختر أغنية من جوالك'; $('#bar').hidden = true; err('up', 'تعذّر الرفع، تأكد من الاتصال وحاول مرة ثانية'); };
      xhr.onload = function () {
        uploading = false; $('#up-btn').textContent = 'اختر أغنية ثانية';
        if (xhr.status >= 200 && xhr.status < 300) {
          $('#s').value = base + '/storage/v1/object/public/' + (CFG.bucket || 'songs') + '/' + path;
          $('#bar-i').style.width = '100%'; $('#up-msg').textContent = '✓ تم رفع «' + f.name + '». رح تشتغل بدعوتك.'; err('s', '');
        } else { $('#bar').hidden = true; err('up', 'ما انرفع الملف (' + xhr.status + ')، جرّب ملف ثاني'); }
      };
      xhr.send(f);
    });
  }
  $('#copy').addEventListener('click', function () {
    var i = $('#out'); i.select();
    var done = function () { $('#copy').textContent = 'تم النسخ ✓'; setTimeout(function () { $('#copy').textContent = 'انسخ الرابط'; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(i.value).then(done, function () { document.execCommand('copy'); done(); });
    else { document.execCommand('copy'); done(); }
  });
  $('#out').addEventListener('focus', function () { this.select(); });
})();
