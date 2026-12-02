import * as THREE from 'three';
import {
  SKI_BASE_SPAWN,
  SKI_CONNECTOR_ZONE,
  SKI_RAMPS,
  SKI_SLALOM_GATES,
  SKI_SLOPE_BOUNDS,
  getSkiGroundY,
} from '../game/skiPhysics';

export interface SkiWorldSystem {
  group: THREE.Group;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function createSkiSignTex(title: string, sub: string, bg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#fefce8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(title, 256, 58);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(sub, 256, 108);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

  const snowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72, metalness: 0.04, flatShading: true }));
  const snowIceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.35, metalness: 0.12 }));
  const ridgeRockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88, flatShading: true }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.82 }));
  const crimsonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }));
  const blueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 }));
  const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.75 }));
  const pineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.78, flatShading: true }));
  const glowWarmMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 1.1, roughness: 0.25 }),
  );

  // --- 1. Terrain sculpté du Mont Bonbon épousant getSkiGroundY(x, z) ---
  const segX = 44;
  const segZ = 88;
  const minX = SKI_SLOPE_BOUNDS.minX - 10;
  const maxX = SKI_SLOPE_BOUNDS.maxX + 6;
  const minZ = SKI_SLOPE_BOUNDS.minZ - 12;
  const maxZ = SKI_SLOPE_BOUNDS.maxZ + 6;
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;

  const terrainGeo = trackGeo(new THREE.PlaneGeometry(spanX, spanZ, segX, segZ));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const lz = posAttr.getZ(i);
    const wx = (minX + maxX) * 0.5 + lx;
    const wz = (minZ + maxZ) * 0.5 + lz;

    let wy = getSkiGroundY(Math.max(SKI_SLOPE_BOUNDS.minX, Math.min(SKI_SLOPE_BOUNDS.maxX, wx)), Math.max(SKI_SLOPE_BOUNDS.minZ, Math.min(SKI_SLOPE_BOUNDS.maxZ, wz)));
    // Relève légèrement les crêtes latérales Ouest/Nord pour un effet vallée alpine
    if (wx < SKI_SLOPE_BOUNDS.minX) {
      wy += (SKI_SLOPE_BOUNDS.minX - wx) * 0.85;
    } else if (wx > SKI_SLOPE_BOUNDS.maxX && wz < 88) {
      wy += (wx - SKI_SLOPE_BOUNDS.maxX) * 0.65;
    }
    if (wz < SKI_SLOPE_BOUNDS.minZ) {
      wy += (SKI_SLOPE_BOUNDS.minZ - wz) * 0.5;
    }
    posAttr.setXYZ(i, wx, wy, wz);
  }
  terrainGeo.computeVertexNormals();

  const slopeMesh = new THREE.Mesh(terrainGeo, snowMat);
  slopeMesh.receiveShadow = true;
  group.add(slopeMesh);

  // Sous-bassement rocheux du massif
  const mountainUnder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanX - 2, 18, 46)), ridgeRockMat);
  mountainUnder.position.set((minX + maxX) * 0.5, 8.5, SKI_SLOPE_BOUNDS.minZ + 12);
  group.add(mountainUnder);

  // --- 2. Sentier neigeux reliant Candy City (x=-144.5) à la Station de Ski ---
  const connW = SKI_CONNECTOR_ZONE.maxX - SKI_CONNECTOR_ZONE.minX + 2;
  const connD = SKI_CONNECTOR_ZONE.maxZ - SKI_CONNECTOR_ZONE.minZ;
  const connMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(connW, 0.16, connD)), snowMat);
  connMesh.position.set((SKI_CONNECTOR_ZONE.minX + SKI_CONNECTOR_ZONE.maxX) * 0.5, 0.0, (SKI_CONNECTOR_ZONE.minZ + SKI_CONNECTOR_ZONE.maxZ) * 0.5);
  connMesh.receiveShadow = true;
  group.add(connMesh);

  // Arche d'accueil à l'entrée du sentier de ski (x = -148, z = 102)
  const archGroup = new THREE.Group();
  archGroup.position.set(-148, 0.08, 102);
  archGroup.rotation.y = Math.PI / 2;
  for (const sx of [-4.2, 4.2]) {
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 4.6, 8)), woodMat);
    col.position.set(sx, 2.3, 0);
    archGroup.add(col);
  }
  const archBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.4, 1.35, 0.55)), woodMat);
  archBeam.position.set(0, 4.6, 0);
  archGroup.add(archBeam);
  const archTex = trackTex(createSkiSignTex('MONT BONBON', 'PISTE DE SKI · FIGURES & BONBONS', '#0c4a6e'));
  const archSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: archTex, emissiveMap: archTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35 }),
  );
  const archFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, 1.15)), archSignMat);
  archFace.position.set(0, 4.6, 0.3);
  archGroup.add(archFace);
  const archFaceBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.2, 1.15)), archSignMat);
  archFaceBack.position.set(0, 4.6, -0.3);
  archFaceBack.rotation.y = Math.PI;
  archGroup.add(archFaceBack);
  group.add(archGroup);

  // Balises de piste latérales et traces damées bleu glacier pour contraster sur la neige
  const pisteLaneGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.05, 5.5));
  const pistePoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 1.85, 6));
  for (let pz = -26; pz <= 114; pz += 14) {
    const gy = getSkiGroundY(-202, pz);
    const nextGy = getSkiGroundY(-202, pz + 4);
    const tilt = Math.atan2(gy - nextGy, 4);
    for (const laneX of [-216, -188]) {
      const strip = new THREE.Mesh(pisteLaneGeo, snowIceMat);
      strip.position.set(laneX, gy + 0.03, pz);
      strip.rotation.x = tilt;
      group.add(strip);
    }
    for (const edgeX of [-228, -178]) {
      const ey = getSkiGroundY(edgeX, pz);
      const pole = new THREE.Mesh(pistePoleGeo, pz % 28 === 0 ? blueMat : crimsonMat);
      pole.position.set(edgeX, ey + 0.9, pz);
      group.add(pole);
    }
  }

  // --- 3. 3 Tremplins lumineux avec balises & drapeaux de décollage ---
  for (const r of SKI_RAMPS) {
    const lipY = getSkiGroundY(r.x, r.zEnd - 0.15);
    const baseY = getSkiGroundY(r.x, r.zStart + 0.5);
    // Bande glacée brillante sur la surface du tremplin
    const padLen = r.zEnd - r.zStart;
    const slopeTilt = Math.atan2(lipY - baseY, padLen);
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(r.halfW * 1.9, 0.12, padLen)), snowIceMat);
    pad.position.set(r.x, (baseY + lipY) * 0.5 + 0.06, (r.zStart + r.zEnd) * 0.5);
    pad.rotation.x = -slopeTilt;
    group.add(pad);

    // Ligne de décollage dorée au sommet du tremplin
    const lipBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(r.halfW * 1.95, 0.18, 0.45)), goldMat);
    lipBar.position.set(r.x, lipY + 0.04, r.zEnd - 0.22);
    group.add(lipBar);

    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 6)), crimsonMat);
      pole.position.set(r.x + side * (r.halfW + 0.35), lipY + 1.1, r.zEnd - 0.2);
      group.add(pole);
      const flag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.45, 0.08)), goldMat);
      flag.position.set(r.x + side * (r.halfW + 0.35 - side * 0.45), lipY + 2.0, r.zEnd - 0.2);
      group.add(flag);
    }
  }

  // --- 4. Portes de Slalom ---
  for (const g of SKI_SLALOM_GATES) {
    const gy = getSkiGroundY(g.x, g.z);
    const gateMat = g.color === 'red' ? crimsonMat : blueMat;
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6)), gateMat);
      pole.position.set(g.x + side * g.halfW, gy + 1.05, g.z);
      group.add(pole);
    }
    const banner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(g.halfW * 2, 0.38, 0.06)), gateMat);
    banner.position.set(g.x, gy + 1.92, g.z);
    group.add(banner);
  }

  // --- 5. Chalet du Mont Bonbon (Base Ski Lodge à -222, 134) ---
  const lodge = new THREE.Group();
  lodge.position.set(-222, getSkiGroundY(-222, 134), 134);
  const lodgeBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.5, 4.6, 8.2)), woodMat);
  lodgeBody.position.y = 2.3;
  lodgeBody.castShadow = true;
  lodge.add(lodgeBody);

  const lodgeRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8.5, 3.0, 4)), crimsonMat);
  lodgeRoof.rotation.y = Math.PI / 4;
  lodgeRoof.scale.set(1.22, 1, 0.9);
  lodgeRoof.position.y = 6.0;
  lodge.add(lodgeRoof);

  const lodgeSnow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8.4, 2.5, 4)), snowMat);
  lodgeSnow.rotation.y = Math.PI / 4;
  lodgeSnow.scale.set(1.2, 1, 0.88);
  lodgeSnow.position.y = 6.32;
  lodge.add(lodgeSnow);

  const lodgeWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 1.5, 0.25)), glowWarmMat);
  lodgeWin.position.set(0, 2.2, -4.12);
  lodge.add(lodgeWin);

  const lodgeTex = trackTex(createSkiSignTex('CHALET SKI', 'LOCATION & BONBONS', '#7c2d12'));
  const lodgeSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: lodgeTex, emissiveMap: lodgeTex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.35 }),
  );
  const lodgeSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.2, 1.4)), lodgeSignMat);
  lodgeSign.position.set(0, 3.85, -4.16);
  lodgeSign.rotation.y = Math.PI;
  lodge.add(lodgeSign);
  group.add(lodge);

  // --- 6. Sapins alpins enneigés ---
  const treeSpots: Array<[number, number, number]> = [
    [-230, -20, 1.2], [-230, 14, 1.1], [-230, 48, 1.25], [-230, 84, 1.15], [-230, 114, 1.1],
    [-172, 4, 1.1], [-172, 54, 1.2], [-186, -40, 1.15], [-216, -40, 1.25],
    [-156, 90, 1.0], [-164, 90, 1.05], [-156, 114, 1.0], [-164, 114, 1.05],
  ];
  for (const [tx, tz, sc] of treeSpots) {
    const ty = getSkiGroundY(tx, tz);
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.32, 1.4, 6)), woodMat);
    trunk.position.y = 0.7;
    tg.add(trunk);
    for (let tier = 0; tier < 3; tier++) {
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry((1.45 - tier * 0.32) * sc, 1.8, 7)), pineMat);
      cone.position.y = 1.65 + tier * 1.1;
      cone.castShadow = true;
      tg.add(cone);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry((1.22 - tier * 0.28) * sc, 1.1, 7)), snowMat);
      cap.position.y = 2.08 + tier * 1.1;
      tg.add(cap);
    }
    group.add(tg);
  }

  // --- 7. Télésiège animé le long du bord Est (x = -175.5, z = 125 -> -34) ---
  const liftX = -175.5;
  const liftZStart = 125;
  const liftZEnd = -34;
  const liftYStart = getSkiGroundY(liftX, liftZStart) + 4.4;
  const liftYEnd = getSkiGroundY(liftX, liftZEnd) + 4.4;

  for (const pz of [125, 75, 25, -34]) {
    const pyGround = getSkiGroundY(liftX, pz);
    const t = (liftZStart - pz) / (liftZStart - liftZEnd);
    const cableY = liftYStart + (liftYEnd - liftYStart) * t;
    const h = cableY - pyGround + 0.5;
    const pylon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.34, h, 8)), steelMat);
    pylon.position.set(liftX, pyGround + h * 0.5, pz);
    group.add(pylon);
    const crossArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.24, 0.28)), steelMat);
    crossArm.position.set(liftX, cableY, pz);
    group.add(crossArm);
  }

  // Câbles porteurs
  const cableLen = Math.hypot(liftZEnd - liftZStart, liftYEnd - liftYStart);
  const cablePitch = Math.atan2(liftYEnd - liftYStart, liftZStart - liftZEnd);
  for (const offset of [-1.25, 1.25]) {
    const cable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, cableLen, 6)), steelMat);
    cable.rotation.x = Math.PI / 2 - cablePitch;
    cable.position.set(liftX + offset, (liftYStart + liftYEnd) * 0.5, (liftZStart + liftZEnd) * 0.5);
    group.add(cable);
  }

  // Halo embarquement bas & haut du télésiège
  const liftPadGeo = trackGeo(new THREE.RingGeometry(1.7, 2.35, 24));
  const liftPadBase = new THREE.Mesh(liftPadGeo, glowWarmMat);
  liftPadBase.rotation.x = -Math.PI / 2;
  liftPadBase.position.set(SKI_BASE_SPAWN.x - 7.5, getSkiGroundY(liftX, 120) + 0.06, 120);
  group.add(liftPadBase);

  const liftPadTop = new THREE.Mesh(liftPadGeo, glowWarmMat);
  liftPadTop.rotation.x = -Math.PI / 2;
  liftPadTop.position.set(liftX, getSkiGroundY(liftX, -30) + 0.06, -30);
  group.add(liftPadTop);

  // Sièges animés
  const chairs: Array<{ mesh: THREE.Group; phase: number; ascending: boolean }> = [];
  for (let i = 0; i < 8; i++) {
    const ascending = i % 2 === 0;
    const chair = new THREE.Group();
    const hanger = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.75, 6)), steelMat);
    hanger.position.y = -0.88;
    chair.add(hanger);
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.16, 0.6)), crimsonMat);
    seat.position.y = -1.75;
    chair.add(seat);
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.65, 0.12)), goldMat);
    back.position.set(0, -1.42, ascending ? 0.26 : -0.26);
    chair.add(back);
    group.add(chair);
    chairs.push({ mesh: chair, phase: (i / 8) % 1, ascending });
  }

  return {
    group,
    update(elapsed: number) {
      for (let i = 0; i < chairs.length; i++) {
        const ch = chairs[i];
        const rawT = (elapsed * 0.045 + ch.phase) % 1;
        const t = ch.ascending ? rawT : 1 - rawT;
        const cz = liftZStart + (liftZEnd - liftZStart) * t;
        const cy = liftYStart + (liftYEnd - liftYStart) * t;
        const cx = liftX + (ch.ascending ? -1.25 : 1.25);
        ch.mesh.position.set(cx, cy, cz);
      }
      liftPadBase.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.05);
      liftPadTop.scale.setScalar(1 + Math.sin(elapsed * 3 + 1.5) * 0.05);
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
