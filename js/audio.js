/* ============================================================
   audio.js — every sound on this page is synthesised live in
   the browser. No audio files, nothing to host, nothing to
   load. Web Audio API only.
   ============================================================ */

window.Sound = (function () {

  let ctx = null;
  let master, musicBus, sfxBus, delay, delayFb, wet;
  let noiseBuf = null;
  let musicPlaying = false;
  let schedulerId = null;
  let nextNoteTime = 0;
  let step = 0;
  let muted = false;

  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  /* ── Happy Birthday, in C. [midi, beats] ──────────────────
     Public domain since 2016, so we're in the clear.        */
  const MELODY = [
    [67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2],
    [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2],
    [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2],
    [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 2], [0, 2]
  ];

  /* one soft pad chord per bar-ish, following the melody */
  const PADS = [
    { at: 0,  notes: [48, 55, 64] },   // C
    { at: 6,  notes: [48, 55, 64] },   // C
    { at: 12, notes: [43, 50, 59] },   // G7-ish
    { at: 19, notes: [53, 60, 69] },   // F
    { at: 23, notes: [48, 55, 64] }    // C
  ];

  const BPM = 108;
  const beat = 60 / BPM;

  let dead = false;

  function boot() {
    if (ctx || dead) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { dead = true; return null; }
    try { ctx = new AC(); }
    catch (e) { dead = true; return null; }   // no audio device — page still works

    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);

    // a lo-fi shimmer tail — gives everything a music-box room
    delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.28;
    delayFb = ctx.createGain();
    delayFb.gain.value = 0.32;
    wet = ctx.createGain();
    wet.gain.value = 0.28;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2200;
    delay.connect(delayFb); delayFb.connect(tone); tone.connect(delay);
    delay.connect(wet); wet.connect(master);

    musicBus = ctx.createGain();
    musicBus.gain.value = 0.0;
    musicBus.connect(master); musicBus.connect(delay);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.6;
    sfxBus.connect(master); sfxBus.connect(delay);

    // shared noise buffer for pops / whooshes / breath
    const len = ctx.sampleRate * 1.2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    return ctx;
  }

  function resume() {
    boot();
    if (ctx && ctx.state === "suspended") ctx.resume();
  }

  /* ── voices ──────────────────────────────────────────────── */

  // glassy music-box tone: sine fundamental + a bell-ish partial
  function bell(freq, t, dur, gain, bus) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(bus);

    const o1 = ctx.createOscillator();
    o1.type = "sine"; o1.frequency.value = freq;

    const o2 = ctx.createOscillator();
    o2.type = "triangle"; o2.frequency.value = freq * 2.004;
    const g2 = ctx.createGain(); g2.gain.value = 0.22;
    o2.connect(g2); g2.connect(g);

    const o3 = ctx.createOscillator();
    o3.type = "sine"; o3.frequency.value = freq * 3.01;
    const g3 = ctx.createGain(); g3.gain.value = 0.08;
    o3.connect(g3); g3.connect(g);

    o1.connect(g);
    [o1, o2, o3].forEach(o => { o.start(t); o.stop(t + dur + 0.05); });
  }

  function pad(freqs, t, dur, gain) {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(400, t);
    f.frequency.linearRampToValueAtTime(1400, t + dur * 0.5);
    f.frequency.linearRampToValueAtTime(500, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.connect(g); g.connect(musicBus);

    freqs.forEach((fr, i) => {
      const o = ctx.createOscillator();
      o.type = i === 0 ? "sine" : "triangle";
      o.frequency.value = fr;
      o.detune.value = (i - 1) * 6;
      o.connect(f);
      o.start(t); o.stop(t + dur + 0.05);
    });
  }

  function noise(t, dur, filterType, freq, gain, q) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = filterType; f.frequency.value = freq;
    if (q) f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus);
    s.start(t); s.stop(t + dur + 0.05);
    return { f, g };
  }

  /* ── melody scheduler (lookahead, drift-free) ─────────────── */

  function schedule() {
    const AHEAD = 0.25;
    while (nextNoteTime < ctx.currentTime + AHEAD) {
      const idx = step % MELODY.length;
      const [note, beats] = MELODY[idx];
      const dur = beats * beat;

      if (note) bell(midi(note), nextNoteTime, Math.min(dur * 2.4, 2.2), 0.19, musicBus);

      const p = PADS.find(p => p.at === idx);
      if (p) pad(p.notes.map(midi), nextNoteTime, beat * 6, 0.055);

      nextNoteTime += dur;
      step++;
    }
    schedulerId = setTimeout(schedule, 60);
  }

  /* ── public API ──────────────────────────────────────────── */

  return {
    ready: () => !!ctx,

    unlock() { resume(); },

    startMusic() {
      resume();
      if (!ctx || musicPlaying) return;
      musicPlaying = true;
      step = 0;
      nextNoteTime = ctx.currentTime + 0.15;
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
      musicBus.gain.linearRampToValueAtTime(muted ? 0 : 0.55, ctx.currentTime + 1.6);
      schedule();
    },

    stopMusic() {
      if (!ctx || !musicPlaying) return;
      musicPlaying = false;
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
      musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
      clearTimeout(schedulerId);
    },

    isPlaying: () => musicPlaying,

    /* — sound effects — */

    pop() {
      resume(); if (!ctx) return;
      const t = ctx.currentTime;
      noise(t, 0.09, "bandpass", 1100 + Math.random() * 900, 0.9, 1.2);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(420 + Math.random() * 180, t);
      o.frequency.exponentialRampToValueAtTime(90, t + 0.09);
      g.gain.setValueAtTime(0.45, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g); g.connect(sfxBus);
      o.start(t); o.stop(t + 0.15);
    },

    whoosh() {
      resume(); if (!ctx) return;
      const t = ctx.currentTime;
      const { f } = noise(t, 0.55, "bandpass", 500, 0.5, 0.8);
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(2600, t + 0.35);
    },

    breath() {
      resume(); if (!ctx) return;
      const t = ctx.currentTime;
      const { f } = noise(t, 0.8, "lowpass", 900, 0.35);
      f.frequency.setValueAtTime(1400, t);
      f.frequency.exponentialRampToValueAtTime(320, t + 0.7);
    },

    sparkle(n) {
      resume(); if (!ctx) return;
      const t = ctx.currentTime;
      const scale = [72, 76, 79, 83, 84, 88];
      for (let i = 0; i < (n || 5); i++) {
        const note = scale[Math.floor(Math.random() * scale.length)];
        bell(midi(note), t + i * 0.055 + Math.random() * 0.02, 1.4, 0.12, sfxBus);
      }
    },

    chime() {
      resume(); if (!ctx) return;
      const t = ctx.currentTime;
      [72, 76, 79, 84].forEach((n, i) =>
        bell(midi(n), t + i * 0.09, 2.0, 0.16, sfxBus));
    },

    firework() {
      resume(); if (!ctx) return;
      const t = ctx.currentTime + 0.02;
      const { f, g } = noise(t, 0.9, "lowpass", 1800, 0.7);
      f.frequency.setValueAtTime(3000, t);
      f.frequency.exponentialRampToValueAtTime(200, t + 0.8);
      g.gain.setValueAtTime(0.8, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.4);
      og.gain.setValueAtTime(0.5, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      o.connect(og); og.connect(sfxBus);
      o.start(t); o.stop(t + 0.5);
    },

    setMuted(m) {
      muted = m;
      if (!ctx) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(m ? 0 : 0.9, ctx.currentTime + 0.3);
    }
  };
})();
