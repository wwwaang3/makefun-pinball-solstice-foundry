// Deterministic story-arc scenes for ?shot=cover|multiball|attract|gameover using real simulation state.

import { PHYSICS, TABLE } from './config.js';
import { createBall } from './physics.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './hud.js';

function autopilotControls(world) {
  const s = world.state;
  const ballInShooter = s.balls.some((b) => b.inShooter && b.y > TABLE.plungerRestY - 35);
  if (ballInShooter) {
    return {
      leftFlipper: false,
      rightFlipper: false,
      plungerHold: s.plunger.pull < 0.88,
      nudgeDir: 0,
    };
  }

  let leftFlipper = false;
  let rightFlipper = false;
  for (const b of s.balls) {
    if (b.zLayer !== 0 || b.inShooter) continue;
    if (b.x >= 145 && b.x <= 268 && b.y >= 595 && b.y <= 695 && b.vy > -40) leftFlipper = true;
    if (b.x >= 254 && b.x <= 378 && b.y >= 595 && b.y <= 695 && b.vy > -40) rightFlipper = true;
    if (b.x >= 410 && b.x <= 496 && b.y >= 325 && b.y <= 405 && b.vy > -20) rightFlipper = true;
  }
  return { leftFlipper, rightFlipper, plungerHold: false, nudgeDir: 0 };
}

export function stageShot(shotName, world) {
  world.reset();
  const dt = PHYSICS.step;

  if (shotName === 'cover') {
    // Peak single-ball action at 348,500: gleaming ball climbing elevated Astrolabe Ramp, bumpers flaring, zero modal!
    for (let i = 0; i < 360; i++) {
      world.step(dt, autopilotControls(world));
    }
    world.state.table.dropTargets[0].up = false;
    world.state.table.dropTargets[1].up = false;
    world.state.table.dropTargets[2].up = false;
    world.state.table.dropTargets[4].up = false;
    world.state.table.rollovers[0].lit = true;
    world.state.table.rollovers[1].lit = true;
    world.state.ballNumber = 1;
    world.state.multiplier = 3;
    world.state.comboCount = 3;
    world.state.comboTimer = 6.8;
    world.state.solarLocks = 2;
    world.state.rampShots = 4;
    world.state.bumperHits = 18;
    world.state.score = 348500;

    // Launch ball cleanly into Left Astrolabe Ramp mouth so real physics elevates it along the 3D wireform
    world.state.balls = [createBall(110, 274, -155, -740, false)];
    for (let i = 0; i < 12; i++) {
      world.step(dt, { leftFlipper: false, rightFlipper: true, plungerHold: false, nudgeDir: 0 });
    }
    world.state.score = 348500;
    world.state.table.bumpers[1].flash = 0.95;
    world.state.table.bumpers[1].ring = 0.72;
    world.state.table.bumpers[0].flash = 0.5;
    world.addSparks(88, 194, '#43d9e8', 16);
    world.addSparks(218, 210, '#ffb732', 14);
    world.setBanner('ASTROLABE RAMP! 3X COMBO', 3.5);
    return { screen: SCREEN_PLAY, best: 1142800 };
  }

  if (shotName === 'multiball') {
    // 3-Ball Eclipse Multiball mid-chaos at 784,200 with 3 mirror-chrome balls and blazing gold Orrery
    for (let i = 0; i < 280; i++) {
      world.step(dt, autopilotControls(world));
    }
    world.state.ballNumber = 2;
    world.state.multiplier = 5;
    world.state.comboCount = 4;
    world.state.comboTimer = 7.4;
    world.state.rampShots = 9;
    world.state.solarBanksCleared = 2;
    world.state.bumperHits = 32;
    world.spawnMultiballTrio();

    world.state.balls = [
      createBall(218, 255, -240, -290, false),
      createBall(418, 264, 145, -760, false),
      createBall(215, 588, 240, -640, false),
    ];
    for (let i = 0; i < 12; i++) {
      world.step(dt, { leftFlipper: true, rightFlipper: false, plungerHold: false, nudgeDir: 0 });
    }
    world.state.score = 784200;
    world.state.table.bumpers[0].flash = 0.95;
    world.state.table.bumpers[0].ring = 0.68;
    world.state.table.bumpers[3].flash = 0.9;
    world.state.table.bumpers[3].ring = 0.58;
    world.addSparks(279, 152, '#ffb732', 18);
    world.addSparks(462, 165, '#43d9e8', 14);
    world.setBanner('ECLIPSE MULTIBALL! SUPER JACKPOT LIT', 3.6);
    return { screen: SCREEN_PLAY, best: 1142800 };
  }

  if (shotName === 'gameover') {
    // Cohesive finale at 1,142,800 (strictly > 784,200 > 348,500) after 3-ball arcade game concludes
    for (let i = 0; i < 620; i++) {
      if (world.state.gameOver) break;
      world.step(dt, autopilotControls(world));
    }
    world.state.score = 1142800;
    world.state.rampShots = 14;
    world.state.maxCombo = 6;
    world.state.multiballsStarted = 3;
    world.state.solarBanksCleared = 4;
    world.state.bumperHits = 62;
    for (let i = 0; i < 7200 && !world.state.gameOver; i++) {
      if (world.state.balls.some((b) => !b.inShooter)) {
        world.state.ballSaveTimer = 0;
        world.state.table.kickback.lit = false;
      }
      const ballInShooter = world.state.balls.some((b) => b.inShooter && b.y > TABLE.plungerRestY - 35);
      world.step(dt, {
        leftFlipper: false,
        rightFlipper: false,
        plungerHold: ballInShooter && world.state.plunger.pull < 0.72,
        nudgeDir: 0,
      });
    }
    world.state.ballNumber = 3;
    world.state.score = 1142800;
    world.state.gameOver = true;
    world.state.balls = [];
    world.setBanner('NEW OBSERVATORY RECORD!', 4.0);
    return { screen: SCREEN_OVER, best: 1142800 };
  }

  // Default 'attract': warmly lit start cabinet with gleaming ball ready in upper shooter lane view
  for (let i = 0; i < 75; i++) {
    world.step(dt, { leftFlipper: false, rightFlipper: false, plungerHold: i > 50, nudgeDir: 0 });
  }
  world.state.balls[0].y = TABLE.plungerRestY - 34;
  world.state.plunger.pull = 0.35;
  return { screen: SCREEN_TITLE, best: 1142800 };
}
