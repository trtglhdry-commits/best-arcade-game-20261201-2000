/* input.js — one unified input manager: keyboard + pointer, replayable per step. */
(function () {
  'use strict';

  var GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];

  function createInput(canvas) {
    var input = {
      held: {},          // key code -> true while held
      pressed: {},       // key code -> true only on the step it was pressed
      pointer: { x: 640, y: 360, active: false, down: false },
      clicked: null,     // {x, y} of the latest click, consumed by the game
      keydownCount: 0,
    };

    function canvasPos(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left) * (1280 / rect.width),
        y: (clientY - rect.top) * (720 / rect.height),
      };
    }

    window.addEventListener('keydown', function (e) {
      if (GAME_KEYS.indexOf(e.key) >= 0) e.preventDefault();
      if (!input.held[e.code]) input.pressed[e.code] = true;
      input.held[e.code] = true;
      input.keydownCount++;
    });
    window.addEventListener('keyup', function (e) {
      input.held[e.code] = false;
    });
    canvas.addEventListener('pointermove', function (e) {
      var p = canvasPos(e.clientX, e.clientY);
      input.pointer.x = p.x;
      input.pointer.y = p.y;
      input.pointer.active = true;
    });
    canvas.addEventListener('pointerdown', function (e) {
      var p = canvasPos(e.clientX, e.clientY);
      input.pointer.x = p.x;
      input.pointer.y = p.y;
      input.pointer.active = true;
      input.pointer.down = true;
      input.clicked = { x: p.x, y: p.y };
    });
    window.addEventListener('pointerup', function () {
      input.pointer.down = false;
    });

    /** Movement axis from keys, -1..1 on each axis. */
    input.axis = function () {
      var x = 0, y = 0;
      if (input.held.ArrowLeft || input.held.KeyA) x -= 1;
      if (input.held.ArrowRight || input.held.KeyD) x += 1;
      if (input.held.ArrowUp || input.held.KeyW) y -= 1;
      if (input.held.ArrowDown || input.held.KeyS) y += 1;
      if (x !== 0 && y !== 0) {
        var inv = 1 / Math.sqrt(2);
        x *= inv;
        y *= inv;
      }
      return { x: x, y: y };
    };

    /** True when the pointer is steering: mouse held down, or pointer moved recently. */
    input.pointerSteering = function () {
      return input.pointer.active && input.pointer.down;
    };

    /** Was a key pressed since the last step? Consumes the press. */
    input.wasPressed = function (code) {
      return !!input.pressed[code];
    };

    /** Clear per-step transient state. Called once per fixed step. */
    input.endStep = function () {
      input.pressed = {};
      input.clicked = null;
    };

    /** Release every held key (window blur, mode change). */
    input.clearHeld = function () {
      input.held = {};
      input.pressed = {};
    };

    return input;
  }

  window.ML = window.ML || {};
  window.ML.createInput = createInput;
})();
