# AURORA HOUSE — 8 ends, 16 stones, called shots, hammer, sweeping bends the line

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/skaynrn/aurora-house/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/skaynrn/aurora-house/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete, offline browser curling match under an aurora sky. You skip the
red stones against an AI skip throwing blue: **8 ends, 8 stones per team per
end (16 stones), called shots, hammer rules, curl you can bend with sweeping,
take-outs, draws, guards, and a per-end scoreboard** — all drawn on one canvas
with zero images, zero fonts, and zero network requests.

![Densest action: take-out running, sweepers on](screenshots/01-action-takeout-sweep.png)

## Why it reads in one screenshot

- **Giant house, big glossy stones.** The rings dominate the right of the
  sheet; every stone is large, numbered, and team-banded red or blue.
- **Fat HUD.** End, match score, per-end scoreboard, hammer, turn, stones
  remaining, called shot, curl direction, and a power meter with a DRAW tick.
- **The line is visible.** A dashed amber trajectory curves with the curl and
  marks CONTACT before you deliver, and keeps tracing the running stone.
- **Sweeping is a scene, not a button.** Two sweepers with brooms and ice
  spray chase the stone under a SWEEP banner while the line visibly bends.

## How to play

Open `game/index.html` in any browser (works from `file://`, fully offline),
or serve the folder: `python3 -m http.server` then visit `/game/`.

| Input | Action |
|---|---|
| Mouse move / ← → | Aim the delivery line |
| `1` / `2` / `3` | Call the shot: DRAW, TAKE-OUT, GUARD |
| `Q` / `E` | Curl: in-turn or out-turn |
| Hold SPACE or mouse, release | Charge power, deliver the stone |
| Hold `S` or mouse while it runs | Sweep — less friction, less curl, line bends straighter and longer |
| `↑` / `↓` + Enter | Set power precisely, throw |
| `P` / `R` | Pause / new match |

Rules in force: alternate delivery, hammer team throws last, only the team
holding shot rock scores (one point per stone closer than the opponent's
best), blank ends keep the hammer, stones stopping short of the hog line are
removed, and a made called shot is counted on the final scoreboard.

## The AI skip

`ai-skip.js` reads the house like a skip: it takes out your shot rock when
you count, draws to the button when the house is open, and guards late in the
end to protect a point. Aim compensates for curl, then human-sized error is
added so it stays beatable.

## Source layout

```
game/
  index.html        static shell, shot-call buttons, control hint
  styles.css        offline shell styling, system fonts only
  js/
    physics.js      friction, curl, sweeping effect, elastic collisions,
                    trajectory preview simulation
    scoring.js      shot rock, end scoring, hammer, called-shot judging
    ai-skip.js      blue skip shot selection and aim
    renderer.js     aurora backdrop, sheet, house, stones, sweepers, HUD
    input.js        mouse and keyboard controls
    game-state.js   match flow: aim, sliding, end break, match over,
                    plus deterministic ?demo=1..4 screenshot seeds
screenshots/        4 rendered states, action first
```

Demo seeds for review: `game/index.html?demo=1` (take-out + sweeping),
`?demo=2` (aiming with curved trajectory), `?demo=3` (end complete),
`?demo=4` (final scoreboard).

## License

MIT — see `LICENSE`.

Entered on [make.fun](https://make.fun/bounty/best-curling-game-20261228-2125) for the "Make the best curling game" bounty.
