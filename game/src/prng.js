/* prng.js — the game's one source of randomness: mulberry32, seeded, deterministic. */
(function () {
  'use strict';

  /** A seeded PRNG factory: mulberry32. Same seed, same stream, every run. */
  function mulberry32(seed) {
    var s = seed >>> 0;
    return function next() {
      s = (s + 0x6d2b79f5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Deterministic 0..1 hash of an integer step: used for screenshake offsets. */
  function stepHash(step) {
    var x = Math.sin(step * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  /** Pick a value in [min, max) from a PRNG stream. */
  function range(rng, min, max) {
    return min + rng() * (max - min);
  }

  /** Pick an integer in [min, max] from a PRNG stream. */
  function rangeInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  /** Pick one element of an array from a PRNG stream (deterministic round-robin alternative). */
  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  }

  /** Clamp a number into [min, max]. */
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  window.ML = window.ML || {};
  window.ML.mulberry32 = mulberry32;
  window.ML.stepHash = stepHash;
  window.ML.range = range;
  window.ML.rangeInt = rangeInt;
  window.ML.pick = pick;
  window.ML.clamp = clamp;
})();
