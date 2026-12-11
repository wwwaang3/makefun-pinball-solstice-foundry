// Arcade pinball progression: Skill Shot, Combos, S-O-L-A-R Drop Bank, Eclipse Multiball, Solstice Meltdown, Ball Save, and Bonus.

import { SCORING, TABLE } from './config.js';
import { createBall, stepPhysics, applyNudge } from './physics.js';
import { createTable, resetTableForNewGame } from './table.js';

export function createWorld(random, audio = null) {
  const table = createTable();
  const world = {
    table,
    balls: [],
    plunger: { pull: 0, wasHeld: false },
    nudge: { meter: 0, shakeX: 0, shakeY: 0 },
    score: 0,
    ballNumber: 1,
    multiplier: 1,
    comboCount: 0,
    comboTimer: 0,
    solarLocks: 0,
    lockLit: true,
    multiballActive: false,
    jackpotValue: SCORING.jackpot,
    meltdownActive: false,
    meltdownTimer: 0,
    meltdownRampsHit: { left: false, right: false },
    skillShotTimer: 0,
    ballSaveTimer: 0,
    dropResetTimer: 0,
    bumperHits: 0,
    rampShots: 0,
    maxCombo: 0,
    multiballsStarted: 0,
    solarBanksCleared: 0,
    spinnerMult: 1,
    spinnerTimer: 0,
    cameraPreset: 'standard',
    tilted: false,
    gameOver: false,
    elapsed: 0,
    lastCallout: 'PULL PLUNGER TO LAUNCH',
    calloutTimer: 4,
    banner: '',
    bannerTimer: 0,
    popups: [],
    sparks: [],
    stats: { lastBonusAwarded: 0 },
  };

  function addPopup(text, x, y, color = '#ffe38c', z = 0.38) {
    world.popups.push({ text, x, y, z, color, life: 1.25, maxLife: 1.25 });
    if (world.popups.length > 10) world.popups.shift();
  }

  function addSparks(x, y, color = '#ffb732', count = 10) {
    for (let i = 0; i < count; i++) {
      const a = random.next() * Math.PI * 2;
      const spd = 70 + random.next() * 220;
      world.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        life: 0.42 + random.next() * 0.25,
        maxLife: 0.65,
      });
    }
    if (world.sparks.length > 90) world.sparks.splice(0, world.sparks.length - 90);
  }

  function setBanner(text, duration = 2.6) {
    world.banner = text;
    world.bannerTimer = duration;
    world.lastCallout = text;
    world.calloutTimer = 4.5;
  }

  function award(points, x = 279, y = 320, color = '#ffe38c', z = 0.42) {
    const modeScale = world.meltdownActive ? 2 : 1;
    const total = Math.round(points * world.multiplier * modeScale);
    world.score += total;
    addPopup(`+${total.toLocaleString('en-US')}`, x, y, color, z);
    return total;
  }

  function spawnShooterBall() {
    world.balls.push(createBall(TABLE.shooterCenterX, TABLE.plungerRestY - TABLE.ballRadius, 0, 0, true));
  }

  function spawnMultiballTrio() {
    world.multiballActive = true;
    world.multiballsStarted += 1;
    world.ballSaveTimer = Math.max(world.ballSaveTimer, SCORING.multiballSaveSec);
    setBanner('ECLIPSE MULTIBALL! JACKPOTS LIT', 3.4);
    if (audio) audio.multiball();

    while (world.balls.length < 3) {
      const offset = world.balls.length;
      const launchVx = offset === 1 ? -190 : 185;
      const launchVy = offset === 1 ? -540 : -610;
      const bx = offset === 1 ? 186 : 338;
      const by = offset === 1 ? 334 : 310;
      world.balls.push(createBall(bx, by, launchVx, launchVy, false));
      addSparks(bx, by, '#43d9e8', 16);
    }
  }

  function checkMeltdownTrigger() {
    if (
      world.multiballActive &&
      !world.meltdownActive &&
      world.meltdownRampsHit.left &&
      world.meltdownRampsHit.right
    ) {
      world.meltdownActive = true;
      world.meltdownTimer = 25;
      setBanner('SOLSTICE MELTDOWN! 2X ALL SCORING', 4.0);
      if (audio) audio.jackpot();
    }
  }

  function rotateRollovers(dir) {
    const r = world.table.rollovers;
    if (dir < 0) {
      const first = r[0].lit;
      r[0].lit = r[1].lit;
      r[1].lit = r[2].lit;
      r[2].lit = first;
    } else {
      const last = r[2].lit;
      r[2].lit = r[1].lit;
      r[1].lit = r[0].lit;
      r[0].lit = last;
    }
  }

  function startNewBall() {
    world.balls = [];
    world.tilted = false;
    world.nudge.meter = 0;
    world.comboCount = 0;
    world.comboTimer = 0;
    world.spinnerMult = 1;
    world.spinnerTimer = 0;
    world.skillShotTimer = 0;
    world.ballSaveTimer = 0;
    world.multiballActive = false;
    world.meltdownActive = false;
    world.meltdownRampsHit.left = false;
    world.meltdownRampsHit.right = false;
    spawnShooterBall();
    setBanner(`BALL ${world.ballNumber} — PULL PLUNGER`, 2.4);
  }

  function reset() {
    resetTableForNewGame(world.table);
    world.score = 0;
    world.ballNumber = 1;
    world.multiplier = 1;
    world.solarLocks = 0;
    world.lockLit = true;
    world.jackpotValue = SCORING.jackpot;
    world.bumperHits = 0;
    world.rampShots = 0;
    world.maxCombo = 0;
    world.multiballsStarted = 0;
    world.solarBanksCleared = 0;
    world.dropResetTimer = 0;
    world.gameOver = false;
    world.elapsed = 0;
    world.popups = [];
    world.sparks = [];
    world.stats.lastBonusAwarded = 0;
    startNewBall();
  }

  function handleEvents(events) {
    for (const ev of events) {
      if (ev.type === 'plunger') {
        if (audio) audio.plungerLaunch();
        addSparks(ev.x, ev.y + 8, '#ffb732', 12);
      } else if (ev.type === 'enteredPlay') {
        world.skillShotTimer = SCORING.skillShotWindowSec;
        world.ballSaveTimer = Math.max(world.ballSaveTimer, SCORING.ballSaveSec);
        setBanner('SKILL SHOT LIT — HIT S-U-N OR RAMP!', 2.8);
      } else if (ev.type === 'bumper') {
        world.bumperHits += 1;
        if (audio) audio.bumper(world.bumperHits);
        award(SCORING.bumperBase, ev.x, ev.y - 16, '#ffb732');
        addSparks(ev.x, ev.y, '#ffb732', 9);
      } else if (ev.type === 'slingshot') {
        if (audio) audio.slingshot();
        award(SCORING.slingshot, ev.x, ev.y - 14, '#f5a673');
        addSparks(ev.x, ev.y, '#f5a673', 7);
      } else if (ev.type === 'spinnerHit') {
        world.spinnerMult = Math.min(8, world.spinnerMult + 1);
        world.spinnerTimer = 6.0;
        addSparks(ev.x, ev.y, '#ffe38c', 10);
        if (world.spinnerMult >= 3) {
          setBanner(`SPINNER FRENZY x${world.spinnerMult}!`, 2.2);
          addPopup(`SPINNER x${world.spinnerMult}`, ev.x, ev.y - 16, '#ffe38c', 0.65);
        }
      } else if (ev.type === 'spinnerTick') {
        if (audio) audio.spinner();
        const pts = SCORING.spinnerBase * world.spinnerMult * (world.multiballActive ? 2 : 1);
        world.score += Math.round(pts * world.multiplier);
      } else if (ev.type === 'inlane') {
        const lane = world.table.inlaneLanes[ev.id];
        if (lane) lane.lit = true;
        award(lane?.kind === 'in' ? 3500 : 1500, ev.x, ev.y - 14, '#7cf2ff', 0.35);
        if (world.table.inlaneLanes[1].lit && world.table.inlaneLanes[2].lit) {
          world.table.inlaneLanes[1].lit = false;
          world.table.inlaneLanes[2].lit = false;
          world.table.kickback.lit = true;
          award(10000, 261, 560, '#4be88d', 0.45);
          setBanner('INLANES COMPLETE — KICKBACK LIT!', 2.2);
        }
      } else if (ev.type === 'rollover') {
        const lane = world.table.rollovers[ev.id];
        if (lane) lane.lit = true;
        if (world.skillShotTimer > 0) {
          world.skillShotTimer = 0;
          award(SCORING.skillShot, ev.x, ev.y + 20, '#4be88d');
          setBanner('SOLAR SKILL SHOT! +20,000', 2.4);
          if (audio) audio.lock();
        } else {
          award(SCORING.rollover, ev.x, ev.y + 18, '#a6f4fc');
        }
        if (world.table.rollovers.every((r) => r.lit)) {
          for (const r of world.table.rollovers) r.lit = false;
          world.multiplier = Math.min(SCORING.maxMultiplier, world.multiplier + 1);
          award(SCORING.rolloverComplete, 279, 98, '#4be88d');
          setBanner(`S-U-N LANES COMPLETE! BONUS ${world.multiplier}X`, 2.6);
          if (audio) audio.lock();
        }
      } else if (ev.type === 'dropTarget') {
        const remaining = world.table.dropTargets.filter((t) => t.up).length;
        if (audio) audio.dropTarget(remaining);
        award(SCORING.dropTarget, ev.x, ev.y, '#ffe38c');
        addSparks(ev.x, ev.y, '#ffe38c', 8);
        if (remaining === 0) {
          world.dropResetTimer = 0.65;
          world.solarBanksCleared += 1;
          world.multiplier = Math.min(SCORING.maxMultiplier, world.multiplier + 1);
          world.table.kickback.lit = true;
          world.lockLit = true;
          award(SCORING.dropBankComplete, 100, 404, '#4be88d');
          setBanner(`S-O-L-A-R CLEARED! ${world.multiplier}X & KICKBACK LIT`, 3.0);
          if (audio) audio.lock();
        }
      } else if (ev.type === 'kickback') {
        if (audio) audio.kickback();
        award(8000, ev.x, ev.y - 20, '#4be88d');
        addSparks(ev.x, ev.y, '#4be88d', 16);
        setBanner('CRUCIBLE KICKBACK SAVE!', 2.2);
      } else if (ev.type === 'rampEnter') {
        world.rampShots += 1;
        if (audio) audio.rampEnter();
        world.comboCount += 1;
        world.comboTimer = SCORING.comboWindowSec;
        world.maxCombo = Math.max(world.maxCombo, world.comboCount);
        const comboBonus = (world.comboCount - 1) * SCORING.comboIncrement;

        if (world.skillShotTimer > 0) {
          world.skillShotTimer = 0;
          award(SCORING.skillShot, ev.x, ev.y - 10, '#4be88d');
        }

        if (world.multiballActive) {
          world.meltdownRampsHit[ev.rampId] = true;
          const jVal = world.meltdownActive ? SCORING.meltdownJackpot : world.jackpotValue;
          award(jVal + comboBonus, ev.x, ev.y - 16, '#ffe38c');
          setBanner(`${ev.name} JACKPOT! (${world.comboCount}X COMBO)`, 2.8);
          if (audio) audio.jackpot();
          world.jackpotValue = Math.min(200000, world.jackpotValue + 15000);
          checkMeltdownTrigger();
        } else {
          award(SCORING.rampBase + comboBonus, ev.x, ev.y - 16, '#43d9e8');
          const comboMsg = world.comboCount > 1 ? ` — ${world.comboCount}X COMBO!` : '';
          setBanner(`${ev.name}${comboMsg}`, 2.5);
          world.lockLit = true;
        }
        addSparks(ev.x, ev.y, '#43d9e8', 14);
      } else if (ev.type === 'rampExit') {
        if (audio) audio.rampExit();
      } else if (ev.type === 'eclipseLock') {
        addSparks(ev.x, ev.y, '#43d9e8', 18);
        if (world.multiballActive) {
          award(SCORING.superJackpot, ev.x, ev.y - 18, '#4be88d');
          setBanner('ECLIPSE SUPER JACKPOT!', 3.2);
          if (audio) audio.jackpot();
        } else if (world.lockLit) {
          world.solarLocks += 1;
          award(SCORING.eclipseLock, ev.x, ev.y - 18, '#43d9e8');
          if (world.solarLocks >= 3) {
            world.solarLocks = 0;
            award(SCORING.multiballStart, ev.x, ev.y - 36, '#ffe38c');
            spawnMultiballTrio();
          } else {
            world.lockLit = false;
            setBanner(`SOLAR LOCK ${world.solarLocks}/3 ENGAGED!`, 2.6);
            if (audio) audio.lock();
          }
        } else {
          award(7500, ev.x, ev.y - 16, '#a6f4fc');
          setBanner('ECLIPSE SCOOP +7,500 (HIT RAMP TO LIGHT LOCK)', 2.2);
          if (audio) audio.lock();
        }
      }
    }
  }

  let prevLeft = false;
  let prevRight = false;

  function step(dt, controls) {
    if (world.gameOver) return;
    world.elapsed += dt;

    if (controls.leftFlipper && !prevLeft) {
      if (audio && !world.tilted) audio.flipperUp();
      rotateRollovers(-1);
    } else if (!controls.leftFlipper && prevLeft && audio && !world.tilted) {
      audio.flipperDown();
    }
    if (controls.rightFlipper && !prevRight) {
      if (audio && !world.tilted) audio.flipperUp();
      rotateRollovers(1);
    } else if (!controls.rightFlipper && prevRight && audio && !world.tilted) {
      audio.flipperDown();
    }
    prevLeft = controls.leftFlipper;
    prevRight = controls.rightFlipper;

    if (controls.nudgeDir !== 0) {
      const triggeredTilt = applyNudge(world, controls.nudgeDir, random);
      if (triggeredTilt) {
        setBanner('TILT! FLIPPERS LOCKED', 3.5);
        if (audio) audio.tilt();
      } else {
        setBanner('WARNING: TABLE NUDGED!', 1.2);
      }
    }

    const events = stepPhysics(world, dt, controls, random);
    handleEvents(events);

    // Update timers
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) {
        world.comboTimer = 0;
        world.comboCount = 0;
      }
    }
    if (world.spinnerTimer > 0) {
      world.spinnerTimer -= dt;
      if (world.spinnerTimer <= 0) {
        world.spinnerTimer = 0;
        world.spinnerMult = 1;
      }
    }
    if (world.skillShotTimer > 0) world.skillShotTimer = Math.max(0, world.skillShotTimer - dt);
    if (world.ballSaveTimer > 0) world.ballSaveTimer = Math.max(0, world.ballSaveTimer - dt);
    if (world.bannerTimer > 0) world.bannerTimer = Math.max(0, world.bannerTimer - dt);
    if (world.calloutTimer > 0) world.calloutTimer = Math.max(0, world.calloutTimer - dt);
    if (world.meltdownActive) {
      world.meltdownTimer -= dt;
      if (world.meltdownTimer <= 0) {
        world.meltdownActive = false;
        world.meltdownRampsHit.left = false;
        world.meltdownRampsHit.right = false;
      }
    }
    if (world.dropResetTimer > 0) {
      world.dropResetTimer -= dt;
      if (world.dropResetTimer <= 0) {
        for (const t of world.table.dropTargets) t.up = true;
      }
    }

    // Update particles & popups
    for (let i = world.popups.length - 1; i >= 0; i--) {
      const p = world.popups[i];
      p.life -= dt;
      p.y -= 26 * dt;
      if (p.life <= 0) world.popups.splice(i, 1);
    }
    for (let i = world.sparks.length - 1; i >= 0; i--) {
      const s = world.sparks[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 260 * dt;
      if (s.life <= 0) world.sparks.splice(i, 1);
    }

    // Drain check
    for (let i = world.balls.length - 1; i >= 0; i--) {
      const b = world.balls[i];
      if (!b.inShooter && b.zLayer === 0 && b.y > TABLE.drainY) {
        world.balls.splice(i, 1);
        if (world.balls.length === 1 && world.multiballActive) {
          world.multiballActive = false;
          world.meltdownActive = false;
        }
        if (world.balls.length === 0) {
          if (world.ballSaveTimer > 0 && !world.tilted) {
            world.ballSaveTimer = 0;
            spawnShooterBall();
            world.balls[0].vy = -1320;
            setBanner('SOLAR SHIELD! BALL SAVED!', 2.8);
            if (audio) audio.kickback();
          } else {
            if (audio) audio.drain();
            const endBonus = world.tilted
              ? 0
              : (SCORING.ballEndBaseBonus + world.rampShots * 1500) * world.multiplier;
            world.score += endBonus;
            world.stats.lastBonusAwarded = endBonus;
            if (world.ballNumber >= SCORING.ballsPerGame) {
              world.gameOver = true;
              setBanner(`GAME OVER — FINAL ${world.score.toLocaleString('en-US')}`, 6.0);
            } else {
              world.ballNumber += 1;
              world.multiplier = 1;
              world.table.kickback.lit = true;
              startNewBall();
            }
          }
        }
      }
    }
  }

  reset();
  return {
    state: world,
    reset,
    step,
    spawnMultiballTrio,
    setBanner,
    addPopup,
    addSparks,
  };
}
