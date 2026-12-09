// Layered 2.5D renderer: offscreen static playfield bake + 60fps dynamic lighting, wireform depth, chrome balls, and cabinet wings.

import { FONTS, PALETTE, SCORING, STAGE, TABLE } from './config.js';
import { sampleRampSpline } from './table.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawBrassBezelBox(ctx, x, y, w, h, r = 10, fill = '#10151f') {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, PALETTE.brassBright);
  grad.addColorStop(0.5, PALETTE.brassDark);
  grad.addColorStop(1, PALETTE.brassMid);
  ctx.strokeStyle = grad;
  ctx.stroke();

  roundRectPath(ctx, x + 3, y + 3, w - 6, h - 6, Math.max(4, r - 3));
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(238, 199, 116, 0.18)';
  ctx.stroke();
  ctx.restore();
}

function drawRivet(ctx, x, y, r = 3) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brassMid;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.fill();
  ctx.restore();
}

function drawRampTrace(ctx, ramp, offsetX, offsetY, width, color) {
  ctx.beginPath();
  const pts = ramp.points;
  ctx.moveTo(pts[0].x + offsetX, pts[0].y + offsetY);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x + offsetX, pts[i].y + offsetY);
  }
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawWireformRampStatic(ctx, ramp) {
  const stepDist = 10;
  const railHalfWidth = 13;
  const leftPts = [];
  const rightPts = [];

  for (let d = 0; d <= ramp.total; d += stepDist) {
    const s = sampleRampSpline(ramp, d);
    const nx = -s.ty;
    const ny = s.tx;
    leftPts.push({ x: s.x + nx * railHalfWidth, y: s.y + ny * railHalfWidth, z: s.z });
    rightPts.push({ x: s.x - nx * railHalfWidth, y: s.y - ny * railHalfWidth, z: s.z });
  }
  const endS = sampleRampSpline(ramp, ramp.total);
  leftPts.push({ x: endS.x - endS.ty * railHalfWidth, y: endS.y + endS.tx * railHalfWidth, z: endS.z });
  rightPts.push({ x: endS.x + endS.ty * railHalfWidth, y: endS.y - endS.tx * railHalfWidth, z: endS.z });

  // Cast shadow under elevated wireform ramp onto obsidian playfield
  ctx.save();
  for (let i = 1; i < ramp.points.length; i++) {
    const a = ramp.points[i - 1];
    const b = ramp.points[i];
    const zMid = (a.z + b.z) * 0.5;
    ctx.beginPath();
    ctx.moveTo(a.x + 11 * zMid, a.y + 15 * zMid);
    ctx.lineTo(b.x + 11 * zMid, b.y + 15 * zMid);
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(0, 0, 0, ${0.42 + 0.16 * zMid})`;
    ctx.stroke();
  }
  ctx.restore();

  // Subtle translucent copper deck guide between wireform rails
  drawRampTrace(ctx, ramp, 0, 0, 22, 'rgba(196, 106, 59, 0.13)');

  // Wireform support stanchions bolted to slate
  for (let d = 55; d < ramp.total - 35; d += 110) {
    const s = sampleRampSpline(ramp, d);
    const footX = s.x + 10 * s.z;
    const footY = s.y + 14 * s.z;
    ctx.beginPath();
    ctx.arc(footX, footY, 5, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(footX, footY);
    ctx.lineTo(s.x - s.ty * railHalfWidth, s.y + s.tx * railHalfWidth);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = PALETTE.brassMid;
    ctx.stroke();
  }

  // Cross-ties / arched wireform ribs
  for (let d = 18; d < ramp.total - 10; d += 34) {
    const s = sampleRampSpline(ramp, d);
    const nx = -s.ty;
    const ny = s.tx;
    const lx = s.x + nx * railHalfWidth;
    const ly = s.y + ny * railHalfWidth;
    const rx = s.x - nx * railHalfWidth;
    const ry = s.y - ny * railHalfWidth;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.quadraticCurveTo(s.x, s.y - 6 * s.z, rx, ry);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = PALETTE.copperDark;
    ctx.stroke();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.stroke();
  }

  // Dual copper rails with 3D cylindrical specular pass
  const strokeRail = (pts) => {
    const drawPass = (width, color) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    drawPass(6.5, PALETTE.copperDark);
    drawPass(4.2, PALETTE.copperMid);
    drawPass(1.6, '#ffd8b4');
  };
  strokeRail(leftPts);
  strokeRail(rightPts);

  // Brass entry sign arch at ramp mouth
  const s0 = sampleRampSpline(ramp, 6);
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(Math.atan2(s0.ty, s0.tx) + Math.PI * 0.5);
  roundRectPath(ctx, -25, -8, 50, 14, 4);
  ctx.fillStyle = '#24170f';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.stroke();
  ctx.fillStyle = PALETTE.amberHot;
  ctx.font = `bold 8px ${FONTS.ui}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ramp.id === 'left' ? 'ASTROLABE' : 'SPIRAL', 0, -0.5);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  const staticFloorCanvas = document.createElement('canvas');
  staticFloorCanvas.width = STAGE.width;
  staticFloorCanvas.height = STAGE.height;

  const staticRampCanvas = document.createElement('canvas');
  staticRampCanvas.width = TABLE.width;
  staticRampCanvas.height = TABLE.height;

  const buttonRects = {
    start: { x: 511, y: 472, w: 230, h: 42 },
    sound: { x: 960, y: 696, w: 102, h: 34 },
    pause: { x: 1071, y: 696, w: 84, h: 34 },
    restart: { x: 1164, y: 696, w: 84, h: 34 },
    leftFlipperBtn: { x: 960, y: 642, w: 90, h: 40 },
    nudgeBtn: { x: 1059, y: 642, w: 90, h: 40 },
    rightFlipperBtn: { x: 1158, y: 642, w: 90, h: 40 },
    plungerBtn: { x: 960, y: 588, w: 288, h: 42 },
  };

  let bakedTable = false;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(window.innerWidth * dpr));
    const h = Math.max(1, Math.round(window.innerHeight * dpr));
    canvas.width = w;
    canvas.height = h;
    view.scale = Math.min(w / STAGE.width, h / STAGE.height);
    view.x = (w - STAGE.width * view.scale) * 0.5;
    view.y = (h - STAGE.height * view.scale) * 0.5;
  }

  function bakeStaticAssets(table) {
    const bctx = staticFloorCanvas.getContext('2d');
    bctx.clearRect(0, 0, STAGE.width, STAGE.height);

    // 1. Full walnut cabinet backdrop
    const bgGrad = bctx.createLinearGradient(0, 0, STAGE.width, STAGE.height);
    bgGrad.addColorStop(0, '#180f0a');
    bgGrad.addColorStop(0.5, '#251710');
    bgGrad.addColorStop(1, '#120b07');
    bctx.fillStyle = bgGrad;
    bctx.fillRect(0, 0, STAGE.width, STAGE.height);

    // Subtle vertical walnut grain lines
    bctx.strokeStyle = 'rgba(255, 204, 145, 0.03)';
    bctx.lineWidth = 1;
    for (let x = 8; x < STAGE.width; x += 14) {
      bctx.beginPath();
      bctx.moveTo(x, 0);
      bctx.lineTo(x + Math.sin(x * 0.05) * 4, STAGE.height);
      bctx.stroke();
    }

    // Center cabinet box bevel & brass rails
    drawBrassBezelBox(bctx, 350, 8, 580, 784, 16, '#150d08');
    // Corner rivets on cabinet frame
    [
      [360, 18],
      [920, 18],
      [360, 782],
      [920, 782],
    ].forEach(([rx, ry]) => drawRivet(bctx, rx, ry, 4));

    // Left Backglass Wing Frame
    drawBrassBezelBox(bctx, 18, 16, 316, 768, 14, '#0f131b');
    // Right Telemetry Wing Frame
    drawBrassBezelBox(bctx, 946, 16, 316, 768, 14, '#0f131b');

    // Left Wing static headers & panel sockets
    bctx.textAlign = 'center';
    bctx.fillStyle = PALETTE.brassBright;
    bctx.font = `bold 23px ${FONTS.display}`;
    bctx.fillText('SOLSTICE FOUNDRY', 176, 52);
    bctx.fillStyle = PALETTE.copperBright;
    bctx.font = `bold 10px ${FONTS.ui}`;
    bctx.fillText('CLOCKWORK SOLAR OBSERVATORY', 176, 70);

    // Scoreboard boxes on Left Wing
    drawBrassBezelBox(bctx, 34, 212, 284, 74, 8, '#090d14');
    drawBrassBezelBox(bctx, 34, 296, 284, 52, 8, '#090d14');
    drawBrassBezelBox(bctx, 34, 358, 88, 62, 8, '#090d14');
    drawBrassBezelBox(bctx, 132, 358, 88, 62, 8, '#090d14');
    drawBrassBezelBox(bctx, 230, 358, 88, 62, 8, '#090d14');
    drawBrassBezelBox(bctx, 34, 430, 284, 96, 8, '#090d14');
    drawBrassBezelBox(bctx, 34, 536, 284, 96, 8, '#090d14');
    drawBrassBezelBox(bctx, 34, 642, 284, 124, 8, '#090d14');

    // Right Wing static boxes
    bctx.textAlign = 'center';
    bctx.fillStyle = PALETTE.brassBright;
    bctx.font = `bold 17px ${FONTS.display}`;
    bctx.fillText('FOUNDRY TELEMETRY', 1104, 50);
    drawBrassBezelBox(bctx, 960, 68, 288, 114, 8, '#090d14');
    drawBrassBezelBox(bctx, 960, 194, 288, 228, 8, '#090d14');
    drawBrassBezelBox(bctx, 960, 434, 288, 140, 8, '#090d14');

    // Rules guide lines inside Right Wing middle box
    const rules = [
      ['ASTROLABE RAMP', 'Feeds Left Flipper + Combo'],
      ['FURNACE SPIRAL', 'Feeds Right Flipper + Combo'],
      ['ECLIPSE SCOOP', 'Lock 3 Balls -> Multiball'],
      ['S-O-L-A-R BANK', '5 Drops -> Bonus X + Kickback'],
      ['S-U-N LANES', 'Flipper Shift -> Bonus X'],
      ['MELTDOWN 2X', 'Hit Both Ramps in Multiball'],
    ];
    bctx.textAlign = 'left';
    bctx.fillStyle = PALETTE.amberGlow;
    bctx.font = `bold 12px ${FONTS.ui}`;
    bctx.fillText('OBSERVATORY SHOT GUIDE', 976, 218);
    rules.forEach(([shotTitle, shotDesc], idx) => {
      const ry = 246 + idx * 29;
      bctx.fillStyle = PALETTE.cyanSoft;
      bctx.font = `bold 11px ${FONTS.mono}`;
      bctx.fillText(shotTitle, 976, ry);
      bctx.fillStyle = PALETTE.inkMuted;
      bctx.font = `11px ${FONTS.ui}`;
      bctx.fillText(shotDesc, 976, ry + 13);
    });

    // Keyboard legend inside Right Wing lower info box
    bctx.fillStyle = PALETTE.amberGlow;
    bctx.font = `bold 12px ${FONTS.ui}`;
    bctx.fillText('CONTROLS', 974, 458);
    const keys = [
      ['Z / A / Left', 'Left Flipper & Lane Shift'],
      ['? / D / Right', 'Bottom + Terrace Flippers'],
      ['Down / Enter', 'Hold & Release Plunger'],
      ['Space', 'Nudge Table (Watch Tilt!)'],
      ['P / R / M', 'Pause / Restart / Mute'],
    ];
    keys.forEach(([k, desc], idx) => {
      const ky = 482 + idx * 19;
      bctx.fillStyle = PALETTE.brassBright;
      bctx.font = `bold 10.5px ${FONTS.mono}`;
      bctx.fillText(k, 974, ky);
      bctx.fillStyle = PALETTE.inkMuted;
      bctx.font = `10.5px ${FONTS.ui}`;
      bctx.fillText(desc, 1082, ky);
    });

    // 2. Bake Playfield Floor inside TABLE region
    bctx.save();
    bctx.translate(TABLE.offsetX, TABLE.offsetY);

    roundRectPath(bctx, 0, 0, TABLE.width, TABLE.height, 14);
    bctx.clip();

    const slateGrad = bctx.createRadialGradient(279, 250, 30, 279, 380, 480);
    slateGrad.addColorStop(0, '#1b2638');
    slateGrad.addColorStop(0.55, '#101723');
    slateGrad.addColorStop(1, '#090c13');
    bctx.fillStyle = slateGrad;
    bctx.fillRect(0, 0, TABLE.width, TABLE.height);

    // Engraved Celestial Astrolabe Rings on playfield slate
    bctx.save();
    bctx.translate(279, 240);
    [72, 128, 184, 245, 310].forEach((rad, i) => {
      bctx.beginPath();
      bctx.arc(0, 0, rad, 0, Math.PI * 2);
      bctx.lineWidth = i % 2 === 0 ? 1.4 : 0.8;
      bctx.strokeStyle = i % 2 === 0 ? 'rgba(238, 199, 116, 0.16)' : 'rgba(67, 217, 232, 0.11)';
      bctx.stroke();
    });
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const rIn = deg % 45 === 0 ? 116 : 123;
      const rOut = 132;
      bctx.beginPath();
      bctx.moveTo(Math.cos(rad) * rIn, Math.sin(rad) * rIn);
      bctx.lineTo(Math.cos(rad) * rOut, Math.sin(rad) * rOut);
      bctx.lineWidth = deg % 45 === 0 ? 1.5 : 0.8;
      bctx.strokeStyle = 'rgba(238, 199, 116, 0.22)';
      bctx.stroke();
    }
    // Solar rays radiating from center core
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      bctx.beginPath();
      bctx.moveTo(Math.cos(rad) * 145, Math.sin(rad) * 145);
      bctx.lineTo(Math.cos(rad) * 265, Math.sin(rad) * 265);
      bctx.lineWidth = 0.8;
      bctx.strokeStyle = 'rgba(255, 183, 50, 0.08)';
      bctx.stroke();
    }
    bctx.restore();

    // Shooter lane grooved brass track
    const shooterGrad = bctx.createLinearGradient(508, 0, 546, 0);
    shooterGrad.addColorStop(0, '#1a120a');
    shooterGrad.addColorStop(0.5, '#2b1e12');
    shooterGrad.addColorStop(1, '#120c06');
    bctx.fillStyle = shooterGrad;
    bctx.fillRect(508, 194, 38, 548);

    // Lower walnut & copper instruction apron triangles
    const drawApron = (pts) => {
      bctx.beginPath();
      bctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) bctx.lineTo(pts[i][0], pts[i][1]);
      bctx.closePath();
      bctx.fillStyle = '#1d120c';
      bctx.fill();
      bctx.lineWidth = 2;
      bctx.strokeStyle = PALETTE.brassMid;
      bctx.stroke();
    };
    drawApron([[0, 560], [26, 622], [184, 710], [184, 756], [0, 756]]);
    drawApron([[508, 560], [496, 622], [338, 710], [338, 756], [508, 756]]);

    // Engraved apron badges
    bctx.save();
    bctx.fillStyle = PALETTE.brassBright;
    bctx.font = `bold 11px ${FONTS.display}`;
    bctx.textAlign = 'center';
    bctx.fillText('SOLSTICE', 74, 718);
    bctx.fillText('FOUNDRY', 432, 718);
    bctx.restore();

    // Slingshot inner housings
    const drawSlingBase = (pts) => {
      bctx.beginPath();
      bctx.moveTo(pts[0][0], pts[0][1]);
      bctx.lineTo(pts[1][0], pts[1][1]);
      bctx.lineTo(pts[2][0], pts[2][1]);
      bctx.closePath();
      bctx.fillStyle = '#241812';
      bctx.fill();
      bctx.lineWidth = 2;
      bctx.strokeStyle = PALETTE.copperMid;
      bctx.stroke();
    };
    drawSlingBase([[90, 508], [90, 574], [152, 606]]);
    drawSlingBase([[432, 508], [432, 574], [370, 606]]);

    // Static walls & guide rails
    for (const w of table.walls) {
      bctx.beginPath();
      bctx.moveTo(w.x1, w.y1);
      bctx.lineTo(w.x2, w.y2);
      bctx.lineCap = 'round';
      bctx.lineWidth = w.kind === 'wall' ? 5 : 3.5;
      bctx.strokeStyle = w.kind === 'wall' ? PALETTE.brassMid : '#9ea8b8';
      bctx.stroke();
      bctx.lineWidth = 1.4;
      bctx.strokeStyle = PALETTE.brassBright;
      bctx.stroke();
    }

    // Chrome posts
    for (const p of table.posts) {
      bctx.beginPath();
      bctx.arc(p.x, p.y, p.r + 1.5, 0, Math.PI * 2);
      bctx.fillStyle = PALETTE.brassDark;
      bctx.fill();
      bctx.beginPath();
      bctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      bctx.fillStyle = '#dde6f0';
      bctx.fill();
      bctx.beginPath();
      bctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.35, 0, Math.PI * 2);
      bctx.fillStyle = '#ffffff';
      bctx.fill();
    }

    // Drop target backing plate & labels
    bctx.save();
    bctx.beginPath();
    bctx.moveTo(64, 349);
    bctx.lineTo(116, 470);
    bctx.lineWidth = 6;
    bctx.lineCap = 'round';
    bctx.strokeStyle = '#332216';
    bctx.stroke();
    bctx.restore();

    // Playfield insert labels (static guide text)
    bctx.fillStyle = 'rgba(245, 235, 216, 0.58)';
    bctx.font = `bold 8.5px ${FONTS.ui}`;
    bctx.textAlign = 'center';
    bctx.fillText('SPINNER', 47, 260);
    bctx.fillText('ECLIPSE', 186, 362);
    bctx.fillText('LOCK', 186, 372);
    bctx.fillText('TERRACE', 442, 412);
    bctx.font = `bold 7.5px ${FONTS.ui}`;
    bctx.fillText('KICK', 33, 613);

    bctx.restore();

    // 3. Bake Elevated Wireform Ramps onto dedicated overlay canvas
    const rctx = staticRampCanvas.getContext('2d');
    rctx.clearRect(0, 0, TABLE.width, TABLE.height);
    for (const ramp of table.ramps) {
      drawWireformRampStatic(rctx, ramp);
    }

    bakedTable = true;
  }

  function drawGlowingArrow(x, y, angle, active, color, label = '') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(11, 8);
    ctx.lineTo(0, 3);
    ctx.lineTo(-11, 8);
    ctx.closePath();
    if (active) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = color;
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    }
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = active ? '#ffffff' : 'rgba(238, 199, 116, 0.4)';
    ctx.stroke();
    ctx.restore();
    if (label) {
      ctx.save();
      ctx.fillStyle = active ? color : PALETTE.inkMuted;
      ctx.font = `bold 8.5px ${FONTS.ui}`;
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y + 20);
      ctx.restore();
    }
  }

  function drawFlipper(f) {
    const tipX = f.px + Math.cos(f.angle) * f.length;
    const tipY = f.py + Math.sin(f.angle) * f.length;
    const angle = f.angle;
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);

    // Shadow
    ctx.save();
    ctx.beginPath();
    ctx.arc(f.px + 3, f.py + 5, f.rBase, angle + Math.PI * 0.5, angle + Math.PI * 1.5);
    ctx.arc(tipX + 3, tipY + 5, f.rTip, angle - Math.PI * 0.5, angle + Math.PI * 0.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();

    // Rubber band body
    ctx.beginPath();
    ctx.moveTo(f.px + nx * f.rBase, f.py + ny * f.rBase);
    ctx.lineTo(tipX + nx * f.rTip, tipY + ny * f.rTip);
    ctx.arc(tipX, tipY, f.rTip, angle + Math.PI * 0.5, angle - Math.PI * 0.5, true);
    ctx.lineTo(f.px - nx * f.rBase, f.py - ny * f.rBase);
    ctx.arc(f.px, f.py, f.rBase, angle - Math.PI * 0.5, angle + Math.PI * 0.5, true);
    ctx.closePath();

    const grad = ctx.createLinearGradient(f.px, f.py, tipX, tipY);
    grad.addColorStop(0, PALETTE.ivory);
    grad.addColorStop(1, f.pressed ? '#ffe38c' : '#e2cba4');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.amberGlow;
    ctx.stroke();

    // Brass core spine
    ctx.beginPath();
    ctx.moveTo(f.px, f.py);
    ctx.lineTo(tipX, tipY);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.stroke();

    // Pivot cap
    ctx.beginPath();
    ctx.arc(f.px, f.py, f.rBase * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.fill();
    ctx.restore();
  }

  function drawBall(ball) {
    const zScale = 1 + ball.zHeight * 0.16;
    const rad = ball.r * zScale;

    // Trail
    for (let i = ball.trail.length - 1; i >= 0; i--) {
      const pt = ball.trail[i];
      const frac = 1 - i / ball.trail.length;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rad * (0.3 + 0.55 * frac), 0, Math.PI * 2);
      ctx.fillStyle =
        ball.zLayer === 1
          ? `rgba(67, 217, 232, ${0.26 * frac})`
          : `rgba(255, 195, 85, ${0.18 * frac})`;
      ctx.fill();
    }

    // Drop shadow beneath ball (stronger & farther offset when elevated on ramp)
    const shX = 4 + ball.zHeight * 11;
    const shY = 6 + ball.zHeight * 14;
    ctx.beginPath();
    ctx.arc(ball.x + shX, ball.y + shY, rad * 1.02, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.46 - ball.zHeight * 0.1})`;
    ctx.fill();

    // Chrome ball sphere
    const grad = ctx.createRadialGradient(
      ball.x - rad * 0.35,
      ball.y - rad * 0.35,
      rad * 0.12,
      ball.x,
      ball.y,
      rad
    );
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, '#e8eff7');
    grad.addColorStop(0.75, '#7e8da1');
    grad.addColorStop(1, '#2b3442');
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, rad, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Warm copper bounce rim highlight
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, rad - 0.8, 0.3, Math.PI * 0.9);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 188, 110, 0.55)';
    ctx.stroke();
  }

  function drawPlunger(plunger) {
    const x = TABLE.shooterCenterX;
    const restY = TABLE.plungerRestY;
    const tipY = restY + plunger.pull * TABLE.plungerMaxPull;
    const bottomY = 740;

    // Coiled brass spring
    ctx.save();
    const coils = 8;
    ctx.beginPath();
    for (let i = 0; i <= coils; i++) {
      const t = i / coils;
      const cy = tipY + 6 + (bottomY - (tipY + 6)) * t;
      const cx = x + (i % 2 === 0 ? -9 : 9);
      if (i === 0) ctx.moveTo(x, tipY + 6);
      else ctx.lineTo(cx, cy);
    }
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.stroke();

    // Plunger striker plate & rod
    ctx.fillStyle = PALETTE.copperBright;
    roundRectPath(ctx, x - 11, tipY, 22, 7, 2);
    ctx.fill();
    ctx.fillStyle = '#c9d4e0';
    ctx.fillRect(x - 3, tipY + 7, 6, Math.max(4, bottomY - tipY + 12));
    ctx.beginPath();
    ctx.arc(x, bottomY + 18, 9, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brassMid;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.stroke();
    ctx.restore();
  }

  function drawPlayfieldDynamic(state) {
    const { table } = state;
    const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 5.2);
    const fastPulse = 0.5 + 0.5 * Math.sin(state.elapsed * 10);

    ctx.save();
    ctx.translate(TABLE.offsetX + state.nudge.shakeX, TABLE.offsetY + state.nudge.shakeY);

    // 1. Playfield glowing inserts
    drawGlowingArrow(134, 314, -0.45, true, state.multiballActive ? PALETTE.amberGlow : PALETTE.cyanGlow, 'RAMP');
    drawGlowingArrow(394, 306, 0.45, true, state.multiballActive ? PALETTE.amberGlow : PALETTE.cyanGlow, 'SPIRAL');
    drawGlowingArrow(52, 304, 0, true, PALETTE.amberGlow);
    drawGlowingArrow(186, 392, 0, state.lockLit || state.multiballActive, state.multiballActive ? PALETTE.emeraldGlow : PALETTE.cyanGlow);

    // Solar Shield Ball Saver insert between bottom flippers
    const saveActive = state.ballSaveTimer > 0 && !state.tilted;
    ctx.save();
    ctx.beginPath();
    ctx.arc(261, 688, 17, 0, Math.PI * 2);
    ctx.fillStyle = saveActive ? `rgba(255, 183, 50, ${0.35 + 0.45 * fastPulse})` : 'rgba(255, 255, 255, 0.05)';
    if (saveActive) {
      ctx.shadowColor = PALETTE.amberGlow;
      ctx.shadowBlur = 16;
    }
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = saveActive ? PALETTE.amberHot : 'rgba(238, 199, 116, 0.3)';
    ctx.stroke();
    ctx.fillStyle = saveActive ? '#ffffff' : PALETTE.inkMuted;
    ctx.font = `bold 7.5px ${FONTS.ui}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SOLAR', 261, 684);
    ctx.fillText('SAVE', 261, 693);
    ctx.restore();

    // S-U-N Top Rollovers
    for (const r of table.rollovers) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      const isSkill = state.skillShotTimer > 0 && fastPulse > 0.4;
      const lit = r.lit || r.flash > 0.1 || isSkill;
      ctx.fillStyle = lit ? 'rgba(67, 217, 232, 0.36)' : 'rgba(18, 26, 40, 0.8)';
      if (lit) {
        ctx.shadowColor = PALETTE.cyanGlow;
        ctx.shadowBlur = 12;
      }
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = lit ? PALETTE.cyanSoft : PALETTE.brassDark;
      ctx.stroke();
      ctx.fillStyle = lit ? '#ffffff' : PALETTE.brassBright;
      ctx.font = `bold 12px ${FONTS.display}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.letter, r.x, r.y + 1);
      ctx.restore();
    }

    // Magnetic Eclipse Lock Pocket
    const lp = table.lockPocket;
    ctx.save();
    ctx.beginPath();
    ctx.arc(lp.x, lp.y, lp.r + 5, 0, Math.PI * 2);
    const lockActive = state.lockLit || state.multiballActive || lp.flash > 0;
    ctx.fillStyle = '#070a10';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = lockActive ? PALETTE.cyanGlow : PALETTE.brassMid;
    if (lockActive) {
      ctx.shadowColor = PALETTE.cyanGlow;
      ctx.shadowBlur = 14 + 8 * pulse;
    }
    ctx.stroke();
    // Swirling eclipse corona ring
    ctx.beginPath();
    ctx.arc(lp.x, lp.y, lp.r - 2, state.elapsed * 3.5, state.elapsed * 3.5 + Math.PI * 1.45);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = state.multiballActive ? PALETTE.emeraldGlow : PALETTE.amberGlow;
    ctx.stroke();
    ctx.restore();

    // Crucible Kickback Outlane Shield
    const kb = table.kickback;
    ctx.save();
    if (kb.lit || kb.flash > 0) {
      ctx.beginPath();
      ctx.moveTo(kb.x1 + 3, kb.y);
      ctx.lineTo(kb.x2 - 3, kb.y);
      ctx.lineWidth = 4;
      ctx.strokeStyle = kb.flash > 0 ? '#ffffff' : PALETTE.emeraldGlow;
      ctx.shadowColor = PALETTE.emeraldGlow;
      ctx.shadowBlur = 12;
      ctx.stroke();
    }
    ctx.restore();

    // Left Orbit Turbine Spinner
    const sp = table.spinner;
    ctx.save();
    const spinHeight = Math.max(1.5, Math.abs(Math.cos(sp.angle)) * 10);
    ctx.fillStyle = sp.flash > 0 ? '#ffffff' : PALETTE.brassBright;
    ctx.fillRect(sp.x1 + 6, sp.y - spinHeight * 0.5, sp.x2 - sp.x1 - 12, spinHeight);
    ctx.strokeStyle = PALETTE.copperMid;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(sp.x1 + 6, sp.y - spinHeight * 0.5, sp.x2 - sp.x1 - 12, spinHeight);
    ctx.restore();

    // 5-Bank S-O-L-A-R Drop Targets + Inserts
    for (const dt of table.dropTargets) {
      const mx = (dt.x1 + dt.x2) * 0.5;
      const my = (dt.y1 + dt.y2) * 0.5;
      // Glowing letter insert just inside the target
      ctx.save();
      ctx.beginPath();
      ctx.arc(mx + 16, my - 6, 8, 0, Math.PI * 2);
      ctx.fillStyle = dt.up ? 'rgba(255, 183, 50, 0.16)' : 'rgba(75, 232, 141, 0.42)';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = dt.up ? PALETTE.amberGlow : PALETTE.emeraldGlow;
      ctx.stroke();
      ctx.fillStyle = dt.up ? PALETTE.amberHot : '#ffffff';
      ctx.font = `bold 9px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dt.letter, mx + 16, my - 5.5);

      // Standing blade or dropped slot
      ctx.beginPath();
      ctx.moveTo(dt.x1, dt.y1);
      ctx.lineTo(dt.x2, dt.y2);
      ctx.lineCap = 'round';
      if (dt.up) {
        ctx.lineWidth = 6.5;
        ctx.strokeStyle = dt.flash > 0 ? '#ffffff' : PALETTE.amberGlow;
        ctx.shadowColor = PALETTE.amberGlow;
        ctx.shadowBlur = 8;
      } else {
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      }
      ctx.stroke();
      ctx.restore();
    }

    // Active Slingshot Rubber Edges
    for (const s of table.slingshots) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.lineWidth = s.flash > 0 ? 5.5 : 3.5;
      ctx.strokeStyle = s.flash > 0 ? '#ffffff' : PALETTE.amberGlow;
      if (s.flash > 0) {
        ctx.shadowColor = PALETTE.amberHot;
        ctx.shadowBlur = 16;
      }
      ctx.stroke();
      ctx.restore();
    }

    // One-Way Shooter Gate visual wire
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(table.oneWayGate.x1, table.oneWayGate.y1);
    ctx.lineTo(table.oneWayGate.x2, table.oneWayGate.y2);
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(238, 199, 116, 0.55)';
    ctx.stroke();
    ctx.restore();

    // 4 Solar Coil Pop Bumpers
    for (const b of table.bumpers) {
      const activeGlow = b.flash > 0.05;
      const baseColor = b.color === 'amber' ? PALETTE.amberGlow : PALETTE.cyanGlow;
      const hotColor = b.color === 'amber' ? PALETTE.amberHot : PALETTE.cyanSoft;

      if (b.ring > 0) {
        ctx.save();
        const ringRad = b.r + (1 - b.ring) * 32;
        ctx.beginPath();
        ctx.arc(b.x, b.y, ringRad, 0, Math.PI * 2);
        ctx.lineWidth = 2.5 * b.ring;
        ctx.strokeStyle = baseColor;
        ctx.globalAlpha = b.ring * 0.85;
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      // Outer skirt
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = activeGlow ? baseColor : '#1c2432';
      if (activeGlow) {
        ctx.shadowColor = baseColor;
        ctx.shadowBlur = 22;
      }
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = activeGlow ? '#ffffff' : PALETTE.brassBright;
      ctx.stroke();

      // Inner copper coil ring
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.64, 0, Math.PI * 2);
      ctx.fillStyle = activeGlow ? hotColor : '#3a2216';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = baseColor;
      ctx.stroke();

      // Center cap star
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = activeGlow ? '#ffffff' : PALETTE.brassBright;
      ctx.fill();
      ctx.restore();
    }

    // Plunger & Shooter Spring
    drawPlunger(state.plunger);

    // Ground-layer balls (drawn BEFORE elevated wireform ramps so balls travel underneath!)
    for (const ball of state.balls) {
      if (ball.zLayer === 0) drawBall(ball);
    }

    // Flippers
    for (const f of table.flippers) drawFlipper(f);

    // 2. Elevated Copper Wireform Ramps (drawn OVER ground balls & lower features)
    ctx.drawImage(staticRampCanvas, 0, 0);

    // Flash glow when a ramp is active
    for (const ramp of table.ramps) {
      if (ramp.flash > 0.05) {
        ctx.save();
        ctx.globalAlpha = ramp.flash * 0.65;
        drawRampTrace(ctx, ramp, 0, 0, 12, PALETTE.cyanGlow);
        ctx.restore();
      }
    }

    // Elevated balls riding the wireform ramps (zLayer === 1, drawn ABOVE copper wireforms)
    for (const ball of state.balls) {
      if (ball.zLayer === 1) drawBall(ball);
    }

    // Sparks & floating score popups
    for (const s of state.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const p of state.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.4);
      ctx.font = `bold 13px ${FONTS.mono}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090d14';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }

    // Subtle glass diagonal specular sheen
    ctx.save();
    const glassGrad = ctx.createLinearGradient(0, 0, TABLE.width, TABLE.height);
    glassGrad.addColorStop(0, 'rgba(255, 250, 236, 0.05)');
    glassGrad.addColorStop(0.28, 'rgba(255, 250, 236, 0.0)');
    glassGrad.addColorStop(0.45, 'rgba(255, 250, 236, 0.035)');
    glassGrad.addColorStop(0.6, 'rgba(255, 250, 236, 0.0)');
    ctx.fillStyle = glassGrad;
    ctx.fillRect(0, 0, TABLE.width, TABLE.height);
    ctx.restore();

    ctx.restore();
  }

  function drawLeftWingDynamic(state, best) {
    // Rotating Celestial Orrery Emblem
    ctx.save();
    ctx.translate(176, 142);
    const t = state.elapsed;
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.fillStyle = '#090d14';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.brassMid;
    ctx.stroke();

    // Rotating orbital brass rings
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.rotate(t * (i === 0 ? 0.55 : -0.85) + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 42 - i * 11, 20 - i * 4, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = i === 0 ? PALETTE.amberGlow : PALETTE.cyanGlow;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(42 - i * 11, 0, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }
    const sunGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
    sunGrad.addColorStop(0, '#ffffff');
    sunGrad.addColorStop(0.5, PALETTE.amberGlow);
    sunGrad.addColorStop(1, 'rgba(255, 183, 50, 0)');
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fillStyle = sunGrad;
    ctx.fill();
    ctx.restore();

    // Nixie Score Readout
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `bold 10px ${FONTS.ui}`;
    ctx.fillText('SCORE', 176, 232);
    ctx.fillStyle = PALETTE.amberHot;
    ctx.shadowColor = PALETTE.amberGlow;
    ctx.shadowBlur = 12;
    ctx.font = `bold 34px ${FONTS.mono}`;
    ctx.fillText(state.score.toLocaleString('en-US'), 176, 268);
    ctx.restore();

    // Best Score
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `bold 10px ${FONTS.ui}`;
    ctx.fillText('OBSERVATORY RECORD', 176, 314);
    ctx.fillStyle = PALETTE.cyanSoft;
    ctx.font = `bold 20px ${FONTS.mono}`;
    ctx.fillText(Math.max(best, state.score).toLocaleString('en-US'), 176, 338);
    ctx.restore();

    // 3 Stat Tiles: Ball, Bonus X, Combo
    const tiles = [
      ['BALL', `${state.ballNumber} / ${SCORING.ballsPerGame}`, 78, PALETTE.ivory],
      ['BONUS', `${state.multiplier}X`, 176, PALETTE.amberGlow],
      ['COMBO', `${state.comboCount}X`, 274, state.comboCount > 1 ? PALETTE.cyanGlow : PALETTE.inkMuted],
    ];
    tiles.forEach(([label, val, cx, color]) => {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.inkMuted;
      ctx.font = `bold 10px ${FONTS.ui}`;
      ctx.fillText(label, cx, 378);
      ctx.fillStyle = color;
      ctx.font = `bold 20px ${FONTS.mono}`;
      ctx.fillText(val, cx, 405);
    });

    // Solar Locks Console
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `bold 10.5px ${FONTS.ui}`;
    ctx.fillText(
      state.multiballActive
        ? 'ECLIPSE MULTIBALL ACTIVE!'
        : state.lockLit
          ? 'ECLIPSE LOCK LIT'
          : 'SHOOT RAMP TO LIGHT LOCK',
      176,
      450
    );
    for (let i = 0; i < 3; i++) {
      const lx = 104 + i * 72;
      const ly = 486;
      const lit = state.multiballActive || i < state.solarLocks;
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, 18, 0, Math.PI * 2);
      ctx.fillStyle = lit ? (state.multiballActive ? PALETTE.amberGlow : PALETTE.cyanGlow) : '#141c28';
      if (lit) {
        ctx.shadowColor = state.multiballActive ? PALETTE.amberGlow : PALETTE.cyanGlow;
        ctx.shadowBlur = 14;
      }
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = lit ? '#ffffff' : PALETTE.brassDark;
      ctx.stroke();
      ctx.fillStyle = lit ? '#090d14' : PALETTE.inkMuted;
      ctx.font = `bold 11px ${FONTS.mono}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(`L${i + 1}`, lx, ly + 0.5);
      ctx.restore();
    }

    // S-O-L-A-R Drop Bank & Kickback Lamps
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `bold 10.5px ${FONTS.ui}`;
    ctx.fillText('S-O-L-A-R DROP BANK', 176, 556);
    state.table.dropTargets.forEach((dt, idx) => {
      const sx = 68 + idx * 54;
      const sy = 588;
      const hit = !dt.up;
      ctx.save();
      roundRectPath(ctx, sx - 16, sy - 14, 32, 28, 6);
      ctx.fillStyle = hit ? PALETTE.emeraldGlow : '#161f2e';
      if (hit) {
        ctx.shadowColor = PALETTE.emeraldGlow;
        ctx.shadowBlur = 10;
      }
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = hit ? '#ffffff' : PALETTE.brassDark;
      ctx.stroke();
      ctx.fillStyle = hit ? '#08110c' : PALETTE.amberHot;
      ctx.font = `bold 13px ${FONTS.mono}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(dt.letter, sx, sy + 0.5);
      ctx.restore();
    });
    ctx.fillStyle = state.table.kickback.lit ? PALETTE.emeraldGlow : PALETTE.inkMuted;
    ctx.font = `bold 10px ${FONTS.mono}`;
    ctx.fillText(
      state.table.kickback.lit ? 'CRUCIBLE KICKBACK: ARMED' : 'KICKBACK: CLEAR S-O-L-A-R',
      176,
      622
    );

    // Analog Tilt Pendulum & Meltdown Status
    ctx.textAlign = 'center';
    ctx.fillStyle = state.tilted ? PALETTE.crimsonGlow : PALETTE.inkMuted;
    ctx.font = `bold 10.5px ${FONTS.ui}`;
    ctx.fillText(
      state.tilted ? 'TILT ENGAGED — FLIPPERS LOCKED' : 'TILT BOB STABILITY',
      176,
      664
    );
    const barW = 228;
    const barX = 62;
    const barY = 678;
    roundRectPath(ctx, barX, barY, barW, 14, 6);
    ctx.fillStyle = '#141c28';
    ctx.fill();
    const tiltFrac = Math.min(1, state.nudge.meter / 3.0);
    if (tiltFrac > 0.01) {
      roundRectPath(ctx, barX + 2, barY + 2, (barW - 4) * tiltFrac, 10, 4);
      ctx.fillStyle = tiltFrac > 0.7 ? PALETTE.crimsonGlow : PALETTE.amberGlow;
      ctx.fill();
    }
    ctx.fillStyle = state.meltdownActive ? PALETTE.amberHot : PALETTE.inkMuted;
    ctx.font = `bold 11px ${FONTS.mono}`;
    ctx.fillText(
      state.meltdownActive
        ? `SOLSTICE MELTDOWN 2X (${Math.ceil(state.meltdownTimer)}s)`
        : `RAMPS: ${state.rampShots}   BUMPERS: ${state.bumperHits}`,
      176,
      722
    );
    ctx.fillStyle = PALETTE.brassMid;
    ctx.font = `10px ${FONTS.mono}`;
    ctx.fillText(`BEST COMBO: ${state.maxCombo}X   JACKPOT: ${state.jackpotValue.toLocaleString('en-US')}`, 176, 746);
  }

  function drawHudButton(rect, label, active = false, accent = PALETTE.brassBright) {
    ctx.save();
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 7);
    ctx.fillStyle = active ? 'rgba(255, 183, 50, 0.25)' : '#151c28';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = active ? '#ffffff' : accent;
    ctx.stroke();
    ctx.fillStyle = active ? '#ffffff' : PALETTE.inkBright;
    ctx.font = `bold 11px ${FONTS.ui}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5 + 0.5);
    ctx.restore();
  }

  function drawRightWingDynamic(state, muted) {
    // Dot-Matrix Brass Ticker Screen
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.amberGlow;
    ctx.font = `bold 11px ${FONTS.ui}`;
    ctx.fillText('LIVE CALLOUT', 1104, 92);

    const headline = state.bannerTimer > 0 ? state.banner : state.lastCallout;
    const words = headline.split(' ');
    let line1 = '';
    let line2 = '';
    for (const w of words) {
      if ((line1 ? `${line1} ${w}` : w).length <= 24 && !line2) {
        line1 = line1 ? `${line1} ${w}` : w;
      } else {
        line2 = line2 ? `${line2} ${w}` : w;
      }
    }
    ctx.fillStyle = state.meltdownActive ? PALETTE.emeraldGlow : PALETTE.amberHot;
    ctx.font = `bold 13.5px ${FONTS.mono}`;
    ctx.fillText(line1, 1104, line2 ? 119 : 128);
    if (line2) {
      ctx.fillText(line2.slice(0, 26), 1104, 140);
    }
    ctx.fillStyle = state.ballSaveTimer > 0 ? PALETTE.emeraldGlow : PALETTE.inkMuted;
    ctx.font = `bold 11px ${FONTS.mono}`;
    ctx.fillText(
      state.ballSaveTimer > 0
        ? `SOLAR SHIELD ACTIVE (${Math.ceil(state.ballSaveTimer)}s)`
        : `BALLS IN PLAY: ${state.balls.length}`,
      1104,
      168
    );
    ctx.restore();

    // Interactive Cabinet Controls
    const ballInShooter = state.balls.some((b) => b.inShooter);
    drawHudButton(
      buttonRects.plungerBtn,
      ballInShooter ? 'HOLD & RELEASE PLUNGER [ENTER / DOWN]' : 'PLUNGER READY ON NEXT BALL',
      state.plunger.pull > 0.05,
      ballInShooter ? PALETTE.amberGlow : PALETTE.brassDark
    );
    drawHudButton(buttonRects.leftFlipperBtn, 'L FLIP [Z]', state.table.flippers[0].pressed, PALETTE.cyanGlow);
    drawHudButton(buttonRects.nudgeBtn, 'NUDGE [SPC]', state.nudge.shakeX !== 0, PALETTE.amberGlow);
    drawHudButton(buttonRects.rightFlipperBtn, 'R FLIP [?]', state.table.flippers[1].pressed, PALETTE.cyanGlow);
    drawHudButton(buttonRects.sound, muted ? 'SOUND: OFF' : 'SOUND: ON', !muted, PALETTE.brassMid);
    drawHudButton(buttonRects.pause, 'PAUSE [P]', false, PALETTE.brassMid);
    drawHudButton(buttonRects.restart, 'RESET [R]', false, PALETTE.copperBright);
  }

  function drawTitleOverlay(best) {
    // Sleek compact medallion centered in open slate below Eclipse Lock & above bottom slingshots
    const x = 486;
    const y = 398;
    const w = 280;
    const h = 126;
    const cx = x + w * 0.5;
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.fillStyle = 'rgba(11, 15, 23, 0.90)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `bold 22px ${FONTS.display}`;
    ctx.fillText('SOLSTICE FOUNDRY', cx, y + 32);
    ctx.fillStyle = PALETTE.cyanSoft;
    ctx.font = `bold 10px ${FONTS.ui}`;
    ctx.fillText('CLOCKWORK SOLAR OBSERVATORY', cx, y + 50);
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `10.5px ${FONTS.mono}`;
    ctx.fillText(
      best > 0 ? `RECORD: ${best.toLocaleString('en-US')} | 3 BALLS | 3 FLIPPERS` : '3 BALLS | 2 RAMPS | 3 FLIPPERS',
      cx,
      y + 66
    );

    const btn = { x: cx - 110, y: y + 76, w: 220, h: 38 };
    buttonRects.start = btn;
    roundRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 9);
    const btnGrad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
    btnGrad.addColorStop(0, PALETTE.amberHot);
    btnGrad.addColorStop(1, PALETTE.copperMid);
    ctx.fillStyle = btnGrad;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#180e07';
    ctx.font = `bold 13px ${FONTS.ui}`;
    ctx.textBaseline = 'middle';
    ctx.fillText('PLAY NOW [ENTER / CLICK]', cx, btn.y + btn.h * 0.5 + 0.5);
    ctx.restore();
  }

  function drawPauseOverlay() {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 9, 14, 0.66)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    drawBrassBezelBox(ctx, 456, 316, 368, 168, 14, 'rgba(13, 18, 28, 0.96)');
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `bold 32px ${FONTS.display}`;
    ctx.fillText('TABLE PAUSED', 640, 382);
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `14px ${FONTS.ui}`;
    ctx.fillText('Press P or Enter to resume play', 640, 422);
    ctx.fillStyle = PALETTE.amberGlow;
    ctx.font = `bold 12px ${FONTS.mono}`;
    ctx.fillText('Press R to reset table', 640, 452);
    ctx.restore();
  }

  function drawGameOverOverlay(state, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 9, 14, 0.64)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    const x = 442;
    const y = 226;
    const w = 396;
    const h = 348;
    drawBrassBezelBox(ctx, x, y, w, h, 16, 'rgba(13, 18, 28, 0.96)');

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `bold 30px ${FONTS.display}`;
    ctx.fillText('GAME OVER', 640, y + 48);

    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = `bold 11px ${FONTS.ui}`;
    ctx.fillText('FINAL OBSERVATORY SCORE', 640, y + 82);

    ctx.fillStyle = PALETTE.amberHot;
    ctx.font = `bold 40px ${FONTS.mono}`;
    ctx.fillText(state.score.toLocaleString('en-US'), 640, y + 124);

    const isRecord = state.score >= best && state.score > 0;
    ctx.fillStyle = isRecord ? PALETTE.emeraldGlow : PALETTE.cyanSoft;
    ctx.font = `bold 13px ${FONTS.mono}`;
    ctx.fillText(
      isRecord ? 'NEW OBSERVATORY RECORD!' : `BEST SCORE: ${best.toLocaleString('en-US')}`,
      640,
      y + 152
    );

    const rows = [
      ['ELEVATED RAMP SHOTS', String(state.rampShots)],
      ['MAX COMBO CHAIN', `${state.maxCombo}X`],
      ['ECLIPSE MULTIBALLS', String(state.multiballsStarted)],
      ['S-O-L-A-R BANKS CLEARED', String(state.solarBanksCleared)],
      ['SOLAR BUMPER HITS', String(state.bumperHits)],
    ];
    rows.forEach(([label, value], idx) => {
      const ry = y + 190 + idx * 23;
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.inkMuted;
      ctx.font = `12px ${FONTS.ui}`;
      ctx.fillText(label, x + 36, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.ivory;
      ctx.font = `bold 13px ${FONTS.mono}`;
      ctx.fillText(value, x + w - 36, ry);
    });

    const btn = { x: 515, y: y + 294, w: 250, h: 40 };
    buttonRects.start = btn;
    roundRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 9);
    const btnGrad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
    btnGrad.addColorStop(0, PALETTE.amberHot);
    btnGrad.addColorStop(1, PALETTE.copperMid);
    ctx.fillStyle = btnGrad;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#180e07';
    ctx.font = `bold 14px ${FONTS.ui}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PLAY AGAIN [ENTER / CLICK]', 640, btn.y + btn.h * 0.5 + 0.5);
    ctx.restore();
  }

  function screenToStage(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const dpr = canvas.width / Math.max(1, rect.width);
    const canvasX = (clientX - rect.left) * dpr;
    const canvasY = (clientY - rect.top) * dpr;
    return {
      x: (canvasX - view.x) / view.scale,
      y: (canvasY - view.y) / view.scale,
    };
  }

  function draw(state, screen, best, muted = false) {
    if (!bakedTable) bakeStaticAssets(state.table);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#090604';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.drawImage(staticFloorCanvas, 0, 0);

    drawPlayfieldDynamic(state);
    drawLeftWingDynamic(state, best);
    drawRightWingDynamic(state, muted);

    if (screen === SCREEN_TITLE) {
      drawTitleOverlay(best);
    } else if (screen === SCREEN_PAUSED) {
      drawPauseOverlay();
    } else if (screen === SCREEN_OVER) {
      drawGameOverOverlay(state, best);
    }
  }

  resize();
  window.addEventListener('resize', resize);

  return {
    draw,
    screenToStage,
    getButtons: () => buttonRects,
  };
}
