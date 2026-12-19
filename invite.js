/* =========================================================================
   invite.js — personalises a template from its own link (no server, no database)
   The link carries the details:  white.html?d=<base64url JSON>
   Nothing is stored anywhere, so one invitation can never see or change another.
   ========================================================================= */
(function () {
  'use strict';
  var data = null, invalid = false;

  function decode(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function str(v, max) { v = String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim(); return v.slice(0, max); }
  function int(v, lo, hi) { v = parseInt(v, 10); return isFinite(v) && v >= lo && v <= hi ? v : null; }

  /* A saved invitation lives in the owner's Supabase (table read through a function, by id only).
     Fetched synchronously so the template scripts, which run right after, already see the data. */
  function fetchInvite(id) {
    var C = window.STORE_CONFIG || {};
    if (!/^[A-Za-z0-9-]{3,41}$/.test(id) || !C.supabaseUrl || !C.anonKey) throw new Error('bad');
    var x = new XMLHttpRequest();
    x.open('POST', C.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/get_invite', false);
    x.setRequestHeader('apikey', C.anonKey); x.setRequestHeader('Authorization', 'Bearer ' + C.anonKey); x.setRequestHeader('Content-Type', 'application/json');
    x.send(JSON.stringify({ p_id: id }));
    if (x.status !== 200) throw new Error('bad');
    var r = JSON.parse(x.responseText);
    if (!r || typeof r !== 'object') throw new Error('bad');
    return r;
  }

  try {
    var sp = new URLSearchParams(location.search), q = sp.get('d'), iid = sp.get('i');
    if (iid && sp.get('p') === '1' && /^[A-Za-z0-9-]{3,41}$/.test(iid)) { try { history.replaceState(null, '', '/' + iid + location.hash); } catch (e0) {} }   // show the clean link
    var raw = null;
    if (iid) raw = fetchInvite(iid);          // saved invitation (short permanent link)
    else if (q) raw = JSON.parse(decode(q));  // self-contained link
    if (raw) {
      window.InviteRaw = raw;
      var d = {
        g: str(raw.g, 30), b: str(raw.b, 30), v: str(raw.v, 60), nv: raw.nv ? 1 : 0, ph: (Array.isArray(raw.ph) ? raw.ph : []).map(String).filter(function (u) { return /^https:\/\/[^\s<>"'\\]{8,300}$/.test(u); }).slice(0, 20), lf: ['imp', 'play', 'ital'].indexOf(raw.lf) >= 0 ? raw.lf : '', k: str(raw.k, 30),
        y: int(raw.y, 2024, 2100), m: int(raw.m, 1, 12), d: int(raw.d, 1, 31),
        h: int(raw.h, 0, 23), i: int(raw.i, 0, 59),
        w: String(raw.w || '').replace(/\D/g, ''), mu: raw.mu ? 1 : 0,
        s: /^https:\/\/[^\s<>"']{4,400}$/.test(String(raw.s || '')) ? String(raw.s) : '',
        yt: /^[\w-]{11}$/.test(String(raw.yt || '')) ? String(raw.yt) : '',
        bt: /^\d{6,12}:[A-Za-z0-9_-]{30,50}$/.test(String(raw.bt || '')) ? String(raw.bt) : '',
        bc: /^-?\d{4,15}$/.test(String(raw.bc || '')) ? String(raw.bc) : '',
        cr: raw.cr ? 1 : 0, rv: (raw.rv === 0 || raw.rv === '0') ? 0 : 1, bs: (raw.bs === 0 || raw.bs === '0') ? 0 : 1, l: raw.l === 'en' ? 'en' : '',
        im: (function (o) { var r = {}; if (o && typeof o === 'object') ['couple', 'band', 'rings', 'seal'].forEach(function (k) { var u = String(o[k] || ''); if (/^https:\/\/[^\s<>"'\\]{8,300}$/.test(u)) r[k] = u; }); return r; })(raw.im),
        f: str(raw.f, 40), gf: str(raw.gf, 40), bf: str(raw.bf, 40), a: str(raw.a, 90), t: String(raw.t == null ? '' : raw.t).replace(/[\u0000-\u0008\u000b-\u001f<>]/g, '').trim().slice(0, 400)
      };
      var okDate = d.y && d.m && d.d && new Date(Date.UTC(d.y, d.m - 1, d.d)).getUTCDate() === d.d;
      if (!d.g || !d.b || (!d.v && !d.nv) || !okDate || d.h == null || d.i == null) throw new Error('bad');
      if (d.w && (d.w.length < 8 || d.w.length > 15)) d.w = '';
      data = d;
    }
  } catch (e) { invalid = true; }

  var HOURS = ['الواحدة', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة', 'الثانية عشرة'];
  function arabicTime(h, m) {
    var p = h < 4 ? 'ليلاً' : h < 6 ? 'فجراً' : h < 12 ? 'صباحاً' : h < 15 ? 'ظهراً' : h < 18 ? 'عصراً' : h < 21 ? 'مساءً' : 'ليلاً';
    var t = 'الساعة ' + HOURS[((h % 12) || 12) - 1];
    if (m === 15) t += ' والربع'; else if (m === 30) t += ' والنصف'; else if (m) t += ' و' + m + ' دقيقة';
    return t + ' ' + p;
  }

  window.InviteStore = {
    data: data,
    apply: function (C) {
      var L = window.I18N;
      if (L) { C.text = Object.assign({}, C.text, L.text); }
      if (!data) { if (L) { C.groom = L.demo.g; C.bride = L.demo.b; C.venue = L.demo.v; C.displayTime = L.time(C.time.hour, C.time.minute); C.displayDate = null; } return; }
      C.groom = data.g; C.bride = data.b; C.venue = data.v;
      C.date = { year: data.y, month: data.m, day: data.d };
      C.time = { hour: data.h, minute: data.i };
      C.displayTime = L ? L.time(data.h, data.i) : arabicTime(data.h, data.i); C.displayDate = null;
      C.telegram = (data.bt && data.bc) ? { token: data.bt, chatId: data.bc } : null;   // the customer's own bot, never the owner's
      C.rsvpEndpoint = '';
      if (data.yt) C.music = { src: '', volume: 0 };
      else if (data.s) C.music = { src: data.s, volume: 0.55 };
      else if (!data.mu) C.music = { src: '', volume: 0 };
    },
    afterRsvp: function (r, C) {
      if (!data || !data.w) return;
      var box = document.getElementById('rsvp-confirm'); if (!box || box.querySelector('.invite-wa')) return;
      var L = window.I18N;
      var msg = L ? ('Congratulations ' + C.groom + ' & ' + C.bride + '! Wishing you a lifetime of love and happiness. 🎉\n\n' + (r.attending ? '✅ I will be happy to attend.' : '❌ Sorry, I cannot attend. Wishing you a wonderful night.') + '\nName: ' + r.name) : 'السلام عليكم ورحمة الله 🤍\nألف ألف مبروك ' + C.groom + ' و' + C.bride + '، الله يتمم لكما على خير ويبارك لكما ويبارك عليكما ويجمع بينكما في خير. 🎉\n\n' +
        (r.attending ? '✅ يسعدني تأكيد حضوري بإذن الله.' : '❌ أعتذر عن عدم الحضور، وأتمنى لكما ليلة عمر سعيدة.') + '\nالاسم: ' + r.name;
      var a = document.createElement('a'); a.className = 'invite-wa'; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.href = 'https://wa.me/' + data.w + '?text=' + encodeURIComponent(msg); a.textContent = L ? 'Send your reply on WhatsApp' : 'أرسل ردّك لأصحاب الدعوة عبر واتساب';
      box.appendChild(a);
    }
  };

  /* YouTube background music: an official embedded player (kept visible, as YouTube requires),
     created on the guest's first tap so the browser lets it play. */
  function youtubeMusic(id) {
    var started = false, evs = ['pointerup', 'touchend', 'click', 'keydown'];
    var api = document.createElement('script'); api.src = 'https://www.youtube.com/iframe_api'; api.async = true; document.head.appendChild(api);
    function start() {
      if (started) return; started = true; evs.forEach(function (n) { window.removeEventListener(n, start, true); });
      var box = document.createElement('div'); box.className = 'yt-mini'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<div id="yt-holder"></div>';
      document.body.appendChild(box);
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'yt-btn'; btn.setAttribute('aria-label', 'تشغيل أو إيقاف الموسيقى'); btn.textContent = '♪';
      document.body.appendChild(btn); var on = true;
      btn.addEventListener('click', function () { try { if (on) player.pauseVideo(); else player.playVideo(); on = !on; btn.classList.toggle('off', !on); } catch (e) {} });
      var player, make = function () {
        player = new YT.Player('yt-holder', { width: 200, height: 200, videoId: id,
          playerVars: { autoplay: 1, loop: 1, playlist: id, playsinline: 1, rel: 0, controls: 1, modestbranding: 1 },
          events: { onReady: function (e) { e.target.setVolume(55); e.target.playVideo(); } } });
      };
      if (window.YT && YT.Player) make(); else window.onYouTubeIframeAPIReady = make;
    }
    evs.forEach(function (n) { window.addEventListener(n, start, { capture: true, passive: true }); });
  }


  /* A name may be just one letter (an initial): show it as an ornate monogram. Runs after the template has bound the names. */
  function decorateInitials() {
    var one = function (v) { return Array.from(String(v || '').trim()).length === 1; };
    var both = !!(data && one(data.g) && one(data.b));      // الاسمين حرفين => الشكل الكبير، حرف واحد بس => بحجم الاسم ولونه
    document.querySelectorAll('[data-bind="groom"],[data-bind="bride"],[data-bind="names"]').forEach(function (el) {
      if (el.querySelector('.ini')) return;
      var t = el.textContent.trim(), parts = el.getAttribute('data-bind') === 'names' ? t.split(/\s*&\s*/) : [t];
      if (!parts.some(function (p) { return Array.from(p).length === 1; })) return;
      el.textContent = '';
      parts.forEach(function (p, n) {
        if (n) el.appendChild(document.createTextNode(' & '));
        if (Array.from(p).length === 1) { var s = document.createElement('span'); s.className = 'ini' + (data && data.lf ? ' ini--' + data.lf : '') + (both ? '' : ' ini--mix'); s.textContent = p; el.appendChild(s); }
        else el.appendChild(document.createTextNode(p));
      });
    });
  }
  window.addEventListener('load', decorateInitials);
  setTimeout(decorateInitials, 600);


  /* Optional photo strip: swipe sideways, tap to enlarge. Sits before the countdown so it never takes over the page. */
  function buildGallery(list) {
    var anchor = document.getElementById('countdown-section'); if (!anchor || !list.length) return;
    var L = window.I18N, sec = document.createElement('section'); sec.className = 'gal' + (list.length === 1 ? ' gal--1' : '');
    var h = document.createElement('h2'); h.className = 'gal__t'; h.textContent = L ? 'Our moments' : 'لحظاتنا'; sec.appendChild(h);
    var tr = document.createElement('div'); tr.className = 'gal__track';
    list.forEach(function (u, n) {
      var it = document.createElement('button'); it.type = 'button'; it.className = 'gal__it'; it.setAttribute('aria-label', (L ? 'Photo ' : 'صورة ') + (n + 1));
      var im = document.createElement('img'); im.src = u; im.alt = ''; im.loading = n < 2 ? 'eager' : 'lazy'; im.decoding = 'async'; it.appendChild(im);
      it.addEventListener('click', function () { openBox(u); }); tr.appendChild(it);
      im.addEventListener('error', function () { it.remove(); });
    });
    sec.appendChild(tr);
    if (list.length > 1) {
      var dots = document.createElement('div'); dots.className = 'gal__dots'; dots.setAttribute('aria-hidden', 'true');
      list.forEach(function () { dots.appendChild(document.createElement('i')); }); sec.appendChild(dots);
      var hint = document.createElement('p'); hint.className = 'gal__hint'; hint.textContent = L ? 'Swipe to see more' : 'اسحبوا لرؤية المزيد'; sec.appendChild(hint);
      var ds = dots.children; ds[0].className = 'on';
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var k = Array.prototype.indexOf.call(tr.children, e.target); for (var j = 0; j < ds.length; j++) ds[j].className = j === k ? 'on' : ''; } }); }, { root: tr, threshold: 0.6 });
        Array.prototype.forEach.call(tr.children, function (c) { io.observe(c); });
      }
    }
    anchor.parentNode.insertBefore(sec, anchor);
  }
  function openBox(u) {
    var b = document.createElement('div'); b.className = 'gal__box'; b.setAttribute('role', 'dialog');
    var im = document.createElement('img'); im.src = u; im.alt = ''; b.appendChild(im);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'gal__x'; x.setAttribute('aria-label', 'close'); x.textContent = '×'; b.appendChild(x);
    function close() { b.remove(); document.removeEventListener('keydown', key); }
    function key(e) { if (e.key === 'Escape') close(); }
    b.addEventListener('click', close); document.addEventListener('keydown', key); document.body.appendChild(b);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var st = document.createElement('style');
    st.textContent = '.invite-wa{display:inline-block;margin-top:18px;padding:12px 26px;border-radius:999px;background:#3b2a30;color:#fff;text-decoration:none;font-size:19px}.invite-wa:hover{opacity:.9}.invite-family{display:block!important;justify-content:center;font-weight:700;font-size:clamp(22px,5.5vw,30px)!important;line-height:1.6;margin:4px 0 8px;color:var(--gold-d,var(--rose-700,#96763f))}.invite-family::before,.invite-family::after{display:none!important}.is-long p{font-size:clamp(18px,4.6vw,24px)!important}.yt-mini{position:fixed;left:0;bottom:0;width:200px;height:200px;opacity:0;pointer-events:none;z-index:-1}.yt-mini iframe{width:200px;height:200px}.yt-btn{position:fixed;z-index:9999;bottom:14px;inset-inline-start:14px;width:42px;height:42px;border-radius:50%;border:1px solid rgba(0,0,0,.15);background:rgba(255,255,255,.92);color:#2c2724;font-size:22px;line-height:1;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.15)}.yt-btn.off{opacity:.55;text-decoration:line-through}.invite-parents{margin:6px auto 10px;max-width:340px;text-align:center;font-size:18px;line-height:1.8;color:inherit}.invite-parents p{margin:4px 0}.invite-parents b{color:var(--gold-d,var(--rose-700,#96763f))}.invite-bad{position:fixed;inset:0;z-index:999;display:grid;place-items:center;background:#fff;color:#2c2724;text-align:center;padding:30px;font-size:24px;line-height:2}';
    document.head.appendChild(st);
    if (invalid) {
      var m = document.createElement('div'); m.className = 'invite-bad';
      m.innerHTML = '<div>هذا الرابط غير صالح أو ناقص.<br>تأكد من نسخه كاملاً.</div>'; document.body.appendChild(m);
      document.documentElement.classList.remove('is-locked');
    }
    if (data && !data.bs) document.querySelectorAll('.bismillah').forEach(function (e) { e.remove(); });
    if (data && data.ph && data.ph.length) buildGallery(data.ph);
    if (data && data.nv) {                         // hide the venue everywhere
      document.querySelectorAll('[data-bind="venue"]').forEach(function (e) {
        var li = e.closest('li'); if (li) { li.remove(); return; }
        var pv = e.previousElementSibling; if (pv && pv.classList.contains('eyebrow')) pv.remove();
        e.remove();
      });
    }
    if (data && data.k) {                          // custom heading instead of «دعوة فرح»
      var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), tn, tl = [];
      while ((tn = tw.nextNode())) { if (!/^(SCRIPT|STYLE)$/.test(tn.parentNode.nodeName)) tl.push(tn); }
      tl.forEach(function (t) { var s = t.nodeValue.replace(/\s+/g, ' ').trim(); if (s === 'دعوة فرح' || s === 'دعوة زفاف' || s === 'Wedding Invitation') t.nodeValue = data.k; });
    }
    if (data && data.yt) youtubeMusic(data.yt);
    if (data && (!data.rv || (!data.w && !(data.bt && data.bc)))) { var s = document.getElementById('rsvp-section'); if (s) s.remove(); }
    if (data && !data.cr) document.querySelectorAll('.footer__credit').forEach(function (e) { e.remove(); });
    if (data && data.f) {                          // optional family / host line, e.g. «أفراح آل عياش»
      ['.veil__kicker', '.kicker', '.invite-kicker'].forEach(function (sel) {
        var k = document.querySelector(sel); if (!k) return;
        var p = document.createElement('p'); p.className = k.className + ' invite-family';
        if (k.getAttribute('style')) p.setAttribute('style', k.getAttribute('style'));
        p.textContent = data.f; k.parentNode.insertBefore(p, k.nextSibling);
      });
    }
    var pd = data || (invalid ? null : (window.I18N ? window.I18N.demo : { g: 'محمد', b: 'سارة', gf: 'محمد محمود', bf: 'خالد طه' }));   // demo pages show an example
    if (pd && (pd.gf || pd.bf)) {            // optional fathers' names
      var mt = document.querySelector('.hero .names, #hero .names, h1.names') || document.querySelector('.kicker, .invite-kicker');
      if (mt && !document.querySelector('.invite-parents')) {
        var box = document.createElement('div'); box.className = 'invite-parents ' + mt.className.replace(/\b(invite-)?kicker\b|\bnames\b/g, '').trim(); if (mt.getAttribute('style')) box.setAttribute('style', mt.getAttribute('style'));
        var L2 = window.I18N, p1 = document.createElement('p'); if (!L2) p1.appendChild(document.createTextNode('يتشرف '));
        function who(role, name) {
          var x = document.createElement('b');
          if (L2) { x.textContent = 'Mr. ' + name; p1.appendChild(x); p1.appendChild(document.createTextNode(', father of the ' + (role === 'والد العريس' ? 'groom' : 'bride'))); return; }
          p1.appendChild(document.createTextNode(role + ' ')); x.textContent = 'السيد ' + name; p1.appendChild(x);
        }
        if (pd.gf) who('والد العريس', pd.gf);
        if (pd.gf && pd.bf) p1.appendChild(document.createTextNode(L2 ? ' and ' : ' و'));
        if (pd.bf) who('والد العروس', pd.bf);
        p1.appendChild(document.createTextNode(L2 ? ', request the pleasure of your company at the wedding of' : ' بدعوتكم لحضور حفل زفاف')); box.appendChild(p1);
        mt.parentNode.insertBefore(box, mt.classList.contains('names') ? mt : mt.nextSibling);
      }
    }
    if (data && data.im) Object.keys(data.im).forEach(function (k) { document.querySelectorAll('img[data-slot="' + k + '"]').forEach(function (e) { e.removeAttribute('srcset'); e.src = data.im[k]; }); });
    if (data && data.a) { var ac = document.querySelector('.message__accent'); if (ac) ac.textContent = data.a; }
    if (data && data.t) {                          // optional custom invitation text
      var root = document.getElementById('message-text');
      if (root) {
        var ps = root.querySelectorAll('p'); ps[0].textContent = data.t;
        data.t.length > 220 && root.classList.add('is-long');
      }
    }
  });
})();
