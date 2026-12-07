import * as THREE from 'three';
import {
  CHRISTMAS_CANDY_CANES,
  CHRISTMAS_GRAND_TREES,
  CHRISTMAS_MARKET_STALLS,
  CHRISTMAS_SNOWMEN,
  CITY_BENCHES,
  CITY_BUILDINGS,
  CITY_CAFE_TABLES,
  CITY_CROSSWALKS,
  CITY_LAMPS,
  CITY_ROADS,
  CITY_TREES,
  CityBuildingConfig,
  ENTERABLE_INTERIORS,
  ICE_RINK_BOUNDS,
  INTERIOR_FURNITURE_LOCAL,
  GARAGE_BOUNDS,
  GARAGE_INTERACT_SPOT,
} from '../game/cityLayout';
import { WALL_HEIGHT } from '../game/config';
import { buildStandaloneCarMesh } from './cityActors';

export interface CityWorldResult {
  group: THREE.Group;
  setCasinoRoofVisible: (visible: boolean) => void;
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
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 114);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClockFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fefce8';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 14;
  ctx.stroke();

  ctx.fillStyle = '#1e1b4b';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = 128 + Math.sin(a) * 92;
    const y = 128 - Math.cos(a) * 92;
    ctx.beginPath();
    ctx.arc(x, y, i % 3 === 0 ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hour hand (10 o'clock)
  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(84, 92);
  ctx.stroke();

  // Minute hand (10 past)
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(186, 86);
  ctx.stroke();

  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(128, 128, 10, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCityWorld(): CityWorldResult {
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

  // --- Shared Stylized Low-Poly Winter & Christmas Materials ---
  const outerGroundMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd8e6, roughness: 0.94, metalness: 0.0, flatShading: true }),
  );
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6eff8, roughness: 0.9, metalness: 0.0, flatShading: true }),
  );
  const snowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78, metalness: 0.02, flatShading: true }),
  );
  const festiveRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.08, flatShading: true }),
  );
  const festiveGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75, metalness: 0.02, flatShading: true }),
  );
  const carrotMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55, flatShading: true }),
  );
  const coalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, flatShading: true }),
  );
  const twinkleGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.55,
      roughness: 0.22,
    }),
  );
  const twinkleRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      emissive: 0xef4444,
      emissiveIntensity: 1.45,
      roughness: 0.22,
    }),
  );
  const twinkleCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.35,
      roughness: 0.22,
    }),
  );
  const twinkleGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      emissive: 0x22c55e,
      emissiveIntensity: 1.35,
      roughness: 0.22,
    }),
  );
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x222633, roughness: 0.88, metalness: 0.05 }),
  );
  const roadLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7, metalness: 0.02 }),
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.84, metalness: 0.06 }),
  );
  const plazaStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.76, metalness: 0.08 }),
  );
  const parvisStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2732, roughness: 0.72, metalness: 0.12 }),
  );
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.08 }),
  );
  const goldMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf4c44e, metalness: 0.88, roughness: 0.22, clearcoat: 0.3 }),
  );
  const casinoFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4c1022, roughness: 0.68, metalness: 0.08 }),
  );
  const creamStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf3e8d2, roughness: 0.68, metalness: 0.04 }),
  );
  const redCarpetMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85, metalness: 0.04 }),
  );
  const darkRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b0b18, roughness: 0.74, metalness: 0.1, flatShading: true }),
  );
  const warmWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    }),
  );
  const softWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.22 }),
  );
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.65,
      roughness: 0.15,
    }),
  );
  const fountainWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.2,
    }),
  );
  const woodBenchMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75, metalness: 0.05 }),
  );
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9, flatShading: true }),
  );

  // --- 1. Base Exterior Ground Skirt (covers expanded NW/West/SW/South/Airport perimeter) ---
  const skirt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(430, 290)), outerGroundMat);
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.set(-22, -0.02, 128);
  skirt.receiveShadow = true;
  group.add(skirt);

  // Side skirts flanking the Casino wings (x in [-235, -42] and [42, 195], z in [-95, 38])
  const westWingSkirt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(195, 140)), outerGroundMat);
  westWingSkirt.rotation.x = -Math.PI / 2;
  westWingSkirt.position.set(-139.5, -0.02, -32);
  westWingSkirt.receiveShadow = true;
  group.add(westWingSkirt);

  const eastWingSkirt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(155, 140)), outerGroundMat);
  eastWingSkirt.rotation.x = -Math.PI / 2;
  eastWingSkirt.position.set(119.5, -0.02, -32);
  eastWingSkirt.receiveShadow = true;
  group.add(eastWingSkirt);

  // --- 2. Sidewalks, City Blocks, Parvis & Park Lawns (y = 0.08 top surface) ---
  const addRaisedDeck = (
    x: number,
    z: number,
    w: number,
    d: number,
    topY: number,
    mat: THREE.Material,
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, topY, d)), mat);
    mesh.position.set(x, topY * 0.5, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // North Esplanade & Casino Parvis (x [-60.8, 74], z [37, 50.8] — clear of x=-66 avenue)
  addRaisedDeck(6.6, 43.9, 134.8, 13.8, 0.08, sidewalkMat);
  addRaisedDeck(0, 44.0, 28, 13.6, 0.092, parvisStoneMat);

  // Grand VIP Red Carpet extending from Casino exit onto Parvis
  const extCarpet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.02, 9.6)), redCarpetMat);
  extCarpet.position.set(0, 0.095, 41.8);
  extCarpet.receiveShadow = true;
  group.add(extCarpet);

  // Parc Ouest du Casino (x [-60.8, -44], z [4, 37]) + North Border Park (x [-146, -60.8], z [4, 10.8])
  addRaisedDeck(-52.4, 20.5, 16.8, 33.0, 0.08, sidewalkMat);
  addRaisedDeck(-52.4, 21.5, 13.6, 29.0, 0.092, grassMat);
  addRaisedDeck(-103.4, 7.4, 85.2, 6.8, 0.08, sidewalkMat);
  addRaisedDeck(-96.0, 7.2, 64.0, 4.6, 0.092, grassMat);

  // Expanded North-West Quarter Blocks (z in [21.2, 50.8])
  addRaisedDeck(-111, 36, 19.6, 29.6, 0.08, sidewalkMat);
  addRaisedDeck(-81, 36, 19.6, 29.6, 0.08, sidewalkMat);

  // Central Plaza Block (x [-30.8, 30.8], z [61.2, 94.8])
  addRaisedDeck(0, 78, 61.6, 33.6, 0.08, sidewalkMat);
  // Place de la Fontaine ornamental central stone court
  addRaisedDeck(0, 78, 25, 25, 0.095, plazaStoneMat);
  // Snowy lawn strips flanking the central plaza court
  addRaisedDeck(-11.2, 66.5, 6.5, 4.5, 0.098, grassMat);
  addRaisedDeck(11.2, 66.5, 6.5, 4.5, 0.098, grassMat);
  addRaisedDeck(-11.2, 89.5, 6.5, 4.5, 0.098, grassMat);
  addRaisedDeck(11.2, 89.5, 6.5, 4.5, 0.098, grassMat);

  // Expanded West Blocks (Marché de Noël & Tour de l'Étoile, z [61.2, 94.8])
  addRaisedDeck(-111, 78, 19.6, 33.6, 0.08, sidewalkMat);
  addRaisedDeck(-111, 78, 17.4, 13.6, 0.095, plazaStoneMat);
  addRaisedDeck(-81, 78, 19.6, 33.6, 0.08, sidewalkMat);

  // Inner West Block (x [-60.8, -41.2], z [61.2, 94.8]) & Inner East Block (x [41.2, 60.8], z [61.2, 94.8])
  addRaisedDeck(-51, 78, 19.6, 33.6, 0.08, sidewalkMat);
  addRaisedDeck(51, 78, 19.6, 33.6, 0.08, sidewalkMat);

  // Far-West Border Sidewalk (x [-146, -131.2], z [4, 168]) & Far-East outer strip (x [71.2, 74], z [61.2, 94.8])
  addRaisedDeck(-138.6, 86, 14.8, 164, 0.08, sidewalkMat);
  addRaisedDeck(72.6, 78, 2.8, 33.6, 0.08, sidewalkMat);

  // South Promenade Block (x [-60.8, 60.8], z [105.2, 124]) — leaves x=-66 & x=66 open
  addRaisedDeck(0, 114.6, 121.6, 18.8, 0.08, sidewalkMat);
  addRaisedDeck(0, 113.5, 22, 15, 0.094, plazaStoneMat);

  // Expanded South-West Blocks (Patinoire & Opéra/Chalet, z [105.2, 142.8]) + South-West Border ([153.2, 168])
  addRaisedDeck(-111, 124, 19.6, 37.6, 0.08, sidewalkMat);
  addRaisedDeck(-81, 124, 19.6, 37.6, 0.08, sidewalkMat);
  addRaisedDeck(-92.2, 160.6, 78.0, 14.8, 0.08, sidewalkMat);
  addRaisedDeck(-82.0, 160.6, 22.0, 10.5, 0.092, grassMat);

  // Expanded South-East Promenade flanking x=66 avenue (z [105.2, 162])
  addRaisedDeck(57.0, 133.6, 7.6, 56.8, 0.08, sidewalkMat);
  addRaisedDeck(57.0, 140.0, 5.4, 34.0, 0.092, grassMat);
  addRaisedDeck(77.2, 133.6, 12.0, 56.8, 0.08, sidewalkMat);

  // Snowy park lawns along North Esplanade flanks & South Promenade
  addRaisedDeck(-48, 43.8, 20, 10, 0.088, grassMat);
  addRaisedDeck(48, 43.8, 24, 10, 0.088, grassMat);
  addRaisedDeck(-33, 114, 16, 14, 0.088, grassMat);
  addRaisedDeck(33, 114, 16, 14, 0.088, grassMat);

  // --- 3. Asphalt Roads, Dashed Centerlines & Crosswalks (Zero Snow on Roads!) ---
  const nsCenters = [-126, -96, -66, -36, 36, 66];
  const ewCenters = [16, 56, 100, 148];
  const dashGeoEW = trackGeo(new THREE.PlaneGeometry(2.6, 0.24));
  const dashGeoNS = trackGeo(new THREE.PlaneGeometry(0.24, 2.6));

  for (const road of CITY_ROADS) {
    const roadMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(road.width, road.depth)),
      asphaltMat,
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(road.x, 0.02, road.z);
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    if (road.orientation === 'ew') {
      const startX = road.x - road.width * 0.5 + 3.5;
      const endX = road.x + road.width * 0.5 - 3.5;
      for (let dx = startX; dx <= endX; dx += 5.5) {
        if (nsCenters.some((nx) => Math.abs(dx - nx) < 5.8)) continue;
        if (
          CITY_CROSSWALKS.some(
            (cw) => !cw.alongX && Math.abs(cw.z - road.z) < 1.0 && Math.abs(dx - cw.x) < 4.2,
          )
        ) {
          continue;
        }
        const dash = new THREE.Mesh(dashGeoEW, roadLineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(dx, 0.036, road.z);
        group.add(dash);
      }
    } else {
      const startZ = road.z - road.depth * 0.5 + 3.5;
      const endZ = road.z + road.depth * 0.5 - 3.5;
      for (let dz = startZ; dz <= endZ; dz += 5.5) {
        if (ewCenters.some((ez) => Math.abs(dz - ez) < 5.8)) continue;
        if (
          CITY_CROSSWALKS.some(
            (cw) => cw.alongX && Math.abs(cw.x - road.x) < 1.0 && Math.abs(dz - cw.z) < 3.8,
          )
        ) {
          continue;
        }
        const dash = new THREE.Mesh(dashGeoNS, roadLineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(road.x, 0.036, dz);
        group.add(dash);
      }
    }
  }

  // Crisp light granite curb trims along block edges (leaving Garage driveway x in [49.8, 58.2] open!)
  const addCurbEW = (x1: number, x2: number, z: number) => {
    const len = x2 - x1;
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.1, 0.34)), curbMat);
    m.position.set((x1 + x2) * 0.5, 0.055, z);
    group.add(m);
  };
  const addCurbNS = (x: number, z1: number, z2: number) => {
    const len = z2 - z1;
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.1, len)), curbMat);
    m.position.set(x, 0.055, (z1 + z2) * 0.5);
    group.add(m);
  };

  // Main North & South Boulevard curbs
  addCurbEW(-60.8, 49.8, 50.7);
  addCurbEW(58.2, 71.2, 50.7);
  addCurbEW(-60.8, 60.8, 105.3);
  // Central / Inner / West / SW Block curbs
  for (const [bx1, bx2] of [
    [-120.8, -101.2],
    [-90.8, -71.2],
  ] as Array<[number, number]>) {
    addCurbEW(bx1, bx2, 21.3);
    addCurbEW(bx1, bx2, 50.7);
    addCurbEW(bx1, bx2, 61.3);
    addCurbEW(bx1, bx2, 94.7);
    addCurbEW(bx1, bx2, 105.3);
    addCurbEW(bx1, bx2, 142.7);
    addCurbNS(bx1 + 0.1, 21.2, 50.8);
    addCurbNS(bx2 - 0.1, 21.2, 50.8);
    addCurbNS(bx1 + 0.1, 61.2, 94.8);
    addCurbNS(bx2 - 0.1, 61.2, 94.8);
    addCurbNS(bx1 + 0.1, 105.2, 142.8);
    addCurbNS(bx2 - 0.1, 105.2, 142.8);
  }
  addCurbEW(-60.8, -41.2, 61.3);
  addCurbEW(-60.8, -41.2, 94.7);
  addCurbEW(-30.8, 30.8, 61.3);
  addCurbEW(-30.8, 30.8, 94.7);
  addCurbEW(41.2, 60.8, 61.3);
  addCurbEW(41.2, 60.8, 94.7);
  addCurbEW(-120.8, -101.2, 153.3);
  addCurbEW(-90.8, -71.2, 153.3);
  addCurbNS(-131.3, 16, 148);
  addCurbNS(71.3, 61.2, 94.8);
  addCurbNS(71.3, 105.2, 152.0);
  addCurbNS(60.7, 105.2, 152.0);
  for (const cx of [-60.7, -41.3, -30.7, 30.7, 41.3, 60.7]) {
    addCurbNS(cx, 61.2, 94.8);
  }

  // Zebra Crosswalks spanning curb-to-curb across the 10.4m roads
  // alongX = false: pedestrians cross N-S over E-W road -> stripes stretch 9.0m along Z, spaced along X
  // alongX = true: pedestrians cross E-W over N-S road -> stripes stretch 9.0m along X, spaced along Z
  const stripeGeoEW = trackGeo(new THREE.PlaneGeometry(0.68, 9.0));
  const stripeGeoNS = trackGeo(new THREE.PlaneGeometry(9.0, 0.68));
  for (const cw of CITY_CROSSWALKS) {
    for (let s = -2; s <= 2; s++) {
      const stripe = new THREE.Mesh(cw.alongX ? stripeGeoNS : stripeGeoEW, roadLineMat);
      stripe.rotation.x = -Math.PI / 2;
      if (cw.alongX) {
        stripe.position.set(cw.x, 0.038, cw.z + s * 1.25);
      } else {
        stripe.position.set(cw.x + s * 1.25, 0.038, cw.z);
      }
      group.add(stripe);
    }
  }

  // --- 4. Grand Candy Casino Exterior Facade & Portico (z = 35..41) ---
  const casinoFacadeGroup = new THREE.Group();

  // Left & Right exterior wall panels of Salon Émeraude flanking the 8m open portal
  for (const side of [-1, 1]) {
    const wallWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.4, WALL_HEIGHT, 0.6)), casinoFacadeMat);
    wallWing.position.set(side * 9.2, WALL_HEIGHT * 0.5, 37.3);
    wallWing.castShadow = true;
    wallWing.receiveShadow = true;
    casinoFacadeGroup.add(wallWing);

    // Cream stone corner pilasters
    for (const px of [side * 4.4, side * 13.8]) {
      const pilaster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, WALL_HEIGHT + 0.3, 0.78)), creamStoneMat);
      pilaster.position.set(px, WALL_HEIGHT * 0.5, 37.45);
      casinoFacadeGroup.add(pilaster);
    }

    // Glowing second-story arched casino windows
    for (const wx of [side * 7.2, side * 11.2]) {
      const winFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 2.3, 0.25)), goldMat);
      winFrame.position.set(wx, 4.7, 37.62);
      casinoFacadeGroup.add(winFrame);
      const winGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.9, 0.28)), warmWindowMat);
      winGlass.position.set(wx, 4.7, 37.65);
      casinoFacadeGroup.add(winGlass);
    }
  }

  // Exterior cladding for the SW (Rubis) & SE (Améthyste) wings + connector colonnades
  for (const side of [-1, 1]) {
    const wingWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20.6, WALL_HEIGHT, 0.7)), casinoFacadeMat);
    wingWall.position.set(side * 32, WALL_HEIGHT * 0.5, 35.35);
    wingWall.castShadow = true;
    casinoFacadeGroup.add(wingWall);

    // Mansard roof over side wings + thick snow cap
    const wingRoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.8, 11.2, 2.8, 4)), darkRoofMat);
    wingRoof.rotation.y = Math.PI / 4;
    wingRoof.scale.set(1.32, 1, 0.92);
    wingRoof.position.set(side * 32, WALL_HEIGHT + 1.4, 28.2);
    casinoFacadeGroup.add(wingRoof);

    const wingSnow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.5, 10.7, 2.2, 4)), snowMat);
    wingSnow.rotation.y = Math.PI / 4;
    wingSnow.scale.set(1.3, 1, 0.9);
    wingSnow.position.set(side * 32, WALL_HEIGHT + 1.98, 28.2);
    casinoFacadeGroup.add(wingSnow);

    // Connecting burgundy facade & gold cornice spanning x in [14, 22] so the palace looks unified
    const linkWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.4, WALL_HEIGHT, 1.4)), casinoFacadeMat);
    linkWall.position.set(side * 18, WALL_HEIGHT * 0.5, 36.3);
    casinoFacadeGroup.add(linkWall);

    const linkParapet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 0.75, 1.5)), goldMat);
    linkParapet.position.set(side * 18, WALL_HEIGHT + 0.25, 36.3);
    casinoFacadeGroup.add(linkParapet);

    const linkParapetSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.75, 0.24, 1.62)), snowMat);
    linkParapetSnow.position.set(side * 18, WALL_HEIGHT + 0.74, 36.3);
    casinoFacadeGroup.add(linkParapetSnow);

    const linkWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 2.3, 0.25)), goldMat);
    linkWin.position.set(side * 18, 4.5, 37.02);
    casinoFacadeGroup.add(linkWin);
    const linkGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.9, 0.28)), warmWindowMat);
    linkGlass.position.set(side * 18, 4.5, 37.05);
    casinoFacadeGroup.add(linkGlass);

    // Wing windows
    for (const wx of [side * 26, side * 32, side * 38]) {
      const wg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 2.4, 0.22)), warmWindowMat);
      wg.position.set(wx, 4.3, 35.72);
      casinoFacadeGroup.add(wg);
      const sillSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.16, 0.34)), snowMat);
      sillSnow.position.set(wx, 3.04, 35.76);
      casinoFacadeGroup.add(sillSnow);
    }
  }

  // Central Casino Mansard Crown & Gold Trim over Salon Émeraude + Snow Cap
  const mainRoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10.5, 14.8, 3.2, 4)), darkRoofMat);
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.scale.set(1.38, 1, 0.76);
  mainRoof.position.set(0, WALL_HEIGHT + 1.6, 30.2);
  casinoFacadeGroup.add(mainRoof);

  const mainRoofSnow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10.1, 14.2, 2.5, 4)), snowMat);
  mainRoofSnow.rotation.y = Math.PI / 4;
  mainRoofSnow.scale.set(1.36, 1, 0.75);
  mainRoofSnow.position.set(0, WALL_HEIGHT + 2.22, 30.2);
  casinoFacadeGroup.add(mainRoofSnow);

  const parapet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28.8, 0.75, 0.9)), goldMat);
  parapet.position.set(0, WALL_HEIGHT + 0.25, 37.3);
  casinoFacadeGroup.add(parapet);

  const parapetSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(29.0, 0.24, 1.04)), snowMat);
  parapetSnow.position.set(0, WALL_HEIGHT + 0.74, 37.3);
  casinoFacadeGroup.add(parapetSnow);

  // Grand Golden Entrance Portico (x [-5.6, 5.6], z [37.2, 41.2]) + Snow Cap
  const porticoRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.6, 0.85, 4.6)), casinoFacadeMat);
  porticoRoof.position.set(0, 5.55, 39.2);
  porticoRoof.castShadow = true;
  casinoFacadeGroup.add(porticoRoof);

  const porticoTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.0, 0.28, 4.95)), goldMat);
  porticoTrim.position.set(0, 6.02, 39.2);
  casinoFacadeGroup.add(porticoTrim);

  const porticoSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.2, 0.28, 5.1)), snowMat);
  porticoSnow.position.set(0, 6.28, 39.2);
  casinoFacadeGroup.add(porticoSnow);

  // 2 Portico front columns matching CITY_STATIC_OBSTACLES at (±4.8, 40.5)
  const colShaftGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 5.1, 10));
  const colCapGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.35, 0.95));
  for (const cx of [-4.8, 4.8]) {
    const col = new THREE.Mesh(colShaftGeo, creamStoneMat);
    col.position.set(cx, 2.55, 40.5);
    col.castShadow = true;
    casinoFacadeGroup.add(col);
    const cap = new THREE.Mesh(colCapGeo, goldMat);
    cap.position.set(cx, 5.05, 40.5);
    casinoFacadeGroup.add(cap);
    const base = new THREE.Mesh(colCapGeo, curbMat);
    base.position.set(cx, 0.2, 40.5);
    casinoFacadeGroup.add(base);
  }

  // Festive Christmas Wreath & Twinkling String Lights on the Portico
  const porticoWreath = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.16, 7, 14)), festiveGreenMat);
  porticoWreath.position.set(0, 5.5, 41.58);
  casinoFacadeGroup.add(porticoWreath);
  const porticoBow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.26, 0.16)), festiveRedMat);
  porticoBow.position.set(0, 4.96, 41.68);
  casinoFacadeGroup.add(porticoBow);

  const twinkleMats = [twinkleGoldMat, twinkleRedMat, twinkleCyanMat, twinkleGreenMat];
  const porticoBulbGeo = trackGeo(new THREE.SphereGeometry(0.11, 7, 6));
  for (let i = 0; i <= 10; i++) {
    const bx = -5.4 + i * 1.08;
    const sag = Math.sin((i / 10) * Math.PI) * 0.35;
    const bulb = new THREE.Mesh(porticoBulbGeo, twinkleMats[i % twinkleMats.length]);
    bulb.position.set(bx, 5.18 - sag * 0.45, 41.62);
    casinoFacadeGroup.add(bulb);
  }

  // Illuminated "CANDY CASINO" Marquee Sign on the Portico
  const marqueeTex = trackTex(createSignTexture('CANDY CASINO', 'ÉDITION NOËL · SALONS VIP', '#2b0612', '#fde047'));
  const marqueeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: marqueeTex,
      emissiveMap: marqueeTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.72,
      roughness: 0.3,
    }),
  );
  const marqueeBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 1.9, 0.45)), goldMat);
  marqueeBox.position.set(0, 6.85, 41.3);
  casinoFacadeGroup.add(marqueeBox);
  const marqueeFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.4, 1.6)), marqueeMat);
  marqueeFace.position.set(0, 6.85, 41.54);
  casinoFacadeGroup.add(marqueeFace);
  const marqueeSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.95, 0.2, 0.56)), snowMat);
  marqueeSnow.position.set(0, 7.88, 41.3);
  casinoFacadeGroup.add(marqueeSnow);

  // Cladding extérieur Ouest, Nord & Est du Grand Palais (toujours visible de l'extérieur)
  const addExtWall = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, WALL_HEIGHT, d)), casinoFacadeMat);
    m.position.set(x, WALL_HEIGHT * 0.5, z);
    m.castShadow = true;
    m.receiveShadow = true;
    casinoFacadeGroup.add(m);
    const topSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.16, 0.22, d + 0.16)), snowMat);
    topSnow.position.set(x, WALL_HEIGHT + 0.12, z);
    casinoFacadeGroup.add(topSnow);
  };
  // Façade Ouest complète (Saphir + Royal + Rubis : z in [-35, 35])
  addExtWall(-42.3, 0, 0.65, 70.6);
  // Façades Nord (Saphir NW, Impérial N, Sanctuaire Gold, Topaze NE)
  addExtWall(-32, -35.3, 20.8, 0.65);
  addExtWall(32, -35.3, 20.8, 0.65);
  addExtWall(-14.2, -30, 0.65, 14.8);
  addExtWall(14.2, -30, 0.65, 14.8);
  addExtWall(0, -59.3, 24.8, 0.65);
  addExtWall(-12.3, -53, 0.65, 12.8);
  addExtWall(12.3, -53, 0.65, 12.8);
  // Façade Est (hors galerie mezzanine z in [-4.5, 4.5])
  addExtWall(42.3, -20.0, 0.65, 31.2);
  addExtWall(42.3, 20.0, 0.65, 31.2);

  group.add(casinoFacadeGroup);

  // --- 4b. Toit complet du Grand Candy Casino (visible depuis l'extérieur et en vol, masqué à l'intérieur) ---
  const casinoExteriorRoofGroup = new THREE.Group();
  const addRoofSlab = (x: number, z: number, w: number, d: number, y = WALL_HEIGHT + 0.22) => {
    const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.5, 0.36, d + 0.5)), goldMat);
    cornice.position.set(x, y - 0.1, z);
    casinoExteriorRoofGroup.add(cornice);

    const roofBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.45, d)), darkRoofMat);
    roofBase.position.set(x, y + 0.2, z);
    roofBase.castShadow = true;
    roofBase.receiveShadow = true;
    casinoExteriorRoofGroup.add(roofBase);

    const roofSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.35, 0.26, d - 0.35)), snowMat);
    roofSnow.position.set(x, y + 0.52, z);
    roofSnow.receiveShadow = true;
    casinoExteriorRoofGroup.add(roofSnow);
  };

  const addMansardCap = (x: number, z: number, radiusTop: number, radiusBot: number, height: number, scaleX: number, scaleZ: number) => {
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radiusTop, radiusBot, height, 4)), darkRoofMat);
    cap.rotation.y = Math.PI / 4;
    cap.scale.set(scaleX, 1, scaleZ);
    cap.position.set(x, WALL_HEIGHT + 0.35 + height * 0.5, z);
    cap.castShadow = true;
    casinoExteriorRoofGroup.add(cap);

    const snowCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radiusTop * 0.96, radiusBot * 0.96, height * 0.78, 4)), snowMat);
    snowCap.rotation.y = Math.PI / 4;
    snowCap.scale.set(scaleX * 0.98, 1, scaleZ * 0.98);
    snowCap.position.set(x, WALL_HEIGHT + 0.68 + height * 0.46, z);
    casinoExteriorRoofGroup.add(snowCap);
  };

  // Dalles de toiture sur les 10 salons et tous les couloirs
  addRoofSlab(0, 0, 25.0, 23.0); // Salon Central
  addRoofSlab(0, -30, 29.0, 15.0); // Salon Impérial Nord
  addRoofSlab(0, -53, 25.0, 13.0); // Salon d'Or Sanctuaire
  addRoofSlab(0, 30, 29.0, 14.8); // Salon Émeraude Sud
  addRoofSlab(-32, 0, 21.2, 71.0); // Aile Ouest complète (Saphir + Royal + Rubis)
  addRoofSlab(32, 0, 21.2, 71.0); // Aile Est complète (Topaze + Diamant + Améthyste)
  // Couloirs de liaison
  addRoofSlab(-18, 0, 13.0, 9.2, WALL_HEIGHT - 0.15);
  addRoofSlab(18, 0, 13.0, 9.2, WALL_HEIGHT - 0.15);
  addRoofSlab(0, -17, 9.2, 13.0, WALL_HEIGHT - 0.15);
  addRoofSlab(0, 17, 9.2, 13.0, WALL_HEIGHT - 0.15);
  addRoofSlab(0, -42, 9.2, 11.5, WALL_HEIGHT - 0.15);

  // Pavillons mansardés enneigés sur les ailes et le sanctuaire
  addMansardCap(-32, 0, 6.2, 9.4, 2.7, 0.98, 1.38); // Royal Ouest
  addMansardCap(32, 0, 6.2, 9.4, 2.7, 0.98, 1.38); // Diamant Est
  addMansardCap(-32, -28, 7.6, 11.0, 2.7, 1.3, 0.92); // Saphir NW
  addMansardCap(32, -28, 7.6, 11.0, 2.7, 1.3, 0.92); // Topaze NE
  addMansardCap(0, -30, 9.8, 13.8, 3.0, 1.36, 0.78); // Impérial N
  addMansardCap(0, -53, 8.2, 11.8, 3.2, 1.32, 0.8); // Sanctuaire d'Or

  // Grande Coupole Dorée Centrale & Flèche Couronne au-dessus du Salon Central (0, 0)
  const domeBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(9.6, 10.6, 1.1, 8)), creamStoneMat);
  domeBase.position.set(0, WALL_HEIGHT + 0.95, 0);
  casinoExteriorRoofGroup.add(domeBase);

  const domeMain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 9.4, 4.4, 8)), casinoFacadeMat);
  domeMain.position.set(0, WALL_HEIGHT + 3.6, 0);
  domeMain.castShadow = true;
  casinoExteriorRoofGroup.add(domeMain);

  const domeSnow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.35, 9.55, 2.8, 8)), snowMat);
  domeSnow.position.set(0, WALL_HEIGHT + 4.45, 0);
  casinoExteriorRoofGroup.add(domeSnow);

  const lanternRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.6, 1.6, 8)), goldMat);
  lanternRing.position.set(0, WALL_HEIGHT + 6.4, 0);
  casinoExteriorRoofGroup.add(lanternRing);

  const spireCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.4, 4.2, 8)), goldMat);
  spireCone.position.set(0, WALL_HEIGHT + 9.2, 0);
  casinoExteriorRoofGroup.add(spireCone);

  const spireStar = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.95, 0)), twinkleGoldMat);
  spireStar.position.set(0, WALL_HEIGHT + 11.8, 0);
  casinoExteriorRoofGroup.add(spireStar);

  casinoExteriorRoofGroup.visible = false;
  group.add(casinoExteriorRoofGroup);

  // --- 5. Place Royale Central Fountain (0, 78) ---
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0.08, 78);

  const fBasinOuter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.1, 3.35, 0.65, 12)), creamStoneMat);
  fBasinOuter.position.y = 0.325;
  fBasinOuter.castShadow = true;
  fBasinOuter.receiveShadow = true;
  fountainGroup.add(fBasinOuter);

  const fWaterPool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.65, 2.65, 0.56, 12)), fountainWaterMat);
  fWaterPool.position.y = 0.36;
  fountainGroup.add(fWaterPool);

  const fPedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.9, 1.65, 10)), creamStoneMat);
  fPedestal.position.y = 1.1;
  fountainGroup.add(fPedestal);

  const fBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 0.55, 0.55, 12)), goldMat);
  fBowl.position.y = 1.95;
  fountainGroup.add(fBowl);

  const fSpire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.3, 0.48, 1.25, 10)), creamStoneMat);
  fSpire.position.y = 2.75;
  fountainGroup.add(fSpire);

  const fCandyCrown = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.68, 0)), goldMat);
  fCandyCrown.position.y = 3.85;
  fountainGroup.add(fCandyCrown);

  const fJet = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.85, 1.3, 10, 1, true)), fountainWaterMat);
  fJet.rotation.x = Math.PI;
  fJet.position.y = 1.65;
  fountainGroup.add(fJet);

  group.add(fountainGroup);

  // --- 6. Low-Poly City Buildings (13 Composite Landmarks) ---
  const clockFaceTex = trackTex(createClockFaceTexture());
  const clockFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: clockFaceTex,
      emissiveMap: clockFaceTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    }),
  );

  /** Mobilier & décor low-poly des intérieurs visitables (coordonnées locales, porte +Z). */
  const buildInteriorDecor = (
    bGroup: THREE.Group,
    cfg: CityBuildingConfig,
    g: <T extends THREE.BufferGeometry>(geo: T) => T,
    m: <T extends THREE.Material>(mat: T) => T,
    t: <T extends THREE.Texture>(tex: T) => T,
  ) => {
    const floorY = 0.65;
    const furniture = INTERIOR_FURNITURE_LOCAL[cfg.id] ?? [];
    const woodMat = m(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 }));
    const darkWoodMat = m(new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.6 }));
    const goldMat = m(new THREE.MeshPhysicalMaterial({ color: 0xf4c44e, metalness: 0.85, roughness: 0.24 }));
    const lampMat = m(
      new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xffc46b, emissiveIntensity: 1.4, roughness: 0.2 }),
    );
    const velvetMat = m(new THREE.MeshStandardMaterial({ color: cfg.roofColor, roughness: 0.8, flatShading: true }));

    // Mobilier générique à partir des specs (corps en bois sombre + plateau doré)
    for (const f of furniture) {
      const bodyH = f.id.includes('screen') || f.id.includes('stairs') ? 1.0 : 1.0;
      const body = new THREE.Mesh(g(new THREE.BoxGeometry(f.halfW * 2, bodyH, f.halfD * 2)), darkWoodMat);
      body.position.set(f.lx, floorY + bodyH / 2, f.lz);
      body.castShadow = true;
      bGroup.add(body);
      if (!f.id.includes('screen') && !f.id.includes('stairs')) {
        const top = new THREE.Mesh(g(new THREE.BoxGeometry(f.halfW * 2 + 0.24, 0.12, f.halfD * 2 + 0.24)), goldMat);
        top.position.set(f.lx, floorY + bodyH + 0.06, f.lz);
        bGroup.add(top);
      }
    }

    // Lampes suspendues (3 per style)
    const pendant = new THREE.Mesh(g(new THREE.SphereGeometry(0.18, 10, 10)), lampMat);
    for (const px of [-2.4, 0, 2.4]) {
      const lamp = pendant.clone();
      lamp.position.set(px, floorY + 2.9, -1.0);
      bGroup.add(lamp);
      const wire = new THREE.Mesh(g(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6)), darkTrimMat);
      wire.position.set(px, floorY + 3.3, -1.0);
      bGroup.add(wire);
    }

    if (cfg.style === 'bakery') {
      // Gâteaux sur le comptoir + étals de baguettes murales
      const cakeColors = [0xf9a8d4, 0xfde68a, 0xfca5a5];
      for (let i = 0; i < 3; i++) {
        const cake = new THREE.Mesh(g(new THREE.CylinderGeometry(0.26, 0.3, 0.34, 12)), m(new THREE.MeshStandardMaterial({ color: cakeColors[i], roughness: 0.5 })));
        cake.position.set(-1.4 + i * 1.3, floorY + 1.28, -4.9);
        bGroup.add(cake);
        const cherry = new THREE.Mesh(g(new THREE.SphereGeometry(0.08, 8, 8)), m(new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.3 })));
        cherry.position.set(-1.4 + i * 1.3, floorY + 1.5, -4.9);
        bGroup.add(cherry);
      }
      const ovenDoor = new THREE.Mesh(g(new THREE.BoxGeometry(1.6, 0.8, 0.1)), darkTrimMat);
      ovenDoor.position.set(-3.4, floorY + 0.75, -4.35);
      bGroup.add(ovenDoor);
      const ovenPipe = new THREE.Mesh(g(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 8)), darkTrimMat);
      ovenPipe.position.set(-3.4, floorY + 2.4, -5.2);
      bGroup.add(ovenPipe);
      for (let s = 0; s < 2; s++) {
        const shelf = new THREE.Mesh(g(new THREE.BoxGeometry(3.2, 0.1, 0.5)), woodMat);
        shelf.position.set(0.6, floorY + 1.8 + s * 0.8, -5.6);
        bGroup.add(shelf);
        for (let b = 0; b < 4; b++) {
          const baguette = new THREE.Mesh(g(new THREE.CapsuleGeometry(0.09, 0.5, 4, 8)), m(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 })));
          baguette.rotation.z = Math.PI / 2;
          baguette.position.set(-0.8 + b * 0.9, floorY + 2.0 + s * 0.8, -5.6);
          bGroup.add(baguette);
        }
      }
    } else if (cfg.style === 'cinema') {
      // Écran lumineux +.projecteur + étoiles au plafond + moquette rouge
      const screenMat = m(
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x93c5fd, emissiveIntensity: 0.8, roughness: 0.3 }),
      );
      const screen = new THREE.Mesh(g(new THREE.PlaneGeometry(6.6, 2.4)), screenMat);
      screen.position.set(0, floorY + 1.9, -6.1);
      bGroup.add(screen);
      const projector = new THREE.Mesh(g(new THREE.BoxGeometry(0.5, 0.5, 0.7)), darkTrimMat);
      projector.position.set(0, floorY + 2.9, 2.2);
      bGroup.add(projector);
      const starMat = m(new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfde047, emissiveIntensity: 1.2 }));
      for (let i = 0; i < 12; i++) {
        const star = new THREE.Mesh(g(new THREE.SphereGeometry(0.07, 6, 6)), starMat);
        star.position.set(-3.4 + (i % 6) * 1.4, floorY + 3.45, -4.5 + Math.floor(i / 6) * 3.2);
        bGroup.add(star);
      }
      const popcornGlass = new THREE.Mesh(g(new THREE.BoxGeometry(0.5, 0.7, 0.5)), m(new THREE.MeshStandardMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.55, roughness: 0.2 })));
      popcornGlass.position.set(3.6, floorY + 1.45, 4.4);
      bGroup.add(popcornGlass);
      const popcornTop = new THREE.Mesh(g(new THREE.BoxGeometry(0.6, 0.25, 0.6)), m(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })));
      popcornTop.position.set(3.6, floorY + 1.9, 4.4);
      bGroup.add(popcornTop);
    } else if (cfg.style === 'bank') {
      // Barreaux de guichet, porte de coffre-fort, piles de pièces dorées
      for (let i = 0; i < 6; i++) {
        const bar = new THREE.Mesh(g(new THREE.CylinderGeometry(0.045, 0.045, 1.3, 8)), goldMat);
        bar.position.set(-2.2 + i * 0.9, floorY + 1.75, -3.85);
        bGroup.add(bar);
      }
      const vaultDoor = new THREE.Mesh(g(new THREE.CylinderGeometry(1.0, 1.0, 0.4, 20)), m(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })));
      vaultDoor.rotation.x = Math.PI / 2;
      vaultDoor.position.set(5.1, floorY + 1.5, 0);
      bGroup.add(vaultDoor);
      const vaultHub = new THREE.Mesh(g(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 12)), goldMat);
      vaultHub.rotation.x = Math.PI / 2;
      vaultHub.position.set(5.35, floorY + 1.5, 0);
      bGroup.add(vaultHub);
      for (let c = 0; c < 5; c++) {
        const coinStack = new THREE.Mesh(g(new THREE.CylinderGeometry(0.16, 0.16, 0.14 + (c % 3) * 0.12, 10)), goldMat);
        coinStack.position.set(-4.6, floorY + 0.4, 2.6 + c * 0.42);
        bGroup.add(coinStack);
      }
      const chand = new THREE.Mesh(g(new THREE.SphereGeometry(0.3, 10, 10)), lampMat);
      chand.position.set(0, floorY + 3.0, 0);
      bGroup.add(chand);
    } else if (cfg.style === 'hotel') {
      // Tapis rouge, cloche de réception, escalier d'honneur, cadres muraux
      const carpet = new THREE.Mesh(g(new THREE.PlaneGeometry(1.8, cfg.depth - 2.4)), m(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1 })));
      carpet.rotation.x = -Math.PI / 2;
      carpet.position.set(0, floorY + 0.09, 0.4);
      bGroup.add(carpet);
      const bell = new THREE.Mesh(g(new THREE.SphereGeometry(0.12, 10, 10)), goldMat);
      bell.position.set(-0.7, floorY + 1.28, -4.4);
      bGroup.add(bell);
      for (let s = 0; s < 5; s++) {
        const step = new THREE.Mesh(g(new THREE.BoxGeometry(1.7, 0.18, 0.42)), woodMat);
        step.position.set(4.9, floorY + 0.3 + s * 0.34, -4.5 + s * 0.4);
        bGroup.add(step);
      }
      const banister = new THREE.Mesh(g(new THREE.BoxGeometry(0.08, 0.08, 2.4)), goldMat);
      banister.rotation.x = -0.62;
      banister.position.set(4.0, floorY + 1.35, -4.0);
      bGroup.add(banister);
      const frameGeo = g(new THREE.BoxGeometry(0.9, 1.3, 0.08));
      for (const [fx, fz, ry] of [
        [-4.9, -2.0, Math.PI / 2],
        [-4.9, 1.6, Math.PI / 2],
      ] as Array<[number, number, number]>) {
        const frame = new THREE.Mesh(frameGeo, goldMat);
        frame.position.set(fx, floorY + 1.9, fz);
        frame.rotation.y = ry;
        bGroup.add(frame);
      }
      const chand = new THREE.Mesh(g(new THREE.SphereGeometry(0.26, 10, 10)), lampMat);
      chand.position.set(0, floorY + 3.0, 1.5);
      bGroup.add(chand);
    }
    void velvetMat;
    void t;
  };

  const buildLowPolyBuilding = (cfg: CityBuildingConfig) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(cfg.x, 0.08, cfg.z);
    bGroup.rotation.y = cfg.rotationY;

    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({ color: cfg.wallColor, roughness: 0.78, metalness: 0.04, flatShading: true }),
    );
    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({ color: cfg.roofColor, roughness: 0.68, metalness: 0.12, flatShading: true }),
    );
    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({ color: cfg.accentColor, roughness: 0.42, metalness: 0.35 }),
    );

    const w = cfg.width;
    const d = cfg.depth;
    const h = cfg.height;

    // Ground stone plinth
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.35, 0.65, d + 0.35)), curbMat);
    plinth.position.y = 0.325;
    plinth.receiveShadow = true;
    bGroup.add(plinth);

    const interiorSpec = ENTERABLE_INTERIORS.find((e) => e.id === cfg.id);
    if (interiorSpec) {
      // --- Coquille creuse visitable : porte sur la face locale +Z ---
      const wallT = 0.45;
      const intH = 3.6;
      const doorHalf = interiorSpec.door.halfWidth;

      const intFloorMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: cfg.style === 'bank' ? 0xd6d3d1 : cfg.style === 'cinema' ? 0x3b0764 : 0x6b3a24,
          roughness: 0.5,
          metalness: 0.06,
        }),
      );
      const floorSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.8, 0.12, d - 0.8)), intFloorMat);
      floorSlab.position.set(0, 0.65 + 0.06, 0);
      floorSlab.receiveShadow = true;
      bGroup.add(floorSlab);

      // Mur avant percé (2 segments + linteau au-dessus de la porte 2.8m)
      const segW = (w - doorHalf * 2) / 2;
      for (const sx of [-(doorHalf + segW / 2), doorHalf + segW / 2]) {
        const seg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(segW + 0.05, intH, wallT)), wallMat);
        seg.position.set(sx, 0.65 + intH / 2, d / 2 - wallT / 2);
        seg.castShadow = true;
        bGroup.add(seg);
      }
      const doorLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorHalf * 2, intH - 2.8, wallT)), wallMat);
      doorLintel.position.set(0, 0.65 + 2.8 + (intH - 2.8) / 2, d / 2 - wallT / 2);
      bGroup.add(doorLintel);

      // Mur arrière & murs latéraux
      const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, intH, wallT)), wallMat);
      backWall.position.set(0, 0.65 + intH / 2, -d / 2 + wallT / 2);
      backWall.receiveShadow = true;
      bGroup.add(backWall);
      for (const sx of [-1, 1]) {
        const sideWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wallT, intH, d - wallT * 2)), wallMat);
        sideWall.position.set(sx * (w / 2 - wallT / 2), 0.65 + intH / 2, 0);
        bGroup.add(sideWall);
      }

      // Plafond intérieur
      const intCeil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.5, 0.2, d - 0.5)), darkTrimMat);
      intCeil.position.set(0, 0.65 + intH + 0.1, 0);
      bGroup.add(intCeil);

      // Coquille haute : étages supérieurs extérieurs (évite le vide entre le
      // plafond intérieur et le toit — « murs manquants » corrigés)
      const upperH = Math.max(0.4, h - intH - 0.15);
      const upperShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, upperH, d)), wallMat);
      upperShell.position.set(0, 0.65 + intH + 0.2 + upperH / 2, 0);
      upperShell.castShadow = true;
      bGroup.add(upperShell);
      const upperBelt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.14, 0.34, d + 0.14)), accentMat);
      upperBelt.position.set(0, 0.65 + intH + 0.3, 0);
      bGroup.add(upperBelt);

      // Encadrement doré de la porte
      for (const s of [-1, 1]) {
        const jamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 2.95, 0.6)), accentMat);
        jamb.position.set(s * (doorHalf + 0.13), 0.65 + 1.47, d / 2 + 0.06);
        bGroup.add(jamb);
      }
      const doorHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorHalf * 2 + 0.5, 0.3, 0.62)), accentMat);
      doorHeader.position.set(0, 0.65 + 2.97, d / 2 + 0.06);
      bGroup.add(doorHeader);

      // Mobilier & décor par métier
      buildInteriorDecor(bGroup, cfg, trackGeo, trackMat, trackTex);
    } else {
      // Main body
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), wallMat);
      body.position.y = 0.65 + h * 0.5;
      body.castShadow = true;
      body.receiveShadow = true;
      bGroup.add(body);
    }

    // Upper cornice belt
    const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.45, 0.42, d + 0.45)), creamStoneMat);
    cornice.position.y = 0.65 + h + 0.15;
    bGroup.add(cornice);

    // Front double shop/lobby doorway (+Z in local space) — remplacée par une
    // vraie ouverture pour les bâtiments accessibles
    if (!interiorSpec) {
      const doorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.7, 0.25)), darkTrimMat);
      doorFrame.position.set(0, 0.65 + 1.35, d * 0.5 + 0.05);
      bGroup.add(doorFrame);
      const doorGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 2.35, 0.28)), warmWindowMat);
      doorGlow.position.set(0, 0.65 + 1.25, d * 0.5 + 0.07);
      bGroup.add(doorGlow);
    }

    // Striped awning or marquee over entrance (for shops/hotel/cinema) + Snow cushion
    if (cfg.style !== 'bank' && cfg.style !== 'clocktower') {
      const awningW = Math.min(w * 0.72, 6.2);
      const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(awningW, 0.36, 1.55)), accentMat);
      awning.position.set(0, 3.7, d * 0.5 + 0.75);
      awning.rotation.x = 0.22;
      bGroup.add(awning);

      const awningSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(awningW + 0.1, 0.18, 1.48)), snowMat);
      awningSnow.position.set(0, 3.94, d * 0.5 + 0.76);
      awningSnow.rotation.x = 0.22;
      bGroup.add(awningSnow);
    }

    // Window grid on front (+Z) and back (-Z) facades
    const floors = Math.max(1, Math.floor((h - 2.6) / 2.7));
    const cols = Math.max(2, Math.floor(w / 2.9));
    const winGeo = trackGeo(new THREE.BoxGeometry(1.15, 1.45, 0.16));
    const winFrameGeo = trackGeo(new THREE.BoxGeometry(1.38, 1.68, 0.12));

    for (let fl = 0; fl < floors; fl++) {
      const wy = 4.6 + fl * 2.65;
      if (wy > h - 0.3) continue;
      for (let c = 0; c < cols; c++) {
        const wx = (c - (cols - 1) * 0.5) * (w / (cols + 0.4));
        const wMat = (fl + c) % 3 === 0 ? softWindowMat : warmWindowMat;
        for (const zSign of [1, -1]) {
          const wf = new THREE.Mesh(winFrameGeo, darkTrimMat);
          wf.position.set(wx, wy, zSign * (d * 0.5 + 0.04));
          bGroup.add(wf);
          const wg = new THREE.Mesh(winGeo, wMat);
          wg.position.set(wx, wy, zSign * (d * 0.5 + 0.07));
          bGroup.add(wg);
        }
      }
    }

    // Side windows (+X / -X)
    const sideCols = Math.max(2, Math.floor(d / 3.4));
    for (let fl = 0; fl < floors; fl++) {
      const wy = 4.6 + fl * 2.65;
      if (wy > h - 0.3) continue;
      for (let c = 0; c < sideCols; c++) {
        const wz = (c - (sideCols - 1) * 0.5) * (d / (sideCols + 0.4));
        const wMat = (fl + c) % 3 === 0 ? softWindowMat : warmWindowMat;
        for (const xSign of [1, -1]) {
          const wf = new THREE.Mesh(winFrameGeo, darkTrimMat);
          wf.rotation.y = Math.PI / 2;
          wf.position.set(xSign * (w * 0.5 + 0.04), wy, wz);
          bGroup.add(wf);
          const wg = new THREE.Mesh(winGeo, wMat);
          wg.rotation.y = Math.PI / 2;
          wg.position.set(xSign * (w * 0.5 + 0.07), wy, wz);
          bGroup.add(wg);
        }
      }
    }

    // Style-specific architectural crown & snow blankets
    const topY = 0.65 + h + 0.35;
    const corniceSnowRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.54, 0.18, d + 0.54)), snowMat);
    corniceSnowRim.position.y = topY + 0.08;
    bGroup.add(corniceSnowRim);

    if (cfg.style === 'hotel') {
      const mansard = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(w * 0.42, w * 0.58, 2.8, 4)),
        roofMat,
      );
      mansard.rotation.y = Math.PI / 4;
      mansard.scale.set(1.18, 1, d / w);
      mansard.position.y = topY + 1.35;
      bGroup.add(mansard);

      const mansardSnow = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(w * 0.39, w * 0.55, 2.1, 4)),
        snowMat,
      );
      mansardSnow.rotation.y = Math.PI / 4;
      mansardSnow.scale.set(1.16, 1, d / w);
      mansardSnow.position.y = topY + 1.92;
      bGroup.add(mansardSnow);

      const hotelSignTex = trackTex(createSignTexture('GRAND HÔTEL', 'CARAMEL PALACE', '#4a044e', '#fde047'));
      const hotelSignMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: hotelSignTex,
          emissiveMap: hotelSignTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.65,
        }),
      );
      const signBoard = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.6, 1.45)), hotelSignMat);
      signBoard.position.set(0, 4.9, d * 0.5 + 0.25);
      bGroup.add(signBoard);
    } else if (cfg.style === 'cinema') {
      // Art Deco stepped crown + snow layers + glowing marquee
      const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.72, 1.8, d * 0.85)), roofMat);
      step1.position.y = topY + 0.9;
      bGroup.add(step1);
      const step1Snow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.74, 0.22, d * 0.87)), snowMat);
      step1Snow.position.y = topY + 1.88;
      bGroup.add(step1Snow);
      const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.42, 1.6, d * 0.55)), accentMat);
      step2.position.y = topY + 2.4;
      bGroup.add(step2);
      const step2Snow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.45, 0.22, d * 0.58)), snowMat);
      step2Snow.position.y = topY + 3.28;
      bGroup.add(step2Snow);

      const cinTex = trackTex(createSignTexture('CINÉMA PALACE', 'SOIRÉE SUCRÉE', '#1e1b4b', '#fbbf24'));
      const cinMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: cinTex,
          emissiveMap: cinTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.8,
        }),
      );
      const marq = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.8, 1.5)), cinMat);
      marq.position.set(0, 4.9, d * 0.5 + 0.22);
      bGroup.add(marq);
    } else if (cfg.style === 'bank') {
      // Classical columns + triangular pediment + gilded dome with snow cap
      const pedColGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 5.2, 8));
      for (const cx of [-3.6, -1.6, 1.6, 3.6]) {
        const col = new THREE.Mesh(pedColGeo, creamStoneMat);
        col.position.set(cx, 3.25, d * 0.5 + 0.65);
        bGroup.add(col);
      }
      const porchRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 0.6, 1.6)), creamStoneMat);
      porchRoof.position.set(0, 6.0, d * 0.5 + 0.65);
      bGroup.add(porchRoof);
      const porchSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.8, 0.24, 1.72)), snowMat);
      porchSnow.position.set(0, 6.4, d * 0.5 + 0.65);
      bGroup.add(porchSnow);
      const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.6, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), accentMat);
      dome.position.y = topY;
      bGroup.add(dome);
      const domeSnow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.65, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.34)), snowMat);
      domeSnow.position.y = topY + 0.08;
      bGroup.add(domeSnow);
      const bankTex = trackTex(createSignTexture('BANQUE', 'TRÉSOR DES BONBONS', '#1e3a8a', '#fde047'));
      const bankMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: bankTex,
          emissiveMap: bankTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.55,
        }),
      );
      const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 1.25)), bankMat);
      sign.position.set(0, 7.2, d * 0.5 + 0.25);
      bGroup.add(sign);
    } else if (cfg.style === 'clocktower') {
      // Tall upper belfry + 4 illuminated clock faces + snowy pyramidal spire
      const belfry = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.72, 4.4, d * 0.72)), creamStoneMat);
      belfry.position.y = topY + 2.2;
      bGroup.add(belfry);

      const belfrySnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.78, 0.24, d * 0.78)), snowMat);
      belfrySnow.position.y = topY + 4.48;
      bGroup.add(belfrySnow);

      const clockGeo = trackGeo(new THREE.CircleGeometry(1.55, 16));
      const clockPlacements = [
        { x: 0, z: w * 0.36 + 0.08, ry: 0 },
        { x: 0, z: -(w * 0.36 + 0.08), ry: Math.PI },
        { x: w * 0.36 + 0.08, z: 0, ry: Math.PI / 2 },
        { x: -(w * 0.36 + 0.08), z: 0, ry: -Math.PI / 2 },
      ];
      for (const cp of clockPlacements) {
        const face = new THREE.Mesh(clockGeo, clockFaceMat);
        face.position.set(cp.x, topY + 2.3, cp.z);
        face.rotation.y = cp.ry;
        bGroup.add(face);
      }

      const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(w * 0.52, 5.2, 4)), roofMat);
      spire.rotation.y = Math.PI / 4;
      spire.position.y = topY + 7.0;
      bGroup.add(spire);

      const spireSnow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(w * 0.45, 4.2, 4)), snowMat);
      spireSnow.rotation.y = Math.PI / 4;
      spireSnow.position.y = topY + 7.55;
      bGroup.add(spireSnow);

      const finial = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.5, 0)), accentMat);
      finial.position.y = topY + 9.85;
      bGroup.add(finial);
    } else if (cfg.style === 'chalet') {
      // Alpine snowy chalet: warm timber beams + overhanging pitched snowy roof + snowy chimney + sign
      const beamH = h * 0.85;
      for (const bx of [-w * 0.38, 0, w * 0.38]) {
        const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, beamH, 0.2)), woodBenchMat);
        beam.position.set(bx, 0.65 + beamH * 0.5, d * 0.5 + 0.06);
        bGroup.add(beam);
      }
      const chaletRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 3.6, 4)),
        roofMat,
      );
      chaletRoof.rotation.y = Math.PI / 4;
      chaletRoof.scale.set((w * 1.08) / Math.max(w, d), 1, (d * 1.08) / Math.max(w, d));
      chaletRoof.position.y = topY + 1.8;
      bGroup.add(chaletRoof);

      const chaletSnow = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.71, 3.2, 4)),
        snowMat,
      );
      chaletSnow.rotation.y = Math.PI / 4;
      chaletSnow.scale.set((w * 1.06) / Math.max(w, d), 1, (d * 1.06) / Math.max(w, d));
      chaletSnow.position.y = topY + 2.15;
      bGroup.add(chaletSnow);

      const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 2.0, 1.0)), curbMat);
      chimney.position.set(-w * 0.24, topY + 1.8, -d * 0.16);
      bGroup.add(chimney);
      const chimneySnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.24, 1.18)), snowMat);
      chimneySnow.position.set(-w * 0.24, topY + 2.86, -d * 0.16);
      bGroup.add(chimneySnow);

      const chTex = trackTex(createSignTexture(cfg.name.toUpperCase(), 'CHALET DE NOËL', '#451a03', '#fef08a'));
      const chMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: chTex,
          emissiveMap: chTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.62,
        }),
      );
      const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 1.2)), chMat);
      sign.position.set(0, 4.9, d * 0.5 + 0.24);
      bGroup.add(sign);
    } else if (cfg.style === 'toyshop') {
      // Peppermint pillars + tiered festive candy crown + glowing golden rooftop gift star
      for (const px of [-w * 0.42, w * 0.42]) {
        const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, h, 8)), festiveRedMat);
        pillar.position.set(px, 0.65 + h * 0.5, d * 0.5 + 0.08);
        bGroup.add(pillar);
      }
      const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.8, 1.5, d * 0.8)), roofMat);
      crown.position.y = topY + 0.75;
      bGroup.add(crown);
      const crownSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.84, 0.24, d * 0.84)), snowMat);
      crownSnow.position.y = topY + 1.58;
      bGroup.add(crownSnow);

      const starTop = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.95, 0)), twinkleGoldMat);
      starTop.position.y = topY + 2.75;
      bGroup.add(starTop);

      const toyTex = trackTex(createSignTexture(cfg.name.toUpperCase(), 'ATELIER & CADEAUX', '#881337', '#fde047'));
      const toyMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: toyTex,
          emissiveMap: toyTex,
          emissive: 0xffffff,
          emissiveIntensity: 0.7,
        }),
      );
      const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.0, 1.28)), toyMat);
      sign.position.set(0, 4.9, d * 0.5 + 0.24);
      bGroup.add(sign);
    } else {
      // Pitched low-poly hipped roof + snow cap + chimney (bakery & townhouse)
      const roof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.68, 3.0, 4)),
        roofMat,
      );
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      roof.position.y = topY + 1.5;
      bGroup.add(roof);

      const roofSnow = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.64, 2.65, 4)),
        snowMat,
      );
      roofSnow.rotation.y = Math.PI / 4;
      roofSnow.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      roofSnow.position.y = topY + 1.84;
      bGroup.add(roofSnow);

      const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.8, 0.95)), curbMat);
      chimney.position.set(w * 0.22, topY + 1.5, -d * 0.16);
      bGroup.add(chimney);

      const chimneySnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.22, 1.1)), snowMat);
      chimneySnow.position.set(w * 0.22, topY + 2.48, -d * 0.16);
      bGroup.add(chimneySnow);

      if (cfg.style === 'bakery') {
        const bakTex = trackTex(createSignTexture(cfg.name.toUpperCase(), 'CONFISERIES FRAÎCHES', '#881337', '#fef08a'));
        const bakMat = trackMat(
          new THREE.MeshStandardMaterial({
            map: bakTex,
            emissiveMap: bakTex,
            emissive: 0xffffff,
            emissiveIntensity: 0.55,
          }),
        );
        const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.6, 1.2)), bakMat);
        sign.position.set(0, 4.9, d * 0.5 + 0.22);
        bGroup.add(sign);
      }
    }

    group.add(bGroup);
  };

  for (const b of CITY_BUILDINGS) {
    buildLowPolyBuilding(b);
  }

  // --- 7. Low-Poly Christmas Pine Trees (Snow Caps + Glowing Garlands + Ornaments + Stars) ---
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 1.8, 7));
  const foliageCone1Geo = trackGeo(new THREE.ConeGeometry(1.45, 2.2, 7));
  const foliageCone2Geo = trackGeo(new THREE.ConeGeometry(1.12, 1.8, 7));
  const foliageCone3Geo = trackGeo(new THREE.ConeGeometry(0.76, 1.3, 7));
  const snowCap1Geo = trackGeo(new THREE.ConeGeometry(1.25, 1.35, 7));
  const snowCap2Geo = trackGeo(new THREE.ConeGeometry(0.96, 1.15, 7));
  const snowCap3Geo = trackGeo(new THREE.ConeGeometry(0.65, 0.9, 7));
  const garlandRing1Geo = trackGeo(new THREE.TorusGeometry(1.18, 0.072, 6, 16));
  const garlandRing2Geo = trackGeo(new THREE.TorusGeometry(0.92, 0.064, 6, 14));
  const garlandRing3Geo = trackGeo(new THREE.TorusGeometry(0.62, 0.055, 6, 12));
  const baubleGeo = trackGeo(new THREE.SphereGeometry(0.145, 7, 6));
  const treeStarGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));
  const planterGeo = trackGeo(new THREE.CylinderGeometry(0.75, 0.82, 0.24, 8));

  const foliageMats = new Map<number, THREE.MeshStandardMaterial>();
  for (let ti = 0; ti < CITY_TREES.length; ti++) {
    const t = CITY_TREES[ti];
    let fMat = foliageMats.get(t.tint);
    if (!fMat) {
      fMat = trackMat(
        new THREE.MeshStandardMaterial({ color: t.tint, roughness: 0.85, metalness: 0.02, flatShading: true }),
      );
      foliageMats.set(t.tint, fMat);
    }

    const tGroup = new THREE.Group();
    tGroup.position.set(t.x, 0.08, t.z);
    tGroup.scale.setScalar(t.scale);

    const planter = new THREE.Mesh(planterGeo, curbMat);
    planter.position.y = 0.12;
    tGroup.add(planter);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.9;
    trunk.castShadow = true;
    tGroup.add(trunk);

    const c1 = new THREE.Mesh(foliageCone1Geo, fMat);
    c1.position.y = 2.4;
    c1.castShadow = true;
    tGroup.add(c1);

    const s1 = new THREE.Mesh(snowCap1Geo, snowMat);
    s1.position.y = 2.84;
    tGroup.add(s1);

    const c2 = new THREE.Mesh(foliageCone2Geo, fMat);
    c2.position.y = 3.45;
    c2.rotation.y = 0.45;
    c2.castShadow = true;
    tGroup.add(c2);

    const s2 = new THREE.Mesh(snowCap2Geo, snowMat);
    s2.position.y = 3.8;
    s2.rotation.y = 0.45;
    tGroup.add(s2);

    const c3 = new THREE.Mesh(foliageCone3Geo, fMat);
    c3.position.y = 4.35;
    c3.rotation.y = 0.9;
    tGroup.add(c3);

    const s3 = new THREE.Mesh(snowCap3Geo, snowMat);
    s3.position.y = 4.58;
    s3.rotation.y = 0.9;
    tGroup.add(s3);

    // Spiraling diagonal glowing garlands around the pine (below each snow cap)
    const gar1 = new THREE.Mesh(garlandRing1Geo, ti % 2 === 0 ? twinkleGoldMat : twinkleRedMat);
    gar1.position.y = 1.85;
    gar1.rotation.set(Math.PI / 2 + 0.22, 0, ti * 0.5);
    tGroup.add(gar1);

    const gar2 = new THREE.Mesh(garlandRing2Geo, ti % 2 === 0 ? twinkleRedMat : twinkleCyanMat);
    gar2.position.y = 2.94;
    gar2.rotation.set(Math.PI / 2 - 0.22, 0, ti * 0.5 + 1.1);
    tGroup.add(gar2);

    const gar3 = new THREE.Mesh(garlandRing3Geo, ti % 2 === 0 ? twinkleCyanMat : twinkleGoldMat);
    gar3.position.y = 3.92;
    gar3.rotation.set(Math.PI / 2 + 0.2, 0, ti * 0.5 + 2.2);
    tGroup.add(gar3);

    // Colored glowing baubles
    for (let bi = 0; bi < 6; bi++) {
      const ang = (bi / 6) * Math.PI * 2 + ti * 0.7;
      const tier2 = bi >= 3;
      const rad = tier2 ? 0.94 : 1.24;
      const by = tier2 ? 2.92 : 1.82;
      const bulb = new THREE.Mesh(baubleGeo, twinkleMats[(bi + ti) % twinkleMats.length]);
      bulb.position.set(Math.cos(ang) * rad, by, Math.sin(ang) * rad);
      tGroup.add(bulb);
    }

    // Golden star topper
    const star = new THREE.Mesh(treeStarGeo, twinkleGoldMat);
    star.position.y = 5.14;
    tGroup.add(star);

    group.add(tGroup);
  }

  // --- 8. Victorian Streetlamps (Festive Mini Wreaths + Emissive Lanterns) ---
  const lampBaseGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 0.55, 8));
  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8));
  const lampHeadGeo = trackGeo(new THREE.OctahedronGeometry(0.34, 0));
  const lampCapGeo = trackGeo(new THREE.ConeGeometry(0.38, 0.28, 6));
  const lampWreathGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.06, 6, 10));
  const lampBowGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.11, 0.1));

  for (const lamp of CITY_LAMPS) {
    const lGroup = new THREE.Group();
    lGroup.position.set(lamp.x, 0.08, lamp.z);

    const base = new THREE.Mesh(lampBaseGeo, darkTrimMat);
    base.position.y = 0.275;
    lGroup.add(base);

    const pole = new THREE.Mesh(lampPoleGeo, darkTrimMat);
    pole.position.y = 2.1;
    lGroup.add(pole);

    const wreath = new THREE.Mesh(lampWreathGeo, festiveGreenMat);
    wreath.position.set(0, 3.45, 0.12);
    lGroup.add(wreath);

    const bow = new THREE.Mesh(lampBowGeo, festiveRedMat);
    bow.position.set(0, 3.22, 0.16);
    lGroup.add(bow);

    const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 8)), goldMat);
    collar.position.y = 3.85;
    lGroup.add(collar);

    const bulb = new THREE.Mesh(lampHeadGeo, lanternGlowMat);
    bulb.position.y = 4.18;
    lGroup.add(bulb);

    const cap = new THREE.Mesh(lampCapGeo, goldMat);
    cap.position.y = 4.52;
    lGroup.add(cap);

    group.add(lGroup);
  }

  // --- 9. Park Benches & Bistro Café Terrace Tables (Snow-Dusted) ---
  const benchSeatGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.12, 0.65));
  const benchBackGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.52, 0.12));
  const benchSnowGeo = trackGeo(new THREE.BoxGeometry(2.12, 0.1, 0.18));
  const benchLegGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.45, 0.6));

  for (const bench of CITY_BENCHES) {
    const bnGroup = new THREE.Group();
    bnGroup.position.set(bench.x, 0.08, bench.z);
    bnGroup.rotation.y = bench.rotationY;

    const seat = new THREE.Mesh(benchSeatGeo, woodBenchMat);
    seat.position.y = 0.46;
    bnGroup.add(seat);

    const back = new THREE.Mesh(benchBackGeo, woodBenchMat);
    back.position.set(0, 0.78, -0.26);
    back.rotation.x = -0.14;
    bnGroup.add(back);

    const backSnow = new THREE.Mesh(benchSnowGeo, snowMat);
    backSnow.position.set(0, 1.07, -0.3);
    bnGroup.add(backSnow);

    for (const lx of [-0.82, 0.82]) {
      const leg = new THREE.Mesh(benchLegGeo, darkTrimMat);
      leg.position.set(lx, 0.225, 0);
      bnGroup.add(leg);
    }

    group.add(bnGroup);
  }

  const parasolColors = [0xe11d48, 0xf59e0b, 0x0ea5e9];
  const parasolSnowGeo = trackGeo(new THREE.ConeGeometry(1.3, 0.55, 8));
  CITY_CAFE_TABLES.forEach((ct, idx) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(ct.x, 0.08, ct.z);

    const tableTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 12)), creamStoneMat);
    tableTop.position.y = 0.76;
    cGroup.add(tableTop);

    const tableLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.24, 0.76, 8)), darkTrimMat);
    tableLeg.position.y = 0.38;
    cGroup.add(tableLeg);

    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 2.25, 6)), goldMat);
    pole.position.y = 1.45;
    cGroup.add(pole);

    const pMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: parasolColors[idx % parasolColors.length],
        roughness: 0.7,
        flatShading: true,
      }),
    );
    const umbrella = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.38, 0.65, 8)), pMat);
    umbrella.position.y = 2.65;
    cGroup.add(umbrella);

    const umbrellaSnow = new THREE.Mesh(parasolSnowGeo, snowMat);
    umbrellaSnow.position.y = 2.74;
    cGroup.add(umbrellaSnow);

    for (const cx of [-0.95, 0.95]) {
      const chair = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.25, 0.22, 0.46, 8)), woodBenchMat);
      chair.position.set(cx, 0.23, 0);
      cGroup.add(chair);
    }

    group.add(cGroup);
  });

  // --- 9B. Christmas Special Landmarks (Grands Sapins, Cadeaux, Bonhommes de Neige, Sucres d'Orge) ---
  const addGiftBox = (
    parent: THREE.Object3D,
    gx: number,
    gy: number,
    gz: number,
    bw: number,
    bh: number,
    bd: number,
    boxMat: THREE.Material,
    ribbonMat: THREE.Material,
    ry = 0,
  ) => {
    const gift = new THREE.Group();
    gift.position.set(gx, gy, gz);
    gift.rotation.y = ry;
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, bh, bd)), boxMat);
    body.position.y = bh * 0.5;
    body.castShadow = true;
    gift.add(body);
    const ribA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw + 0.04, bh + 0.04, bd * 0.2)), ribbonMat);
    ribA.position.y = bh * 0.5;
    gift.add(ribA);
    const ribB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw * 0.2, bh + 0.04, bd + 0.04)), ribbonMat);
    ribB.position.y = bh * 0.5;
    gift.add(ribB);
    const bow = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(bw * 0.22, 0)), ribbonMat);
    bow.position.y = bh + bw * 0.14;
    gift.add(bow);
    parent.add(gift);
  };

  // Gift clusters flanking Casino Portico steps (out of doorway path)
  const giftBoxBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, flatShading: true }));
  const giftBoxPurpleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.45, flatShading: true }));
  const giftBoxMats = [festiveRedMat, giftBoxBlueMat, festiveGreenMat, giftBoxPurpleMat];
  const giftRibMats = [goldMat, snowMat, festiveRedMat];

  for (const side of [-1, 1]) {
    addGiftBox(group, side * 7.6, 0.09, 39.0, 0.82, 0.68, 0.82, festiveRedMat, goldMat, side * 0.2);
    addGiftBox(group, side * 8.45, 0.09, 39.4, 0.62, 0.54, 0.62, giftBoxBlueMat, snowMat, -side * 0.35);
    addGiftBox(group, side * 7.85, 0.77, 39.05, 0.48, 0.42, 0.48, festiveGreenMat, festiveRedMat, 0.4);
  }

  // 2 Grand Royal Illuminated Christmas Trees + Present Piles
  const grandStars: THREE.Mesh[] = [];
  for (let gi = 0; gi < CHRISTMAS_GRAND_TREES.length; gi++) {
    const gt = CHRISTMAS_GRAND_TREES[gi];
    const gTree = new THREE.Group();
    gTree.position.set(gt.x, 0.09, gt.z);
    gTree.scale.setScalar(gt.scale);

    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.35, 0.62, 8)), festiveRedMat);
    pot.position.y = 0.31;
    gTree.add(pot);
    const potRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.25, 1.25, 0.16, 8)), goldMat);
    potRim.position.y = 0.65;
    gTree.add(potRim);

    const gTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.45, 1.4, 7)), trunkMat);
    gTrunk.position.y = 1.1;
    gTree.add(gTrunk);

    const tierSpecs: Array<{ r: number; h: number; y: number; rot: number }> = [
      { r: 2.25, h: 2.4, y: 2.2, rot: 0 },
      { r: 1.82, h: 2.0, y: 3.45, rot: 0.4 },
      { r: 1.36, h: 1.65, y: 4.6, rot: 0.8 },
      { r: 0.9, h: 1.35, y: 5.65, rot: 1.2 },
    ];
    for (let ti = 0; ti < tierSpecs.length; ti++) {
      const ts = tierSpecs[ti];
      const pine = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(ts.r, ts.h, 8)), festiveGreenMat);
      pine.position.y = ts.y;
      pine.rotation.y = ts.rot;
      pine.castShadow = true;
      gTree.add(pine);

      const snowCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(ts.r * 0.86, ts.h * 0.62, 8)), snowMat);
      snowCap.position.y = ts.y + ts.h * 0.24;
      snowCap.rotation.y = ts.rot;
      gTree.add(snowCap);

      if (ti < 4) {
        const gRing = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(ts.r * 0.82, 0.095, 7, 18)),
          twinkleMats[(ti + gi) % 3],
        );
        gRing.position.y = ts.y - ts.h * 0.26;
        gRing.rotation.set(Math.PI / 2 + (ti % 2 === 0 ? 0.2 : -0.2), 0, ti * 0.8);
        gTree.add(gRing);
      }

      for (let oi = 0; oi < 4; oi++) {
        const oa = (oi / 4) * Math.PI * 2 + ti * 0.55;
        const orn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 7, 6)), twinkleMats[(oi + ti) % twinkleMats.length]);
        orn.position.set(Math.cos(oa) * (ts.r * 0.88), ts.y - ts.h * 0.24, Math.sin(oa) * (ts.r * 0.88));
        gTree.add(orn);
      }
    }

    const gStar = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.42, 0)), twinkleGoldMat);
    gStar.position.y = 6.72;
    gTree.add(gStar);
    grandStars.push(gStar);

    // 5 colorful gifts around tree base (radius <= 1.25m, inside 1.45m obstacle footprint)
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2 + 0.3;
      const dist = 1.05;
      addGiftBox(
        gTree,
        Math.cos(pa) * dist,
        0,
        Math.sin(pa) * dist,
        0.58,
        0.48 + (p % 2) * 0.14,
        0.58,
        giftBoxMats[(p + gi) % giftBoxMats.length],
        giftRibMats[p % giftRibMats.length],
        pa,
      );
    }

    group.add(gTree);
  }

  // 4 Cheerful Low-Poly Snowmen
  const snowmenGroups: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const snowBody1Geo = trackGeo(new THREE.SphereGeometry(0.58, 10, 8));
  const snowBody2Geo = trackGeo(new THREE.SphereGeometry(0.42, 10, 8));
  const snowHeadGeo = trackGeo(new THREE.SphereGeometry(0.29, 10, 8));
  const carrotNoseGeo = trackGeo(new THREE.ConeGeometry(0.06, 0.32, 6));
  carrotNoseGeo.rotateX(Math.PI / 2);
  const hatBrimGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 10));
  const hatCrownGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.38, 10));
  const hatBandGeo = trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 0.09, 10));
  const scarfRingGeo = trackGeo(new THREE.TorusGeometry(0.27, 0.075, 6, 12));
  const scarfTailGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.07));
  const coalDotGeo = trackGeo(new THREE.SphereGeometry(0.045, 6, 5));
  const twigArmGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.56, 5));

  for (let si = 0; si < CHRISTMAS_SNOWMEN.length; si++) {
    const sm = CHRISTMAS_SNOWMEN[si];
    const sGroup = new THREE.Group();
    sGroup.position.set(sm.x, 0.09, sm.z);
    sGroup.rotation.y = sm.rotationY;

    const b1 = new THREE.Mesh(snowBody1Geo, snowMat);
    b1.position.y = 0.52;
    b1.castShadow = true;
    sGroup.add(b1);

    const b2 = new THREE.Mesh(snowBody2Geo, snowMat);
    b2.position.y = 1.24;
    b2.castShadow = true;
    sGroup.add(b2);

    const head = new THREE.Mesh(snowHeadGeo, snowMat);
    head.position.y = 1.78;
    head.castShadow = true;
    sGroup.add(head);

    const nose = new THREE.Mesh(carrotNoseGeo, carrotMat);
    nose.position.set(0, 1.78, 0.34);
    sGroup.add(nose);

    for (const ex of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(coalDotGeo, coalMat);
      eye.position.set(ex, 1.87, 0.25);
      sGroup.add(eye);
    }
    for (let bi = 0; bi < 3; bi++) {
      const btn = new THREE.Mesh(coalDotGeo, coalMat);
      btn.position.set(0, 1.06 + bi * 0.17, 0.4);
      sGroup.add(btn);
    }

    const scarfMat = si % 2 === 0 ? festiveRedMat : festiveGreenMat;
    const scarf = new THREE.Mesh(scarfRingGeo, scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.54;
    sGroup.add(scarf);
    const tail = new THREE.Mesh(scarfTailGeo, scarfMat);
    tail.position.set(0.18, 1.32, 0.26);
    tail.rotation.z = -0.22;
    sGroup.add(tail);

    const brim = new THREE.Mesh(hatBrimGeo, coalMat);
    brim.position.y = 2.02;
    sGroup.add(brim);
    const hatBand = new THREE.Mesh(hatBandGeo, festiveRedMat);
    hatBand.position.y = 2.09;
    sGroup.add(hatBand);
    const hatTop = new THREE.Mesh(hatCrownGeo, coalMat);
    hatTop.position.y = 2.24;
    sGroup.add(hatTop);

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(twigArmGeo, trunkMat);
      arm.position.set(side * 0.56, 1.32, 0);
      arm.rotation.z = side * 0.95;
      sGroup.add(arm);
    }

    group.add(sGroup);
    snowmenGroups.push({ group: sGroup, baseY: 0.09, phase: si * 1.4 });
  }

  // 6 Giant Striped Candy Canes (Sucres d'Orge Géants)
  const caneMoundGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.58, 0.18, 10));
  const caneShaftGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 2.05, 10));
  const caneBandGeo = trackGeo(new THREE.CylinderGeometry(0.148, 0.148, 0.24, 10));
  const caneHookGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.14, 8, 12, Math.PI));
  const caneHookStripeGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.146, 8, 6, Math.PI * 0.28));

  for (const cc of CHRISTMAS_CANDY_CANES) {
    const caneGroup = new THREE.Group();
    caneGroup.position.set(cc.x, 0.08, cc.z);
    caneGroup.rotation.y = cc.rotationY;

    const mound = new THREE.Mesh(caneMoundGeo, snowMat);
    mound.position.y = 0.09;
    caneGroup.add(mound);

    const shaft = new THREE.Mesh(caneShaftGeo, snowMat);
    shaft.position.y = 1.1;
    shaft.castShadow = true;
    caneGroup.add(shaft);

    for (let sy = 0.35; sy <= 1.85; sy += 0.5) {
      const band = new THREE.Mesh(caneBandGeo, festiveRedMat);
      band.position.y = sy;
      caneGroup.add(band);
    }

    const hook = new THREE.Mesh(caneHookGeo, snowMat);
    hook.position.set(0.32, 2.12, 0);
    hook.castShadow = true;
    caneGroup.add(hook);

    const hookStripe1 = new THREE.Mesh(caneHookStripeGeo, festiveRedMat);
    hookStripe1.position.set(0.32, 2.12, 0);
    hookStripe1.rotation.z = 0.35;
    caneGroup.add(hookStripe1);

    const hookStripe2 = new THREE.Mesh(caneHookStripeGeo, festiveRedMat);
    hookStripe2.position.set(0.32, 2.12, 0);
    hookStripe2.rotation.z = 1.8;
    caneGroup.add(hookStripe2);

    group.add(caneGroup);
  }

  // --- 9C. Grande Patinoire de Noël (ICE_RINK_BOUNDS: [-118, -104] x [112, 136]) ---
  const rinkGroup = new THREE.Group();
  const iceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0369a1,
      emissiveIntensity: 0.28,
      roughness: 0.08,
      metalness: 0.35,
    }),
  );
  const rinkW = ICE_RINK_BOUNDS.maxX - ICE_RINK_BOUNDS.minX;
  const rinkD = ICE_RINK_BOUNDS.maxZ - ICE_RINK_BOUNDS.minZ;
  const iceSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rinkW - 0.6, 0.03, rinkD - 0.6)), iceMat);
  iceSlab.position.set(ICE_RINK_BOUNDS.centerX, 0.092, ICE_RINK_BOUNDS.centerZ);
  iceSlab.receiveShadow = true;
  rinkGroup.add(iceSlab);

  const iceCenterLine = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(rinkW - 0.9, 0.26)), festiveRedMat);
  iceCenterLine.rotation.x = -Math.PI / 2;
  iceCenterLine.position.set(ICE_RINK_BOUNDS.centerX, 0.109, ICE_RINK_BOUNDS.centerZ);
  rinkGroup.add(iceCenterLine);

  const iceBlueLineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 }));
  for (const lz of [ICE_RINK_BOUNDS.centerZ - 4.4, ICE_RINK_BOUNDS.centerZ + 4.4]) {
    const blueLine = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(rinkW - 0.9, 0.22)), iceBlueLineMat);
    blueLine.rotation.x = -Math.PI / 2;
    blueLine.position.set(ICE_RINK_BOUNDS.centerX, 0.109, lz);
    rinkGroup.add(blueLine);
  }

  const iceCenterRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.4, 2.75, 24)), goldMat);
  iceCenterRing.rotation.x = -Math.PI / 2;
  iceCenterRing.position.set(ICE_RINK_BOUNDS.centerX, 0.111, ICE_RINK_BOUNDS.centerZ);
  rinkGroup.add(iceCenterRing);

  const addRinkBoard = (bx: number, bz: number, bw: number, bd: number) => {
    const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, 0.85, bd)), woodBenchMat);
    board.position.set(bx, 0.505, bz);
    board.castShadow = true;
    rinkGroup.add(board);
    const railSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw + 0.08, 0.16, bd + 0.08)), snowMat);
    railSnow.position.set(bx, 1.0, bz);
    rinkGroup.add(railSnow);
  };
  // Boards match CITY_STATIC_OBSTACLES openings (N/S x in [-113.2, -108.8], E z in [120.4, 127.6])
  addRinkBoard(-115.6, ICE_RINK_BOUNDS.minZ, 4.8, 0.36);
  addRinkBoard(-106.4, ICE_RINK_BOUNDS.minZ, 4.8, 0.36);
  addRinkBoard(-115.6, ICE_RINK_BOUNDS.maxZ, 4.8, 0.36);
  addRinkBoard(-106.4, ICE_RINK_BOUNDS.maxZ, 4.8, 0.36);
  addRinkBoard(ICE_RINK_BOUNDS.minX, ICE_RINK_BOUNDS.centerZ, 0.36, rinkD);
  addRinkBoard(ICE_RINK_BOUNDS.maxX, 116.2, 0.36, 8.4);
  addRinkBoard(ICE_RINK_BOUNDS.maxX, 131.8, 0.36, 8.4);

  // Corner light poles + festive overhead garland string over the ice
  const rinkPoleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.15, 4.6, 8));
  const rinkCorners: Array<[number, number]> = [
    [ICE_RINK_BOUNDS.minX, ICE_RINK_BOUNDS.minZ],
    [ICE_RINK_BOUNDS.maxX, ICE_RINK_BOUNDS.minZ],
    [ICE_RINK_BOUNDS.minX, ICE_RINK_BOUNDS.maxZ],
    [ICE_RINK_BOUNDS.maxX, ICE_RINK_BOUNDS.maxZ],
  ];
  for (const [rx, rz] of rinkCorners) {
    const pole = new THREE.Mesh(rinkPoleGeo, darkTrimMat);
    pole.position.set(rx, 2.38, rz);
    rinkGroup.add(pole);
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 8, 6)), lanternGlowMat);
    orb.position.set(rx, 4.72, rz);
    rinkGroup.add(orb);
  }
  const rinkBulbGeo = trackGeo(new THREE.SphereGeometry(0.13, 7, 6));
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const sag = Math.sin(t * Math.PI) * 0.85;
    const b1 = new THREE.Mesh(rinkBulbGeo, twinkleMats[i % twinkleMats.length]);
    b1.position.set(
      THREE.MathUtils.lerp(ICE_RINK_BOUNDS.minX, ICE_RINK_BOUNDS.maxX, t),
      4.65 - sag,
      THREE.MathUtils.lerp(ICE_RINK_BOUNDS.minZ, ICE_RINK_BOUNDS.maxZ, t),
    );
    rinkGroup.add(b1);
    const b2 = new THREE.Mesh(rinkBulbGeo, twinkleMats[(i + 2) % twinkleMats.length]);
    b2.position.set(
      THREE.MathUtils.lerp(ICE_RINK_BOUNDS.maxX, ICE_RINK_BOUNDS.minX, t),
      4.65 - sag,
      THREE.MathUtils.lerp(ICE_RINK_BOUNDS.minZ, ICE_RINK_BOUNDS.maxZ, t),
    );
    rinkGroup.add(b2);
  }
  group.add(rinkGroup);

  // --- 9D. Marché de Noël Wooden Chalet Stalls (Place du Marché de Noël) ---
  for (let mi = 0; mi < CHRISTMAS_MARKET_STALLS.length; mi++) {
    const st = CHRISTMAS_MARKET_STALLS[mi];
    const sGroup = new THREE.Group();
    sGroup.position.set(st.x, 0.09, st.z);
    sGroup.rotation.y = st.rotationY;

    const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 2.2, 1.5)), woodBenchMat);
    cabin.position.y = 1.1;
    cabin.castShadow = true;
    sGroup.add(cabin);

    const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.1, 0.2, 0.65)), creamStoneMat);
    counter.position.set(0, 0.95, 0.88);
    sGroup.add(counter);

    const awningMat = trackMat(new THREE.MeshStandardMaterial({ color: st.awningColor, roughness: 0.65, flatShading: true }));
    const stallRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.35, 1.1, 4)), awningMat);
    stallRoof.rotation.y = Math.PI / 4;
    stallRoof.scale.set(1.08, 1, 0.72);
    stallRoof.position.set(0, 2.72, 0.15);
    sGroup.add(stallRoof);

    const stallSnow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.22, 0.92, 4)), snowMat);
    stallSnow.rotation.y = Math.PI / 4;
    stallSnow.scale.set(1.06, 1, 0.7);
    stallSnow.position.set(0, 2.9, 0.15);
    sGroup.add(stallSnow);

    for (const lx of [-1.2, 1.2]) {
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 7, 6)), twinkleMats[(mi + (lx > 0 ? 0 : 1)) % twinkleMats.length]);
      bulb.position.set(lx, 2.15, 0.92);
      sGroup.add(bulb);
    }
    addGiftBox(sGroup, -0.75, 1.05, 0.9, 0.34, 0.28, 0.34, festiveRedMat, goldMat, 0.2);
    addGiftBox(sGroup, 0.72, 1.05, 0.88, 0.3, 0.32, 0.3, giftBoxBlueMat, snowMat, -0.25);

    group.add(sGroup);
  }

  // --- 10. Distant Perimeter Snowy Hills & Skyline Backdrop (pushed cleanly outside expanded city) ---
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe8f6, roughness: 0.92, flatShading: true }),
  );
  const backdropWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262e49, roughness: 0.88, flatShading: true }),
  );
  const backdropRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x181c30, roughness: 0.85, flatShading: true }),
  );

  // Rolling low-poly snowy hills beyond expanded city, circuit & aerodrome edges
  const hillSpots = [
    { x: -176, z: 42, r: 28, h: 14 },
    { x: -176, z: 108, r: 28, h: 15 },
    { x: -172, z: 172, r: 28, h: 14 },
    { x: -120, z: -140, r: 26, h: 13 },
    { x: -95, z: 206, r: 26, h: 14 },
    { x: 56, z: 214, r: 28, h: 14 },
    { x: 186, z: 142, r: 30, h: 15 },
    { x: 184, z: 65, r: 28, h: 13 },
    { x: 176, z: 206, r: 26, h: 13 },
  ];
  for (const hs of hillSpots) {
    const hill = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(hs.r, hs.h, 7)), hillMat);
    hill.position.set(hs.x, hs.h * 0.42, hs.z);
    hill.rotation.y = hs.x * 0.1;
    group.add(hill);

    const hillSnowPeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(hs.r * 0.56, hs.h * 0.55, 7)), snowMat);
    hillSnowPeak.position.set(hs.x, hs.h * 0.67, hs.z);
    hillSnowPeak.rotation.y = hs.x * 0.1;
    group.add(hillSnowPeak);
  }

  // Distant low-poly skyline silhouettes with snowy roofs
  const skylineBoxes = [
    { x: -118, z: 204, w: 14, d: 10, h: 14 },
    { x: -75, z: 204, w: 14, d: 10, h: 14 },
    { x: -34, z: 204, w: 16, d: 11, h: 16 },
    { x: 34, z: 204, w: 16, d: 11, h: 15 },
    { x: 75, z: 204, w: 14, d: 10, h: 13 },
    { x: -164, z: 22, w: 12, d: 16, h: 14 },
    { x: -164, z: 66, w: 12, d: 16, h: 15 },
    { x: -164, z: 116, w: 12, d: 16, h: 14 },
    { x: 168, z: 66, w: 12, d: 16, h: 14 },
    { x: 168, z: 116, w: 12, d: 16, h: 13 },
  ];
  for (const sb of skylineBoxes) {
    const sBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sb.w, sb.h, sb.d)), backdropWallMat);
    sBody.position.set(sb.x, sb.h * 0.5, sb.z);
    group.add(sBody);
    const sCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(sb.w * 0.65, 3.2, 4)), backdropRoofMat);
    sCap.rotation.y = Math.PI / 4;
    sCap.position.set(sb.x, sb.h + 1.6, sb.z);
    group.add(sCap);
    const sSnowCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(sb.w * 0.61, 2.5, 4)), snowMat);
    sSnowCap.rotation.y = Math.PI / 4;
    sSnowCap.position.set(sb.x, sb.h + 2.02, sb.z);
    group.add(sSnowCap);
  }

  // --- 11. Walk-In Garage Candy Motors (x in [46, 62], z in [38.2, 48.6]) ---
  const garageGroup = new THREE.Group();
  const garageWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.66, metalness: 0.08, flatShading: true }),
  );
  const garageAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.42, metalness: 0.35 }),
  );
  const garageFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.18 }),
  );
  const garageRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.1,
      roughness: 0.25,
    }),
  );

  // Paved driveway apron bridging Boulevard du Casino (z=50.8) to open Garage bay (z=48.6)
  const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 0.06, 2.6)), asphaltMat);
  apron.position.set(GARAGE_BOUNDS.centerX, 0.055, 49.8);
  apron.receiveShadow = true;
  garageGroup.add(apron);

  // Polished workshop interior floor
  const gFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.0, 0.04, 10.4)), garageFloorMat);
  gFloor.position.set(GARAGE_BOUNDS.centerX, 0.092, GARAGE_BOUNDS.centerZ);
  gFloor.receiveShadow = true;
  garageGroup.add(gFloor);

  // Glowing cyan mechanic bay lines & floor halo
  const bayHalo = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.5, 1.85, 24)), garageRingMat);
  bayHalo.rotation.x = -Math.PI / 2;
  bayHalo.position.set(GARAGE_INTERACT_SPOT.x, 0.118, GARAGE_INTERACT_SPOT.z);
  garageGroup.add(bayHalo);

  // Side walls & back wall
  const gBackWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16.8, 6.2, 0.75)), garageWallMat);
  gBackWall.position.set(54, 3.1, 38.2);
  gBackWall.castShadow = true;
  gBackWall.receiveShadow = true;
  garageGroup.add(gBackWall);

  for (const wx of [45.8, 62.2]) {
    const gSideWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 6.2, 10.8)), garageWallMat);
    gSideWall.position.set(wx, 3.1, 43.4);
    gSideWall.castShadow = true;
    gSideWall.receiveShadow = true;
    garageGroup.add(gSideWall);
  }

  // Front piers flanking the 8m-wide walk-in / drive-in bay doorway (x in [50, 58])
  for (const fx of [47.9, 60.1]) {
    const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 6.2, 0.75)), garageWallMat);
    pier.position.set(fx, 3.1, 48.6);
    pier.castShadow = true;
    garageGroup.add(pier);

    const pierStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.26, 0.42, 0.82)), garageAccentMat);
    pierStripe.position.set(fx, 4.35, 48.6);
    garageGroup.add(pierStripe);

    const pierWinFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 2.4, 0.84)), darkTrimMat);
    pierWinFrame.position.set(fx, 2.25, 48.6);
    garageGroup.add(pierWinFrame);

    const pierWinGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 2.0, 0.88)), softWindowMat);
    pierWinGlass.position.set(fx, 2.25, 48.6);
    garageGroup.add(pierWinGlass);
  }

  // Header & rolled-up shutter slats above open doorway (y = 4.6..6.2)
  const gHeader = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.4, 1.5, 0.75)), garageAccentMat);
  gHeader.position.set(54, 5.45, 48.6);
  garageGroup.add(gHeader);

  const gRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17.2, 0.6, 11.4)), darkTrimMat);
  gRoof.position.set(54, 6.45, 43.4);
  gRoof.castShadow = true;
  garageGroup.add(gRoof);

  const gRoofSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(17.4, 0.28, 11.6)), snowMat);
  gRoofSnow.position.set(54, 6.86, 43.4);
  garageGroup.add(gRoofSnow);

  // Festive Christmas wreath & header lights on Garage front piers
  for (const gx of [47.9, 60.1]) {
    const gWreath = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.12, 6, 12)), festiveGreenMat);
    gWreath.position.set(gx, 4.95, 49.06);
    garageGroup.add(gWreath);
    const gBow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.2, 0.14)), festiveRedMat);
    gBow.position.set(gx, 4.5, 49.12);
    garageGroup.add(gBow);
  }

  // Illuminated "GARAGE · CANDY MOTORS" sign
  const gSignTex = trackTex(createSignTexture('GARAGE MOTORS', 'VENTE & ESSAI DE VOITURES', '#0c4a6e', '#fde047'));
  const gSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: gSignTex,
      emissiveMap: gSignTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.78,
      roughness: 0.28,
    }),
  );
  const gSignBoard = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.6, 1.45)), gSignMat);
  gSignBoard.position.set(54, 5.45, 49.02);
  garageGroup.add(gSignBoard);

  // Reception desk (matches CITY_STATIC_OBSTACLES garage-desk at x=48, z=42)
  const deskMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 1.05, 2.8)), darkTrimMat);
  deskMesh.position.set(48.0, 0.6, 42.0);
  garageGroup.add(deskMesh);
  const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.14, 3.0)), goldMat);
  deskTop.position.set(48.0, 1.15, 42.0);
  garageGroup.add(deskTop);
  const deskMonitor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.5, 0.08)), darkTrimMat);
  deskMonitor.position.set(48.0, 1.5, 41.4);
  deskMonitor.rotation.y = 0.3;
  garageGroup.add(deskMonitor);
  const deskScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.6, 0.4)), garageRingMat);
  deskScreen.position.set(48.0, 1.5, 41.36);
  deskScreen.rotation.y = 0.3;
  garageGroup.add(deskScreen);

  // --- Atelier réaménagé (low-poly réaliste) ---

  // Rayures de sécurité jaunes au sol le long des murs
  const hazardYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
  for (const [hx, hz, hw, hd] of [
    [54, 38.9, 14.8, 0.3],
    [54, 47.9, 14.8, 0.3],
    [46.5, 43.4, 0.3, 9.0],
    [61.5, 43.4, 0.3, 9.0],
  ] as Array<[number, number, number, number]>) {
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(hw, 0.03, hd)), hazardYellowMat);
    stripe.position.set(hx, 0.125, hz);
    garageGroup.add(stripe);
  }

  // Mur d'outils (pegboard) au-dessus de l'établi arrière
  const pegboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.4, 2.2, 0.12)), trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }),
  ));
  pegboard.position.set(49.4, 2.6, 38.55);
  garageGroup.add(pegboard);
  const toolSilhouettes: Array<[number, number, number, number, number]> = [
    // x, y, w, h, couleur
    [47.6, 3.1, 0.14, 0.8, 0xe2e8f0],
    [48.1, 3.0, 0.5, 0.16, 0xe2e8f0],
    [49.0, 3.2, 0.16, 0.9, 0xfacc15],
    [49.9, 3.0, 0.6, 0.18, 0xe2e8f0],
    [50.8, 3.1, 0.16, 0.85, 0xe2e8f0],
    [51.5, 2.9, 0.44, 0.5, 0xf87171],
  ];
  for (const [tx2, ty2, tw2, th2, tc2] of toolSilhouettes) {
    const tool = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw2, th2, 0.06)), trackMat(
      new THREE.MeshStandardMaterial({ color: tc2, metalness: 0.6, roughness: 0.35 }),
    ));
    tool.position.set(tx2, ty2, 38.66);
    garageGroup.add(tool);
  }

  // Établi avec étau + caisse à outils rouge (obstacles garage-workbench)
  const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 1.0, 1.5)), woodBenchMat);
  bench.position.set(49.4, 0.55, 39.0);
  garageGroup.add(bench);
  const benchTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.0, 0.12, 1.6)), darkTrimMat);
  benchTop.position.set(49.4, 1.1, 39.0);
  garageGroup.add(benchTop);
  const vise = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.35, 0.3)), darkTrimMat);
  vise.position.set(51.3, 1.35, 39.0);
  garageGroup.add(vise);
  const toolbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.9, 0.85)), redCarpetMat);
  toolbox.position.set(52.6, 0.5, 38.9);
  garageGroup.add(toolbox);
  for (let d2 = 0; d2 < 3; d2++) {
    const drawer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.16, 0.06)), goldMat);
    drawer.position.set(52.6, 0.3 + d2 * 0.26, 39.35);
    garageGroup.add(drawer);
  }

  // Pont élévateur avec berline bleue (obstacle garage-lift)
  const liftBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.3, 5.2)), darkTrimMat);
  liftBase.position.set(58.6, 0.2, 40.6);
  garageGroup.add(liftBase);
  for (const [px2, pz2] of [
    [57.0, 38.9],
    [60.2, 38.9],
    [57.0, 42.3],
    [60.2, 42.3],
  ] as Array<[number, number]>) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 2.4, 10)), curbMat);
    post.position.set(px2, 1.4, pz2);
    garageGroup.add(post);
  }
  const liftPlatform = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.22, 5.0)), curbMat);
  liftPlatform.position.set(58.6, 1.7, 40.6);
  garageGroup.add(liftPlatform);
  const liftedCar = buildStandaloneCarMesh('sedan', 0x3b82f6);
  liftedCar.root.position.set(58.6, 1.86, 40.6);
  liftedCar.root.scale.setScalar(0.95);
  garageGroup.add(liftedCar.root);

  // Étagères murales ouest avec pots de peinture & bidons d'huile (garage-shelf-w)
  const shelfBoardGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.1, 3.8));
  for (let s2 = 0; s2 < 3; s2++) {
    const board = new THREE.Mesh(shelfBoardGeo, woodBenchMat);
    board.position.set(46.6, 1.0 + s2 * 0.75, 44.9);
    garageGroup.add(board);
    for (let c2 = 0; c2 < 4; c2++) {
      const canColor = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e][(s2 + c2) % 4];
      const can = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 10)), trackMat(
        new THREE.MeshStandardMaterial({ color: canColor, roughness: 0.5, metalness: 0.15 }),
      ));
      can.position.set(46.6, 1.2 + s2 * 0.75, 43.6 + c2 * 0.85);
      garageGroup.add(can);
    }
  }

  // Pile de pneus & fûts d'huile
  const garageTireGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.17, 8, 16));
  for (let t2 = 0; t2 < 4; t2++) {
    const tire = new THREE.Mesh(garageTireGeo, trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 })));
    tire.rotation.x = Math.PI / 2;
    tire.position.set(60.6, 0.2 + t2 * 0.32, 46.6);
    garageGroup.add(tire);
  }
  for (const [dx2, dz2, dc2] of [
    [46.9, 41.1, 0xdc2626],
    [47.2, 41.75, 0x2563eb],
  ] as Array<[number, number, number]>) {
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 12)), trackMat(
      new THREE.MeshStandardMaterial({ color: dc2, roughness: 0.55, metalness: 0.2 }),
    ));
    drum.position.set(dx2, 0.48, dz2);
    garageGroup.add(drum);
    const drumRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.33, 0.03, 8, 14)), goldMat);
    drumRing.rotation.x = Math.PI / 2;
    drumRing.position.set(dx2, 0.68, dz2);
    garageGroup.add(drumRing);
  }

  // Néons de plafond + conduits
  const neonBarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xe2e8f0, emissiveIntensity: 1.3, roughness: 0.3 }),
  );
  for (const nx2 of [49.0, 54.0, 59.0]) {
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.12, 0.34)), neonBarMat);
    bar.position.set(nx2, 5.85, 43.4);
    garageGroup.add(bar);
  }
  const conduit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 15.0, 8)), darkTrimMat);
  conduit.rotation.z = Math.PI / 2;
  conduit.position.set(54, 5.55, 38.5);
  garageGroup.add(conduit);

  // Horloge murale & extincteur
  const clock = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16)), trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.5 }),
  ));
  clock.rotation.x = Math.PI / 2;
  clock.position.set(56.4, 3.4, 38.6);
  garageGroup.add(clock);
  const clockHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.26, 0.03)), darkTrimMat);
  clockHand.position.set(56.4, 3.5, 38.66);
  garageGroup.add(clockHand);
  const extinguisher = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.55, 10)), redCarpetMat);
  extinguisher.position.set(61.5, 1.35, 46.2);
  garageGroup.add(extinguisher);

  // Cric hydraulique & cônes au sol
  const jack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.22, 0.35)), trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5, metalness: 0.3 }),
  ));
  jack.position.set(51.6, 0.16, 44.6);
  garageGroup.add(jack);
  for (const [cx2, cz2] of [
    [56.4, 47.2],
    [58.4, 46.8],
  ] as Array<[number, number]>) {
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.2, 0.5, 8)), trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.6, flatShading: true }),
    ));
    cone.position.set(cx2, 0.3, cz2);
    garageGroup.add(cone);
  }

  // Enseigne « ATELIER » mur intérieur
  const atelierTex = trackTex(createSignTexture('ATELIER CANDY MOTORS', 'ENTRETIEN & RÉPARATIONS', '#0c4a6e', '#fde047'));
  const atelierMat = trackMat(
    new THREE.MeshStandardMaterial({ map: atelierTex, emissiveMap: atelierTex, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.35 }),
  );
  const atelierSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.6, 1.2)), atelierMat);
  atelierSign.position.set(56.0, 3.4, 38.62);
  atelierSign.rotation.y = Math.PI;
  garageGroup.add(atelierSign);

  // Turntable pedestal & rotating showcase Supercar (x=54, z=41.8)
  const turntable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.45, 2.6, 0.24, 24)), curbMat);
  turntable.position.set(54, 0.2, 41.8);
  garageGroup.add(turntable);
  const turntableRim = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.3, 2.52, 24)), garageRingMat);
  turntableRim.rotation.x = -Math.PI / 2;
  turntableRim.position.set(54, 0.33, 41.8);
  garageGroup.add(turntableRim);

  const showcaseCar = buildStandaloneCarMesh('supercar', 0xfbbf24);
  showcaseCar.root.position.set(54, 0.32, 41.8);
  showcaseCar.root.scale.setScalar(0.84);
  garageGroup.add(showcaseCar.root);

  group.add(garageGroup);

  return {
    group,
    setCasinoRoofVisible(visible: boolean) {
      casinoExteriorRoofGroup.visible = visible;
    },
    update(elapsed: number) {
      fCandyCrown.rotation.y = elapsed * 0.85;
      fCandyCrown.position.y = 3.85 + Math.sin(elapsed * 2.1) * 0.08;
      const pulse = 1 + Math.sin(elapsed * 4.2) * 0.05;
      fJet.scale.set(pulse, 1, pulse);
      showcaseCar.root.rotation.y = elapsed * 0.55;
      bayHalo.scale.setScalar(1 + Math.sin(elapsed * 3.0) * 0.04);

      twinkleGoldMat.emissiveIntensity = 1.25 + Math.sin(elapsed * 3.4) * 0.5;
      twinkleRedMat.emissiveIntensity = 1.15 + Math.sin(elapsed * 3.4 + 1.6) * 0.5;
      twinkleCyanMat.emissiveIntensity = 1.1 + Math.sin(elapsed * 3.4 + 3.2) * 0.45;
      twinkleGreenMat.emissiveIntensity = 1.1 + Math.sin(elapsed * 3.4 + 4.7) * 0.45;

      for (let i = 0; i < grandStars.length; i++) {
        grandStars[i].rotation.y = elapsed * 1.15 + i;
      }
      for (let i = 0; i < snowmenGroups.length; i++) {
        const sm = snowmenGroups[i];
        sm.group.position.y = sm.baseY + Math.sin(elapsed * 2.4 + sm.phase) * 0.025;
        sm.group.rotation.z = Math.sin(elapsed * 1.9 + sm.phase) * 0.04;
      }
    },
    dispose() {
      showcaseCar.dispose();
      liftedCar.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
