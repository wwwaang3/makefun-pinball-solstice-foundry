// Solstice Foundry pinball table layout: walls, posts, bumpers, ramps, targets, lanes, and flippers.

import { TABLE } from './config.js';

function buildTopArchSegments() {
  const segments = [];
  const steps = 28;
  for (let i = 0; i < steps; i++) {
    const a0 = Math.PI + (Math.PI * i) / steps;
    const a1 = Math.PI + (Math.PI * (i + 1)) / steps;
    segments.push({
      x1: TABLE.archCenterX + TABLE.archRx * Math.cos(a0),
      y1: TABLE.archCenterY + TABLE.archRy * Math.sin(a0),
      x2: TABLE.archCenterX + TABLE.archRx * Math.cos(a1),
      y2: TABLE.archCenterY + TABLE.archRy * Math.sin(a1),
      kind: 'wall',
    });
  }
  return segments;
}

function buildDropTargets() {
  const xStart = 76;
  const yStart = 350;
  const xEnd = 124;
  const yEnd = 464;
  const dx = xEnd - xStart;
  const dy = yEnd - yStart;
  const letters = ['S', 'O', 'L', 'A', 'R'];
  return letters.map((letter, idx) => {
    const t0 = idx / letters.length + 0.015;
    const t1 = (idx + 1) / letters.length - 0.015;
    return {
      id: idx,
      letter,
      x1: xStart + dx * t0,
      y1: yStart + dy * t0,
      x2: xStart + dx * t1,
      y2: yStart + dy * t1,
      up: true,
      flash: 0,
    };
  });
}

function catmullRom1D(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function subdivideSpline(anchors, segsPerSpan = 6) {
  const pts = [];
  for (let i = 0; i < anchors.length - 1; i++) {
    const p0 = anchors[Math.max(0, i - 1)];
    const p1 = anchors[i];
    const p2 = anchors[i + 1];
    const p3 = anchors[Math.min(anchors.length - 1, i + 2)];
    const count = i === anchors.length - 2 ? segsPerSpan + 1 : segsPerSpan;
    for (let s = 0; s < count; s++) {
      const t = s / segsPerSpan;
      pts.push({
        x: catmullRom1D(p0.x, p1.x, p2.x, p3.x, t),
        y: catmullRom1D(p0.y, p1.y, p2.y, p3.y, t),
        z: Math.max(0.04, Math.min(1.0, catmullRom1D(p0.z, p1.z, p2.z, p3.z, t))),
      });
    }
  }
  return pts;
}

function computeSplineLengths(points) {
  let total = 0;
  const cumulative = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    total += Math.hypot(dx, dy);
    cumulative.push(total);
  }
  return { total, cumulative };
}

export function sampleRampSpline(ramp, dist) {
  const { points, cumulative, total } = ramp;
  const clamped = Math.max(0, Math.min(total, dist));
  for (let i = 1; i < points.length; i++) {
    if (clamped <= cumulative[i] || i === points.length - 1) {
      const segLen = Math.max(1e-6, cumulative[i] - cumulative[i - 1]);
      const localT = (clamped - cumulative[i - 1]) / segLen;
      const a = points[i - 1];
      const b = points[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return {
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
        z: a.z + (b.z - a.z) * localT,
        tx: (b.x - a.x) / len,
        ty: (b.y - a.y) / len,
      };
    }
  }
  const last = points[points.length - 1];
  return { x: last.x, y: last.y, z: last.z, tx: 0, ty: 1 };
}

export function createTable() {
  const walls = [
    ...buildTopArchSegments(),
    // Left playfield boundary & drain apron
    { x1: 14, y1: 192, x2: 14, y2: 546, kind: 'wall' },
    { x1: 14, y1: 546, x2: 26, y2: 622, kind: 'wall' },
    { x1: 26, y1: 622, x2: 184, y2: 710, kind: 'wall' },
    { x1: 184, y1: 710, x2: 184, y2: 756, kind: 'wall' },
    // Right shooter outer wall & inner divider
    { x1: 546, y1: 192, x2: 546, y2: 742, kind: 'wall' },
    { x1: 508, y1: 194, x2: 508, y2: 742, kind: 'wall' },
    { x1: 508, y1: 740, x2: 546, y2: 740, kind: 'wall' },
    // Right playfield apron slope
    { x1: 508, y1: 546, x2: 496, y2: 622, kind: 'wall' },
    { x1: 496, y1: 622, x2: 338, y2: 710, kind: 'wall' },
    { x1: 338, y1: 710, x2: 338, y2: 756, kind: 'wall' },
    // Top S-U-N rollover dividers
    { x1: 204, y1: 56, x2: 204, y2: 102, kind: 'guide' },
    { x1: 254, y1: 56, x2: 254, y2: 102, kind: 'guide' },
    { x1: 304, y1: 56, x2: 304, y2: 102, kind: 'guide' },
    { x1: 354, y1: 56, x2: 354, y2: 102, kind: 'guide' },
    // Drop target backing wall
    { x1: 66, y1: 352, x2: 115, y2: 467, kind: 'guide' },
    // Upper-right terrace flipper feed guide
    { x1: 508, y1: 284, x2: 496, y2: 332, kind: 'guide' },
    { x1: 496, y1: 332, x2: 470, y2: 364, kind: 'guide' },
    // Left inlane / outlane divider
    { x1: 52, y1: 512, x2: 52, y2: 588, kind: 'guide' },
    { x1: 52, y1: 588, x2: 168, y2: 650, kind: 'guide' },
    // Right inlane / outlane divider
    { x1: 470, y1: 512, x2: 470, y2: 588, kind: 'guide' },
    { x1: 470, y1: 588, x2: 354, y2: 650, kind: 'guide' },
    // Left slingshot passive back & base
    { x1: 90, y1: 508, x2: 90, y2: 574, kind: 'guide' },
    { x1: 90, y1: 574, x2: 152, y2: 606, kind: 'guide' },
    // Right slingshot passive back & base
    { x1: 432, y1: 508, x2: 432, y2: 574, kind: 'guide' },
    { x1: 432, y1: 574, x2: 370, y2: 606, kind: 'guide' },
  ];

  // One-way gate allows ball out of shooter lane (vx < 0) and blocks re-entry (vx > 0).
  const oneWayGate = {
    x1: 482,
    y1: 114,
    x2: 508,
    y2: 194,
    nx: -0.952,
    ny: 0.306,
  };

  const slingshots = [
    { id: 'left', x1: 90, y1: 508, x2: 152, y2: 606, nx: 0.844, ny: -0.537, flash: 0 },
    { id: 'right', x1: 432, y1: 508, x2: 370, y2: 606, nx: -0.844, ny: -0.537, flash: 0 },
  ];

  const posts = [
    { x: 204, y: 56, r: 4 },
    { x: 254, y: 56, r: 4 },
    { x: 304, y: 56, r: 4 },
    { x: 354, y: 56, r: 4 },
    { x: 508, y: 194, r: 5 },
    { x: 84, y: 276, r: 6 },
    { x: 136, y: 258, r: 6 },
    { x: 392, y: 248, r: 6 },
    { x: 444, y: 268, r: 6 },
    { x: 52, y: 512, r: 5 },
    { x: 470, y: 512, r: 5 },
    { x: 90, y: 508, r: 5 },
    { x: 90, y: 574, r: 5 },
    { x: 152, y: 606, r: 5 },
    { x: 432, y: 508, r: 5 },
    { x: 432, y: 574, r: 5 },
    { x: 370, y: 606, r: 5 },
  ];

  const bumpers = [
    { id: 0, label: 'ZENITH', x: 279, y: 152, r: 21, color: 'amber', flash: 0, ring: 0 },
    { id: 1, label: 'DAWN', x: 218, y: 210, r: 21, color: 'cyan', flash: 0, ring: 0 },
    { id: 2, label: 'DUSK', x: 340, y: 210, r: 21, color: 'cyan', flash: 0, ring: 0 },
    { id: 3, label: 'CORE', x: 279, y: 268, r: 23, color: 'amber', flash: 0, ring: 0 },
  ];

  const rollovers = [
    { id: 0, letter: 'S', x: 229, y: 78, r: 13, lit: false, flash: 0 },
    { id: 1, letter: 'U', x: 279, y: 78, r: 13, lit: false, flash: 0 },
    { id: 2, letter: 'N', x: 329, y: 78, r: 13, lit: false, flash: 0 },
  ];

  const inlaneLanes = [
    { id: 0, kind: 'out', x: 33, y: 548, r: 12, lit: false, flash: 0 },
    { id: 1, kind: 'in', x: 71, y: 548, r: 12, lit: false, flash: 0 },
    { id: 2, kind: 'in', x: 451, y: 548, r: 12, lit: false, flash: 0 },
    { id: 3, kind: 'out', x: 489, y: 548, r: 12, lit: false, flash: 0 },
  ];

  const spinner = {
    x1: 16,
    x2: 78,
    y: 238,
    angle: 0,
    spinVel: 0,
    lastRevAccum: 0,
    flash: 0,
  };

  const lockPocket = {
    x: 186,
    y: 334,
    r: 15,
    captureCooldown: 0,
    flash: 0,
  };

  const kickback = {
    x1: 14,
    x2: 52,
    y: 598,
    lit: true,
    flash: 0,
  };

  const ramps = [
    (() => {
      const points = subdivideSpline([
        { x: 110, y: 267, z: 0.05 },
        { x: 90, y: 192, z: 0.65 },
        { x: 56, y: 120, z: 1.0 },
        { x: 30, y: 162, z: 1.0 },
        { x: 28, y: 312, z: 0.92 },
        { x: 34, y: 446, z: 0.62 },
        { x: 68, y: 526, z: 0.08 },
      ]);
      const { total, cumulative } = computeSplineLengths(points);
      return {
        id: 'left',
        name: 'ASTROLABE RAMP',
        entryX: 110,
        entryY: 267,
        entryRadius: 24,
        exitVx: 42,
        exitVy: 270,
        points,
        cumulative,
        total,
        flash: 0,
      };
    })(),
    (() => {
      const points = subdivideSpline([
        { x: 418, y: 258, z: 0.05 },
        { x: 444, y: 182, z: 0.65 },
        { x: 476, y: 124, z: 1.0 },
        { x: 494, y: 186, z: 1.0 },
        { x: 490, y: 322, z: 0.92 },
        { x: 478, y: 452, z: 0.6 },
        { x: 452, y: 526, z: 0.08 },
      ]);
      const { total, cumulative } = computeSplineLengths(points);
      return {
        id: 'right',
        name: 'FURNACE SPIRAL',
        entryX: 418,
        entryY: 258,
        entryRadius: 24,
        exitVx: -42,
        exitVy: 270,
        points,
        cumulative,
        total,
        flash: 0,
      };
    })(),
  ];

  const flippers = [
    {
      id: 'left',
      side: 'left',
      px: 168,
      py: 650,
      length: 72,
      rBase: 9.5,
      rTip: 5.5,
      restAngle: 0.45,
      activeAngle: -0.56,
      angle: 0.45,
      angVel: 0,
      pressed: false,
    },
    {
      id: 'right',
      side: 'right',
      px: 354,
      py: 650,
      length: 72,
      rBase: 9.5,
      rTip: 5.5,
      restAngle: Math.PI - 0.45,
      activeAngle: Math.PI + 0.56,
      angle: Math.PI - 0.45,
      angVel: 0,
      pressed: false,
    },
    {
      id: 'upperRight',
      side: 'right',
      px: 468,
      py: 366,
      length: 54,
      rBase: 8,
      rTip: 5,
      restAngle: Math.PI - 0.5,
      activeAngle: Math.PI + 0.46,
      angle: Math.PI - 0.5,
      angVel: 0,
      pressed: false,
    },
  ];

  return {
    walls,
    oneWayGate,
    slingshots,
    posts,
    bumpers,
    rollovers,
    inlaneLanes,
    dropTargets: buildDropTargets(),
    spinner,
    lockPocket,
    kickback,
    ramps,
    flippers,
  };
}

export function resetTableForNewGame(table) {
  for (const r of table.rollovers) {
    r.lit = false;
    r.flash = 0;
  }
  for (const lane of table.inlaneLanes) {
    lane.lit = false;
    lane.flash = 0;
  }
  for (const dt of table.dropTargets) {
    dt.up = true;
    dt.flash = 0;
  }
  for (const b of table.bumpers) {
    b.flash = 0;
    b.ring = 0;
  }
  for (const s of table.slingshots) s.flash = 0;
  for (const ramp of table.ramps) ramp.flash = 0;
  table.spinner.spinVel = 0;
  table.spinner.flash = 0;
  table.lockPocket.captureCooldown = 0;
  table.lockPocket.flash = 0;
  table.kickback.lit = true;
  table.kickback.flash = 0;
}
