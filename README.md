# makefun-pinball-solstice-foundry

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/wwwaang3/makefun-pinball-solstice-foundry/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/wwwaang3/makefun-pinball-solstice-foundry/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**Solstice Foundry — Clockwork Solar Observatory Pinball**: an original, offline HTML5 Canvas + WebAudio pinball game built for make.fun's `best-pinball-game-20261208-1600` competition.

## Features
- **480Hz sub-stepped physics** (`8` substeps per frame): continuous capsule flipper collisions with angular velocity impulse, ball-ball multiball collisions, Z-layered elevated copper wireform ramps, spring plunger, and Spacebar nudge with tilt-bob penalty.
- **Complete Clockwork Observatory Table**: Twin bottom flippers + upper-right terrace flipper, 4 Solar Coil Pop Bumpers, 2 elevated copper wireform ramps (Astrolabe Ramp & Furnace Spiral), 5-bank `S-O-L-A-R` drop targets, `S-U-N` lane-shift rollovers, Left Orbit Turbine Spinner, Magnetic Eclipse Lock scoop, Crucible Kickback outlane save, and timed Solar Shield Ball Saver.
- **Deep Arcade Ruleset**: Plunger Skill Shot, `2X–8X` Bonus Multiplier, timed Ramp Combos, 3-Ball **Eclipse Multiball** with Jackpots & Super Jackpot, and **Solstice Meltdown 2X** wizard mode.
- **Zero External Assets**: 100% original procedural 2.5D Canvas art and WebAudio sound synthesis running completely offline under `game/`.

## Run it

```sh
node serve.ts
```

Then open `http://localhost:8080` in Chrome. To generate `/output` (`MAKEFUN_OUTPUT_DIR=out`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
