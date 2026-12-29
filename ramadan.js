document.addEventListener("DOMContentLoaded", () => {
  const introScreen = document.getElementById("introScreen");
  const greetingSection = document.getElementById("greetingSection");
  const openBtn = document.getElementById("openBtn");
  const bgMusic = document.getElementById("bgMusic");
  const audioToggle = document.getElementById("audioToggle");
  const audioText = document.getElementById("audioText");
  const eqBars = document.getElementById("eqBars");

  // تأكد من تطابق حالة الأحرف مع اسم الملف المرفوع على الاستضافة (m صغيرة أو M كبيرة)
  const TRACK_SRC = "marhabhelea1.mp3";
  let userPaused = false;
  let wantPlay = true;

  // لا نغيّر src ولا نستدعي load() إذا كان محمّلاً من HTML حتى لا ينقطع التحميل
  if (!bgMusic.getAttribute("src")) {
    bgMusic.src = TRACK_SRC;
  }
  bgMusic.loop = true;

  function updateAudioUI(playing, customLabel = "") {
    audioText.textContent = customLabel || (playing ? "إيقاف" : "تشغيل");
    eqBars.classList.toggle("playing", playing);
  }

  function tryPlayMusic() {
    if (userPaused) return;
    wantPlay = true;
    if (!bgMusic.paused) {
      updateAudioUI(true);
      return;
    }

    const attempt = bgMusic.play();
    if (attempt && typeof attempt.then === "function") {
      attempt
        .then(() => {
          updateAudioUI(true);
        })
        .catch((err) => {
          // إذا منع المتصفح التشغيل التلقائي ننتظر أول لمسة دون إظهار خطأ
          if (err && err.name === "NotAllowedError") {
            updateAudioUI(false, "تشغيل");
          } else if (err && err.name === "AbortError") {
            return;
          } else {
            updateAudioUI(false, "إعادة المحاولة");
          }
        });
    }
  }

  bgMusic.addEventListener("playing", () => updateAudioUI(true));
  bgMusic.addEventListener("pause", () => updateAudioUI(false));
  bgMusic.addEventListener("waiting", () => {
    if (wantPlay && !userPaused) {
      audioText.textContent = "جاري التحميل...";
    }
  });
  bgMusic.addEventListener("canplay", () => {
    if (!bgMusic.paused) updateAudioUI(true);
  });
  bgMusic.addEventListener("error", () => {
    wantPlay = false;
    updateAudioUI(false, "الصوت غير متاح");
  });

  // محاولة تشغيل تلقائي فورية عند فتح الصفحة
  tryPlayMusic();

  // تشغيل فوري عند أول لمسة في أي مكان (ما عدا زري الصوت والفتح)
  const unlockOnFirstTap = (e) => {
    if (e.target.closest("#audioToggle") || e.target.closest("#openBtn")) return;
    if (bgMusic.paused && !userPaused) {
      tryPlayMusic();
    }
    window.removeEventListener("pointerdown", unlockOnFirstTap);
  };
  window.addEventListener("pointerdown", unlockOnFirstTap);

  audioToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!bgMusic.paused) {
      userPaused = true;
      wantPlay = false;
      bgMusic.pause();
      updateAudioUI(false);
    } else {
      userPaused = false;
      tryPlayMusic();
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
    "بكل مشاعر الود والمحبة، نبارك لكم حلول شهر رمضان المبارك، سائلين الله أن يملأ قلوبكم طمأنينة، وبيوتكم نوراً وبركة، وأن يتقبّل منا ومنكم صالح الأعمال.";
  const defaultAllRecipient = "إلى الجميع";
  const defaultSingleRecipient = "أحبائنا الأعزاء";

  let activeMessage = defaultMessage;
  let typingTimer = null;

  // أنيميشن الكتابة التدريجية لنص التهنئة (آمن مع الإيموجي والأسطر الجديدة)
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

  // خيار التخصيص: لشخص واحد أو للجميع (مع إبقاء الحقل قابلاً للتعديل في الحالتين)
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

  // ضغط وفك ضغط الرابط المختصر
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

  // قراءة التخصيص من الرابط (يدعم الرابط المختصر ?d=... والروابط القديمة)
  const params = new URLSearchParams(window.location.search);
  const compactToken = params.get("d");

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

  // فتح بطاقة التهنئة مع تشغيل الصوت فوراً داخل النقرة (قبل setTimeout)
  openBtn.addEventListener("click", () => {
    tryPlayMusic();
    introScreen.style.transition = "opacity 0.5s ease, transform 0.5s ease";
    introScreen.style.opacity = "0";
    introScreen.style.transform = "translateY(-18px) scale(0.97)";

    setTimeout(() => {
      introScreen.classList.add("hidden");
      greetingSection.classList.remove("hidden");
      typeMessage(activeMessage);
    }, 450);
  });

  // العداد التنازلي حتى 8 فبراير 2027 (عند الانتهاء يختفي ويظهر كلام استقبال رمضان)
  const targetDate = new Date("2027-02-08T00:00:00").getTime();
  const countdownActive = document.getElementById("countdownActive");
  const ramadanWelcome = document.getElementById("ramadanWelcome");
  let countdownTimer = null;

  function updateCountdown() {
    const diff = targetDate - Date.now();
    if (diff <= 0) {
      countdownActive.classList.add("hidden");
      ramadanWelcome.classList.remove("hidden");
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

  // الأدعية المتجددة
  const duas = [
    "اللهم بلّغنا رمضان لا فاقدين ولا مفقودين، وأعنّا فيه على الصيام والقيام.",
    "اللهم اجعلنا من عتقائك من النار، واكتب لنا فيه الرحمة والمغفرة والرضوان.",
    "اللهم أصلح لنا شأننا كله، وافتح لنا أبواب الخير والبركة في هذا الشهر الكريم.",
    "اللهم ارحم أحبتنا الذين غادرونا، واجعل قبورهم روضة من رياض الجنة.",
    "يا رب إن في قلوبنا أمانٍ لا يعلمها سواك، فحققها لنا في هذه الليالي المباركة."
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

  // استغفار سريع
  const phrases = [
    "أستغفر الله",
    "أستغفر الله العظيم",
    "أستغفر الله وأتوب إليه",
    "اللهم اغفر لي",
    "ربّ اغفر لي وتب عليّ"
  ];
  let count = 0;
  let phraseIdx = 0;
  const tasbeehBtn = document.getElementById("tasbeehBtn");
  const tasbeehPhrase = document.getElementById("tasbeehPhrase");

  tasbeehBtn.addEventListener("click", () => {
    count++;
    tasbeehBtn.textContent = count;
    if (count % 33 === 0) {
      phraseIdx = (phraseIdx + 1) % phrases.length;
      tasbeehPhrase.textContent = phrases[phraseIdx];
    }
  });

  document.getElementById("resetTasbeeh").addEventListener("click", () => {
    count = 0;
    phraseIdx = 0;
    tasbeehBtn.textContent = "0";
    tasbeehPhrase.textContent = phrases[0];
  });

  // نموذج التخصيص ونسخ ومشاركة الرابط المختصر
  const toggleFormBtn = document.getElementById("toggleFormBtn");
  const customForm = document.getElementById("customForm");
  const copyFeedback = document.getElementById("copyFeedback");
  const shareBtn = document.getElementById("shareBtn");

  toggleFormBtn.addEventListener("click", () => {
    customForm.classList.toggle("hidden");
  });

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
    try {
      await navigator.clipboard.writeText(shareUrl);
      copyFeedback.textContent = isForAll
        ? "تم تجهيز تهنئة للجميع ونسخ الرابط المختصر ✨"
        : "تم تحديث البطاقة ونسخ الرابط المختصر ✨";
    } catch {
      window.history.replaceState({}, "", shareUrl);
      copyFeedback.textContent = "تم التحديث! انسخ الرابط من شريط العنوان.";
    }
  });

  shareBtn.addEventListener("click", async () => {
    const shareUrl = buildShareUrl();
    const targetLabel = inputRecipient.value.trim() || (isForAll ? defaultAllRecipient : "أحبائنا");
    if (navigator.share) {
      try {
        await navigator.share({
          title: "رمضان كريم | ليلتنا",
          text: "تهنئة رمضانية خاصة (" + targetLabel + ")",
          url: shareUrl
        });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copyFeedback.textContent = "تم نسخ الرابط المختصر للمشاركة!";
      } catch {
        copyFeedback.textContent = shareUrl;
      }
    }
  });

  // غبار ذهبي متطاير في الخلفية (يتوقف مؤقتاً عند إخفاء التبويب لتخفيف العبء)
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