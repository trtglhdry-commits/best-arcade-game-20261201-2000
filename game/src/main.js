/* main.js — boot, the fixed-timestep loop, and deterministic ?shot= renders. */
(function () {
  'use strict';

  var ML = window.ML;
  var DT = ML.DT;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var input = ML.createInput(canvas);
  var game = ML.createGame();

  // Pre-render the garden now so the first frame paints immediately — no black box.
  ML.buildBackground(game.seed);
  ML.render(game, ctx);

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot === 'title' || shot === 'play' || shot === 'late' || shot === 'golden' || shot === 'over') {
    // Deterministic screenshot mode: fast-forward the real sim, render once, stop.
    ML.startShot(game, shot);
    ML.render(game, ctx);
    window.MOTHLIGHT_SHOT_DONE = true;
    return;
  }

  // Debug hook for the playtest harness: read-only state inspection.
  window.MOTHLIGHT_GAME = game;

  // Live play: fixed 60 Hz steps, render each animation frame.
  // Music starts on the first gesture only — browsers lock audio until then.
  var musicStarted = false;
  function startMusicOnGesture() {
    if (musicStarted) return;
    musicStarted = true;
    ML.Music.start(game.mode === 'playing' ? 'upbeat' : 'calm');
  }
  ['pointerdown', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, startMusicOnGesture, { passive: true });
  });
  var last = performance.now();
  var acc = 0;
  function loop(now) {
    var frame = Math.min(now - last, 250);
    last = now;
    acc += frame;
    var steps = 0;
    while (acc >= DT * 1000 && steps < 5) {
      ML.update(game, input);
      acc -= DT * 1000;
      steps++;
    }
    if (steps === 5) acc = 0; // spiral-of-death guard: drop backlog, never spiral
    ML.render(game, ctx);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
