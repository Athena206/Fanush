(function () {
  'use strict';

  var STORAGE_KEY = 'fanush2027_wishes';
  var sky = document.getElementById('sky');
  var form = document.getElementById('wishForm');
  var wishInput = document.getElementById('wishInput');
  var nameInput = document.getElementById('nameInput');
  var overlay = document.getElementById('overlay');
  var closeBtn = document.getElementById('closeBtn');
  var modalWish = document.getElementById('modalWish');
  var modalName = document.getElementById('modalName');
  var modalTime = document.getElementById('modalTime');

  /* ---------- Firebase setup ---------- */
  // Paste your config from Firebase Console -> Project settings -> Your apps (Web).
  // databaseURL is required for Realtime Database.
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

  /* ---------- Stars ---------- */
  function createStars() {
    var box = document.getElementById('stars');
    var frag = document.createDocumentFragment();
    var count = 60 + Math.floor(Math.random() * 41); // 60-100
    for (var i = 0; i < count; i++) {
      var s = document.createElement('div');
      var size = 1 + Math.random() * 2.5;
      s.className = 'star';
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 100 + '%';
      s.style.width = s.style.height = size + 'px';
      s.style.animationDelay = (Math.random() * 5).toFixed(2) + 's';
      s.style.animationDuration = (2 + Math.random() * 4).toFixed(2) + 's';
      frag.appendChild(s);
    }
    box.appendChild(frag);
  }

  /* ---------- Data layer ---------- */
  // Wish shape: { text, author, timestamp, xPos }
  function rand(min, max) { return min + Math.random() * (max - min); }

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

  // Local fallback (used when Firebase isn't configured).
  function loadLocal() {
    try {
      var parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch (e) { /* ignore */ }
    return starterWishes();
  }
  function saveLocal(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
  }

  var localList = [];
  var count = 0;

  // Submit a wish: push to /lanterns in Firebase (or localStorage fallback).
  function addWish(wish) {
    if (lanternsRef) {
      // child_added below fires for this client too, so the lantern appears automatically.
      lanternsRef.push(wish).catch(function (err) {
        console.error('Could not save wish', err);
        alert('Sorry, your wish could not be sent. Please try again.');
      });
    } else {
      localList.push(wish);
      saveLocal(localList);
      renderLantern(wish, true);
    }
  }

  // Load + live updates. child_added fires once per existing lantern on load,
  // then again whenever anyone else (or you) submits a new one.
  function startListening() {
    if (lanternsRef) {
      var gotAny = false;
      lanternsRef.limitToLast(100).on('child_added', function (snap) {
        gotAny = true;
        renderLantern(snap.val(), false);
      });
      // If the database is empty, show starter wishes locally so the sky isn't bare.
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
    // Sanitize/normalize everything read from the database.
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
    // Existing lanterns are scattered across the sky; a just-released one starts at the bottom.
    var recent = isNew || (Date.now() - wish.timestamp < 5000);
    el.style.setProperty('--delay', recent ? '0s' : '-' + rand(0, 20).toFixed(1) + 's');

    var body = document.createElement('div');
    body.className = 'lantern-body';
    el.appendChild(body);

    // Respawn from the bottom at a fresh horizontal position each loop
    el.addEventListener('animationiteration', function (e) {
      if (e.target === el) el.style.left = rand(3, 92) + '%';
    });
    el.addEventListener('click', function () { openModal(wish); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(wish); }
    });
    sky.appendChild(el);
    count++;
  }

  /* ---------- Modal (textContent only: no innerHTML) ---------- */
  function openModal(wish) {
    modalWish.textContent = '\u201C' + wish.text + '\u201D';
    modalName.textContent = '\u2014 ' + (wish.author || 'Anonymous');
    modalTime.textContent = 'Released ' + new Date(wish.timestamp).toLocaleString([], {
      dateStyle: 'medium', timeStyle: 'short'
    });
    overlay.hidden = false;
    closeBtn.focus();
  }
  function closeModal() { overlay.hidden = true; }

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeModal(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !overlay.hidden) closeModal();
  });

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
    wishInput.value = '';
    wishInput.focus();
  });

  /* ---------- Init ---------- */
  createStars();
  startListening();
})();
