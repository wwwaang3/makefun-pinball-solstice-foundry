// Full-bleed Three.js PBR WebGL cabinet renderer: studio environment lighting, bevel walnut shell, backbox marquee, and dynamic camera.

import * as THREE from '../vendor/three.module.min.js';
import { PALETTE, TABLE, WORLD3D, toWorldX, toWorldZ } from './config.js';
import { createPlayfieldArt } from './playfield-art.js';
import { createToys3D } from './toys3d.js';

function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x101522);

  const panels = [
    { pos: [0, 8, -3], size: [14, 0.25, 6], color: 0xffffff, intensity: 4.5 },
    { pos: [-8, 5, 2], size: [0.3, 6, 12], color: 0x4de3ff, intensity: 3.4 },
    { pos: [8, 5, 2], size: [0.3, 6, 12], color: 0xffc066, intensity: 3.4 },
    { pos: [0, 7, 8], size: [12, 0.25, 5], color: 0xfff8eb, intensity: 3.8 },
    { pos: [0, -3, 0], size: [16, 0.2, 16], color: 0x1b273a, intensity: 1.2 },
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
  c.height = 256;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#1e2c44');
  bg.addColorStop(0.5, '#131d2e');
  bg.addColorStop(1, '#26170e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 256);

  // Brass radial sunburst behind emblem
  const rg = ctx.createRadialGradient(512, 130, 12, 512, 130, 380);
  rg.addColorStop(0, 'rgba(255, 195, 70, 0.45)');
  rg.addColorStop(0.5, 'rgba(67, 217, 232, 0.16)');
  rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#eec774';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 1004, 236);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 228, 163, 0.5)';
  ctx.strokeRect(20, 20, 984, 216);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe38c';
  ctx.font = 'bold 62px Georgia, serif';
  ctx.fillText('SOLSTICE FOUNDRY', 512, 108);
  ctx.fillStyle = '#7ce9f7';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('CLOCKWORK SOLAR OBSERVATORY PINBALL', 512, 168);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildStudioFloorTex() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(512, 500, 30, 512, 500, 490);
  g.addColorStop(0, '#181422');
  g.addColorStop(0.45, '#0c101c');
  g.addColorStop(1, '#060911');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = 'rgba(238, 199, 116, 0.10)';
  ctx.lineWidth = 1.6;
  [185, 265, 345, 425].forEach((r) => {
    ctx.beginPath();
    ctx.arc(512, 500, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24;
    ctx.beginPath();
    ctx.moveTo(512 + Math.cos(a) * 160, 500 + Math.sin(a) * 160);
    ctx.lineTo(512 + Math.cos(a) * 440, 500 + Math.sin(a) * 440);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCabinetShell(scene, playfieldArt) {
  const cabinet = new THREE.Group();
  scene.add(cabinet);

  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x26140b,
    roughness: 0.28,
    metalness: 0.14,
  });
  const trimBrassMat = new THREE.MeshStandardMaterial({
    color: 0xf6cf74,
    roughness: 0.2,
    metalness: 0.92,
    envMapIntensity: 1.5,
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
    bumpScale: 0.015,
    emissiveMap: playfieldArt.emissiveTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.55,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    metalness: 0.08,
  });
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.rotation.x = -Math.PI * 0.5;
  deckMesh.receiveShadow = true;
  cabinet.add(deckMesh);

  // Under-cabinet mahogany base slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(WORLD3D.width + 0.95, 0.9, WORLD3D.depth + 0.7), walnutMat);
  slab.position.set(0, -0.46, 0);
  slab.receiveShadow = true;
  cabinet.add(slab);

  // Left and Right beveled walnut cabinet sidewalls + brass top rails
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

    // Brass cabinet rail rivets
    for (let z = -6.0; z <= 6.0; z += 2.0) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), trimBrassMat);
      bolt.position.set(wx - side * 0.06, 1.3, z);
      cabinet.add(bolt);
    }
  });

  // Front brushed-brass lockdown bar & dark metal shooter apron cover
  const lockBar = new THREE.Mesh(new THREE.BoxGeometry(WORLD3D.width + 0.98, 0.42, 0.44), trimBrassMat);
  lockBar.position.set(0, 1.05, WORLD3D.depth * 0.5 + 0.2);
  lockBar.castShadow = true;
  cabinet.add(lockBar);

  const frontPlinth = new THREE.Mesh(new THREE.BoxGeometry(WORLD3D.width + 0.95, 1.1, 0.4), walnutMat);
  frontPlinth.position.set(0, 0.4, WORLD3D.depth * 0.5 + 0.18);
  cabinet.add(frontPlinth);

  // Rear Backbox Header raised cleanly above upper playfield wall so full subtitle reads clearly
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(WORLD3D.width + 0.96, 3.8, 0.5), walnutMat);
  backWall.position.set(0, 1.85, -WORLD3D.depth * 0.5 - 0.26);
  cabinet.add(backWall);

  const marqueeTex = buildBackboxTex();
  const marquee = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD3D.width + 0.3, 1.82),
    new THREE.MeshStandardMaterial({
      map: marqueeTex,
      emissiveMap: marqueeTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.78,
      roughness: 0.24,
    })
  );
  marquee.position.set(0, 2.38, -WORLD3D.depth * 0.5 + 0.04);
  marquee.rotation.x = 0;
  cabinet.add(marquee);

  const marqueeFrame = new THREE.Mesh(new THREE.BoxGeometry(WORLD3D.width + 0.65, 0.14, 0.14), trimBrassMat);
  marqueeFrame.position.set(0, 3.34, -WORLD3D.depth * 0.5 - 0.04);
  cabinet.add(marqueeFrame);

  // Subtle tempered playfield glass sheen (kept ultra delicate so artwork pops!)
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD3D.width, WORLD3D.depth),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.06,
      metalness: 0.05,
      transparent: true,
      opacity: 0.035,
      depthWrite: false,
    })
  );
  glass.rotation.x = -Math.PI * 0.5;
  glass.position.y = 1.55;
  cabinet.add(glass);

  // Atmospheric radial observatory dais fading seamlessly into midnight sky
  const floorTex = buildStudioFloorTex();
  const studioFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 58),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82, metalness: 0.08 })
  );
  studioFloor.rotation.x = -Math.PI * 0.5;
  studioFloor.position.y = -0.92;
  studioFloor.receiveShadow = true;
  cabinet.add(studioFloor);

  // Dark metal shooter trough cover lip at bottom-right
  const troughLip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.3), darkMetalMat);
  troughLip.position.set(toWorldX(TABLE.shooterCenterX), 0.14, toWorldZ(742));
  cabinet.add(troughLip);

  return cabinet;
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
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070a13);
  scene.fog = new THREE.FogExp2(0x070a13, 0.036);

  const envTex = buildStudioEnvironment(renderer);
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(1, window.innerHeight), 0.2, 80);
  const baseCamPos = new THREE.Vector3(0, 10.65, 14.15);
  const baseLookAt = new THREE.Vector3(0, 0.72, -0.38);
  camera.position.copy(baseCamPos);
  camera.lookAt(baseLookAt);

  // Dramatic dark-arcade lighting: low hemisphere fill so glowing inserts & specular rims punch out
  const hemi = new THREE.HemisphereLight(0x6da4e8, 0x261208, 0.62);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe8c6, 1.75);
  keyLight.position.set(5.2, 14.0, 6.2);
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

  const rimLight = new THREE.DirectionalLight(0x4ee0ff, 1.18);
  rimLight.position.set(-7.5, 8.5, -5.0);
  scene.add(rimLight);

  // Max 3 active dynamic PointLights for clean cross-GPU performance
  const orreryLight = new THREE.PointLight(0xffb732, 2.8, 7.5, 1.6);
  orreryLight.position.set(toWorldX(279), 1.9, toWorldZ(210));
  scene.add(orreryLight);

  const bumperLight = new THREE.PointLight(0x43d9e8, 0.0, 5.5, 1.6);
  bumperLight.position.set(toWorldX(279), 0.75, toWorldZ(210));
  scene.add(bumperLight);

  const actionLight = new THREE.PointLight(0xffe08a, 1.4, 6.2, 1.6);
  actionLight.position.set(0, 0.9, 2.6);
  scene.add(actionLight);

  const maxAniso = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const playfieldArt = createPlayfieldArt(maxAniso);
  buildCabinetShell(scene, playfieldArt);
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

  function render(state) {
    playfieldArt.updateEmissive(state);
    toys.update(state);

    // Dynamic accent lights synced to gameplay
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
    bumperLight.position.set(toWorldX(flashX), 0.75, toWorldZ(flashY));
    bumperLight.color.setHex(flashHex);
    bumperLight.intensity = maxFlash * 5.2;

    orreryLight.intensity = state.meltdownActive ? 5.2 : state.multiballActive ? 4.2 : 2.6 + 0.4 * Math.sin(state.elapsed * 3.5);
    orreryLight.color.setHex(state.meltdownActive ? 0xff6b35 : 0xffb732);

    const leadBall = state.balls[0];
    if (leadBall) {
      actionLight.position.set(toWorldX(leadBall.x), 0.95 + leadBall.zHeight * 0.9, toWorldZ(leadBall.y));
      actionLight.intensity = leadBall.zLayer === 1 ? 3.0 : 1.35;
      actionLight.color.setHex(leadBall.zLayer === 1 ? 0x43d9e8 : 0xffe08a);
    } else {
      actionLight.intensity = 1.0;
    }

    // Subtle dynamic camera follow + Spacebar physical nudge screen jolt
    const panX = leadBall ? toWorldX(leadBall.x) * 0.045 : 0;
    const panZ = leadBall ? toWorldZ(leadBall.y) * 0.035 : 0;
    const shakeX = (state.nudge.shakeX || 0) * 0.025;
    const shakeY = (state.nudge.shakeY || 0) * 0.02;

    camera.position.set(baseCamPos.x + panX + shakeX, baseCamPos.y + shakeY, baseCamPos.z + panZ);
    camTarget.set(baseLookAt.x + panX * 0.7, baseLookAt.y, baseLookAt.z + panZ * 0.5);
    camera.lookAt(camTarget);

    renderer.render(scene, camera);
  }

  return {
    render,
    resize,
    dispose() {
      window.removeEventListener('resize', resize);
      renderer.dispose();
    },
  };
}
