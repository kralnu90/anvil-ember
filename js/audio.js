/* ==========================================================================
   Anvil & Ember: every sound in the game, made from scratch with WebAudio.
   No sound files. Nothing starts until the player's first tap.
   ========================================================================== */
'use strict';

AE.audio = (function () {
  let ctx = null,
    music = null,
    sfx = null,
    musicEcho = null,
    sfxEcho = null,
    noiseBuf = null,
    crackle = null;
  const vol = { music: 0.6, sfx: 0.8 };

  /* ---------- setting up ---------- */
  function start() {
    if (ctx) {
      wake();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    try {
      ctx = new Ctor();
    } catch (e) {
      ctx = null;
      return;
    }
    // Everything passes through a gentle squeeze, then a firm ceiling, so a big clang never crackles.
    const out = ctx.createDynamicsCompressor(),
      ceiling = ctx.createDynamicsCompressor(),
      master = ctx.createGain();
    out.threshold.value = -16;
    out.ratio.value = 3;
    out.attack.value = 0.004;
    out.release.value = 0.18;
    ceiling.threshold.value = -5;
    ceiling.knee.value = 0;
    ceiling.ratio.value = 20;
    ceiling.attack.value = 0.001;
    ceiling.release.value = 0.09;
    master.gain.value = 0.82;
    out.connect(ceiling);
    ceiling.connect(master);
    master.connect(ctx.destination);
    music = ctx.createGain();
    sfx = ctx.createGain();
    music.connect(out);
    sfx.connect(out);
    // A small stone room, so nothing sounds bone dry.
    const len = Math.floor(ctx.sampleRate * 1.3),
      room = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = room.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const echo = ctx.createConvolver(),
      wet = ctx.createGain();
    echo.buffer = room;
    wet.gain.value = 0.22;
    echo.connect(wet);
    wet.connect(out);
    musicEcho = ctx.createGain();
    sfxEcho = ctx.createGain();
    musicEcho.connect(echo);
    sfxEcho.connect(echo);
    const n = Math.floor(ctx.sampleRate * 2);
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) nd[i] = Math.random() * 2 - 1;
    // The low breath of the fire.
    crackle = ctx.createGain();
    crackle.gain.value = 0;
    crackle.connect(sfx);
    const src = ctx.createBufferSource(),
      lp = ctx.createBiquadFilter();
    src.buffer = noiseBuf;
    src.loop = true;
    lp.type = 'lowpass';
    lp.frequency.value = 190;
    src.connect(lp);
    lp.connect(crackle);
    src.start();
    setVolumes(vol);
    nextStep = ctx.currentTime + 0.4;
  }
  function setVolumes(v) {
    vol.music = v.music;
    vol.sfx = v.sfx;
    if (!ctx) return;
    // Squared, so the bottom half of the slider is useful too.
    for (const node of [music, musicEcho])
      node.gain.setTargetAtTime(vol.music * vol.music * 0.9, ctx.currentTime, 0.04);
    for (const node of [sfx, sfxEcho])
      node.gain.setTargetAtTime(vol.sfx * vol.sfx * 1.1, ctx.currentTime, 0.04);
  }
  const sleep = () => {
    if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
  };
  const wake = () => {
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  }; // iPhones also use "interrupted"
  const ready = () => ctx && ctx.state === 'running' && vol.sfx > 0;

  /* ---------- building blocks ---------- */
  function tone(o) {
    // { f, to, type, at, len, v, attack, wet, bus }
    const at = ctx.currentTime + (o.at || 0),
      osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, at);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + (o.slide || o.len));
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(o.v, at + (o.attack || 0.004));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + o.len);
    osc.connect(gain);
    gain.connect(o.bus || sfx);
    if (o.wet) gain.connect(o.bus === music ? musicEcho : sfxEcho);
    osc.start(at);
    osc.stop(at + o.len + 0.05);
  }
  function hush(o) {
    // filtered noise: { type, f, to, q, at, len, v, attack, wet }
    const at = ctx.currentTime + (o.at || 0),
      src = ctx.createBufferSource(),
      flt = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    src.buffer = noiseBuf;
    src.loop = true;
    flt.type = o.type || 'bandpass';
    flt.Q.value = o.q || 0.8;
    flt.frequency.setValueAtTime(o.f, at);
    if (o.to) flt.frequency.exponentialRampToValueAtTime(o.to, at + o.len);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(o.v, at + (o.attack || 0.003));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + o.len);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(sfx);
    if (o.wet) gain.connect(sfxEcho);
    src.start(at, Math.random() * 1.5);
    src.stop(at + o.len + 0.05);
  }
  const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const note = (semi, base) => (base || 392) * Math.pow(2, semi / 12);

  /* ---------- the sounds ---------- */
  const FX = {
    tap() {
      tone({ f: 620, to: 300, len: 0.07, v: 0.3, type: 'triangle' });
      hush({ f: 2400, len: 0.025, v: 0.16 });
    },
    back() {
      tone({ f: 420, to: 220, len: 0.08, v: 0.28, type: 'triangle' });
      hush({ f: 1500, len: 0.025, v: 0.14 });
    },
    nope() {
      tone({ f: 190, to: 150, len: 0.13, v: 0.2, type: 'triangle' });
    },
    page() {
      hush({ f: 3200, to: 1400, q: 0.5, len: 0.2, v: 0.16, attack: 0.04 });
    },
    // A combo climbs the scale; landing close to the sweet spot adds depth and ring.
    clang(combo, good) {
      const f = note(STEPS[Math.min(9, Math.max(0, combo))], 330),
        ring = 0.35 + good * 1.1;
      [
        [1, 0.2],
        [2.76, 0.13],
        [5.4, 0.075],
        [8.93, 0.035]
      ].forEach(([r, v], i) => {
        tone({ f: f * r, len: ring / (1 + i * 0.7), v: v * (0.5 + good * 0.6), wet: true });
      });
      tone({ f: f * 1.004, len: ring * 0.8, v: 0.08 * good, wet: true });
      hush({ type: 'highpass', f: 3800, len: 0.05, v: 0.26 });
      tone({ f: 170 - good * 30, to: 48, len: 0.2 + good * 0.12, v: 0.22 + good * 0.3 });
    },
    bellows() {
      hush({ type: 'lowpass', f: 700, to: 240, len: 0.5, v: 0.34, attack: 0.14 });
    },
    heat(zone) {
      if (zone === 'perfect') {
        tone({ f: 523, len: 0.7, v: 0.16, wet: true });
        tone({ f: 784, at: 0.09, len: 0.8, v: 0.15, wet: true });
        tone({ f: 1047, at: 0.18, len: 0.9, v: 0.12, wet: true });
      } else if (zone === 'warm') {
        tone({ f: 440, len: 0.5, v: 0.15, wet: true });
        tone({ f: 554, at: 0.09, len: 0.5, v: 0.11, wet: true });
      } else if (zone === 'hot') {
        hush({ type: 'highpass', f: 2600, len: 0.5, v: 0.13 });
        tone({ f: 330, to: 262, len: 0.3, v: 0.13, type: 'triangle' });
      } else tone({ f: 262, to: 220, len: 0.35, v: 0.15, type: 'triangle' });
    },
    plunge(good) {
      hush({ type: 'lowpass', f: 900, to: 200, len: 0.35, v: 0.55 });
      hush({
        f: 6800,
        to: 2300,
        q: 0.4,
        len: 1.5 + good * 1.1,
        v: 0.5 + good * 0.2,
        attack: 0.03,
        wet: true
      });
      for (let i = 0; i < 12; i++)
        tone({
          f: 180 + Math.random() * 380,
          to: 420 + Math.random() * 500,
          at: 0.15 + Math.random() * 1.1,
          len: 0.07,
          v: 0.07
        });
    },
    polish(i, good) {
      const f = note(STEPS[Math.min(9, i)], 784);
      tone({ f, len: 0.55, v: 0.15, wet: true });
      tone({ f: f * 2.01, len: 0.3, v: 0.05 + good * 0.05, wet: true });
      hush({ f: 5200, len: 0.12, v: 0.07, attack: 0.03 });
    },
    whoosh() {
      hush({ f: 420, to: 3600, q: 0.7, len: 0.55, v: 0.42, attack: 0.16 });
    },
    roll() {
      for (let i = 0; i < 22; i++) {
        const v = 0.05 + 0.2 * (i / 22);
        hush({ type: 'lowpass', f: 420, at: i * 0.045, len: 0.07, v });
        tone({ f: 130, to: 90, at: i * 0.045, len: 0.06, v: v * 0.8 });
      }
    },
    stamp(grade) {
      tone({ f: 130, to: 40, len: 0.32, v: 0.5 });
      hush({ type: 'lowpass', f: 1500, len: 0.1, v: 0.3 });
      if (grade >= 2) FX.clang(grade, 0.5 + grade * 0.12);
    },
    fanfare(grade) {
      const tunes = [
        [0, 4],
        [0, 4, 7],
        [0, 4, 7, 12],
        [0, 4, 7, 12, 16],
        [0, 4, 7, 12, 16, 19, 24]
      ];
      tunes[grade].forEach((n, i) => {
        const last = i === tunes[grade].length - 1;
        for (const [k, v] of [
          [1, 0.17],
          [2, 0.05]
        ])
          tone({
            f: note(n, 392) * k,
            at: i * 0.105,
            len: last ? 1.5 : 0.42,
            v,
            type: k === 1 ? 'triangle' : 'sine',
            wet: true
          });
      });
      const end = (tunes[grade].length - 1) * 0.105;
      if (grade >= 3)
        [0, 4, 7].forEach((n) =>
          tone({ f: note(n, 196), at: end, len: 1.9, v: 0.12, type: 'triangle', wet: true })
        );
      if (grade === 4)
        for (let i = 0; i < 10; i++)
          tone({ f: note(STEPS[i % 10], 1568), at: end + 0.15 + i * 0.07, len: 0.5, v: 0.05, wet: true });
    },
    tick(i) {
      tone({ f: 1500 + (i % 6) * 90, len: 0.05, v: 0.07, type: 'triangle' });
    },
    kbuks() {
      tone({ f: 1175, len: 0.12, v: 0.22, type: 'triangle' });
      tone({ f: 1760, at: 0.075, len: 0.5, v: 0.24, type: 'triangle', wet: true });
      tone({ f: 3520, at: 0.075, len: 0.2, v: 0.04 });
    },
    bell() {
      [
        [1319, 0],
        [1047, 0.26]
      ].forEach(([f, at]) => {
        tone({ f, at, len: 1.3, v: 0.17, wet: true });
        tone({ f: f * 2.4, at, len: 0.5, v: 0.05, wet: true });
      });
    },
    rank() {
      [
        [0, 0],
        [0, 0.14],
        [0, 0.28],
        [5, 0.42],
        [9, 0.7],
        [7, 0.84],
        [12, 1.05]
      ].forEach(([n, at]) => {
        for (const [k, v] of [
          [1, 0.17],
          [1.5, 0.07],
          [0.5, 0.1]
        ])
          tone({ f: note(n, 392) * k, at, len: n === 12 ? 1.8 : 0.4, v, type: 'triangle', wet: true });
      });
      hush({ type: 'highpass', f: 5200, at: 1.05, len: 1.4, v: 0.1, wet: true });
    },
    purr() {
      const at = ctx.currentTime,
        src = ctx.createBufferSource(),
        lp = ctx.createBiquadFilter(),
        am = ctx.createGain(),
        env = ctx.createGain(),
        lfo = ctx.createOscillator(),
        depth = ctx.createGain();
      src.buffer = noiseBuf;
      src.loop = true;
      lp.type = 'lowpass';
      lp.frequency.value = 330;
      am.gain.value = 0.5;
      lfo.frequency.value = 25;
      depth.gain.value = 0.5;
      env.gain.setValueAtTime(0.0001, at);
      env.gain.linearRampToValueAtTime(0.75, at + 0.2);
      env.gain.setValueAtTime(0.75, at + 1);
      env.gain.linearRampToValueAtTime(0.0001, at + 1.6);
      lfo.connect(depth);
      depth.connect(am.gain);
      src.connect(lp);
      lp.connect(am);
      am.connect(env);
      env.connect(sfx);
      src.start(at);
      lfo.start(at);
      src.stop(at + 1.7);
      lfo.stop(at + 1.7);
      tone({ f: 540, to: 760, len: 0.16, v: 0.1, type: 'triangle', attack: 0.03 });
    },
    door() {
      tone({ f: 95, to: 70, len: 0.5, v: 0.24, type: 'sawtooth', attack: 0.1 });
      hush({ type: 'lowpass', f: 420, at: 0.45, len: 0.2, v: 0.5 });
    }
  };
  // Every sound goes through here, so a missing or sleeping audio engine is never an error.
  function play(name, a, b) {
    if (!ready() || !FX[name]) return;
    try {
      FX[name](a, b);
    } catch (e) {
      /* sound is a treat, never a crash */
    }
  }

  /* ---------- music: a small tune for lute, music box and, one day, flute ---------- */
  const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const freq = (n) => 440 * Math.pow(2, (SEMI[n.slice(0, -1)] + (Number(n.slice(-1)) - 4) * 12 - 9) / 12);
  const CHORD = {
    // bass, then the notes a hand would pick through
    G: ['G2', 'D3', 'G3', 'B3', 'D4'],
    D: ['D2', 'A2', 'D3', 'F#3', 'A3'],
    Em: ['E2', 'B2', 'E3', 'G3', 'B3'],
    C: ['C2', 'G2', 'C3', 'E3', 'G3'],
    Bm: ['B2', 'F#3', 'B3', 'D4', 'F#4'],
    Am: ['A2', 'E3', 'A3', 'C4', 'E4'],
    B: ['B2', 'F#3', 'B3', 'D#4', 'F#4']
  };
  const PICK = [
    [1, 3, 4, 3, 2, 3],
    [1, 2, 4, 3, 4, 2],
    [2, 3, 4, 2, 3, 4]
  ];
  const SONGS = {
    hearth: {
      step: 0.27,
      chords: 'G D Em C G D C D G D Em C G D C G Em Bm C G Am G C D G D Em C G D C G'.split(' '),
      tune: [
        'D5 - B4 G4 - A4',
        'A4 - - F#4 - A4',
        'B4 - G4 E4 - G4',
        'G4 - - E4 - -',
        'D5 - B4 G4 - B4',
        'A4 - F#4 D4 - F#4',
        'E4 - G4 C5 - B4',
        'A4 - - - - -',
        'D5 - B4 G4 - A4',
        'A4 - - F#4 - A4',
        'B4 - D5 E5 - D5',
        'C5 - - G4 - -',
        'D5 - B4 G4 - B4',
        'A4 - F#4 A4 - B4',
        'C5 - B4 A4 - E4',
        'G4 - - - - -',
        'E5 - D5 B4 - G4',
        'F#4 - B4 D5 - -',
        'C5 - B4 A4 - G4',
        'B4 - - G4 - -',
        'C5 - A4 E4 - A4',
        'B4 - G4 D4 - G4',
        'E4 - G4 C5 - E5',
        'D5 - - - - A4',
        'D5 - B4 G4 - A4',
        'A4 - - F#4 - A4',
        'B4 - D5 E5 - D5',
        'C5 - - G4 - -',
        'D5 - B4 G4 - B4',
        'A4 - F#4 A4 - B4',
        'C5 - B4 A4 - E4',
        'G4 - - - - -'
      ]
    },
    trial: {
      step: 0.25,
      chords: 'Em Em C D Em Em C B G D Am Em C G Am B'.split(' '),
      tune: [
        'E4 - G4 B4 - -',
        'B4 - A4 G4 - F#4',
        'G4 - E4 C5 - -',
        'A4 - F#4 D5 - -',
        'E5 - D5 B4 - G4',
        'B4 - A4 G4 - F#4',
        'E4 - G4 C5 - B4',
        'B4 - - D#5 - -',
        'D5 - B4 G4 - -',
        'A4 - F#4 D4 - -',
        'C5 - A4 E4 - -',
        'B4 - G4 E4 - -',
        'E4 - G4 C5 - -',
        'D5 - B4 G4 - -',
        'C5 - B4 A4 - G4',
        'F#4 - - B4 - -'
      ]
    }
  };
  for (const s of Object.values(SONGS)) s.tune = s.tune.map((bar) => bar.split(' '));
  let song = 'hearth',
    full = false,
    step = 0,
    pass = 0,
    nextStep = 0;
  const strings = new Map();
  function pluck(name) {
    // Karplus-Strong: a burst of noise chasing its own tail sounds like a string
    let b = strings.get(name);
    if (!b) {
      const sr = ctx.sampleRate,
        f = freq(name),
        n = Math.max(2, Math.round(sr / f - 0.5)),
        len = Math.floor(sr * (f < 200 ? 2.4 : 1.7)),
        ring = new Float32Array(n);
      b = ctx.createBuffer(1, len, sr);
      const d = b.getChannelData(0);
      let last = 0,
        sum = 0;
      for (let i = 0; i < n; i++) {
        last = last * 0.45 + (Math.random() * 2 - 1) * 0.55;
        ring[i] = last;
        sum += last;
      }
      for (let i = 0; i < n; i++) ring[i] -= sum / n; // centred, so it only ever wobbles about zero
      const keep = f < 200 ? 0.4985 : 0.4972;
      for (let i = 0, k = 0; i < len; i++) {
        const nx = (k + 1) % n;
        d[i] = ring[k];
        ring[k] = (ring[k] + ring[nx]) * keep;
        k = nx;
      }
      for (let i = 0; i < 400; i++) d[len - 1 - i] *= i / 400;
      strings.set(name, b);
    }
    return b;
  }
  function string(name, at, v) {
    const s = ctx.createBufferSource(),
      a = ctx.createGain();
    s.buffer = pluck(name);
    a.gain.value = v;
    s.connect(a);
    a.connect(music);
    a.connect(musicEcho);
    s.start(Math.max(ctx.currentTime, at + (Math.random() - 0.5) * 0.012));
  }
  function musicBox(name, at, v) {
    for (const [k, w] of [
      [2, 1],
      [6.02, 0.22]
    ])
      tone({
        f: freq(name) * k,
        at: Math.max(0, at - ctx.currentTime),
        len: 1.1 / Math.sqrt(k / 2),
        v: v * w,
        wet: true,
        bus: music
      });
  }
  function flute(name, at, len, v) {
    const a = Math.max(ctx.currentTime, at),
      o = ctx.createOscillator(),
      e = ctx.createGain(),
      lfo = ctx.createOscillator(),
      dep = ctx.createGain(),
      f = freq(name);
    o.type = 'triangle';
    o.frequency.setValueAtTime(f * 0.985, a);
    o.frequency.linearRampToValueAtTime(f, a + 0.06);
    lfo.frequency.value = 5.2;
    dep.gain.setValueAtTime(0, a);
    dep.gain.linearRampToValueAtTime(f * 0.007, a + 0.35);
    e.gain.setValueAtTime(0.0001, a);
    e.gain.linearRampToValueAtTime(v, a + 0.07);
    e.gain.setValueAtTime(v * 0.85, a + Math.max(0.1, len - 0.09));
    e.gain.linearRampToValueAtTime(0.0001, a + len + 0.05);
    lfo.connect(dep);
    dep.connect(o.frequency);
    o.connect(e);
    e.connect(music);
    e.connect(musicEcho);
    o.start(a);
    lfo.start(a);
    o.stop(a + len + 0.1);
    lfo.stop(a + len + 0.1);
  }
  function drum(at, v) {
    tone({ f: 105, to: 52, at: Math.max(0, at - ctx.currentTime), len: 0.28, v, bus: music });
  }
  function pad(chord, at, len, v) {
    for (const n of CHORD[chord].slice(2)) {
      const a = Math.max(ctx.currentTime, at),
        o = ctx.createOscillator(),
        e = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq(n);
      e.gain.setValueAtTime(0.0001, a);
      e.gain.linearRampToValueAtTime(v, a + len * 0.4);
      e.gain.linearRampToValueAtTime(0.0001, a + len * 1.15);
      o.connect(e);
      e.connect(music);
      o.start(a);
      o.stop(a + len * 1.2);
    }
  }

  function playStep(at) {
    const s = SONGS[song],
      bar = Math.floor(step / 6) % s.chords.length,
      beat = step % 6,
      c = CHORD[s.chords[bar]],
      trial = song === 'trial';
    const pattern = PICK[(bar + (bar >> 2)) % PICK.length];
    if (beat === 0) {
      string(c[0], at, 0.55);
      pad(s.chords[bar], at, s.step * 6, trial ? 0.03 : 0.022);
    }
    if (beat === 3 && bar % 2) string(c[1], at, 0.3);
    string(c[pattern[beat]], at, beat === 0 ? 0.3 : beat === 3 ? 0.26 : 0.19);
    const n = s.tune[bar][beat],
      sing = full || trial || pass % 2 === 1 || (bar >= 16 && pass > 0);
    if (n !== '-' && sing) {
      if (full) {
        let hold = 1;
        while (beat + hold < 6 && s.tune[bar][beat + hold] === '-') hold++;
        flute(n, at, hold * s.step, 0.085);
      }
      musicBox(n, at, full ? 0.022 : trial ? 0.05 : 0.042);
    }
    if (trial) {
      if (beat === 0) drum(at, 0.42);
      if (beat === 3 || beat === 5) drum(at, 0.16);
    } else if (full && (beat === 0 || beat === 3)) drum(at, beat ? 0.12 : 0.24);
    step++;
    if (step >= s.chords.length * 6) {
      step = 0;
      pass++;
    }
  }
  // Called every frame. Books notes a little ahead so the tune never stutters.
  function tick(view) {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime,
      near = view === 'heat' ? 1 : view === 'forge' ? 0.55 : view === 'dawn' ? 0 : 0.3;
    crackle.gain.setTargetAtTime(near * 0.5, now, 0.4);
    if (vol.sfx > 0 && Math.random() < near * 0.09)
      hush({
        f: 1200 + Math.random() * 2600,
        q: 2,
        len: 0.012 + Math.random() * 0.03,
        v: 0.05 + Math.random() * 0.12 * near
      });
    if (vol.music <= 0) {
      nextStep = now + 0.1;
      return;
    }
    if (nextStep < now - 0.5) nextStep = now + 0.08;
    while (nextStep < now + 0.32) {
      try {
        playStep(nextStep);
      } catch (e) {
        /* skip a note rather than a beat */
      }
      nextStep += SONGS[song].step;
    }
  }
  // full = the version they sing at the inn, once you've earned it
  function setSong(name, isFull) {
    full = !!isFull;
    if (name !== song) {
      song = name;
      step = 0;
      pass = 0;
    }
  }

  return { start, sleep, wake, setVolumes, play, tick, setSong };
})();
