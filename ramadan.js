document.addEventListener("DOMContentLoaded", () => {
  const introScreen = document.getElementById("introScreen");
  const greetingSection = document.getElementById("greetingSection");
  const openBtn = document.getElementById("openBtn");
  const bgMusic = document.getElementById("bgMusic");
  const audioToggle = document.getElementById("audioToggle");
  const audioText = document.getElementById("audioText");
  const eqBars = document.getElementById("eqBars");

  // لا نستخدم إلا الملف الصوتي الموجود فعلياً في المستودع.
  const playlist = ["marhabhelea1.mp3"];
  let currentTrack = 0;
  let isPlaying = false;
  bgMusic.src = playlist[currentTrack];

  function updateAudioUI(playing) {
    isPlaying = playing;
    audioText.textContent = playing ? "إيقاف" : "تشغيل";
    eqBars.classList.toggle("playing", playing);
  }
  function tryPlayMusic() {
    bgMusic.play()
      .then(() => {
        updateAudioUI(true);
        window.removeEventListener("pointerdown", unlockOnFirstTouch);
      })
      .catch(() => updateAudioUI(false));
  }

  // استثناء زر الصوت من مستمع اللمس حتى لا يبدأ الصوت ثم يتوقف في الضغطة نفسها.
  function unlockOnFirstTouch(event) {
    if (audioToggle.contains(event.target)) return;
    if (!isPlaying) tryPlayMusic();
  }

  tryPlayMusic();
  window.addEventListener("pointerdown", unlockOnFirstTouch);
  bgMusic.addEventListener("ended", () => {
    currentTrack = (currentTrack + 1) % playlist.length;
    bgMusic.src = playlist[currentTrack];
    bgMusic.play().then(() => updateAudioUI(true)).catch(() => updateAudioUI(false));
  });
  bgMusic.addEventListener("pause", () => updateAudioUI(false));
  bgMusic.addEventListener("play", () => updateAudioUI(true));
  audioToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (isPlaying) { bgMusic.pause(); updateAudioUI(false); }
    else tryPlayMusic();
  });

  const recipientPrefix = document.getElementById("recipientPrefix");
  const displayRecipient = document.getElementById("displayRecipient");
  const displaySender = document.getElementById("displaySender");
  const displayMessage = document.getElementById("displayMessage");
  const inputRecipient = document.getElementById("inputRecipient");
  const inputSender = document.getElementById("inputSender");
  const inputMessage = document.getElementById("inputMessage");
  const defaultMessage = "بكل مشاعر الود والمحبة، نبارك لكم حلول شهر رمضان المبارك، سائلين الله أن يملأ قلوبكم طمأنينة، وبيوتكم نوراً وبركة، وأن يتقبّل منا ومنكم صالح الأعمال.";
  let activeMessage = defaultMessage;
  let typingTimer = null;
  function typeMessage(message) {
    clearInterval(typingTimer);
    displayMessage.textContent = "";
    displayMessage.classList.add("typing-cursor");
    let index = 0;
    typingTimer = setInterval(() => {
      if (index < message.length) displayMessage.textContent += message.charAt(index++);
      else {
        clearInterval(typingTimer);
        typingTimer = null;
        setTimeout(() => displayMessage.classList.remove("typing-cursor"), 900);
      }
    }, 34);
  }

  const modeSingle = document.getElementById("modeSingle");
  const modeAll = document.getElementById("modeAll");
  const recipientGroup = document.getElementById("recipientGroup");
  let isForAll = false;
  function setMode(forAll) {
    isForAll = forAll;
    modeAll.classList.toggle("active", forAll);
    modeSingle.classList.toggle("active", !forAll);
    recipientGroup.classList.toggle("hidden", forAll);
    recipientPrefix.textContent = forAll ? "تهنئة عامة:" : "إلى الغالي/ة:";
    displayRecipient.textContent = forAll
      ? "إلى الجميع وأحبائنا الكرام"
      : (inputRecipient.value.trim() || "أحبائنا الأعزاء");
  }
  modeSingle.addEventListener("click", () => setMode(false));
  modeAll.addEventListener("click", () => setMode(true));

  const params = new URLSearchParams(window.location.search);
  if (params.get("all") === "1") setMode(true);
  else if (params.get("to")) {
    inputRecipient.value = params.get("to");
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

  const phrases = ["سبحان الله", "الحمد لله", "الله أكبر", "أستغفر الله", "لا إله إلا الله"];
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

  const toggleFormBtn = document.getElementById("toggleFormBtn");
  const customForm = document.getElementById("customForm");
  const copyFeedback = document.getElementById("copyFeedback");
  const shareBtn = document.getElementById("shareBtn");
  toggleFormBtn.addEventListener("click", () => customForm.classList.toggle("hidden"));
  function buildShareUrl() {
    const url = new URL(window.location.href.split("?")[0]);
    if (isForAll) url.searchParams.set("all", "1");
    else if (inputRecipient.value.trim()) url.searchParams.set("to", inputRecipient.value.trim());
    if (inputSender.value.trim()) url.searchParams.set("from", inputSender.value.trim());
    if (inputMessage.value.trim()) url.searchParams.set("msg", inputMessage.value.trim());
    return url.toString();
  }
  customForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isForAll) {
      displayRecipient.textContent = "إلى الجميع وأحبائنا الكرام";
      recipientPrefix.textContent = "تهنئة عامة:";
    } else {
      displayRecipient.textContent = inputRecipient.value.trim() || "أحبائنا الأعزاء";
    }
    if (inputSender.value.trim()) displaySender.textContent = inputSender.value.trim();
    activeMessage = inputMessage.value.trim() || defaultMessage;
    typeMessage(activeMessage);
    const shareUrl = buildShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      copyFeedback.textContent = isForAll ? "تم تجهيز تهنئة للجميع ونسخ الرابط ✨" : "تم تحديث البطاقة ونسخ الرابط بنجاح ✨";
    } catch {
      window.history.replaceState({}, "", shareUrl);
      copyFeedback.textContent = "تم التحديث! انسخ الرابط من شريط العنوان.";
    }
  });
  shareBtn.addEventListener("click", async () => {
    const shareUrl = buildShareUrl();
    const targetLabel = isForAll ? "الجميع" : (inputRecipient.value.trim() || "أحبائنا");
    if (navigator.share) {
      try {
        await navigator.share({ title: "رمضان كريم | ليلتنا", text: "تهنئة رمضانية خاصة إلى " + targetLabel, url: shareUrl });
      } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copyFeedback.textContent = "تم نسخ الرابط للمشاركة!";
      } catch { copyFeedback.textContent = shareUrl; }
    }
  });

  // موعد تقريبي لبداية رمضان 1448، بتوقيت فلسطين المحلي.
  const targetDate = new Date("2027-02-08T00:00:00+02:00").getTime();
  function updateCountdown() {
    const diff = targetDate - Date.now();
    if (diff <= 0) {
      ["days", "hours", "minutes", "seconds"].forEach(id => document.getElementById(id).textContent = "00");
      return;
    }
    document.getElementById("days").textContent = String(Math.floor(diff / 86400000)).padStart(2, "0");
    document.getElementById("hours").textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, "0");
    document.getElementById("minutes").textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, "0");
    document.getElementById("seconds").textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, "0");
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  const canvas = document.getElementById("dustCanvas");
  const ctx = canvas.getContext("2d");
  let particles = [];
  function initDust() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * ratio);
    canvas.height = Math.floor(window.innerHeight * ratio);
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    particles = Array.from({ length: 38 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 2.2 + 0.6,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -Math.random() * 0.45 - 0.15,
      alpha: Math.random() * 0.6 + 0.2
    }));
  }
  function animateDust() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -5) { p.y = window.innerHeight + 5; p.x = Math.random() * window.innerWidth; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 232, 158, " + p.alpha + ")";
      ctx.fill();
    }
    requestAnimationFrame(animateDust);
  }
  initDust();
  animateDust();
  window.addEventListener("resize", initDust);
});