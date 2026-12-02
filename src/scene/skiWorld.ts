import * as THREE from 'three';
import {
  AiSkierState,
  SKI_BASE_SPAWN,
  SKI_CONNECTOR_ZONE,
  SKI_LIFT_BOTTOM,
  SKI_LIFT_TOP,
  SKI_RACE_FINISH_Z,
  SKI_RACE_RACERS,
  SKI_RAMPS,
  SKI_SLALOM_GATES,
  SKI_SLOPE_BOUNDS,
  SkiRacerConfig,
  getSkiGroundY,
  getSkiRunCenterX,
  getSkiSlopeNormalizedZ,
  getSkiTerrainBaseY,
} from '../game/skiPhysics';

export interface SkiWorldSystem {
  group: THREE.Group;
  update: (elapsed: number) => void;
  syncRacers: (racers: AiSkierState[], elapsed: number) => void;
  setStartLights: (state: 'off' | 'red' | 'amber' | 'green') => void;
  setCheckpointBeacon: (x: number | null, z?: number) => void;
  dispose: () => void;
}

function createSkiSignTex(title: string, sub: string, bg: string, accent = '#fbbf24'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#fefce8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText(title, 256, 56);
  ctx.fillStyle = accent;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(sub, 256, 110);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckeredTex(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const size = 24;
  for (let y = 0; y < 96; y += size) {
    for (let x = 0; x < 512; x += size) {
      const dark = ((x / size + y / size) | 0) % 2 === 0;
      ctx.fillStyle = dark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(x, y, size, size);
    }
  }
  ctx.fillStyle = 'rgba(225, 29, 72, 0.88)';
  ctx.fillRect(116, 20, 280, 56);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.strokeRect(116, 20, 280, 56);
  ctx.fillStyle = '#fefce8';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARRIVÉE · MONT BONBON', 256, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface SkierRivalHandle {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftPole: THREE.Mesh;
  rightPole: THREE.Mesh;
}

function buildRivalSkierMesh(
  cfg: SkiRacerConfig,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): SkierRivalHandle {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const suitMat = trackMat(new THREE.MeshStandardMaterial({ color: cfg.suitColor, roughness: 0.45 }));
  const accentMat = trackMat(new THREE.MeshStandardMaterial({ color: cfg.accentColor, roughness: 0.35, metalness: 0.25 }));
  const skiMat = trackMat(new THREE.MeshStandardMaterial({ color: cfg.skiColor, roughness: 0.28, metalness: 0.45 }));
  const darkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde2c8, roughness: 0.72 }));

  for (const sx of [-0.18, 0.18]) {
    const ski = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.05, 1.85)), skiMat);
    ski.position.set(sx, 0.03, 0.06);
    bodyGroup.add(ski);
    const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.26, 0.3)), darkMat);
    boot.position.set(sx, 0.16, -0.02);
    bodyGroup.add(boot);
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.075, 0.52, 8)), suitMat);
    leg.position.set(sx, 0.5, 0);
    bodyGroup.add(leg);
  }

  const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.66, 0.32)), suitMat);
  torso.position.set(0, 1.05, 0.04);
  torso.rotation.x = 0.24;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const bib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.36, 0.35)), accentMat);
  bib.position.set(0, 1.03, 0.04);
  bib.rotation.x = 0.24;
  bodyGroup.add(bib);

  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.21, 12, 10)), skinMat);
  head.position.set(0, 1.54, 0.14);
  bodyGroup.add(head);

  const helmet = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.23, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    accentMat,
  );
  helmet.position.set(0, 1.58, 0.13);
  bodyGroup.add(helmet);

  const goggles = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.1, 0.12)), darkMat);
  goggles.position.set(0, 1.55, 0.32);
  bodyGroup.add(goggles);

  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.08, 6));
  const leftPole = new THREE.Mesh(poleGeo, darkMat);
  leftPole.position.set(-0.34, 0.72, -0.08);
  leftPole.rotation.x = -0.58;
  bodyGroup.add(leftPole);

  const rightPole = new THREE.Mesh(poleGeo, darkMat);
  rightPole.position.set(0.34, 0.72, -0.08);
  rightPole.rotation.x = -0.58;
  bodyGroup.add(rightPole);

  return { root, bodyGroup, leftPole, rightPole };
}

export function buildSkiWorld(): SkiWorldSystem {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const terrainSnowMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.04,
      flatShading: true,
    }),
  );
  const snowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72, metalness: 0.04, flatShading: true }));
  const snowIceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.32, metalness: 0.14 }));
  const ridgeRockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88, flatShading: true }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.82 }));
  const crimsonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.42 }));
  const blueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 }));
  const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.75 }));
  const pineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.78, flatShading: true }));
  const darkSlateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }));
  const glowWarmMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 1.15, roughness: 0.25 }),
  );
  const lightRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0.1 }));
  const lightAmberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0xf59e0b, emissiveIntensity: 0.1 }));
  const lightGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x052e16, emissive: 0x22c55e, emissiveIntensity: 0.1 }));

  // --- 1. Terrain alpin géant 180m x 358m sculpté & coloré par piste ---
  const segX = 76;
  const segZ = 136;
  const minX = SKI_SLOPE_BOUNDS.minX - 18;
  const maxX = SKI_SLOPE_BOUNDS.maxX + 8;
  const minZ = SKI_SLOPE_BOUNDS.minZ - 16;
  const maxZ = SKI_SLOPE_BOUNDS.maxZ + 10;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;

  const terrainGeo = trackGeo(new THREE.PlaneGeometry(spanX, spanZ, segX, segZ));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);

  const cPowder = new THREE.Color(0xf1f5f9);
  const cBleue = new THREE.Color(0xdbeafe);
  const cRouge = new THREE.Color(0xf8fafc);
  const cRougeTrim = new THREE.Color(0xfecdd3);
  const cNoire = new THREE.Color(0xcbd5e1);
  const cRock = new THREE.Color(0x64748b);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const lz = posAttr.getZ(i);
    const wx = (minX + maxX) * 0.5 + lx;
    const wz = (minZ + maxZ) * 0.5 + lz;

    const clampedX = Math.max(SKI_SLOPE_BOUNDS.minX, Math.min(SKI_SLOPE_BOUNDS.maxX, wx));
    const clampedZ = Math.max(SKI_SLOPE_BOUNDS.minZ, Math.min(SKI_SLOPE_BOUNDS.maxZ, wz));
    let wy = getSkiTerrainBaseY(clampedX, clampedZ);

    let isOuterCliff = false;
    if (wx < SKI_SLOPE_BOUNDS.minX) {
      wy += (SKI_SLOPE_BOUNDS.minX - wx) * 0.92;
      isOuterCliff = true;
    } else if (wx > SKI_SLOPE_BOUNDS.maxX && wz < 88) {
      wy += (wx - SKI_SLOPE_BOUNDS.maxX) * 0.65;
      isOuterCliff = wx > SKI_SLOPE_BOUNDS.maxX + 2.5;
    }
    if (wz < SKI_SLOPE_BOUNDS.minZ) {
      wy += (SKI_SLOPE_BOUNDS.minZ - wz) * 0.68;
      isOuterCliff = true;
    }
    posAttr.setXYZ(i, wx, wy, wz);

    // Couleur de piste par géométrie des traces
    const slopeT = getSkiSlopeNormalizedZ(wz);
    if (isOuterCliff && wy > 20) {
      tmpColor.copy(cRock).lerp(cPowder, 0.35);
    } else if (wz >= SKI_SLOPE_BOUNDS.summitEndZ && wz <= SKI_SLOPE_BOUNDS.baseStartZ) {
      const dNoire = Math.abs(wx - getSkiRunCenterX('noire', wz));
      const dRouge = Math.abs(wx - getSkiRunCenterX('rouge', wz));
      const dBleue = Math.abs(wx - getSkiRunCenterX('bleue', wz));

      if (dRouge <= 21) {
        tmpColor.copy(dRouge > 17 ? cRougeTrim : cRouge);
      } else if (dBleue <= 18) {
        tmpColor.copy(cBleue);
      } else if (dNoire <= 19) {
        tmpColor.copy(cNoire);
      } else {
        tmpColor.copy(cPowder);
      }
      if (slopeT < 0.04 || slopeT > 0.96) {
        tmpColor.lerp(cPowder, 0.5);
      }
    } else {
      tmpColor.copy(cPowder);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const slopeMesh = new THREE.Mesh(terrainGeo, terrainSnowMat);
  slopeMesh.receiveShadow = true;
  group.add(slopeMesh);

  // Sous-bassement rocheux du massif alpin (soutient la crête à 62m sans flotteur)
  const summitBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanX - 6, 56, 72)), ridgeRockMat);
  summitBase.position.set((minX + maxX) * 0.5, 27, SKI_SLOPE_BOUNDS.minZ + 22);
  group.add(summitBase);

  const midBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanX - 8, 28, 95)), ridgeRockMat);
  midBase.position.set((minX + maxX) * 0.5, 13, -72);
  group.add(midBase);

  // --- 2. Sentier neigeux reliant Candy City (x=-144.5) à la Station de Ski ---
  const connW = SKI_CONNECTOR_ZONE.maxX - SKI_CONNECTOR_ZONE.minX + 2;
  const connD = SKI_CONNECTOR_ZONE.maxZ - SKI_CONNECTOR_ZONE.minZ;
  const connMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(connW, 0.16, connD)), snowMat);
  connMesh.position.set((SKI_CONNECTOR_ZONE.minX + SKI_CONNECTOR_ZONE.maxX) * 0.5, 0.0, (SKI_CONNECTOR_ZONE.minZ + SKI_CONNECTOR_ZONE.maxZ) * 0.5);
  connMesh.receiveShadow = true;
  group.add(connMesh);

  // Arche d'accueil du sentier à l'entrée Est (x = -148, z = 102)
  const archGroup = new THREE.Group();
  archGroup.position.set(-148, 0.08, 102);
  archGroup.rotation.y = Math.PI / 2;
  for (const sx of [-4.4, 4.4]) {
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 4.8, 8)), woodMat);
    col.position.set(sx, 2.4, 0);
    archGroup.add(col);
  }
  const archBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.8, 1.45, 0.55)), woodMat);
  archBeam.position.set(0, 4.7, 0);
  archGroup.add(archBeam);
  const archTex = trackTex(createSkiSignTex('MONT BONBON', '3 PISTES · SLALOM & COURSE', '#0c4a6e'));
  const archSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: archTex, emissiveMap: archTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35 }),
  );
  const archFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.6, 1.2)), archSignMat);
  archFace.position.set(0, 4.7, 0.3);
  archGroup.add(archFace);
  const archFaceBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.6, 1.2)), archSignMat);
  archFaceBack.position.set(0, 4.7, -0.3);
  archFaceBack.rotation.y = Math.PI;
  archGroup.add(archFaceBack);
  group.add(archGroup);

  // --- 3. Cabane de Départ & 3 Portails de Pistes au Sommet (y = 62m) ---
  const summitY = SKI_SLOPE_BOUNDS.summitHeight;
  const summitHouse = new THREE.Group();
  summitHouse.position.set(-272, summitY, -202);
  summitHouse.rotation.y = 0.28;
  const shBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.5, 4.2, 5.8)), woodMat);
  shBody.position.y = 2.1;
  shBody.castShadow = true;
  summitHouse.add(shBody);
  const shRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8.2, 2.8, 4)), crimsonMat);
  shRoof.rotation.y = Math.PI / 4;
  shRoof.scale.set(1.45, 1, 0.72);
  shRoof.position.y = 5.4;
  summitHouse.add(shRoof);
  const shSnow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8.1, 2.3, 4)), snowMat);
  shSnow.rotation.y = Math.PI / 4;
  shSnow.scale.set(1.42, 1, 0.7);
  shSnow.position.y = 5.72;
  summitHouse.add(shSnow);
  const shTex = trackTex(createSkiSignTex('SOMMET 62m', 'DÉPART GRAND SLALOM', '#7f1d1d'));
  const shSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: shTex, emissiveMap: shTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35 }),
  );
  const shSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.6, 1.8)), shSignMat);
  shSign.position.set(0, 3.0, 2.95);
  summitHouse.add(shSign);
  group.add(summitHouse);

  // Arche de Départ Course au Sommet (x = -254, z = -173) avec feux 3..2..1..GO
  const startGate = new THREE.Group();
  startGate.position.set(-254, summitY, -173);
  for (const sx of [-11, 11]) {
    const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 8)), crimsonMat);
    pillar.position.set(sx, 3.1, 0);
    startGate.add(pillar);
  }
  const startBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(23.5, 1.65, 0.75)), woodMat);
  startBeam.position.set(0, 6.2, 0);
  startGate.add(startBeam);
  const startTex = trackTex(createSkiSignTex('DÉPART DESCENTE', 'APPUIE [E] · COURSE +280 BONBONS', '#450a0a'));
  const startSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: startTex, emissiveMap: startTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35 }),
  );
  const startSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 1.45)), startSignMat);
  startSign.position.set(0, 6.2, 0.4);
  startGate.add(startSign);
  const startSignBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 1.45)), startSignMat);
  startSignBack.position.set(0, 6.2, -0.4);
  startSignBack.rotation.y = Math.PI;
  startGate.add(startSignBack);

  const lightGeo = trackGeo(new THREE.SphereGeometry(0.36, 12, 10));
  const lightRed = new THREE.Mesh(lightGeo, lightRedMat);
  lightRed.position.set(-9.4, 6.2, 0.48);
  const lightAmber = new THREE.Mesh(lightGeo, lightAmberMat);
  lightAmber.position.set(0, 4.95, 0.48);
  const lightGreen = new THREE.Mesh(lightGeo, lightGreenMat);
  lightGreen.position.set(9.4, 6.2, 0.48);
  startGate.add(lightRed, lightAmber, lightGreen);
  group.add(startGate);

  // Panneaux d'entrée des 3 Pistes (Noire, Rouge, Bleue)
  const portalSpecs: Array<{ x: number; z: number; title: string; sub: string; bg: string; accent: string }> = [
    {
      x: getSkiRunCenterX('noire', -168),
      z: -168,
      title: 'PISTE NOIRE',
      sub: 'FREERIDE & MÉGA-SAUTS',
      bg: '#0f172a',
      accent: '#cbd5e1',
    },
    {
      x: getSkiRunCenterX('bleue', -168),
      z: -168,
      title: 'PISTE BLEUE',
      sub: 'BOULEVARD DES SAPINS',
      bg: '#0c4a6e',
      accent: '#7dd3fc',
    },
  ];
  for (const ps of portalSpecs) {
    const pg = new THREE.Group();
    pg.position.set(ps.x, getSkiGroundY(ps.x, ps.z), ps.z);
    for (const sx of [-5.2, 5.2]) {
      const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.25, 4.4, 8)), woodMat);
      p.position.set(sx, 2.2, 0);
      pg.add(p);
    }
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.6, 1.35, 0.45)), darkSlateMat);
    beam.position.set(0, 4.3, 0);
    pg.add(beam);
    const pTex = trackTex(createSkiSignTex(ps.title, ps.sub, ps.bg, ps.accent));
    const pMat = trackMat(
      new THREE.MeshStandardMaterial({ map: pTex, emissiveMap: pTex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.35 }),
    );
    const front = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(10.6, 1.15)), pMat);
    front.position.set(0, 4.3, 0.25);
    const back = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(10.6, 1.15)), pMat);
    back.position.set(0, 4.3, -0.25);
    back.rotation.y = Math.PI;
    pg.add(front, back);
    group.add(pg);
  }

  // --- 4. Grande Arche d'Arrivée dans la Vallée (z = SKI_RACE_FINISH_Z) ---
  const finishArch = new THREE.Group();
  finishArch.position.set(-254, getSkiGroundY(-254, SKI_RACE_FINISH_Z), SKI_RACE_FINISH_Z);
  for (const sx of [-19, 19]) {
    const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 7.2, 10)), crimsonMat);
    tower.position.set(sx, 3.6, 0);
    finishArch.add(tower);
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.7, 10, 8)), goldMat);
    orb.position.set(sx, 7.4, 0);
    finishArch.add(orb);
  }
  const finishTex = trackTex(createCheckeredTex());
  const finishSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: finishTex, emissiveMap: finishTex, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.4 }),
  );
  const finishBanner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(39, 2.1, 0.75)), finishSignMat);
  finishBanner.position.set(0, 6.2, 0);
  finishArch.add(finishBanner);
  const finishLinePad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(38, 0.06, 2.2)), finishSignMat);
  finishLinePad.position.set(0, 0.04, 0);
  finishArch.add(finishLinePad);
  group.add(finishArch);

  // Halo checkpoint course suivant
  const beaconMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  const checkpointBeacon = new THREE.Mesh(trackGeo(new THREE.RingGeometry(4.2, 5.4, 28)), beaconMat);
  checkpointBeacon.rotation.x = -Math.PI / 2;
  checkpointBeacon.visible = false;
  group.add(checkpointBeacon);

  // --- 5. Balises de Pistes (InstancedMesh haute perf) ---
  const poleEntries: Array<{ x: number; y: number; z: number; color: number }> = [];
  for (let pz = -162; pz <= 104; pz += 14) {
    const runs: Array<{ id: 'noire' | 'rouge' | 'bleue'; half: number; c: number }> = [
      { id: 'noire', half: 17.5, c: 0x334155 },
      { id: 'rouge', half: 20.5, c: 0xe11d48 },
      { id: 'bleue', half: 16.5, c: 0x0284c7 },
    ];
    for (const run of runs) {
      const cx = getSkiRunCenterX(run.id, pz);
      for (const side of [-1, 1]) {
        const px = cx + side * run.half;
        poleEntries.push({ x: px, y: getSkiGroundY(px, pz), z: pz, color: run.c });
      }
    }
  }
  const bPoleGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 2.0, 6));
  const bPoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
  const bPoleInst = new THREE.InstancedMesh(bPoleGeo, bPoleMat, poleEntries.length);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  for (let i = 0; i < poleEntries.length; i++) {
    const pe = poleEntries[i];
    dummy.position.set(pe.x, pe.y + 0.95, pe.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bPoleInst.setMatrixAt(i, dummy.matrix);
    cTmp.setHex(pe.color);
    bPoleInst.setColorAt(i, cTmp);
  }
  bPoleInst.instanceMatrix.needsUpdate = true;
  if (bPoleInst.instanceColor) bPoleInst.instanceColor.needsUpdate = true;
  group.add(bPoleInst);

  // --- 6. 7 Tremplins lumineux avec balises & drapeaux dorés ---
  for (const r of SKI_RAMPS) {
    const lipY = getSkiGroundY(r.x, r.zEnd - 0.15);
    const baseY = getSkiGroundY(r.x, r.zStart + 0.5);
    const padLen = r.zEnd - r.zStart;
    const slopeTilt = Math.atan2(lipY - baseY, padLen);
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(r.halfW * 1.9, 0.14, padLen)), snowIceMat);
    pad.position.set(r.x, (baseY + lipY) * 0.5 + 0.08, (r.zStart + r.zEnd) * 0.5);
    pad.rotation.x = -slopeTilt;
    group.add(pad);

    const lipBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(r.halfW * 1.98, 0.22, 0.55)), goldMat);
    lipBar.position.set(r.x, lipY + 0.06, r.zEnd - 0.22);
    group.add(lipBar);

    const rampAccentMat = r.runId === 'noire' ? darkSlateMat : r.runId === 'rouge' ? crimsonMat : blueMat;
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 2.7, 6)), rampAccentMat);
      pole.position.set(r.x + side * (r.halfW + 0.4), lipY + 1.3, r.zEnd - 0.2);
      group.add(pole);
      const flag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.55, 0.08)), goldMat);
      flag.position.set(r.x + side * (r.halfW + 0.4 - side * 0.55), lipY + 2.35, r.zEnd - 0.2);
      group.add(flag);
    }
  }

  // --- 7. 18 Portes de Slalom (InstancedMesh poteaux + banderoles colorées) ---
  const gatePoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 6));
  const gatePoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
  const gatePoleInst = new THREE.InstancedMesh(gatePoleGeo, gatePoleMat, SKI_SLALOM_GATES.length * 2);

  const gateBannerGeo = trackGeo(new THREE.BoxGeometry(1, 0.42, 0.08));
  const gateBannerInst = new THREE.InstancedMesh(gateBannerGeo, gatePoleMat, SKI_SLALOM_GATES.length);

  for (let i = 0; i < SKI_SLALOM_GATES.length; i++) {
    const g = SKI_SLALOM_GATES[i];
    const gy = getSkiGroundY(g.x, g.z);
    cTmp.setHex(g.color === 'red' ? 0xe11d48 : 0x0284c7);

    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const side = sIdx === 0 ? -1 : 1;
      dummy.position.set(g.x + side * g.halfW, gy + 1.2, g.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      const idx = i * 2 + sIdx;
      gatePoleInst.setMatrixAt(idx, dummy.matrix);
      gatePoleInst.setColorAt(idx, cTmp);
    }

    dummy.position.set(g.x, gy + 2.18, g.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(g.halfW * 2, 1, 1);
    dummy.updateMatrix();
    gateBannerInst.setMatrixAt(i, dummy.matrix);
    gateBannerInst.setColorAt(i, cTmp);
  }
  gatePoleInst.instanceMatrix.needsUpdate = true;
  if (gatePoleInst.instanceColor) gatePoleInst.instanceColor.needsUpdate = true;
  gateBannerInst.instanceMatrix.needsUpdate = true;
  if (gateBannerInst.instanceColor) gateBannerInst.instanceColor.needsUpdate = true;
  group.add(gatePoleInst, gateBannerInst);

  // --- 8. Grand Chalet du Mont Bonbon (Base Ski Lodge à -222, 136) ---
  const lodge = new THREE.Group();
  lodge.position.set(-222, getSkiGroundY(-222, 136), 136);
  const lodgeBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.0, 5.2, 9.2)), woodMat);
  lodgeBody.position.y = 2.6;
  lodgeBody.castShadow = true;
  lodge.add(lodgeBody);

  const lodgeRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(9.8, 3.3, 4)), crimsonMat);
  lodgeRoof.rotation.y = Math.PI / 4;
  lodgeRoof.scale.set(1.28, 1, 0.94);
  lodgeRoof.position.y = 6.7;
  lodge.add(lodgeRoof);

  const lodgeSnow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(9.6, 2.8, 4)), snowMat);
  lodgeSnow.rotation.y = Math.PI / 4;
  lodgeSnow.scale.set(1.26, 1, 0.92);
  lodgeSnow.position.y = 7.05;
  lodge.add(lodgeSnow);

  const lodgeWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.8, 1.7, 0.25)), glowWarmMat);
  lodgeWin.position.set(0, 2.4, -4.65);
  lodge.add(lodgeWin);

  const lodgeTex = trackTex(createSkiSignTex('GRAND CHALET', 'PISTES & TÉLÉSIÈGE EXPRESS', '#7c2d12'));
  const lodgeSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: lodgeTex, emissiveMap: lodgeTex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.35 }),
  );
  const lodgeSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 1.6)), lodgeSignMat);
  lodgeSign.position.set(0, 4.3, -4.68);
  lodgeSign.rotation.y = Math.PI;
  lodge.add(lodgeSign);
  group.add(lodge);

  // --- 9. ~90 Sapins alpins enneigés via InstancedMesh (7 draw calls au total !) ---
  const treeCoords: Array<[number, number, number]> = [];
  for (let tz = -160; tz <= 105; tz += 22) {
    // Bord Ouest sauvage
    treeCoords.push([-346, tz, 1.35 + ((Math.abs(tz) % 3) * 0.15)]);
    // Crêtes inter-pistes (entre Noire/Rouge et Rouge/Bleue)
    const rNW = (getSkiRunCenterX('noire', tz) + getSkiRunCenterX('rouge', tz)) * 0.5;
    const rNE = (getSkiRunCenterX('rouge', tz) + getSkiRunCenterX('bleue', tz)) * 0.5;
    treeCoords.push([rNW, tz + 4, 1.15]);
    treeCoords.push([rNE, tz - 4, 1.15]);
    // Bord Est derrière télésiège
    if (tz < 88) {
      treeCoords.push([-171.5, tz + 6, 1.1]);
    }
  }
  // Sapins de sommet et bas de station
  for (const pt of [
    [-336, -196, 1.3], [-318, -202, 1.4], [-286, -200, 1.3], [-222, -200, 1.3], [-192, -198, 1.3],
    [-156, 90, 1.05], [-164, 90, 1.05], [-156, 114, 1.05], [-164, 114, 1.05],
    [-324, 132, 1.3], [-294, 138, 1.25], [-196, 138, 1.2],
  ] as Array<[number, number, number]>) {
    treeCoords.push(pt);
  }

  const trunkInst = new THREE.InstancedMesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 1.5, 6)), woodMat, treeCoords.length);
  const coneGeos = [0, 1, 2].map((t) => trackGeo(new THREE.ConeGeometry(1.55 - t * 0.35, 1.95, 7)));
  const capGeos = [0, 1, 2].map((t) => trackGeo(new THREE.ConeGeometry(1.3 - t * 0.3, 1.2, 7)));
  const coneInsts = coneGeos.map((g) => new THREE.InstancedMesh(g, pineMat, treeCoords.length));
  const capInsts = capGeos.map((g) => new THREE.InstancedMesh(g, snowMat, treeCoords.length));

  for (let i = 0; i < treeCoords.length; i++) {
    const [tx, tz, sc] = treeCoords[i];
    const ty = getSkiTerrainBaseY(Math.max(SKI_SLOPE_BOUNDS.minX, Math.min(SKI_SLOPE_BOUNDS.maxX, tx)), Math.max(SKI_SLOPE_BOUNDS.minZ, Math.min(SKI_SLOPE_BOUNDS.maxZ, tz)));
    dummy.position.set(tx, ty + 0.75 * sc, tz);
    dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    for (let tier = 0; tier < 3; tier++) {
      dummy.position.set(tx, ty + (1.75 + tier * 1.15) * sc, tz);
      dummy.updateMatrix();
      coneInsts[tier].setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, ty + (2.2 + tier * 1.15) * sc, tz);
      dummy.updateMatrix();
      capInsts[tier].setMatrixAt(i, dummy.matrix);
    }
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  coneInsts.forEach((inst) => (inst.instanceMatrix.needsUpdate = true));
  capInsts.forEach((inst) => (inst.instanceMatrix.needsUpdate = true));
  group.add(trunkInst, ...coneInsts, ...capInsts);

  // --- 10. Télésiège Express du Sommet (x = -175.5, z = 124 -> -190, 0m -> 62m !) ---
  const liftX = -175.5;
  const liftZStart = 124;
  const liftZEnd = -190;
  const liftYStart = getSkiGroundY(liftX, liftZStart) + 4.8;
  const liftYEnd = getSkiGroundY(liftX, liftZEnd) + 4.8;

  for (const pz of [124, 72, 20, -32, -84, -136, -190]) {
    const pyGround = getSkiGroundY(liftX, pz);
    const t = (liftZStart - pz) / (liftZStart - liftZEnd);
    const cableY = liftYStart + (liftYEnd - liftYStart) * t;
    const h = Math.max(4.5, cableY - pyGround + 0.5);
    const pylon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.38, h, 8)), steelMat);
    pylon.position.set(liftX, pyGround + h * 0.5, pz);
    group.add(pylon);
    const crossArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.28, 0.32)), steelMat);
    crossArm.position.set(liftX, pyGround + h, pz);
    group.add(crossArm);
  }

  // Câbles porteurs inclinés suivant la pente moyenne
  const cableLen = Math.hypot(liftZEnd - liftZStart, liftYEnd - liftYStart);
  const cablePitch = Math.atan2(liftYEnd - liftYStart, liftZStart - liftZEnd);
  for (const offset of [-1.35, 1.35]) {
    const cable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, cableLen, 6)), steelMat);
    cable.rotation.x = Math.PI / 2 - cablePitch;
    cable.position.set(liftX + offset, (liftYStart + liftYEnd) * 0.5, (liftZStart + liftZEnd) * 0.5);
    group.add(cable);
  }

  // Halos d'embarquement bas & sommet
  const liftPadGeo = trackGeo(new THREE.RingGeometry(1.8, 2.6, 24));
  const liftPadBase = new THREE.Mesh(liftPadGeo, glowWarmMat);
  liftPadBase.rotation.x = -Math.PI / 2;
  liftPadBase.position.set(SKI_LIFT_BOTTOM.x, getSkiGroundY(SKI_LIFT_BOTTOM.x, SKI_LIFT_BOTTOM.z) + 0.08, SKI_LIFT_BOTTOM.z);
  group.add(liftPadBase);

  const liftPadTop = new THREE.Mesh(liftPadGeo, glowWarmMat);
  liftPadTop.rotation.x = -Math.PI / 2;
  liftPadTop.position.set(SKI_LIFT_TOP.x, getSkiGroundY(SKI_LIFT_TOP.x, SKI_LIFT_TOP.z) + 0.08, SKI_LIFT_TOP.z);
  group.add(liftPadTop);

  const chairs: Array<{ mesh: THREE.Group; phase: number; ascending: boolean }> = [];
  for (let i = 0; i < 14; i++) {
    const ascending = i % 2 === 0;
    const chair = new THREE.Group();
    const hanger = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.85, 6)), steelMat);
    hanger.position.y = -0.92;
    chair.add(hanger);
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.18, 0.65)), crimsonMat);
    seat.position.y = -1.85;
    chair.add(seat);
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.68, 0.14)), goldMat);
    back.position.set(0, -1.5, ascending ? 0.28 : -0.28);
    chair.add(back);
    group.add(chair);
    chairs.push({ mesh: chair, phase: (i / 14) % 1, ascending });
  }

  // --- 11. 3 Skieurs IA concurrents ---
  const rivalHandles = new Map<string, SkierRivalHandle>();
  for (const cfg of SKI_RACE_RACERS) {
    const handle = buildRivalSkierMesh(cfg, trackGeo, trackMat);
    group.add(handle.root);
    rivalHandles.set(cfg.id, handle);
  }

  return {
    group,
    update(elapsed: number) {
      for (let i = 0; i < chairs.length; i++) {
        const ch = chairs[i];
        const rawT = (elapsed * 0.032 + ch.phase) % 1;
        const t = ch.ascending ? rawT : 1 - rawT;
        const cz = liftZStart + (liftZEnd - liftZStart) * t;
        const cy = Math.max(getSkiGroundY(liftX, cz) + 4.8, liftYStart + (liftYEnd - liftYStart) * t);
        const cx = liftX + (ch.ascending ? -1.35 : 1.35);
        ch.mesh.position.set(cx, cy, cz);
      }
      liftPadBase.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.05);
      liftPadTop.scale.setScalar(1 + Math.sin(elapsed * 3 + 1.5) * 0.05);
      if (checkpointBeacon.visible) {
        checkpointBeacon.scale.setScalar(1 + Math.sin(elapsed * 5.2) * 0.12);
      }
    },
    syncRacers(racers: AiSkierState[], elapsed: number) {
      for (let i = 0; i < racers.length; i++) {
        const r = racers[i];
        const h = rivalHandles.get(r.config.id);
        if (!h) continue;
        h.root.position.set(r.x, r.y, r.z);
        h.root.rotation.y = r.yaw;
        const tuckBob = Math.sin(elapsed * 8 + i) * 0.04;
        h.bodyGroup.position.y = tuckBob;
        h.bodyGroup.rotation.z = Math.max(-0.28, Math.min(0.28, -r.yaw * 0.45));
      }
    },
    setStartLights(state: 'off' | 'red' | 'amber' | 'green') {
      lightRedMat.emissiveIntensity = state === 'red' ? 3.2 : 0.12;
      lightAmberMat.emissiveIntensity = state === 'amber' ? 3.2 : 0.12;
      lightGreenMat.emissiveIntensity = state === 'green' ? 3.2 : 0.12;
    },
    setCheckpointBeacon(x: number | null, z = 0) {
      if (x === null) {
        checkpointBeacon.visible = false;
        return;
      }
      checkpointBeacon.visible = true;
      checkpointBeacon.position.set(x, getSkiGroundY(x, z) + 0.16, z);
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
