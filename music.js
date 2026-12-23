/* Soft piano background music (Web Audio, no files).
   Starts the exact millisecond the audio context runs — zero initial bar delay. */
(function () {
  'use strict';

  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;

  var ctx = null, master = null, bus = null, playing = false;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function ensureGraph() {
    if (ctx) return;
    try {
      ctx = new AC({ latencyHint: 'interactive' });
    } catch (e) {
      ctx = new AC();
    }
    master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(ctx.destination);

    bus = ctx.createGain();
    bus.gain.value = 0.9;
    var delay = ctx.createDelay(2);
    delay.delayTime.value = 0.42;
    var fb = ctx.createGain();
    fb.gain.value = 0.38;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    var wet = ctx.createGain();
    wet.gain.value = 0.4;

    bus.connect(master);
    bus.connect(delay);
    delay.connect(lp);
    lp.connect(fb);
    fb.connect(delay);
    lp.connect(wet);
    wet.connect(master);

    ctx.onstatechange = function () {
      if (ctx.state === 'running') onRunning();
    };
  }

  function note(freq, t, vol, dur) {
    var partials = [[1, 1], [2, 0.34], [3, 0.13], [4, 0.05]];
    for (var k = 0; k < partials.length; k++) {
      var p = partials[k];
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq * p[0] * (1 + (Math.random() - 0.5) * 0.0015);
      var peak = vol * p[1], d = dur / (1 + k * 0.7);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.01);
      g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.24);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(bus);
      o.start(t);
      o.stop(t + d + 0.08);
    }
  }

  var N = {
    G2: 98, A2: 110, B2: 123.47, D3: 146.83,
    Fs3: 185, G3: 196, A3: 220, B3: 246.94,
    D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392, A4: 440, B4: 493.88,
    Cs5: 554.37, D5: 587.33, E5: 659.25, Fs5: 739.99
  };

  // Warm registers audible immediately even on small mobile phone speakers
  var bars = [
    { bass: [N.D3, N.A3],  arp: [N.Fs4, N.A4, N.D5, N.A4],  mel: [N.Fs5, N.E5, N.D5] },   // D
    { bass: [N.B2, N.Fs3], arp: [N.D4, N.Fs4, N.B4, N.Fs4], mel: [N.D5, N.Fs5, N.E5] },   // Bm
    { bass: [N.G2, N.D3],  arp: [N.D4, N.G4, N.B4, N.G4],   mel: [N.B4, N.D5, N.A4] },    // G
    { bass: [N.A2, N.E4],  arp: [N.E4, N.A4, N.Cs5, N.A4],  mel: [N.Cs5, N.E5, N.D5] }    // A
  ];

  var step = 0.9, bi = 0;

  function scheduleBar() {
    if (!ctx) return;
    if (ctx.state !== 'running') {
      // Wait cleanly if mobile OS temporarily suspended audio (e.g. backgrounded tab)
      setTimeout(scheduleBar, 250);
      return;
    }
    var b = bars[bi++ % bars.length];
    var t = ctx.currentTime + 0.012; // immediate onset (~12ms)
    note(b.bass[0], t, 0.14, 5);
    note(b.bass[1], t + 0.015, 0.11, 4.8);
    for (var i = 0; i < 8; i++) {
      // Never skip i === 0 so the first note of every bar (especially bar 0!) sounds immediately
      if (i > 0 && Math.random() < 0.12) continue;
      note(b.arp[i % 4], t + i * step, 0.085, 3.2);
    }
    if (Math.random() < 0.85) {
      note(b.mel[Math.floor(Math.random() * b.mel.length)], t + step * (2 + Math.floor(Math.random() * 4)), 0.105, 4);
    }
    setTimeout(scheduleBar, step * 8 * 1000);
  }

  function onRunning() {
    disarm();
    if (playing) return;
    playing = true;
    var now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.55, now + 0.04); // instant 40ms click-free fade-in
    scheduleBar();
  }

  function unlock() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch (e) {}
    ensureGraph();
    // Play a 1-sample silent buffer to wake mobile WebKit/WebView hardware immediately on touchstart
    try {
      var buf = ctx.createBuffer(1, 1, 22050);
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch (e) {}
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      var p = ctx.resume();
      if (p && p.then) p.then(function () { if (ctx.state === 'running') onRunning(); }).catch(function () {});
    }
    if (ctx.state === 'running') onRunning();
  }

  var events = ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'click', 'keydown'];
  function disarm() {
    for (var i = 0; i < events.length; i++) {
      window.removeEventListener(events[i], unlock, true);
    }
  }
  for (var i = 0; i < events.length; i++) {
    window.addEventListener(events[i], unlock, true);
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
      ctx.resume().catch(function () {});
    }
  });

  // Attempt immediate start on page open (works whenever browser/WebView allows autoplay)
  try {
    ensureGraph();
    var r = ctx.resume();
    if (r && r.then) r.then(function () { if (ctx.state === 'running') onRunning(); }).catch(function () {});
    if (ctx.state === 'running') onRunning();
  } catch (e) {}
})();
