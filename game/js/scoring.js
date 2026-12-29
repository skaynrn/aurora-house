/* scoring.js — end scoring and hammer rules for Aurora House.
   Only the team holding shot rock (closest to the button) scores, one point
   per stone closer than the opponent's best, counting stones in the house.
   The team that did not score takes the hammer next end; a blank end keeps it. */
(function (global) {
  "use strict";
  var A = global.Aurora = global.Aurora || {};

  function distanceToButton(s) {
    return Math.hypot(s.x - A.SHEET.houseX, s.y - A.SHEET.houseY);
  }
  function inHouse(s) {
    return s.state === "stopped" && distanceToButton(s) <= A.SHEET.rings[0] + A.SHEET.stoneR * 0.4;
  }
  function countingStones(stones) {
    return stones.filter(inHouse).sort(function (a, b) {
      return distanceToButton(a) - distanceToButton(b);
    });
  }
  /* Live "who is counting" read used by the HUD during an end. */
  function shotRock(stones) {
    var c = countingStones(stones);
    return c.length ? c[0] : null;
  }
  function scoreEnd(stones) {
    var c = countingStones(stones);
    if (!c.length) return { team: null, points: 0, counting: [] };
    var winner = c[0].team, points = 0, mine = [];
    for (var i = 0; i < c.length; i++) {
      if (c[i].team !== winner) break;
      points++; mine.push(c[i]);
    }
    return { team: winner, points: points, counting: mine };
  }
  function nextHammer(currentHammer, endResult) {
    if (!endResult.team) return currentHammer;              /* blank end */
    return endResult.team === "red" ? "blue" : "red";      /* scored on -> hammer */
  }
  /* Called-shot judgement: did the delivered stone do what was called? */
  function judgeCalledShot(call, stone, stonesBefore, stonesAfter) {
    if (!call || stone.state === "out") return false;
    if (call === "draw") return inHouse(stone);
    if (call === "guard") {
      return stone.state === "stopped" && !inHouse(stone) &&
        stone.x > A.SHEET.hogLineX && stone.x < A.SHEET.houseX - A.SHEET.rings[0];
    }
    if (call === "takeout") {
      var removed = stonesBefore.filter(function (s) {
        return s.team !== stone.team && s.state === "stopped";
      }).some(function (before) {
        return stonesAfter.indexOf(before) === -1 || before.state === "out" || !inHouse(before);
      });
      return removed;
    }
    return false;
  }

  A.Scoring = {
    distanceToButton: distanceToButton, inHouse: inHouse,
    countingStones: countingStones, shotRock: shotRock,
    scoreEnd: scoreEnd, nextHammer: nextHammer, judgeCalledShot: judgeCalledShot
  };
})(window);
