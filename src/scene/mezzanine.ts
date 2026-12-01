import * as THREE from 'three';
import { MEZZANINE_FLOOR_Y, MEZZ_CORRIDOR, STAIRS, MEZZANINE_DECK } from '../game/mezzanineLayout';
import { WALL_HEIGHT } from '../game/config';

export interface MezzanineWorldResult {
  group: THREE.Group;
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
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(title, canvas.width / 2, subtitle ? 64 : 82);
  if (subtitle) {
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 114);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Étage Mezzanine du Candy Casino : galerie montante, grand escalier doré,
 * plateau surélevé avec Foyer, Salon Céleste et Salon Néon.
 */
export function buildMezzanineWorld(): MezzanineWorldResult {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const animated: Array<{ obj: THREE.Object3D; kind: 'bob' | 'spin'; baseY: number; speed: number; phase: number }> = [];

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
  const deckWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.68, metalness: 0.05, flatShading: true }),
  );
  const foyerCarpetMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6d1a3e, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
  const celesteCarpetMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b2a55, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
  const neonCarpetMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x241033, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x54182b, roughness: 0.78, metalness: 0.06, flatShading: true }),
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b3b1f, roughness: 0.6, metalness: 0.08 }),
  );
  const goldMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf4c44e, metalness: 0.85, roughness: 0.24, clearcoat: 0.3 }),
  );
  const darkTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.2 }));
  const sconceMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xffc46b, emissiveIntensity: 1.5, roughness: 0.2 }),
  );
  const neonCyanMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 1.7, roughness: 0.2 }),
  );
  const neonPinkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf9a8d4, emissive: 0xec4899, emissiveIntensity: 1.7, roughness: 0.2 }),
  );
  const starMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfde047, emissiveIntensity: 1.1, roughness: 0.25 }),
  );
  const sofaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.75, flatShading: true }));
  const marbleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.35, metalness: 0.1 }));
  const celesteFeltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.9 }));
  const whiteCandyKeysMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff5eb, roughness: 0.3 }));

  // --- 1. Galerie Montante (couloir x [40, 48.2]) ---
  const corridorFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(MEZZ_CORRIDOR.maxX - MEZZ_CORRIDOR.minX, 0.1, 8.6)),
    deckWoodMat,
  );
  corridorFloor.position.set((MEZZ_CORRIDOR.minX + MEZZ_CORRIDOR.maxX) / 2, 0.0, 0);
  corridorFloor.receiveShadow = true;
  group.add(corridorFloor);

  const corridorRunner = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.6, 3.4)), foyerCarpetMat);
  corridorRunner.rotation.x = -Math.PI / 2;
  corridorRunner.position.set(44.1, 0.062, 0);
  group.add(corridorRunner);

  const corridorCeil = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(MEZZ_CORRIDOR.maxX - MEZZ_CORRIDOR.minX, 0.25, 8.6)),
    darkTrimMat,
  );
  corridorCeil.position.set(44.1, 3.5, 0);
  group.add(corridorCeil);

  for (const sz of [-4.3, 4.3]) {
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 3.4, 0.5)), wallMat);
    wall.position.set(44.1, 1.7, sz);
    group.add(wall);
    const dado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.7, 0.12, 0.58)), goldMat);
    dado.position.set(44.1, 1.66, sz + (sz > 0 ? -0.1 : 0.1));
    group.add(dado);
    const sconce = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), sconceMat);
    sconce.position.set(41.6, 2.6, sz + (sz > 0 ? -0.4 : 0.4));
    group.add(sconce);
    const sconce2 = sconce.clone();
    sconce2.position.x = 46.6;
    group.add(sconce2);
  }

  // Arche dorée à l'entrée (côté Salon Diamant, x = 40)
  const archMat = goldMat;
  for (const jz of [-4.15, 4.15]) {
    const jamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 3.4, 0.5)), archMat);
    jamb.position.set(40.1, 1.7, jz);
    group.add(jamb);
  }
  const archTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.5, 8.8)), archMat);
  archTop.position.set(40.1, 3.55, 0);
  group.add(archTop);

  const galTex = trackTex(createSignTexture('ÉTAGE MEZZANINE', 'SALONS CÉLESTE & NÉON', '#170a20', '#67e8f9'));
  const galMat = trackMat(
    new THREE.MeshStandardMaterial({ map: galTex, emissiveMap: galTex, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.3 }),
  );
  const galSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.4, 1.35)), galMat);
  galSign.position.set(40.35, 2.55, 0);
  galSign.rotation.y = Math.PI / 2;
  group.add(galSign);

  // --- 2. Grand Escalier Doré (rampe x [48.2, 57.8]) ---
  const stepCount = 22;
  const stepDepth = (STAIRS.maxX - STAIRS.minX) / stepCount;
  const riseTotal = MEZZANINE_FLOOR_Y;
  for (let i = 0; i < stepCount; i++) {
    const h = ((i + 1) / stepCount) * riseTotal;
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(stepDepth + 0.02, h, 6.4)),
      i % 2 === 0 ? marbleMat : deckWoodMat,
    );
    step.position.set(STAIRS.minX + (i + 0.5) * stepDepth, h / 2, 0);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
  }

  // Murs bas de l'escalier + mains courantes dorées en pente
  const slopeAngle = Math.atan2(riseTotal, STAIRS.maxX - STAIRS.minX);
  const railLength = Math.hypot(STAIRS.maxX - STAIRS.minX, riseTotal) + 0.8;
  for (const sz of [-3.45, 3.45]) {
    const stairWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.8, riseTotal + 0.3, 0.45)), wallMat);
    stairWall.position.set((STAIRS.minX + STAIRS.maxX) / 2, (riseTotal + 0.3) / 2 - 0.15, sz);
    stairWall.rotation.x = sz > 0 ? -slopeAngle : slopeAngle;
    group.add(stairWall);

    const rail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, railLength, 10)), goldMat);
    rail.rotation.x = Math.PI / 2 - (sz > 0 ? slopeAngle : -slopeAngle);
    rail.position.set((STAIRS.minX + STAIRS.maxX) / 2, riseTotal / 2 + 0.95, sz + (sz > 0 ? -0.42 : 0.42));
    group.add(rail);

    for (let p = 0; p <= 3; p++) {
      const px = STAIRS.minX + ((STAIRS.maxX - STAIRS.minX) * p) / 3;
      const py = ((px - STAIRS.minX) / (STAIRS.maxX - STAIRS.minX)) * riseTotal;
      const baluster = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8)), goldMat);
      baluster.position.set(px, py + 0.48, sz + (sz > 0 ? -0.42 : 0.42));
      group.add(baluster);
    }
  }

  const stairTex = trackTex(createSignTexture('GRAND ESCALIER DORÉ', 'VERS L’ÉTAGE MEZZANINE', '#2b1005', '#fde047'));
  const stairMat = trackMat(
    new THREE.MeshStandardMaterial({ map: stairTex, emissiveMap: stairTex, emissive: 0xffffff, emissiveIntensity: 0.72, roughness: 0.3 }),
  );
  const stairSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.0, 1.2)), stairMat);
  stairSign.position.set(48.4, 2.9, 0);
  stairSign.rotation.y = Math.PI / 2;
  group.add(stairSign);

  // --- 3. Plateau de l'étage (x [57.8, 88]) ---
  const deckCenterX = (MEZZANINE_DECK.minX + MEZZANINE_DECK.maxX) / 2;
  const deckCenterZ = (MEZZANINE_DECK.minZ + MEZZANINE_DECK.maxZ) / 2;
  const deckW = MEZZANINE_DECK.maxX - MEZZANINE_DECK.minX;
  const deckD = MEZZANINE_DECK.maxZ - MEZZANINE_DECK.minZ;

  const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(deckW, 0.38, deckD)), deckWoodMat);
  slab.position.set(deckCenterX, MEZZANINE_FLOOR_Y - 0.19, deckCenterZ);
  slab.receiveShadow = true;
  group.add(slab);

  // Tapis des trois espaces
  const foyerRug = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(deckW - 0.8, 13.2)), foyerCarpetMat);
  foyerRug.rotation.x = -Math.PI / 2;
  foyerRug.position.set(deckCenterX, MEZZANINE_FLOOR_Y + 0.02, -3.0);
  group.add(foyerRug);

  const celesteRug = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14.0, 51.0)), celesteCarpetMat);
  celesteRug.rotation.x = -Math.PI / 2;
  celesteRug.position.set(65.0, MEZZANINE_FLOOR_Y + 0.021, -36.0);
  group.add(celesteRug);

  const neonRug = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14.6, 51.0)), neonCarpetMat);
  neonRug.rotation.x = -Math.PI / 2;
  neonRug.position.set(80.3, MEZZANINE_FLOOR_Y + 0.021, -36.0);
  group.add(neonRug);

  // Colonnes de support (visuelles, sous le plateau)
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.62, MEZZANINE_FLOOR_Y, 10));
  for (const [cx, cz] of [
    [61.5, -8.0],
    [61.5, -30.0],
    [61.5, -52.0],
    [72.9, -58.5],
    [84.5, -8.0],
    [84.5, -30.0],
    [84.5, -52.0],
  ] as Array<[number, number]>) {
    const col = new THREE.Mesh(colGeo, marbleMat);
    col.position.set(cx, MEZZANINE_FLOOR_Y / 2 - 0.19, cz);
    col.castShadow = true;
    group.add(col);
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.3, 1.3)), goldMat);
    cap.position.set(cx, MEZZANINE_FLOOR_Y - 0.34, cz);
    group.add(cap);
  }

  // Murs du plateau (h = 4.6 au-dessus du plancher)
  const wallH = 4.6;
  const wallTop = MEZZANINE_FLOOR_Y + wallH;
  const addDeckWall = (
    cx: number,
    cz: number,
    w: number,
    d: number,
  ) => {
    const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, wallH, d)), wallMat);
    wall.position.set(cx, MEZZANINE_FLOOR_Y + wallH / 2, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.22, 0.3, d + 0.22)), goldMat);
    cornice.position.set(cx, wallTop + 0.12, cz);
    group.add(cornice);
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.16, 0.2, d + 0.16)), goldMat);
    base.position.set(cx, MEZZANINE_FLOOR_Y + 0.1, cz);
    group.add(base);
  };

  // Ouest (avec ouverture escalier z [-3.2, 3.2])
  addDeckWall(57.8, -32.6, 0.7, 58.8);
  addDeckWall(57.8, 3.6, 0.7, 0.8);
  addDeckWall(88.0, -29.0, 0.7, 66.0);
  addDeckWall(72.9, -62.0, 30.2, 0.7);
  addDeckWall(72.9, 4.0, 30.2, 0.7);
  // Cloison Céleste / Néon (porte z [-32, -24])
  addDeckWall(72.5, -47.0, 0.6, 30.0);
  addDeckWall(72.5, -17.0, 0.6, 14.0);
  // Linteaux au-dessus des portes intérieures
  const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 1.4, 8.0)), wallMat);
  lintel.position.set(72.5, MEZZANINE_FLOOR_Y + wallH - 0.85, -28.0);
  group.add(lintel);
  const lintelTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.22, 8.2)), goldMat);
  lintelTrim.position.set(72.5, MEZZANINE_FLOOR_Y + wallH - 1.55, -28.0);
  group.add(lintelTrim);

  // Plafond
  const ceiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(deckW + 0.8, 0.3, deckD + 0.8)), darkTrimMat);
  ceiling.position.set(deckCenterX, 9.05, deckCenterZ);
  group.add(ceiling);

  // lustres
  const chandelierGeo = trackGeo(new THREE.TorusGeometry(0.85, 0.06, 10, 28));
  const chandelier2Geo = trackGeo(new THREE.TorusGeometry(0.55, 0.05, 10, 24));
  for (const [cx, cz] of [
    [65.0, -30.0],
    [80.5, -30.0],
    [70.0, -3.0],
    [65.0, -50.0],
    [80.5, -50.0],
  ] as Array<[number, number]>) {
    const chand = new THREE.Group();
    const ring = new THREE.Mesh(chandelierGeo, goldMat);
    ring.rotation.x = Math.PI / 2;
    chand.add(ring);
    const ring2 = new THREE.Mesh(chandelier2Geo, goldMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.y = 0.28;
    chand.add(ring2);
    for (let b = 0; b < 6; b++) {
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 8, 8)), sconceMat);
      const a = (b / 6) * Math.PI * 2;
      bulb.position.set(Math.cos(a) * 0.85, 0.05, Math.sin(a) * 0.85);
      chand.add(bulb);
    }
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8)), goldMat);
    stem.position.y = 0.85;
    chand.add(stem);
    chand.position.set(cx, 7.35, cz);
    group.add(chand);
    animated.push({ obj: chand, kind: 'bob', baseY: 7.35, speed: 0.9, phase: cx + cz });
  }

  // --- 4. Foyer : Fontaine de Cristal, Bar VIP, Lounge, Piano sur estrade & Enseignes ---
  const emeraldNeonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 1.5, roughness: 0.2 }),
  );
  const velvetRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.85, flatShading: true }));
  const waterGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x06b6d4, emissiveIntensity: 0.9, roughness: 0.15, transparent: true, opacity: 0.85 }),
  );

  // Canapé Ouest (mezz-foyer-sofa)
  const sofaBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.5, 1.15)), sofaMat);
  sofaBase.position.set(62.5, MEZZANINE_FLOOR_Y + 0.32, 2.9);
  group.add(sofaBase);
  const sofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.85, 0.3)), sofaMat);
  sofaBack.position.set(62.5, MEZZANINE_FLOOR_Y + 0.82, 3.45);
  group.add(sofaBack);

  // Fontaine de Cristal Sucrée au centre-nord du Foyer (mezz-foyer-fountain x=70, z=-6.2)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(70.0, MEZZANINE_FLOOR_Y, -6.2);
  const fRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.02, 1.12, 0.42, 16)), marbleMat);
  fRim.position.y = 0.21;
  fountainGroup.add(fRim);
  const fPool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.84, 0.1, 16)), waterGlowMat);
  fPool.position.y = 0.42;
  fountainGroup.add(fPool);
  const fPillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.32, 1.05, 12)), goldMat);
  fPillar.position.y = 0.85;
  fountainGroup.add(fPillar);
  const fUpperBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.24, 0.22, 14)), marbleMat);
  fUpperBowl.position.y = 1.32;
  fountainGroup.add(fUpperBowl);
  const fCrystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.34, 0)), neonCyanMat);
  fCrystal.position.y = 1.92;
  fountainGroup.add(fCrystal);
  animated.push({ obj: fCrystal, kind: 'spin', baseY: 1.92, speed: 1.5, phase: 0.4 });
  group.add(fountainGroup);

  // Bar du foyer (mezz-foyer-bar) + enseigne néon
  const barBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 1.15, 1.3)), woodMat);
  barBody.position.set(79.5, MEZZANINE_FLOOR_Y + 0.6, 2.7);
  group.add(barBody);
  const barTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.7, 0.14, 1.5)), goldMat);
  barTop.position.set(79.5, MEZZANINE_FLOOR_Y + 1.22, 2.7);
  group.add(barTop);
  const barRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.08, 0.08)), neonPinkMat);
  barRail.position.set(79.5, MEZZANINE_FLOOR_Y + 1.12, 1.96);
  group.add(barRail);
  const barBackShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.12, 0.5)), woodMat);
  barBackShelf.position.set(79.5, MEZZANINE_FLOOR_Y + 2.3, 3.55);
  group.add(barBackShelf);
  const bottleGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.12, 0.42, 8));
  for (let i = 0; i < 6; i++) {
    const bottle = new THREE.Mesh(bottleGeo, i % 2 === 0 ? neonCyanMat : neonPinkMat);
    bottle.position.set(77.9 + i * 0.62, MEZZANINE_FLOOR_Y + 2.55, 3.55);
    group.add(bottle);
  }
  for (let i = 0; i < 3; i++) {
    const stool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.3, 0.24, 0.62, 10)), darkTrimMat);
    stool.position.set(78.0 + i * 1.5, MEZZANINE_FLOOR_Y + 0.38, 1.6);
    group.add(stool);
  }
  const barSignTex = trackTex(createSignTexture('BAR ROYAL VIP', 'COCKTAILS & ÉLIXIRS', '#1f0718', '#f9a8d4'));
  const barSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: barSignTex, emissiveMap: barSignTex, emissive: 0xffffff, emissiveIntensity: 0.78, roughness: 0.3 }),
  );
  const barSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 1.05)), barSignMat);
  barSign.position.set(79.5, MEZZANINE_FLOOR_Y + 3.25, 3.52);
  barSign.rotation.y = Math.PI;
  group.add(barSign);

  // Portiques d'entrée vers Salon Céleste (x=65, z=-9.6) & Salon Néon (x=80.5, z=-9.6)
  for (const [ax, title, sub, col] of [
    [65.0, 'SALON CÉLESTE', 'BACCARAT · BATAILLE · ARCADE', '#67e8f9'],
    [80.5, 'SALON NÉON', 'CLUB DJ · POKER · PINCE DORÉE', '#f472b6'],
  ] as Array<[number, string, string, string]>) {
    for (const s of [-2.8, 2.8]) {
      const colPillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 3.6, 10)), goldMat);
      colPillar.position.set(ax + s, MEZZANINE_FLOOR_Y + 1.8, -9.6);
      group.add(colPillar);
    }
    const headerTex = trackTex(createSignTexture(title, sub, '#12071d', col));
    const headerMat = trackMat(
      new THREE.MeshStandardMaterial({ map: headerTex, emissiveMap: headerTex, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.28 }),
    );
    const header = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 1.0, 0.24)), darkTrimMat);
    header.position.set(ax, MEZZANINE_FLOOR_Y + 3.7, -9.6);
    group.add(header);
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.5, 0.9)), headerMat);
    face.position.set(ax, MEZZANINE_FLOOR_Y + 3.7, -9.46);
    group.add(face);
  }

  // Plantes décoratives
  const plantPotGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.38, 0.5, 8));
  const plantGeo = trackGeo(new THREE.ConeGeometry(0.42, 0.9, 7));
  const plantMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85, flatShading: true }));
  const potMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }));
  for (const [px, pz] of [
    [59.4, -8.4],
    [86.6, -8.4],
    [59.4, -56.0],
    [86.6, -56.0],
    [74.2, 2.9],
  ] as Array<[number, number]>) {
    const pot = new THREE.Mesh(plantPotGeo, potMat);
    pot.position.set(px, MEZZANINE_FLOOR_Y + 0.28, pz);
    group.add(pot);
    const plant = new THREE.Mesh(plantGeo, plantMat);
    plant.position.set(px, MEZZANINE_FLOOR_Y + 1.0, pz);
    group.add(plant);
  }

  // --- 5. Salon Céleste : Planétarium Astrolabe, Étoiles, Médaillons, Vitrine Trophées & Banquette ---
  const planetarium = new THREE.Group();
  planetarium.position.set(65.0, MEZZANINE_FLOOR_Y + 4.15, -35.0);
  const pRing1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.75, 0.065, 10, 36)), goldMat);
  pRing1.rotation.x = Math.PI * 0.36;
  planetarium.add(pRing1);
  const pRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.3, 0.055, 10, 30)), neonCyanMat);
  pRing2.rotation.y = Math.PI * 0.28;
  planetarium.add(pRing2);
  const pRing3 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.85, 0.05, 8, 24)), goldMat);
  pRing3.rotation.x = -Math.PI * 0.42;
  planetarium.add(pRing3);
  const pSun = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.4, 1)), starMat);
  planetarium.add(pSun);
  group.add(planetarium);
  animated.push({ obj: pRing1, kind: 'spin', baseY: 0, speed: 0.45, phase: 0 });
  animated.push({ obj: pRing2, kind: 'spin', baseY: 0, speed: -0.65, phase: 1.1 });
  animated.push({ obj: pRing3, kind: 'spin', baseY: 0, speed: 0.9, phase: 2.2 });

  // Étoiles flottantes du Salon Céleste
  const starGeo = trackGeo(new THREE.OctahedronGeometry(0.22, 0));
  for (let i = 0; i < 12; i++) {
    const star = new THREE.Mesh(starGeo, i % 3 === 0 ? neonCyanMat : starMat);
    star.position.set(
      59.8 + (i % 4) * 3.4,
      MEZZANINE_FLOOR_Y + 2.7 + (i % 3) * 0.55,
      -15.0 - Math.floor(i / 4) * 16.5,
    );
    group.add(star);
    animated.push({ obj: star, kind: 'spin', baseY: star.position.y, speed: 1.2 + (i % 3) * 0.4, phase: i });
  }

  // Médaillons dorés incrustés sous les tables du Salon Céleste
  const medallionGeo = trackGeo(new THREE.RingGeometry(1.85, 2.05, 28));
  for (const mz of [-17.5, -30.5, -50.0]) {
    const med = new THREE.Mesh(medallionGeo, goldMat);
    med.rotation.x = -Math.PI / 2;
    med.position.set(65.0, MEZZANINE_FLOOR_Y + 0.032, mz);
    group.add(med);
  }

  // Vitrine aux Trophées (mezz-celeste-trophy x=59.8, z=-38.5)
  const vitrineBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.0, 1.85)), woodMat);
  vitrineBase.position.set(59.8, MEZZANINE_FLOOR_Y + 0.52, -38.5);
  group.add(vitrineBase);
  const vitrineTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.1, 1.95)), goldMat);
  vitrineTop.position.set(59.8, MEZZANINE_FLOOR_Y + 1.05, -38.5);
  group.add(vitrineTop);
  const trophyCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.12, 0.52, 12)), goldMat);
  trophyCup.position.set(59.8, MEZZANINE_FLOOR_Y + 1.38, -38.5);
  group.add(trophyCup);
  animated.push({ obj: trophyCup, kind: 'spin', baseY: MEZZANINE_FLOOR_Y + 1.38, speed: 1.4, phase: 0.7 });

  // Banquette VIP Céleste (mezz-celeste-sofa x=69.6, z=-13.0)
  const cSofaBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.5, 2.7)), sofaMat);
  cSofaBase.position.set(69.6, MEZZANINE_FLOOR_Y + 0.3, -13.0);
  group.add(cSofaBase);
  const cSofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.85, 2.7)), sofaMat);
  cSofaBack.position.set(70.1, MEZZANINE_FLOOR_Y + 0.78, -13.0);
  group.add(cSofaBack);

  const celesteSignTex = trackTex(createSignTexture('SALON CÉLESTE', 'BACCARAT · BATAILLE · ARCADE', '#0a1228', '#fde047'));
  const celesteSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: celesteSignTex, emissiveMap: celesteSignTex, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.3 }),
  );
  const celesteSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 1.6)), celesteSignMat);
  celesteSign.position.set(65.0, MEZZANINE_FLOOR_Y + 3.4, -61.55);
  group.add(celesteSign);

  // --- 6. Salon Néon : Scène DJ, Piste de Danse Animée, Arches Néon, Arcades & Tables Cocktail ---
  // Scène DJ Nord (mezz-neon-dj x=80.2, z=-58.6)
  const stageDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 0.42, 2.4)), darkTrimMat);
  stageDeck.position.set(80.2, MEZZANINE_FLOOR_Y + 0.21, -58.6);
  group.add(stageDeck);
  const stageTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.35, 0.08, 2.55)), neonPinkMat);
  stageTrim.position.set(80.2, MEZZANINE_FLOOR_Y + 0.42, -58.6);
  group.add(stageTrim);
  const djBooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 1.05, 0.9)), darkTrimMat);
  djBooth.position.set(80.2, MEZZANINE_FLOOR_Y + 0.95, -58.2);
  group.add(djBooth);
  const djDeckGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.12, 0.8)), neonCyanMat);
  djDeckGlow.position.set(80.2, MEZZANINE_FLOOR_Y + 1.48, -58.2);
  group.add(djDeckGlow);

  // Colonnes égaliseur audio animées derrière la régie DJ
  const eqBars: THREE.Mesh[] = [];
  const eqGeo = trackGeo(new THREE.BoxGeometry(0.42, 1.6, 0.32));
  const eqMats = [neonCyanMat, neonPinkMat, emeraldNeonMat, starMat];
  for (let b = 0; b < 8; b++) {
    const bar = new THREE.Mesh(eqGeo, eqMats[b % eqMats.length]);
    bar.position.set(77.7 + b * 0.72, MEZZANINE_FLOOR_Y + 1.4, -59.5);
    group.add(bar);
    eqBars.push(bar);
  }

  // Boule à facettes Bonbon au-dessus de la piste
  const discoOrb = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.65, 1)), goldMat);
  discoOrb.position.set(80.3, MEZZANINE_FLOOR_Y + 3.55, -40.0);
  group.add(discoOrb);
  animated.push({ obj: discoOrb, kind: 'spin', baseY: MEZZANINE_FLOOR_Y + 3.55, speed: 1.35, phase: 0 });

  // Piste de danse lumineuse (5 x 4 dalles animées, sans collision)
  const danceTiles: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; idx: number }> = [];
  const tileGeo = trackGeo(new THREE.PlaneGeometry(1.55, 1.55));
  const dancePalette = [0x22d3ee, 0xec4899, 0xa855f7, 0x10b981];
  for (let gx = 0; gx < 5; gx++) {
    for (let gz = 0; gz < 4; gz++) {
      const col = dancePalette[(gx + gz) % dancePalette.length];
      const tMat = trackMat(
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.75, roughness: 0.25 }),
      );
      const tile = new THREE.Mesh(tileGeo, tMat);
      tile.rotation.x = -Math.PI / 2;
      tile.position.set(77.0 + gx * 1.7, MEZZANINE_FLOOR_Y + 0.035, -42.6 + gz * 1.7);
      group.add(tile);
      danceTiles.push({ mesh: tile, mat: tMat, idx: gx * 4 + gz });
    }
  }

  // 4 Arches Néon traversant le Salon Néon (hauteur libre 3.5m)
  for (let i = 0; i < 4; i++) {
    const az = -14.5 - i * 11.0;
    const archMatCurr = i % 2 === 0 ? neonCyanMat : neonPinkMat;
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.4, 0.16, 0.2)), archMatCurr);
    topBar.position.set(80.1, MEZZANINE_FLOOR_Y + 4.05, az);
    group.add(topBar);
    for (const sx of [72.95, 87.35]) {
      const sideCol = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 3.9, 0.2)), archMatCurr);
      sideCol.position.set(sx, MEZZANINE_FLOOR_Y + 2.0, az);
      group.add(sideCol);
    }
  }

  // Bandes néon verticales de paroi
  for (let i = 0; i < 6; i++) {
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.6, 0.14)), i % 2 === 0 ? neonCyanMat : neonPinkMat);
    strip.position.set(72.85, MEZZANINE_FLOOR_Y + 1.9, -46.0 + i * 5.2);
    group.add(strip);
    const strip2 = strip.clone();
    strip2.position.set(87.55, MEZZANINE_FLOOR_Y + 1.9, -46.0 + i * 5.2);
    group.add(strip2);
  }

  const neonSignTex = trackTex(createSignTexture('SALON NÉON', 'CLUB DJ · POKER · PINCE DORÉE', '#12051f', '#c084fc'));
  const neonSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: neonSignTex, emissiveMap: neonSignTex, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.3 }),
  );
  const neonSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 1.6)), neonSignMat);
  neonSign.position.set(80.2, MEZZANINE_FLOOR_Y + 3.45, -61.55);
  group.add(neonSign);

  // --- 7. Boutique VIP, Piano sur estrade, Lounge & Bornes d'arcade ---
  const vipDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.15, 0.9)), woodMat);
  vipDesk.position.set(74.8, MEZZANINE_FLOOR_Y + 0.6, 2.0);
  group.add(vipDesk);
  const vipTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.12, 1.05)), goldMat);
  vipTop.position.set(74.8, MEZZANINE_FLOOR_Y + 1.2, 2.0);
  group.add(vipTop);
  const vipSignTex = trackTex(createSignTexture('BOUTIQUE VIP', 'TRÈFLES, COFFRES & CHAMPAGNE', '#0c2a3f', '#7dd3fc'));
  const vipSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: vipSignTex, emissiveMap: vipSignTex, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.3 }),
  );
  const vipSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 1.05)), vipSignMat);
  vipSign.position.set(74.8, MEZZANINE_FLOOR_Y + 2.5, 3.45);
  vipSign.rotation.y = Math.PI;
  group.add(vipSign);

  // Piano à queue sur estrade dorée (coin est du foyer)
  const pianoDais = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.16, 2.4)), velvetRedMat);
  pianoDais.position.set(85.6, MEZZANINE_FLOOR_Y + 0.08, -7.4);
  group.add(pianoDais);
  const pianoBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.9, 0.9, 1.9)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.25 })),
  );
  pianoBody.position.set(85.6, MEZZANINE_FLOOR_Y + 0.85, -7.4);
  group.add(pianoBody);
  const pianoLid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.9, 0.08, 1.9)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.3, metalness: 0.3 })),
  );
  pianoLid.position.set(85.6, MEZZANINE_FLOOR_Y + 1.38, -7.4);
  pianoLid.rotation.z = 0.16;
  group.add(pianoLid);
  const pianoKeys = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.1, 0.4)), whiteCandyKeysMat);
  pianoKeys.position.set(85.2, MEZZANINE_FLOOR_Y + 1.12, -6.3);
  group.add(pianoKeys);
  const pianoStool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.3, 0.24, 0.55, 10)), darkTrimMat);
  pianoStool.position.set(85.6, MEZZANINE_FLOOR_Y + 0.4, -5.9);
  group.add(pianoStool);

  // Salon lounge central (canapé + table)
  const sofa2Base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.5, 1.1)), sofaMat);
  sofa2Base.position.set(76.0, MEZZANINE_FLOOR_Y + 0.32, -7.3);
  group.add(sofa2Base);
  const sofa2Back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.85, 0.28)), sofaMat);
  sofa2Back.position.set(76.0, MEZZANINE_FLOOR_Y + 0.82, -7.85);
  group.add(sofa2Back);
  const loungeTable2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 16)), woodMat);
  loungeTable2.position.set(76.0, MEZZANINE_FLOOR_Y + 0.52, -5.6);
  group.add(loungeTable2);
  const loungeVase = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 10)), neonPinkMat);
  loungeVase.position.set(76.0, MEZZANINE_FLOOR_Y + 0.72, -5.6);
  group.add(loungeVase);

  // Tables de jeu décoratives du Salon Céleste
  const cardTableTop = trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 8));
  const cardTableLeg = trackGeo(new THREE.CylinderGeometry(0.28, 0.4, 0.95, 10));
  const chipGeo2 = trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 10));
  for (const [tx, tz] of [
    [60.4, -22.5],
    [69.8, -42.0],
  ] as Array<[number, number]>) {
    const leg = new THREE.Mesh(cardTableLeg, darkTrimMat);
    leg.position.set(tx, MEZZANINE_FLOOR_Y + 0.48, tz);
    group.add(leg);
    const top = new THREE.Mesh(cardTableTop, celesteFeltMat);
    top.position.set(tx, MEZZANINE_FLOOR_Y + 1.05, tz);
    group.add(top);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.06, 8, 24)), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(tx, MEZZANINE_FLOOR_Y + 1.1, tz);
    group.add(rim);
    for (let c = 0; c < 3; c++) {
      const chip = new THREE.Mesh(chipGeo2, [goldMat, neonPinkMat, neonCyanMat][c]);
      chip.position.set(tx - 0.3 + c * 0.28, MEZZANINE_FLOOR_Y + 1.18, tz + 0.15);
      group.add(chip);
    }
  }

  // Rangée de 4 bornes d'arcade rétro du Salon Néon
  const cabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x241033, roughness: 0.5, metalness: 0.15 }));
  for (const [si, sz] of [
    [0, -18.0],
    [1, -23.0],
    [2, -35.0],
    [3, -40.0],
  ] as Array<[number, number]>) {
    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 1.9, 1.05)), cabMat);
    cab.position.set(86.5, MEZZANINE_FLOOR_Y + 0.98, sz);
    group.add(cab);
    const cabScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.7, 0.55)), si % 2 === 0 ? neonCyanMat : emeraldNeonMat);
    cabScreen.position.set(85.94, MEZZANINE_FLOOR_Y + 1.5, sz);
    cabScreen.rotation.y = -Math.PI / 2;
    group.add(cabScreen);
    const cabMarquee = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.3, 1.1)), si % 2 === 0 ? neonPinkMat : neonCyanMat);
    cabMarquee.position.set(86.5, MEZZANINE_FLOOR_Y + 2.05, sz);
    group.add(cabMarquee);
  }

  // Tables cocktail lumineuses du Salon Néon
  const neonTableTopGeo = trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 16));
  const neonTableStemGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.26, 1.05, 10));
  for (const [ti, tx, tz] of [
    [0, 75.6, -17.0],
    [1, 75.6, -49.5],
  ] as Array<[number, number, number]>) {
    const stem = new THREE.Mesh(neonTableStemGeo, darkTrimMat);
    stem.position.set(tx, MEZZANINE_FLOOR_Y + 0.52, tz);
    group.add(stem);
    const top = new THREE.Mesh(neonTableTopGeo, ti === 0 ? neonPinkMat : emeraldNeonMat);
    top.position.set(tx, MEZZANINE_FLOOR_Y + 1.08, tz);
    group.add(top);
  }

  // Cadres dorés aux murs des salons
  const artFrame = trackGeo(new THREE.BoxGeometry(1.3, 1.7, 0.08));
  for (const [ax, az, ry] of [
    [59.0, -26.0, Math.PI / 2],
    [59.0, -44.0, Math.PI / 2],
    [87.0, -46.0, Math.PI / 2],
    [70.0, -60.9, 0],
  ] as Array<[number, number, number]>) {
    const frame = new THREE.Mesh(artFrame, goldMat);
    frame.position.set(ax, MEZZANINE_FLOOR_Y + 2.2, az);
    frame.rotation.y = ry;
    group.add(frame);
    const canvas = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 1.5, 0.03)), [neonCyanMat, neonPinkMat, starMat, sconceMat][(ax + az) % 4 | 0]);
    canvas.position.set(ax + (ry === 0 ? 0 : ax > 70 ? -0.05 : 0.05), MEZZANINE_FLOOR_Y + 2.2, az + (ry === 0 ? -0.06 : 0));
    canvas.rotation.y = ry;
    group.add(canvas);
  }

  // Rambarde dorée autour de la trémie d'escalier (côté plateau)
  for (const rz of [-3.4, 3.4]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.09, 2.4)), goldMat);
    rail.position.set(58.4, MEZZANINE_FLOOR_Y + 0.95, rz * 0.72);
    group.add(rail);
  }

  return {
    group,
    update(elapsed: number) {
      for (const a of animated) {
        if (a.kind === 'bob') {
          a.obj.position.y = a.baseY + Math.sin(elapsed * a.speed + a.phase) * 0.07;
        } else {
          a.obj.rotation.y = elapsed * a.speed + a.phase;
          if (a.baseY > 0) {
            a.obj.position.y = a.baseY + Math.sin(elapsed * (a.speed * 0.8) + a.phase) * 0.12;
          }
        }
      }
      for (let i = 0; i < eqBars.length; i++) {
        const pulse = 0.45 + 0.65 * Math.abs(Math.sin(elapsed * 4.2 + i * 0.85));
        eqBars[i].scale.y = pulse;
        eqBars[i].position.y = MEZZANINE_FLOOR_Y + 0.6 + pulse * 0.8;
      }
      for (let i = 0; i < danceTiles.length; i++) {
        const dtile = danceTiles[i];
        dtile.mat.emissiveIntensity = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 3.4 + dtile.idx * 0.9));
      }
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
