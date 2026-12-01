/* waves.js — wave layout and spawning: one new bat, more speed, a fresh thorn layout. */
(function () {
  'use strict';

  var ML = window.ML;

  /** Motes to collect before a wave clears: 12 + wave x 2. */
  function waveTarget(wave) {
    return 12 + wave * 2;
  }

  /** How many bats patrol the garden on this wave (capped at 6). */
  function batCount(wave) {
    return Math.min(6, wave);
  }

  /** How many thorn clusters grow on this wave (capped at 5). */
  function thornClusterCount(wave) {
    return Math.min(5, 1 + Math.floor(wave / 2));
  }

  /** Motes alive at once: 5 on wave 1, +1 every two waves, capped at 8. */
  function moteCount(wave) {
    return Math.min(8, 5 + Math.floor((wave - 1) / 2));
  }

  /** Lay out a fresh wave: thorns, bats, motes; golden embers hide near the bats. */
  function startWave(g, wave) {
    g.wave = wave;
    g.collected = 0;
    g.waveTarget = waveTarget(wave);
    g.thorns = [];
    for (var c = 0; c < thornClusterCount(wave); c++) {
      var cluster = ML.createThornCluster(g.rng, wave);
      for (var i = 0; i < cluster.length; i++) g.thorns.push(cluster[i]);
    }
    g.bats = [];
    for (var b = 0; b < batCount(wave); b++) g.bats.push(ML.createBat(g.rng, wave));
    g.motes = [];
    for (var m = 0; m < moteCount(wave); m++) spawnMote(g, false);
    // The first ten seconds must teach: one mote always starts near the moth.
    if (wave === 1) {
      var near = ML.createMote(g.rng, false, g.moth.x + 150, g.moth.y - 90);
      g.motes.push(near);
    }
    // Golden embers spawn near a bat: risk pays.
    var goldens = Math.min(3, g.bats.length);
    for (var k = 0; k < goldens; k++) spawnGoldenNearBat(g, g.bats[k]);
  }

  function spawnMote(g, golden) {
    var pt = ML.moteSpawnPoint(g.rng, g.moth, g.thorns);
    g.motes.push(ML.createMote(g.rng, golden, pt.x, pt.y));
  }

  /** A golden ember appears 90-130px from its bat, on the side away from the moth. */
  function spawnGoldenNearBat(g, bat) {
    if (!bat) return;
    var dx = bat.x - g.moth.x, dy = bat.y - g.moth.y;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var dist = 95 + g.rng() * 35;
    var gx = ML.clamp(bat.x + (dx / d) * dist, 60, 1220);
    var gy = ML.clamp(bat.y + (dy / d) * dist, 110, 660);
    g.motes.push(ML.createMote(g.rng, true, gx, gy));
  }

  window.ML.waveTarget = waveTarget;
  window.ML.batCount = batCount;
  window.ML.thornClusterCount = thornClusterCount;
  window.ML.moteCount = moteCount;
  window.ML.startWave = startWave;
  window.ML.spawnMote = spawnMote;
  window.ML.spawnGoldenNearBat = spawnGoldenNearBat;
})();
