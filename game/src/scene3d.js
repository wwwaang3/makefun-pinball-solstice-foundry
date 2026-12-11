// Full-bleed Three.js PBR cabinet: Art-Deco Eclipse backglass, live amber DMD, moody parlor backdrop, and dual-angle camera.

import * as THREE from '../vendor/three.module.min.js';
import { PALETTE, TABLE, WORLD3D, toWorldX, toWorldZ } from './config.js';
import { createPlayfieldArt } from './playfield-art.js';
import { createToys3D } from './toys3d.js';

function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x161d2e);

  const panels = [
    { pos: [0, 8, -3], size: [14, 0.25, 6], color: 0xffffff, intensity: 4.8 },
    { pos: [-8, 5, 2], size: [0.3, 6, 12], color: 0x54e8ff, intensity: 3.6 },
    { pos: [8, 5, 2], size: [0.3, 6, 12], color: 0xffc66e, intensity: 3.6 },
    { pos: [0, 7, 8], size: [12, 0.25, 5], color: 0xfff8eb, intensity: 4.0 },
    { pos: [0, -3, 0], size: [16, 0.2, 16], color: 0x26354d, intensity: 1.4 },
  ];
  for (const p of panels) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(p.size[0], p.size[1], p.size[2]),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(p.intensity) })
    );
    mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
    envScene.add(mesh);
  }
  const envTex = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  return envTex;
}

function buildBackboxTex() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Starlit twilight observatory sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 384);
  sky.addColorStop(0, '#070f22');
  sky.addColorStop(0.55, '#191d3b');
  sky.addColorStop(1, '#2b150e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 384);

  // Crisp stars & golden constellation lines
  ctx.fillStyle = '#fff3cf';
  for (let i = 0; i < 72; i++) {
    const sx = ((i * 197 + 43) % 980) + 22;
    const sy = ((i * 113 + 29) % 240) + 18;
    const sr = i % 5 === 0 ? 2.1 : 1.1;
    ctx.globalAlpha = i % 3 === 0 ? 0.9 : 0.45;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Blazing Total Solar Eclipse Corona in upper-center
  const ex = 512;
  const ey = 152;
  const corona = ctx.createRadialGradient(ex, ey, 34, ex, ey, 310);
  corona.addColorStop(0, 'rgba(255, 245, 200, 0.95)');
  corona.addColorStop(0.18, 'rgba(255, 180, 48, 0.8)');
  corona.addColorStop(0.45, 'rgba(220, 88, 28, 0.34)');
  corona.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = corona;
  ctx.fillRect(0, 0, 1024, 384);

  // 24 Art-Deco sunburst rays radiating behind eclipsed sun
  ctx.save();
  ctx.translate(ex, ey);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
    ctx.lineTo(Math.cos(a - 0.045) * 260, Math.sin(a - 0.045) * 260);
    ctx.lineTo(Math.cos(a + 0.045) * 260, Math.sin(a + 0.045) * 260);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 210, 102, 0.36)' : 'rgba(92, 224, 244, 0.16)';
    ctx.fill();
  }
  // Astrolabe brass rings around eclipse
  [84, 128, 178].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = idx === 1 ? 2.5 : 1.4;
    ctx.strokeStyle = idx === 1 ? 'rgba(246, 207, 116, 0.65)' : 'rgba(116, 232, 248, 0.4)';
    ctx.stroke();
  });
  // Dark eclipsed moon sphere + diamond-ring rim flare
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#090b12';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffdf8c';
  ctx.stroke();
  ctx.restore();

  // Flanking Art-Deco Brass Observatory Domes
  const drawDome = (dx) => {
    ctx.save();
    ctx.translate(dx, 260);
    ctx.fillStyle = '#1b141a';
    ctx.strokeStyle = '#d49d46';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -34, 62, Math.PI, 0);
    ctx.lineTo(66, 20);
    ctx.lineTo(-66, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Telescope slit & glowing warm arch windows
    ctx.fillStyle = '#ffb732';
    [-28, 0, 28].forEach((wx) => {
      ctx.fillRect(wx - 7, -14, 14, 22);
    });
    ctx.restore();
  };
  drawDome(148);
  drawDome(876);

  // Brass double border & crisp Art-Deco Title
  ctx.strokeStyle = '#eec774';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 1008, 368);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(124, 233, 247, 0.45)';
  ctx.strokeRect(20, 20, 984, 344);

  ctx.textAlign = 'center';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(7, 11, 20, 0.92)';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.strokeText('SOLSTICE FOUNDRY', 512, 82);
  ctx.fillStyle = '#ffe599';
  ctx.fillText('SOLSTICE FOUNDRY', 512, 82);

  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.strokeText('CLOCKWORK SOLAR OBSERVATORY', 512, 232);
  ctx.fillStyle = '#8ef0ff';
  ctx.fillText('CLOCKWORK SOLAR OBSERVATORY', 512, 232);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBackboxDmd() {
  const w = 512;
  const h = 88;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  let lastKey = '';
  function update(state) {
    const headline = (state.bannerTimer > 0 ? state.banner : state.lastCallout).toUpperCase();
    const scoreStr = state.score.toLocaleString('en-US');
    const key = `${headline}|${scoreStr}|${state.multiballActive ? 1 : 0}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.fillStyle = '#120903';
    ctx.fillRect(0, 0, w, h);

    // Subtle LED pixel-matrix grid background
    ctx.fillStyle = 'rgba(255, 145, 32, 0.08)';
    for (let y = 4; y < h; y += 6) {
      for (let x = 4; x < w; x += 6) {
        ctx.fillRect(x, y, 3, 3);
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = state.multiballActive ? '#ff5924' : '#ff9f1c';
    ctx.shadowBlur = 10;

    ctx.fillStyle = state.multiballActive ? '#ffd56b' : '#ffb833';
    ctx.font = 'bold 26px "SFMono-Regular", Menlo, monospace';
    ctx.fillText(headline.slice(0, 30), w * 0.5, 30);

    ctx.fillStyle = '#ff8524';
    ctx.font = 'bold 20px "SFMono-Regular", Menlo, monospace';
    ctx.fillText(`SCORE ${scoreStr}   |   BALL ${state.ballNumber}/3   |   ${state.multiplier}X`, w * 0.5, 64);
    ctx.shadowBlur = 0;

    // Dotted perforated mask lines for authentic amber DMD look
    ctx.fillStyle = 'rgba(10, 5, 1, 0.42)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);

    tex.needsUpdate = true;
  }

  return { tex, update };
}

function buildParlorFloorTex() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');

  // Rich dark mahogany wood-plank parlor floor fading smoothly into midnight shadow
  const base = ctx.createRadialGradient(512, 512, 30, 512, 512, 420);
  base.addColorStop(0, '#1e100a');
  base.addColorStop(0.35, '#120a09');
  base.addColorStop(0.72, '#09060b');
  base.addColorStop(1, '#06050a');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle wood plank seams & warm grain variations
  for (let x = 0; x < 1024; x += 64) {
    ctx.fillStyle = (x / 64) % 2 === 0 ? 'rgba(255, 178, 105, 0.02)' : 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(x, 0, 64, 1024);
    ctx.fillStyle = 'rgba(4, 2, 1, 0.55)';
    ctx.fillRect(x, 0, 2, 1024);
  }

  // Subtle brass astrolabe inlays hugging cabinet perimeter only
  ctx.strokeStyle = 'rgba(238, 199, 116, 0.16)';
  ctx.lineWidth = 1.6;
  [120, 165, 215].forEach((r) => {
    ctx.beginPath();
    ctx.arc(512, 512, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCabinetShell(scene, playfieldArt, dmd) {
  const cabinet = new THREE.Group();
  scene.add(cabinet);

  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x2c160b,
    roughness: 0.26,
    metalness: 0.14,
  });
  const trimBrassMat = new THREE.MeshStandardMaterial({
    color: 0xf7d074,
    roughness: 0.18,
    metalness: 0.92,
    envMapIntensity: 1.55,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e28,
    roughness: 0.35,
    metalness: 0.85,
  });

  // Main illustrated playfield deck
  const deckGeo = new THREE.PlaneGeometry(WORLD3D.width, WORLD3D.depth);
  const deckMat = new THREE.MeshPhysicalMaterial({
    map: playfieldArt.diffuseTexture,
    roughnessMap: playfieldArt.roughnessTexture,
    bumpMap: playfieldArt.bumpTexture,
    bumpScale: 0.018,
    emissiveMap: playfieldArt.emissiveTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.85,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
    metalness: 0.08,
  });
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.rotation.x = -Math.PI * 0.5;
  deckMesh.receiveShadow = true;
  cabinet.add(deckMesh);

  // Mahogany under-cabinet slab & glowing parlor underglow trim strips
  const slab = new THREE.Mesh(new THREE.BoxGeometry(WORLD3D.width + 0.95, 0.9, WORLD3D.depth + 0.7), walnutMat);
  slab.position.set(0, -0.46, 0);
  slab.receiveShadow = true;
  cabinet.add(slab);

  const underglowMat = new THREE.MeshBasicMaterial({ color: 0xff9b28 });
  [-1, 1].forEach((side) => {
    const wx = side * (WORLD3D.width * 0.5 + 0.24);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.35, WORLD3D.depth + 0.7), walnutMat);
    wall.position.set(wx, 0.52, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    cabinet.add(wall);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, WORLD3D.depth + 0.72), trimBrassMat);
    rail.position.set(wx - side * 0.06, 1.24, 0);
    rail.castShadow = true;
    cabinet.add(rail);

    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, WORLD3D.depth + 0.4), underglowMat);
    glowStrip.position.set(wx + side * 0.16, -0.84, 0);
    cabinet.add(glowStrip);

    for (let z = -6.0; z <= 6.0; z += 2.0) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), trimBrassMat);
      bolt.position.set(wx - side * 0.06, 1.3, z);
      cabinet.add(bolt);
    }
  });

  // Front brushed-brass lockdown bar & mahogany plinth
  const lockBar = new THREE.Mesh(new THREE.BoxGeometry(WORLD3D.width + 0.98, 0.42, 0.44), trimBrassMat);
  lockBar.position.set(0, 1.05, WORLD3D.depth * 0.5 + 0.2);
  lockBar.castShadow = true;
  cabinet.add(lockBar);

  const frontPlinth = new THREE.Mesh(new THREE.BoxGeometry(WORLD3D.width + 0.95, 1.1, 0.4), walnutMat);
  frontPlinth.position.set(0, 0.4, WORLD3D.depth * 0.5 + 0.18);
  cabinet.add(frontPlinth);

  // Tall Art-Deco Backbox + Illustrated Solar Eclipse Backglass + Live Amber DMD (elevated cleanly above Orrery)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(WORLD3D.width + 0.96, 4.78, 0.52), walnutMat);
  backWall.position.set(0, 2.38, -WORLD3D.depth * 0.5 - 0.26);
  cabinet.add(backWall);

  const marqueeTex = buildBackboxTex();
  const marquee = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD3D.width + 0.45, 2.32),
    new THREE.MeshStandardMaterial({
      map: marqueeTex,
      emissiveMap: marqueeTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.96,
      roughness: 0.22,
    })
  );
  marquee.position.set(0, 3.36, -WORLD3D.depth * 0.5 + 0.03);
  cabinet.add(marquee);

  // Embedded glowing amber Dot-Matrix Display across lower backglass
  const dmdBezel = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.9, 0.12), trimBrassMat);
  dmdBezel.position.set(0, 1.82, -WORLD3D.depth * 0.5 + 0.02);
  cabinet.add(dmdBezel);

  const dmdScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(6.55, 0.74),
    new THREE.MeshBasicMaterial({ map: dmd.tex })
  );
  dmdScreen.position.set(0, 1.82, -WORLD3D.depth * 0.5 + 0.09);
  cabinet.add(dmdScreen);

  const marqueeCrown = new THREE.Mesh(new THREE.BoxGeometry(WORLD3D.width + 0.75, 0.18, 0.2), trimBrassMat);
  marqueeCrown.position.set(0, 4.65, -WORLD3D.depth * 0.5 - 0.02);
  cabinet.add(marqueeCrown);

  // Subtle tempered playfield glass sheen
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD3D.width, WORLD3D.depth),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.03,
      depthWrite: false,
    })
  );
  glass.rotation.x = -Math.PI * 0.5;
  glass.position.y = 1.55;
  cabinet.add(glass);

  // Moody dark mahogany parlor floor fading seamlessly into vignette fog (zero horizon cutoff)
  const floorTex = buildParlorFloorTex();
  const studioFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.44, metalness: 0.14 })
  );
  studioFloor.rotation.x = -Math.PI * 0.5;
  studioFloor.position.y = -0.92;
  studioFloor.receiveShadow = true;
  cabinet.add(studioFloor);

  // Dark metal shooter trough cover lip at bottom-right
  const troughLip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.3), darkMetalMat);
  troughLip.position.set(toWorldX(TABLE.shooterCenterX), 0.14, toWorldZ(742));
  cabinet.add(troughLip);

  return { cabinet, underglowMat };
}

export function createScene3D(canvas, table) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06050a);
  scene.fog = new THREE.FogExp2(0x06050a, 0.048);

  const envTex = buildStudioEnvironment(renderer);
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(1, window.innerHeight), 0.2, 100);
  const baseCamPos = new THREE.Vector3(0, 10.55, 13.85);
  const baseLookAt = new THREE.Vector3(0, 1.05, -0.58);
  camera.position.copy(baseCamPos);
  camera.lookAt(baseLookAt);

  // Moody arcade parlor lighting
  const hemi = new THREE.HemisphereLight(0x6b9ee8, 0x33180b, 0.65);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe7c4, 1.72);
  keyLight.position.set(5.2, 14.2, 6.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -7.5;
  keyLight.shadow.camera.right = 7.5;
  keyLight.shadow.camera.top = 9.0;
  keyLight.shadow.camera.bottom = -9.0;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 32;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x4be0ff, 1.25);
  rimLight.position.set(-7.5, 8.5, -5.0);
  scene.add(rimLight);

  // Max 3 active dynamic PointLights for fast 60fps PBR shading
  const orreryLight = new THREE.PointLight(0xffb732, 3.0, 8.2, 1.5);
  orreryLight.position.set(toWorldX(279), 1.9, toWorldZ(210));
  scene.add(orreryLight);

  const bumperLight = new THREE.PointLight(0x43d9e8, 0.0, 6.0, 1.5);
  bumperLight.position.set(toWorldX(279), 0.85, toWorldZ(210));
  scene.add(bumperLight);

  const actionLight = new THREE.PointLight(0xffe08a, 1.5, 6.5, 1.5);
  actionLight.position.set(0, 0.95, 2.6);
  scene.add(actionLight);

  const maxAniso = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const playfieldArt = createPlayfieldArt(maxAniso);
  const dmd = createBackboxDmd();
  const shell = buildCabinetShell(scene, playfieldArt, dmd);
  const toys = createToys3D(scene, table);

  function resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', resize);

  const camTarget = new THREE.Vector3();
  const projVec = new THREE.Vector3();

  function projectToScreen(wx, wy, wz) {
    projVec.set(wx, wy, wz).project(camera);
    const visible = projVec.z >= -1 && projVec.z <= 1;
    return {
      x: (projVec.x * 0.5 + 0.5) * window.innerWidth,
      y: (-projVec.y * 0.5 + 0.5) * window.innerHeight,
      visible,
    };
  }

  function render(state) {
    playfieldArt.updateEmissive(state);
    dmd.update(state);
    toys.update(state);

    // Dynamic mood shift: crimson-solar overdrive during 3-Ball Eclipse Multiball!
    if (state.multiballActive) {
      scene.background.setHex(0x180509);
      scene.fog.color.setHex(0x180509);
      rimLight.color.setHex(0xff3e24);
      rimLight.intensity = 2.15;
      shell.underglowMat.color.setHex(0xff3618);
    } else {
      scene.background.setHex(0x06050a);
      scene.fog.color.setHex(0x06050a);
      rimLight.color.setHex(0x4be0ff);
      rimLight.intensity = 1.25;
      shell.underglowMat.color.setHex(0xff9b28);
    }

    let maxFlash = 0;
    let flashX = 279;
    let flashY = 210;
    let flashHex = 0xffb732;
    for (const b of state.table.bumpers) {
      if (b.flash > maxFlash) {
        maxFlash = b.flash;
        flashX = b.x;
        flashY = b.y;
        flashHex = b.color === 'amber' ? 0xffb732 : 0x43d9e8;
      }
    }
    bumperLight.position.set(toWorldX(flashX), 0.85, toWorldZ(flashY));
    bumperLight.color.setHex(flashHex);
    bumperLight.intensity = maxFlash * 5.8;

    orreryLight.intensity = state.meltdownActive ? 5.6 : state.multiballActive ? 4.6 : 2.8 + 0.4 * Math.sin(state.elapsed * 3.5);
    orreryLight.color.setHex(state.multiballActive ? 0xff702e : 0xffb732);

    const leadBall = state.balls[0];
    if (leadBall) {
      actionLight.position.set(toWorldX(leadBall.x), 0.95 + leadBall.zHeight * 0.9, toWorldZ(leadBall.y));
      actionLight.intensity = leadBall.zLayer === 1 ? 3.2 : 1.5;
      actionLight.color.setHex(leadBall.zLayer === 1 ? 0x43d9e8 : 0xffe08a);
    } else {
      actionLight.intensity = 1.1;
    }

    const shakeX = (state.nudge.shakeX || 0) * 0.025;
    const shakeY = (state.nudge.shakeY || 0) * 0.02;

    if (state.cameraPreset === 'actioncam') {
      if (camera.fov !== 44) {
        camera.fov = 44;
        camera.updateProjectionMatrix();
      }
      camera.position.set(-4.15 + shakeX, 4.95 + shakeY, 8.75);
      camTarget.set(0.35, 1.44, -1.75);
    } else {
      if (camera.fov !== 40) {
        camera.fov = 40;
        camera.updateProjectionMatrix();
      }
      const panX = leadBall ? toWorldX(leadBall.x) * 0.045 : 0;
      const panZ = leadBall ? toWorldZ(leadBall.y) * 0.035 : 0;
      camera.position.set(baseCamPos.x + panX + shakeX, baseCamPos.y + shakeY, baseCamPos.z + panZ);
      camTarget.set(baseLookAt.x + panX * 0.7, baseLookAt.y, baseLookAt.z + panZ * 0.5);
    }
    camera.lookAt(camTarget);

    renderer.render(scene, camera);
  }

  return {
    render,
    resize,
    projectToScreen,
    dispose() {
      window.removeEventListener('resize', resize);
      renderer.dispose();
    },
  };
}
