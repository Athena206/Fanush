/* Soft piano background music (Web Audio, no files). Loaded first so it starts without waiting for other scripts. */
(function () {
  'use strict';
  function rand(a, b) { return a + Math.random() * (b - a); }
  var cue = null;
  function showCue() {
    if (cue || !document.body) return;
    cue = document.createElement('div'); cue.className = 'music-cue'; cue.textContent = '\u266a tap anywhere to begin the music';
    document.body.appendChild(cue);
  }
  function hideCue() { if (cue) { cue.remove(); cue = null; } }
  /* ---------- Ambient sound: flowing water + calm music (Web Audio, no files) ---------- */
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null, soundOn = false, started = false;

  // Soft piano (additive sines with a quick hammer attack and long decay) playing a slow, gentle pattern
  function buildMusic() {
    var bus = ctx.createGain(); bus.gain.value = 0.9;
    var delay = ctx.createDelay(2); delay.delayTime.value = 0.42;
    var fb = ctx.createGain(); fb.gain.value = 0.38;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    var wet = ctx.createGain(); wet.gain.value = 0.4;
    bus.connect(master); bus.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(wet); wet.connect(master);

    function note(freq, t, vol, dur) {
      [[1, 1], [2, 0.32], [3, 0.12], [4, 0.05]].forEach(function (p, k) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = freq * p[0] * (1 + (Math.random() - 0.5) * 0.0015);
        var peak = vol * p[1], d = dur / (1 + k * 0.7);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.012);
        g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.25);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.1);
      });
    }
    var N = { D2: 73.42, B1: 61.74, G1: 49, A1: 55, D3: 146.83, B2: 123.47, G2: 98, A2: 110,
      D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392, A4: 440, B4: 493.88, Cs5: 554.37, D5: 587.33, E5: 659.25, Fs5: 739.99 };
    // one chord per bar: bass note + arpeggio pool + a sparse melody pool
    var bars = [
      { bass: [N.D2, N.D3], arp: [N.Fs4, N.A4, N.D5, N.A4], mel: [N.Fs5, N.E5, N.D5] },          // D
      { bass: [N.B1, N.B2], arp: [N.D4, N.Fs4, N.B4, N.Fs4], mel: [N.D5, N.Fs5, N.E5] },         // Bm
      { bass: [N.G1, N.G2], arp: [N.D4, N.G4, N.B4, N.G4], mel: [N.B4, N.D5, N.A4] },            // G
      { bass: [N.A1, N.A2], arp: [N.E4, N.A4, N.Cs5, N.A4], mel: [N.Cs5, N.E5, N.D5] }           // A
    ];
    var step = 0.9, bi = 0; // slow, relaxed tempo (~66 bpm eighth-notes)
    function bar() {
      if (soundOn) {
        var b = bars[bi++ % bars.length], t = ctx.currentTime + 0.1;
        note(b.bass[0], t, 0.16, 5); note(b.bass[1], t + 0.02, 0.1, 5);
        for (var i = 0; i < 8; i++) {
          if (Math.random() < 0.12) continue; // little breaths in the rhythm
          note(b.arp[i % 4], t + i * step, 0.075, 3.2);
        }
        if (Math.random() < 0.8) note(b.mel[Math.floor(Math.random() * b.mel.length)], t + step * (2 + Math.floor(Math.random() * 4)), 0.1, 4);
      }
      setTimeout(bar, step * 8 * 1000);
    }
    bar();
  }

  function startSound() {
    if (!AC) return;
    if (!ctx) {
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      ctx.onstatechange = function () { if (ctx.state === 'running') hideCue(); };
      buildMusic();
    }
    if (ctx.state === 'suspended') ctx.resume();
    if (!started) { started = true; soundOn = true; master.gain.setTargetAtTime(0.5, ctx.currentTime, 0.6); }
    if (ctx.state === 'running') hideCue();
  }
  // Browsers block audio until the visitor interacts, so try now, then start on the first tap/click/key.
  function armAutoStart() {
    var events = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
    function go() {
      events.forEach(function (e) { window.removeEventListener(e, go, true); });
      startSound();
    }
    events.forEach(function (e) { window.addEventListener(e, go, true); });
    try { startSound(); if (ctx && ctx.state === 'running') { events.forEach(function (e) { window.removeEventListener(e, go, true); }); } } catch (err) {}
  }



  // If the browser blocked autoplay, show a gentle cue until the first tap.
  document.addEventListener('DOMContentLoaded', function () { if (!ctx || ctx.state !== 'running') showCue(); });
  armAutoStart();
})();

