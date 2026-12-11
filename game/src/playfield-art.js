// Procedural high-resolution illustrated observatory playfield textures (diffuse, roughness, bump, dynamic emissive).

import * as THREE from '../vendor/three.module.min.js';
import { TABLE } from './config.js';

const ART_W = 1536;
const ART_H = Math.round((ART_W * TABLE.height) / TABLE.width); // 2104, exact table aspect
const EMIS_W = 1024;
const EMIS_H = Math.round((EMIS_W * TABLE.height) / TABLE.width); // 1402

function scaleCoord(ctx, targetW, targetH) {
  ctx.scale(targetW / TABLE.width, targetH / TABLE.height);
}

function drawPolygon(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function drawChevron(ctx, x, y, angle, size, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.15);
  ctx.lineTo(size * 0.9, size * 0.75);
  ctx.lineTo(0, size * 0.25);
  ctx.lineTo(-size * 0.9, size * 0.75);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  ctx.restore();
}

function drawStarburst(ctx, cx, cy, points, rOuter, rInner, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i * Math.PI) / points - Math.PI * 0.5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function createPlayfieldArt(maxAnisotropy = 4) {
  // 1. Diffuse (Albedo) Playfield Artwork
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = ART_W;
  diffCanvas.height = ART_H;
  const dctx = diffCanvas.getContext('2d');
  dctx.save();
  scaleCoord(dctx, ART_W, ART_H);

  // Deep lacquered midnight-cobalt & obsidian wood base for vivid arcade insert contrast
  const bg = dctx.createRadialGradient(270, 250, 18, 276, 390, 440);
  bg.addColorStop(0, '#1e3a5c');
  bg.addColorStop(0.35, '#13243b');
  bg.addColorStop(0.72, '#0c1626');
  bg.addColorStop(1, '#1a0e08');
  dctx.fillStyle = bg;
  dctx.fillRect(0, 0, TABLE.width, TABLE.height);

  // Subtle woodgrain streaks under lacquer
  dctx.strokeStyle = 'rgba(244, 195, 118, 0.045)';
  dctx.lineWidth = 1.2;
  for (let x = 6; x < TABLE.playWidth; x += 9) {
    dctx.beginPath();
    dctx.moveTo(x, 0);
    dctx.bezierCurveTo(x + 8, 220, x - 8, 520, x + 3, TABLE.height);
    dctx.stroke();
  }

  // Warm mahogany & riveted copper frame trim behind outer arch
  dctx.fillStyle = '#311a0e';
  dctx.fillRect(508, 0, 44, TABLE.height);
  const shooterWood = dctx.createLinearGradient(508, 0, 548, 0);
  shooterWood.addColorStop(0, '#2a180d');
  shooterWood.addColorStop(0.5, '#59331b');
  shooterWood.addColorStop(1, '#231309');
  dctx.fillStyle = shooterWood;
  dctx.fillRect(508, 190, 40, 558);

  // Center Solar Compass Rose & Celestial Astrolabe Mural
  dctx.save();
  dctx.translate(276, 232);
  const solarWash = dctx.createRadialGradient(0, 0, 14, 0, 0, 210);
  solarWash.addColorStop(0, 'rgba(255, 185, 65, 0.35)');
  solarWash.addColorStop(0.45, 'rgba(218, 128, 48, 0.16)');
  solarWash.addColorStop(1, 'rgba(25, 45, 72, 0)');
  dctx.fillStyle = solarWash;
  dctx.beginPath();
  dctx.arc(0, 0, 210, 0, Math.PI * 2);
  dctx.fill();

  drawStarburst(dctx, 0, 0, 16, 172, 74, 'rgba(232, 166, 62, 0.14)', 'rgba(244, 207, 124, 0.42)');
  drawStarburst(dctx, 0, 0, 8, 115, 48, 'rgba(72, 205, 225, 0.12)', 'rgba(130, 236, 248, 0.45)');

  [62, 108, 148, 198, 246].forEach((rad, i) => {
    dctx.beginPath();
    dctx.arc(0, 0, rad, 0, Math.PI * 2);
    dctx.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
    dctx.strokeStyle = i % 2 === 0 ? 'rgba(244, 207, 124, 0.48)' : 'rgba(104, 218, 235, 0.35)';
    dctx.stroke();
  });

  for (let deg = 0; deg < 360; deg += 10) {
    const rad = (deg * Math.PI) / 180;
    const inner = deg % 30 === 0 ? 136 : 142;
    dctx.beginPath();
    dctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
    dctx.lineTo(Math.cos(rad) * 154, Math.sin(rad) * 154);
    dctx.lineWidth = deg % 30 === 0 ? 2 : 0.9;
    dctx.strokeStyle = 'rgba(244, 207, 124, 0.55)';
    dctx.stroke();
  }
  dctx.restore();

  // Mid-table Astrolabe Crest & Filigree above flippers
  dctx.save();
  dctx.translate(261, 488);
  const crestGrad = dctx.createRadialGradient(0, 0, 10, 0, 0, 140);
  crestGrad.addColorStop(0, 'rgba(244, 186, 86, 0.22)');
  crestGrad.addColorStop(0.6, 'rgba(54, 152, 178, 0.12)');
  crestGrad.addColorStop(1, 'rgba(16, 24, 38, 0)');
  dctx.fillStyle = crestGrad;
  dctx.beginPath();
  dctx.arc(0, 0, 140, 0, Math.PI * 2);
  dctx.fill();

  dctx.beginPath();
  dctx.ellipse(0, 0, 112, 74, 0, 0, Math.PI * 2);
  dctx.lineWidth = 2.4;
  dctx.strokeStyle = 'rgba(244, 207, 124, 0.58)';
  dctx.stroke();
  dctx.beginPath();
  dctx.ellipse(0, 0, 98, 62, 0, 0, Math.PI * 2);
  dctx.lineWidth = 1.2;
  dctx.strokeStyle = 'rgba(104, 224, 240, 0.45)';
  dctx.stroke();

  dctx.textAlign = 'center';
  dctx.fillStyle = '#f6d27e';
  dctx.font = 'bold 21px Georgia, serif';
  dctx.fillText('SOLSTICE FOUNDRY', 0, -4);
  dctx.fillStyle = '#8ce7f5';
  dctx.font = 'bold 9.5px system-ui, sans-serif';
  dctx.fillText('CLOCKWORK SOLAR OBSERVATORY', 0, 15);
  dctx.restore();

  // Painted Shot Lanes & Arch Accents
  const drawLaneStreak = (x1, y1, x2, y2, color) => {
    const g = dctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.save();
    dctx.beginPath();
    dctx.moveTo(x1, y1);
    dctx.lineTo(x2, y2);
    dctx.lineWidth = 28;
    dctx.lineCap = 'round';
    dctx.strokeStyle = g;
    dctx.stroke();
    dctx.restore();
  };
  drawLaneStreak(120, 290, 210, 440, 'rgba(67, 217, 232, 0.16)');
  drawLaneStreak(408, 280, 315, 440, 'rgba(255, 183, 50, 0.16)');
  drawLaneStreak(186, 355, 250, 470, 'rgba(75, 232, 141, 0.14)');

  // Shot labels painted clearly onto the lacquer with dark obsidian contrast halo
  dctx.save();
  dctx.textAlign = 'center';
  dctx.lineJoin = 'round';
  dctx.lineWidth = 4.5;
  dctx.strokeStyle = 'rgba(6, 10, 18, 0.94)';
  const drawCrispLabel = (txt, lx, ly, color) => {
    dctx.font = 'bold 10.5px system-ui, sans-serif';
    dctx.strokeText(txt, lx, ly);
    dctx.fillStyle = color;
    dctx.fillText(txt, lx, ly);
  };
  drawCrispLabel('ASTROLABE', 132, 294, '#b8f2ff');
  drawCrispLabel('FURNACE SPIRAL', 378, 286, '#ffe099');
  drawCrispLabel('ECLIPSE LOCK', 186, 376, '#a8fac8');
  dctx.restore();

  // Painted Arrow & Star Insert Outlines
  drawChevron(dctx, 134, 314, -0.45, 15, '#193544', '#6ee5f5');
  drawChevron(dctx, 394, 306, 0.45, 15, '#3b2814', '#f4cf7c');
  drawChevron(dctx, 186, 405, 0, 14, '#14332a', '#6bf0a6');
  drawChevron(dctx, 50, 304, 0, 13, '#3b2814', '#f4cf7c');

  // Painted S-O-L-A-R Target Backing Strip
  dctx.save();
  dctx.beginPath();
  dctx.moveTo(64, 346);
  dctx.lineTo(132, 472);
  dctx.lineWidth = 24;
  dctx.lineCap = 'round';
  dctx.strokeStyle = 'rgba(218, 128, 48, 0.25)';
  dctx.stroke();
  dctx.restore();

  // Multiplier Jewel Medallions (2X / 3X / 5X) & Inlane/Outlane Star Sockets
  [
    [224, 396, '2X', '#54e5f5'],
    [261, 414, '3X', '#ffd966'],
    [298, 396, '5X', '#ff8048'],
  ].forEach(([mx, my, label, col]) => {
    dctx.save();
    dctx.translate(mx, my);
    dctx.rotate(Math.PI * 0.25);
    dctx.fillStyle = '#152236';
    dctx.strokeStyle = col;
    dctx.lineWidth = 2;
    dctx.fillRect(-10, -10, 20, 20);
    dctx.strokeRect(-10, -10, 20, 20);
    dctx.rotate(-Math.PI * 0.25);
    dctx.fillStyle = col;
    dctx.font = 'bold 9px monospace';
    dctx.textAlign = 'center';
    dctx.textBaseline = 'middle';
    dctx.fillText(label, 0, 1);
    dctx.restore();
  });

  [
    [33, 548, '#4be88d'],
    [71, 548, '#54e5f5'],
    [451, 548, '#54e5f5'],
    [489, 548, '#ff8048'],
  ].forEach(([ix, iy, col]) => {
    drawStarburst(dctx, ix, iy, 5, 11, 5, '#122030', col);
  });

  // Lower Copper & Walnut Decorative Apron Plates
  const drawApronArt = (pts, label, xMid) => {
    drawPolygon(dctx, pts);
    const ag = dctx.createLinearGradient(0, 560, 0, 756);
    ag.addColorStop(0, '#4a2917');
    ag.addColorStop(1, '#22120a');
    dctx.fillStyle = ag;
    dctx.fill();
    dctx.lineWidth = 3;
    dctx.strokeStyle = '#d49d46';
    dctx.stroke();
    dctx.fillStyle = '#f4cf7c';
    dctx.font = 'bold 13px Georgia, serif';
    dctx.textAlign = 'center';
    dctx.fillText(label, xMid, 712);
  };
  drawApronArt([[0, 558], [26, 622], [184, 710], [184, 756], [0, 756]], 'SOLSTICE', 76);
  drawApronArt([[508, 558], [496, 622], [338, 710], [338, 756], [508, 756]], 'FOUNDRY', 432);

  // Crucible Kickback & Solar Save painted medallions
  dctx.save();
  dctx.fillStyle = '#1b3528';
  dctx.strokeStyle = '#4be88d';
  dctx.lineWidth = 2;
  dctx.beginPath();
  dctx.roundRect(17, 586, 32, 22, 4);
  dctx.fill();
  dctx.stroke();
  dctx.fillStyle = '#9ef5be';
  dctx.font = 'bold 8px system-ui, sans-serif';
  dctx.textAlign = 'center';
  dctx.fillText('KICK', 33, 620);

  drawStarburst(dctx, 261, 688, 8, 22, 11, '#3a2210', '#f4cf7c');
  dctx.restore();

  dctx.restore();

  // 2. Roughness Map (glossy lacquered playfield vs matte shooter wood & brushed trim)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = Math.round((512 * TABLE.height) / TABLE.width);
  const rctx = roughCanvas.getContext('2d');
  rctx.save();
  scaleCoord(rctx, roughCanvas.width, roughCanvas.height);
  rctx.fillStyle = '#242424'; // Smooth glossy clearcoat ~0.14
  rctx.fillRect(0, 0, TABLE.width, TABLE.height);
  rctx.fillStyle = '#666666'; // Brushed wood shooter lane
  rctx.fillRect(508, 190, 42, 558);
  rctx.restore();

  // 3. Bump Map (engraved rings, apron bevels, insert seams)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = Math.round((512 * TABLE.height) / TABLE.width);
  const bctx = bumpCanvas.getContext('2d');
  bctx.save();
  scaleCoord(bctx, bumpCanvas.width, bumpCanvas.height);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, TABLE.width, TABLE.height);
  bctx.strokeStyle = '#cfcfcf';
  bctx.lineWidth = 2.5;
  [62, 108, 148, 198, 246].forEach((rad) => {
    bctx.beginPath();
    bctx.arc(276, 232, rad, 0, Math.PI * 2);
    bctx.stroke();
  });
  bctx.restore();

  // 4. Dynamic Emissive Map for glowing under-glass inserts
  const emisCanvas = document.createElement('canvas');
  emisCanvas.width = EMIS_W;
  emisCanvas.height = EMIS_H;
  const ectx = emisCanvas.getContext('2d');

  const diffuseTexture = new THREE.CanvasTexture(diffCanvas);
  diffuseTexture.colorSpace = THREE.SRGBColorSpace;
  diffuseTexture.anisotropy = maxAnisotropy;

  const roughnessTexture = new THREE.CanvasTexture(roughCanvas);
  const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
  const emissiveTexture = new THREE.CanvasTexture(emisCanvas);
  emissiveTexture.colorSpace = THREE.SRGBColorSpace;

  let lastEmissiveKey = '';

  function updateEmissive(state) {
    const pulse = Math.round((0.65 + 0.35 * Math.sin(state.elapsed * 5.0)) * 10);
    const key = [
      pulse,
      state.table.rollovers.map((r) => (r.lit ? 1 : 0)).join(''),
      state.table.inlaneLanes.map((l) => (l.lit || l.flash > 0.1 ? 1 : 0)).join(''),
      state.table.dropTargets.map((d) => (d.up ? 1 : 0)).join(''),
      state.multiplier,
      state.lockLit ? 1 : 0,
      state.multiballActive ? 1 : 0,
      state.meltdownActive ? 1 : 0,
      state.ballSaveTimer > 0 ? 1 : 0,
      state.table.kickback.lit ? 1 : 0,
      state.table.ramps[0].flash > 0.1 ? 1 : 0,
      state.table.ramps[1].flash > 0.1 ? 1 : 0,
    ].join('|');
    if (key === lastEmissiveKey) return;
    lastEmissiveKey = key;

    const p = 0.6 + 0.4 * Math.sin(state.elapsed * 5.0);
    ectx.clearRect(0, 0, EMIS_W, EMIS_H);
    ectx.save();
    scaleCoord(ectx, EMIS_W, EMIS_H);

    // Ramp directional chevrons
    const rampGlow = state.multiballActive ? `rgba(255, 195, 65, ${0.75 + 0.25 * p})` : `rgba(67, 217, 232, ${0.65 + 0.3 * p})`;
    drawChevron(ectx, 134, 314, -0.45, 14, rampGlow, '#ffffff');
    drawChevron(ectx, 394, 306, 0.45, 14, state.multiballActive ? rampGlow : `rgba(255, 188, 58, ${0.65 + 0.3 * p})`, '#ffffff');
    drawChevron(ectx, 50, 304, 0, 12, `rgba(255, 188, 58, ${0.55 + 0.3 * p})`, null);

    // Eclipse Lock arrow + halo
    if (state.lockLit || state.multiballActive) {
      const lockCol = state.multiballActive ? '#ffb732' : '#43d9e8';
      drawChevron(ectx, 186, 405, 0, 13, lockCol, '#ffffff');
      ectx.beginPath();
      ectx.arc(186, 334, 23, 0, Math.PI * 2);
      ectx.lineWidth = 4;
      ectx.strokeStyle = lockCol;
      ectx.stroke();
    }

    // S-U-N Top Rollover Lamps & Inlane/Outlane Stars
    for (const r of state.table.rollovers) {
      if (r.lit || r.flash > 0.1 || state.skillShotTimer > 0) {
        ectx.beginPath();
        ectx.arc(r.x, r.y, 13, 0, Math.PI * 2);
        ectx.fillStyle = r.lit ? '#54e5f5' : `rgba(255, 200, 90, ${0.4 + 0.4 * p})`;
        ectx.fill();
      }
    }
    for (const lane of state.table.inlaneLanes) {
      const lit = lane.lit || lane.flash > 0.1;
      drawStarburst(
        ectx,
        lane.x,
        lane.y,
        5,
        11.5,
        5.5,
        lit ? (lane.kind === 'in' ? '#63f0ff' : '#52f59a') : 'rgba(255, 195, 70, 0.28)',
        lit ? '#ffffff' : null
      );
    }

    // Multiplier Jewel Diamonds (2X / 3X / 5X)
    [
      [224, 396, 2, '#54e5f5'],
      [261, 414, 3, '#ffd966'],
      [298, 396, 5, '#ff7840'],
    ].forEach(([mx, my, req, col]) => {
      if (state.multiplier >= req) {
        ectx.save();
        ectx.translate(mx, my);
        ectx.rotate(Math.PI * 0.25);
        ectx.fillStyle = col;
        ectx.fillRect(-9, -9, 18, 18);
        ectx.restore();
      }
    });

    // S-O-L-A-R Drop Target Inserts
    for (const dt of state.table.dropTargets) {
      const mx = (dt.x1 + dt.x2) * 0.5 + 16;
      const my = (dt.y1 + dt.y2) * 0.5 - 6;
      ectx.beginPath();
      ectx.arc(mx, my, 8.5, 0, Math.PI * 2);
      ectx.fillStyle = dt.up ? 'rgba(255, 183, 50, 0.35)' : '#4be88d';
      ectx.fill();
      ectx.fillStyle = dt.up ? '#ffe38c' : '#ffffff';
      ectx.font = 'bold 10px monospace';
      ectx.textAlign = 'center';
      ectx.textBaseline = 'middle';
      ectx.fillText(dt.letter, mx, my + 0.5);
    }

    // Solar Save Medallion & Kickback
    if (state.ballSaveTimer > 0 && !state.tilted) {
      drawStarburst(ectx, 261, 688, 8, 21, 10, `rgba(255, 195, 65, ${0.55 + 0.45 * p})`, '#ffffff');
    }
    if (state.table.kickback.lit) {
      ectx.fillStyle = '#4be88d';
      ectx.fillRect(18, 594, 30, 8);
    }

    // Center compass gentle warm underglow
    const glowCenter = ectx.createRadialGradient(276, 215, 8, 276, 215, 145);
    glowCenter.addColorStop(0, state.meltdownActive ? 'rgba(255, 120, 48, 0.5)' : state.multiballActive ? 'rgba(255, 195, 65, 0.38)' : 'rgba(67, 217, 232, 0.16)');
    glowCenter.addColorStop(1, 'rgba(0,0,0,0)');
    ectx.fillStyle = glowCenter;
    ectx.beginPath();
    ectx.arc(276, 215, 145, 0, Math.PI * 2);
    ectx.fill();

    ectx.restore();
    emissiveTexture.needsUpdate = true;
  }

  return {
    diffuseTexture,
    roughnessTexture,
    bumpTexture,
    emissiveTexture,
    updateEmissive,
  };
}
