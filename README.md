# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/rismzz/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/rismzz/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**STARFORGE — Neon Arcade Shooter.** An original vertical shooter that plays offline in a desktop browser from static files: pilot a lone forge-ship against the void swarm. Firing builds HEAT — overheat and your cannon locks until it vents — so every trigger pull is a decision. Four enemy types (drifter, weaver, diver, splitter), a mini-boss every 5th wave, combo multipliers for chained kills, power-ups (spread shot, shield, rapid fire), and scrap salvaged from every kill to forge upgrades between waves (fire rate, extra shot streams, aegis plating). Synthesized WebAudio sound and music, particles, screen shake, procedural neon sprites, instant restart.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play: WASD/arrows or mouse to move, Space or click to fire, Enter to launch / next wave, 1–3 to buy upgrades between waves, R to restart after game over, M to mute. Or open `game/index.html` from any static server — the game makes zero network requests.

## How it is built

- `game/index.html` + `game/src/` — the whole game, plain ES modules, no library, no build step.
  - `config.js` — every tuning number in one place.
  - `world.js` — game state, waves, combo, scrap, upgrades, collisions.
  - `enemies.js` — the four enemy types and the Void Herald mini-boss.
  - `shots.js` — player/enemy bullets and the HEAT system.
  - `particles.js` — explosions, floating score text, screen shake.
  - `render.js` — procedural neon sprites, HUD and screens.
  - `input.js` — keyboard + mouse. `audio.js` — synthesized WebAudio effects and music, no files.
  - `scenes.js` — the four staged screenshot scenes (`?shot=start|play|boss|end`).
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` via the vendored `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game (title, mid-wave fight, boss fight, game over).

---

<sub>Entered on [make.fun](https://make.fun/?ref=aa4mcy45&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
