import * as THREE from 'three';
import {
  AIRPORT_BOUNDS,
  AIRPORT_CONNECTOR_ZONE,
  APRON_RECT,
  CONTROL_TOWER,
  HANGAR_BUILDING,
  HELIPAD_SPOT,
  RUNWAY_RECT,
} from '../game/airportLayout';

export interface AircraftMeshHandle {
  root: THREE.Group;
  craftGroup: THREE.Group;
  shadow: THREE.Mesh;
  primaryRotor: THREE.Group;
  secondaryRotor: THREE.Group | null;
  boostFlames: THREE.Mesh[];
  dispose: () => void;
}

export interface AirportWorldSystem {
  group: THREE.Group;
  planeMesh: AircraftMeshHandle;
  heliMesh: AircraftMeshHandle;
  update: (elapsed: number) => void;
  dispose: () => void;
}

/**
 * Construit l'Avion Bonbon Express (silhouette composite 10+ pièces : fuselage, ailes en flèche,
 * empennage, verrière cockpit, train d'atterrissage, hélice tri-pale & postcombustion).
 */
export function buildAirplaneMesh(): AircraftMeshHandle {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const root = new THREE.Group();
  const craftGroup = new THREE.Group();
  root.add(craftGroup);

  const fuselageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.25, flatShading: true }),
  );
  const stripeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.42, metalness: 0.2, flatShading: true }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.65, flatShading: true }),
  );
  const canopyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.14, metalness: 0.6, flatShading: true }),
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 }),
  );
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 }));
  const flameMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 }),
  );
  const navRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 1.6 }),
  );
  const navGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.6 }),
  );
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x09040a, transparent: true, opacity: 0.3, depthWrite: false }),
  );

  // Ombre au sol dynamique (reste au sol sous l'avion)
  const shadow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.1, 16)), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // 1) Fuselage principal (+Z = nez)
  const bodyGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.56, 5.4, 10));
  bodyGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(bodyGeo, fuselageMat);
  fuselage.position.set(0, 1.35, 0);
  fuselage.castShadow = true;
  craftGroup.add(fuselage);

  // Bande décorative Candy Red
  const belt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.24, 4.4)), stripeMat);
  belt.position.set(0, 1.35, -0.1);
  craftGroup.add(belt);

  // 2) Cône de nez aérodynamique (+Z)
  const noseGeo = trackGeo(new THREE.ConeGeometry(0.68, 1.35, 10));
  noseGeo.rotateX(Math.PI / 2);
  const nose = new THREE.Mesh(noseGeo, stripeMat);
  nose.position.set(0, 1.35, 3.35);
  nose.castShadow = true;
  craftGroup.add(nose);

  // 3) Verrière de cockpit vitrée
  const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.54, 1.75)), canopyMat);
  canopy.position.set(0, 1.98, 0.85);
  craftGroup.add(canopy);

  // 4) Grandes ailes principales (envergure 7.8 m) + feux de bout d'aile
  const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 0.16, 1.65)), fuselageMat);
  wing.position.set(0, 1.24, 0.45);
  wing.castShadow = true;
  craftGroup.add(wing);

  const tipL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.22, 1.45)), stripeMat);
  tipL.position.set(-3.95, 1.28, 0.4);
  craftGroup.add(tipL);
  const tipR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.22, 1.45)), stripeMat);
  tipR.position.set(3.95, 1.28, 0.4);
  craftGroup.add(tipR);

  const strobeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 8, 6)), navRedMat);
  strobeL.position.set(-4.12, 1.38, 0.4);
  craftGroup.add(strobeL);
  const strobeR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 8, 6)), navGreenMat);
  strobeR.position.set(4.12, 1.38, 0.4);
  craftGroup.add(strobeR);

  // 5) Empennage arrière (dérive verticale + stabilisateur horizontal)
  const hStab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.12, 0.85)), stripeMat);
  hStab.position.set(0, 1.52, -2.55);
  craftGroup.add(hStab);

  const vFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 1.28, 1.05)), stripeMat);
  vFin.position.set(0, 2.08, -2.5);
  vFin.castShadow = true;
  craftGroup.add(vFin);

  // 6) Train d'atterrissage tricycle
  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.85, 6));
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 10));
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [gx, gz] of [
    [0, 2.25],
    [-1.2, -0.15],
    [1.2, -0.15],
  ]) {
    const strut = new THREE.Mesh(strutGeo, metalMat);
    strut.position.set(gx, 0.65, gz);
    craftGroup.add(strut);
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.position.set(gx, 0.28, gz);
    craftGroup.add(wheel);
  }

  // 7) Hélice avant tri-pale animée
  const primaryRotor = new THREE.Group();
  primaryRotor.position.set(0, 1.35, 4.05);
  const spinner = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.42, 8)), goldMat);
  spinner.rotation.x = Math.PI / 2;
  primaryRotor.add(spinner);

  const bladeGeo = trackGeo(new THREE.BoxGeometry(0.16, 1.25, 0.05));
  for (let b = 0; b < 3; b++) {
    const bladeWrap = new THREE.Group();
    bladeWrap.rotation.z = (b * Math.PI * 2) / 3;
    const blade = new THREE.Mesh(bladeGeo, metalMat);
    blade.position.y = 0.68;
    bladeWrap.add(blade);
    primaryRotor.add(bladeWrap);
  }
  craftGroup.add(primaryRotor);

  // 8) Flammes de postcombustion arrière
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.26, 1.45, 7));
  flameGeo.rotateX(-Math.PI / 2);
  const boostFlames: THREE.Mesh[] = [];
  for (const fx of [-0.28, 0.28]) {
    const f = new THREE.Mesh(flameGeo, flameMat);
    f.position.set(fx, 1.3, -3.45);
    f.visible = false;
    craftGroup.add(f);
    boostFlames.push(f);
  }

  return {
    root,
    craftGroup,
    shadow,
    primaryRotor,
    secondaryRotor: null,
    boostFlames,
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Construit l'Hélico Guimauve VIP (silhouette composite 10+ pièces : cabine arrondie,
 * bulle cockpit vitrée, patins d'atterrissage, poutre de queue, rotor principal quadri-pale & anticouple).
 */
export function buildHelicopterMesh(): AircraftMeshHandle {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const root = new THREE.Group();
  const craftGroup = new THREE.Group();
  root.add(craftGroup);

  const hullMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.35, flatShading: true }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.55, flatShading: true }),
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14, metalness: 0.65, flatShading: true }),
  );
  const skidMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.65 }),
  );
  const rotorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 }));
  const flameMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.88 }));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x09040a, transparent: true, opacity: 0.32, depthWrite: false }),
  );

  const shadow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.7, 16)), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // 1) Cabine principale
  const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.55, 3.1)), hullMat);
  cabin.position.set(0, 1.38, 0.25);
  cabin.castShadow = true;
  craftGroup.add(cabin);

  // 2) Bulle cockpit avant (+Z)
  const noseBubble = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.95, 10, 8)), glassMat);
  noseBubble.scale.set(0.92, 0.78, 1.15);
  noseBubble.position.set(0, 1.36, 1.65);
  craftGroup.add(noseBubble);

  // 3) Nacelles moteurs latérales
  const podGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.28, 1.6, 8));
  podGeo.rotateX(Math.PI / 2);
  for (const px of [-0.92, 0.92]) {
    const pod = new THREE.Mesh(podGeo, accentMat);
    pod.position.set(px, 1.98, -0.2);
    craftGroup.add(pod);
  }

  // 4) Patins d'atterrissage (skids)
  const skidBarGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8));
  skidBarGeo.rotateX(Math.PI / 2);
  const skidLegGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.68, 6));
  for (const sx of [-1.05, 1.05]) {
    const bar = new THREE.Mesh(skidBarGeo, skidMat);
    bar.position.set(sx, 0.14, 0.25);
    craftGroup.add(bar);
    for (const sz of [-0.65, 1.1]) {
      const leg = new THREE.Mesh(skidLegGeo, skidMat);
      leg.position.set(sx, 0.44, sz);
      leg.rotation.z = sx > 0 ? 0.25 : -0.25;
      craftGroup.add(leg);
    }
  }

  // 5) Poutre de queue (-Z) & dérive verticale
  const boomGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 3.3, 8));
  boomGeo.rotateX(Math.PI / 2);
  const boom = new THREE.Mesh(boomGeo, hullMat);
  boom.position.set(0, 1.56, -2.55);
  boom.castShadow = true;
  craftGroup.add(boom);

  const tailFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.05, 0.68)), accentMat);
  tailFin.position.set(0, 1.98, -4.05);
  craftGroup.add(tailFin);

  // 6) Mât & Rotor principal quadri-pale
  const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 8)), skidMat);
  mast.position.set(0, 2.38, 0.1);
  craftGroup.add(mast);

  const primaryRotor = new THREE.Group();
  primaryRotor.position.set(0, 2.66, 0.1);
  const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 8)), accentMat);
  primaryRotor.add(hub);

  const mainBladeGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.05, 3.45));
  for (let b = 0; b < 4; b++) {
    const bw = new THREE.Group();
    bw.rotation.y = (b * Math.PI) / 2;
    const blade = new THREE.Mesh(mainBladeGeo, rotorMat);
    blade.position.z = 1.85;
    bw.add(blade);
    primaryRotor.add(bw);
  }
  craftGroup.add(primaryRotor);

  // 7) Rotor anticouple de queue
  const secondaryRotor = new THREE.Group();
  secondaryRotor.position.set(0.18, 1.98, -4.12);
  const tailBladeGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.95, 0.12));
  for (let b = 0; b < 2; b++) {
    const tb = new THREE.Mesh(tailBladeGeo, accentMat);
    tb.rotation.x = (b * Math.PI) / 2;
    secondaryRotor.add(tb);
  }
  craftGroup.add(secondaryRotor);

  // 8) Flammes turbine Boost
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.2, 1.1, 7));
  flameGeo.rotateX(-Math.PI / 2);
  const boostFlames: THREE.Mesh[] = [];
  for (const fx of [-0.92, 0.92]) {
    const f = new THREE.Mesh(flameGeo, flameMat);
    f.position.set(fx, 1.98, -1.42);
    f.visible = false;
    craftGroup.add(f);
    boostFlames.push(f);
  }

  return {
    root,
    craftGroup,
    shadow,
    primaryRotor,
    secondaryRotor,
    boostFlames,
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Construit le décor 3D complet de l'Aérodrome Candy Wing (raccordement routier, piste 18/36,
 * balisage lumineux, héliport lumineux « H », tour de contrôle radar, hangar & manche à air).
 */
export function buildAirportWorld(): AirportWorldSystem {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const turfMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdce7f3, roughness: 0.92, flatShading: true }),
  );
  const snowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78, flatShading: true }),
  );
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x242a38, roughness: 0.88, flatShading: true }),
  );
  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8, flatShading: true }),
  );
  const whitePaintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }),
  );
  const yellowPaintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }),
  );
  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.5 }),
  );
  const amberGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.5 }),
  );
  const redGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfca5a5, emissive: 0xef4444, emissiveIntensity: 1.6 }),
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65, flatShading: true }),
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45, flatShading: true }),
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.16, metalness: 0.55 }),
  );
  const fenceMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.4 }),
  );

  // 1) Socle pelouse Aérodrome + bordure est (top exactement à y = 0.0)
  const turfW = AIRPORT_BOUNDS.maxX - AIRPORT_BOUNDS.minX + 8;
  const turfD = AIRPORT_BOUNDS.maxZ - AIRPORT_BOUNDS.minZ + 6;
  const turf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(turfW, 0.2, turfD)), turfMat);
  turf.position.set(
    (AIRPORT_BOUNDS.minX + AIRPORT_BOUNDS.maxX) * 0.5 + 2,
    -0.1,
    (AIRPORT_BOUNDS.minZ + AIRPORT_BOUNDS.maxZ) * 0.5,
  );
  turf.receiveShadow = true;
  group.add(turf);

  // 2) Voie de raccordement Est depuis Boulevard Sud (z = 100, top à y = 0.035)
  const connW = AIRPORT_CONNECTOR_ZONE.maxX - AIRPORT_CONNECTOR_ZONE.minX;
  const connD = AIRPORT_CONNECTOR_ZONE.maxZ - AIRPORT_CONNECTOR_ZONE.minZ;
  const connRoad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(connW, 0.07, connD)), asphaltMat);
  connRoad.position.set(
    (AIRPORT_CONNECTOR_ZONE.minX + AIRPORT_CONNECTOR_ZONE.maxX) * 0.5,
    0.0,
    (AIRPORT_CONNECTOR_ZONE.minZ + AIRPORT_CONNECTOR_ZONE.maxZ) * 0.5,
  );
  connRoad.receiveShadow = true;
  group.add(connRoad);

  const dashGeo = trackGeo(new THREE.BoxGeometry(1.6, 0.02, 0.26));
  for (let dx = 72.5; dx <= 84.5; dx += 3.0) {
    const dash = new THREE.Mesh(dashGeo, yellowPaintMat);
    dash.position.set(dx, 0.045, 100.0);
    group.add(dash);
  }

  // 3) Tarmac / Aire de stationnement (Apron, top à y = 0.04) + voie de liaison sud vers le seuil piste
  const apronW = APRON_RECT.maxX - APRON_RECT.minX;
  const apronD = APRON_RECT.maxZ - APRON_RECT.minZ;
  const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(apronW, 0.08, apronD)), concreteMat);
  apron.position.set(
    (APRON_RECT.minX + APRON_RECT.maxX) * 0.5,
    0.0,
    (APRON_RECT.minZ + APRON_RECT.maxZ) * 0.5,
  );
  apron.receiveShadow = true;
  group.add(apron);

  const southTaxiway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.0, 0.08, 44.0)), concreteMat);
  southTaxiway.position.set(109.0, 0.0, 154.0);
  southTaxiway.receiveShadow = true;
  group.add(southTaxiway);

  // 4) Grande Piste d'atterrissage & de décollage 18/36 (top à y = 0.055)
  const runway = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(RUNWAY_RECT.width, 0.11, RUNWAY_RECT.length)),
    asphaltMat,
  );
  runway.position.set(RUNWAY_RECT.centerX, 0.0, RUNWAY_RECT.centerZ);
  runway.receiveShadow = true;
  group.add(runway);

  // Marquages blancs de seuil (piano keys) aux deux extrémités
  const pianoGeo = trackGeo(new THREE.BoxGeometry(1.2, 0.02, 6.2));
  for (const endZ of [RUNWAY_RECT.minZ + 4.5, RUNWAY_RECT.maxZ - 4.5]) {
    for (let px = -5.6; px <= 5.6; px += 2.8) {
      const key = new THREE.Mesh(pianoGeo, whitePaintMat);
      key.position.set(RUNWAY_RECT.centerX + px, 0.066, endZ);
      group.add(key);
    }
  }

  // Ligne médiane discontinue blanche sur toute la piste
  const centerDashGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.02, 4.6));
  for (let rz = RUNWAY_RECT.minZ + 11; rz <= RUNWAY_RECT.maxZ - 11; rz += 8.4) {
    const cd = new THREE.Mesh(centerDashGeo, whitePaintMat);
    cd.position.set(RUNWAY_RECT.centerX, 0.066, rz);
    group.add(cd);
  }

  // Balisage lumineux le long de la piste + feux de seuil
  const lightPoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.36, 6));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.16, 8, 6));
  for (let rz = RUNWAY_RECT.minZ; rz <= RUNWAY_RECT.maxZ; rz += 12.6) {
    const isEnd = rz <= RUNWAY_RECT.minZ + 1 || rz >= RUNWAY_RECT.maxZ - 1;
    const mat = isEnd ? redGlowMat : amberGlowMat;
    for (const sideX of [RUNWAY_RECT.minX - 0.55, RUNWAY_RECT.maxX + 0.55]) {
      const pole = new THREE.Mesh(lightPoleGeo, fenceMat);
      pole.position.set(sideX, 0.18, rz);
      group.add(pole);
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.set(sideX, 0.4, rz);
      group.add(bulb);
    }
  }

  // 5) Héliport « H » lumineux (top à y = 0.07)
  const padDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(HELIPAD_SPOT.radius, HELIPAD_SPOT.radius + 0.35, 0.12, 24)),
    concreteMat,
  );
  padDisc.position.set(HELIPAD_SPOT.x, 0.01, HELIPAD_SPOT.z);
  padDisc.receiveShadow = true;
  group.add(padDisc);

  const heliRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(HELIPAD_SPOT.radius - 0.4, 0.12, 8, 32)),
    cyanGlowMat,
  );
  heliRing.rotation.x = Math.PI / 2;
  heliRing.position.set(HELIPAD_SPOT.x, 0.085, HELIPAD_SPOT.z);
  group.add(heliRing);

  // Lettre H au centre de l'héliport
  const hSideGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.03, 4.8));
  const hBarGeo = trackGeo(new THREE.BoxGeometry(3.2, 0.03, 0.75));
  for (const hx of [-1.5, 1.5]) {
    const hs = new THREE.Mesh(hSideGeo, yellowPaintMat);
    hs.position.set(HELIPAD_SPOT.x + hx, 0.086, HELIPAD_SPOT.z);
    group.add(hs);
  }
  const hb = new THREE.Mesh(hBarGeo, yellowPaintMat);
  hb.position.set(HELIPAD_SPOT.x, 0.086, HELIPAD_SPOT.z);
  group.add(hb);

  // 6) Tour de contrôle + Radar rotatif
  const towerGroup = new THREE.Group();
  towerGroup.position.set(CONTROL_TOWER.x, 0, CONTROL_TOWER.z);
  const towerBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 1.4, 5.6)), concreteMat);
  towerBase.position.y = 0.7;
  towerBase.castShadow = true;
  towerGroup.add(towerBase);

  const towerShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 2.35, 9.6, 8)), wallMat);
  towerShaft.position.y = 6.2;
  towerShaft.castShadow = true;
  towerGroup.add(towerShaft);

  const obsDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.6, 2.6, 2.1, 8)), glassMat);
  obsDeck.position.y = 11.8;
  obsDeck.castShadow = true;
  towerGroup.add(obsDeck);

  const deckRoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.85, 3.85, 0.45, 8)), trimMat);
  deckRoof.position.y = 13.05;
  towerGroup.add(deckRoof);

  const deckRoofSnow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.92, 3.92, 0.22, 8)), snowMat);
  deckRoofSnow.position.y = 13.38;
  towerGroup.add(deckRoofSnow);

  const towerBeacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 8, 6)), redGlowMat);
  towerBeacon.position.y = 14.95;
  towerGroup.add(towerBeacon);

  const radarGroup = new THREE.Group();
  radarGroup.position.y = 13.85;
  const radarMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 1.1, 6)), fenceMat);
  radarGroup.add(radarMast);
  const radarDish = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.42, 0.24)), amberGlowMat);
  radarDish.position.y = 0.45;
  radarGroup.add(radarDish);
  towerGroup.add(radarGroup);
  group.add(towerGroup);

  // 7) Hangar Candy Wing
  const hangarGroup = new THREE.Group();
  hangarGroup.position.set(HANGAR_BUILDING.x, 0, HANGAR_BUILDING.z);
  const hangarBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(HANGAR_BUILDING.halfW * 2, 5.6, HANGAR_BUILDING.halfD * 2)),
    wallMat,
  );
  hangarBody.position.y = 2.8;
  hangarBody.castShadow = true;
  hangarGroup.add(hangarBody);

  const hangarRoof = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(HANGAR_BUILDING.halfW + 0.35, HANGAR_BUILDING.halfW + 0.35, HANGAR_BUILDING.halfD * 2 + 0.5, 10, 1, false, 0, Math.PI)),
    trimMat,
  );
  hangarRoof.rotation.z = Math.PI / 2;
  hangarRoof.rotation.y = Math.PI / 2;
  hangarRoof.position.y = 5.5;
  hangarGroup.add(hangarRoof);

  const hangarRoofSnow = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(HANGAR_BUILDING.halfW + 0.52, HANGAR_BUILDING.halfW + 0.52, HANGAR_BUILDING.halfD * 2 + 0.65, 10, 1, false, Math.PI * 0.14, Math.PI * 0.72)),
    snowMat,
  );
  hangarRoofSnow.rotation.z = Math.PI / 2;
  hangarRoofSnow.rotation.y = Math.PI / 2;
  hangarRoofSnow.position.y = 5.55;
  hangarGroup.add(hangarRoofSnow);

  const hangarDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.6, 4.2, 0.25)),
    glassMat,
  );
  hangarDoor.position.set(0, 2.1, HANGAR_BUILDING.halfD + 0.08);
  hangarGroup.add(hangarDoor);
  group.add(hangarGroup);

  // 8) Manche à air animée près du taxiway
  const windsockPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 6)), fenceMat);
  windsockPole.position.set(112.5, 2.2, 86.0);
  group.add(windsockPole);
  const windsockGroup = new THREE.Group();
  windsockGroup.position.set(112.5, 4.25, 86.0);
  const sock1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 1.45, 8)), trimMat);
  sock1.rotation.z = -Math.PI / 2;
  sock1.position.x = 0.72;
  windsockGroup.add(sock1);
  group.add(windsockGroup);

  // 9) Clôtures légères de sécurité périmétriques
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 6));
  const railGeoEW = trackGeo(new THREE.BoxGeometry(62, 0.1, 0.1));
  for (const fz of [44.3, 185.7]) {
    const rail = new THREE.Mesh(railGeoEW, fenceMat);
    rail.position.set(116, 0.9, fz);
    group.add(rail);
    for (let fx = 86; fx <= 146; fx += 12) {
      const post = new THREE.Mesh(postGeo, fenceMat);
      post.position.set(fx, 0.6, fz);
      group.add(post);
    }
  }

  // Aéronefs pilotables (gérés en position/orientation par CasinoEngine)
  const planeMesh = buildAirplaneMesh();
  const heliMesh = buildHelicopterMesh();
  group.add(planeMesh.root);
  group.add(heliMesh.root);

  return {
    group,
    planeMesh,
    heliMesh,
    update(elapsed: number) {
      radarGroup.rotation.y = elapsed * 1.45;
      windsockGroup.rotation.y = Math.sin(elapsed * 1.8) * 0.25 + 0.35;
      windsockGroup.rotation.z = Math.sin(elapsed * 4.2) * 0.08;
      const pulse = 1.0 + Math.sin(elapsed * 4.0) * 0.45;
      cyanGlowMat.emissiveIntensity = pulse;
    },
    dispose() {
      planeMesh.dispose();
      heliMesh.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
