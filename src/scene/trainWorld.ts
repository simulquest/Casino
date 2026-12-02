import * as THREE from 'three';
import {
  TRAIN_LOOP_LENGTH,
  TRAIN_STATIONS,
  TRAIN_WAYPOINTS,
  TrainState,
  sampleTrainTrack,
} from '../game/trainSystem';

export interface TrainWorldSystem {
  group: THREE.Group;
  sync: (train: TrainState, elapsed: number, dt: number) => void;
  dispose: () => void;
}

function createStationSignTexture(title: string, sub: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 128);

  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(title, 256, 54);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(sub, 256, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildTrainWorld(): TrainWorldSystem {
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

  // Materials
  const railSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 }));
  const tieWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 }));
  const snowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }));
  const crimsonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.15 }));
  const darkEmeraldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.5, metalness: 0.12 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.26, metalness: 0.86 }));
  const darkIronMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.4 }));
  const warmLampMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde047, emissiveIntensity: 1.35, roughness: 0.25 }),
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 1.8, roughness: 0.15 }),
  );
  const woodBenchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 }));
  const steamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95, transparent: true, opacity: 0.78 }),
  );

  // --- 1. Rails & Traverses le long de toute la boucle ---
  const gaugeHalf = 0.68;
  for (let i = 0; i < TRAIN_WAYPOINTS.length; i++) {
    const a = TRAIN_WAYPOINTS[i];
    const b = TRAIN_WAYPOINTS[(i + 1) % TRAIN_WAYPOINTS.length];
    const vx = b.x - a.x;
    const vz = b.z - a.z;
    const len = Math.hypot(vx, vz) || 1;
    const yaw = Math.atan2(vx, vz);
    const nx = -vz / len;
    const nz = vx / len;
    const midX = (a.x + b.x) * 0.5;
    const midZ = (a.z + b.z) * 0.5;

    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.06, len + 1.4)), railSteelMat);
      rail.position.set(midX + nx * gaugeHalf * side, 0.048, midZ + nz * gaugeHalf * side);
      rail.rotation.y = yaw;
      group.add(rail);
    }
  }

  // Traverses instanciées tous les 2.4m sur la boucle (648m -> ~270 traverses en 1 draw call)
  const tieCount = Math.floor(TRAIN_LOOP_LENGTH / 2.4);
  const tieGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.036, 0.24));
  const tieInst = new THREE.InstancedMesh(tieGeo, tieWoodMat, tieCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tieCount; i++) {
    const sample = sampleTrainTrack(i * 2.4);
    dummy.position.set(sample.x, 0.028, sample.z);
    dummy.rotation.set(0, sample.yaw, 0);
    dummy.updateMatrix();
    tieInst.setMatrixAt(i, dummy.matrix);
  }
  tieInst.instanceMatrix.needsUpdate = true;
  group.add(tieInst);

  // --- 2. 5 Gares de Noël ---
  for (const st of TRAIN_STATIONS) {
    const stGroup = new THREE.Group();
    stGroup.position.set(st.x, 0.08, st.z);
    stGroup.rotation.y = st.facingYaw;

    // Quai surélevé
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.22, 1.85)), woodBenchMat);
    deck.position.y = 0.11;
    deck.receiveShadow = true;
    stGroup.add(deck);

    // 4 piliers dorés
    for (const px of [-1.75, 1.75]) {
      for (const pz of [-0.65, 0.65]) {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 2.55, 8)), goldMat);
        post.position.set(px, 1.45, pz);
        stGroup.add(post);
      }
    }

    // Banc d'attente
    const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.36, 0.45)), darkEmeraldMat);
    bench.position.set(0, 0.4, -0.35);
    stGroup.add(bench);

    // Toit à deux pans + couche de neige
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.8, 1.15, 4)), crimsonMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.22, 1, 0.62);
    roof.position.y = 3.15;
    roof.castShadow = true;
    stGroup.add(roof);

    const roofSnow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.74, 0.92, 4)), snowMat);
    roofSnow.rotation.y = Math.PI / 4;
    roofSnow.scale.set(1.2, 1, 0.6);
    roofSnow.position.y = 3.35;
    stGroup.add(roofSnow);

    // Panneau lumineux de la gare
    const signTex = trackTex(createStationSignTexture('CANDY EXPRESS', st.shortName.toUpperCase()));
    const signMat = trackMat(
      new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35 }),
    );
    const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.2, 0.85)), signMat);
    signFace.position.set(0, 2.38, 0.72);
    stGroup.add(signFace);

    // Lanternes chaudes de quai
    for (const lx of [-1.75, 1.75]) {
      const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), warmLampMat);
      lantern.position.set(lx, 2.55, 0.75);
      stGroup.add(lantern);
    }

    // Couronne de Noël
    const wreath = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.08, 6, 12)), darkEmeraldMat);
    wreath.position.set(0, 3.05, 1.02);
    stGroup.add(wreath);

    group.add(stGroup);
  }

  // --- 3. Train Candy Express (Locomotive + 2 Wagons Panoramiques) ---
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 12));
  const locoWheels: THREE.Mesh[] = [];
  const wagonWheels: THREE.Mesh[] = [];

  const locoGroup = new THREE.Group();

  // Châssis locomotive
  const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.95, 0.42, 5.4)), darkIronMat);
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  locoGroup.add(chassis);

  // Chasse-neige doré avant (+Z)
  const cowcatcher = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.02, 1.1, 4)), goldMat);
  cowcatcher.rotation.x = Math.PI / 2;
  cowcatcher.rotation.y = Math.PI / 4;
  cowcatcher.scale.set(1.0, 0.65, 0.7);
  cowcatcher.position.set(0, 0.52, 2.95);
  locoGroup.add(cowcatcher);

  // Chaudière rouge Noël + bagues dorées
  const boiler = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 0.76, 3.1, 14)), crimsonMat);
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 1.44, 0.85);
  boiler.castShadow = true;
  locoGroup.add(boiler);

  for (const bz of [0.1, 1.0, 1.9]) {
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.77, 0.055, 6, 16)), goldMat);
    band.position.set(0, 1.44, bz);
    locoGroup.add(band);
  }

  // Cheminée & phare avant
  const funnel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.2, 0.9, 10)), goldMat);
  funnel.position.set(0, 2.38, 1.75);
  locoGroup.add(funnel);

  const headlamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 10)), headlightMat);
  headlamp.rotation.x = Math.PI / 2;
  headlamp.position.set(0, 1.9, 2.48);
  locoGroup.add(headlamp);

  // Cabine de conduite vert sapin + toit enneigé
  const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 1.75, 1.95)), darkEmeraldMat);
  cab.position.set(0, 1.64, -1.6);
  cab.castShadow = true;
  locoGroup.add(cab);

  const cabWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.98, 0.65, 1.15)), warmLampMat);
  cabWin.position.set(0, 1.95, -1.6);
  locoGroup.add(cabWin);

  const cabRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.14, 0.18, 2.25)), crimsonMat);
  cabRoof.position.set(0, 2.58, -1.6);
  locoGroup.add(cabRoof);

  const cabSnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.08, 0.14, 2.18)), snowMat);
  cabSnow.position.set(0, 2.72, -1.6);
  locoGroup.add(cabSnow);

  for (const wz of [-1.75, 0.0, 1.55]) {
    for (const side of [-1, 1]) {
      const w = new THREE.Mesh(wheelGeo, goldMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(side * 0.88, 0.4, wz);
      locoGroup.add(w);
      locoWheels.push(w);
    }
  }
  group.add(locoGroup);

  // 2 Wagons Passagers ouverts panoramiques
  const wagonGroups: THREE.Group[] = [];
  for (let wi = 0; wi < 2; wi++) {
    const wg = new THREE.Group();

    const wDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.36, 5.2)), darkIronMat);
    wDeck.position.y = 0.56;
    wDeck.castShadow = true;
    wg.add(wDeck);

    const floorPlank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 0.08, 5.0)), woodBenchMat);
    floorPlank.position.y = 0.78;
    wg.add(floorPlank);

    // Parois basses festives
    const sideWallL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.78, 5.0)), wi === 0 ? crimsonMat : darkEmeraldMat);
    sideWallL.position.set(-0.86, 1.15, 0);
    wg.add(sideWallL);
    const sideWallR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.78, 5.0)), wi === 0 ? crimsonMat : darkEmeraldMat);
    sideWallR.position.set(0.86, 1.15, 0);
    wg.add(sideWallR);

    const endWallF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.78, 0.14)), goldMat);
    endWallF.position.set(0, 1.15, 2.48);
    wg.add(endWallF);
    const endWallB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.78, 0.14)), goldMat);
    endWallB.position.set(0, 1.15, -2.48);
    wg.add(endWallB);

    // Banquettes passagers
    for (const bz of [-1.4, 1.4]) {
      const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.34, 0.55)), woodBenchMat);
      bench.position.set(0, 0.96, bz);
      wg.add(bench);
    }

    // 4 colonnettes + baldaquin enneigé ouvert avec belle hauteur sous plafond
    for (const px of [-0.84, 0.84]) {
      for (const pz of [-2.2, 2.2]) {
        const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.05, 7)), goldMat);
        pillar.position.set(px, 2.2, pz);
        wg.add(pillar);
      }
    }

    const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 0.14, 5.15)), crimsonMat);
    canopy.position.set(0, 3.22, 0);
    canopy.castShadow = true;
    wg.add(canopy);

    const canopySnow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.12, 5.08)), snowMat);
    canopySnow.position.set(0, 3.34, 0);
    wg.add(canopySnow);

    const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 8, 8)), warmLampMat);
    lantern.position.set(0, 3.06, 0);
    wg.add(lantern);

    for (const wz of [-1.6, 1.6]) {
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(wheelGeo, darkIronMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(side * 0.86, 0.4, wz);
        wg.add(w);
        wagonWheels.push(w);
      }
    }

    group.add(wg);
    wagonGroups.push(wg);
  }

  // Petits panaches de fumée animés sortant de la cheminée
  const steamGeo = trackGeo(new THREE.SphereGeometry(0.26, 7, 6));
  const steamPuffs: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(steamGeo, steamMat);
    locoGroup.add(puff);
    steamPuffs.push({ mesh: puff, phase: i / 6 });
  }

  return {
    group,
    sync(train: TrainState, elapsed: number, _dt: number) {
      locoGroup.position.set(train.locomotive.x, 0.04, train.locomotive.z);
      locoGroup.rotation.y = train.locomotive.yaw;

      for (let i = 0; i < 2; i++) {
        wagonGroups[i].position.set(train.wagons[i].x, 0.04, train.wagons[i].z);
        wagonGroups[i].rotation.y = train.wagons[i].yaw;
      }

      for (let i = 0; i < locoWheels.length; i++) {
        locoWheels[i].rotation.x = train.wheelPhase;
      }
      for (let i = 0; i < wagonWheels.length; i++) {
        wagonWheels[i].rotation.x = train.wheelPhase;
      }

      for (let i = 0; i < steamPuffs.length; i++) {
        const p = steamPuffs[i];
        const age = (elapsed * 0.72 + p.phase) % 1;
        p.mesh.position.set(
          Math.sin(age * 4 + i) * 0.14,
          2.85 + age * 2.4,
          1.75 - age * (0.4 + train.speed * 0.14),
        );
        const s = 0.55 + age * 1.35;
        p.mesh.scale.setScalar(s);
        p.mesh.visible = age < 0.94;
      }
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
