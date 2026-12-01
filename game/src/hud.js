/* hud.js — the HUD and the screens: score chip, lantern lives, wave, combo, title, game over. */
(function () {
  'use strict';

  var ML = window.ML;
  var W = 1280, H = 720;
  var MONO = 'ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, monospace';
  var SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

  var MUTE_BTN = { x: W - 60, y: H - 60, w: 48, h: 48 };

  function chip(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(7,8,24,0.62)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248,244,232,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /** One lantern icon: the life counter's unit. Lit = alive, dim = spent. */
  function drawLantern(ctx, x, y, lit) {
    ctx.save();
    ctx.translate(x, y);
    if (lit) {
      var glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 16);
      glow.addColorStop(0, 'rgba(255,196,77,0.8)');
      glow.addColorStop(1, 'rgba(255,196,77,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-16, -16, 32, 32);
    }
    ctx.fillStyle = lit ? '#ffc44d' : '#3a3f5e';
    ctx.beginPath();
    ctx.roundRect(-7, -9, 14, 18, 4);
    ctx.fill();
    ctx.fillStyle = lit ? '#fff3d6' : '#565b7a';
    ctx.beginPath();
    ctx.roundRect(-4, -5, 8, 10, 2);
    ctx.fill();
    ctx.fillStyle = lit ? '#e8963c' : '#2e3249';
    ctx.fillRect(-8, -12, 16, 3);
    ctx.fillRect(-8, 9, 16, 3);
    ctx.restore();
  }

  function drawHUD(ctx, g) {
    // Score: top-center, large monospace, on a dark chip.
    var scoreText = String(g.score).padStart(6, '0');
    ctx.font = 'bold 34px ' + MONO;
    var sw = ctx.measureText(scoreText).width;
    var chipW = sw + 88;
    chip(ctx, W / 2 - chipW / 2, 12, chipW, 52);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#9aa3c7';
    ctx.font = 'bold 13px ' + SANS;
    ctx.fillText('SCORE', W / 2 - chipW / 2 + 16, 39);
    ctx.fillStyle = '#f8f4e8';
    ctx.font = 'bold 34px ' + MONO;
    ctx.fillText(scoreText, W / 2 - chipW / 2 + 76, 40);

    // Combo meter under the score: bar + multiplier, only while a combo runs.
    if (g.combo > 1) {
      var bw = 180, bh = 10;
      var bx = W / 2 - bw / 2, by = 76;
      ctx.fillStyle = 'rgba(7,8,24,0.62)';
      ctx.beginPath();
      ctx.roundRect(bx - 8, by - 8, bw + 16, bh + 26, 8);
      ctx.fill();
      ctx.fillStyle = '#2a2f52';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 5);
      ctx.fill();
      ctx.fillStyle = '#ffc44d';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw * (g.combo / 8), bh, 5);
      ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ctx.font = 'bold 15px ' + MONO;
      ctx.textAlign = 'center';
      ctx.fillText(g.combo >= 8 ? 'COMBO x8 MAX' : 'COMBO x' + g.combo, W / 2, by + 26);
    }

    // Lives: lantern icons, top-left.
    chip(ctx, 16, 12, 40 + g.maxLives * 34, 52);
    for (var i = 0; i < g.maxLives; i++) {
      drawLantern(ctx, 44 + i * 34, 38, i < g.lives);
    }

    // Wave: top-right.
    ctx.font = 'bold 26px ' + MONO;
    var waveText = 'WAVE ' + g.wave;
    var ww = ctx.measureText(waveText).width;
    chip(ctx, W - 16 - ww - 32, 12, ww + 32, 52);
    ctx.fillStyle = '#f8f4e8';
    ctx.textAlign = 'left';
    ctx.fillText(waveText, W - 16 - ww - 16, 40);

    // Wave progress: motes left, small line under the wave chip.
    ctx.fillStyle = 'rgba(248,244,232,0.75)';
    ctx.font = 'bold 13px ' + SANS;
    ctx.textAlign = 'right';
    ctx.fillText(g.collected + ' / ' + g.waveTarget + ' motes', W - 16, 84);

    // Mute button: bottom-right, 48x48, speaker glyph.
    chip(ctx, MUTE_BTN.x, MUTE_BTN.y, MUTE_BTN.w, MUTE_BTN.h);
    var muted = ML.AudioSys.isMuted();
    ctx.fillStyle = muted ? '#8a90ad' : '#f8f4e8';
    ctx.beginPath();
    ctx.moveTo(MUTE_BTN.x + 12, MUTE_BTN.y + 20);
    ctx.lineTo(MUTE_BTN.x + 18, MUTE_BTN.y + 20);
    ctx.lineTo(MUTE_BTN.x + 25, MUTE_BTN.y + 13);
    ctx.lineTo(MUTE_BTN.x + 25, MUTE_BTN.y + 35);
    ctx.lineTo(MUTE_BTN.x + 18, MUTE_BTN.y + 28);
    ctx.lineTo(MUTE_BTN.x + 12, MUTE_BTN.y + 28);
    ctx.closePath();
    ctx.fill();
    if (muted) {
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(MUTE_BTN.x + 29, MUTE_BTN.y + 15);
      ctx.lineTo(MUTE_BTN.x + 39, MUTE_BTN.y + 33);
      ctx.moveTo(MUTE_BTN.x + 39, MUTE_BTN.y + 15);
      ctx.lineTo(MUTE_BTN.x + 29, MUTE_BTN.y + 33);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#f8f4e8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(MUTE_BTN.x + 29, MUTE_BTN.y + 24, 6, -0.9, 0.9);
      ctx.arc(MUTE_BTN.x + 29, MUTE_BTN.y + 24, 11, -0.9, 0.9);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  /** Wave-clear / milestone banner, centre screen, fades with its timer. */
  function drawBanner(ctx, g) {
    if (!g.banner || g.banner.t <= 0) return;
    var a = Math.min(1, g.banner.t / 0.4);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(7,8,24,0.55)';
    ctx.fillRect(0, 268, W, 96);
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 44px ' + SANS;
    ctx.fillText(g.banner.text, W / 2, 312);
    if (g.banner.sub) {
      ctx.fillStyle = '#f8f4e8';
      ctx.font = 'bold 20px ' + MONO;
      ctx.fillText(g.banner.sub, W / 2, 346);
    }
    ctx.restore();
  }

  function drawTitle(ctx, g) {
    // Dim the garden so the poster text reads.
    ctx.fillStyle = 'rgba(7,8,24,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    var glow = ctx.createRadialGradient(W / 2, 240, 10, W / 2, 240, 320);
    glow.addColorStop(0, 'rgba(255,196,77,0.20)');
    glow.addColorStop(1, 'rgba(255,196,77,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 480);
    ctx.fillStyle = '#ffc44d';
    ctx.font = 'bold 96px ' + SANS;
    ctx.fillText('MOTHLIGHT', W / 2, 252);
    ctx.fillStyle = '#f8f4e8';
    ctx.font = '26px ' + SANS;
    ctx.fillText('You are Pip, a lantern moth. Gather the light — dodge the bats.', W / 2, 306);
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 20px ' + MONO;
    ctx.fillText('ARROWS / WASD to fly  ·  MOUSE to guide  ·  M to mute', W / 2, 352);
    var blink = Math.floor(g.step / 30) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#f8f4e8';
      ctx.font = 'bold 24px ' + SANS;
      ctx.fillText('Click or press Enter to play', W / 2, 430);
    }
    ctx.fillStyle = '#9aa3c7';
    ctx.font = '16px ' + SANS;
    ctx.fillText('Golden embers near bats pay 50 x combo. A bat within a wingspan pays 25 for a close call.', W / 2, 480);
  }

  function drawGameOver(ctx, g) {
    ctx.fillStyle = 'rgba(7,8,24,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 84px ' + SANS;
    ctx.fillText('GAME OVER', W / 2, 250);
    ctx.fillStyle = '#9aa3c7';
    ctx.font = 'bold 18px ' + SANS;
    ctx.fillText('THE LANTERN GOES DARK', W / 2, 288);
    ctx.fillStyle = '#f8f4e8';
    ctx.font = 'bold 22px ' + MONO;
    ctx.fillText('FINAL SCORE', W / 2, 350);
    ctx.fillStyle = '#ffc44d';
    ctx.font = 'bold 72px ' + MONO;
    ctx.fillText(String(g.score), W / 2, 428);
    ctx.fillStyle = '#f8f4e8';
    ctx.font = 'bold 22px ' + MONO;
    ctx.fillText('BEST COMBO  x' + g.bestCombo + '      WAVES CLEARED  ' + g.wavesCleared, W / 2, 478);
    var blink = Math.floor(g.step / 30) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#ffd97a';
      ctx.font = 'bold 24px ' + SANS;
      ctx.fillText('Press R or click to fly again', W / 2, 540);
    }
  }

  function muteButtonHit(x, y) {
    return x >= MUTE_BTN.x && x <= MUTE_BTN.x + MUTE_BTN.w && y >= MUTE_BTN.y && y <= MUTE_BTN.y + MUTE_BTN.h;
  }

  window.ML.drawHUD = drawHUD;
  window.ML.drawBanner = drawBanner;
  window.ML.drawTitle = drawTitle;
  window.ML.drawGameOver = drawGameOver;
  window.ML.MUTE_BTN = MUTE_BTN;
  window.ML.muteButtonHit = muteButtonHit;
})();
