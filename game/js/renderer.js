/* renderer.js — every pixel of Aurora House is drawn here on one canvas.
   Design rule from the judging format: the first screenshot must read in one
   glance — giant house, big glossy stones, fat HUD, aurora-over-ice theme.
   No images, no fonts, no network: gradients and shapes only. */
(function (global) {
  "use strict";
  var A = global.Aurora = global.Aurora || {};
  var W = 1280, H = 720;
  var RED = "#e11d48", RED_D = "#881337", BLUE = "#2563eb", BLUE_D = "#172554";
  var INK = "#0b1e38", PAPER = "#eef9ff", AMBER = "#fbbf24", TEAL = "#2dd4bf";

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.fillStyle = color;
    ctx.font = (weight || 800) + " " + size + "px 'Segoe UI', system-ui, Arial, sans-serif";
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
    ctx.fillText(str, x, y);
  }

  function drawBackdrop(ctx, t) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#06182e"); g.addColorStop(0.55, "#0b2a4a"); g.addColorStop(1, "#071426");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* aurora ribbons */
    var bands = [
      { c: "rgba(45,212,191,0.30)", y: 26, a: 16, p: 0.0 },
      { c: "rgba(52,211,153,0.22)", y: 52, a: 22, p: 1.7 },
      { c: "rgba(167,139,250,0.20)", y: 80, a: 14, p: 3.4 }
    ];
    bands.forEach(function (b) {
      ctx.fillStyle = b.c; ctx.beginPath(); ctx.moveTo(0, b.y);
      for (var x = 0; x <= W; x += 32) {
        ctx.lineTo(x, b.y + Math.sin(x / 210 + b.p + t / 2600) * b.a);
      }
      ctx.lineTo(W, b.y - 34); ctx.lineTo(0, b.y - 34); ctx.closePath(); ctx.fill();
    });
    /* stars */
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (var i = 0; i < 70; i++) {
      var sx = (i * 173) % W, sy = (i * 67) % 104;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
  }

  function drawSheet(ctx) {
    var sh = A.SHEET;
    var g = ctx.createLinearGradient(0, sh.top, 0, sh.bottom);
    g.addColorStop(0, "#f4fbff"); g.addColorStop(0.5, "#dceefb"); g.addColorStop(1, "#c7e2f5");
    rr(ctx, sh.left, sh.top, sh.right - sh.left, sh.bottom - sh.top, 26);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = "#7dd3fc"; ctx.stroke();
    /* pebble sheen stripes */
    ctx.save(); rr(ctx, sh.left, sh.top, sh.right - sh.left, sh.bottom - sh.top, 26); ctx.clip();
    ctx.fillStyle = "rgba(125,211,252,0.13)";
    for (var x = sh.left + 60; x < sh.right; x += 120) ctx.fillRect(x, sh.top, 42, sh.bottom - sh.top);
    /* centre line + hog line + back line */
    ctx.strokeStyle = "rgba(37,99,235,0.35)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sh.left + 14, sh.centreY); ctx.lineTo(sh.right - 14, sh.centreY); ctx.stroke();
    ctx.strokeStyle = "rgba(225,29,72,0.75)"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(sh.hogLineX, sh.top + 8); ctx.lineTo(sh.hogLineX, sh.bottom - 8); ctx.stroke();
    text(ctx, "HOG LINE", sh.hogLineX, sh.top + 26, 15, "#be123c", "center", 900);
    ctx.strokeStyle = "rgba(11,30,56,0.4)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sh.backLineX, sh.top + 8); ctx.lineTo(sh.backLineX, sh.bottom - 8); ctx.stroke();
    /* house rings: aurora teal / white / amber / white, button ink */
    var ringColors = ["#0d9488", "#ffffff", "#f59e0b", "#ffffff"];
    for (var i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(sh.houseX, sh.houseY, sh.rings[i], 0, Math.PI * 2);
      ctx.fillStyle = ringColors[i]; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(11,30,56,0.35)"; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(sh.houseX, sh.houseY, 13, 0, Math.PI * 2);
    ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(sh.houseX, sh.houseY, 5, 0, Math.PI * 2);
    ctx.fillStyle = AMBER; ctx.fill();
    /* hack */
    ctx.fillStyle = INK;
    rr(ctx, sh.hackX - 34, sh.centreY - 30, 16, 60, 6); ctx.fill();
    rr(ctx, sh.hackX - 34, sh.centreY - 30, 44, 12, 6); ctx.fill();
    rr(ctx, sh.hackX - 34, sh.centreY + 18, 44, 12, 6); ctx.fill();
    text(ctx, "HACK", sh.hackX - 8, sh.centreY + 62, 15, "#33506e", "center", 900);
    ctx.restore();
  }

  function drawStone(ctx, s, isShot) {
    var r = A.SHEET.stoneR;
    /* trail */
    if (s.state === "sliding" && s.trail.length > 2) {
      ctx.strokeStyle = s.team === "red" ? "rgba(225,29,72,0.35)" : "rgba(37,99,235,0.35)";
      ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.beginPath();
      ctx.moveTo(s.trail[0].x, s.trail[0].y);
      s.trail.forEach(function (p) { ctx.lineTo(p.x, p.y); });
      ctx.stroke();
    }
    /* shadow */
    ctx.beginPath(); ctx.ellipse(s.x + 5, s.y + 9, r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(11,30,56,0.30)"; ctx.fill();
    /* granite body */
    var g = ctx.createRadialGradient(s.x - 9, s.y - 11, 4, s.x, s.y, r);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.45, "#dbe7f3"); g.addColorStop(1, "#8fa9c4");
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#5b7a99"; ctx.stroke();
    /* team band + handle, rotating with spin */
    ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.68, 0, Math.PI * 2);
    ctx.fillStyle = s.team === "red" ? RED : BLUE; ctx.fill();
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.spin || 0);
    ctx.fillStyle = s.team === "red" ? RED_D : BLUE_D;
    rr(ctx, -r * 0.52, -6, r * 1.04, 12, 6); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fillStyle = "#f8fafc"; ctx.fill();
    ctx.restore();
    text(ctx, String(s.number), s.x + r * 0.62, s.y - r * 0.62, 15, INK, "center", 900);
    if (isShot) {
      ctx.beginPath(); ctx.arc(s.x, s.y, r + 9, 0, Math.PI * 2);
      ctx.lineWidth = 4; ctx.setLineDash([9, 7]); ctx.strokeStyle = AMBER; ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, "SHOT", s.x, s.y - r - 24, 16, "#92400e", "center", 900);
    }
  }

  function drawSweepers(ctx, stone, t) {
    if (!stone || stone.state !== "sliding") return;
    var dir = Math.atan2(stone.vy, stone.vx);
    [-1, 1].forEach(function (side) {
      var px = stone.x + Math.cos(dir) * 58 - Math.sin(dir) * side * 46;
      var py = stone.y + Math.sin(dir) * 58 + Math.cos(dir) * side * 46;
      var wag = Math.sin(t / 55 + side) * 10;
      /* broom */
      ctx.strokeStyle = "#92400e"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(px, py - 44); ctx.lineTo(px + wag, py + 16); ctx.stroke();
      ctx.fillStyle = AMBER;
      rr(ctx, px + wag - 22, py + 14, 44, 13, 5); ctx.fill();
      /* sweeper figure: parka + head */
      ctx.fillStyle = side < 0 ? RED : BLUE;
      rr(ctx, px - 13, py - 62, 26, 34, 10); ctx.fill();
      ctx.beginPath(); ctx.arc(px, py - 72, 11, 0, Math.PI * 2);
      ctx.fillStyle = "#fcd9b8"; ctx.fill();
      ctx.fillStyle = INK; rr(ctx, px - 12, py - 86, 24, 10, 5); ctx.fill();
      /* ice spray */
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      for (var i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(px + wag - 26 - i * 7, py + 20 - (i % 3) * 5, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  function drawTrajectory(ctx, game) {
    var prev;
    if (game.phase === "aim" && game.turn === "red") {
      prev = A.Physics.previewPath(A.SHEET.hackX, A.SHEET.centreY,
        game.aimAngle, Math.max(game.power, 34), game.curl, game.stones);
    } else if (game.phase === "sliding" && game.activeStone && game.activeStone.team === "red") {
      /* live line: where the running stone will bend and arrive */
      var s = game.activeStone;
      var others = game.stones.filter(function (o) { return o !== s; });
      prev = A.Physics.previewPath(s.x, s.y, Math.atan2(s.vy, s.vx),
        Math.max(20, (Math.hypot(s.vx, s.vy) - 150) / 3), s.rotation, others);
    } else return;
    ctx.strokeStyle = "rgba(217,119,6,0.95)"; ctx.lineWidth = 5;
    ctx.setLineDash([14, 11]); ctx.lineCap = "round"; ctx.beginPath();
    prev.points.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.stroke(); ctx.setLineDash([]);
    /* rest marker */
    ctx.beginPath(); ctx.arc(prev.rest.x, prev.rest.y, 15, 0, Math.PI * 2);
    ctx.lineWidth = 4; ctx.strokeStyle = "#d97706"; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(prev.rest.x - 15, prev.rest.y); ctx.lineTo(prev.rest.x + 15, prev.rest.y);
    ctx.moveTo(prev.rest.x, prev.rest.y - 15); ctx.lineTo(prev.rest.x, prev.rest.y + 15); ctx.stroke();
    if (prev.hit) text(ctx, "CONTACT!", prev.hit.x, prev.hit.y - 52, 19, "#be123c", "center", 900);
  }

  function drawHud(ctx, game) {
    /* top bar */
    rr(ctx, 26, 14, W - 52, 88, 16);
    ctx.fillStyle = "rgba(4,20,38,0.88)"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(45,212,191,0.55)"; ctx.stroke();
    text(ctx, "AURORA HOUSE", 48, 44, 34, PAPER, "left", 900);
    text(ctx, "8 ends · 16 stones · called shots · hammer", 48, 78, 15, "#9fd8e8", "left", 700);
    /* end + score */
    text(ctx, "END " + game.end + " / 8", 492, 44, 29, AMBER, "center", 900);
    text(ctx, "RED  " + game.score.red + "  —  " + game.score.blue + "  BLUE", 492, 78, 23, PAPER, "center", 900);
    /* per-end scoreboard */
    var bx = 618;
    text(ctx, "ENDS", bx, 32, 13, "#9fd8e8", "left", 800);
    for (var i = 0; i < 8; i++) {
      var cell = game.endScores[i];
      rr(ctx, bx + i * 40, 46, 34, 34, 7);
      ctx.fillStyle = i + 1 === game.end ? "rgba(251,191,36,0.9)" : "rgba(255,255,255,0.14)"; ctx.fill();
      var label = cell ? (cell.team === "red" ? "R" + cell.points : cell.team === "blue" ? "B" + cell.points : "0") : String(i + 1);
      text(ctx, label, bx + i * 40 + 17, 64, cell ? 15 : 14, cell ? INK : "#cfe9f5", "center", 900);
    }
    /* hammer + turn */
    text(ctx, "HAMMER: " + game.hammer.toUpperCase(), 1178, 36, 19, game.hammer === "red" ? "#fda4af" : "#93c5fd", "right", 900);
    var turnLabel = game.phase === "over" ? "MATCH OVER"
      : game.phase === "endbreak" ? "END COMPLETE"
      : (game.turn === "red" ? "YOUR THROW" : "AI SKIP THROWS");
    text(ctx, turnLabel, 1178, 66, 21, PAPER, "right", 900);
    /* stones remaining dots */
    ["red", "blue"].forEach(function (team, row) {
      var left = game.stonesPerTeam - game.thrown[team];
      for (var i = 0; i < game.stonesPerTeam; i++) {
        ctx.beginPath(); ctx.arc(1112 + i * 16, 88, 6, 0, Math.PI * 2);
        ctx.fillStyle = i < left ? (team === "red" ? RED : BLUE) : "rgba(255,255,255,0.18)";
        if (row === 0) ctx.fill();
      }
    });
  }

  function drawBottom(ctx, game) {
    rr(ctx, 26, 658, W - 52, 50, 14);
    ctx.fillStyle = "rgba(4,20,38,0.88)"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(45,212,191,0.45)"; ctx.stroke();
    var call = game.calledShot.toUpperCase().replace("TAKEOUT", "TAKE-OUT");
    text(ctx, "CALLED: " + call, 48, 683, 21, AMBER, "left", 900);
    text(ctx, "CURL: " + (game.curl > 0 ? "IN-TURN ↷" : "OUT-TURN ↶"), 300, 683, 19, PAPER, "left", 800);
    /* power meter */
    text(ctx, "POWER", 560, 683, 17, "#9fd8e8", "left", 800);
    rr(ctx, 648, 668, 230, 28, 9); ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
    var pg = ctx.createLinearGradient(648, 0, 878, 0);
    pg.addColorStop(0, TEAL); pg.addColorStop(0.62, AMBER); pg.addColorStop(1, RED);
    rr(ctx, 648, 668, Math.max(0, Math.min(230, game.power * 2.3)), 28, 9);
    ctx.fillStyle = pg; ctx.fill();
    /* draw-weight tick: power that just reaches the button */
    var drawPower = (A.Physics.speedForDistance(A.SHEET.houseX - A.SHEET.hackX, 0) - 150) / 3;
    ctx.fillStyle = "#fff"; ctx.fillRect(648 + drawPower * 2.3 - 2, 664, 4, 36);
    text(ctx, "DRAW", 648 + drawPower * 2.3 + 30, 683, 12, INK, "center", 900);
    text(ctx, game.message, 1232, 683, 19, PAPER, "right", 800);
  }

  function drawBanner(ctx, game, t) {
    if (game.sweeping && game.activeStone && game.activeStone.state === "sliding") {
      ctx.save(); ctx.translate(430, 196); ctx.rotate(-0.045);
      rr(ctx, -170, -34, 340, 68, 16); ctx.fillStyle = AMBER; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
      text(ctx, "SWEEP! SWEEP!", 0, 2, 38, INK, "center", 900);
      ctx.restore();
    }
    if (game.phase === "endbreak" || game.phase === "over") {
      rr(ctx, 340, 252, 600, 196, 22);
      ctx.fillStyle = "rgba(4,20,38,0.94)"; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = AMBER; ctx.stroke();
      if (game.phase === "over") {
        var winner = game.score.red === game.score.blue ? "TIED MATCH"
          : game.score.red > game.score.blue ? "RED WINS THE MATCH" : "BLUE WINS THE MATCH";
        text(ctx, winner, 640, 308, 42, AMBER, "center", 900);
        text(ctx, "RED " + game.score.red + " — " + game.score.blue + " BLUE · called shots made: " + game.calledMade, 640, 356, 24, PAPER, "center", 800);
        text(ctx, "Press R or NEW MATCH to play again", 640, 400, 20, "#9fd8e8", "center", 700);
      } else {
        var r = game.lastEnd;
        text(ctx, r.team ? r.team.toUpperCase() + " SCORES " + r.points : "BLANK END", 640, 308, 42, AMBER, "center", 900);
        text(ctx, "RED " + game.score.red + " — " + game.score.blue + " BLUE · hammer: " + game.hammer.toUpperCase(), 640, 356, 24, PAPER, "center", 800);
        text(ctx, "Next end starting…", 640, 400, 20, "#9fd8e8", "center", 700);
      }
    }
    if (game.flash && t < game.flashUntil) {
      text(ctx, game.flash, 640, 168, 30, AMBER, "center", 900);
    }
  }

  function draw(ctx, game, t) {
    drawBackdrop(ctx, t);
    drawSheet(ctx);
    drawTrajectory(ctx, game);
    var shot = A.Scoring.shotRock(game.stones);
    var sorted = game.stones.slice().sort(function (a, b) { return a.y - b.y; });
    sorted.forEach(function (s) {
      if (s.state !== "out" && s.state !== "ready") drawStone(ctx, s, s === shot);
    });
    if (game.phase === "aim") {
      var ready = A.Physics.makeStone(game.turn, game.thrown[game.turn] + 1);
      ready.state = "stopped";
      drawStone(ctx, ready, false);
    }
    drawSweepers(ctx, game.sweeping ? game.activeStone : null, t);
    drawHud(ctx, game);
    drawBottom(ctx, game);
    drawBanner(ctx, game, t);
  }

  A.Renderer = { draw: draw, W: W, H: H };
})(window);
