# granite-and-gold-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/s227451668/granite-and-gold-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/s227451668/granite-and-gold-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Granite & Gold is a complete top-down curling duel in the browser: four ends, eight stones a side, hammer and last-stone advantage, draws, guards and take-outs, and sweeping that visibly bends the line.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

## Play

- Mouse: aim (the dotted line predicts the curl and resting point)
- W/S or mouse wheel: weight — guard, draw, hack, take-out, peel
- Q/E: in-turn / out-turn curl
- Click or Enter: throw
- While your stone slides: hold A to sweep left, D to sweep right, SPACE for both brushes. Sweeping bends the line and adds carry.

Closest stone to the button counts the end; every stone closer than the opponent's best scores. The scoring team gives up the hammer.

## Structure

- `game/src/config.js` — sheet geometry, teams, physics constants
- `game/src/physics.js` — slide, curl, sweeping, collisions, prediction
- `game/src/ai.js` — the Gold skip: draw, guard and take-out choices
- `game/src/render.js` — sheet, house, stones, brush trails, scoreboard
- `game/src/main.js` — match flow: turns, ends, hammer, scoring
- `game/src/shots.js` — screenshot scenes staged through real physics
- `game/src/audio.js` — synthesised granite clicks and brush swishes

Static files only, no build step, no network requests.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rt701pw3&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
