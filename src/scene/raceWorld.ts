import * as THREE from 'three';
import { buildStandaloneCarMesh, CarModelHandle } from './cityActors';
import { RACE_LOANER } from '../game/raceLayout';
import {
  BET_PAVILION,
  CIRCUIT_PERIMETER,
  GRANDSTAND,
  TRACK_BARRIERS,
  TRACK_HALF_WIDTH,
  TRACK_POINTS,
  GATE_TRACK_IDX,
} from '../game/raceLayout';

export interface RaceWorldResult {
  group: THREE.Group;
  loanerCar: CarModelHandle;
  /** Déplace la balise lumineuse vers la porte suivante (null = masquée). */
  setGateBeacon: (x: number | null, z?: number) => void;
  /** Feu tricolore de départ : 'off' | 'red' | 'amber' | 'green'. */
  setStartLights: (mode: 'off' | 'red' | 'amber' | 'green') => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function createSignTexture(title: string, subtitle: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.fillStyle = fgHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(title, canvas.width / 2, subtitle ? 64 : 82);
  if (subtitle) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 114);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createToteBoardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#101423';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TOTALISATEUR · PARI SUCRÉ', 256, 44);
  const rows: Array<[string, string, string]> = [
    ['#f43f5e', 'Éclair Framboise', '×2.2'],
    ['#10b981', 'Tempête Menthe', '×3.4'],
    ['#facc15', 'Flèche Citron', '×4.8'],
    ['#c084fc', 'Comète Violette', '×7.5'],
  ];
  rows.forEach(([color, name, odds], i) => {
    const y = 92 + i * 42;
    ctx.fillStyle = color;
    ctx.fillRect(30, y - 20, 20, 28);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(name, 66, y + 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(odds, 480, y + 2);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Circuit de Vitesse « Bonbon Ring » : piste octogonale, barrières, arches de
 * contrôle, tribune, projecteurs et Pavillon des Paris (intérieur visitable).
 */
export function buildRaceWorld(): RaceWorldResult {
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

  // --- Matériaux ---
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2c6e49, roughness: 0.94, metalness: 0.0, flatShading: true }),
  );
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x232733, roughness: 0.85, metalness: 0.05 }),
  );
  const roadLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }),
  );
  const curbRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6, flatShading: true }));
  const curbWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6, flatShading: true }));
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }));
  const goldMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf4c44e, metalness: 0.85, roughness: 0.24, clearcoat: 0.3 }),
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7, metalness: 0.05, flatShading: true }),
  );
  const darkTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.2 }));
  const floodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffbe8, emissive: 0xfef08a, emissiveIntensity: 1.6, roughness: 0.2 }),
  );
  const pavFloorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }));
  const seatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.8, flatShading: true }));

  // --- 1. Pelouse du domaine ---
  const lawn = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(106, 66)), grassMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, 0.015, 158.2);
  lawn.receiveShadow = true;
  group.add(lawn);

  // Route d'accès (x [-5.5, 5.5], z [123, 129.5])
  const accessRoad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.0, 7.0)), asphaltMat);
  accessRoad.rotation.x = -Math.PI / 2;
  accessRoad.position.set(0, 0.03, 126.3);
  group.add(accessRoad);

  // --- 2. Piste octogonale ---
  const n = TRACK_POINTS.length;
  for (let i = 0; i < n; i++) {
    const a = TRACK_POINTS[i];
    const b = TRACK_POINTS[(i + 1) % n];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const strip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(len + 0.2, TRACK_HALF_WIDTH * 2)), asphaltMat);
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = -Math.atan2(dz, dx);
    strip.position.set((a.x + b.x) / 2, 0.04, (a.z + b.z) / 2);
    strip.receiveShadow = true;
    group.add(strip);

    // Bande médiane blanche discontinue
    const dashes = Math.floor(len / 6);
    for (let d = 0; d < dashes; d++) {
      const t = (d + 0.5) / dashes;
      const dash = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 0.22)), roadLineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.rotation.z = -Math.atan2(dz, dx);
      dash.position.set(a.x + dx * t, 0.055, a.z + dz * t);
      group.add(dash);
    }
  }

  // Vibreurs rouge/blanc aux 6 virages (points diagonaux)
  for (const cornerIdx of [2, 3, 4, 5, 8, 9, 10, 11]) {
    const c = TRACK_POINTS[cornerIdx];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.12, 0.5)), k % 2 === 0 ? curbRedMat : curbWhiteMat);
      curb.position.set(c.x + Math.cos(a) * (TRACK_HALF_WIDTH + 0.5), 0.075, c.z + Math.sin(a) * (TRACK_HALF_WIDTH + 0.5));
      curb.rotation.y = a;
      group.add(curb);
    }
  }

  // Ligne de départ/arrivée damier
  const checkerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 }));
  for (let cx = 0; cx < 4; cx++) {
    for (let cz = 0; cz < 10; cz++) {
      if ((cx + cz) % 2 !== 0) continue;
      const cell = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.0, 1.0)), roadLineMat);
      cell.rotation.x = -Math.PI / 2;
      cell.position.set(-2.0 + cx * 1.0, 0.07, 173.0 + cz * 1.0);
      group.add(cell);
    }
  }
  void checkerMat;

  // --- 3. Arche de départ + portes de contrôle ---
  const addGate = (idx: number, x: number, z: number, rotY: number) => {
    const gGroup = new THREE.Group();
    gGroup.position.set(x, 0, z);
    gGroup.rotation.y = rotY;
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 5.2, 0.5)), darkTrimMat);
      post.position.set(0, 2.6, s * (TRACK_HALF_WIDTH + 1.0));
      gGroup.add(post);
      const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 10)), goldMat);
      cap.position.set(0, 5.3, s * (TRACK_HALF_WIDTH + 1.0));
      gGroup.add(cap);
    }
    const isStart = idx === 0;
    const bannerTex = trackTex(
      isStart
        ? createSignTexture('DÉPART · ARRIVÉE', 'CIRCUIT VITESSE BONBON', '#7f1d1d', '#fde047')
        : createSignTexture(`PORTE ${idx}`, 'GARDEZ LE CAP !', '#1e293b', '#fbbf24'),
    );
    const bannerMat = trackMat(
      new THREE.MeshStandardMaterial({ map: bannerTex, emissiveMap: bannerTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35 }),
    );
    const banner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 1.5, (TRACK_HALF_WIDTH + 1.0) * 2 + 0.4)), bannerMat);
    banner.position.set(0, 4.9, 0);
    gGroup.add(banner);
    group.add(gGroup);
  };

  addGate(0, TRACK_POINTS[0].x, TRACK_POINTS[0].z, Math.PI / 2); // ligne E-W -> arche transversale
  for (let g = 1; g < GATE_TRACK_IDX.length; g++) {
    const p = TRACK_POINTS[GATE_TRACK_IDX[g]];
    const q = TRACK_POINTS[(GATE_TRACK_IDX[g] + 1) % n];
    addGate(g, p.x, p.z, Math.atan2(q.z - p.z, q.x - p.x));
  }

  // --- 4. Barrières (roue de secours blanches, blocs) ---
  const barrierGeoMap = new Map<string, THREE.BoxGeometry>();
  for (const bar of TRACK_BARRIERS) {
    const key = `${bar.halfW * 2}|${bar.halfD * 2}`;
    let geo = barrierGeoMap.get(key);
    if (!geo) {
      geo = trackGeo(new THREE.BoxGeometry(bar.halfW * 2, 0.85, bar.halfD * 2));
      barrierGeoMap.set(key, geo);
    }
    const mesh = new THREE.Mesh(geo, curbWhiteMat);
    mesh.position.set(bar.x, 0.45, bar.z);
    mesh.castShadow = true;
    group.add(mesh);
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bar.halfW * 2 * 0.96, 0.3, bar.halfD * 2 * 0.96)), curbRedMat);
    stripe.position.set(bar.x, 0.72, bar.z);
    group.add(stripe);
  }

  // Piles de pneus aux 4 virages principaux
  const tireGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.16, 8, 14));
  for (const [tx, tz] of [
    [-34.5, 174.5],
    [-38.5, 160],
    [-34.5, 145.5],
    [34.5, 145.5],
    [38.5, 160],
    [34.5, 174.5],
  ] as Array<[number, number]>) {
    for (let stack = 0; stack < 3; stack++) {
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(tx + (stack % 2) * 0.15, 0.18 + stack * 0.3, tz);
      group.add(tire);
    }
  }

  // --- 5. Enceinte extérieure ---
  for (const f of CIRCUIT_PERIMETER) {
    if (f.id.startsWith('circ-road-wall')) continue;
    const fence = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(f.halfW * 2, 1.1, f.halfD * 2)), curbWhiteMat);
    fence.position.set(f.x, 0.55, f.z);
    group.add(fence);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(f.halfW * 2 + 0.1, 0.14, f.halfD * 2 + 0.1)), darkTrimMat);
    rail.position.set(f.x, 1.15, f.z);
    group.add(rail);
  }
  // Murs de la route d'accès
  for (const fx of [-5.9, 5.9]) {
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 1.0, 6.2)), curbWhiteMat);
    wall.position.set(fx, 0.5, 126.5);
    group.add(wall);
  }

  // --- 6. Tribune ouest ---
  const standGroup = new THREE.Group();
  standGroup.position.set(GRANDSTAND.x, 0, GRANDSTAND.z);
  for (let row = 0; row < 4; row++) {
    const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.55 + row * 0.55, GRANDSTAND.halfD * 2 - 0.4)), darkTrimMat);
    step.position.set(-row * 1.5, (0.55 + row * 0.55) / 2, 0);
    step.receiveShadow = true;
    standGroup.add(step);
    for (let seat = 0; seat < 9; seat++) {
      const seatMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.5, 0.6)), seatMat);
      seatMesh.position.set(-row * 1.5 + 0.3, 0.55 + row * 0.55 + 0.25, -9.6 + seat * 2.2);
      standGroup.add(seatMesh);
    }
  }
  const standRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 0.3, GRANDSTAND.halfD * 2 + 0.8)), curbRedMat);
  standRoof.position.set(-2.4, 4.6, 0);
  standRoof.rotation.z = 0.12;
  standGroup.add(standRoof);
  for (const sz of [-11.0, 11.0]) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 4.6, 8)), darkTrimMat);
    pole.position.set(-5.6, 2.3, sz);
    standGroup.add(pole);
  }
  group.add(standGroup);

  // --- 7. Projecteurs d'angle ---
  for (const [fx, fz] of [
    [-44, 140],
    [44, 140],
    [-44, 176],
    [44, 176],
  ] as Array<[number, number]>) {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 8.0, 8)), darkTrimMat);
    pole.position.set(fx, 4.0, fz);
    group.add(pole);
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.7, 0.5)), darkTrimMat);
    head.position.set(fx, 8.2, fz);
    group.add(head);
    const glow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.0, 0.5)), floodMat);
    glow.position.set(fx + (fx > 0 ? -0.3 : 0.3), 8.2, fz);
    glow.rotation.y = fx > 0 ? -Math.PI / 2 : Math.PI / 2;
    group.add(glow);
  }

  // Cônes de marquage dans l'infield
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.22, 0.55, 8));
  const coneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.6, flatShading: true }));
  for (const [cx, cz] of [
    [-8, 157],
    [8, 157],
    [-16, 150],
    [16, 150],
    [0, 170],
  ] as Array<[number, number]>) {
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(cx, 0.32, cz);
    group.add(cone);
  }

  // --- 8. Pavillon des Paris (intérieur visitable) ---
  const pav = BET_PAVILION;
  const pavW = pav.maxX - pav.minX;
  const pavD = pav.maxZ - pav.minZ;
  const pavCx = (pav.minX + pav.maxX) / 2;
  const pavCz = (pav.minZ + pav.maxZ) / 2;

  const pavFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pavW, 0.14, pavD)), pavFloorMat);
  pavFloor.position.set(pavCx, 0.07, pavCz);
  pavFloor.receiveShadow = true;
  group.add(pavFloor);

  const wallH = 4.2;
  const addPavWall = (wx: number, wz: number, w: number, d: number) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, wallH, d)), wallMat);
    mesh.position.set(wx, wallH / 2 + 0.1, wz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.2, 0.26, d + 0.2)), goldMat);
    cornice.position.set(wx, wallH + 0.2, wz);
    group.add(cornice);
  };
  addPavWall(pavCx, pav.minZ, pavW, 0.5);
  addPavWall(pavCx, pav.maxZ, pavW, 0.5);
  addPavWall(pav.maxX, pavCz, 0.5, pavD);
  // Mur ouest percé (porte z [154.3, 157.7])
  addPavWall(pav.minX, (pav.minZ + pav.doorZ - pav.doorHalfWidth) / 2, 0.5, pav.doorZ - pav.doorHalfWidth - pav.minZ + 0.5);
  addPavWall(pav.minX, (pav.maxZ + pav.doorZ + pav.doorHalfWidth) / 2, 0.5, pav.maxZ - pav.doorZ - pav.doorHalfWidth + 0.5);

  const pavRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pavW + 0.8, 0.4, pavD + 0.8)), darkTrimMat);
  pavRoof.position.set(pavCx, wallH + 0.5, pavCz);
  pavRoof.castShadow = true;
  group.add(pavRoof);

  const pavTex = trackTex(createSignTexture('PAVILLON DES PARIS', 'TOTALISATEUR · COTES JUSQU’À ×7.5', '#431407', '#fb923c'));
  const pavSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: pavTex, emissiveMap: pavTex, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.3 }),
  );
  const pavSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.4, 1.6)), pavSignMat);
  pavSign.position.set(pav.minX + 0.28, 3.4, pav.doorZ);
  pavSign.rotation.y = -Math.PI / 2;
  group.add(pavSign);

  // Intérieur : comptoir, chaise, écran totisateur, guichets
  const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 1.1, 1.3)), woodMat);
  counter.position.set(47.6, 0.65, 159.6);
  group.add(counter);
  const counterTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.12, 1.5)), goldMat);
  counterTop.position.set(47.6, 1.24, 159.6);
  group.add(counterTop);

  const toteTex = trackTex(createToteBoardTexture());
  const toteMat = trackMat(
    new THREE.MeshStandardMaterial({ map: toteTex, emissiveMap: toteTex, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.35 }),
  );
  const toteScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.4, 3.2)), toteMat);
  toteScreen.position.set(49.9, 2.6, 156.0);
  toteScreen.rotation.y = -Math.PI / 2;
  group.add(toteScreen);
  const toteFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.25, 3.5, 6.8)), darkTrimMat);
  toteFrame.position.set(50.05, 2.6, 156.0);
  group.add(toteFrame);

  for (const wz of [150.5, 161.5]) {
    const window_ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 1.6, 2.2)), darkTrimMat);
    window_.position.set(40.3, 1.6, wz);
    group.add(window_);
    const glowPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 1.1)), floodMat);
    glowPane.position.set(40.45, 1.9, wz);
    glowPane.rotation.y = Math.PI / 2;
    group.add(glowPane);
  }
  for (const sx of [43.5, 45.5]) {
    const stool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.3, 0.24, 0.62, 10)), darkTrimMat);
    stool.position.set(sx, 0.45, 153.4);
    group.add(stool);
  }

  // --- 9. Voiture de course prêtée (garée sur la route d'accès) ---
  const loanerCar = buildStandaloneCarMesh(RACE_LOANER.config.style, RACE_LOANER.config.colorHex);
  loanerCar.root.position.set(RACE_LOANER.spot.x, 0.06, RACE_LOANER.spot.z);
  loanerCar.root.rotation.y = RACE_LOANER.spot.yaw;
  loanerCar.root.scale.setScalar(1.04);
  group.add(loanerCar.root);

  // Halo doré sous la voiture prêtée
  const loanerHalo = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.7, 2.1, 26)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })),
  );
  loanerHalo.rotation.x = -Math.PI / 2;
  loanerHalo.position.set(RACE_LOANER.spot.x, 0.075, RACE_LOANER.spot.z);
  group.add(loanerHalo);

  // --- Balise de la porte suivante (pilier lumineux) ---
  const beaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.9,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const beaconPillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.5, 0.7, 15.0, 10, 1, true)), beaconMat);
  beaconPillar.position.set(0, 7.5, 0);
  const beaconBase = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.2, 3.1, 26)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })),
  );
  beaconBase.rotation.x = -Math.PI / 2;
  beaconBase.position.y = 0.09;
  const beaconGroup = new THREE.Group();
  beaconGroup.add(beaconPillar);
  beaconGroup.add(beaconBase);
  beaconGroup.visible = false;
  group.add(beaconGroup);

  // --- Feu tricolore suspendu à l'arche de départ ---
  const lightOffMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 }));
  const redLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0xdc2626, emissiveIntensity: 2.2, roughness: 0.3 }),
  );
  const amberLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfcd34d, emissive: 0xf59e0b, emissiveIntensity: 2.2, roughness: 0.3 }),
  );
  const greenLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x86efac, emissive: 0x16a34a, emissiveIntensity: 2.2, roughness: 0.3 }),
  );
  const lightPanel = new THREE.Group();
  lightPanel.position.set(0, 5.9, 178);
  lightPanel.rotation.y = Math.PI / 2;
  const panelBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.8, 0.25)), darkTrimMat);
  lightPanel.add(panelBack);
  const lightGeo3 = trackGeo(new THREE.SphereGeometry(0.26, 12, 12));
  const redBulb = new THREE.Mesh(lightGeo3, lightOffMat);
  redBulb.position.set(-0.75, 0, 0.2);
  lightPanel.add(redBulb);
  const amberBulb = new THREE.Mesh(lightGeo3, lightOffMat);
  amberBulb.position.set(0, 0, 0.2);
  lightPanel.add(amberBulb);
  const greenBulb = new THREE.Mesh(lightGeo3, lightOffMat);
  greenBulb.position.set(0.75, 0, 0.2);
  lightPanel.add(greenBulb);
  group.add(lightPanel);

  const setStartLights = (mode: 'off' | 'red' | 'amber' | 'green') => {
    redBulb.material = mode === 'red' ? redLightMat : lightOffMat;
    amberBulb.material = mode === 'amber' ? amberLightMat : lightOffMat;
    greenBulb.material = mode === 'green' ? greenLightMat : lightOffMat;
  };

  // --- 10. Décor : arbres & collines lointaines ---
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 1.8, 7));
  const foliageGeo = trackGeo(new THREE.ConeGeometry(1.5, 2.6, 7));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9, flatShading: true }));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85, flatShading: true }));
  const treeSpots: Array<[number, number]> = [
    [-30, 132],
    [30, 132],
    [-46, 184],
    [-20, 184],
    [20, 184],
    [46, 184],
    [-50, 168],
    [50, 168],
  ];
  for (const [tx, tz] of treeSpots) {
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(tx, 0.9, tz);
    trunk.castShadow = true;
    group.add(trunk);
    const foliage = new THREE.Mesh(foliageGeo, foliageMat);
    foliage.position.set(tx, 3.0, tz);
    foliage.castShadow = true;
    group.add(foliage);
  }

  const flagColors = [0xf43f5e, 0xfacc15, 0x10b981, 0x38bdf8, 0xc084fc];
  const flagPoleGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6));
  const flagGeo = trackGeo(new THREE.PlaneGeometry(0.7, 0.45));
  const flagMats = flagColors.map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.7 })));
  const wavingFlags: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const px = side * (TRACK_HALF_WIDTH + 2.2);
    const pz = 142 + Math.floor(i / 2) * 12;
    const pole = new THREE.Mesh(flagPoleGeo, darkTrimMat);
    pole.position.set(px, 1.6, pz);
    group.add(pole);
    const flag = new THREE.Mesh(flagGeo, flagMats[i % flagMats.length]);
    flag.position.set(px + side * 0.38, 2.9, pz);
    group.add(flag);
    wavingFlags.push(flag);
  }

  return {
    group,
    loanerCar,
    setGateBeacon(x: number | null, z = 0) {
      if (x === null) {
        beaconGroup.visible = false;
        return;
      }
      beaconGroup.visible = true;
      beaconGroup.position.set(x, 0, z);
    },
    setStartLights,
    update(elapsed: number) {
      loanerHalo.scale.setScalar(1 + Math.sin(elapsed * 2.6) * 0.05);
      if (beaconGroup.visible) {
        beaconMat.opacity = 0.55 + Math.sin(elapsed * 5.2) * 0.25;
        beaconBase.scale.setScalar(1 + Math.sin(elapsed * 3.4) * 0.08);
      }
      for (let i = 0; i < wavingFlags.length; i++) {
        wavingFlags[i].rotation.y = Math.sin(elapsed * 2.4 + i) * 0.35;
      }
    },
    dispose() {
      loanerCar.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
