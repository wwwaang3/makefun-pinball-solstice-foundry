// 480Hz sub-stepped pinball physics solver with angular flipper impulse, wireform Z-layering, and multiball collisions.

import { PHYSICS, TABLE } from './config.js';
import { sampleRampSpline } from './table.js';

function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) return { x: x1, y: y1, t: 0 };
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return { x: x1 + dx * t, y: y1 + dy * t, t };
}

function clampSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > PHYSICS.maxSpeed) {
    const scale = PHYSICS.maxSpeed / speed;
    ball.vx *= scale;
    ball.vy *= scale;
  }
}

export function createBall(x, y, vx = 0, vy = 0, inShooter = false) {
  return {
    x,
    y,
    vx,
    vy,
    r: TABLE.ballRadius,
    zLayer: 0,
    zHeight: 0,
    rampId: null,
    rampDist: 0,
    rampSpeed: 0,
    inShooter,
    lockedTimer: 0,
    trail: [],
    prevY: y,
  };
}

function resolveSegment(ball, x1, y1, x2, y2, restitution, kickSpeed = 0, fixedNormal = null) {
  const cp = closestPointOnSegment(ball.x, ball.y, x1, y1, x2, y2);
  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= ball.r || dist < 1e-6) return false;

  const nx = fixedNormal ? fixedNormal.nx : dx / dist;
  const ny = fixedNormal ? fixedNormal.ny : dy / dist;
  const pen = ball.r - dist;
  ball.x += nx * pen;
  ball.y += ny * pen;

  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    if (kickSpeed > 0) {
      ball.vx = ball.vx - vn * nx + nx * kickSpeed;
      ball.vy = ball.vy - vn * ny + ny * kickSpeed;
    } else {
      ball.vx -= (1 + restitution) * vn * nx;
      ball.vy -= (1 + restitution) * vn * ny;
    }
    clampSpeed(ball);
    return true;
  }
  return false;
}

function resolveCircle(ball, cx, cy, cr, restitution, kickSpeed = 0) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const minDist = ball.r + cr;
  const dist = Math.hypot(dx, dy);
  if (dist >= minDist || dist < 1e-6) return false;

  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = cx + nx * minDist;
  ball.y = cy + ny * minDist;

  const vn = ball.vx * nx + ball.vy * ny;
  if (kickSpeed > 0) {
    const tx = -ny;
    const ty = nx;
    const vt = (ball.vx * tx + ball.vy * ty) * 0.45;
    ball.vx = nx * kickSpeed + tx * vt;
    ball.vy = ny * kickSpeed + ty * vt;
    clampSpeed(ball);
    return true;
  }
  if (vn < 0) {
    ball.vx -= (1 + restitution) * vn * nx;
    ball.vy -= (1 + restitution) * vn * ny;
    clampSpeed(ball);
    return true;
  }
  return false;
}

function resolveFlipper(ball, flipper) {
  const tipX = flipper.px + Math.cos(flipper.angle) * flipper.length;
  const tipY = flipper.py + Math.sin(flipper.angle) * flipper.length;
  const cp = closestPointOnSegment(ball.x, ball.y, flipper.px, flipper.py, tipX, tipY);
  const localRadius = flipper.rBase + (flipper.rTip - flipper.rBase) * cp.t;
  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const minDist = ball.r + localRadius;
  const dist = Math.hypot(dx, dy);
  if (dist >= minDist || dist < 1e-6) return false;

  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = cp.x + nx * (minDist + 0.35);
  ball.y = cp.y + ny * (minDist + 0.35);

  const rx = cp.x - flipper.px;
  const ry = cp.y - flipper.py;
  // Angular velocity vector crossed with lever arm: (-omega * ry, omega * rx)
  const surfVx = -flipper.angVel * ry;
  const surfVy = flipper.angVel * rx;
  const relVx = ball.vx - surfVx;
  const relVy = ball.vy - surfVy;
  const relVn = relVx * nx + relVy * ny;

  if (relVn < 0) {
    const bounce = Math.abs(flipper.angVel) > 2 ? 0.58 : 0.26;
    ball.vx -= (1 + bounce) * relVn * nx;
    ball.vy -= (1 + bounce) * relVn * ny;
    if (Math.abs(flipper.angVel) > 4) {
      ball.vx += surfVx * 0.36;
      ball.vy += surfVy * 0.36;
    }
    clampSpeed(ball);
    return true;
  }
  return false;
}

function resolveBallToBall(a, b) {
  if (a.zLayer !== b.zLayer || a.lockedTimer > 0 || b.lockedTimer > 0) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.r + b.r;
  const dist = Math.hypot(dx, dy);
  if (dist >= minDist || dist < 1e-6) return;

  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = 0.5 * (minDist - dist);
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;

  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const impulse = -(1 + 0.88) * vn * 0.5;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
    clampSpeed(a);
    clampSpeed(b);
  }
}

export function stepPhysics(world, dt, controls, random) {
  const { table, balls, plunger, nudge } = world;
  const subDt = dt / PHYSICS.subSteps;
  const events = [];

  for (let sub = 0; sub < PHYSICS.subSteps; sub++) {
    // Update flippers each substep for crisp zero-tunneling hits
    for (const f of table.flippers) {
      const wantActive = !world.tilted && (f.side === 'left' ? controls.leftFlipper : controls.rightFlipper);
      f.pressed = wantActive;
      const target = wantActive ? f.activeAngle : f.restAngle;
      const diff = target - f.angle;
      const maxSpeed = wantActive ? PHYSICS.flipperSpeedUp : PHYSICS.flipperSpeedDown;
      const maxStep = maxSpeed * subDt;
      const prevAngle = f.angle;
      if (Math.abs(diff) <= maxStep) {
        f.angle = target;
      } else {
        f.angle += Math.sign(diff) * maxStep;
      }
      f.angVel = (f.angle - prevAngle) / subDt;
    }

    // Plunger pull & release spring mechanics
    if (controls.plungerHold) {
      plunger.pull = Math.min(1, plunger.pull + subDt * 1.15);
      plunger.wasHeld = true;
    } else if (plunger.wasHeld) {
      const power = plunger.pull;
      plunger.wasHeld = false;
      plunger.pull = 0;
      if (power > 0.08) {
        for (const ball of balls) {
          if (ball.inShooter && ball.y > TABLE.plungerRestY - 46) {
            const launchSpeed = PHYSICS.plungerLaunchBase + (PHYSICS.plungerLaunchMax - PHYSICS.plungerLaunchBase) * power;
            ball.vy = -launchSpeed * (0.97 + random.next() * 0.06);
            ball.vx = (random.next() - 0.5) * 14;
            events.push({ type: 'plunger', x: ball.x, y: ball.y, power });
          }
        }
      }
    }

    // Step each ball
    for (let bi = 0; bi < balls.length; bi++) {
      const ball = balls[bi];
      ball.prevY = ball.y;

      // Held in magnetic Eclipse Lock pocket
      if (ball.lockedTimer > 0) {
        ball.lockedTimer -= subDt;
        ball.vx = 0;
        ball.vy = 0;
        if (ball.lockedTimer <= 0) {
          ball.lockedTimer = 0;
          ball.vx = 135 + (random.next() - 0.5) * 40;
          ball.vy = 420;
          events.push({ type: 'lockRelease', x: ball.x, y: ball.y });
        }
        continue;
      }

      // Elevated wireform ramp traversal (Z-layer 1)
      if (ball.zLayer === 1) {
        const ramp = table.ramps.find((r) => r.id === ball.rampId);
        if (ramp) {
          const sample = sampleRampSpline(ramp, ball.rampDist);
          const gProj = PHYSICS.gravity * sample.ty * 0.72;
          ball.rampSpeed = Math.max(250, ball.rampSpeed + gProj * subDt);
          ball.rampDist += ball.rampSpeed * subDt;
          const nextSample = sampleRampSpline(ramp, ball.rampDist);
          ball.x = nextSample.x;
          ball.y = nextSample.y;
          ball.zHeight = nextSample.z;
          ball.vx = nextSample.tx * ball.rampSpeed;
          ball.vy = nextSample.ty * ball.rampSpeed;

          if (ball.rampDist >= ramp.total) {
            ball.zLayer = 0;
            ball.zHeight = 0;
            ball.rampId = null;
            ball.vx = ramp.exitVx;
            ball.vy = ramp.exitVy;
            events.push({ type: 'rampExit', rampId: ramp.id, x: ball.x, y: ball.y });
          }
        } else {
          ball.zLayer = 0;
          ball.zHeight = 0;
        }
        continue;
      }

      // Ground layer motion
      ball.vy += PHYSICS.gravity * subDt;
      ball.vx *= PHYSICS.airDrag;
      ball.vy *= PHYSICS.airDrag;
      clampSpeed(ball);
      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Update shooter lane membership
      if (ball.inShooter && ball.x < TABLE.shooterDividerX - ball.r * 0.8 && ball.y < 194) {
        ball.inShooter = false;
        events.push({ type: 'enteredPlay', x: ball.x, y: ball.y });
      }

      // Plunger floor support inside shooter lane
      if (ball.inShooter) {
        const plungerTop = TABLE.plungerRestY + plunger.pull * TABLE.plungerMaxPull;
        if (ball.y + ball.r > plungerTop) {
          ball.y = plungerTop - ball.r;
          if (ball.vy > 0) ball.vy = -ball.vy * 0.25;
        }
      }

      // One-way gate blocks re-entry from playfield into shooter lane
      if (!ball.inShooter && ball.vx > 0) {
        resolveSegment(
          ball,
          table.oneWayGate.x1,
          table.oneWayGate.y1,
          table.oneWayGate.x2,
          table.oneWayGate.y2,
          0.55,
          0,
          { nx: table.oneWayGate.nx, ny: table.oneWayGate.ny }
        );
      }

      // Static walls
      for (const w of table.walls) {
        resolveSegment(ball, w.x1, w.y1, w.x2, w.y2, PHYSICS.wallRestitution);
      }

      // Slingshot active kicker faces
      for (const s of table.slingshots) {
        const hit = resolveSegment(
          ball,
          s.x1,
          s.y1,
          s.x2,
          s.y2,
          0.5,
          world.tilted ? 0 : PHYSICS.slingshotKickSpeed,
          { nx: s.nx, ny: s.ny }
        );
        if (hit && !world.tilted) {
          s.flash = 1;
          events.push({ type: 'slingshot', id: s.id, x: ball.x, y: ball.y });
        }
      }

      // Posts
      for (const p of table.posts) {
        resolveCircle(ball, p.x, p.y, p.r, PHYSICS.postRestitution);
      }

      // Pop Bumpers
      for (const b of table.bumpers) {
        const hit = resolveCircle(
          ball,
          b.x,
          b.y,
          b.r,
          0.6,
          world.tilted ? 0 : PHYSICS.bumperKickSpeed
        );
        if (hit && !world.tilted) {
          b.flash = 1;
          b.ring = 1;
          events.push({ type: 'bumper', id: b.id, x: b.x, y: b.y });
        }
      }

      // S-O-L-A-R Drop Targets
      for (const dtTarget of table.dropTargets) {
        if (!dtTarget.up) continue;
        const hit = resolveSegment(ball, dtTarget.x1, dtTarget.y1, dtTarget.x2, dtTarget.y2, 0.72);
        if (hit && !world.tilted) {
          dtTarget.up = false;
          dtTarget.flash = 1;
          events.push({ type: 'dropTarget', id: dtTarget.id, letter: dtTarget.letter, x: (dtTarget.x1 + dtTarget.x2) * 0.5, y: (dtTarget.y1 + dtTarget.y2) * 0.5 });
        }
      }

      // Flippers
      for (const f of table.flippers) {
        resolveFlipper(ball, f);
      }

      // Sensor triggers (rollovers, spinner, kickback, eclipse lock, ramp entries)
      if (!world.tilted) {
        // S-U-N Rollovers
        for (const r of table.rollovers) {
          if (Math.hypot(ball.x - r.x, ball.y - r.y) < r.r + 3 && r.flash <= 0.1) {
            r.flash = 1;
            events.push({ type: 'rollover', id: r.id, x: r.x, y: r.y });
          }
        }

        // Inlane / Outlane Rollover Sensors
        for (const lane of table.inlaneLanes) {
          if (Math.hypot(ball.x - lane.x, ball.y - lane.y) < lane.r + 3 && lane.flash <= 0.1) {
            lane.flash = 1;
            events.push({ type: 'inlane', id: lane.id, kind: lane.kind, x: lane.x, y: lane.y });
          }
        }

        // Left Orbit Turbine Spinner
        if (
          ball.x >= table.spinner.x1 &&
          ball.x <= table.spinner.x2 &&
          ((ball.prevY >= table.spinner.y && ball.y < table.spinner.y) ||
            (ball.prevY <= table.spinner.y && ball.y > table.spinner.y))
        ) {
          const speedMag = Math.hypot(ball.vx, ball.vy);
          if (speedMag > 150) {
            table.spinner.spinVel = Math.max(table.spinner.spinVel, Math.min(58, speedMag * 0.068));
            table.spinner.flash = 1;
            events.push({ type: 'spinnerHit', x: (table.spinner.x1 + table.spinner.x2) * 0.5, y: table.spinner.y });
          }
        }

        // Crucible Kickback outlane shield
        if (
          table.kickback.lit &&
          ball.x >= table.kickback.x1 &&
          ball.x <= table.kickback.x2 &&
          ball.y >= table.kickback.y - 8 &&
          ball.y <= table.kickback.y + 12 &&
          ball.vy > 0
        ) {
          ball.vy = -PHYSICS.kickbackSpeed;
          ball.vx = 48 + (random.next() - 0.5) * 28;
          table.kickback.lit = false;
          table.kickback.flash = 1;
          events.push({ type: 'kickback', x: ball.x, y: ball.y });
        }

        // Magnetic Eclipse Lock pocket
        if (table.lockPocket.captureCooldown <= 0) {
          const distLock = Math.hypot(ball.x - table.lockPocket.x, ball.y - table.lockPocket.y);
          const speed = Math.hypot(ball.vx, ball.vy);
          if (distLock < table.lockPocket.r && speed < 640) {
            ball.x = table.lockPocket.x;
            ball.y = table.lockPocket.y;
            ball.vx = 0;
            ball.vy = 0;
            ball.lockedTimer = 0.65;
            table.lockPocket.captureCooldown = 1.6;
            table.lockPocket.flash = 1;
            events.push({ type: 'eclipseLock', x: ball.x, y: ball.y });
          }
        }

        // Wireform Ramp Entries (upward shot into ramp gate)
        for (const ramp of table.ramps) {
          const dRamp = Math.hypot(ball.x - ramp.entryX, ball.y - ramp.entryY);
          if (dRamp < ramp.entryRadius && ball.vy < -240) {
            const enterSpeed = Math.max(460, Math.hypot(ball.vx, ball.vy) * 0.92);
            ball.zLayer = 1;
            ball.rampId = ramp.id;
            ball.rampDist = 0;
            ball.rampSpeed = enterSpeed;
            ramp.flash = 1;
            events.push({ type: 'rampEnter', rampId: ramp.id, name: ramp.name, x: ramp.entryX, y: ramp.entryY });
            break;
          }
        }
      }
    }

    // Ball-to-ball collisions during multiball
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        resolveBallToBall(balls[i], balls[j]);
      }
    }
  }

  // Decay visual flashes, spinner momentum, nudge tilt meter, and ball trails once per 60Hz tick
  if (table.lockPocket.captureCooldown > 0) table.lockPocket.captureCooldown = Math.max(0, table.lockPocket.captureCooldown - dt);
  if (table.lockPocket.flash > 0) table.lockPocket.flash = Math.max(0, table.lockPocket.flash - dt * 1.8);
  if (table.kickback.flash > 0) table.kickback.flash = Math.max(0, table.kickback.flash - dt * 2.2);
  if (table.spinner.flash > 0) table.spinner.flash = Math.max(0, table.spinner.flash - dt * 2.5);
  for (const b of table.bumpers) {
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3.8);
    if (b.ring > 0) b.ring = Math.max(0, b.ring - dt * 2.4);
  }
  for (const s of table.slingshots) if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 4.5);
  for (const r of table.rollovers) if (r.flash > 0) r.flash = Math.max(0, r.flash - dt * 2.4);
  for (const lane of table.inlaneLanes) if (lane.flash > 0) lane.flash = Math.max(0, lane.flash - dt * 2.2);
  for (const dtTarget of table.dropTargets) if (dtTarget.flash > 0) dtTarget.flash = Math.max(0, dtTarget.flash - dt * 2.5);
  for (const ramp of table.ramps) if (ramp.flash > 0) ramp.flash = Math.max(0, ramp.flash - dt * 1.6);

  if (table.spinner.spinVel > 0.1) {
    table.spinner.angle += table.spinner.spinVel * dt;
    table.spinner.lastRevAccum += table.spinner.spinVel * dt;
    while (table.spinner.lastRevAccum >= Math.PI) {
      table.spinner.lastRevAccum -= Math.PI;
      events.push({ type: 'spinnerTick', x: (table.spinner.x1 + table.spinner.x2) * 0.5, y: table.spinner.y });
    }
    table.spinner.spinVel *= Math.pow(0.28, dt);
  } else {
    table.spinner.spinVel = 0;
  }

  nudge.meter = Math.max(0, nudge.meter - PHYSICS.tiltDecayPerSec * dt);
  if (nudge.shakeX !== 0 || nudge.shakeY !== 0) {
    nudge.shakeX *= 0.78;
    nudge.shakeY *= 0.78;
    if (Math.abs(nudge.shakeX) < 0.2) nudge.shakeX = 0;
    if (Math.abs(nudge.shakeY) < 0.2) nudge.shakeY = 0;
  }

  for (const ball of balls) {
    ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.zHeight });
    if (ball.trail.length > 14) ball.trail.pop();
  }

  return events;
}

export function applyNudge(world, dirX, random) {
  if (world.tilted) return false;
  world.nudge.meter += 1.05;
  world.nudge.shakeX = dirX * 7;
  world.nudge.shakeY = -5;
  for (const ball of world.balls) {
    if (!ball.inShooter && ball.zLayer === 0 && ball.lockedTimer <= 0) {
      ball.vx += dirX * PHYSICS.nudgeImpulseX + (random.next() - 0.5) * 35;
      ball.vy += PHYSICS.nudgeImpulseY;
      clampSpeed(ball);
    }
  }
  if (world.nudge.meter >= PHYSICS.tiltThreshold) {
    world.tilted = true;
    return true;
  }
  return false;
}
