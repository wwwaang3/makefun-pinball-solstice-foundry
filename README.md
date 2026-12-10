# makefun-pinball-solstice-foundry

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/wwwaang3/makefun-pinball-solstice-foundry/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/wwwaang3/makefun-pinball-solstice-foundry/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**Solstice Foundry — Clockwork Solar Observatory Pinball**: an original, full-bleed Three.js 3D PBR WebGL pinball cabinet with 480Hz physics, procedural lacquered playfield artwork, and offline WebAudio synthesis built for make.fun's `best-pinball-game-20261208-1600` competition.

## Features
- **Full-Bleed 3D WebGL Cabinet (`three@0.170.0` vendored offline)**: Beveled walnut and brushed-brass cabinet with backlit marquee, rotating **3D Brass Armillary Sphere / Solar Orrery**, 4 sculpted 3D pop bumpers with shockwaves, elevated copper wireform + translucent acrylic ramps with LED chasers, physical dropping 5-bank `S-O-L-A-R` targets, 3D coiled brass spring plunger, and mirror-chrome PBR steel pinballs.
- **Procedural Playfield Artwork & Dynamic Lighting**: High-resolution illustrated observatory deck (diffuse, roughness, bump, and live emissive under-glass inserts) with clearcoat lacquer and real dynamic shadows.
- **480Hz Sub-Stepped Physics (`8` substeps/frame)**: Continuous capsule flipper collisions with angular velocity transfer & cradle control, multiball ball-ball collisions, Z-elevated ramp splines, and Spacebar nudge with tilt-bob penalty.
- **Deep Arcade Ruleset**: Plunger Skill Shot, `2X–8X` Bonus Multiplier, timed Ramp Combos, 3-Ball **Eclipse Multiball** with Jackpots & Super Jackpot, **Solstice Meltdown 2X** wizard mode, Crucible Kickback, and timed Solar Shield Ball Saver.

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
