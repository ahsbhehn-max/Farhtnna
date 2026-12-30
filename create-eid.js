document.addEventListener("DOMContentLoaded", () => {
  const bgMusic = document.getElementById("bgMusic");
  const audioToggle = document.getElementById("audioToggle");
  const audioText = document.getElementById("audioText");
  const eqBars = document.getElementById("eqBars");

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
    if (bgMusic.error) bgMusic.load();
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
    if (wantPlay && !userPaused) audioText.textContent = "جاري التحميل...";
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

  // عناصر النموذج والمعاينة الحية
  const modeSingle = document.getElementById("modeSingle");
  const modeAll = document.getElementById("modeAll");
  const recipientLabel = document.getElementById("recipientLabel");
  const inputRecipient = document.getElementById("inputRecipient");
  const inputSender = document.getElementById("inputSender");
  const inputMessage = document.getElementById("inputMessage");
  const previewPrefix = document.getElementById("previewPrefix");
  const previewRecipient = document.getElementById("previewRecipient");
  const previewMessage = document.getElementById("previewMessage");
  const previewSender = document.getElementById("previewSender");
  const createForm = document.getElementById("createForm");
  const copyBtn = document.getElementById("copyBtn");
  const shareBtn = document.getElementById("shareBtn");
  const feedback = document.getElementById("feedback");

  const defaultMessage =
    "بكل مشاعر الفرح والمحبة، نهنّئكم بحلول عيد الفطر السعيد، تقبّل الله منا ومنكم صالح الأعمال، وأعاده علينا وعليكم بالخير واليُمن والبركات، وكل عام وأنتم بخير.";
  const defaultAllRecipient = "إلى الجميع";
  const defaultSingleRecipient = "أحبائنا الأعزاء";
  const defaultSender = "عائلة ليلتنا";
  let isForAll = false;

  function updatePreview() {
    const toVal = inputRecipient.value.trim();
    const fromVal = inputSender.value.trim();
    const msgVal = inputMessage.value.trim();

    previewPrefix.textContent = isForAll ? "تهنئة عامة" : "إلى الغالي/ة";
    previewRecipient.textContent = toVal || (isForAll ? defaultAllRecipient : defaultSingleRecipient);
    previewSender.textContent = fromVal || defaultSender;
    previewMessage.textContent = msgVal || defaultMessage;
  }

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
    } else {
      modeSingle.classList.add("active");
      modeAll.classList.remove("active");
      recipientLabel.textContent = "اسم المُهدى إليه";
      inputRecipient.placeholder = "مثال: أحمد، العائلة الكريمة...";
      if (!keepInput && inputRecipient.value.trim() === defaultAllRecipient) {
        inputRecipient.value = "";
      }
    }
    updatePreview();
  }

  modeSingle.addEventListener("click", () => setMode(false));
  modeAll.addEventListener("click", () => setMode(true));
  inputRecipient.addEventListener("input", updatePreview);
  inputSender.addEventListener("input", updatePreview);
  inputMessage.addEventListener("input", updatePreview);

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

  // تعبئة البيانات عند العودة للتعديل من صفحة البطاقة
  const params = new URLSearchParams(window.location.search);
  const compactToken = params.get("d");
  if (compactToken) {
    const decoded = decodeShareData(compactToken);
    if (decoded) {
      if (decoded.to) inputRecipient.value = decoded.to;
      else if (decoded.all) inputRecipient.value = defaultAllRecipient;
      if (decoded.from) inputSender.value = decoded.from;
      if (decoded.msg) inputMessage.value = decoded.msg;
      setMode(decoded.all, true);
    }
  } else {
    updatePreview();
  }

  function buildShareUrl(includeCreatedFlag = false) {
    const dirBase = window.location.href.split(/[?#]/)[0].replace(/[^/]*$/, "");
    const targetPage = dirBase + "eid.html";
    const toVal = inputRecipient.value.trim();
    const fromVal = inputSender.value.trim();
    const msgVal = inputMessage.value.trim();

    if (!isForAll && !toVal && !fromVal && (!msgVal || msgVal === defaultMessage)) {
      return includeCreatedFlag ? targetPage + "?created=1" : targetPage;
    }
    const token = encodeShareData(isForAll, toVal, fromVal, msgVal);
    return targetPage + "?d=" + token + (includeCreatedFlag ? "&created=1" : "");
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

  async function copyUrl(url, successMsg) {
    try {
      await navigator.clipboard.writeText(url);
      feedback.textContent = successMsg;
    } catch {
      if (fallbackCopy(url)) {
        feedback.textContent = successMsg;
      } else {
        feedback.textContent = "انسخ الرابط يدوياً: " + url;
      }
    }
  }

  createForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const dest = buildShareUrl(true);
    window.location.href = dest;
  });

  copyBtn.addEventListener("click", () => {
    copyUrl(buildShareUrl(false), "تم نسخ الرابط المختصر للتهنئة ✨");
  });

  shareBtn.addEventListener("click", async () => {
    const shareUrl = buildShareUrl(false);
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
      await copyUrl(shareUrl, "تم نسخ الرابط المختصر للمشاركة ✨");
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
    particles = Array.from({ length: 34 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.2 + 0.6,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -Math.random() * 0.45 - 0.14,
      alpha: Math.random() * 0.55 + 0.2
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