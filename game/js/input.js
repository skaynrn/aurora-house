/* input.js — mouse and keyboard for Aurora House.
   Aim with the mouse (or arrow keys), call the shot with 1/2/3, pick curl
   with Q/E, hold SPACE or mouse to charge power, release to deliver, then
   hold S (or mouse) to sweep while the stone runs. R restarts, P pauses. */
(function (global) {
  "use strict";
  var A = global.Aurora = global.Aurora || {};

  function attach(canvas, game, actions) {
    function toGame(ev) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (ev.clientX - rect.left) * (canvas.width / rect.width),
        y: (ev.clientY - rect.top) * (canvas.height / rect.height)
      };
    }
    canvas.addEventListener("pointermove", function (ev) {
      var p = toGame(ev);
      game.aimAngle = Math.atan2(p.y - A.SHEET.centreY, Math.max(60, p.x - A.SHEET.hackX));
      game.aimAngle = Math.max(-0.34, Math.min(0.34, game.aimAngle));
    });
    canvas.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      if (game.phase === "aim" && game.turn === "red") actions.startCharge();
      else if (game.phase === "sliding") game.sweepHeld = true;
    });
    global.addEventListener("pointerup", function () {
      game.sweepHeld = false;
      if (game.charging) actions.releaseThrow();
    });

    var keys = {};
    global.addEventListener("keydown", function (ev) {
      var k = ev.key.toLowerCase();
      if (k === " ") { ev.preventDefault(); if (!keys.space) actions.startCharge(); keys.space = true; }
      if (k === "s") game.sweepHeld = true;
      if (k === "1") actions.callShot("draw");
      if (k === "2") actions.callShot("takeout");
      if (k === "3") actions.callShot("guard");
      if (k === "q") actions.setCurl(1);
      if (k === "e") actions.setCurl(-1);
      if (k === "r") actions.restart();
      if (k === "p") game.paused = !game.paused;
      if (k === "arrowleft") game.aimAngle = Math.max(-0.34, game.aimAngle - 0.006);
      if (k === "arrowright") game.aimAngle = Math.min(0.34, game.aimAngle + 0.006);
      if (k === "arrowup") { game.power = Math.min(100, game.power + 2); game.manualPower = true; }
      if (k === "arrowdown") { game.power = Math.max(0, game.power - 2); game.manualPower = true; }
      if (k === "enter" && game.phase === "aim" && game.turn === "red" && game.manualPower) {
        actions.throwAtPower(game.power);
      }
    });
    global.addEventListener("keyup", function (ev) {
      var k = ev.key.toLowerCase();
      if (k === " ") { keys.space = false; if (game.charging) actions.releaseThrow(); }
      if (k === "s") game.sweepHeld = false;
    });

    function bind(id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("click", fn);
    }
    bind("btn-draw", function () { actions.callShot("draw"); });
    bind("btn-takeout", function () { actions.callShot("takeout"); });
    bind("btn-guard", function () { actions.callShot("guard"); });
    bind("btn-curl", function () { actions.setCurl(game.curl > 0 ? -1 : 1); });
    bind("btn-restart", function () { actions.restart(); });
  }

  A.Input = { attach: attach };
})(window);
