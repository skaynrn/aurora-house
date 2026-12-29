/* game-state.js — match flow for Aurora House.
   8 ends, 8 stones per team per end (16 stones), alternate delivery, the
   hammer team throws last. Phases: aim -> sliding -> aim ... -> endbreak
   -> next end -> over. Demo seeds (?demo=1..4) freeze readable action states
   so screenshots are deterministic; normal play needs no query string. */
(function (global) {
  "use strict";
  var A = global.Aurora = global.Aurora || {};
  var canvas = document.getElementById("rink");
  var ctx = canvas.getContext("2d");

  var game = {
    end: 1, endsTotal: 8, stonesPerTeam: 8,
    score: { red: 0, blue: 0 }, endScores: [],
    hammer: "blue", turn: "red", thrown: { red: 0, blue: 0 },
    stones: [], activeStone: null,
    phase: "aim", aimAngle: 0, power: 0, charging: false, manualPower: false,
    curl: 1, calledShot: "draw", calledMade: 0,
    sweeping: false, sweepHeld: false, paused: false,
    message: "Aim, call your shot, hold to charge",
    flash: "", flashUntil: 0, lastEnd: null,
    aiTimer: 0, breakTimer: 0, stonesBeforeShot: []
  };
  global.__auroraGame = game;   /* handy for local verification */

  function other(team) { return team === "red" ? "blue" : "red"; }
  function flash(msg) { game.flash = msg; game.flashUntil = performance.now() + 2200; }

  function startEnd() {
    game.stones = [];
    game.thrown = { red: 0, blue: 0 };
    game.turn = other(game.hammer);          /* hammer throws last */
    game.phase = "aim"; game.power = 0; game.manualPower = false;
    game.message = game.turn === "red" ? "Aim, call your shot, hold to charge" : "AI skip to throw";
    if (game.turn === "blue") game.aiTimer = 900;
  }
  function restart() {
    game.end = 1; game.score = { red: 0, blue: 0 }; game.endScores = [];
    game.hammer = "blue"; game.calledMade = 0; game.lastEnd = null;
    startEnd();
    flash("NEW MATCH — 8 ENDS");
  }

  function deliver(team, angle, speed, rotation, call) {
    var stone = A.Physics.makeStone(team, game.thrown[team] + 1);
    stone.state = "sliding"; stone.rotation = rotation;
    stone.vx = Math.cos(angle) * speed;
    stone.vy = Math.sin(angle) * speed;
    game.stonesBeforeShot = game.stones.slice();
    game.stones.push(stone);
    game.activeStone = stone;
    game.thrown[team]++;
    game.phase = "sliding";
    game.deliveredCall = call;
    game.message = team === "red" ? "Hold S to SWEEP" : "Blue stone running…";
  }

  var actions = {
    callShot: function (call) {
      if (game.phase !== "aim" || game.turn !== "red") return;
      game.calledShot = call;
      ["draw", "takeout", "guard"].forEach(function (c) {
        var el = document.getElementById("btn-" + c);
        if (el) el.classList.toggle("active", c === call);
      });
    },
    setCurl: function (dir) {
      game.curl = dir;
      var el = document.getElementById("btn-curl");
      if (el) el.textContent = "Q/E · CURL: " + (dir > 0 ? "IN-TURN" : "OUT-TURN");
    },
    startCharge: function () {
      if (game.phase !== "aim" || game.turn !== "red" || game.charging) return;
      game.charging = true; game.manualPower = false;
      if (!game.manualPower) game.power = 0;
    },
    releaseThrow: function () {
      if (!game.charging) return;
      game.charging = false;
      actions.throwAtPower(Math.max(12, game.power));
    },
    throwAtPower: function (power) {
      if (game.phase !== "aim" || game.turn !== "red") return;
      deliver("red", game.aimAngle, A.Physics.powerToSpeed(power), game.curl, game.calledShot);
      game.power = 0;
    },
    restart: restart
  };

  function settleShot() {
    var stone = game.activeStone;
    /* Hog-line rule: a delivered stone that stops short is removed. */
    if (stone && stone.state === "stopped" && stone.x < A.SHEET.hogLineX) {
      stone.state = "out";
      flash("SHORT OF THE HOG LINE — STONE REMOVED");
    }
    if (stone && stone.team === "red" &&
        A.Scoring.judgeCalledShot(game.deliveredCall, stone, game.stonesBeforeShot, game.stones)) {
      game.calledMade++;
      flash("CALLED SHOT MADE: " + String(game.deliveredCall).toUpperCase().replace("TAKEOUT", "TAKE-OUT") + " ✓");
    }
    game.activeStone = null; game.sweeping = false;
    var totalThrown = game.thrown.red + game.thrown.blue;
    if (totalThrown >= game.stonesPerTeam * 2) { finishEnd(); return; }
    game.turn = other(game.turn);
    game.phase = "aim"; game.power = 0; game.manualPower = false;
    game.message = game.turn === "red" ? "Aim, call your shot, hold to charge" : "AI skip to throw";
    if (game.turn === "blue") game.aiTimer = 850;
  }

  function finishEnd() {
    var result = A.Scoring.scoreEnd(game.stones);
    game.lastEnd = result;
    game.endScores[game.end - 1] = result;
    if (result.team) game.score[result.team] += result.points;
    game.hammer = A.Scoring.nextHammer(game.hammer, result);
    if (game.end >= game.endsTotal) {
      game.phase = "over";
      game.message = "Match complete";
    } else {
      game.phase = "endbreak";
      game.breakTimer = 3400;
    }
  }

  function step(dt, now) {
    if (game.paused || game.demoFrozen) return;
    if (game.charging) game.power = Math.min(100, game.power + dt * 62);
    if (game.phase === "aim" && game.turn === "blue") {
      game.aiTimer -= dt * 1000;
      if (game.aiTimer <= 0) {
        var plan = A.AiSkip.planShot(game);
        deliver("blue", plan.angle, plan.speed, plan.rotation, plan.call);
      }
    }
    if (game.phase === "endbreak") {
      game.breakTimer -= dt * 1000;
      if (game.breakTimer <= 0) { game.end++; startEnd(); }
    }
    if (game.phase === "sliding") {
      game.sweeping = !!(game.sweepHeld && game.activeStone && game.activeStone.team === "red");
      var sub = 3, sdt = dt / sub;
      for (var k = 0; k < sub; k++) {
        game.stones.forEach(function (s) {
          if (s.state === "sliding") A.Physics.stepStone(s, sdt, game.sweeping && s === game.activeStone);
        });
        for (var i = 0; i < game.stones.length; i++) {
          for (var j = i + 1; j < game.stones.length; j++) {
            var a = game.stones[i], b = game.stones[j];
            if (a.state !== "out" && b.state !== "out") A.Physics.collide(a, b);
          }
        }
        game.stones.forEach(function (s) {
          if (s.state === "sliding" && A.Physics.isOutOfPlay(s)) { s.state = "out"; s.vx = s.vy = 0; }
        });
      }
      var anyMoving = game.stones.some(function (s) { return s.state === "sliding"; });
      if (!anyMoving) settleShot();
    }
  }

  /* ---- deterministic demo seeds for screenshots ---- */
  function seedStone(team, n, x, y, state, vx, vy) {
    var s = A.Physics.makeStone(team, n);
    s.x = x; s.y = y; s.state = state || "stopped";
    s.vx = vx || 0; s.vy = vy || 0; s.spin = n * 0.9;
    for (var i = 0; i < 18; i++) s.trail.push({ x: x - i * 9, y: y + i * 2.4 });
    game.stones.push(s);
    return s;
  }
  function applyDemo(n) {
    game.demoFrozen = true;
    game.end = 6; game.score = { red: 5, blue: 4 }; game.hammer = "blue";
    game.endScores = [
      { team: "red", points: 2 }, { team: "blue", points: 1 },
      { team: "blue", points: 2 }, { team: "red", points: 3 },
      { team: "blue", points: 1 }
    ];
    game.calledMade = 4;
    if (n === 1) {           /* densest action: take-out running, sweepers on */
      game.phase = "sliding"; game.turn = "red"; game.calledShot = "takeout";
      game.thrown = { red: 6, blue: 6 };
      seedStone("blue", 5, 972, 372);            /* shot rock on the button */
      seedStone("red", 4, 918, 318);
      seedStone("blue", 6, 1036, 438);
      seedStone("red", 5, 1018, 300);
      seedStone("blue", 3, 884, 452);
      seedStone("red", 2, 752, 452);             /* guard */
      var run = seedStone("red", 6, 716, 348, "sliding", 250, 18);
      run.rotation = 1;
      game.activeStone = run; game.sweeping = true;
      game.message = "Hold S to SWEEP";
      game.power = 78;
    } else if (n === 2) {    /* aiming: curved trajectory + power */
      game.phase = "aim"; game.turn = "red"; game.calledShot = "draw";
      game.thrown = { red: 3, blue: 3 };
      seedStone("blue", 3, 986, 402);
      seedStone("red", 2, 916, 292);
      seedStone("blue", 2, 1052, 332);
      seedStone("red", 3, 788, 420);
      game.aimAngle = -0.085; game.curl = 1; game.power = 50;
      game.message = "Aim, call your shot, hold to charge";
    } else if (n === 3) {    /* end complete, counting stones */
      game.phase = "endbreak"; game.turn = "blue"; game.calledShot = "draw";
      game.thrown = { red: 8, blue: 8 };
      seedStone("red", 8, 966, 378);
      seedStone("red", 6, 1010, 420);
      seedStone("blue", 7, 1038, 352);
      seedStone("blue", 5, 902, 448);
      game.lastEnd = { team: "red", points: 2 };
      game.score = { red: 7, blue: 4 }; game.hammer = "blue";
      game.message = "End complete";
    } else {                 /* final scoreboard */
      game.phase = "over"; game.end = 8; game.turn = "red";
      game.score = { red: 8, blue: 6 }; game.hammer = "red";
      game.thrown = { red: 8, blue: 8 };
      game.endScores = [
        { team: "red", points: 2 }, { team: "blue", points: 1 },
        { team: "blue", points: 2 }, { team: "red", points: 3 },
        { team: "blue", points: 1 }, { team: "red", points: 2 },
        { team: "blue", points: 2 }, { team: "red", points: 1 }
      ];
      seedStone("red", 8, 970, 380);
      seedStone("blue", 8, 1026, 430);
      seedStone("red", 5, 918, 318);
      game.message = "Match complete";
    }
  }

  var demo = /[?&]demo=([1-4])/.exec(global.location.search);
  if (demo) applyDemo(parseInt(demo[1], 10));
  else startEnd();
  A.Input.attach(canvas, game, actions);
  actions.callShot("draw");

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    step(dt, now);
    A.Renderer.draw(ctx, game, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})(window);
