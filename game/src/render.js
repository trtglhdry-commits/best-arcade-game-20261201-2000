/* render.js — all drawing: a pre-rendered night-garden backdrop, sprite caches, entities. */
(function () {
  'use strict';

  var ML = window.ML;
  var W = 1280, H = 720;

  /* Palette: night indigo, moon pale, moth amber, bat violet, thorn teal. */
  var COLORS = {
    night: '#0d1030',
    nightDeep: '#070818',
    grass: '#101b33',
    moon: '#f5f0dc',
    amber: '#ffc44d',
    mote: '#ffd97a',
    ember: '#ff9d2e',
    bat: '#a78bfa',
    batDark: '#6d4fd0',
    thorn: '#2dd4bf',
    thornDark: '#0f766e',
    text: '#f8f4e8',
  };

  var bgCanvas = null;
  var sprites = {};

  /** Pre-render the static garden once: gradient sky, moon glow, stars, grass, flowers. */
  function buildBackground(seed) {
    var rng = ML.mulberry32(seed);
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = W;
    bgCanvas.height = H;
    var c = bgCanvas.getContext('2d');

    var sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0a0d2a');
    sky.addColorStop(0.55, '#10153a');
    sky.addColorStop(1, '#0d1030');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    // Stars: seeded, three brightness tiers.
    for (var s = 0; s < 150; s++) {
      var sx = rng() * W, sy = rng() * H * 0.62;
      var tier = rng();
      c.fillStyle = tier < 0.6 ? 'rgba(232,236,255,0.45)' : tier < 0.9 ? 'rgba(232,236,255,0.8)' : 'rgba(255,244,200,0.95)';
      var r = tier < 0.6 ? 1 : tier < 0.9 ? 1.5 : 2;
      c.beginPath();
      c.arc(sx, sy, r, 0, Math.PI * 2);
      c.fill();
    }

    // Moon with a soft halo, top-right, clear of the HUD's wave counter.
    var moonX = 1090, moonY = 96;
    var halo = c.createRadialGradient(moonX, moonY, 10, moonX, moonY, 150);
    halo.addColorStop(0, 'rgba(245,240,220,0.28)');
    halo.addColorStop(1, 'rgba(245,240,220,0)');
    c.fillStyle = halo;
    c.fillRect(moonX - 150, moonY - 150, 300, 300);
    c.fillStyle = COLORS.moon;
    c.beginPath();
    c.arc(moonX, moonY, 42, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(190,185,160,0.5)';
    c.beginPath();
    c.arc(moonX - 12, moonY - 8, 8, 0, Math.PI * 2);
    c.arc(moonX + 14, moonY + 10, 6, 0, Math.PI * 2);
    c.arc(moonX + 8, moonY - 16, 5, 0, Math.PI * 2);
    c.fill();

    // Distant treeline: two quiet silhouette ridges.
    c.fillStyle = '#0b1029';
    c.beginPath();
    c.moveTo(0, 470);
    for (var x = 0; x <= W; x += 40) {
      c.lineTo(x, 452 + Math.sin(x * 0.011 + seed % 7) * 22 + rng() * 8);
    }
    c.lineTo(W, H);
    c.lineTo(0, H);
    c.closePath();
    c.fill();

    // Grass floor with seeded blade silhouettes.
    var floor = c.createLinearGradient(0, 560, 0, H);
    floor.addColorStop(0, '#101b33');
    floor.addColorStop(1, '#0a1226');
    c.fillStyle = floor;
    c.fillRect(0, 560, W, 160);
    c.strokeStyle = 'rgba(45,90,70,0.55)';
    c.lineWidth = 2;
    for (var g = 0; g < 240; g++) {
      var gx = rng() * W, gy = 585 + rng() * 130, gh = 10 + rng() * 26;
      c.beginPath();
      c.moveTo(gx, gy);
      c.quadraticCurveTo(gx + (rng() - 0.5) * 10, gy - gh * 0.6, gx + (rng() - 0.5) * 16, gy - gh);
      c.stroke();
    }

    // Tiny night flowers: quiet dots of pale blue and rose in the grass.
    for (var f = 0; f < 26; f++) {
      var fx = rng() * W, fy = 600 + rng() * 105;
      c.fillStyle = rng() < 0.5 ? 'rgba(147,197,253,0.5)' : 'rgba(249,168,212,0.45)';
      c.beginPath();
      c.arc(fx, fy, 2.5, 0, Math.PI * 2);
      c.fill();
    }

    // Vignette: darken the frame edges so the playfield reads as a garden at night.
    var vig = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    vig.addColorStop(0, 'rgba(4,5,16,0)');
    vig.addColorStop(1, 'rgba(4,5,16,0.42)');
    c.fillStyle = vig;
    c.fillRect(0, 0, W, H);
    return bgCanvas;
  }

  /** Pre-render a soft radial glow sprite in a colour. */
  function glowSprite(color, radius) {
    var key = 'glow-' + color + '-' + radius;
    if (sprites[key]) return sprites[key];
    var s = document.createElement('canvas');
    s.width = radius * 2;
    s.height = radius * 2;
    var c = s.getContext('2d');
    var grad = c.createRadialGradient(radius, radius, 0, radius, radius, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(0.35, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = grad;
    c.fillRect(0, 0, radius * 2, radius * 2);
    sprites[key] = s;
    return s;
  }

  /** Pre-render the moth sprite (body + wings) once; wings flap by rotating two halves. */
  function mothSprites() {
    if (sprites.mothBody) return sprites;
    var body = document.createElement('canvas');
    body.width = 72;
    body.height = 72;
    var b = body.getContext('2d');
    b.translate(36, 36);
    // Warm amber glow behind the body.
    var glow = b.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, 'rgba(255,196,77,0.85)');
    glow.addColorStop(0.5, 'rgba(255,196,77,0.28)');
    glow.addColorStop(1, 'rgba(255,196,77,0)');
    b.fillStyle = glow;
    b.fillRect(-36, -36, 72, 72);
    // Body: fuzzy amber thorax + dark abdomen stripes.
    b.fillStyle = '#ffcf6e';
    b.beginPath();
    b.ellipse(0, 0, 7, 13, 0, 0, Math.PI * 2);
    b.fill();
    b.fillStyle = '#7a4d12';
    b.fillRect(-6, 2, 12, 3);
    b.fillRect(-5, 8, 10, 3);
    // Head + antennae.
    b.fillStyle = '#ffd97a';
    b.beginPath();
    b.arc(0, -15, 5, 0, Math.PI * 2);
    b.fill();
    b.strokeStyle = '#ffd97a';
    b.lineWidth = 1.6;
    b.beginPath();
    b.moveTo(-3, -18);
    b.quadraticCurveTo(-12, -28, -16, -26);
    b.moveTo(3, -18);
    b.quadraticCurveTo(12, -28, 16, -26);
    b.stroke();
    sprites.mothBody = body;

    // One wing, drawn twice (mirrored) with a flap rotation at render time.
    var wing = document.createElement('canvas');
    wing.width = 46;
    wing.height = 56;
    var w = wing.getContext('2d');
    w.translate(4, 28);
    var wg = w.createLinearGradient(0, -26, 0, 26);
    wg.addColorStop(0, '#ffe9b0');
    wg.addColorStop(0.55, '#ffc44d');
    wg.addColorStop(1, '#e8963c');
    w.fillStyle = wg;
    w.beginPath();
    w.moveTo(0, 0);
    w.quadraticCurveTo(26, -30, 40, -16);
    w.quadraticCurveTo(44, -2, 30, 8);
    w.quadraticCurveTo(38, 18, 20, 24);
    w.quadraticCurveTo(8, 22, 0, 8);
    w.closePath();
    w.fill();
    // Dark outline so the wing reads apart from the body's glow.
    w.strokeStyle = 'rgba(122,77,18,0.8)';
    w.lineWidth = 2;
    w.stroke();
    // Wing spots: two dark amber dots.
    w.fillStyle = 'rgba(122,77,18,0.75)';
    w.beginPath();
    w.arc(24, -10, 4.5, 0, Math.PI * 2);
    w.arc(18, 12, 3.2, 0, Math.PI * 2);
    w.fill();
    sprites.mothWing = wing;
    return sprites;
  }

  /** Pre-render one bat sprite: violet wings spread, dark body, pale eyes. */
  function batSprite() {
    if (sprites.bat) return sprites.bat;
    var s = document.createElement('canvas');
    s.width = 96;
    s.height = 64;
    var c = s.getContext('2d');
    c.translate(48, 32);
    // Wings.
    c.fillStyle = COLORS.batDark;
    c.beginPath();
    c.moveTo(-4, 0);
    c.quadraticCurveTo(-26, -26, -44, -14);
    c.quadraticCurveTo(-34, -4, -30, 2);
    c.quadraticCurveTo(-38, 8, -26, 12);
    c.quadraticCurveTo(-14, 10, -4, 4);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(4, 0);
    c.quadraticCurveTo(26, -26, 44, -14);
    c.quadraticCurveTo(34, -4, 30, 2);
    c.quadraticCurveTo(38, 8, 26, 12);
    c.quadraticCurveTo(14, 10, 4, 4);
    c.closePath();
    c.fill();
    // Body + ears.
    c.fillStyle = COLORS.bat;
    c.beginPath();
    c.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(-6, -9);
    c.lineTo(-9, -18);
    c.lineTo(-2, -12);
    c.closePath();
    c.moveTo(6, -9);
    c.lineTo(9, -18);
    c.lineTo(2, -12);
    c.closePath();
    c.fill();
    // Eyes: two pale dots, the tell before a swoop.
    c.fillStyle = '#fdf6d8';
    c.beginPath();
    c.arc(-3.5, -3, 2, 0, Math.PI * 2);
    c.arc(3.5, -3, 2, 0, Math.PI * 2);
    c.fill();
    sprites.bat = s;
    return s;
  }

  /** Draw the pre-rendered background, plus deterministic drifting fireflies. */
  function drawBackground(ctx, g) {
    if (!bgCanvas) buildBackground(g.seed);
    ctx.drawImage(bgCanvas, 0, 0);
    // Fireflies: 14 seeded drifters, positions from step count only.
    for (var i = 0; i < 14; i++) {
      var fx = (i * 97.3 + g.step * 0.12 * (1 + (i % 3) * 0.4)) % W;
      var fy = 420 + ((i * 53.7 + Math.sin(g.step * 0.008 + i * 1.7) * 40) % 240);
      var tw = 0.5 + 0.5 * Math.sin(g.step * 0.05 + i * 2.1);
      ctx.globalAlpha = 0.25 + 0.55 * tw;
      ctx.fillStyle = '#b8f28a';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMote(ctx, mote) {
    var bob = Math.sin(mote.phase) * 3;
    var pulse = 1 + 0.12 * Math.sin(mote.pulse);
    var flicker = mote.life < 2 ? (Math.sin(mote.life * 14) > 0 ? 1 : 0.35) : 1;
    var glowR = mote.golden ? 34 : 24;
    var glowC = mote.golden ? 'rgba(255,157,46,0.55)' : 'rgba(255,217,122,0.5)';
    ctx.globalAlpha = flicker;
    var glow = glowSprite(glowC, glowR);
    ctx.drawImage(glow, mote.x - glowR, mote.y + bob - glowR);
    ctx.fillStyle = mote.golden ? COLORS.ember : COLORS.mote;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y + bob, (mote.golden ? 8 : 6) * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(mote.x - 2, mote.y + bob - 2, 2, 0, Math.PI * 2);
    ctx.fill();
    if (mote.golden) {
      // Golden embers wear a ring: worth the risk, easy to spot.
      ctx.strokeStyle = 'rgba(255,220,130,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y + bob, 12 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawBat(ctx, bat) {
    var sprite = batSprite();
    var flap = Math.sin(bat.flap) * 0.25;
    ctx.save();
    ctx.translate(bat.x, bat.y);
    ctx.rotate(ML.clamp(bat.vy / 300, -0.4, 0.4));
    ctx.scale(1, 1 + flap * 0.4);
    ctx.drawImage(sprite, -48, -32);
    ctx.restore();
  }

  function drawThorn(ctx, thorn) {
    ctx.save();
    ctx.translate(thorn.x, thorn.y);
    ctx.rotate(thorn.angle);
    ctx.fillStyle = COLORS.thornDark;
    ctx.beginPath();
    ctx.moveTo(0, -thorn.len);
    ctx.lineTo(7, 6);
    ctx.lineTo(-7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.thorn;
    ctx.beginPath();
    ctx.moveTo(0, -thorn.len + 6);
    ctx.lineTo(4, 4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMoth(ctx, moth) {
    mothSprites();
    // Blink during invulnerability — but never vanish: draw at low alpha instead
    // of skipping, so the moth is always visible (and screenshottable).
    var blinking = moth.invuln > 0 && (Math.floor(moth.invuln * 12) % 2 === 0);
    ctx.save();
    if (blinking) ctx.globalAlpha = 0.35;
    var flapAngle = Math.sin(moth.flap) * 0.55;
    ctx.translate(moth.x, moth.y);
    ctx.rotate(moth.angle);
    // Left wing (flaps up) and right wing (mirrored).
    ctx.save();
    ctx.translate(-4, -2);
    ctx.rotate(-flapAngle);
    ctx.drawImage(sprites.mothWing, -40, -28);
    ctx.restore();
    ctx.save();
    ctx.translate(4, -2);
    ctx.scale(-1, 1);
    ctx.rotate(-flapAngle);
    ctx.drawImage(sprites.mothWing, -40, -28);
    ctx.restore();
    ctx.drawImage(sprites.mothBody, -36, -36);
    ctx.restore();
  }

  function drawParticles(ctx, pool) {
    for (var i = 0; i < pool.length; i++) {
      var p = pool[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTexts(ctx, pool) {
    ctx.textAlign = 'center';
    for (var i = 0; i < pool.length; i++) {
      var t = pool[i];
      if (!t.active) continue;
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = 'bold ' + t.size + 'px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillStyle = t.color;
      // Keep floating text inside the frame: never clip at the screen edge.
      var tx = ML.clamp(t.x, 70, W - 70);
      ctx.fillText(t.text, tx, t.y);
    }
    ctx.globalAlpha = 1;
  }

  /** One full playfield render: background, thorns, motes, bats, moth, juice. */
  function drawWorld(ctx, g) {
    drawBackground(ctx, g);
    for (var i = 0; i < g.thorns.length; i++) drawThorn(ctx, g.thorns[i]);
    for (var m = 0; m < g.motes.length; m++) drawMote(ctx, g.motes[m]);
    for (var b = 0; b < g.bats.length; b++) drawBat(ctx, g.bats[b]);
    if (g.moth.alive) drawMoth(ctx, g.moth);
    drawParticles(ctx, g.particles);
    drawTexts(ctx, g.texts);
  }

  window.ML.COLORS = COLORS;
  window.ML.buildBackground = buildBackground;
  window.ML.drawWorld = drawWorld;
  window.ML.drawBackground = drawBackground;
})();
