/* =========================================================================
   LAYLATNA — wedding invitation logic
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

    music: { src: 'kalimat.mp3', volume: 0.55 },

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
    document.title = L ? L.title(CONFIG.groom, CONFIG.bride) : 'ليلتنا | دعوة زفاف ' + CONFIG.groom + ' و' + CONFIG.bride;
    const mt = $('.section--calendar .section__title');
    if (mt) mt.textContent = MONTHS[CONFIG.date.month - 1] + ' ' + CONFIG.date.year;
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
    const targets = $$('.reveal, #message-text');
    if (!('IntersectionObserver' in window)) { targets.forEach(t => t.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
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
    setTimeout(() => { veil.hidden = true; }, reduceMotion ? 50 : 1300);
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
     5. INIT
     ====================================================================== */
  function init() {
    bindConfig(); splitMessageWords(); initCountdown(); initCalendar(); initRSVP(); initMusic2(); initVeil();
    $$('img[data-photo]').forEach(img => {            // photos from the web: hide gracefully if one fails to load
      img.addEventListener('error', () => img.closest('.photo') && img.closest('.photo').classList.add('is-missing'));
    });
    window.Laylatna = { CONFIG, TARGET_MS, zonedTimeToUtcMs, openInvitation };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

;(function(){
  var MID='<svg class="mid" viewBox="0 0 76 36" aria-hidden="true"><g fill="none" stroke="#b8975a" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M38 2l13 16-13 16-13-16Z" fill="#fffdf8"/><path d="M38 9l8 9-8 9-8-9Z"/><path d="M25 18c-6 0-10-4-14-8M25 18c-6 0-10 4-14 8M51 18c6 0 10-4 14-8M51 18c6 0 10 4 14 8"/></g><g fill="#b8975a"><circle cx="38" cy="18" r="2.2"/><circle cx="8" cy="18" r="1.8"/><circle cx="68" cy="18" r="1.8"/><circle cx="11" cy="10" r="1.3"/><circle cx="11" cy="26" r="1.3"/><circle cx="65" cy="10" r="1.3"/><circle cx="65" cy="26" r="1.3"/></g></svg>';
  function ob(){
    var hero=document.querySelector('main.page > #hero, main.page > .hero'); if(!hero) return;
    var targets=[hero, hero.nextElementSibling]; // top and bottom border of the couple's section
    var io='IntersectionObserver' in window ? new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.6}) : null;
    targets.forEach(function(s){
      if(!s||s.querySelector(':scope > .orn-div')) return;
      var d=document.createElement('div'); d.className='orn-div'; d.setAttribute('aria-hidden','true');
      d.innerHTML='<i class="ln l"></i>'+MID+'<i class="ln r"></i>';
      s.insertBefore(d,s.firstChild); io?io.observe(d):d.classList.add('in');
    });
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',ob):ob();
})();
