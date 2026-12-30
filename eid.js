document.addEventListener("DOMContentLoaded", () => {
  const introScreen = document.getElementById("introScreen");
  const greetingSection = document.getElementById("greetingSection");
  const openBtn = document.getElementById("openBtn");
  const bgMusic = document.getElementById("bgMusic");
  const audioToggle = document.getElementById("audioToggle");
  const audioText = document.getElementById("audioText");
  const eqBars = document.getElementById("eqBars");

  // تأكد من تطابق حالة الأحرف مع اسم الملف المرفوع على الاستضافة: Aidfeter.mp3
  const TRACK_SRC = "Aidfeter.mp3";
  let userPaused = false;
  let wantPlay = true;

  if (!bgMusic.getAttribute("src")) {
    bgMusic.src = TRACK_SRC;
  }
  bgMusic.loop = true;

  function updateAudioUI(playing, customLabel = "") {
    audioText.textContent = customLabel || (playing ? "إيقاف" : "تشغيل");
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
    if (e.target.closest("#audioToggle") || e.target.closest("#openBtn")) return;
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

  // العناصر الخاصة بالتهنئة
  const recipientPrefix = document.getElementById("recipientPrefix");
  const recipientLabel = document.getElementById("recipientLabel");
  const displayRecipient = document.getElementById("displayRecipient");
  const displaySender = document.getElementById("displaySender");
  const displayMessage = document.getElementById("displayMessage");
  const inputRecipient = document.getElementById("inputRecipient");
  const inputSender = document.getElementById("inputSender");
  const inputMessage = document.getElementById("inputMessage");

  const defaultMessage =
    "بكل مشاعر الفرح والمحبة، نهنّئكم بحلول عيد الفطر السعيد، تقبّل الله منا ومنكم صالح الأعمال، وأعاده علينا وعليكم بالخير واليُمن والبركات، وكل عام وأنتم بخير.";
  const defaultAllRecipient = "إلى الجميع";
  const defaultSingleRecipient = "أحبائنا الأعزاء";

  let activeMessage = defaultMessage;
  let typingTimer = null;

  function typeMessage(text) {
    clearInterval(typingTimer);
    displayMessage.textContent = "";
    displayMessage.classList.add("typing-cursor");
    const chars = Array.from(text);
    let index = 0;

    typingTimer = setInterval(() => {
      if (index < chars.length) {
        displayMessage.textContent += chars[index];
        index++;
      } else {
        clearInterval(typingTimer);
        setTimeout(() => {
          displayMessage.classList.remove("typing-cursor");
        }, 900);
      }
    }, 34);
  }

  const modeSingle = document.getElementById("modeSingle");
  const modeAll = document.getElementById("modeAll");
  let isForAll = false;

  function setMode(forAll, keepInput = false) {
    isForAll = forAll;
    if (forAll) {
      modeAll.classList.add("active");
      modeSingle.classList.remove("active");
      recipientLabel.textContent = "المُهدى إليهم (يمكنك تعديل «إلى الجميع»)";
      inputRecipient.placeholder = "مثال: إلى الجميع، أهلي الغاليين، أصدقائي...";
      if (!keepInput && !inputRecipient.value.trim()) {
        inputRecipient.value = defaultAllRecipient;
      }
      recipientPrefix.textContent = "تهنئة عامة";
      displayRecipient.textContent = inputRecipient.value.trim() || defaultAllRecipient;
    } else {
      modeSingle.classList.add("active");
      modeAll.classList.remove("active");
      recipientLabel.textContent = "اسم المُهدى إليه";
      inputRecipient.placeholder = "مثال: أحمد، العائلة الكريمة...";
      if (!keepInput && inputRecipient.value.trim() === defaultAllRecipient) {
        inputRecipient.value = "";
      }
      recipientPrefix.textContent = "إلى الغالي/ة";
      displayRecipient.textContent = inputRecipient.value.trim() || defaultSingleRecipient;
    }
  }

  modeSingle.addEventListener("click", () => setMode(false));
  modeAll.addEventListener("click", () => setMode(true));

  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder();

  function encodeShareData(forAll, toVal, fromVal, msgVal) {
    const cleanTo = forAll && toVal === defaultAllRecipient ? "" : toVal;
    const cleanMsg = msgVal === defaultMessage ? "" : msgVal;
    const parts = [cleanTo, fromVal, cleanMsg];
    while (parts.length && parts[parts.length - 1] === "") {
      parts.pop();
    }
    const raw = parts.join("\x01").replace(/\r\n?/g, "\n");
    const bytes = [forAll ? 1 : 0];

    for (const ch of raw) {
      const cp = ch.codePointAt(0);
      if (cp >= 0x0600 && cp <= 0x066f) {
        bytes.push(0x80 + (cp - 0x0600));
      } else if (cp === 0x01 || cp === 0x0a || (cp >= 0x20 && cp <= 0x7e)) {
        bytes.push(cp);
      } else {
        const utf8 = textEncoder.encode(ch);
        bytes.push(0x02, utf8.length, ...utf8);
      }
    }

    let binary = "";
    for (const b of bytes) binary += String.fromCharCode(b);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeShareData(token) {
    try {
      const padded = token.replace(/-/g, "+").replace(/_/g, "/") +
        "=".repeat((4 - (token.length % 4)) % 4);
      const binary = atob(padded);
      const data = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i);
      if (!data.length) return null;

      const forAll = data[0] === 1;
      let text = "";
      let i = 1;
      while (i < data.length) {
        const b = data[i];
        if (b >= 0x80 && b <= 0xef) {
          text += String.fromCharCode(0x0600 + (b - 0x80));
          i++;
        } else if (b === 0x02) {
          const len = data[i + 1];
          if (i + 2 + len > data.length) return null;
          text += textDecoder.decode(data.slice(i + 2, i + 2 + len));
          i += 2 + len;
        } else {
          text += String.fromCharCode(b);
          i++;
        }
      }

      const parts = text.split("\x01");
      return {
        all: forAll,
        to: parts[0] || "",
        from: parts[1] || "",
        msg: parts[2] || ""
      };
    } catch {
      return null;
    }
  }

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

  async function copyShareText(url, feedbackEl, successMsg) {
    try {
      await navigator.clipboard.writeText(url);
      feedbackEl.textContent = successMsg;
    } catch {
      if (fallbackCopy(url)) {
        feedbackEl.textContent = successMsg;
      } else {
        feedbackEl.textContent = "انسخ الرابط يدوياً: " + url;
      }
    }
  }

  const params = new URLSearchParams(window.location.search);
  const compactToken = params.get("d");
  const isJustCreated = params.get("created") === "1";

  if (compactToken) {
    const decoded = decodeShareData(compactToken);
    if (decoded) {
      if (decoded.to) inputRecipient.value = decoded.to;
      else if (decoded.all) inputRecipient.value = defaultAllRecipient;
      setMode(decoded.all, true);

      if (decoded.from) {
        displaySender.textContent = decoded.from;
        inputSender.value = decoded.from;
      }
      if (decoded.msg) {
        activeMessage = decoded.msg;
        inputMessage.value = decoded.msg;
      }
    }
  } else {
    if (params.get("to")) {
      inputRecipient.value = params.get("to");
    }
    if (params.get("all") === "1") {
      if (!inputRecipient.value.trim()) inputRecipient.value = defaultAllRecipient;
      setMode(true, true);
    } else if (params.get("to")) {
      displayRecipient.textContent = params.get("to");
    }
    if (params.get("from")) {
      displaySender.textContent = params.get("from");
      inputSender.value = params.get("from");
    }
    if (params.get("msg")) {
      activeMessage = params.get("msg");
      inputMessage.value = activeMessage;
    }
  }

  function buildShareUrl() {
    const baseUrl = window.location.href.split(/[?#]/)[0];
    const toVal = inputRecipient.value.trim();
    const fromVal = inputSender.value.trim();
    const msgVal = inputMessage.value.trim();

    if (!isForAll && !toVal && !fromVal && (!msgVal || msgVal === defaultMessage)) {
      return baseUrl;
    }
    const token = encodeShareData(isForAll, toVal, fromVal, msgVal);
    return baseUrl + "?d=" + token;
  }

  // عند القدوم من صفحة الإنشاء (created=1) نظهر البطاقة مباشرة مع شريط النسخ والمشاركة والتعديل
  const creatorBar = document.getElementById("creatorBar");
  const creatorCopyBtn = document.getElementById("creatorCopyBtn");
  const creatorShareBtn = document.getElementById("creatorShareBtn");
  const creatorEditLink = document.getElementById("creatorEditLink");
  const creatorFeedback = document.getElementById("creatorFeedback");

  if (isJustCreated) {
    introScreen.classList.add("hidden");
    greetingSection.classList.remove("hidden");
    creatorBar.classList.remove("hidden");
    typeMessage(activeMessage);

    const cleanShare = buildShareUrl();
    const tokenMatch = cleanShare.split("?d=")[1];
    creatorEditLink.href = tokenMatch ? "create-eid.html?d=" + tokenMatch : "create-eid.html";

    creatorCopyBtn.addEventListener("click", () => {
      copyShareText(buildShareUrl(), creatorFeedback, "تم نسخ رابط البطاقة النظيف للمشاركة ✨");
    });

    creatorShareBtn.addEventListener("click", async () => {
      const shareUrl = buildShareUrl();
      const targetLabel = inputRecipient.value.trim() || (isForAll ? defaultAllRecipient : "أحبائنا");
      if (navigator.share) {
        try {
          await navigator.share({
            title: "عيد فطر سعيد | ليلتنا",
            text: "تهنئة عيد الفطر السعيد (" + targetLabel + ")",
            url: shareUrl
          });
        } catch {}
      } else {
        copyShareText(shareUrl, creatorFeedback, "تم نسخ رابط البطاقة للمشاركة ✨");
      }
    });
  }

  openBtn.addEventListener("click", () => {
    tryPlayMusic(true);
    introScreen.style.transition = "opacity 0.5s ease, transform 0.5s ease";
    introScreen.style.opacity = "0";
    introScreen.style.transform = "translateY(-18px) scale(0.97)";

    setTimeout(() => {
      introScreen.classList.add("hidden");
      greetingSection.classList.remove("hidden");
      typeMessage(activeMessage);
    }, 450);
  });

  // العداد التنازلي حتى 9 مارس 2027
  const targetDate = new Date("2027-03-09T00:00:00").getTime();
  const countdownActive = document.getElementById("countdownActive");
  const eidWelcome = document.getElementById("eidWelcome");
  let countdownTimer = null;

  function updateCountdown() {
    const diff = targetDate - Date.now();
    if (diff <= 0) {
      countdownActive.classList.add("hidden");
      eidWelcome.classList.remove("hidden");
      if (countdownTimer) clearInterval(countdownTimer);
      return;
    }
    document.getElementById("days").textContent = String(Math.floor(diff / 86400000)).padStart(2, "0");
    document.getElementById("hours").textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, "0");
    document.getElementById("minutes").textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, "0");
    document.getElementById("seconds").textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, "0");
  }

  updateCountdown();
  if (targetDate > Date.now()) {
    countdownTimer = setInterval(updateCountdown, 1000);
  }

  // أدعية وتهاني متجددة
  const duas = [
    "تقبّل الله منا ومنكم صالح الأعمال، وأعاد علينا وعليكم عيد الفطر السعيد بالخير واليُمن والبركات.",
    "اللهم اجعل هذا العيد فرحةً لا تزول، وفرجاً قريباً، وطمأنينةً تملأ القلوب والبيوت.",
    "كل عام وأنتم إلى الله أقرب، وعلى طاعته أدوم، وعيدكم مبارك سعيد بإذن الله.",
    "اللهم ارحم أحبتنا الذين غادرونا، واجعل عيدهم في الجنة أجمل، واجمعنا بهم في الفردوس الأعلى.",
    "يا رب إن في قلوبنا أمانٍ وأدعية فحققها لنا، وأتمّ فرحتنا في هذا العيد المبارك."
  ];
  let duaIndex = 0;
  const duaText = document.getElementById("duaText");
  document.getElementById("nextDuaBtn").addEventListener("click", () => {
    duaText.style.opacity = "0";
    setTimeout(() => {
      duaIndex = (duaIndex + 1) % duas.length;
      duaText.textContent = duas[duaIndex];
      duaText.style.opacity = "1";
    }, 220);
  });

  // عداد تكبيرات واستغفار بنفس حلقة التقدم وأنيميشن الضغطة (tap-ripple + اهتزاز)
  const phrases = [
    "الله أكبر",
    "الله أكبر ولله الحمد",
    "الحمد لله",
    "سبحان الله",
    "أستغفر الله"
  ];
  const RING_CIRCUMFERENCE = 2 * Math.PI * 50;
  let totalCount = 0;
  let phraseIdx = 0;
  const tasbeehBtn = document.getElementById("tasbeehBtn");
  const tasbeehPhrase = document.getElementById("tasbeehPhrase");
  const tasbeehCountEl = document.getElementById("tasbeehCount");
  const tasbeehTotalEl = document.getElementById("tasbeehTotal");
  const ringProgress = document.getElementById("ringProgress");
  ringProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);

  function renderTasbeeh() {
    const cycleCount = totalCount === 0 ? 0 : (totalCount % 33 === 0 ? 33 : totalCount % 33);
    const offset = RING_CIRCUMFERENCE * (1 - cycleCount / 33);
    tasbeehCountEl.textContent = String(cycleCount);
    tasbeehTotalEl.textContent = String(totalCount);
    tasbeehPhrase.textContent = phrases[phraseIdx];
    ringProgress.style.strokeDashoffset = String(offset);
  }

  tasbeehBtn.addEventListener("click", () => {
    totalCount++;
    if (totalCount % 33 === 0) {
      phraseIdx = (phraseIdx + 1) % phrases.length;
    }
    renderTasbeeh();
    if (navigator.vibrate) {
      try { navigator.vibrate(15); } catch {}
    }
    tasbeehBtn.classList.remove("tap-ripple");
    void tasbeehBtn.offsetWidth;
    tasbeehBtn.classList.add("tap-ripple");
  });

  document.getElementById("resetTasbeeh").addEventListener("click", () => {
    totalCount = 0;
    phraseIdx = 0;
    renderTasbeeh();
  });

  renderTasbeeh();

  // نموذج التخصيص الداخلي
  const toggleFormBtn = document.getElementById("toggleFormBtn");
  const customForm = document.getElementById("customForm");
  const copyFeedback = document.getElementById("copyFeedback");
  const shareBtn = document.getElementById("shareBtn");

  toggleFormBtn.addEventListener("click", () => {
    customForm.classList.toggle("hidden");
  });

  customForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const toVal = inputRecipient.value.trim();
    const fromVal = inputSender.value.trim();
    const msgVal = inputMessage.value.trim();

    displayRecipient.textContent = toVal || (isForAll ? defaultAllRecipient : defaultSingleRecipient);
    if (fromVal) displaySender.textContent = fromVal;
    activeMessage = msgVal || defaultMessage;
    typeMessage(activeMessage);

    const shareUrl = buildShareUrl();
    const okMsg = isForAll
      ? "تم تجهيز تهنئة للجميع ونسخ الرابط المختصر ✨"
      : "تم تحديث البطاقة ونسخ الرابط المختصر ✨";
    await copyShareText(shareUrl, copyFeedback, okMsg);
  });

  shareBtn.addEventListener("click", async () => {
    const shareUrl = buildShareUrl();
    const targetLabel = inputRecipient.value.trim() || (isForAll ? defaultAllRecipient : "أحبائنا");
    if (navigator.share) {
      try {
        await navigator.share({
          title: "عيد فطر سعيد | ليلتنا",
          text: "تهنئة عيد الفطر السعيد (" + targetLabel + ")",
          url: shareUrl
        });
      } catch {}
    } else {
      await copyShareText(shareUrl, copyFeedback, "تم نسخ الرابط المختصر للمشاركة!");
    }
  });

  // غبار ذهبي متطاير في الخلفية
  const canvas = document.getElementById("dustCanvas");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let animId = null;

  function initDust() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    particles = Array.from({ length: 38 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.2 + 0.6,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -Math.random() * 0.45 - 0.15,
      alpha: Math.random() * 0.6 + 0.2
    }));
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
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 232, 158, " + p.alpha + ")";
      ctx.fill();
    }
    animId = requestAnimationFrame(animateDust);
  }

  initDust();
  animateDust();
  window.addEventListener("resize", initDust);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !animId) animateDust();
  });
});