/* Couple illustration: rises in when scrolled to, then floats gently with hearts drifting up. */
(function () {
  'use strict';
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function setup() {
    var host = document.querySelector('.arch') || document.querySelector('img.hall');
    if (!host || host.getAttribute('data-cfx')) return;
    var wrap = host, target;
    if (host.tagName === 'IMG') {                       // lace: wrap the image
      wrap = document.createElement('div'); wrap.className = 'cfx-wrap';
      host.parentNode.insertBefore(wrap, host); wrap.appendChild(host); target = host;
    } else { target = host.querySelector('.arch__photo') || host; wrap.classList.add('cfx-wrap'); }
    wrap.setAttribute('data-cfx', '1'); target.classList.add('cfx-target');
    var box = document.createElement('div'); box.className = 'cfx-hearts'; box.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 9; i++) {
      var s = document.createElement('i'); s.textContent = i % 3 === 2 ? '✦' : '♥';
      s.style.cssText = '--x:' + (8 + Math.round(Math.random() * 84)) + '%;--d:' + (i * 0.55 + Math.random() * .4).toFixed(2) + 's;--s:' + (0.7 + Math.random() * .7).toFixed(2) + ';--t:' + (4.5 + Math.random() * 2.5).toFixed(1) + 's';
      box.appendChild(s);
    }
    wrap.appendChild(box);
    function go() { wrap.classList.add('cfx-in'); }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { go(); io.disconnect(); } }); }, { threshold: .3 });
      io.observe(wrap);
    } else go();
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', setup) : setup();
})();
