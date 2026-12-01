import * as THREE from 'three';
import {
  CITY_BENCHES,
  CITY_BUILDINGS,
  CITY_CAFE_TABLES,
  CITY_CROSSWALKS,
  CITY_LAMPS,
  CITY_ROADS,
  CITY_TREES,
  CityBuildingConfig,
  ENTERABLE_INTERIORS,
  INTERIOR_FURNITURE_LOCAL,
  GARAGE_BOUNDS,
  GARAGE_INTERACT_SPOT,
} from '../game/cityLayout';
import { WALL_HEIGHT } from '../game/config';
import { buildStandaloneCarMesh } from './cityActors';

export interface CityWorldResult {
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

  // --- Shared Stylized Low-Poly Materials ---
  const outerGroundMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e352f, roughness: 0.96, metalness: 0.0, flatShading: true }),
  );
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x265c45, roughness: 0.92, metalness: 0.0, flatShading: true }),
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

  // --- 1. Base Exterior Ground Skirt (covers z in [37, 230], x in [-160, 160]) ---
  const skirt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(340, 210)), outerGroundMat);
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.set(0, -0.02, 141);
  skirt.receiveShadow = true;
  group.add(skirt);

  // Also side lawns flanking the Casino wings (x in [-170, -42] and [42, 170], z in [-70, 38])
  for (const sx of [-106, 106]) {
    const wingSkirt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(128, 112)), outerGroundMat);
    wingSkirt.rotation.x = -Math.PI / 2;
    wingSkirt.position.set(sx, -0.02, -18);
    wingSkirt.receiveShadow = true;
    group.add(wingSkirt);
  }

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

  // North Esplanade & Casino Parvis (x [-74, 74], z [37, 50.8])
  addRaisedDeck(0, 43.9, 148, 13.8, 0.08, sidewalkMat);
  addRaisedDeck(0, 44.0, 28, 13.6, 0.092, parvisStoneMat);

  // Grand VIP Red Carpet extending from Casino exit onto Parvis
  const extCarpet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.02, 9.6)), redCarpetMat);
  extCarpet.position.set(0, 0.095, 41.8);
  extCarpet.receiveShadow = true;
  group.add(extCarpet);

  // Central Plaza Block (x [-30.8, 30.8], z [61.2, 94.8])
  addRaisedDeck(0, 78, 61.6, 33.6, 0.08, sidewalkMat);
  // Place de la Fontaine ornamental central stone court
  addRaisedDeck(0, 78, 25, 25, 0.095, plazaStoneMat);
  // Two green lawn strips flanking the central plaza court
  addRaisedDeck(-11.2, 66.5, 6.5, 4.5, 0.098, grassMat);
  addRaisedDeck(11.2, 66.5, 6.5, 4.5, 0.098, grassMat);
  addRaisedDeck(-11.2, 89.5, 6.5, 4.5, 0.098, grassMat);
  addRaisedDeck(11.2, 89.5, 6.5, 4.5, 0.098, grassMat);

  // West Block (x [-60.8, -41.2], z [61.2, 94.8]) & East Block (x [41.2, 60.8], z [61.2, 94.8])
  addRaisedDeck(-51, 78, 19.6, 33.6, 0.08, sidewalkMat);
  addRaisedDeck(51, 78, 19.6, 33.6, 0.08, sidewalkMat);

  // Far-West & Far-East outer sidewalks (x [-74, -71.2] & [71.2, 74])
  addRaisedDeck(-72.6, 78, 2.8, 56, 0.08, sidewalkMat);
  addRaisedDeck(72.6, 78, 2.8, 56, 0.08, sidewalkMat);

  // South Promenade Block (x [-74, 74], z [105.2, 124])
  addRaisedDeck(0, 114.6, 148, 18.8, 0.08, sidewalkMat);
  addRaisedDeck(0, 113.5, 22, 15, 0.094, plazaStoneMat);

  // Green lawns along North Esplanade flanks & South Promenade
  addRaisedDeck(-48, 43.8, 24, 10, 0.088, grassMat);
  addRaisedDeck(48, 43.8, 24, 10, 0.088, grassMat);
  addRaisedDeck(-33, 114, 16, 14, 0.088, grassMat);
  addRaisedDeck(33, 114, 16, 14, 0.088, grassMat);

  // --- 3. Asphalt Roads, Dashed Centerlines & Crosswalks ---
  for (const road of CITY_ROADS) {
    const roadMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(road.width, road.depth)),
      asphaltMat,
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(road.x, 0.02, road.z);
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    // Dashed centerline markings (stop cleanly short of intersections & crosswalks)
    const dashGeoEW = trackGeo(new THREE.PlaneGeometry(2.6, 0.24));
    const dashGeoNS = trackGeo(new THREE.PlaneGeometry(0.24, 2.6));
    if (road.orientation === 'ew') {
      for (let dx = -60; dx <= 60; dx += 5.5) {
        if (
          Math.abs(dx) < 4.2 ||
          Math.abs(Math.abs(dx) - 24) < 4.2 ||
          Math.abs(Math.abs(dx) - 36) < 5.8 ||
          Math.abs(Math.abs(dx) - 66) < 5.8
        ) {
          continue;
        }
        const dash = new THREE.Mesh(dashGeoEW, roadLineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(dx, 0.036, road.z);
        group.add(dash);
      }
    } else {
      for (let dz = 63; dz <= 93; dz += 5.5) {
        if (Math.abs(dz - 65) < 3.6 || Math.abs(dz - 91) < 3.6) continue;
        const dash = new THREE.Mesh(dashGeoNS, roadLineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(road.x, 0.036, dz);
        group.add(dash);
      }
    }
  }

  // Crisp light granite curb trims along main boulevard sidewalks (leave Garage driveway x in [49.8, 58.2] open!)
  const northCurbLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(123.8, 0.1, 0.34)), curbMat);
  northCurbLeft.position.set(-12.1, 0.055, 50.7);
  group.add(northCurbLeft);
  const northCurbRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.8, 0.1, 0.34)), curbMat);
  northCurbRight.position.set(66.1, 0.055, 50.7);
  group.add(northCurbRight);

  const curbGeoSouth = trackGeo(new THREE.BoxGeometry(148, 0.1, 0.34));
  const southCurb = new THREE.Mesh(curbGeoSouth, curbMat);
  southCurb.position.set(0, 0.055, 105.3);
  group.add(southCurb);

  const curbGeoMid = trackGeo(new THREE.BoxGeometry(61.6, 0.1, 0.34));
  for (const cz of [61.3, 94.7]) {
    const curb = new THREE.Mesh(curbGeoMid, curbMat);
    curb.position.set(0, 0.055, cz);
    group.add(curb);
  }
  // Curbs along N-S avenues on middle blocks
  const curbGeoNS = trackGeo(new THREE.BoxGeometry(0.34, 0.1, 33.6));
  for (const cx of [-71.3, -60.7, -41.3, -30.7, 30.7, 41.3, 60.7, 71.3]) {
    const nsCurb = new THREE.Mesh(curbGeoNS, curbMat);
    nsCurb.position.set(cx, 0.055, 78);
    group.add(nsCurb);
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

    // Mansard roof over side wings
    const wingRoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(7.8, 11.2, 2.8, 4)), darkRoofMat);
    wingRoof.rotation.y = Math.PI / 4;
    wingRoof.scale.set(1.32, 1, 0.92);
    wingRoof.position.set(side * 32, WALL_HEIGHT + 1.4, 28.2);
    casinoFacadeGroup.add(wingRoof);

    // Connecting burgundy facade & gold cornice spanning x in [14, 22] so the palace looks unified
    const linkWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.4, WALL_HEIGHT, 1.4)), casinoFacadeMat);
    linkWall.position.set(side * 18, WALL_HEIGHT * 0.5, 36.3);
    casinoFacadeGroup.add(linkWall);

    const linkParapet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 0.75, 1.5)), goldMat);
    linkParapet.position.set(side * 18, WALL_HEIGHT + 0.25, 36.3);
    casinoFacadeGroup.add(linkParapet);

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
    }
  }

  // Central Casino Mansard Crown & Gold Trim over Salon Émeraude
  const mainRoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(10.5, 14.8, 3.2, 4)), darkRoofMat);
  mainRoof.rotation.y = Math.PI / 4;
  mainRoof.scale.set(1.38, 1, 0.76);
  mainRoof.position.set(0, WALL_HEIGHT + 1.6, 30.2);
  casinoFacadeGroup.add(mainRoof);

  const parapet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28.8, 0.75, 0.9)), goldMat);
  parapet.position.set(0, WALL_HEIGHT + 0.25, 37.3);
  casinoFacadeGroup.add(parapet);

  // Grand Golden Entrance Portico (x [-5.6, 5.6], z [37.2, 41.2])
  const porticoRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.6, 0.85, 4.6)), casinoFacadeMat);
  porticoRoof.position.set(0, 5.55, 39.2);
  porticoRoof.castShadow = true;
  casinoFacadeGroup.add(porticoRoof);

  const porticoTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.0, 0.28, 4.95)), goldMat);
  porticoTrim.position.set(0, 6.02, 39.2);
  casinoFacadeGroup.add(porticoTrim);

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

  // Illuminated "CANDY CASINO" Marquee Sign on the Portico
  const marqueeTex = trackTex(createSignTexture('CANDY CASINO', 'GRAND PALAIS & SALONS VIP', '#2b0612', '#fde047'));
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

  group.add(casinoFacadeGroup);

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

    // Striped awning or marquee over entrance (for shops/hotel/cinema)
    if (cfg.style !== 'bank' && cfg.style !== 'clocktower') {
      const awningW = Math.min(w * 0.72, 6.2);
      const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(awningW, 0.36, 1.55)), accentMat);
      awning.position.set(0, 3.7, d * 0.5 + 0.75);
      awning.rotation.x = 0.22;
      bGroup.add(awning);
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
        for (const xSign of [1, -1]) {
          const wg = new THREE.Mesh(winGeo, warmWindowMat);
          wg.rotation.y = Math.PI / 2;
          wg.position.set(xSign * (w * 0.5 + 0.06), wy, wz);
          bGroup.add(wg);
        }
      }
    }

    // Style-specific architectural crown & details
    const topY = 0.65 + h + 0.35;
    if (cfg.style === 'hotel') {
      const mansard = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(w * 0.42, w * 0.58, 2.8, 4)),
        roofMat,
      );
      mansard.rotation.y = Math.PI / 4;
      mansard.scale.set(1.18, 1, d / w);
      mansard.position.y = topY + 1.35;
      bGroup.add(mansard);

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
      // Art Deco stepped crown + glowing marquee
      const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.72, 1.8, d * 0.85)), roofMat);
      step1.position.y = topY + 0.9;
      bGroup.add(step1);
      const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.42, 1.6, d * 0.55)), accentMat);
      step2.position.y = topY + 2.4;
      bGroup.add(step2);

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
      // Classical columns + triangular pediment + gilded dome
      const pedColGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 5.2, 8));
      for (const cx of [-3.6, -1.6, 1.6, 3.6]) {
        const col = new THREE.Mesh(pedColGeo, creamStoneMat);
        col.position.set(cx, 3.25, d * 0.5 + 0.65);
        bGroup.add(col);
      }
      const porchRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 0.6, 1.6)), creamStoneMat);
      porchRoof.position.set(0, 6.0, d * 0.5 + 0.65);
      bGroup.add(porchRoof);
      const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.6, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), accentMat);
      dome.position.y = topY;
      bGroup.add(dome);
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
      // Tall upper belfry + 4 illuminated clock faces + tall pyramidal spire
      const belfry = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.72, 4.4, d * 0.72)), creamStoneMat);
      belfry.position.y = topY + 2.2;
      bGroup.add(belfry);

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

      const finial = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.5, 0)), accentMat);
      finial.position.y = topY + 9.8;
      bGroup.add(finial);
    } else {
      // Pitched low-poly hipped roof + chimney (bakery & townhouse)
      const roof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.68, 3.0, 4)),
        roofMat,
      );
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      roof.position.y = topY + 1.5;
      bGroup.add(roof);

      const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.8, 0.95)), curbMat);
      chimney.position.set(w * 0.22, topY + 1.5, -d * 0.16);
      bGroup.add(chimney);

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

  // --- 7. Low-Poly Trees (Tiered Cones + Planter Rings) ---
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 1.8, 7));
  const foliageCone1Geo = trackGeo(new THREE.ConeGeometry(1.45, 2.2, 7));
  const foliageCone2Geo = trackGeo(new THREE.ConeGeometry(1.12, 1.8, 7));
  const foliageCone3Geo = trackGeo(new THREE.ConeGeometry(0.76, 1.3, 7));
  const planterGeo = trackGeo(new THREE.CylinderGeometry(0.75, 0.82, 0.24, 8));

  const foliageMats = new Map<number, THREE.MeshStandardMaterial>();
  for (const t of CITY_TREES) {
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

    const c2 = new THREE.Mesh(foliageCone2Geo, fMat);
    c2.position.y = 3.45;
    c2.rotation.y = 0.45;
    c2.castShadow = true;
    tGroup.add(c2);

    const c3 = new THREE.Mesh(foliageCone3Geo, fMat);
    c3.position.y = 4.35;
    c3.rotation.y = 0.9;
    tGroup.add(c3);

    group.add(tGroup);
  }

  // --- 8. Victorian Streetlamps (Zero PointLights — Emissive Lanterns) ---
  const lampBaseGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 0.55, 8));
  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8));
  const lampHeadGeo = trackGeo(new THREE.OctahedronGeometry(0.34, 0));
  const lampCapGeo = trackGeo(new THREE.ConeGeometry(0.38, 0.28, 6));

  for (const lamp of CITY_LAMPS) {
    const lGroup = new THREE.Group();
    lGroup.position.set(lamp.x, 0.08, lamp.z);

    const base = new THREE.Mesh(lampBaseGeo, darkTrimMat);
    base.position.y = 0.275;
    lGroup.add(base);

    const pole = new THREE.Mesh(lampPoleGeo, darkTrimMat);
    pole.position.y = 2.1;
    lGroup.add(pole);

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

  // --- 9. Park Benches & Bistro Café Terrace Tables ---
  const benchSeatGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.12, 0.65));
  const benchBackGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.52, 0.12));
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

    for (const lx of [-0.82, 0.82]) {
      const leg = new THREE.Mesh(benchLegGeo, darkTrimMat);
      leg.position.set(lx, 0.225, 0);
      bnGroup.add(leg);
    }

    group.add(bnGroup);
  }

  const parasolColors = [0xe11d48, 0xf59e0b, 0x0ea5e9];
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

    for (const cx of [-0.95, 0.95]) {
      const chair = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.25, 0.22, 0.46, 8)), woodBenchMat);
      chair.position.set(cx, 0.23, 0);
      cGroup.add(chair);
    }

    group.add(cGroup);
  });

  // --- 10. Distant Perimeter Low-Poly Hills & Skyline Backdrop ---
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x162a27, roughness: 0.95, flatShading: true }),
  );
  const backdropWallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262e49, roughness: 0.88, flatShading: true }),
  );
  const backdropRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x181c30, roughness: 0.85, flatShading: true }),
  );

  // Rolling low-poly hills beyond city edges (kept clear of the race circuit domain)
  const hillSpots = [
    { x: -115, z: 135, r: 28, h: 14 },
    { x: -100, z: 172, r: 26, h: 13 },
    { x: 88, z: 208, r: 30, h: 14 },
    { x: 105, z: 140, r: 30, h: 13 },
    { x: -112, z: 65, r: 26, h: 12 },
    { x: 112, z: 65, r: 26, h: 12 },
  ];
  for (const hs of hillSpots) {
    const hill = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(hs.r, hs.h, 7)), hillMat);
    hill.position.set(hs.x, hs.h * 0.42, hs.z);
    hill.rotation.y = hs.x * 0.1;
    group.add(hill);
  }

  // Distant low-poly skyline silhouettes south of the race circuit (clear of track & fences)
  const skylineBoxes = [
    { x: -75, z: 200, w: 14, d: 10, h: 14 },
    { x: -34, z: 202, w: 16, d: 11, h: 16 },
    { x: 34, z: 202, w: 16, d: 11, h: 15 },
    { x: 75, z: 200, w: 14, d: 10, h: 13 },
    { x: -94, z: 64, w: 12, d: 16, h: 13 },
    { x: -94, z: 96, w: 12, d: 16, h: 15 },
    { x: 94, z: 64, w: 12, d: 16, h: 14 },
    { x: 94, z: 96, w: 12, d: 16, h: 12 },
  ];
  for (const sb of skylineBoxes) {
    const sBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sb.w, sb.h, sb.d)), backdropWallMat);
    sBody.position.set(sb.x, sb.h * 0.5, sb.z);
    group.add(sBody);
    const sCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(sb.w * 0.65, 3.2, 4)), backdropRoofMat);
    sCap.rotation.y = Math.PI / 4;
    sCap.position.set(sb.x, sb.h + 1.6, sb.z);
    group.add(sCap);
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
    update(elapsed: number) {
      fCandyCrown.rotation.y = elapsed * 0.85;
      fCandyCrown.position.y = 3.85 + Math.sin(elapsed * 2.1) * 0.08;
      const pulse = 1 + Math.sin(elapsed * 4.2) * 0.05;
      fJet.scale.set(pulse, 1, pulse);
      showcaseCar.root.rotation.y = elapsed * 0.55;
      bayHalo.scale.setScalar(1 + Math.sin(elapsed * 3.0) * 0.04);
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
