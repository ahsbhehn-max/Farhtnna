document.addEventListener("DOMContentLoaded", () => {
  const bgMusic = document.getElementById("bgMusic");
  const audioToggle = document.getElementById("audioToggle");
  const audioText = document.getElementById("audioText");
  const eqBars = document.getElementById("eqBars");

  // تأكد من تطابق حالة الأحرف مع اسم الملف المرفوع على الاستضافة: Aidfeter.mp3
  const TRACK_SRC = "Aidfeter.mp3";
  let userPaused = false;
  let wantPlay = true;

  // لا نحذف src ولا نستدعي load() إذا كان محمّلاً من HTML حتى لا ينقطع التحميل المسبق
  if (!bgMusic.getAttribute("src")) {
    bgMusic.src = TRACK_SRC;
  }
  bgMusic.loop = true;

  function updateAudioUI(playing, customText = "") {
    audioText.textContent = customText || (playing ? "إيقاف" : "تشغيل");
    eqBars.classList.toggle("playing", playing);
  }

  function removeUnlockListeners() {
    window.removeEventListener("click", unlockOnFirstTap);
    window.removeEventListener("touchend", unlockOnFirstTap);
  }

  function tryPlayMusic(fromUserGesture = false) {
    if (userPaused) return;
    wantPlay = true;

    if (bgMusic.error) {
      bgMusic.load();
    }

    if (!bgMusic.paused) {
      updateAudioUI(true);
      removeUnlockListeners();
      return;
    }

    const attempt = bgMusic.play();
    if (attempt && typeof attempt.then === "function") {
      attempt
        .then(() => {
          updateAudioUI(true);
          removeUnlockListeners();
        })
        .catch((err) => {
          if (err && err.name === "NotAllowedError") {
            updateAudioUI(false, "تشغيل");
          } else if (err && err.name === "AbortError") {
            return;
          } else if (fromUserGesture) {
            updateAudioUI(false, "إعادة المحاولة");
          } else {
            updateAudioUI(false, "تشغيل");
          }
        });
    }
  }

  function unlockOnFirstTap(e) {
    if (e.target.closest("#audioToggle")) return;
    if (userPaused) {
      removeUnlockListeners();
      return;
    }
    if (bgMusic.paused) {
      tryPlayMusic(true);
    } else {
      removeUnlockListeners();
    }
  }

  bgMusic.addEventListener("playing", () => {
    updateAudioUI(true);
    removeUnlockListeners();
  });
  bgMusic.addEventListener("pause", () => updateAudioUI(false));
  bgMusic.addEventListener("waiting", () => {
    if (wantPlay && !userPaused) {
      audioText.textContent = "جاري التحميل...";
    }
  });
  bgMusic.addEventListener("error", () => {
    wantPlay = false;
    updateAudioUI(false, "الصوت غير متاح");
  });

  if (!bgMusic.paused) {
    updateAudioUI(true);
  } else {
    tryPlayMusic(false);
    window.addEventListener("click", unlockOnFirstTap, { passive: true });
    window.addEventListener("touchend", unlockOnFirstTap, { passive: true });
  }

  audioToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!bgMusic.paused) {
      userPaused = true;
      wantPlay = false;
      removeUnlockListeners();
      bgMusic.pause();
      updateAudioUI(false);
    } else {
      userPaused = false;
      tryPlayMusic(true);
    }
  });

  // تاريخ عيد الفطر السعيد 2027: 9 مارس 2027
  const targetDate = new Date("2027-03-09T00:00:00").getTime();
  const countdownActive = document.getElementById("countdownActive");
  const eidWelcome = document.getElementById("eidWelcome");
  const els = {
    days: document.getElementById("days"),
    hours: document.getElementById("hours"),
    minutes: document.getElementById("minutes"),
    seconds: document.getElementById("seconds"),
    daysBar: document.getElementById("daysBar"),
    hoursBar: document.getElementById("hoursBar"),
    minutesBar: document.getElementById("minutesBar"),
    secondsBar: document.getElementById("secondsBar")
  };
  const prevValues = { days: null, hours: null, minutes: null, seconds: null };
  let countdownTimer = null;

  function setAnimatedDigit(key, value) {
    const formatted = String(value).padStart(2, "0");
    if (prevValues[key] === formatted) return;
    const el = els[key];
    el.textContent = formatted;
    if (prevValues[key] !== null) {
      const wrap = el.parentElement;
      const card = el.closest(".time-card");
      if (wrap) {
        wrap.classList.remove("digit-pop");
        void wrap.offsetWidth;
        wrap.classList.add("digit-pop");
      }
      if (card) {
        card.classList.remove("card-tick");
        void card.offsetWidth;
        card.classList.add("card-tick");
      }
    }
    prevValues[key] = formatted;
  }

  let burstTriggered = false;
  function updateCountdown() {
    const diff = targetDate - Date.now();
    if (diff <= 0) {
      countdownActive.classList.add("hidden");
      eidWelcome.classList.remove("hidden");
      if (countdownTimer) clearInterval(countdownTimer);
      if (!burstTriggered) {
        burstTriggered = true;
        spawnCelebrationBurst();
      }
      return;
    }
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff / 3600000) % 24);
    const minutes = Math.floor((diff / 60000) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    setAnimatedDigit("days", days);
    setAnimatedDigit("hours", hours);
    setAnimatedDigit("minutes", minutes);
    setAnimatedDigit("seconds", seconds);
    els.daysBar.style.width = `${Math.max(4, Math.min(100, (1 - days / 365) * 100))}%`;
    els.hoursBar.style.width = `${((24 - hours) / 24) * 100}%`;
    els.minutesBar.style.width = `${((60 - minutes) / 60) * 100}%`;
    els.secondsBar.style.width = `${((60 - seconds) / 60) * 100}%`;
  }

  const dhikrList = [
    "الله أكبر",
    "الله أكبر ولله الحمد",
    "الحمد لله",
    "سبحان الله",
    "لا إله إلا الله",
    "أستغفر الله",
    "اللهم صلِّ على محمد"
  ];
  const STORAGE_KEY = "liltana_eid_2027_tasbeeh_v1";
  const RING_CIRCUMFERENCE = 2 * Math.PI * 58;
  let state = { activeIdx: 0, counts: dhikrList.map(() => 0), total: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.counts) && saved.counts.length === dhikrList.length) {
      state = {
        activeIdx: Number.isInteger(saved.activeIdx) && saved.activeIdx >= 0 && saved.activeIdx < dhikrList.length ? saved.activeIdx : 0,
        counts: saved.counts.map((n) => Math.max(0, Number(n) || 0)),
        total: Math.max(0, Number(saved.total) || 0)
      };
    }
  } catch {}

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  const dhikrChipsEl = document.getElementById("dhikrChips");
  const activeDhikrText = document.getElementById("activeDhikrText");
  const tasbeehBtn = document.getElementById("tasbeehBtn");
  const tasbeehCountEl = document.getElementById("tasbeehCount");
  const dhikrCurrentTotalEl = document.getElementById("dhikrCurrentTotal");
  const grandTotalEl = document.getElementById("grandTotal");
  const ringProgress = document.getElementById("ringProgress");
  const tasbeehFeedback = document.getElementById("tasbeehFeedback");
  const resetCurrentBtn = document.getElementById("resetCurrentBtn");
  const resetAllBtn = document.getElementById("resetAllBtn");
  ringProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);

  function renderChips() {
    dhikrChipsEl.innerHTML = "";
    dhikrList.forEach((phrase, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dhikr-chip" + (idx === state.activeIdx ? " active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(idx === state.activeIdx));
      btn.textContent = phrase;
      btn.addEventListener("click", () => {
        state.activeIdx = idx;
        tasbeehFeedback.textContent = "";
        saveState();
        renderChips();
        renderTasbeeh();
      });
      dhikrChipsEl.appendChild(btn);
    });
  }

  function renderTasbeeh() {
    const current = state.counts[state.activeIdx];
    const cycleCount = current === 0 ? 0 : (current % 33 === 0 ? 33 : current % 33);
    const offset = RING_CIRCUMFERENCE * (1 - cycleCount / 33);
    activeDhikrText.textContent = dhikrList[state.activeIdx];
    tasbeehCountEl.textContent = String(cycleCount);
    dhikrCurrentTotalEl.textContent = String(current);
    grandTotalEl.textContent = String(state.total);
    ringProgress.style.strokeDashoffset = String(offset);
  }

  let feedbackTimeout = null;
  tasbeehBtn.addEventListener("click", () => {
    state.counts[state.activeIdx] += 1;
    state.total += 1;
    const current = state.counts[state.activeIdx];
    saveState();
    renderTasbeeh();
    if (navigator.vibrate) { try { navigator.vibrate(15); } catch {} }
    tasbeehBtn.classList.remove("tap-ripple");
    void tasbeehBtn.offsetWidth;
    tasbeehBtn.classList.add("tap-ripple");
    if (current % 33 === 0) {
      const completedIdx = state.activeIdx;
      clearTimeout(feedbackTimeout);
      tasbeehFeedback.textContent = `ما شاء الله! أتممت 33 تكبيرة من «${dhikrList[completedIdx]}»`;
      feedbackTimeout = setTimeout(() => {
        if (state.activeIdx !== completedIdx) return;
        state.activeIdx = (completedIdx + 1) % dhikrList.length;
        tasbeehFeedback.textContent = "ننتقل إلى الذكر التالي";
        saveState();
        renderChips();
        renderTasbeeh();
        feedbackTimeout = setTimeout(() => { tasbeehFeedback.textContent = ""; }, 1800);
      }, 900);
    }
  });

  resetCurrentBtn.addEventListener("click", () => {
    state.counts[state.activeIdx] = 0;
    tasbeehFeedback.textContent = "تم تصفير عداد الذكر الحالي";
    saveState();
    renderTasbeeh();
    clearTimeout(feedbackTimeout);
    feedbackTimeout = setTimeout(() => { tasbeehFeedback.textContent = ""; }, 2000);
  });

  resetAllBtn.addEventListener("click", () => {
    clearTimeout(feedbackTimeout);
    state.activeIdx = 0;
    state.counts = dhikrList.map(() => 0);
    state.total = 0;
    tasbeehFeedback.textContent = "تم تصفير جميع العدادات والعودة إلى أول ذكر";
    saveState();
    renderChips();
    renderTasbeeh();
    feedbackTimeout = setTimeout(() => { tasbeehFeedback.textContent = ""; }, 2000);
  });

  renderChips();
  renderTasbeeh();

  const duas = [
    "تقبّل الله منا ومنكم صالح الأعمال، وأعاد علينا وعليكم عيد الفطر السعيد بالخير واليُمن والبركات.",
    "اللهم اجعل هذا العيد فرحةً لا تزول، وفرجاً قريباً، وطمأنينةً تملأ القلوب والبيوت.",
    "كل عام وأنتم إلى الله أقرب، وعلى طاعته أدوم، وعيدكم مبارك سعيد بإذن الله.",
    "اللهم بارك لنا ولأحبتنا في أيام العيد، وارزقنا الصحة والعافية والسعادة الدائمة.",
    "اللهم ارحم أحبتنا الذين غادرونا، واجعل عيدهم في الجنة أجمل، واجمعنا بهم في الفردوس الأعلى.",
    "يا رب إن في قلوبنا أمانٍ وأدعية فحققها لنا، وأتمّ فرحتنا في هذا العيد المبارك.",
    "اللهم أدم علينا نعمة المحبة والصلة، ولا تحرم بيوتنا من البهجة والسكينة والرزق الواسع.",
    "عيد فطر سعيد، عساكم من عواده، وأسعد الله قلوبكم في كل حين."
  ];
  let duaIndex = 0;
  const duaText = document.getElementById("duaText");
  const duaFeedback = document.getElementById("duaFeedback");
  document.getElementById("nextDuaBtn").addEventListener("click", () => {
    duaText.style.opacity = "0";
    duaFeedback.textContent = "";
    setTimeout(() => {
      duaIndex = (duaIndex + 1) % duas.length;
      duaText.textContent = duas[duaIndex];
      duaText.style.opacity = "1";
    }, 220);
  });

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  document.getElementById("copyDuaBtn").addEventListener("click", async () => {
    const text = duas[duaIndex];
    try {
      await navigator.clipboard.writeText(text);
      duaFeedback.textContent = "تم نسخ الدعاء بنجاح ✨";
    } catch {
      duaFeedback.textContent = fallbackCopy(text)
        ? "تم نسخ الدعاء بنجاح ✨"
        : "حدّد نص الدعاء وانسخه يدوياً.";
    }
    setTimeout(() => { duaFeedback.textContent = ""; }, 2200);
  });

  const canvas = document.getElementById("dustCanvas");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let sparkles = [];
  let animId = null;

  function initDust() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const count = Math.min(44, Math.max(20, Math.floor(canvas.width / 28)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.2 + 0.6,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -Math.random() * 0.45 - 0.12,
      alpha: Math.random() * 0.55 + 0.2
    }));
  }

  function spawnCelebrationBurst() {
    const cx = canvas.width / 2;
    const cy = Math.min(canvas.height * 0.4, 300);
    for (let i = 0; i < 65; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3.8 + 1.2;
      sparkles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        r: Math.random() * 2.6 + 1,
        life: 1,
        decay: Math.random() * 0.015 + 0.008
      });
    }
  }

  function animateDust() {
    if (document.hidden) {
      animId = null;
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -5) {
        p.y = canvas.height + 5;
        p.x = Math.random() * canvas.width;
      }
      if (p.x < -5) p.x = canvas.width + 5;
      if (p.x > canvas.width + 5) p.x = -5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 232, 158, ${p.alpha})`;
      ctx.fill();
    }
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.04;
      s.life -= s.decay;
      if (s.life <= 0) {
        sparkles.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 243, 180, ${s.life})`;
      ctx.fill();
    }
    animId = requestAnimationFrame(animateDust);
  }

  initDust();
  animateDust();
  updateCountdown();
  if (targetDate > Date.now()) countdownTimer = setInterval(updateCountdown, 1000);
  window.addEventListener("resize", initDust);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !animId) animateDust();
  });
});