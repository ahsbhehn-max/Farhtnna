document.addEventListener("DOMContentLoaded", () => {
  const introScreen = document.getElementById("introScreen");
  const greetingSection = document.getElementById("greetingSection");
  const openBtn = document.getElementById("openBtn");
  const bgMusic = document.getElementById("bgMusic");
  const audioToggle = document.getElementById("audioToggle");
  const audioText = document.getElementById("audioText");
  const displayRecipient = document.getElementById("displayRecipient");
  const displaySender = document.getElementById("displaySender");
  const displayMessage = document.getElementById("displayMessage");
  const toggleFormBtn = document.getElementById("toggleFormBtn");
  const customForm = document.getElementById("customForm");
  const inputRecipient = document.getElementById("inputRecipient");
  const inputSender = document.getElementById("inputSender");
  const inputMessage = document.getElementById("inputMessage");
  const shareBtn = document.getElementById("shareBtn");
  const copyFeedback = document.getElementById("copyFeedback");

  const params = new URLSearchParams(window.location.search);
  const urlTo = params.get("to");
  const urlFrom = params.get("from");
  const urlMsg = params.get("msg");
  if (urlTo) { displayRecipient.textContent = urlTo; inputRecipient.value = urlTo; }
  if (urlFrom) { displaySender.textContent = urlFrom; inputSender.value = urlFrom; }
  if (urlMsg) { displayMessage.textContent = urlMsg; inputMessage.value = urlMsg; }

  // قائمة الأغاني: الانتقال تلقائياً بين المقطعين
  const playlist = ["marhabhelea.mp3", "marhabhelea1.mp3"];
  let currentTrack = 0;
  bgMusic.src = playlist[currentTrack];

  bgMusic.addEventListener("ended", () => {
    currentTrack = (currentTrack + 1) % playlist.length;
    bgMusic.src = playlist[currentTrack];
    bgMusic.play().then(() => {
      isPlaying = true;
      audioText.textContent = "إيقاف";
    }).catch(() => {
      isPlaying = false;
      audioText.textContent = "تشغيل";
    });
  });

  // تشغيل وإيقاف اللمسات البصرية مع الموسيقى، بما فيها الانتقال بين الأغنيتين
  bgMusic.addEventListener("play", () => {
    document.body.classList.add("music-playing");
  });
  bgMusic.addEventListener("pause", () => {
    document.body.classList.remove("music-playing");
  });

  // كتابة نصوص التهنئة حرفاً حرفاً بإيقاع هادئ ومتدرج
  const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  function getCharacters(text) {
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      return Array.from(new Intl.Segmenter("ar", { granularity: "grapheme" }).segment(text), part => part.segment);
    }
    return Array.from(text);
  }
  async function typeText(element, speed) {
    const fullText = element.textContent;
    const characters = getCharacters(fullText);
    element.textContent = "";
    element.classList.add("typing-cursor");
    for (const character of characters) {
      element.textContent += character;
      await wait(speed);
    }
    element.classList.remove("typing-cursor");
  }
  async function playGreetingTyping() {
    const badge = greetingSection.querySelector(".brand-badge");
    const title = greetingSection.querySelector(".greeting-title");
    const recipient = displayRecipient;
    const message = displayMessage;
    const sender = displaySender;
    await wait(500);
    await typeText(badge, 75);
    await wait(280);
    await typeText(title, 68);
    await wait(300);
    await typeText(recipient, 62);
    await wait(320);
    await typeText(message, 27);
    await wait(350);
    await typeText(sender, 62);
  }

  let isPlaying = false;
  openBtn.addEventListener("click", () => {
    introScreen.classList.add("fade-out");
    setTimeout(() => {
      introScreen.classList.add("hidden");
      greetingSection.classList.remove("hidden");
      greetingSection.classList.add("fade-in", "typing-mode");
      audioToggle.classList.remove("hidden");
      playGreetingTyping();
    }, 450);
    bgMusic.play().then(() => {
      isPlaying = true;
      audioText.textContent = "إيقاف";
    }).catch(() => {
      isPlaying = false;
      audioText.textContent = "تشغيل";
    });
  });

  audioToggle.addEventListener("click", () => {
    if (isPlaying) {
      bgMusic.pause();
      isPlaying = false;
      audioText.textContent = "تشغيل";
    } else {
      bgMusic.play().then(() => {
        isPlaying = true;
        audioText.textContent = "إيقاف";
      }).catch(() => {});
    }
  });

  toggleFormBtn.addEventListener("click", () => customForm.classList.toggle("hidden"));

  function buildShareUrl() {
    const url = new URL(window.location.href.split("?")[0]);
    const toVal = inputRecipient.value.trim();
    const fromVal = inputSender.value.trim();
    const msgVal = inputMessage.value.trim();
    if (toVal) url.searchParams.set("to", toVal);
    if (fromVal) url.searchParams.set("from", fromVal);
    if (msgVal) url.searchParams.set("msg", msgVal);
    return url.toString();
  }

  customForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const toVal = inputRecipient.value.trim();
    const fromVal = inputSender.value.trim();
    const msgVal = inputMessage.value.trim();
    if (toVal) displayRecipient.textContent = toVal;
    if (fromVal) displaySender.textContent = fromVal;
    if (msgVal) displayMessage.textContent = msgVal;
    const shareUrl = buildShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      copyFeedback.textContent = "تم تحديث البطاقة ونسخ الرابط بنجاح ✨";
    } catch {
      copyFeedback.textContent = "تم التحديث! يمكنك نسخ الرابط من شريط العنوان.";
      window.history.replaceState({}, "", shareUrl);
    }
  });

  shareBtn.addEventListener("click", async () => {
    const shareUrl = buildShareUrl();
    const recipient = inputRecipient.value.trim() || "أحبائنا";
    if (navigator.share) {
      try {
        await navigator.share({ title: "رمضان كريم | ليلتنا", text: `تهنئة رمضانية خاصة إلى ${recipient}`, url: shareUrl });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copyFeedback.textContent = "تم نسخ الرابط للمشاركة!";
      } catch { copyFeedback.textContent = shareUrl; }
    }
  });

  const targetDate = new Date("2027-02-08T00:00:00").getTime();
  const daysEl = document.getElementById("days");
  const hoursEl = document.getElementById("hours");
  const minutesEl = document.getElementById("minutes");
  const secondsEl = document.getElementById("seconds");
  function updateCountdown() {
    const diff = targetDate - Date.now();
    if (diff <= 0) {
      daysEl.textContent = hoursEl.textContent = minutesEl.textContent = secondsEl.textContent = "00";
      return;
    }
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff / 3600000) % 24);
    const minutes = Math.floor((diff / 60000) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    daysEl.textContent = String(days).padStart(2, "0");
    hoursEl.textContent = String(hours).padStart(2, "0");
    minutesEl.textContent = String(minutes).padStart(2, "0");
    secondsEl.textContent = String(seconds).padStart(2, "0");
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  const canvas = document.getElementById("starsCanvas");
  const ctx = canvas.getContext("2d");
  let stars = [];
  function initStars() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const count = Math.min(70, Math.floor((canvas.width * canvas.height) / 14000));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: Math.random() * 1.6 + 0.4, alpha: Math.random(),
      delta: Math.random() * 0.015 + 0.005
    }));
  }
  function animateStars() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of stars) {
      s.alpha += s.delta;
      if (s.alpha >= 1 || s.alpha <= 0.15) s.delta *= -1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245, 215, 122, ${s.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(animateStars);
  }
  initStars();
  animateStars();
  window.addEventListener("resize", initStars);
});