/* lang-en.js — English version of a template. Active only when the link has "l":"en" (or ?lang=en for demos).
   Sets window.I18N (null for Arabic), flips the page to LTR, and translates the static text. */
(function () {
  'use strict';
  var en = false;
  try {
    var qs = new URLSearchParams(location.search);
    if (qs.get('lang') === 'en') en = true;
    var q = qs.get('d');
    if (window.InviteRaw) en = window.InviteRaw.l === 'en';
    else if (q) {
      var s = q.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
      var bin = atob(s), by = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) by[i] = bin.charCodeAt(i);
      en = JSON.parse(new TextDecoder().decode(by)).l === 'en';
    }
  } catch (e) {}
  if (!en) { window.I18N = null; return; }

  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  window.I18N = {
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    days: DAYS, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    time: function (h, m) { return ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM'); },
    text: { countdownDone: 'Today is our big day', eventNote: 'The night of a lifetime', musicError: 'Unable to play the music' },
    nameErr: 'Please write your name', attErr: 'Please choose your answer',
    title: function (g, b) { return g + ' & ' + b + ' | Wedding Invitation'; },
    thanks: function (n) { return 'Thank you, ' + n; },
    yes: 'Your confirmation has been received with joy. We look forward to seeing you on our special night ',
    no: 'We received your apology and wish you all the best ',
    tgYes: '✅ Attending', tgNo: '❌ Declined', tgName: '👤 Name: ', tgWed: '💍 Wedding of ', tgAnd: ' & ',
    demo: { g: 'Ahmad', b: 'Sara', v: 'Al Jazeera Hall', gf: 'Mohammad Mahmoud', bf: 'Khaled Taha' },
    kicker: 'The Wedding Celebration', locale: 'en-GB'
  };
  var D = {
    'دعوة فرح': 'Wedding Invitation', 'دعوة زفاف': 'Wedding Invitation', 'افتح الدعوة': 'Open the invitation',
    'المسوا الختم لفتح الدعوة': 'Touch the seal to open the invitation', 'اضغط على الختم لفتح الدعوة': 'Tap the seal to open the invitation',
    'بقلوبٍ مليئة بالحب': 'With hearts full of love',
    'بقلوبٍ يملؤها الحب والفرح، وبأجمل الأمنيات، يسعدنا دعوتكم لمشاركتنا أجمل لحظات العمر، في ليلة ننتظرها بكل شوق، لتكتمل سعادتنا بوجودكم معنا.': 'With hearts full of love and joy, and with our warmest wishes, we are delighted to invite you to share the most beautiful moments of our lives, on a night we have long awaited, so that our happiness is complete with you by our side.',
    'بقلوبٍ يملؤها الحب والفرح، وبأجمل الأمنيات، يسعدنا دعوتكم لمشاركتنا أجمل لحظات العمر، في ليلة ننتظرها بكل شوق، لتكتمل سعادتنا بوجودكم بيننا.': 'With hearts full of love and joy, and with our warmest wishes, we are delighted to invite you to share the most beautiful moments of our lives, on a night we have long awaited, so that our happiness is complete with you among us.',
    'يسعدنا ويشرّفنا أن ندعوكم، مع عائلتينا الكريمتين، لمشاركتنا أجمل لحظات العمر في ليلة ننتظرها بكل شوق، لتكتمل سعادتنا بوجودكم معنا.': 'We are honored to invite you, together with our dear families, to share the most beautiful moments of our lives on a night we have long awaited, so that our happiness is complete with you by our side.',
    'حضوركم فرحتنا، ومشاركتكم أجمل ذكرياتنا': 'Your presence is our joy, and sharing it with you is our most beautiful memory',
    'حضوركم فرحتنا، ومشاركتكم أجمل ذكرياتنا.': 'Your presence is our joy, and sharing it with you is our most beautiful memory.',
    'بكل الحب،': 'With all our love,', 'و': '&',
    'العدّ التنازلي': 'Countdown', 'لليلة العمر': 'to the night of a lifetime',
    'يوم': 'Days', 'ساعة': 'Hours', 'دقيقة': 'Minutes', 'ثانية': 'Seconds', 'اليوم يوم فرحتنا': 'Today is our big day',
    'تفاصيل الحفل': 'Event Details', 'التاريخ': 'Date', 'الوقت': 'Time', 'المكان': 'Venue', 'ضعوا الموعد في تقويمكم': 'Add the date to your calendar',
    'يسعدنا معرفة حضوركم': 'We would love to know if you will attend', 'تأكيد الحضور': 'RSVP', 'الاسم': 'Name',
    'سأحضر بإذن الله': 'I will attend, God willing', 'أعتذر عن الحضور': 'Sorry, I cannot attend', 'إرسال التأكيد': 'Send RSVP',
    'صُنعت بكل حب بواسطة': 'Made with love by', 'ليلتنا': 'LAYLATNA', 'دعوات الأفراح': 'Wedding Invitations', 'لطلب تصميم دعوة مثل هذه،': 'To order a design like this,', 'تواصل معي على واتساب': 'message me on WhatsApp',
    'اكتب اسمك الكريم': 'Write your name', 'العروسان': 'The couple', 'تشغيل أو إيقاف الموسيقى': 'Toggle music', 'مقدمة الدعوة': 'Invitation intro',
    'باقة ورد أبيض': 'Wedding flowers', 'قلب': 'Heart', 'العروسان يرقصان في قاعة ملكية تحت ثريا من الكريستال': 'The couple dancing in a royal hall under a crystal chandelier',
    'يسعدنا دعوتكم لمشاركتنا أجمل لحظات العمر': 'We are delighted to invite you to share the most beautiful moments of our lives',
    'يسعدنا دعوتكم لمشاركتنا أجمل لحظات العمر.': 'We are delighted to invite you to share the most beautiful moments of our lives.',
    'لأجمل يوم في حياتنا': 'To the most special day of our lives', 
    'نتشرّف بدعوتكم لحضور حفل زفافنا': 'We joyfully invite you to our wedding'
  };
  var root = document.documentElement; root.lang = 'en'; root.dir = 'ltr'; root.classList.add('lang-en');
  function norm(t) { return t.replace(/\s+/g, ' ').trim(); }
  var tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, list = [];
  while ((n = tw.nextNode())) { var p = n.parentNode; if (p && /^(SCRIPT|STYLE)$/.test(p.nodeName)) continue; list.push(n); }
  list.forEach(function (t) { var k = norm(t.nodeValue); if (D[k]) t.nodeValue = t.nodeValue.replace(k, D[k]); });
  document.querySelectorAll('[alt],[placeholder],[aria-label],[title]').forEach(function (e) {
    ['alt', 'placeholder', 'aria-label', 'title'].forEach(function (a) { var v = e.getAttribute(a); if (v && D[norm(v)]) e.setAttribute(a, D[norm(v)]); });
  });
  var md = document.querySelector('meta[name=description]'); if (md) md.setAttribute('content', D[norm(md.content)] || 'We are delighted to invite you to our wedding');
  document.querySelectorAll('.bismillah').forEach(function (e) { e.setAttribute('lang', 'ar'); e.setAttribute('dir', 'rtl'); });
  var st = document.createElement('style');
  st.textContent = 'html.lang-en body{text-align:left}html.lang-en [class*=names],html.lang-en .section,html.lang-en main{text-align:center}html.lang-en .bismillah{direction:rtl}html.lang-en .cal-grid{direction:ltr}html.lang-en .btn,html.lang-en label,html.lang-en input,html.lang-en textarea{font-family:inherit}';
  document.head.appendChild(st);
})();
