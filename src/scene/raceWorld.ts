import * as THREE from 'three';
import { buildStandaloneCarMesh, CarModelHandle } from './cityActors';
import { RACE_LOANER } from '../game/raceLayout';
import {
  BET_PAVILION,
  CIRCUIT_PERIMETER,
  GRANDSTAND,
  RACE_START_SPOT,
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
    new THREE.MeshStandardMaterial({ color: 0xdde8f4, roughness: 0.92, metalness: 0.0, flatShading: true }),
  );
  const snowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78, metalness: 0.02, flatShading: true }),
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

  // Ligne de vibreurs rouge/blanc alignés aux virages
  for (let i = 0; i < n; i++) {
    const a = TRACK_POINTS[i];
    const b = TRACK_POINTS[(i + 1) % n];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const angle = -Math.atan2(dz, dx);
    const nx = -dz / len;
    const nz = dx / len;
    const isCornerSeg = Math.abs(dx) > 0.5 && Math.abs(dz) > 0.5;
    if (!isCornerSeg) continue;
    const segs = Math.max(4, Math.floor(len / 2.2));
    for (let s = 0; s < segs; s++) {
      const t = (s + 0.5) / segs;
      const sx = a.x + dx * t;
      const sz = a.z + dz * t;
      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(len / segs - 0.12, 0.1, 0.65)),
          s % 2 === 0 ? curbRedMat : curbWhiteMat,
        );
        curb.position.set(sx + nx * side * (TRACK_HALF_WIDTH + 0.28), 0.06, sz + nz * side * (TRACK_HALF_WIDTH + 0.28));
        curb.rotation.y = angle;
        group.add(curb);
      }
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

  // Emplacements de grille peints sur la ligne droite sud (4 bolides)
  const gridLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.35, roughness: 0.5 }),
  );
  const gridSlots: Array<[number, number]> = [
    [6, 176.6],
    [12, 179.4],
    [18, 176.6],
    [24, 179.4],
  ];
  for (const [gx, gz] of gridSlots) {
    const frontBar = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 2.1)), gridLineMat);
    frontBar.rotation.x = -Math.PI / 2;
    frontBar.position.set(gx - 1.5, 0.068, gz);
    group.add(frontBar);
    for (const sz of [-1.0, 1.0]) {
      const sideBar = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.1, 0.16)), gridLineMat);
      sideBar.rotation.x = -Math.PI / 2;
      sideBar.position.set(gx - 1.0, 0.068, gz + sz);
      group.add(sideBar);
    }
  }

  // Zone de lancement du Grand Prix (halo doré visible au sol)
  const startZoneRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.6, 3.3, 30)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })),
  );
  startZoneRing.rotation.x = -Math.PI / 2;
  startZoneRing.position.set(RACE_START_SPOT.x, 0.078, RACE_START_SPOT.z);
  group.add(startZoneRing);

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

  addGate(0, TRACK_POINTS[0].x, TRACK_POINTS[0].z, Math.PI); // ligne E-W -> arche perpendiculaire à la piste
  for (let g = 1; g < GATE_TRACK_IDX.length; g++) {
    const p = TRACK_POINTS[GATE_TRACK_IDX[g]];
    const q = TRACK_POINTS[(GATE_TRACK_IDX[g] + 1) % n];
    addGate(g, p.x, p.z, Math.atan2(-(q.z - p.z), q.x - p.x));
  }

  // --- 4. Barrières lissées alignées avec la piste (rouges/blanches) ---
  void TRACK_BARRIERS;
  for (let i = 0; i < n; i++) {
    const a = TRACK_POINTS[i];
    const b = TRACK_POINTS[(i + 1) % n];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const angle = -Math.atan2(dz, dx);
    const nx = -dz / len;
    const nz = dx / len;

    for (const side of [-1, 1]) {
      const offset = side * (TRACK_HALF_WIDTH + 1.05);
      // Raccourcit légèrement les barrières intérieures (side=1) pour des raccords nets aux virages
      const spanRatio = side === 1 ? 0.8 : 1.0;
      const startPad = (1 - spanRatio) * 0.5;
      const steps = Math.max(4, Math.ceil((len * spanRatio) / 2.2));
      const pieceLen = (len * spanRatio) / steps + 0.08;
      for (let s = 0; s < steps; s++) {
        const t = startPad + ((s + 0.5) / steps) * spanRatio;
        const bx = a.x + dx * t + nx * offset;
        const bz = a.z + dz * t + nz * offset;
        // Laisse ouvert le couloir d'entrée nord (x in [-6.2, 6.2], z in [128.5, 143.5])
        if (bx > -6.3 && bx < 6.3 && bz > 128.4 && bz < 143.6) continue;
        // Laisse libre l'accès et l'intérieur du Pavillon des Paris (x >= 39.2, z [147.5, 164.5])
        if (bx > 39.2 && bz > 147.5 && bz < 164.5) continue;

        const barMat = s % 2 === 0 ? curbWhiteMat : curbRedMat;
        const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pieceLen, 0.85, 0.72)), barMat);
        mesh.position.set(bx, 0.44, bz);
        mesh.rotation.y = angle;
        mesh.castShadow = true;
        group.add(mesh);
      }
    }
  }

  // Piles de pneus de sécurité en bordure extérieure des virages (hors chaussée et hors pavillon)
  const tireGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.16, 8, 14));
  for (const [tx, tz] of [
    [-40.5, 178.5],
    [-45.2, 160],
    [-40.5, 141.5],
    [40.5, 141.5],
    [40.5, 178.5],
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

  // --- 6. Tribune ouest + spectateurs animés ---
  const standGroup = new THREE.Group();
  standGroup.position.set(GRANDSTAND.x, 0, GRANDSTAND.z);
  const specColors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x34d399, 0xc084fc, 0xfb923c];
  const specBodyGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.52, 7));
  const specHeadGeo = trackGeo(new THREE.SphereGeometry(0.16, 8, 8));
  const specArmGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.34, 0.1));
  const specSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 }));
  const specMats = specColors.map((c) => trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, flatShading: true })));
  const spectators: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];

  for (let row = 0; row < 4; row++) {
    const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.55 + row * 0.55, GRANDSTAND.halfD * 2 - 0.4)), darkTrimMat);
    step.position.set(-row * 1.5, (0.55 + row * 0.55) / 2, 0);
    step.receiveShadow = true;
    standGroup.add(step);
    for (let seat = 0; seat < 9; seat++) {
      const sy = 0.55 + row * 0.55;
      const sz = -9.6 + seat * 2.2;
      const sx = -row * 1.5 + 0.3;
      const seatMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.5, 0.6)), seatMat);
      seatMesh.position.set(sx, sy + 0.25, sz);
      standGroup.add(seatMesh);

      if ((row + seat) % 2 === 0) {
        const spec = new THREE.Group();
        const baseY = sy + 0.52;
        spec.position.set(sx + 0.05, baseY, sz);
        const sMat = specMats[(row * 3 + seat) % specMats.length];
        const torso = new THREE.Mesh(specBodyGeo, sMat);
        torso.position.y = 0.26;
        spec.add(torso);
        const head = new THREE.Mesh(specHeadGeo, specSkinMat);
        head.position.y = 0.66;
        spec.add(head);
        const arm = new THREE.Mesh(specArmGeo, sMat);
        arm.position.set(0.18, 0.52, 0.22);
        arm.rotation.x = 0.45;
        spec.add(arm);
        standGroup.add(spec);
        spectators.push({ group: spec, baseY, phase: row * 1.1 + seat * 0.7 });
      }
    }
  }
  const standRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 0.3, GRANDSTAND.halfD * 2 + 0.8)), curbRedMat);
  standRoof.position.set(-2.4, 4.6, 0);
  standRoof.rotation.z = 0.12;
  standGroup.add(standRoof);
  const standRoofSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.75, 0.22, GRANDSTAND.halfD * 2 + 0.95)), snowMat);
  standRoofSnow.position.set(-2.43, 4.86, 0);
  standRoofSnow.rotation.z = 0.12;
  standGroup.add(standRoofSnow);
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

  // Cônes de marquage et stands Paddock dans l'infield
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

  // Tentes Paddock & trophée central animé (infield vivant)
  const canopyColors = [0xf43f5e, 0x0ea5e9];
  for (let i = 0; i < 2; i++) {
    const px = i === 0 ? -15 : 15;
    const pz = 160;
    const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: canopyColors[i], roughness: 0.45, flatShading: true }));
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.2, 1.3, 4)), roofMat);
    roof.position.set(px, 3.1, pz);
    roof.rotation.y = Math.PI / 4;
    group.add(roof);
    const roofSnow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.0, 1.05, 4)), snowMat);
    roofSnow.position.set(px, 3.3, pz);
    roofSnow.rotation.y = Math.PI / 4;
    group.add(roofSnow);
    for (const [ox, oz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) {
      const pPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 6)), darkTrimMat);
      pPost.position.set(px + ox, 1.25, pz + oz);
      group.add(pPost);
    }
    const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.75, 1.0)), curbWhiteMat);
    bench.position.set(px, 0.42, pz);
    group.add(bench);
  }

  const trophyPlinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.8, 0.85, 12)), darkTrimMat);
  trophyPlinth.position.set(-12, 0.48, 166.0);
  group.add(trophyPlinth);
  const trophyCup = new THREE.Group();
  trophyCup.position.set(-12, 1.4, 166.0);
  const cupBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.35, 1.1, 10)), goldMat);
  trophyCup.add(cupBowl);
  const cupStar = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.45, 0)), goldMat);
  cupStar.position.y = 0.95;
  trophyCup.add(cupStar);
  group.add(trophyCup);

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
  const pavRoofSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pavW + 0.96, 0.24, pavD + 0.96)), snowMat);
  pavRoofSnow.position.set(pavCx, wallH + 0.81, pavCz);
  group.add(pavRoofSnow);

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
  const redBulbBack = new THREE.Mesh(lightGeo3, lightOffMat);
  redBulbBack.position.set(-0.75, 0, -0.2);
  lightPanel.add(redBulbBack);
  const amberBulb = new THREE.Mesh(lightGeo3, lightOffMat);
  amberBulb.position.set(0, 0, 0.2);
  lightPanel.add(amberBulb);
  const amberBulbBack = new THREE.Mesh(lightGeo3, lightOffMat);
  amberBulbBack.position.set(0, 0, -0.2);
  lightPanel.add(amberBulbBack);
  const greenBulb = new THREE.Mesh(lightGeo3, lightOffMat);
  greenBulb.position.set(0.75, 0, 0.2);
  lightPanel.add(greenBulb);
  const greenBulbBack = new THREE.Mesh(lightGeo3, lightOffMat);
  greenBulbBack.position.set(0.75, 0, -0.2);
  lightPanel.add(greenBulbBack);
  group.add(lightPanel);

  const setStartLights = (mode: 'off' | 'red' | 'amber' | 'green') => {
    const rMat = mode === 'red' ? redLightMat : lightOffMat;
    const aMat = mode === 'amber' ? amberLightMat : lightOffMat;
    const gMat = mode === 'green' ? greenLightMat : lightOffMat;
    redBulb.material = rMat;
    redBulbBack.material = rMat;
    amberBulb.material = aMat;
    amberBulbBack.material = aMat;
    greenBulb.material = gMat;
    greenBulbBack.material = gMat;
  };

  // --- 10. Décor : sapins de Noël enneigés avec guirlandes ---
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 1.8, 7));
  const foliageGeo = trackGeo(new THREE.ConeGeometry(1.5, 2.6, 7));
  const treeSnowGeo = trackGeo(new THREE.ConeGeometry(1.26, 1.85, 7));
  const treeGarlandGeo = trackGeo(new THREE.TorusGeometry(1.06, 0.06, 6, 16));
  const treeStarGeo = trackGeo(new THREE.OctahedronGeometry(0.25, 0));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9, flatShading: true }));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85, flatShading: true }));
  const garlandGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.5, roughness: 0.22 }),
  );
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
  for (let i = 0; i < treeSpots.length; i++) {
    const [tx, tz] = treeSpots[i];
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(tx, 0.9, tz);
    trunk.castShadow = true;
    group.add(trunk);
    const foliage = new THREE.Mesh(foliageGeo, foliageMat);
    foliage.position.set(tx, 3.0, tz);
    foliage.castShadow = true;
    group.add(foliage);
    const tSnow = new THREE.Mesh(treeSnowGeo, snowMat);
    tSnow.position.set(tx, 3.42, tz);
    group.add(tSnow);
    const garland = new THREE.Mesh(treeGarlandGeo, i % 2 === 0 ? garlandGlowMat : redLightMat);
    garland.position.set(tx, 2.58, tz);
    garland.rotation.set(Math.PI / 2 + 0.22, 0, i * 0.6);
    group.add(garland);
    const star = new THREE.Mesh(treeStarGeo, garlandGlowMat);
    star.position.set(tx, 4.5, tz);
    group.add(star);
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
      startZoneRing.scale.setScalar(1 + Math.sin(elapsed * 3.1) * 0.06);
      trophyCup.rotation.y = elapsed * 0.9;
      trophyCup.position.y = 1.45 + Math.sin(elapsed * 2.0) * 0.08;
      for (let i = 0; i < spectators.length; i++) {
        const sp = spectators[i];
        sp.group.position.y = sp.baseY + Math.max(0, Math.sin(elapsed * 4.8 + sp.phase)) * 0.16;
        sp.group.rotation.z = Math.sin(elapsed * 3.2 + sp.phase) * 0.08;
      }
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
