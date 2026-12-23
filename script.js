(function () {
  'use strict';

  var STORAGE_KEY = 'fanush2027_wishes';
  var $ = function (id) { return document.getElementById(id); };
  var sky = $('sky'), form = $('wishForm'), wishInput = $('wishInput'), nameInput = $('nameInput');
  var overlay = $('overlay'), modal = $('modal'), closeBtn = $('closeBtn');
  var modalWish = $('modalWish'), modalName = $('modalName'), modalTime = $('modalTime');
  var counterEl = $('counter'), taglineEl = $('tagline'), toastEl = $('toast');

  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var M = window.Motion || null; // Motion (motion.dev) from CDN; the app still works without it

  function rand(min, max) { return min + Math.random() * (max - min); }

  // Safe wrapper around Motion's animate(): resolves immediately if Motion is unavailable.
  function play(el, keyframes, options) {
    if (!M || !M.animate || reduceMotion) return Promise.resolve();
    try {
      var a = M.animate(el, keyframes, options);
      return a.finished ? a.finished.catch(function () {}) : Promise.resolve();
    } catch (e) { return Promise.resolve(); }
  }

  /* ---------- Firebase setup ---------- */
  var firebaseConfig = {
    apiKey: 'AIzaSyAi56oP9sZvtgpjuwtdU8bvu0Q7nYWsV4Q',
    authDomain: 'fanush-f1a95.firebaseapp.com',
    databaseURL: 'https://fanush-f1a95-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'fanush-f1a95',
    storageBucket: 'fanush-f1a95.firebasestorage.app',
    messagingSenderId: '180135510805',
    appId: '1:180135510805:web:bf5aa1b5ddff8aed999f1c',
    measurementId: 'G-F4T7S4N32Q'
  };

  var lanternsRef = null;
  try {
    if (window.firebase && firebaseConfig.apiKey !== 'YOUR_API_KEY') {
      firebase.initializeApp(firebaseConfig);
      lanternsRef = firebase.database().ref('lanterns');
    }
  } catch (e) {
    console.warn('Firebase init failed, falling back to localStorage.', e);
    lanternsRef = null;
  }

  /* ---------- Ambient scenery ---------- */
  function createStars() {
    var box = $('stars'), frag = document.createDocumentFragment();
    var n = 30 + Math.floor(Math.random() * 16); // 30-45
    for (var i = 0; i < n; i++) {
      var s = document.createElement('div'), size = 1 + Math.random() * 2.5;
      s.className = 'star';
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 100 + '%';
      s.style.width = s.style.height = size + 'px';
      s.style.animationDelay = rand(0, 5).toFixed(2) + 's';
      s.style.animationDuration = rand(2, 6).toFixed(2) + 's';
      frag.appendChild(s);
    }
    box.appendChild(frag);
  }

  // Wavy shimmering ripples on the river
  function createRipples() {
    var box = $('ripples') || $('river'), frag = document.createDocumentFragment();
    var ns = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < 10; i++) {
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'ripple');
      svg.setAttribute('viewBox', '0 0 100 12');
      svg.setAttribute('preserveAspectRatio', 'none');
      var p = document.createElementNS(ns, 'path');
      p.setAttribute('d', 'M2 6 Q 14 1.5, 26 6 T 50 6 T 74 6 T 98 6');
      svg.appendChild(p);
      svg.style.left = rand(2, 88) + '%';
      svg.style.top = rand(10, 88) + '%';
      svg.style.width = rand(46, 115).toFixed(0) + 'px';
      svg.style.animationDuration = rand(4.5, 8.5).toFixed(1) + 's';
      svg.style.animationDelay = '-' + rand(0, 8).toFixed(1) + 's';
      frag.appendChild(svg);
    }
    box.appendChild(frag);
  }

  function shootingStar() {
    if (!M || reduceMotion) return;
    var el = document.createElement('div');
    el.className = 'shooting';
    el.style.left = rand(30, 95) + '%';
    el.style.top = rand(4, 35) + '%';
    document.body.appendChild(el);
    var dx = -rand(160, 240), dy = rand(70, 120);
    var angle = Math.atan2(dy, dx) * 180 / Math.PI;
    play(el, {
      transform: ['translate(0px,0px) rotate(' + angle + 'deg)',
                  'translate(' + dx + 'px,' + dy + 'px) rotate(' + angle + 'deg)'],
      opacity: [0, 1, 0]
    }, { duration: rand(5, 6.5), ease: 'linear' }).then(function () { el.remove(); });
  }
  function scheduleShootingStars() {
    setInterval(shootingStar, 10000); // one shooting star every 10s
  }

  /* ---------- Draggable helper (pointer events: mouse + touch) ---------- */
  // Moves `target` by writing --dx/--dy (applied through the CSS `translate` property,
  // so it composes with running transform animations). Returns nothing; sets el._moved
  // so click handlers can ignore the click that ends a drag.
  function makeDraggable(el, target, onStart, onEnd) {
    var sx = 0, sy = 0, bx = 0, by = 0, down = false;
    el.addEventListener('pointerdown', function (e) {
      down = true; el._moved = false;
      sx = e.clientX; sy = e.clientY;
      bx = parseFloat(target.style.getPropertyValue('--dx')) || 0;
      by = parseFloat(target.style.getPropertyValue('--dy')) || 0;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!el._moved && Math.hypot(dx, dy) > 6) {
        el._moved = true;
        el.classList.add('dragging');
        if (onStart) onStart();
      }
      if (el._moved) {
        target.style.setProperty('--dx', (bx + dx) + 'px');
        target.style.setProperty('--dy', (by + dy) + 'px');
      }
    });
    function end() {
      if (!down) return;
      down = false;
      el.classList.remove('dragging');
      if (el._moved && onEnd) onEnd();
      setTimeout(function () { el._moved = false; }, 0); // after the trailing click fires
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  /* ---------- Data layer ---------- */
  // Wish shape: { text, author, timestamp, xPos }
  var STARTERS = [
    'May the new year bring peace and joy to everyone.',
    'Wishing for health and happiness for my family.',
    'Merry Christmas! Hoping all your dreams take flight.',
    'Here\'s to new beginnings in 2027!'
  ];
  var STARTER_AUTHORS = ['Fanush', 'A.S.', '', 'Maya'];

  function starterWishes() {
    var now = Date.now();
    return STARTERS.map(function (t, i) {
      return { text: t, author: STARTER_AUTHORS[i], timestamp: now - (i + 1) * 3600000, xPos: rand(5, 90) };
    });
  }
  function loadLocal() {
    try {
      var p = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(p) && p.length) return p;
    } catch (e) {}
    return starterWishes();
  }
  function saveLocal(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  var localList = [], count = 0, renderIndex = 0;

  // Submit: push to /lanterns (child_added then renders it for everyone, including us).
  function addWish(wish) {
    if (lanternsRef) {
      lanternsRef.push(wish).catch(function (err) {
        console.error('Could not save wish', err);
        showToast('The wind blew it away — please try again.');
      });
    } else {
      localList.push(wish);
      saveLocal(localList);
      renderLantern(wish, true);
    }
  }

  function startListening() {
    if (lanternsRef) {
      var gotAny = false;
      lanternsRef.limitToLast(100).on('child_added', function (snap) {
        gotAny = true;
        renderLantern(snap.val(), false);
      });
      setTimeout(function () {
        if (!gotAny) starterWishes().forEach(function (w) { renderLantern(w, false); });
      }, 2500);
    } else {
      localList = loadLocal();
      saveLocal(localList);
      localList.forEach(function (w) { renderLantern(w, false); });
    }
  }

  /* ---------- Lanterns ---------- */
  function renderLantern(raw, isNew) {
    if (!raw || typeof raw.text !== 'string') return;
    var wish = {
      text: raw.text.slice(0, 80),
      author: typeof raw.author === 'string' ? raw.author.slice(0, 20) : '',
      timestamp: Number(raw.timestamp) || Date.now(),
      xPos: Math.min(92, Math.max(3, Number(raw.xPos) || rand(3, 92)))
    };

    var el = document.createElement('div');
    el.className = 'lantern';
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', 'Open a wish lantern');
    el.style.left = wish.xPos + '%';
    el.style.setProperty('--dur', rand(20, 35).toFixed(1) + 's');
    el.style.setProperty('--sway', rand(3.5, 7).toFixed(1) + 's');
    var recent = isNew || (Date.now() - wish.timestamp < 5000);
    el.style.setProperty('--delay', recent ? '0s' : '-' + rand(0, 20).toFixed(1) + 's');

    var body = document.createElement('div');
    body.className = 'lantern-body';
    el.appendChild(body);

    // Hover preview (textContent only)
    var tip = document.createElement('div');
    tip.className = 'tip';
    tip.textContent = wish.text.length > 30 ? wish.text.slice(0, 30) + '…' : wish.text;
    el.appendChild(tip);

    // Respawn from the bottom at a fresh x position, clearing any drag offset
    el.addEventListener('animationiteration', function (e) {
      if (e.target !== el) return;
      el.style.left = rand(3, 92) + '%';
      body.style.setProperty('--dx', '0px');
      body.style.setProperty('--dy', '0px');
    });

    makeDraggable(el, body, function () {
      play(body, { scale: 1.15 }, { duration: 0.2 }); // gentle "lift" while held
    });
    el.addEventListener('click', function () { if (!el._moved) openModal(wish); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(wish); }
    });

    sky.appendChild(el);
    count++;
    updateCounter();

    // Fade each lantern in (staggered on first load)
    var delay = isNew ? 0 : Math.min(renderIndex++ * 0.12, 2);
    play(el, { opacity: [0, 1] }, { duration: 1.4, delay: delay });
  }

  function updateCounter() {
    if (!counterEl) return;
    counterEl.textContent = '✨ ' + count + (count === 1 ? ' wish' : ' wishes') + ' floating';
    play(counterEl, { scale: [1.25, 1] }, { duration: 0.4 });
  }

  /* ---------- Modal (textContent only) ---------- */
  function openModal(wish) {
    modalWish.textContent = '\u201C' + wish.text + '\u201D';
    modalName.textContent = '\u2014 ' + (wish.author || 'Anonymous');
    modalTime.textContent = 'Released ' + new Date(wish.timestamp).toLocaleString([], {
      dateStyle: 'medium', timeStyle: 'short'
    });
    overlay.hidden = false;
    play(overlay, { opacity: [0, 1] }, { duration: 0.25 });
    play(modal, {
      opacity: [0, 1],
      transform: ['translateY(24px) scale(0.92)', 'translateY(0px) scale(1)']
    }, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
    closeBtn.focus();
  }
  var closing = false;
  function closeModal() {
    if (overlay.hidden || closing) return;
    closing = true;
    play(modal, {
      opacity: [1, 0],
      transform: ['translateY(0px) scale(1)', 'translateY(12px) scale(0.96)']
    }, { duration: 0.2 }).then(function () {
      overlay.hidden = true;
      closing = false;
    });
  }
  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  /* ---------- Delight: toast, sparkles, rotating copy ---------- */
  var toastTimer;
  function showToast(msg) {
    toastEl.textContent = msg;
    play(toastEl, { opacity: [0, 1], transform: ['translate(-50%, 10px)', 'translate(-50%, 0px)'] }, { duration: 0.4 });
    if (!M) toastEl.style.opacity = 1;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      play(toastEl, { opacity: [1, 0] }, { duration: 0.6 }).then(function () { toastEl.style.opacity = 0; });
      if (!M) toastEl.style.opacity = 0;
    }, 3200);
  }

  function sparkleBurst() {
    if (!M || reduceMotion) return;
    var r = form.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top;
    for (var i = 0; i < 18; i++) {
      var p = document.createElement('div');
      p.className = 'spark';
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      document.body.appendChild(p);
      (function (p) {
        var a = rand(-Math.PI, 0), d = rand(60, 200);
        play(p, {
          transform: ['translate(0px,0px) scale(1)',
                      'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(0)'],
          opacity: [1, 0]
        }, { duration: rand(0.8, 1.5), ease: 'easeOut' }).then(function () { p.remove(); });
      })(p);
    }
  }

  var THANKS = [
    'Your wish is rising into the night ✨',
    'May the winter sky carry it far',
    'A little light, sent with love',
    'Look up — it is already glowing'
  ];
  var TAGLINES = [
    'Hold the wish gently. The universe is listening.',
    'A fanush carries what the heart cannot say aloud.',
    'Light a fanush, and let your dreams learn to fly.',
    'What you believe in, the sky will hold.',
    'Every fanush is a wish with wings of warm light.',
    'Release what you fear. Rise with what you hope.',
    'Your intentions are already on their way.',
    'Fanush: a tiny flame, a very big dream.'
  ];
  function rotateTagline() {
    var i = 0;
    setInterval(function () {
      i = (i + 1) % TAGLINES.length;
      var next = TAGLINES[i];
      // roll up: old line slides up and fades, new line rises in from below
      play(taglineEl, { opacity: [1, 0], transform: ['translateY(0px)', 'translateY(-14px)'] }, { duration: 0.35 })
        .then(function () {
          taglineEl.textContent = next;
          return play(taglineEl, { opacity: [0, 1], transform: ['translateY(14px)', 'translateY(0px)'] }, { duration: 0.45 });
        });
      if (!M || reduceMotion) taglineEl.textContent = next;
    }, 7000);
  }
  var PLACEHOLDERS = [
    'I wish for…', 'This year, may I…', 'Let 2027 bring…', 'Dear sky, please…', 'A little hope for…'
  ];

  function rotatePlaceholder() {
    var i = 0;
    setInterval(function () {
      if (document.activeElement === wishInput) return;
      i = (i + 1) % PLACEHOLDERS.length;
      wishInput.placeholder = PLACEHOLDERS[i];
    }, 4000);
  }

  function intro() {
    var ease = [0.22, 1, 0.36, 1];
    play(document.querySelector('.header h1'), { opacity: [0, 1], transform: ['translateY(-18px) scale(0.96)', 'translateY(0px) scale(1)'] }, { duration: 1.2, delay: 0.15, ease: ease });
    play(taglineEl, { opacity: [0, 1] }, { duration: 1, delay: 0.6 });
    play(form, { opacity: [0, 1], transform: ['translateX(-50%) translateY(40px)', 'translateX(-50%) translateY(0px)'] }, { duration: 0.9, delay: 0.4, ease: ease });
    play($('moon'), { opacity: [0, 1], scale: [0.6, 1] }, { duration: 1.6, delay: 0.3 });
    // Moon gently bobs forever
    if (M && !reduceMotion) {
      
    }
  }

  /* ---------- Form ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = wishInput.value.trim();
    if (!text) return;
    addWish({
      text: text.slice(0, 80),
      author: nameInput.value.trim().slice(0, 20),
      timestamp: Date.now(),
      xPos: Math.round(rand(5, 90) * 10) / 10
    });
    sparkleBurst();
    showToast(THANKS[Math.floor(Math.random() * THANKS.length)]);
    wishInput.value = '';
    // One wish per visit: fade the input bar and hint away, leaving only the sky and the lanterns.
    form.querySelectorAll('input, button').forEach(function (el) { el.disabled = true; });
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    var hintEl = $('hint');
    [form, hintEl].forEach(function (el) {
      if (!el) return;
      el.style.pointerEvents = 'none';
      el.style.transition = 'opacity 0.7s ease';
      el.style.opacity = '0';
      play(el, { opacity: [1, 0] }, { duration: 0.7 }).then(function () {
        el.style.display = 'none';
      });
      setTimeout(function () { el.style.display = 'none'; }, 800);
    });
  });

  /* ---------- Init ---------- */
  createStars();
  createRipples();
  scheduleShootingStars();
  makeDraggable($('moon'), $('moon'));
  intro();
  rotateTagline();
  rotatePlaceholder();
  startListening();
})();
