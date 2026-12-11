// 3D sculpted pinball hardware and toys: Solar Orrery, pop bumpers, copper wireform ramps, flippers, targets, and chrome balls.

import * as THREE from '../vendor/three.module.min.js';
import { PALETTE, TABLE, WORLD3D, toWorldLen, toWorldX, toWorldZ } from './config.js';

function createMaterials() {
  return {
    brass: new THREE.MeshStandardMaterial({
      color: PALETTE.brassBright,
      metalness: 0.9,
      roughness: 0.22,
      envMapIntensity: 1.35,
    }),
    brassDark: new THREE.MeshStandardMaterial({
      color: PALETTE.brassDark,
      metalness: 0.85,
      roughness: 0.36,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: PALETTE.copperBright,
      metalness: 0.92,
      roughness: 0.2,
      envMapIntensity: 1.4,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 1.0,
      roughness: 0.025,
      envMapIntensity: 2.3,
    }),
    rubberIvory: new THREE.MeshStandardMaterial({
      color: 0xfff3dc,
      roughness: 0.36,
      metalness: 0.05,
    }),
    rubberAmber: new THREE.MeshStandardMaterial({
      color: 0xffb732,
      emissive: 0x8a4500,
      emissiveIntensity: 0.45,
      roughness: 0.32,
      metalness: 0.08,
    }),
    rampDeckAmber: new THREE.MeshPhysicalMaterial({
      color: 0xffbe55,
      emissive: 0x422000,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.42,
      transmission: 0.25,
      side: THREE.DoubleSide,
    }),
    rampDeckCyan: new THREE.MeshPhysicalMaterial({
      color: 0x5be3f2,
      emissive: 0x063442,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.38,
      transmission: 0.25,
      side: THREE.DoubleSide,
    }),
  };
}

function buildSignCanvas(text, borderHex, textHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1c120b';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = textHex;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSolarOrrery(mats) {
  const root = new THREE.Group();
  const cx = toWorldX(279);
  const cz = toWorldZ(210);
  root.position.set(cx, 1.46, cz);

  // Curved brass gantry bridge anchoring Orrery cleanly to upper arch behind bumpers
  const gantryCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.46, toWorldZ(24) - cz),
    new THREE.Vector3(0, 0.25, toWorldZ(85) - cz),
    new THREE.Vector3(0, 0.56, 0),
    new THREE.Vector3(0, 0.0, 0),
  ]);
  const gantryMesh = new THREE.Mesh(new THREE.TubeGeometry(gantryCurve, 28, 0.052, 10, false), mats.brassDark);
  gantryMesh.castShadow = true;
  root.add(gantryMesh);

  const rings = [];
  const radii = [0.84, 0.67, 0.49];
  radii.forEach((rad, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.034, 12, 48), i === 1 ? mats.copper : mats.brass);
    ring.castShadow = true;
    root.add(ring);
    rings.push(ring);
  });

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffd773,
    emissive: 0xff9d1c,
    emissiveIntensity: 1.9,
    roughness: 0.18,
    metalness: 0.4,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), coreMat);
  root.add(core);

  // Two orbiting planet satellites on outer & mid gimbal rings
  const orb1 = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 10), mats.chrome);
  orb1.position.set(0.84, 0, 0);
  rings[0].add(orb1);

  const orb2Mat = new THREE.MeshStandardMaterial({ color: 0x5be3f2, emissive: 0x25b7cb, emissiveIntensity: 1.1 });
  const orb2 = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 10), orb2Mat);
  orb2.position.set(0, 0.67, 0);
  rings[1].add(orb2);

  return { root, rings, core, coreMat };
}

function buildBumpers(table, mats) {
  return table.bumpers.map((b) => {
    const group = new THREE.Group();
    group.position.set(toWorldX(b.x), 0, toWorldZ(b.y));
    const r = toWorldLen(b.r);
    const isAmber = b.color === 'amber';
    const baseHex = isAmber ? 0xffa822 : 0x26e6ff;

    // Vivid under-skirt neon glow ring
    const skirtMat = new THREE.MeshStandardMaterial({
      color: baseHex,
      emissive: baseHex,
      emissiveIntensity: 1.05,
      roughness: 0.16,
      metalness: 0.1,
      transparent: true,
      opacity: 0.95,
    });
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.98, r * 1.18, 0.12, 24), skirtMat);
    skirt.position.y = 0.06;
    skirt.castShadow = true;
    group.add(skirt);

    // Fluted dark bronze coil collar
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.64, r * 0.76, 0.24, 20), mats.brassDark);
    body.position.y = 0.22;
    body.castShadow = true;
    group.add(body);

    // Glowing glass arcade dome cap + brass crown bezel + bright inner bulb
    const domeMat = new THREE.MeshPhysicalMaterial({
      color: baseHex,
      emissive: baseHex,
      emissiveIntensity: 1.25,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.92,
    });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 1.02, 0.12, 24), domeMat);
    cap.position.y = 0.38;
    cap.castShadow = true;
    group.add(cap);

    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, 0.028, 8, 28), mats.brass);
    collarRing.rotation.x = Math.PI * 0.5;
    collarRing.position.y = 0.34;
    group.add(collarRing);

    const jewelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 2.0,
      roughness: 0.08,
    });
    const jewel = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 16, 12), jewelMat);
    jewel.scale.y = 0.55;
    jewel.position.y = 0.45;
    group.add(jewel);

    const waveMat = new THREE.MeshBasicMaterial({
      color: baseHex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wave = new THREE.Mesh(new THREE.RingGeometry(r * 0.9, r * 1.32, 32), waveMat);
    wave.rotation.x = -Math.PI * 0.5;
    wave.position.y = 0.03;
    group.add(wave);

    const haloMat = new THREE.MeshBasicMaterial({
      color: baseHex,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(new THREE.CircleGeometry(r * 1.45, 24), haloMat);
    halo.rotation.x = -Math.PI * 0.5;
    halo.position.y = 0.015;
    group.add(halo);

    return { data: b, group, skirt, skirtMat, domeMat, jewelMat, wave, waveMat, haloMat, baseHex };
  });
}

function buildRampMesh(ramp, mats) {
  const group = new THREE.Group();
  const isLeft = ramp.id === 'left';
  const pts3 = ramp.points.map((p) => new THREE.Vector3(toWorldX(p.x), 0.04 + p.z * WORLD3D.rampMaxLift, toWorldZ(p.y)));
  const curve = new THREE.CatmullRomCurve3(pts3, false, 'catmullrom', 0.35);

  const segs = 56;
  const halfW = 0.27;
  const leftRailPts = [];
  const rightRailPts = [];
  const deckPositions = [];
  const deckIndices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

    const lPt = p.clone().addScaledVector(side, halfW);
    const rPt = p.clone().addScaledVector(side, -halfW);
    deckPositions.push(lPt.x, lPt.y - 0.04, lPt.z, rPt.x, rPt.y - 0.04, rPt.z);

    leftRailPts.push(lPt.clone().add(new THREE.Vector3(0, 0.12, 0)));
    rightRailPts.push(rPt.clone().add(new THREE.Vector3(0, 0.12, 0)));

    if (i < segs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      deckIndices.push(a, b, c, b, d, c);
    }
  }

  // Translucent illuminated acrylic deck (primarily on left Astrolabe Ramp; subtle track on right)
  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(deckPositions, 3));
  deckGeo.setIndex(deckIndices);
  deckGeo.computeVertexNormals();
  const deckMesh = new THREE.Mesh(deckGeo, isLeft ? mats.rampDeckCyan : mats.rampDeckAmber);
  deckMesh.castShadow = true;
  group.add(deckMesh);

  // Dual copper tubular wireform rails
  const leftTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftRailPts), 52, 0.038, 8, false), mats.copper);
  const rightTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightRailPts), 52, 0.038, 8, false), mats.copper);
  leftTube.castShadow = true;
  rightTube.castShadow = true;
  group.add(leftTube, rightTube);

  // Brass wire cross-arches + vertical stanchion support posts
  for (let i = 3; i < segs - 2; i += 6) {
    const t = i / segs;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const lTop = p.clone().addScaledVector(side, halfW).add(new THREE.Vector3(0, 0.12, 0));
    const rTop = p.clone().addScaledVector(side, -halfW).add(new THREE.Vector3(0, 0.12, 0));
    const archPeak = p.clone().add(new THREE.Vector3(0, 0.34, 0));
    const archCurve = new THREE.QuadraticBezierCurve3(lTop, archPeak, rTop);
    const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 10, 0.022, 6, false), mats.brass);
    archMesh.castShadow = true;
    group.add(archMesh);

    if (i % 12 === 3 && p.y > 0.2) {
      const postHeight = lTop.y;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, postHeight, 8), mats.brassDark);
      post.position.set(lTop.x, postHeight * 0.5, lTop.z);
      post.castShadow = true;
      group.add(post);
    }
  }

  // Sculpted brass entrance archway sign
  const p0 = curve.getPoint(0.02);
  const t0 = curve.getTangent(0.02);
  const gateGroup = new THREE.Group();
  gateGroup.position.set(p0.x, 0.48, p0.z);
  gateGroup.rotation.y = Math.atan2(t0.x, t0.z);

  const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.56, 10), mats.brass);
  pillarL.position.set(-0.34, -0.2, 0);
  const pillarR = pillarL.clone();
  pillarR.position.set(0.34, -0.2, 0);
  const signTex = buildSignCanvas(isLeft ? 'ASTROLABE' : 'SPIRAL', isLeft ? '#43d9e8' : '#ffb732', '#ffe38c');
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.21, 0.05),
    new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.3 })
  );
  signMesh.position.y = 0.08;
  gateGroup.add(pillarL, pillarR, signMesh);
  group.add(gateGroup);

  // Animated LED chaser spheres + fixed micro-LED arch guide beacons along elevated rails
  const chasers = [];
  const chaserMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: isLeft ? 0x43d9e8 : 0xffb732,
    emissiveIntensity: 2.5,
  });
  for (let k = 0; k < 6; k++) {
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), chaserMat);
    group.add(ch);
    chasers.push({ mesh: ch, offset: k / 6 });
  }
  for (let k = 1; k < 8; k++) {
    const pt = curve.getPoint(k / 8);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), chaserMat);
    beacon.position.set(pt.x, pt.y + 0.34, pt.z);
    group.add(beacon);
  }

  return { ramp, group, curve, chasers, chaserMat };
}

function buildFlippers(table, mats) {
  return table.flippers.map((f) => {
    const group = new THREE.Group();
    group.position.set(toWorldX(f.px), 0, toWorldZ(f.py));

    const len = toWorldLen(f.length);
    const rb = toWorldLen(f.rBase);
    const rt = toWorldLen(f.rTip);

    // 2D shape in XY extruded vertically along Z, then rotated -90 deg X so extrusion lies along +Y
    const shape = new THREE.Shape();
    shape.absarc(0, 0, rb, Math.PI * 0.5, Math.PI * 1.5, false);
    shape.lineTo(len, -rt);
    shape.absarc(len, 0, rt, -Math.PI * 0.5, Math.PI * 0.5, false);
    shape.closePath();

    const rubberGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3 });
    rubberGeo.rotateX(Math.PI * 0.5);
    const rubber = new THREE.Mesh(rubberGeo, mats.rubberIvory);
    rubber.position.y = 0.28;
    rubber.castShadow = true;
    group.add(rubber);

    const core = new THREE.Mesh(new THREE.BoxGeometry(len * 0.85, 0.04, rb * 0.65), mats.brass);
    core.position.set(len * 0.44, 0.31, 0);
    group.add(core);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rb * 0.72, rb * 0.78, 0.34, 16), mats.brass);
    cap.position.y = 0.17;
    cap.castShadow = true;
    group.add(cap);

    group.rotation.y = -f.angle;
    return { data: f, group };
  });
}

function buildWallsAndPosts(table, mats) {
  const group = new THREE.Group();
  for (const w of table.walls) {
    const x1 = toWorldX(w.x1);
    const z1 = toWorldZ(w.y1);
    const x2 = toWorldX(w.x2);
    const z2 = toWorldZ(w.y2);
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const h = w.kind === 'wall' ? 0.38 : 0.28;
    const thick = w.kind === 'wall' ? 0.09 : 0.065;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len + thick * 0.6, h, thick), w.kind === 'wall' ? mats.brass : mats.chrome);
    mesh.position.set((x1 + x2) * 0.5, h * 0.5, (z1 + z2) * 0.5);
    mesh.rotation.y = -Math.atan2(dz, dx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  for (const p of table.posts) {
    const r = toWorldLen(p.r);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 1.1, 0.34, 14), mats.chrome);
    post.position.set(toWorldX(p.x), 0.17, toWorldZ(p.y));
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.65, r * 0.65, 0.06, 12), mats.brass);
    cap.position.set(toWorldX(p.x), 0.36, toWorldZ(p.y));
    group.add(post, cap);
  }

  // Top S-U-N overhead brass lane bridges
  const laneBridge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.05, 0.18), mats.brassDark);
  laneBridge.position.set(toWorldX(279), 0.34, toWorldZ(78));
  group.add(laneBridge);

  // Brass & dark-mahogany terrace sub-deck mounting plate under the Upper-Right Terrace Flipper
  const terraceMount = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.72, 0.07, 24),
    new THREE.MeshStandardMaterial({ color: 0x331b0e, roughness: 0.32, metalness: 0.25 })
  );
  terraceMount.position.set(toWorldX(456), 0.035, toWorldZ(368));
  terraceMount.receiveShadow = true;
  const terraceTrim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.025, 8, 32), mats.brass);
  terraceTrim.rotation.x = Math.PI * 0.5;
  terraceTrim.position.set(toWorldX(456), 0.07, toWorldZ(368));
  group.add(terraceMount, terraceTrim);

  return group;
}

function buildSlingshots(table, mats) {
  return table.slingshots.map((s) => {
    const x1 = toWorldX(s.x1);
    const z1 = toWorldZ(s.y1);
    const x2 = toWorldX(s.x2);
    const z2 = toWorldZ(s.y2);
    const len = Math.hypot(x2 - x1, z2 - z1);
    const mat = mats.rubberAmber.clone();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.24, 0.075), mat);
    mesh.position.set((x1 + x2) * 0.5, 0.16, (z1 + z2) * 0.5);
    mesh.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    mesh.castShadow = true;
    return { data: s, mesh, mat };
  });
}

function buildDropTargets(table, mats) {
  return table.dropTargets.map((dt) => {
    const x1 = toWorldX(dt.x1);
    const z1 = toWorldZ(dt.y1);
    const x2 = toWorldX(dt.x2);
    const z2 = toWorldZ(dt.y2);
    const len = Math.hypot(x2 - x1, z2 - z1);
    const group = new THREE.Group();
    group.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
    group.rotation.y = -Math.atan2(z2 - z1, x2 - x1);

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffd262,
      emissive: 0xd97300,
      emissiveIntensity: 1.05,
      roughness: 0.22,
      metalness: 0.35,
    });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(len * 0.9, 0.34, 0.085), mat);
    blade.position.y = 0.17;
    blade.castShadow = true;

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(len * 0.94, 0.05, 0.105), mats.brass);
    topCap.position.y = 0.35;
    blade.add(topCap);

    group.add(blade);
    return { data: dt, mesh: blade, mat };
  });
}

function buildInteractiveExtras(table, mats) {
  // Sculpted Left Orbit Turbine Spinner with chrome goalpost frame, neon sign bridge, and spin blur disc
  const spGroup = new THREE.Group();
  const spW = toWorldLen(table.spinner.x2 - table.spinner.x1);
  spGroup.position.set(toWorldX((table.spinner.x1 + table.spinner.x2) * 0.5), 0.36, toWorldZ(table.spinner.y));
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.6, 8), mats.chrome);
  postL.position.set(-spW * 0.44, -0.06, 0);
  const postR = postL.clone();
  postR.position.set(spW * 0.44, -0.06, 0);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, spW * 0.92, 8), mats.chrome);
  axle.rotation.z = Math.PI * 0.5;
  const vane = new THREE.Group();
  const bladeA = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 0.035), mats.brass);
  const bladeB = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.04, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xffb732, emissive: 0xff8800, emissiveIntensity: 1.1 })
  );
  vane.add(bladeA, bladeB);

  const blurMat = new THREE.MeshBasicMaterial({
    color: 0xffc84d,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const blurDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.68, 16), blurMat);
  blurDisc.rotation.z = Math.PI * 0.5;

  const spTex = buildSignCanvas('SPINNER', '#ffb732', '#ffe38c');
  const spSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.18, 0.05),
    new THREE.MeshStandardMaterial({ map: spTex, emissiveMap: spTex, emissive: 0xffffff, emissiveIntensity: 0.9 })
  );
  spSign.position.y = 0.3;
  spGroup.add(postL, postR, axle, vane, blurDisc, spSign);

  // Magnetic Eclipse Lock glowing saucer ring
  const lockGroup = new THREE.Group();
  lockGroup.position.set(toWorldX(table.lockPocket.x), 0.03, toWorldZ(table.lockPocket.y));
  const lockWell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.24, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: 0x050b14, roughness: 0.6 })
  );
  const lockHaloMat = new THREE.MeshStandardMaterial({
    color: 0x43d9e8,
    emissive: 0x43d9e8,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const lockHalo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 10, 32), lockHaloMat);
  lockHalo.rotation.x = Math.PI * 0.5;
  lockHalo.position.y = 0.04;
  lockGroup.add(lockWell, lockHalo);

  // Coiled Helical Brass Spring Plunger in shooter lane
  const plungerGroup = new THREE.Group();
  plungerGroup.position.set(toWorldX(TABLE.shooterCenterX), 0.2, toWorldZ(TABLE.plungerRestY));
  const striker = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 16), mats.copper);
  striker.rotation.x = Math.PI * 0.5;
  const springGroup = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.024, 8, 16), mats.brass);
    coil.position.z = 0.12 + i * 0.11;
    springGroup.add(coil);
  }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 10), mats.chrome);
  rod.rotation.x = Math.PI * 0.5;
  rod.position.z = 0.65;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), mats.brass);
  knob.position.z = 1.35;
  plungerGroup.add(striker, springGroup, rod, knob);

  return { spGroup, vane, blurMat, lockGroup, lockHaloMat, plungerGroup, springGroup, striker };
}

export function createToys3D(scene, table) {
  const mats = createMaterials();
  const root = new THREE.Group();
  scene.add(root);

  const orrery = buildSolarOrrery(mats);
  root.add(orrery.root);

  const bumpers = buildBumpers(table, mats);
  bumpers.forEach((b) => root.add(b.group));

  const ramps = table.ramps.map((r) => {
    const built = buildRampMesh(r, mats);
    root.add(built.group);
    return built;
  });

  const flippers = buildFlippers(table, mats);
  flippers.forEach((f) => root.add(f.group));

  root.add(buildWallsAndPosts(table, mats));

  const slingshots = buildSlingshots(table, mats);
  slingshots.forEach((s) => root.add(s.mesh));

  const dropTargets = buildDropTargets(table, mats);
  dropTargets.forEach((dt) => root.add(dt.mesh.parent));

  const extras = buildInteractiveExtras(table, mats);
  root.add(extras.spGroup, extras.lockGroup, extras.plungerGroup);

  // Mirror-chrome steel pinball pool (up to 4 balls) + rim halos + bright additive comet trails
  const ballPool = [];
  const ballGeo = new THREE.SphereGeometry(WORLD3D.ballRadius * 1.24, 28, 20);
  const haloBallGeo = new THREE.SphereGeometry(WORLD3D.ballRadius * 1.56, 16, 12);
  const trailGeo = new THREE.SphereGeometry(WORLD3D.ballRadius * 0.88, 10, 8);
  for (let i = 0; i < 4; i++) {
    const mesh = new THREE.Mesh(ballGeo, mats.chrome);
    mesh.castShadow = true;
    mesh.visible = false;
    root.add(mesh);

    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xffd066,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const aura = new THREE.Mesh(haloBallGeo, auraMat);
    aura.visible = false;
    root.add(aura);

    const trailMeshes = [];
    for (let t = 0; t < 12; t++) {
      const tm = new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffc857,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      tm.visible = false;
      root.add(tm);
      trailMeshes.push(tm);
    }
    ballPool.push({ mesh, aura, auraMat, trailMeshes });
  }

  // Pooled 3D elongated spark shards
  const sparkPool = [];
  const sparkGeo = new THREE.BoxGeometry(0.045, 0.045, 0.24);
  for (let i = 0; i < 64; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffd066,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(sparkGeo, mat);
    mesh.visible = false;
    root.add(mesh);
    sparkPool.push({ mesh, mat });
  }

  function update(state) {
    const t = state.elapsed;
    const speedBoost = state.meltdownActive ? 3.4 : state.multiballActive ? 2.2 : 1.0;
    orrery.rings[0].rotation.x = t * 0.55 * speedBoost;
    orrery.rings[0].rotation.y = t * 0.72 * speedBoost;
    orrery.rings[1].rotation.y = -t * 0.95 * speedBoost;
    orrery.rings[1].rotation.z = t * 0.48 * speedBoost;
    orrery.rings[2].rotation.x = -t * 1.15 * speedBoost;
    orrery.coreMat.emissiveIntensity = state.meltdownActive ? 3.2 : state.multiballActive ? 2.6 : 1.65 + 0.35 * Math.sin(t * 4);
    orrery.core.scale.setScalar(state.multiballActive ? 1.15 + 0.08 * Math.sin(t * 8) : 1.0);

    // Pop bumpers reactive glowing dome, halo, & expanding ground shockwave
    for (const b of bumpers) {
      const f = b.data.flash;
      b.skirt.position.y = 0.06 - f * 0.035;
      b.skirtMat.emissiveIntensity = 1.15 + f * 3.8;
      b.domeMat.emissiveIntensity = 1.3 + f * 3.4;
      b.jewelMat.emissiveIntensity = 2.0 + f * 3.0;
      b.haloMat.opacity = 0.25 + f * 0.65;
      if (b.data.ring > 0.02) {
        const sc = 1.0 + (1.0 - b.data.ring) * 2.15;
        b.wave.scale.setScalar(sc);
        b.waveMat.opacity = b.data.ring * 0.95;
      } else {
        b.waveMat.opacity = 0;
      }
    }

    // Ramp LED chasers
    for (const r of ramps) {
      const flash = r.ramp.flash;
      r.chaserMat.emissiveIntensity = 1.6 + flash * 2.5 + (state.multiballActive ? 0.8 : 0);
      for (const ch of r.chasers) {
        const raw = ch.offset + Math.max(0, t) * (0.45 + flash * 0.9);
        const u = ((raw % 1) + 1) % 1;
        const pt = r.curve.getPoint(u);
        ch.mesh.position.set(pt.x, pt.y + 0.13, pt.z);
      }
    }

    // Flippers
    for (const f of flippers) {
      f.group.rotation.y = -f.data.angle;
    }

    // Slingshots flash
    for (const s of slingshots) {
      s.mat.emissiveIntensity = 0.45 + s.data.flash * 2.6;
    }

    // S-O-L-A-R physical drop targets
    for (const dt of dropTargets) {
      const targetY = dt.data.up ? 0.17 : -0.14;
      dt.mesh.position.y += (targetY - dt.mesh.position.y) * 0.45;
      dt.mat.emissiveIntensity = dt.data.up ? 0.75 + dt.data.flash * 2.0 : 0.1;
    }

    // Turbine spinner rotor + speed-blur glow disc & Eclipse lock halo
    extras.vane.rotation.x = state.table.spinner.angle;
    extras.blurMat.opacity = Math.min(0.68, state.table.spinner.spinVel * 0.026);
    extras.lockHaloMat.emissiveIntensity = state.multiballActive ? 2.5 : state.lockLit ? 1.4 + 0.6 * Math.sin(t * 5) : 0.4;
    extras.lockHaloMat.color.setHex(state.multiballActive ? 0xffb732 : 0x43d9e8);
    extras.lockHaloMat.emissive.setHex(state.multiballActive ? 0xffb732 : 0x43d9e8);

    // Coiled spring plunger compression
    const pullZ = toWorldLen(state.plunger.pull * TABLE.plungerMaxPull);
    extras.striker.position.z = pullZ;
    extras.springGroup.position.z = pullZ;
    extras.springGroup.scale.z = Math.max(0.32, 1.0 - state.plunger.pull * 0.65);

    // Chrome balls, additive glow rims & luminous comet trails
    for (let i = 0; i < ballPool.length; i++) {
      const slot = ballPool[i];
      const ball = state.balls[i];
      if (!ball) {
        slot.mesh.visible = false;
        slot.aura.visible = false;
        slot.trailMeshes.forEach((tm) => {
          tm.visible = false;
        });
        continue;
      }
      const bx = toWorldX(ball.x);
      const by = WORLD3D.ballRadius + ball.zHeight * WORLD3D.rampMaxLift;
      const bz = toWorldZ(ball.y);
      slot.mesh.visible = true;
      slot.mesh.position.set(bx, by, bz);

      slot.aura.visible = !ball.inShooter;
      slot.aura.position.set(bx, by, bz);
      slot.auraMat.color.setHex(ball.zLayer === 1 ? 0x43ebff : 0xffcb4d);
      slot.auraMat.opacity = ball.zLayer === 1 ? 0.32 : 0.22;

      for (let ti = 0; ti < slot.trailMeshes.length; ti++) {
        const tm = slot.trailMeshes[ti];
        const pt = ball.trail[ti + 1];
        if (!pt) {
          tm.visible = false;
          continue;
        }
        const frac = 1 - ti / slot.trailMeshes.length;
        tm.visible = true;
        tm.position.set(toWorldX(pt.x), WORLD3D.ballRadius + (pt.z || 0) * WORLD3D.rampMaxLift, toWorldZ(pt.y));
        tm.scale.setScalar(0.3 + 0.72 * frac);
        tm.material.color.setHex(ball.zLayer === 1 ? 0x3ceeff : 0xffbd38);
        tm.material.opacity = frac * (ball.zLayer === 1 ? 0.8 : 0.58);
      }
    }

    // 3D elongated spark burst pool
    for (let i = 0; i < sparkPool.length; i++) {
      const sp = sparkPool[i];
      const data = state.sparks[i];
      if (!data) {
        sp.mesh.visible = false;
        continue;
      }
      sp.mesh.visible = true;
      sp.mesh.position.set(toWorldX(data.x), 0.28 + (data.life / data.maxLife) * 0.5, toWorldZ(data.y));
      sp.mesh.rotation.y = -Math.atan2(data.vy, data.vx) + Math.PI * 0.5;
      sp.mat.color.set(data.color);
      sp.mat.opacity = Math.max(0, data.life / data.maxLife);
    }
  }

  return { update, orrery };
}
