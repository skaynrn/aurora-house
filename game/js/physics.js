/* physics.js — stone motion for Aurora House.
   Model: linear ice friction, curl as lateral acceleration perpendicular to
   travel (sign = rotation), sweeping cuts friction and curl, equal-mass
   elastic collisions with restitution. All units are canvas pixels/seconds. */
(function (global) {
  "use strict";
  var A = global.Aurora = global.Aurora || {};

  A.SHEET = {
    left: 46, right: 1234, top: 118, bottom: 648,
    hackX: 168, centreY: 383,
    houseX: 972, houseY: 383,
    rings: [168, 118, 70, 30],        /* 12ft, 8ft, 4ft, button (scaled up) */
    hogLineX: 618, backLineX: 1158,
    stoneR: 27
  };
  A.FRICTION = 52;                    /* px/s^2 deceleration on clean ice */
  A.CURL_ACCEL = 10;                  /* lateral px/s^2 at full speed */
  A.RESTITUTION = 0.93;

  function makeStone(team, number) {
    return {
      team: team, number: number,
      x: A.SHEET.hackX, y: A.SHEET.centreY,
      vx: 0, vy: 0, rotation: 1, spin: 0,
      state: "ready",                 /* ready | sliding | stopped | out */
      trail: []
    };
  }

  function speedOf(s) { return Math.hypot(s.vx, s.vy); }

  /* Advance one stone. sweeping=true only applies to the delivered stone. */
  function stepStone(s, dt, sweeping) {
    var speed = speedOf(s);
    if (speed <= 0) { s.state = "stopped"; return; }
    var friction = A.FRICTION * (sweeping ? 0.52 : 1);
    var curl = A.CURL_ACCEL * s.rotation * Math.min(1, speed / 300) * (sweeping ? 0.38 : 1);
    /* curl pushes perpendicular to travel: rotate velocity unit by +90deg */
    var ux = s.vx / speed, uy = s.vy / speed;
    s.vx += (-uy * curl) * dt;
    s.vy += (ux * curl) * dt;
    var newSpeed = Math.max(0, speedOf(s) - friction * dt);
    if (newSpeed <= 5) { s.vx = 0; s.vy = 0; s.state = "stopped"; }
    else {
      var k = newSpeed / speedOf(s);
      s.vx *= k; s.vy *= k;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += s.rotation * dt * (2.2 + speed / 160);
    s.trail.push({ x: s.x, y: s.y });
    if (s.trail.length > 26) s.trail.shift();
  }

  /* Equal-mass collision: exchange normal velocity components. */
  function collide(a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var dist = Math.hypot(dx, dy), min = A.SHEET.stoneR * 2;
    if (dist === 0 || dist >= min) return false;
    var nx = dx / dist, ny = dy / dist;
    var overlap = (min - dist) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap;
    b.x += nx * overlap; b.y += ny * overlap;
    var avn = a.vx * nx + a.vy * ny;
    var bvn = b.vx * nx + b.vy * ny;
    var impulse = (bvn - avn) * A.RESTITUTION;
    a.vx += impulse * nx; a.vy += impulse * ny;
    b.vx -= impulse * nx; b.vy -= impulse * ny;
    if (speedOf(a) > 5) a.state = "sliding";
    if (speedOf(b) > 5) b.state = "sliding";
    return true;
  }

  function isOutOfPlay(s) {
    var sh = A.SHEET;
    return s.x > sh.right + 10 || s.y < sh.top - 6 || s.y > sh.bottom + 6 || s.x < sh.left - 30;
  }

  /* Simulate the delivered stone's path for the dashed trajectory preview.
     Stops at the first stone it would touch so the take-out line reads true. */
  function previewPath(x, y, angle, power, rotation, stones) {
    var ghost = makeStone("ghost", 0);
    ghost.x = x; ghost.y = y; ghost.rotation = rotation;
    var v = powerToSpeed(power);
    ghost.vx = Math.cos(angle) * v; ghost.vy = Math.sin(angle) * v;
    var pts = [{ x: x, y: y }], hit = null;
    for (var i = 0; i < 420; i++) {
      stepStone(ghost, 1 / 60, false);
      if (i % 4 === 0) pts.push({ x: ghost.x, y: ghost.y });
      for (var j = 0; j < stones.length; j++) {
        var o = stones[j];
        if (o.state !== "stopped") continue;
        if (Math.hypot(o.x - ghost.x, o.y - ghost.y) < A.SHEET.stoneR * 2) { hit = o; i = 999; break; }
      }
      if (ghost.state === "stopped" || isOutOfPlay(ghost)) break;
    }
    pts.push({ x: ghost.x, y: ghost.y });
    return { points: pts, rest: { x: ghost.x, y: ghost.y }, hit: hit };
  }

  function powerToSpeed(power) { return 150 + (power / 100) * 300; }  /* 150..450 px/s */
  /* Speed needed to travel `dist` and arrive with `arriveSpeed` left. */
  function speedForDistance(dist, arriveSpeed) {
    return Math.sqrt(2 * A.FRICTION * Math.max(0, dist) + (arriveSpeed || 0) * (arriveSpeed || 0));
  }

  A.Physics = {
    makeStone: makeStone, stepStone: stepStone, collide: collide,
    isOutOfPlay: isOutOfPlay, previewPath: previewPath,
    powerToSpeed: powerToSpeed, speedForDistance: speedForDistance, speedOf: speedOf
  };
})(window);
