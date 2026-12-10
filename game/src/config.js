// Configuration, 3D cabinet coordinate mapping, palette, physics tuning, and scoring constants.

export const STAGE = {
  width: 1280,
  height: 800,
};

export const TABLE = {
  width: 552,
  height: 756,
  playWidth: 508,
  leftWallX: 14,
  shooterDividerX: 508,
  rightWallX: 546,
  shooterCenterX: 527,
  archCenterX: 280,
  archCenterY: 192,
  archRx: 266,
  archRy: 180,
  ballRadius: 11,
  drainY: 742,
  plungerRestY: 694,
  plungerMaxPull: 58,
};

// 2D physics pixels -> 3D world units (1 unit = 55.2 px; table spans X[-5..+5], Z[-6.85..+6.85]).
export const WORLD3D = {
  pxPerUnit: 55.2,
  width: 552 / 55.2,
  depth: 756 / 55.2,
  centerX: 276,
  centerY: 378,
  ballRadius: 11 / 55.2,
  rampMaxLift: 1.15,
};

export function toWorldX(tableX) {
  return (tableX - WORLD3D.centerX) / WORLD3D.pxPerUnit;
}

export function toWorldZ(tableY) {
  return (tableY - WORLD3D.centerY) / WORLD3D.pxPerUnit;
}

export function toWorldLen(px) {
  return px / WORLD3D.pxPerUnit;
}

export const PHYSICS = {
  step: 1 / 60,
  subSteps: 8,
  gravity: 860,
  maxSpeed: 1520,
  airDrag: 0.9992,
  wallRestitution: 0.56,
  postRestitution: 0.72,
  bumperKickSpeed: 640,
  slingshotKickSpeed: 670,
  kickbackSpeed: 1120,
  flipperSpeedUp: 24.5,
  flipperSpeedDown: 16.0,
  flipperRestitution: 0.42,
  plungerLaunchBase: 980,
  plungerLaunchMax: 1520,
  nudgeImpulseX: 195,
  nudgeImpulseY: -120,
  tiltThreshold: 3.0,
  tiltDecayPerSec: 0.48,
};

export const SCORING = {
  bumperBase: 1500,
  slingshot: 750,
  rollover: 2000,
  rolloverComplete: 15000,
  spinnerBase: 1200,
  dropTarget: 5000,
  dropBankComplete: 25000,
  rampBase: 25000,
  comboIncrement: 10000,
  skillShot: 20000,
  eclipseLock: 18000,
  multiballStart: 35000,
  jackpot: 50000,
  superJackpot: 125000,
  meltdownJackpot: 150000,
  ballEndBaseBonus: 2500,
  maxMultiplier: 8,
  ballsPerGame: 3,
  comboWindowSec: 8.5,
  skillShotWindowSec: 6.0,
  ballSaveSec: 12.0,
  multiballSaveSec: 16.0,
};

export const PALETTE = {
  walnutDark: 0x26170e,
  walnutMid: 0x452817,
  brassDark: 0x735223,
  brassMid: 0xc29140,
  brassBright: 0xf4cf7c,
  copperMid: 0xd0713f,
  copperBright: 0xffb380,
  amberGlow: 0xffb732,
  cyanGlow: 0x43d9e8,
  emeraldGlow: 0x4be88d,
  ivory: 0xf6ebd6,
};

export const STORAGE_KEY = 'solstice_foundry_pinball_best_v2';
