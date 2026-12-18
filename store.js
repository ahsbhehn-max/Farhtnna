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

  /* ---- clean link: liltana.store/ahmad-sara ---- */
  var AR = { 'ا': 'a', 'أ': 'a', 'إ': 'e', 'آ': 'a', 'ء': 'a', 'ؤ': 'o', 'ئ': 'e', 'ى': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'th', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'ة': 'a', 'و': 'w', 'ي': 'y' };
  function latin(t) { return t.toLowerCase().split('').map(function (c) { return AR[c] != null ? AR[c] : c; }).join('').replace(/[^a-z0-9]+/g, ''); }
  function suggestSlug() { var g = latin($('#g').value), b = latin($('#b').value); var s = (g && b) ? g + '-' + b : (g || b || ''); return s.slice(0, 40); }
  var slugTouched = false, slugRoot = (new URL('./', location.href).pathname === '/');
  $('#slug-pre').textContent = location.host + '/';
  $('#slug').addEventListener('input', function () { slugTouched = true; this.value = this.value.toLowerCase().replace(/[^a-z0-9-]/g, ''); err('slug', ''); });
  ['g', 'b'].forEach(function (id) { $('#' + id).addEventListener('input', function () { if (!slugTouched && !editing) $('#slug').value = suggestSlug(); }); });
  if (!slugRoot) $('#slug-box').hidden = true;      // clean links need the site to be on a domain root

  function tpl0() { return document.querySelector('input[name=tpl]:checked').value; }
  /* ---- saved invitations: permanent short link (Supabase table via functions) + local list ---- */
  var LS = 'laylatna:invites', editing = null, buildIm = function () {}, IMG = {}, PH = [], renderPh = function () {};
  var SC = window.STORE_CONFIG || {}, DB = !!(SC.supabaseUrl && SC.anonKey);
  function loadList() { try { var l = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function storeList(l) { try { localStorage.setItem(LS, JSON.stringify(l)); } catch (e) {} }
  function rpc(fn, body) {
    return fetch(SC.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SC.anonKey, Authorization: 'Bearer ' + SC.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
  }
  var NAMES = { white: 'الأبيض الأنيق', pink: 'الوردي الملكي', lace: 'الدانتيل الملكي', midnight: 'ليلة آرت ديكو', garden: 'حديقة أمالفي', terracotta: 'تيراكوتا مودرن' };
  function linkFor(it) {
    var u = new URL(it.tpl + '.html', location.href); u.hash = '';
    if (it.id && it.pretty && slugRoot) return location.origin + '/' + it.id;
    u.search = it.id ? '?i=' + it.id : '?d=' + b64url(JSON.stringify(it.payload)); return u.href;
  }
  function showResult(it, note) {
    var href = linkFor(it);
    $('#out').value = href; $('#open').href = href;
    $('#share').href = 'https://wa.me/?text=' + encodeURIComponent('يسعدنا دعوتكم لحضور زفافنا 💍\n' + href);
    $('#res-note').textContent = it.id ? 'هذا رابط دعوتك الثابت. لو عدّلتها من «دعواتي» بيضل نفس الرابط.' : 'هذا رابط دعوتك الخاص. ما حدا بيشوفه إلا اللي بتعطيه الرابط.';
    $('#res-tip').textContent = note || 'الدعوة انحفظت بقائمة «دعواتي» فوق.';
    var r = $('#result'); r.hidden = false; r.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function remember(it) {
    var l = loadList(), idx = -1; l.forEach(function (x, n) { if (x.lid === it.lid) idx = n; });
    if (idx >= 0) l[idx] = it; else l.unshift(it); storeList(l); renderList();
  }
  function saveInvite(tpl, payload) {
    var sub = $('#sub'), old = sub.textContent; sub.disabled = true; sub.textContent = 'جاري الحفظ…';
    var slug = (!editing && slugRoot) ? ($('#slug').value.trim() || suggestSlug()) : '';
    if (slug.length < 3) slug = '';
    if (slug && !/^[a-z0-9][a-z0-9-]{2,40}$/.test(slug)) { sub.disabled = false; sub.textContent = old; err('slug', 'اكتب 3 أحرف أو أكثر: إنجليزي وأرقام وشرطة'); $('#slug').focus(); return; }
    var base = editing ? { lid: editing.lid, id: editing.id, key: editing.key, pretty: editing.pretty } : { lid: String(Date.now()) + Math.random().toString(16).slice(2, 6), id: '', key: '' };
    function done(it, note) { it.pretty = base.pretty || it.pretty || (!!slug && it.id === slug); it.tpl = tpl; it.payload = payload; it.t = Date.now(); remember(it); showResult(it, note); stopEditing(); sub.disabled = false; sub.textContent = old; }
    function fallback(why) { done({ lid: base.lid, id: '', key: '' }, why); }
    if (!DB) return fallback('انحفظت بالقائمة، لكن بدون رابط ثابت (ما في ربط Supabase).');
    var p = (editing && editing.id && editing.key)
      ? rpc('update_invite', { p_id: editing.id, p_key: editing.key, p_data: payload }).then(function (ok) { if (ok !== true) throw new Error('key'); return { id: editing.id, key: editing.key }; })
      : rpc('create_invite', slug ? { p_data: payload, p_slug: slug } : { p_data: payload }).then(function (r) { if (!r || !r.id) throw new Error('bad'); return { id: r.id, key: r.key }; });
    p.then(function (r) { done({ lid: base.lid, id: r.id, key: r.key }, editing && editing.id ? 'تم حفظ التعديلات، والرابط ما تغيّر.' : ''); })
          .catch(function (e) {
       if (!editing && slug && (e.message === '400' || e.message === '409')) { sub.disabled = false; sub.textContent = old; err('slug', 'هالاسم مستخدم لدعوة ثانية، غيّره (مثلاً أضف السنة: ahmad-sara-2027)'); $('#slug').focus(); return; }
       if (!editing && slug && e.message === '404') { sub.disabled = false; sub.textContent = old; err('slug', 'لازم تحدّث كود SQL (قسم الرابط القصير بملف SETUP-UPLOAD.md) عشان تشتغل الروابط القصيرة'); return; }
       if (editing && editing.id && editing.key) {
         sub.disabled = false; sub.textContent = old;
         window.alert('ما انحفظ التعديل (' + (e.message === 'key' ? 'مفتاح التعديل ما بيطابق هاي الدعوة، غالبًا انعملت من متصفح أو جوال ثاني' : e.message) + ').\nرابط الدعوة الثابت لسا سليم وما تغيّر، جرّب مرة ثانية.');
         return;
       }
       fallback(editing && editing.id ? 'ما انحفظ التعديل على الرابط الثابت (' + e.message + '). هاد رابط مباشر جديد.' : 'ما انحفظت على السيرفر (' + e.message + ')، فهاد رابط مباشر. شغّل كود SQL من SETUP-UPLOAD.md عشان تصير الروابط ثابتة وقابلة للتعديل.'); });
  }
  function renderList() {
    var l = loadList(), box = $('#mine-list'); box.innerHTML = ''; $('#mine-empty').hidden = l.length > 0; $('#bk-row').hidden = l.length === 0;
    box.className = 'mine';
    l.forEach(function (it) {
      var p = it.payload || {}, d = document.createElement('div'); d.className = 'mine__it';
      d.innerHTML = '<div class="mine__t"></div><div class="mine__s"></div><div class="mine__b"><a class="btn btn--line" target="_blank" rel="noopener">فتح</a><button type="button" class="btn btn--line" data-a="copy">نسخ الرابط</button><button type="button" class="btn btn--line" data-a="edit">تعديل</button><button type="button" class="btn btn--line btn--del" data-a="del">حذف من القائمة</button>' + (it.id && it.key ? '<button type="button" class="btn btn--line btn--del" data-a="purge">حذف نهائي</button>' : '') + '</div>';
      d.querySelector('.mine__t').textContent = (p.g || '') + ' & ' + (p.b || '');
      d.querySelector('.mine__s').textContent = (NAMES[it.tpl] || it.tpl) + ' · ' + (p.d || '') + '/' + (p.m || '') + '/' + (p.y || '') + ' · ' + (it.id ? 'رابط ثابت' : 'رابط مباشر');
      d.querySelector('a').href = linkFor(it);
      d.addEventListener('click', function (e) {
        var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
        if (a === 'copy') { var u = linkFor(it); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { e.target.textContent = 'تم النسخ ✓'; }, function () { window.prompt('انسخ الرابط:', u); }); }
        if (a === 'edit') startEditing(it);
        if (a === 'purge' && window.confirm('بتنحذف الدعوة نهائيًا ورابطها بيوقف يشتغل، ولا يمكن التراجع. متأكد؟')) {
          rpc('delete_invite', { p_id: it.id, p_key: it.key }).then(function (ok) {
            if (ok !== true) throw new Error('key');
            storeList(loadList().filter(function (x) { return x.lid !== it.lid; })); renderList();
          }).catch(function (er) { window.alert('ما انحذفت (' + er.message + ').' + (er.message === '404' ? '\nلازم تشغّل كود SQL الخاص بالحذف من ملف SETUP-UPLOAD.md.' : '')); });
        }
        if (a === 'del' && window.confirm('بتنحذف من القائمة بس، والرابط بيضل شغال. متأكد؟')) { storeList(loadList().filter(function (x) { return x.lid !== it.lid; })); renderList(); }
      });
      box.appendChild(d);
    });
  }
  function setv(id, v) { var e = $('#' + id); if (e) e.value = v == null ? '' : v; }
  function startEditing(it) {
    var p = it.payload || {}; editing = it;
    var r = document.querySelector('input[name=tpl][value=' + it.tpl + ']'); if (r) { r.checked = true; r.dispatchEvent(new Event('change')); }
    setv('g', p.g); setv('b', p.b); setv('v', p.v); $('#nv').checked = !!p.nv; setv('k', p.k); (document.querySelector('input[name=lf][value="' + (p.lf || '') + '"]') || document.querySelector('input[name=lf]')).checked = true; setv('f2', p.f); setv('gf', p.gf); setv('bf', p.bf);
    var pd = function (n) { return n < 10 ? '0' + n : String(n); };
    setv('date', p.y ? p.y + '-' + pd(p.m) + '-' + pd(p.d) : ''); setv('time', pd(p.h || 0) + ':' + pd(p.i || 0));
    $('#rv').checked = p.rv !== 0; $('#mode').value = p.w ? 'wa' : (p.bt ? 'tg' : 'none'); setv('w', p.w); setv('bt', p.bt); setv('bc', p.bc);
    setv('s', p.yt ? 'https://youtu.be/' + p.yt : (p.s || '')); $('#mu').checked = !!p.mu;
    $('#cr').checked = p.cr !== 0; $('#bs').checked = p.bs !== 0; setv('t', p.t); setv('ac', p.a);
    document.querySelector('input[name=lang][value=' + (p.l === 'en' ? 'en' : 'ar') + ']').checked = true;
    IMG = JSON.parse(JSON.stringify(p.im || {})); buildIm(it.tpl); PH = (p.ph || []).slice(); renderPh();
    $('#editing').hidden = false; $('#editing-t').textContent = 'تعدّل دعوة ' + (p.g || '') + ' & ' + (p.b || '') + (it.id ? ' (الرابط ما رح يتغير)' : ' (رابط مباشر: التعديل بيعطي رابط جديد)');
    $('#slug-box').hidden = true; $('#sub').textContent = 'احفظ التعديلات'; $('#f').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function stopEditing() { editing = null; slugTouched = false; $('#slug').value = ''; $('#slug-box').hidden = !slugRoot; $('#editing').hidden = true; $('#sub').textContent = 'أنشئ دعوتي'; }
  $('#editing-x').addEventListener('click', function () { stopEditing(); $('#f').reset(); IMG = {}; PH = []; renderPh(); var c = document.querySelector('input[name=tpl]:checked'); buildIm(c ? c.value : 'white'); });
  $('#bk-copy').addEventListener('click', function () { var j = JSON.stringify(loadList()); (navigator.clipboard ? navigator.clipboard.writeText(j) : Promise.reject()).then(function () { $('#bk-copy').textContent = 'تم النسخ ✓'; }, function () { window.prompt('انسخ النص واحفظه:', j); }); });
  $('#bk-load').addEventListener('click', function () {
    var t = window.prompt('الصق النسخة الاحتياطية هون:'); if (!t) return;
    try { var n = JSON.parse(t); if (!Array.isArray(n)) throw 0; var cur = loadList(), ids = {}; cur.forEach(function (x) { ids[x.lid] = 1; });
      n.forEach(function (x) { if (x && x.lid && x.tpl && x.payload && !ids[x.lid]) cur.push(x); }); storeList(cur); renderList(); } catch (e) { window.alert('النص غير صحيح'); }
  });
  renderList();

  $('#f').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var g = $('#g').value.trim(), b = $('#b').value.trim(), v = $('#v').value.trim();
    var date = $('#date').value, time = $('#time').value, mode = $('#rv').checked ? $('#mode').value : 'none';
    var w = $('#w').value.replace(/\D/g, ''), bt = $('#bt').value.trim(), bc = $('#bc').value.trim();
    var ok = true, first = null;
    function chk(id, cond, msg) { var r = err(id, cond ? '' : msg); if (!r && !first) first = $('#' + id); ok = ok && r; }
    chk('g', g.length >= 1, 'اكتب اسم العريس أو حرفه');
    chk('b', b.length >= 1, 'اكتب اسم العروس أو حرفها');
    chk('date', !!date, 'اختر تاريخ الحفل');
    chk('time', !!time, 'اختر وقت الحفل');
    var nv = $('#nv').checked; chk('v', nv || v.length >= 2, 'اكتب مكان الحفل');
    if (mode === 'wa') chk('w', w.length >= 8 && w.length <= 15, 'اكتب رقم واتساب بالصيغة الدولية مثل 970599123456');
    if (mode === 'tg') { chk('bt', /^\d{6,12}:[A-Za-z0-9_-]{30,50}$/.test(bt), 'التوكن غير صحيح، انسخه كاملاً من BotFather'); chk('bc', /^-?\d{4,15}$/.test(bc), 'الآيدي أرقام فقط'); }
    var yt = ytId($('#s').value), song = yt ? '' : songUrl($('#s').value); chk('s', song !== null, 'الرابط غير صحيح، لازم يبدأ بـ https://');
    if (!ok) { first && first.focus(); return; }

    var dp = date.split('-'), tp = time.split(':');
    var payload = { g: g, b: b, v: nv ? '' : v, y: +dp[0], m: +dp[1], d: +dp[2], h: +tp[0], i: +tp[1], mu: $('#mu').checked ? 1 : 0 };
    var fam = $('#f2').value.trim(), txt = $('#t').value.trim();
    payload.tpl = tpl0(); payload.cr = $('#cr').checked ? 1 : 0; if (!$('#rv').checked) payload.rv = 0; if (!$('#bs').checked) payload.bs = 0;
    if (mode === 'wa') payload.w = w; if (mode === 'tg') { payload.bt = bt; payload.bc = bc; }
    if (yt) payload.yt = yt; else if (song) payload.s = song;
    if (nv) payload.nv = 1; var kk = $('#k').value.trim(); if (kk) payload.k = kk;
    if (PH.length) payload.ph = PH.slice(0, 20);
    var lf = document.querySelector('input[name=lf]:checked').value; if (lf) payload.lf = lf;
    var gf = $('#gf').value.trim(), bf = $('#bf').value.trim(); if (gf) payload.gf = gf; if (bf) payload.bf = bf;
    if (fam) payload.f = fam; if (txt) payload.t = txt;
    if (document.querySelector('input[name=lang]:checked').value === 'en') payload.l = 'en';
    var ac = $('#ac').value.trim(); if (ac) payload.a = ac;
    var tpl = document.querySelector('input[name=tpl]:checked').value;
    var im = {}; (SLOTS[tpl] || []).forEach(function (sl) { if (IMG[sl[0]]) im[sl[0]] = IMG[sl[0]]; }); if (Object.keys(im).length) payload.im = im;
    saveInvite(tpl, payload);
  });
  ['g','b','date','time','v','w','s','bt','bc'].forEach(function (id) { $('#' + id).addEventListener('input', function () { err(id, ''); }); });
  /* ---- optional template photos (Supabase Storage, bucket for images) ---- */
  var SLOTS = { white: [['couple', 'صورة العروسين'], ['band', 'الصورة العريضة (الشموع)'], ['rings', 'صورة الخواتم'], ['seal', 'ختم الغلاف والنهاية']], lace: [['couple', 'صورة العروسين']], midnight: [['couple', 'صورة العروسين']], garden: [['couple', 'صورة العروسين']], terracotta: [['couple', 'صورة العروسين']] };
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
    buildIm = build;
    var cur = document.querySelector('input[name=tpl]:checked'); build(cur ? cur.value : 'white');
    document.querySelectorAll('input[name=tpl]').forEach(function (r) { r.addEventListener('change', function () { IMG = {}; build(r.value); }); });
  })();
  /* ---- couple photos (many): compress, upload to the images bucket, keep the URLs ---- */
  (function () {
    var C = window.STORE_CONFIG || {}; if (!(C.supabaseUrl && C.anonKey)) return;
    var box = $('#ph-box'), list = $('#ph-list'), inp = $('#ph-in'), msg = $('#ph-msg'), btn = $('#ph-btn'), busy = false, MAX = 20;
    var base = C.supabaseUrl.replace(/\/$/, ''), bucket = C.imageBucket || 'images'; box.hidden = false;
    function shrink(f) {
      return new Promise(function (ok, no) {
        var u = URL.createObjectURL(f), im = new Image();
        im.onload = function () {
          var k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          URL.revokeObjectURL(u); c.toBlob(function (b) { b ? ok(b) : no(); }, 'image/jpeg', 0.85);
        };
        im.onerror = function () { URL.revokeObjectURL(u); no(); }; im.src = u;
      });
    }
    function up(blob) {
      var id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2), path = id + '.jpg';
      return fetch(base + '/storage/v1/object/' + bucket + '/' + path, { method: 'POST', headers: { apikey: C.anonKey, Authorization: 'Bearer ' + C.anonKey, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }, body: blob })
        .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return base + '/storage/v1/object/public/' + bucket + '/' + path; });
    }
    renderPh = function () {
      list.innerHTML = '';
      PH.forEach(function (u, n) {
        var d = document.createElement('div'); d.className = 'ph__it'; var im = document.createElement('img'); im.src = u; im.alt = ''; d.appendChild(im);
        var x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'حذف'); x.addEventListener('click', function () { PH.splice(n, 1); renderPh(); }); d.appendChild(x);
        if (n > 0) { var m = document.createElement('button'); m.type = 'button'; m.className = 'ph__mv'; m.textContent = '‹'; m.setAttribute('aria-label', 'قدّم'); m.addEventListener('click', function () { var t = PH[n - 1]; PH[n - 1] = PH[n]; PH[n] = t; renderPh(); }); d.appendChild(m); }
        list.appendChild(d);
      });
      btn.textContent = PH.length ? 'أضف صور ثانية (' + PH.length + '/' + MAX + ')' : 'أضف صور من جوالك';
    };
    btn.addEventListener('click', function () { if (!busy) inp.click(); });
    inp.addEventListener('change', function () {
      var fs = Array.prototype.slice.call(inp.files || []).filter(function (f) { return /^image\//.test(f.type); }); inp.value = '';
      if (!fs.length) return; var room = MAX - PH.length; if (room <= 0) { msg.textContent = 'وصلت للحد الأقصى (20 صورة).'; return; }
      var skipped = fs.length > room; fs = fs.slice(0, room); busy = true; btn.disabled = true; var done = 0, fail = 0;
      fs.reduce(function (p, f) {
        return p.then(function () { msg.textContent = 'جاري رفع الصور… ' + (done + fail + 1) + ' من ' + fs.length; return shrink(f).then(up).then(function (u) { PH.push(u); done++; renderPh(); }).catch(function (e) { fail++; }); });
      }, Promise.resolve()).then(function () {
        busy = false; btn.disabled = false;
        msg.textContent = '✓ انرفع ' + done + ' صورة' + (fail ? '، وفشلت ' + fail + ' (تأكد من خطوة الصور في SETUP-UPLOAD.md)' : '') + (skipped ? '. الباقي ما انضاف لأن الحد 20.' : '.');
      });
    });
    renderPh();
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
