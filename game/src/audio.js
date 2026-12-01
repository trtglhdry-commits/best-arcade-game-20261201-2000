/* audio.js — synthesized sound only: Web Audio oscillators + noise, no files, no fetch.
   AudioContext starts on the first user gesture; M toggles mute; state survives reload. */
(function () {
  'use strict';

  var ML = window.ML;

  var AudioSys = (function () {
    var ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
    var muted = false;
    try { muted = window.localStorage.getItem('mothlight-muted') === '1'; } catch (e) { muted = false; }

    // Seeded variation for noise-buffer content only: deterministic, never Math.random.
    var _s = 0x9e3779b9;
    function rnd() {
      _s |= 0; _s = _s + 0x6d2b79f5 | 0;
      var t = Math.imul(_s ^ _s >>> 15, 1 | _s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }

    function ensure() {
      if (ctx) return ctx;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.32;
      musicBus.connect(master);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.9;
      sfxBus.connect(master);
      var len = ctx.sampleRate * 2;
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = rnd() * 2 - 1;
      noiseBuf = buf;
      return ctx;
    }

    function unlock() {
      var c = ensure();
      if (!c) return;
      if (c.state === 'suspended') c.resume();
    }

    function setMuted(m) {
      muted = !!m;
      try { window.localStorage.setItem('mothlight-muted', muted ? '1' : '0'); } catch (e) {}
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.02);
    }

    function toggleMute() { setMuted(!muted); return muted; }
    function isMuted() { return muted; }

    return {
      ensure: ensure, unlock: unlock, setMuted: setMuted,
      toggleMute: toggleMute, isMuted: isMuted,
      get ctx() { return ctx; },
      get master() { return master; },
      get musicBus() { return musicBus; },
      get sfxBus() { return sfxBus; },
      get noiseBuf() { return noiseBuf; },
    };
  })();

  /** One ADSR-ish tone: osc -> gain envelope -> optional lowpass -> bus. */
  function tone(o) {
    var c = AudioSys.ensure();
    if (!c) return;
    var type = o.type || 'sine';
    var freq = o.freq || 440;
    var dur = o.dur || 0.15;
    var vol = o.vol == null ? 0.5 : Math.max(0, Math.min(1, o.vol));
    var at = o.at || 0;
    var t0 = c.currentTime + at;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, freq), t0);
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.freqEnd), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.002);
    g.gain.setTargetAtTime(0.0001, t0 + 0.002, dur / 4);
    var head = osc;
    if (o.lp) {
      var f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(o.lp, t0);
      if (o.lpEnd) f.frequency.exponentialRampToValueAtTime(o.lpEnd, t0 + dur);
      osc.connect(f);
      head = f;
    }
    head.connect(g);
    g.connect(o.bus || AudioSys.sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  /** One filtered noise burst. */
  function noise(o) {
    var c = AudioSys.ensure();
    if (!c || !AudioSys.noiseBuf) return;
    var dur = o.dur || 0.2;
    var vol = o.vol == null ? 0.5 : o.vol;
    var at = o.at || 0;
    var t0 = c.currentTime + at;
    var src = c.createBufferSource();
    src.buffer = AudioSys.noiseBuf;
    src.loop = true;
    var f = c.createBiquadFilter();
    f.type = o.filter || 'lowpass';
    f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.freq || 1200, t0);
    if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(10, o.freqEnd), t0 + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.003);
    g.gain.setTargetAtTime(0.0001, t0 + 0.003, dur / 4);
    src.connect(f);
    f.connect(g);
    g.connect(o.bus || AudioSys.sfxBus);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  function note(freq, at, dur, type, vol) {
    tone({ type: type || 'square', freq: freq, at: at, dur: dur, vol: vol == null ? 0.3 : vol });
  }

  var SFX = {
    click: function () {
      noise({ dur: 0.008, vol: 0.35, filter: 'bandpass', freq: 3500, q: 3 });
      tone({ type: 'sine', freq: 1900, freqEnd: 900, dur: 0.05, vol: 0.25 });
    },
    /** Pickup blip, pitch rising with the combo: rate = 2 ** (combo / 12). */
    coin: function (combo) {
      var r = Math.pow(2, (combo || 0) / 12);
      tone({ type: 'square', freq: 988 * r, dur: 0.07, vol: 0.22 });
      tone({ type: 'square', freq: 1319 * r, at: 0.07, dur: 0.28, vol: 0.22 });
      tone({ type: 'sine', freq: 1976 * r, at: 0.07, dur: 0.22, vol: 0.12 });
    },
    /** Golden ember: brighter, longer, two-note chime. */
    ember: function (combo) {
      var r = Math.pow(2, (combo || 0) / 12);
      tone({ type: 'triangle', freq: 1319 * r, dur: 0.1, vol: 0.3 });
      tone({ type: 'triangle', freq: 1760 * r, at: 0.09, dur: 0.3, vol: 0.3 });
      tone({ type: 'sine', freq: 2637 * r, at: 0.09, dur: 0.25, vol: 0.14 });
    },
    /** Near-miss whoosh + tick: the "CLOSE!" reward. */
    nearMiss: function () {
      noise({ dur: 0.18, vol: 0.3, filter: 'bandpass', freq: 500, freqEnd: 2600, q: 2 });
      tone({ type: 'sine', freq: 1568, dur: 0.06, vol: 0.2 });
    },
    hit: function () {
      noise({ dur: 0.012, vol: 0.4, filter: 'bandpass', freq: 1800, q: 2 });
      noise({ dur: 0.09, vol: 0.5, freq: 1500, freqEnd: 300 });
      tone({ type: 'sine', freq: 160, freqEnd: 70, dur: 0.12, vol: 0.5 });
      noise({ at: 0.02, dur: 0.3, vol: 0.25, freq: 250 });
    },
    waveClear: function () {
      [523, 659, 784, 1047].forEach(function (f, i) { note(f, i * 0.11, 0.22, 'square', 0.25); });
      note(1319, 0.44, 0.5, 'square', 0.25);
      tone({ type: 'sine', freq: 2093, at: 0.44, dur: 0.5, vol: 0.12 });
    },
    gameOver: function () {
      [392, 370, 349, 311].forEach(function (f, i) { note(f, i * 0.16, 0.25, 'triangle', 0.25); });
    },
  };

  /* Tiny step sequencer: 16-step bars, lead + bass + hat + kick, lookahead scheduler. */
  var Music = (function () {
    var timer = null, step = 0, nextTime = 0, current = null, barCount = 0;
    var BPM = 116, STEPS = 16;
    var SPB = 60 / BPM / 4;
    function N(m) { return 440 * Math.pow(2, (m - 69) / 12); }

    var TRACKS = {
      calm: {
        lead: [72, null, null, null, 76, null, null, null, 79, null, null, null, 76, null, 74, null],
        bass: [48, null, null, null, null, null, null, null, 53, null, null, null, null, null, null, null],
        hat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        kick: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      },
      upbeat: {
        lead: [72, null, 76, null, 79, null, 76, null, 81, null, 79, 76, 74, 76, null, null],
        bass: [48, null, null, 48, null, null, 53, null, 45, null, null, 45, null, null, 50, null],
        hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      },
      tense: {
        lead: [69, null, null, 72, null, null, 70, null, 69, null, null, 67, null, 65, null, null],
        bass: [45, null, 45, null, 45, null, 43, null, 41, null, 41, null, 43, null, 43, null],
        hat: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
        kick: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
      },
    };

    function scheduleStep(s, t) {
      var tr = TRACKS[current];
      if (!tr || !AudioSys.ctx) return;
      var at = t - AudioSys.ctx.currentTime;
      var lead = tr.lead[s];
      if (lead != null) {
        // Every 4th bar the lead lifts 2 semitones for one bar: anti-repetition, deterministic.
        var shift = (barCount % 4 === 3) ? 2 : 0;
        tone({ type: 'square', freq: N(lead + shift), at: at, dur: SPB * 0.9, vol: 0.13, bus: AudioSys.musicBus });
      }
      if (tr.bass[s] != null) {
        tone({ type: 'triangle', freq: N(tr.bass[s]), at: at, dur: SPB * 1.8, vol: 0.2, bus: AudioSys.musicBus });
      }
      if (tr.hat[s]) noise({ at: at, dur: 0.03, vol: 0.05, filter: 'highpass', freq: 6000, bus: AudioSys.musicBus });
      if (tr.kick[s]) tone({ type: 'sine', freq: 120, freqEnd: 45, at: at, dur: 0.12, vol: 0.28, bus: AudioSys.musicBus });
    }

    function tick() {
      var c = AudioSys.ctx;
      if (!c) return;
      while (nextTime < c.currentTime + 0.1) {
        scheduleStep(step, nextTime);
        nextTime += SPB;
        step = (step + 1) % STEPS;
        if (step === 0) barCount++;
      }
    }

    function start(name) {
      var c = AudioSys.ensure();
      if (!c) return;
      if (timer) clearInterval(timer);
      current = TRACKS[name] ? name : 'upbeat';
      step = 0;
      barCount = 0;
      nextTime = c.currentTime + 0.05;
      timer = setInterval(tick, 25);
    }

    function switchTo(name) {
      if (!TRACKS[name] || name === current) return;
      var c = AudioSys.ctx;
      if (!c) return;
      var msUntilBar = (STEPS - step) * SPB * 1000;
      setTimeout(function () { current = name; }, msUntilBar);
    }

    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      current = null;
    }

    return { start: start, switchTo: switchTo, stop: stop, get current() { return current; } };
  })();

  // Unlock audio on every first gesture; M toggles mute.
  ['pointerdown', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { AudioSys.unlock(); }, { passive: true });
  });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'm' || e.key === 'M') AudioSys.toggleMute();
  });
  document.addEventListener('visibilitychange', function () {
    if (!AudioSys.ctx || !AudioSys.musicBus) return;
    var target = document.hidden ? 0 : 0.32;
    AudioSys.musicBus.gain.setTargetAtTime(target, AudioSys.ctx.currentTime, 0.1);
  });

  window.ML.AudioSys = AudioSys;
  window.ML.SFX = SFX;
  window.ML.Music = Music;
})();
