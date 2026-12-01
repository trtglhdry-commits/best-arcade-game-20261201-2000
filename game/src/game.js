/* game.js — the game itself: state machine, fixed-step update, scoring, shot modes. */
(function () {
  'use strict';

  var ML = window.ML;
  var DT = 1 / 60;
  var W = 1280, H = 720;
  var BASE_SEED = 20261201;

  function createGame() {
    var g = {
      seed: BASE_SEED,
      rng: ML.mulberry32(BASE_SEED),
      step: 0,
      mode: 'title', // 'title' | 'playing' | 'over'
      score: 0,
      combo: 1,
      bestCombo: 1,
      lives: 3,
      maxLives: 3,
      wave: 1,
      collected: 0,
      waveTarget: 14,
      wavesCleared: 0,
      moth: ML.createMoth(),
      motes: [],
      bats: [],
      thorns: [],
      particles: ML.createParticles(220),
      texts: ML.createTexts(24),
      shake: 0,
      hitStop: 0,
      banner: null,
      bannerTimer: 0,
      shot: null, // 'title' | 'play' | 'late' | 'golden' | 'over' | null
      autopilot: false,
    };
    ML.startWave(g, 1);
    return g;
  }

  function resetRun(g) {
    g.rng = ML.mulberry32(BASE_SEED + g.wave * 7919);
    g.score = 0;
    g.combo = 1;
    g.bestCombo = 1;
    g.lives = g.maxLives;
    g.wavesCleared = 0;
    g.moth = ML.createMoth();
    g.particles = ML.createParticles(220);
    g.texts = ML.createTexts(24);
    g.shake = 0;
    g.hitStop = 0;
    g.banner = null;
    ML.startWave(g, 1);
  }

  function startPlaying(g) {
    resetRun(g);
    g.mode = 'playing';
    ML.Music.start('upbeat');
  }

  function triggerGameOver(g) {
    g.mode = 'over';
    g.moth.alive = false;
    ML.SFX.gameOver();
    ML.Music.stop();
    ML.spawnBurst(g.particles, g.moth.x, g.moth.y, '#ffc44d', 26, 260);
  }

  /** Score a mote pickup: 10 x combo, or 50 x combo for a golden ember. */
  function collectMote(g, mote, index) {
    var value = (mote.golden ? 50 : 10) * g.combo;
    g.score += value;
    g.bestCombo = Math.max(g.bestCombo, g.combo);
    ML.spawnText(g.texts, mote.x, mote.y - 14, '+' + value, mote.golden ? '#ff9d2e' : '#ffd97a', mote.golden ? 24 : 20);
    ML.spawnBurst(g.particles, mote.x, mote.y, mote.golden ? '#ff9d2e' : '#ffd97a', mote.golden ? 18 : 10, 170);
    if (mote.golden) ML.SFX.ember(g.combo);
    else ML.SFX.coin(g.combo);
    g.motes.splice(index, 1);
    g.collected++;
    if (g.combo < 8) {
      g.combo++;
      if (g.combo === 8) ML.spawnText(g.texts, mote.x, mote.y - 40, 'MAX COMBO!', '#ffc44d', 24);
    }
    if (g.collected >= g.waveTarget) clearWave(g);
    else ML.spawnMote(g, false);
  }

  function clearWave(g) {
    var bonus = 250 * g.wave;
    g.score += bonus;
    g.wavesCleared++;
    g.banner = { text: 'WAVE ' + g.wave + ' CLEAR!', sub: 'BONUS +' + bonus, t: 2.0 };
    ML.SFX.waveClear();
    ML.spawnBurst(g.particles, g.moth.x, g.moth.y, '#ffd97a', 30, 300);
    var next = g.wave + 1;
    g.waveTarget = ML.waveTarget(next);
    g.pendingWave = next;
    g.pendingTimer = 2.0;
  }

  /** A hit costs a life, breaks the combo, shakes the screen, freezes 3 frames. */
  function takeHit(g) {
    if (g.moth.invuln > 0 || g.mode !== 'playing') return;
    g.lives--;
    g.combo = 1;
    g.shake = 10;
    g.hitStop = 3;
    g.moth.invuln = 1.5;
    ML.SFX.hit();
    ML.spawnBurst(g.particles, g.moth.x, g.moth.y, '#a78bfa', 22, 240);
    ML.spawnText(g.texts, g.moth.x, g.moth.y - 30, 'OUCH!', '#ff6b6b', 24);
    if (g.lives <= 0) triggerGameOver(g);
  }

  function dist2(ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return dx * dx + dy * dy;
  }

  function updatePlaying(g, input) {
    var moth = g.moth;

    // Mute button click (canvas hit-test) — works in every mode.
    if (input.clicked && ML.muteButtonHit(input.clicked.x, input.clicked.y)) {
      ML.AudioSys.toggleMute();
      input.clicked = null;
    }

    if (g.hitStop > 0) {
      g.hitStop--;
      return;
    }
    if (g.banner) {
      g.banner.t -= DT;
      if (g.banner.t <= 0) g.banner = null;
    }
    if (g.pendingWave) {
      g.pendingTimer -= DT;
      if (g.pendingTimer <= 0) {
        var next = g.pendingWave;
        g.pendingWave = null;
        ML.startWave(g, next);
        if (next >= 4 || g.lives === 1) ML.Music.switchTo('tense');
      }
    }

    if (g.autopilot) autopilotInput(g, input);

    ML.updateMoth(moth, input, DT);

    // Motes: drift, expire, collect.
    for (var i = g.motes.length - 1; i >= 0; i--) {
      var mote = g.motes[i];
      ML.updateMote(mote, DT);
      if (mote.life <= 0) {
        // A mote that drifts away uncollected breaks the combo.
        if (g.combo > 1) ML.spawnText(g.texts, mote.x, mote.y, 'COMBO LOST', '#9aa3c7', 16);
        g.combo = 1;
        g.motes.splice(i, 1);
        ML.spawnMote(g, false);
        continue;
      }
      if (dist2(moth.x, moth.y, mote.x, mote.y) < 30 * 30) {
        collectMote(g, mote, i);
      }
    }

    // Bats: swoop, near-miss reward, collision.
    for (var b = 0; b < g.bats.length; b++) {
      var bat = g.bats[b];
      ML.updateBat(bat, moth, DT);
      var d2 = dist2(moth.x, moth.y, bat.x, bat.y);
      if (d2 < 30 * 30) {
        takeHit(g);
        if (g.mode !== 'playing') return;
      } else if (d2 < 48 * 48 && !bat.nearMissed) {
        bat.nearMissed = true;
        g.score += 25;
        ML.spawnText(g.texts, moth.x, moth.y - 26, 'CLOSE! +25', '#c4b5fd', 20);
        ML.SFX.nearMiss();
      } else if (d2 >= 90 * 90) {
        bat.nearMissed = false;
      }
    }

    // Thorn spikes: static, deadly, readable.
    for (var t = 0; t < g.thorns.length; t++) {
      var thorn = g.thorns[t];
      if (dist2(moth.x, moth.y, thorn.x, thorn.y) < 26 * 26) {
        takeHit(g);
        if (g.mode !== 'playing') return;
        break;
      }
    }

    ML.updateParticles(g.particles, DT);
    ML.updateTexts(g.texts, DT);
    if (g.shake > 0) g.shake = Math.max(0, g.shake - DT * 26);
  }

  /** Shot-mode autopilot: chase the nearest mote, shy away from close bats. */
  function autopilotInput(g, input) {
    var moth = g.moth;
    var best = null, bestD = Infinity;
    for (var i = 0; i < g.motes.length; i++) {
      var m = g.motes[i];
      var d = dist2(moth.x, moth.y, m.x, m.y);
      var weight = m.golden ? d * 0.6 : d;
      if (weight < bestD) { bestD = weight; best = m; }
    }
    if (!best) return;
    var tx = best.x - moth.x, ty = best.y - moth.y;
    for (var b = 0; b < g.bats.length; b++) {
      var bat = g.bats[b];
      var bd = dist2(moth.x, moth.y, bat.x, bat.y);
      if (bd < 110 * 110) {
        tx += (moth.x - bat.x) * 0.9;
        ty += (moth.y - bat.y) * 0.9;
      }
    }
    var len = Math.sqrt(tx * tx + ty * ty) || 1;
    var speed = Math.sqrt(moth.vx * moth.vx + moth.vy * moth.vy);
    var want = 380;
    var k = speed < want ? 1 : 0.25;
    moth.vx += (tx / len) * 1500 * k * DT;
    moth.vy += (ty / len) * 1500 * k * DT;
  }

  /** One fixed step: route by mode, then advance the step counter. */
  function update(g, input) {
    if (g.mode === 'title') {
      // Title idle: the moth hovers low in the grass, clear of the title text.
      g.moth.y = 580 + Math.sin(g.step * 0.02) * 16;
      g.moth.x = 640 + Math.sin(g.step * 0.011) * 130;
      g.moth.flap += DT * 8;
      if (input.clicked && !ML.muteButtonHit(input.clicked.x, input.clicked.y)) {
        startPlaying(g);
      } else if (input.wasPressed('Enter') || input.wasPressed('Space')) {
        startPlaying(g);
      }
      if (input.clicked && ML.muteButtonHit(input.clicked.x, input.clicked.y)) {
        ML.AudioSys.toggleMute();
      }
    } else if (g.mode === 'playing') {
      updatePlaying(g, input);
    } else if (g.mode === 'over') {
      if (input.clicked && !ML.muteButtonHit(input.clicked.x, input.clicked.y)) {
        startPlaying(g);
      } else if (input.wasPressed('KeyR') || input.wasPressed('Enter')) {
        startPlaying(g);
      }
      if (input.clicked && ML.muteButtonHit(input.clicked.x, input.clicked.y)) {
        ML.AudioSys.toggleMute();
      }
      ML.updateParticles(g.particles, DT);
      ML.updateTexts(g.texts, DT);
    }
    g.step++;
    input.endStep();
  }

  /** Render one frame, with deterministic screenshake from the step counter. */
  function render(g, ctx) {
    ctx.save();
    if (g.shake > 0) {
      var ox = (ML.stepHash(g.step * 2 + 1) - 0.5) * g.shake;
      var oy = (ML.stepHash(g.step * 2 + 2) - 0.5) * g.shake;
      ctx.translate(ox, oy);
    }
    ML.drawWorld(ctx, g);
    ctx.restore();
    if (g.mode === 'title') {
      ML.drawTitle(ctx, g);
    } else {
      ML.drawHUD(ctx, g);
      ML.drawBanner(ctx, g);
      if (g.mode === 'over') ML.drawGameOver(ctx, g);
    }
  }

  /* ---- deterministic shot modes: real renders of the game's own code ---- */

  function startShot(g, mode) {
    g.shot = mode;
    g.autopilot = true;
    if (mode === 'title') {
      g.mode = 'title';
      // The title moth hovers low in the grass, clear of the title text.
      g.moth.x = 640;
      g.moth.y = 580;
      g.autopilot = false;
      return;
    }
    g.mode = 'playing';
    if (mode === 'play') {
      resetRun(g);
      g.score = 480;
      g.combo = 4;
      g.bestCombo = 4;
      ML.startWave(g, 2);
      fastForward(g, 360); // 6 seconds of autopilot flight
    } else if (mode === 'golden') {
      resetRun(g);
      g.score = 640;
      g.combo = 5;
      g.bestCombo = 5;
      ML.startWave(g, 3);
      // Two extra golden embers right beside the bats: the risk-reward shot.
      ML.spawnGoldenNearBat(g, g.bats[0]);
      ML.spawnGoldenNearBat(g, g.bats[1]);
      fastForward(g, 300);
    } else if (mode === 'late') {
      resetRun(g);
      g.score = 2140;
      g.combo = 7;
      g.bestCombo = 8;
      ML.startWave(g, 5);
      fastForward(g, 780); // 13 seconds: dense, fast, late-game
    } else if (mode === 'over') {
      resetRun(g);
      g.score = 1240;
      g.combo = 1;
      g.bestCombo = 6;
      g.wavesCleared = 3;
      ML.startWave(g, 3);
      fastForward(g, 300);
      g.lives = 0;
      triggerGameOver(g);
    }
    g.autopilot = false;
    // A clean photo: no invulnerability blink, no shake on the final frame.
    g.moth.invuln = 0;
    g.shake = 0;
  }

  /** Drive the fixed-step sim with a no-op input: used only by shot modes. */
  function fastForward(g, steps) {
    var input = {
      held: {}, pressed: {}, clicked: null,
      pointer: { x: 640, y: 360, active: false, down: false },
      axis: function () { return { x: 0, y: 0 }; },
      pointerSteering: function () { return false; },
      wasPressed: function () { return false; },
      endStep: function () {},
    };
    for (var i = 0; i < steps; i++) {
      if (g.mode !== 'playing') break;
      update(g, input);
    }
  }

  window.ML.DT = DT;
  window.ML.BASE_SEED = BASE_SEED;
  window.ML.createGame = createGame;
  window.ML.resetRun = resetRun;
  window.ML.startPlaying = startPlaying;
  window.ML.triggerGameOver = triggerGameOver;
  window.ML.update = update;
  window.ML.render = render;
  window.ML.startShot = startShot;
})();
