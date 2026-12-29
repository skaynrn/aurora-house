/* ai-skip.js — the blue skip's brain.
   Reads the house like a skip: take out shot rock when the player counts,
   draw to the button when the house is empty or blue already counts, and
   guard late in the end when protecting a point. Aim compensates for curl,
   then a human-sized error is added so the AI is beatable. */
(function (global) {
  "use strict";
  var A = global.Aurora = global.Aurora || {};

  function planShot(game) {
    var stones = game.stones.filter(function (s) { return s.state === "stopped"; });
    var shot = A.Scoring.shotRock(stones);
    var stonesLeft = game.stonesPerTeam - game.thrown.blue;
    var target, arriveSpeed, call;

    if (shot && shot.team === "red") {
      call = "takeout"; target = { x: shot.x, y: shot.y }; arriveSpeed = 150;
    } else if (shot && shot.team === "blue" && stonesLeft <= 2) {
      call = "guard";
      target = { x: A.SHEET.houseX - A.SHEET.rings[0] - 95, y: A.SHEET.houseY + (Math.random() < 0.5 ? -46 : 46) };
      arriveSpeed = 0;
    } else {
      call = "draw";
      var side = Math.random() < 0.5 ? -1 : 1;
      target = { x: A.SHEET.houseX + (Math.random() * 36 - 18), y: A.SHEET.houseY + side * (26 + Math.random() * 44) };
      arriveSpeed = 0;
    }

    var dx = target.x - A.SHEET.hackX, dy = target.y - A.SHEET.centreY;
    var dist = Math.hypot(dx, dy);
    var rotation = dy >= 0 ? 1 : -1;
    /* Aim off-line against the curl: the stone bends toward rotation side. */
    var curlDrift = 0.5 * A.CURL_ACCEL * Math.pow(dist / 310, 2) * 0.62;
    var aimY = target.y - rotation * curlDrift;
    var angle = Math.atan2(aimY - A.SHEET.centreY, dx);
    var speed = A.Physics.speedForDistance(dist, arriveSpeed);
    /* Skip's error: angle and weight wobble, bigger on take-outs. */
    angle += (Math.random() - 0.5) * (call === "takeout" ? 0.016 : 0.011);
    speed *= 1 + (Math.random() - 0.5) * 0.045;
    return { call: call, angle: angle, speed: speed, rotation: rotation, target: target };
  }

  A.AiSkip = { planShot: planShot };
})(window);
