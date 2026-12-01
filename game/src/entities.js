/* entities.js — the night garden's cast: moth, motes, bats, thorn-webs, particles, texts. */
(function () {
  'use strict';

  var ML = window.ML;
  var W = 1280, H = 720;

  /* ---- the moth ---- */

  function createMoth() {
    return {
      x: W / 2, y: H / 2 + 60, vx: 0, vy: 0, r: 16,
      angle: 0, flap: 0, invuln: 0, alive: true,
    };
  }

  /** Steer the moth: thrust from keys or pointer-follow, damping, clamped to the garden. */
  function updateMoth(moth, input, dt) {
    var ax = input.axis();
    var ACCEL = 1500, MAXV = 430;
    moth.vx += ax.x * ACCEL * dt;
    moth.vy += ax.y * ACCEL * dt;
    if (input.pointerSteering()) {
      var dx = input.pointer.x - moth.x;
      var dy = input.pointer.y - moth.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > 12) {
        moth.vx += (dx / d) * ACCEL * 0.8 * dt;
        moth.vy += (dy / d) * ACCEL * 0.8 * dt;
      }
    }
    var damp = Math.pow(0.12, dt);
    moth.vx *= damp;
    moth.vy *= damp;
    var sp = Math.sqrt(moth.vx * moth.vx + moth.vy * moth.vy);
    if (sp > MAXV) {
      moth.vx = moth.vx / sp * MAXV;
      moth.vy = moth.vy / sp * MAXV;
    }
    moth.x += moth.vx * dt;
    moth.y += moth.vy * dt;
    if (moth.x < 24) { moth.x = 24; moth.vx = Math.abs(moth.vx) * 0.4; }
    if (moth.x > W - 24) { moth.x = W - 24; moth.vx = -Math.abs(moth.vx) * 0.4; }
    if (moth.y < 24) { moth.y = 24; moth.vy = Math.abs(moth.vy) * 0.4; }
    if (moth.y > H - 24) { moth.y = H - 24; moth.vy = -Math.abs(moth.vy) * 0.4; }
    moth.angle = ML.clamp(moth.vx / 900, -0.5, 0.5);
    moth.flap += dt * (7 + sp / 60);
    if (moth.invuln > 0) moth.invuln -= dt;
  }

  /* ---- motes ---- */

  function createMote(rng, golden, x, y) {
    return {
      x: x, y: y, r: golden ? 13 : 11,
      golden: !!golden,
      vx: ML.range(rng, -14, 14), vy: ML.range(rng, -10, 10),
      phase: rng() * Math.PI * 2,
      life: golden ? 12 : 9, maxLife: golden ? 12 : 9,
      pulse: rng() * Math.PI * 2,
    };
  }

  /** A spawn point at least 140px from the moth and 60px from every thorn spike. */
  function moteSpawnPoint(rng, moth, thorns) {
    for (var tries = 0; tries < 24; tries++) {
      var x = ML.range(rng, 70, W - 70);
      var y = ML.range(rng, 110, H - 90);
      var dx = x - moth.x, dy = y - moth.y;
      if (dx * dx + dy * dy < 140 * 140) continue;
      var clear = true;
      for (var i = 0; i < thorns.length; i++) {
        var sdx = x - thorns[i].x, sdy = y - thorns[i].y;
        if (sdx * sdx + sdy * sdy < 70 * 70) { clear = false; break; }
      }
      if (clear) return { x: x, y: y };
    }
    return { x: ML.range(rng, 90, W - 90), y: ML.range(rng, 130, H - 110) };
  }

  function updateMote(mote, dt) {
    mote.x += mote.vx * dt;
    mote.y += mote.vy * dt;
    mote.phase += dt * 1.4;
    mote.pulse += dt * 3.2;
    mote.life -= dt;
    if (mote.x < 30) { mote.x = 30; mote.vx = Math.abs(mote.vx); }
    if (mote.x > W - 30) { mote.x = W - 30; mote.vx = -Math.abs(mote.vx); }
    if (mote.y < 80) { mote.y = 80; mote.vy = Math.abs(mote.vy); }
    if (mote.y > H - 30) { mote.y = H - 30; mote.vy = -Math.abs(mote.vy); }
  }

  /* ---- bats ---- */

  var batIdCounter = 0;

  function createBat(rng, wave) {
    var edge = ML.rangeInt(rng, 0, 3);
    var x, y;
    if (edge === 0) { x = -30; y = ML.range(rng, 90, H - 120); }
    else if (edge === 1) { x = W + 30; y = ML.range(rng, 90, H - 120); }
    else if (edge === 2) { x = ML.range(rng, 80, W - 80); y = -30; }
    else { x = ML.range(rng, 80, W - 80); y = H + 30; }
    return {
      id: ++batIdCounter,
      x: x, y: y, r: 18,
      speed: Math.min(260, 95 + wave * 13 + ML.range(rng, 0, 25)),
      sineAmp: ML.range(rng, 34, 66),
      sineFreq: ML.range(rng, 1.6, 2.6),
      phase: rng() * Math.PI * 2,
      t: 0, flap: rng() * Math.PI * 2,
      nearMissed: false, // per-approach flag: reset when the bat leaves near range
      vx: 0, vy: 0,
    };
  }

  /** A bat steers slightly toward the moth and weaves a sine arc across its path. */
  function updateBat(bat, moth, dt) {
    bat.t += dt;
    bat.flap += dt * 11;
    var dx = moth.x - bat.x, dy = moth.y - bat.y;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var steer = 0.55;
    var tx = (dx / d) * bat.speed;
    var ty = (dy / d) * bat.speed;
    // Sine weave perpendicular to the steering direction.
    var px = -dy / d, py = dx / d;
    var weave = Math.sin(bat.t * bat.sineFreq * 2 + bat.phase) * bat.sineAmp;
    tx += px * weave;
    ty += py * weave;
    bat.vx += (tx - bat.vx) * Math.min(1, dt * 2.2);
    bat.vy += (ty - bat.vy) * Math.min(1, dt * 2.2);
    bat.x += bat.vx * dt;
    bat.y += bat.vy * dt;
    // Bats that fly off-screen wrap to the far edge so the garden never empties.
    if (bat.x < -60) bat.x = W + 40;
    if (bat.x > W + 60) bat.x = -40;
    if (bat.y < -60) bat.y = H + 40;
    if (bat.y > H + 60) bat.y = -40;
  }

  /* ---- thorn-webs ---- */

  function createThornCluster(rng, wave) {
    var cx = ML.range(rng, 90, W - 90);
    var cy = ML.range(rng, 130, H - 110);
    var spikes = ML.rangeInt(rng, 3, 3 + Math.min(3, wave));
    var out = [];
    for (var i = 0; i < spikes; i++) {
      var a = (i / spikes) * Math.PI * 2 + rng() * 0.9;
      var rr = ML.range(rng, 18, 46);
      out.push({
        x: ML.clamp(cx + Math.cos(a) * rr, 40, W - 40),
        y: ML.clamp(cy + Math.sin(a) * rr, 100, H - 40),
        r: 13,
        angle: a + Math.PI / 2,
        len: ML.range(rng, 26, 38),
      });
    }
    return out;
  }

  /* ---- particles (pooled) ---- */

  function createParticles(cap) {
    var pool = [];
    for (var i = 0; i < cap; i++) {
      pool.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#ffd97a' });
    }
    return pool;
  }

  function spawnBurst(pool, x, y, color, count, speed) {
    var made = 0;
    for (var i = 0; i < pool.length && made < count; i++) {
      var p = pool[i];
      if (p.active) continue;
      var a = (made / count) * Math.PI * 2 + 0.35;
      p.active = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(a) * speed * (0.5 + (made % 5) * 0.12);
      p.vy = Math.sin(a) * speed * (0.5 + (made % 5) * 0.12);
      p.life = p.maxLife = 0.45 + (made % 4) * 0.08;
      p.size = 2 + (made % 3);
      p.color = color;
      made++;
    }
  }

  function updateParticles(pool, dt) {
    for (var i = 0; i < pool.length; i++) {
      var p = pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.2, dt);
      p.vy *= Math.pow(0.2, dt);
    }
  }

  /* ---- floating score texts (pooled) ---- */

  function createTexts(cap) {
    var pool = [];
    for (var i = 0; i < cap; i++) {
      pool.push({ active: false, x: 0, y: 0, life: 0, maxLife: 1, text: '', color: '#ffd97a', size: 20 });
    }
    return pool;
  }

  function spawnText(pool, x, y, text, color, size) {
    for (var i = 0; i < pool.length; i++) {
      var t = pool[i];
      if (t.active) continue;
      t.active = true;
      t.x = x; t.y = y;
      t.text = text;
      t.color = color;
      t.size = size || 20;
      t.life = t.maxLife = 1.0;
      return;
    }
  }

  function updateTexts(pool, dt) {
    for (var i = 0; i < pool.length; i++) {
      var t = pool[i];
      if (!t.active) continue;
      t.life -= dt;
      if (t.life <= 0) { t.active = false; continue; }
      t.y -= 34 * dt;
    }
  }

  window.ML.createMoth = createMoth;
  window.ML.updateMoth = updateMoth;
  window.ML.createMote = createMote;
  window.ML.moteSpawnPoint = moteSpawnPoint;
  window.ML.updateMote = updateMote;
  window.ML.createBat = createBat;
  window.ML.updateBat = updateBat;
  window.ML.createThornCluster = createThornCluster;
  window.ML.createParticles = createParticles;
  window.ML.spawnBurst = spawnBurst;
  window.ML.updateParticles = updateParticles;
  window.ML.createTexts = createTexts;
  window.ML.spawnText = spawnText;
  window.ML.updateTexts = updateTexts;
})();
