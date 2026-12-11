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
    // Hero full-cabinet action shot: chrome ball carving up Left Astrolabe Ramp with cyan comet trail & floating callout
    for (let i = 0; i < 360; i++) {
      world.step(dt, autopilotControls(world));
    }
    world.state.cameraPreset = 'standard';
    world.state.table.dropTargets[0].up = false;
    world.state.table.dropTargets[1].up = false;
    world.state.table.dropTargets[2].up = false;
    world.state.table.dropTargets[4].up = false;
    world.state.table.rollovers[0].lit = true;
    world.state.table.rollovers[1].lit = true;
    world.state.table.inlaneLanes[1].lit = true;
    world.state.table.inlaneLanes[2].lit = true;
    world.state.ballNumber = 1;
    world.state.multiplier = 3;
    world.state.comboCount = 4;
    world.state.comboTimer = 6.8;
    world.state.solarLocks = 2;
    world.state.rampShots = 4;
    world.state.bumperHits = 18;

    // Launch ball cleanly into Left Astrolabe Ramp mouth so real physics elevates it along the 3D wireform
    world.state.balls = [createBall(110, 274, -155, -740, false)];
    for (let i = 0; i < 16; i++) {
      world.step(dt, { leftFlipper: false, rightFlipper: true, plungerHold: false, nudgeDir: 0 });
    }
    world.state.score = 348500;
    world.state.popups = [];
    world.state.table.bumpers[1].flash = 0.95;
    world.state.table.bumpers[1].ring = 0.72;
    world.state.table.bumpers[0].flash = 0.52;
    world.addSparks(88, 194, '#43d9e8', 18);
    world.addSparks(218, 210, '#ffb732', 16);
    world.addPopup('+75,000 RAMP COMBO!', 152, 294, '#54e8ff', 0.82);
    world.setBanner('ASTROLABE RAMP 4X', 3.5);
    return { screen: SCREEN_PLAY, best: 1142800 };
  }

  if (shotName === 'multiball') {
    // Explosive 3-Ball Eclipse Multiball in crimson/solar-gold overdrive with 3 bright balls & shockwaves
    for (let i = 0; i < 280; i++) {
      world.step(dt, autopilotControls(world));
    }
    world.state.cameraPreset = 'standard';
    world.state.ballNumber = 2;
    world.state.multiplier = 5;
    world.state.comboCount = 5;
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
    world.state.popups = [];
    world.state.table.bumpers[0].flash = 0.95;
    world.state.table.bumpers[0].ring = 0.68;
    world.state.table.bumpers[3].flash = 0.92;
    world.state.table.bumpers[3].ring = 0.56;
    world.addSparks(279, 152, '#ffb732', 22);
    world.addSparks(462, 165, '#43d9e8', 18);
    world.addPopup('3-BALL ECLIPSE!', 279, 342, '#ffe38c', 0.45);
    world.addPopup('+150,000 JACKPOT!', 425, 296, '#54e8ff', 0.72);
    world.setBanner('ECLIPSE MULTIBALL!', 3.6);
    return { screen: SCREEN_PLAY, best: 1142800 };
  }

  if (shotName === 'gameover') {
    // Cohesive high-score finale at 1,142,800 (strictly > 784,200 > 348,500)
    for (let i = 0; i < 620; i++) {
      if (world.state.gameOver) break;
      world.step(dt, autopilotControls(world));
    }
    world.state.cameraPreset = 'standard';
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
    world.state.popups = [];
    world.state.gameOver = true;
    world.state.balls = [];
    world.setBanner('NEW OBSERVATORY RECORD!', 4.0);
    return { screen: SCREEN_OVER, best: 1142800 };
  }

  // 'attract': Dramatic angled 3D Action-Cam sweeping across right/terrace flippers, spinning spinner, Orrery & Eclipse backglass!
  world.state.cameraPreset = 'actioncam';
  world.state.table.rollovers[0].lit = true;
  world.state.table.rollovers[2].lit = true;
  world.state.table.inlaneLanes[1].lit = true;
  world.state.table.inlaneLanes[2].lit = true;
  world.state.spinnerMult = 8;
  world.state.balls = [createBall(56, 210, -45, -560, false)];
  for (let i = 0; i < 16; i++) {
    world.step(dt, { leftFlipper: false, rightFlipper: true, plungerHold: false, nudgeDir: 0 });
  }
  world.state.score = 0;
  world.state.table.spinner.spinVel = 36;
  world.state.table.spinner.flash = 0.9;
  world.state.table.bumpers[0].flash = 0.65;
  world.state.table.bumpers[2].flash = 0.85;
  world.state.popups = [];
  world.addSparks(48, 238, '#ffe38c', 14);
  world.addPopup('SPINNER x8', 54, 218, '#ffe38c', 0.82);
  world.setBanner('SPINNER FRENZY x8', 3.5);
  return { screen: SCREEN_TITLE, best: 1142800 };
}
