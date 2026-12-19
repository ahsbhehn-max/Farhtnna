/* =========================================================================
   LAYLATNA — sage template logic (derived from white.js)
   -------------------------------------------------------------------------
   1. CONFIG ............ every editable wedding setting lives here
   2. Helpers ........... time-zone maths, DOM utilities
   3. Page features ..... bindings, reveal, countdown, calendar, ICS, venue,
                          music, RSVP
   4. Veil .............. white welcome screen -> tap to open + music
   ========================================================================= */
(function () {
  'use strict';

  /* ======================================================================
     1. CONFIG — change wedding details here (nothing else needs editing)
     ====================================================================== */
  const CONFIG = {
    groom: 'محمد',
    bride: 'سارة',

    // Event date/time are wall-clock values in `timezone`.
    date: { year: 2026, month: 12, day: 15 },
    time: { hour: 16, minute: 0 },
    timezone: 'Asia/Gaza',
    fallbackUtcOffsetMinutes: 120,   // used only if the browser lacks Intl time-zone data
    
    venue: 'صالة الجزيرة',
    displayTime: 'الساعة الرابعة عصراً',
    displayDate: null,               // null = built automatically from `date`

    // Telegram bot: every RSVP is sent to this chat. NOTE: anything in this file is
    // public once the site is online, so anyone can read the token.
    telegram: null,

    // Optional: URL of a backend that accepts the RSVP as a JSON POST
    // (e.g. a Google Apps Script web app). Empty = responses stay on the device.
    rsvpEndpoint: '',

    music: { src: 'outro.mp3', volume: 0.55 },

    text: {
      countdownDone: 'اليوم يوم فرحتنا',
      eventNote: 'موعد ليلة العمر',
      musicError: 'تعذّر تشغيل الموسيقى',
      heart: '❤️'
    }
  };
  if (window.InviteStore) window.InviteStore.apply(CONFIG);   // personalised link (?d=...)

  /* ======================================================================
     2. HELPERS
     ====================================================================== */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad2 = n => String(n).padStart(2, '0');
  const heartHTML = '<span class="emoji" role="img" aria-label="قلب">' + CONFIG.text.heart + '</span>';

  const L = window.I18N || null;
  const WEEKDAYS_SAT_FIRST = L ? L.dow : ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const WEEKDAYS_BY_JS_DAY = L ? L.days : ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const MONTHS = L ? L.months : ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  /** Offset (ms) of `timeZone` from UTC at the UTC instant `utcMs`. */
  function tzOffsetMs(utcMs, timeZone) {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric'
    });
    const p = {};
    dtf.formatToParts(new Date(Math.floor(utcMs / 1000) * 1000)).forEach(x => { p[x.type] = x.value; });
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return asUtc - Math.floor(utcMs / 1000) * 1000;
  }

  /** Convert a wall-clock time in an IANA zone to a UTC timestamp (ms). */
  function zonedTimeToUtcMs(y, mo, d, h, mi, timeZone) {
    const naive = Date.UTC(y, mo - 1, d, h, mi);
    try {
      let t = naive - tzOffsetMs(naive, timeZone);
      const off2 = tzOffsetMs(t, timeZone);       // second pass handles DST edges
      t = naive - off2;
      return t;
    } catch (e) {
      return naive - CONFIG.fallbackUtcOffsetMinutes * 60000;
    }
  }

  const TARGET_MS = zonedTimeToUtcMs(CONFIG.date.year, CONFIG.date.month, CONFIG.date.day,
    CONFIG.time.hour, CONFIG.time.minute, CONFIG.timezone);

  function weekdayOfDate(y, m, d) { return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }

  const displayDate = CONFIG.displayDate ||
    (WEEKDAYS_BY_JS_DAY[weekdayOfDate(CONFIG.date.year, CONFIG.date.month, CONFIG.date.day)] + ' ' +
     CONFIG.date.day + ' ' + MONTHS[CONFIG.date.month - 1] + ' ' + CONFIG.date.year);
  const namesText = CONFIG.groom + ' & ' + CONFIG.bride;

  let toastTimer;
  function toast(msg) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  /* ======================================================================
     3. PAGE FEATURES
     ====================================================================== */

  /* ---- 3.1 Bind CONFIG values into the markup ---- */
  function bindConfig() {
    const map = {
      groom: CONFIG.groom, bride: CONFIG.bride, names: namesText, venue: CONFIG.venue,
      displayDate, displayTime: CONFIG.displayTime,
      shortDate: CONFIG.date.day + ' · ' + pad2(CONFIG.date.month) + ' · ' + CONFIG.date.year
    };
    $$('[data-bind]').forEach(el => { const v = map[el.dataset.bind]; if (v != null) el.textContent = v; });
    const mt = $('.section--calendar .section__title');
    if (mt) mt.textContent = MONTHS[CONFIG.date.month - 1] + ' ' + CONFIG.date.year;
    document.title = L ? L.title(CONFIG.groom, CONFIG.bride) : 'ليلتنا | دعوة زفاف ' + CONFIG.groom + ' و' + CONFIG.bride;
  }

  /* ---- 3.3 Word-by-word reveal for the invitation message ---- */
  function splitMessageWords() {
    const root = $('#message-text'); if (!root) return;
    let i = 0;
    $$('p', root).forEach(p => {
      Array.from(p.childNodes).forEach(node => {
        if (node.nodeType === 3) {
          const frag = document.createDocumentFragment();
          node.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w'; w.style.setProperty('--i', i++); w.textContent = part; frag.appendChild(w);
          });
          p.replaceChild(frag, node);
        } else if (node.nodeType === 1) {
          node.classList.add('w'); node.style.setProperty('--i', i++);
        }
      });
    });
  }

  let revealStarted = false;
  function startReveals() {
    if (revealStarted) return; revealStarted = true;
    const targets = $$('.reveal, #message-text, .gal, .section--venue');
    if (!('IntersectionObserver' in window)) { targets.forEach(t => t.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add(e.target.classList.contains('section--venue') ? 'in-view' : 'in'); io.unobserve(e.target); } });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(t => io.observe(t));
  }

  /* ---- 3.4 Live countdown ---- */
  function initCountdown() {
    const els = { d: $('#cd-days'), h: $('#cd-hours'), m: $('#cd-minutes'), s: $('#cd-seconds') };
    const last = {};
    function set(k, val) {
      const txt = pad2(val);
      if (last[k] === txt) return; last[k] = txt;
      els[k].textContent = txt;
      if (!reduceMotion && k !== 'd') { els[k].classList.remove('tick'); void els[k].offsetWidth; els[k].classList.add('tick'); }
    }
    function done() {
      const sec = $('#countdown-section'); sec.classList.add('is-celebrating');
      const msg = $('#countdown-done'); msg.innerHTML = CONFIG.text.countdownDone + ' ' + heartHTML; msg.hidden = false;
    }
    function tick() {
      const diff = TARGET_MS - Date.now();
      if (diff <= 0) { set('d', 0); set('h', 0); set('m', 0); set('s', 0); done(); return; }
      const s = Math.floor(diff / 1000);
      set('d', Math.floor(s / 86400)); set('h', Math.floor(s % 86400 / 3600));
      set('m', Math.floor(s % 3600 / 60)); set('s', s % 60);
      setTimeout(tick, 1000 - (Date.now() % 1000) + 5);   // stay aligned to real seconds
    }
    tick();
  }

  /* ---- 3.5 Calendar (month of the event) ---- */
  function initCalendar() {
    const { year, month, day } = CONFIG.date;
    const root = $('#calendar'); if (!root) return;
    const grid = document.createElement('div'); grid.className = 'cal-grid';
    WEEKDAYS_SAT_FIRST.forEach(n => { const c = document.createElement('div'); c.className = 'cal-dow'; c.textContent = n; grid.appendChild(c); });
    const offset = L ? weekdayOfDate(year, month, 1) : (weekdayOfDate(year, month, 1) + 1) % 7;          // Saturday-first week
    const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    for (let i = 0; i < offset; i++) grid.appendChild(document.createElement('div'));
    const note = $('#calendar-note');
    for (let d = 1; d <= count; d++) {
      if (d === day) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'cal-day cal-day--event'; b.textContent = d;
        b.setAttribute('aria-label', d + ' ' + MONTHS[month - 1] + ' ' + year + ' — ' + CONFIG.text.eventNote);
        b.addEventListener('click', () => {
          note.classList.remove('is-plain'); note.innerHTML = CONFIG.text.eventNote + ' ' + heartHTML;
          note.classList.remove('show'); void note.offsetWidth; note.classList.add('show');
        });
        grid.appendChild(b);
      } else {
        const s = document.createElement('div'); s.className = 'cal-day'; s.textContent = d; grid.appendChild(s);
      }
    }
    root.appendChild(grid);
  }

  /* ---- 3.8 Background music (starts at once, or on the first touch if the browser blocks autoplay) ---- */
  function initMusic() {
    const audio = $('#bgm'); if (!audio) return;
    audio.volume = CONFIG.music.volume;
    audio.src = CONFIG.music.src;
    let resumeAfterHidden = false;
    const tryPlay = () => { const p = audio.play(); return p && p.then ? p.then(() => true, () => false) : Promise.resolve(true); };
    // 1) try immediately; 2) if the browser blocks it, retry on the first real gesture (touch/click/key).
    tryPlay().then(ok => {
      if (ok) return;
      const evs = ['touchend', 'pointerup', 'click', 'keydown'];
      const off = () => evs.forEach(n => window.removeEventListener(n, retry, true));
      function retry() { tryPlay().then(done => { if (done) off(); }); }
      evs.forEach(n => window.addEventListener(n, retry, { capture: true, passive: true }));
    });
    document.addEventListener('visibilitychange', () => {   // pause in background, resume on return
      if (document.hidden && !audio.paused) { resumeAfterHidden = true; audio.pause(); }
      else if (!document.hidden && resumeAfterHidden) { resumeAfterHidden = false; audio.play().catch(() => {}); }
    });
  }

  /* ---- 3.9 RSVP ---- */
  function initRSVP() {
    const form = $('#rsvp-form'); if (!form) return;
    const nameEl = $('#rsvp-name');
    const errs = { name: $('#err-name'), attendance: $('#err-attendance') };
    const setErr = (k, msg) => { errs[k].textContent = msg; const f = errs[k].closest('.field'); if (f) f.classList.toggle('has-error', !!msg); };
    const attendance = () => { const c = form.querySelector('input[name="attendance"]:checked'); return c ? c.value : ''; };

    form.addEventListener('change', e => {
      if (e.target.name === 'attendance') {
        setErr('attendance', '');
      }
    });
    nameEl.addEventListener('input', () => setErr('name', ''));

    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = nameEl.value.trim().replace(/\s+/g, ' ');
      const att = attendance();
      let ok = true, first = null;
      if (name.length < 2) { setErr('name', L ? L.nameErr : 'يرجى كتابة الاسم'); ok = false; first = first || nameEl; } else setErr('name', '');
      if (!att) { setErr('attendance', L ? L.attErr : 'يرجى اختيار تأكيد الحضور'); ok = false; first = first || form.querySelector('input[name="attendance"]'); } else setErr('attendance', '');
      if (!ok) { first && first.focus(); return; }

      const record = { name, attending: att === 'yes', submittedAt: new Date().toISOString() };
      try {                                                        // device-local copy only
        const all = JSON.parse(localStorage.getItem('laylatna:rsvp') || '[]'); all.push(record);
        localStorage.setItem('laylatna:rsvp', JSON.stringify(all));
      } catch (err) { /* storage unavailable: ignore */ }
      if (CONFIG.rsvpEndpoint) {
        fetch(CONFIG.rsvpEndpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(record) }).catch(() => {});
      }
      sendToTelegram(record);
      if (window.InviteStore) window.InviteStore.afterRsvp(record, CONFIG);
      showConfirmation(record);
    });
  }

  function sendToTelegram(r) {
    const t = CONFIG.telegram; if (!t || !t.token || !t.chatId) return;
    const when = new Date(r.submittedAt).toLocaleString(L ? L.locale : 'ar-EG', { timeZone: CONFIG.timezone, dateStyle: 'medium', timeStyle: 'short' });
    const text = L ? ((r.attending ? L.tgYes : L.tgNo) + '\n' + L.tgName + r.name + '\n🕒 ' + when + '\n' + L.tgWed + CONFIG.groom + L.tgAnd + CONFIG.bride) : (r.attending ? '✅ تأكيد حضور' : '❌ اعتذار عن الحضور') + '\n👤 الاسم: ' + r.name + '\n🕒 ' + when + '\n💍 زفاف ' + CONFIG.groom + ' و' + CONFIG.bride;
    try {
      fetch('https://api.telegram.org/bot' + t.token + '/sendMessage', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: t.chatId, text }), keepalive: true
      }).catch(() => {});
    } catch (err) { /* never block the guest's confirmation */ }
  }

  function showConfirmation(r) {
    const form = $('#rsvp-form'), box = $('#rsvp-confirm');
    const title = $('#confirm-title'); title.textContent = L ? L.thanks(r.name) : 'شكراً لكم يا ' + r.name;
    const text = $('#confirm-text');
    if (r.attending) {
      text.innerHTML = (L ? L.yes : 'تم استلام تأكيد حضوركم بكل سرور. بانتظاركم في ليلة العمر ') + heartHTML;
    } else {
      text.innerHTML = (L ? L.no : 'وصلنا اعتذاركم، ونتمنى لكم كل الخير ') + heartHTML;
    }
    form.hidden = true; box.hidden = false; box.focus({ preventScroll: true });
    box.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
  }

  /* ======================================================================
     4. VEIL — white welcome screen; the tap that opens it also starts the music
     ====================================================================== */
  let opened = false;
  function openInvitation() {
    if (opened) return; opened = true;
    const veil = $('#veil'); const page = $('#invitation');
    document.documentElement.classList.remove('is-locked');
    window.scrollTo(0, 0);
    veil.classList.add('is-open');
    page.classList.add('is-in');
    startReveals();
    setTimeout(() => { veil.hidden = true; }, reduceMotion ? 50 : 2700);
  }

  function initVeil() {
    const btn = $('#veil-btn'); if (!btn) return;
    document.documentElement.classList.add('is-locked');
    btn.addEventListener('click', () => { startMusic(); openInvitation(); });
    document.fonts && document.fonts.load('400 20px Amiri').then(() => document.documentElement.classList.add('fonts-ready'), () => document.documentElement.classList.add('fonts-ready'));
    setTimeout(() => document.documentElement.classList.add('fonts-ready'), 2500);
  }

  /* Music is started by the opening tap (browsers only allow sound after a gesture). */
  let startMusic = () => {};
  function initMusic2() {
    const audio = $('#bgm'); if (!audio) return;
    audio.volume = CONFIG.music.volume; audio.src = CONFIG.music.src;
    let resume = false;
    startMusic = () => { const p = audio.play(); p && p.catch && p.catch(() => {}); };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !audio.paused) { resume = true; audio.pause(); }
      else if (!document.hidden && resume) { resume = false; audio.play().catch(() => {}); }
    });
  }


  /* ======================================================================
     6. SAGE EXTRAS — petals, romantic hearts/sparkles, golden dust, parallax
     ====================================================================== */
  const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.5c2 0 3.6 1.1 4.6 2.7h2c1-1.6 2.6-2.7 4.6-2.7 3.7 0 5.5 3.9 4 7.3C19.5 16.4 12 21 12 21z"/></svg>';
  const rr = (a, b) => a + Math.random() * (b - a);
  function sageExtras() {
    if (reduceMotion) return;
    const hero = $('#hero');
    if (hero) {                                        // falling petals
      for (let i = 0; i < 14; i++) {
        const p = document.createElement('i'); p.className = 'petal';
        p.style.cssText = '--l:' + rr(0, 100).toFixed(1) + '%;--x:' + rr(-60, 60).toFixed(0) + 'px;--t:' + rr(9, 17).toFixed(1) + 's;--w:' + rr(0, 9).toFixed(1) + 's';
        hero.appendChild(p);
      }
    }
    const fx = $('.cpl__fx');
    if (fx) {                                          // romantic hearts + sparkles around the couple
      const cols = ['#e58aa3', '#f0a9bb', '#d96a89', '#e9c27a'];
      for (let i = 0; i < 14; i++) {
        const h = document.createElement('i'); h.className = 'hrt'; h.innerHTML = HEART;
        h.style.cssText = '--l:' + rr(30, 68).toFixed(0) + '%;--t:' + rr(22, 46).toFixed(0) + '%;--s:' + rr(12, 28).toFixed(0) + 'px;--c:' + cols[i % cols.length] + ';--x:' + rr(-46, 46).toFixed(0) + 'px;--r:' + rr(-28, 28).toFixed(0) + 'deg;--d:' + rr(4.5, 7.5).toFixed(1) + 's;--w:' + rr(0, 6).toFixed(1) + 's';
        fx.appendChild(h);
      }
      for (let i = 0; i < 12; i++) {
        const k = document.createElement('i'); k.className = 'spk';
        k.style.cssText = '--l:' + rr(6, 92).toFixed(0) + '%;--t:' + rr(8, 80).toFixed(0) + '%;--s:' + rr(8, 18).toFixed(0) + 'px;--d:' + rr(2.2, 4).toFixed(1) + 's;--w:' + rr(0, 4).toFixed(1) + 's';
        fx.appendChild(k);
      }
    }
    const dust = document.createElement('div'); dust.className = 'fx'; dust.setAttribute('aria-hidden', 'true');   // golden dust across the whole page
    for (let i = 0; i < 12; i++) { const d = document.createElement('i'); d.style.cssText = '--l:' + rr(0, 100).toFixed(0) + '%;--s:' + rr(5, 11).toFixed(0) + 'px;--x:' + rr(-50, 50).toFixed(0) + 'px;--t:' + rr(12, 22).toFixed(1) + 's;--w:' + rr(0, 14).toFixed(1) + 's'; dust.appendChild(d); }
    document.body.appendChild(dust);
    const bg = $('.hero__bg'); let tick = false;       // parallax on the leaf frame
    if (bg) window.addEventListener('scroll', () => {
      if (tick) return; tick = true;
      requestAnimationFrame(() => { const y = window.scrollY; if (y < window.innerHeight * 1.3) bg.style.translate = '0 ' + (y * .22).toFixed(1) + 'px'; tick = false; });
    }, { passive: true });
  }
  function drawLeafFrame() {            // everything below is drawn in code (no images)
    const cv = $('#leafc'), hero = $('#hero'); if (!cv || !window.drawSageLeaves || !hero) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(560, Math.min(1000, Math.round(hero.clientWidth * dpr * 1.2)));
    cv.width = w; window.drawSageLeaves(cv, 1000 * hero.clientHeight / Math.max(1, hero.clientWidth));
  }
  function drawArt() {
    const g = $('#garland'), w = $('#wreath'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (g && window.drawSageGarland) { g.width = Math.max(800, Math.min(1600, Math.round(g.parentNode.clientWidth * dpr * 1.2))); window.drawSageGarland(g); }
    if (w && window.drawSageWreath) { w.width = Math.max(520, Math.min(900, Math.round(340 * dpr * 1.2))); window.drawSageWreath(w); }
  }
  function drawAll() { drawLeafFrame(); drawArt(); }
  (function () { let t; const again = () => { clearTimeout(t); t = setTimeout(drawAll, 250); };
    window.addEventListener('load', again); window.addEventListener('resize', again); if (document.fonts && document.fonts.ready) document.fonts.ready.then(again); })();
  function calStagger() { $$('.cal-day').forEach((d, i) => d.style.setProperty('--i', i)); }

  /* ======================================================================
     5. INIT
     ====================================================================== */
  function init() {
    bindConfig(); drawAll(); sageExtras(); splitMessageWords(); initCalendar(); calStagger(); initCountdown(); initRSVP(); initMusic2(); initVeil();
    $$('img[data-photo]').forEach(img => {            // photos from the web: hide gracefully if one fails to load
      img.addEventListener('error', () => img.closest('.photo') && img.closest('.photo').classList.add('is-missing'));
    });
    window.Laylatna = { CONFIG, TARGET_MS, zonedTimeToUtcMs, openInvitation };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

