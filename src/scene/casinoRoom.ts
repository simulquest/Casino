import * as THREE from 'three';
import { CORRIDOR_HEIGHT, PILLAR_POSITIONS, WALL_HEIGHT } from '../game/config';
import { CasinoTextureSet } from './textures';

export interface CasinoRoomHandles {
  group: THREE.Group;
  chandeliers: THREE.Group[];
  disposables: Array<{ dispose: () => void }>;
}

export function buildCasinoRoom(textures: CasinoTextureSet): CasinoRoomHandles {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const chandeliers: THREE.Group[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  // --- Shared PBR Materials ---
  const carpetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.carpetColor,
      bumpMap: textures.carpetBump,
      bumpScale: 0.02,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.woodColor,
      roughnessMap: textures.woodRoughness,
      roughness: 0.42,
      metalness: 0.08,
    }),
  );

  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.wallColor,
      roughness: 0.72,
      metalness: 0.06,
    }),
  );

  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.ceilingColor,
      roughness: 0.65,
      metalness: 0.15,
    }),
  );

  const goldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4c44e,
      metalness: 0.92,
      roughness: 0.2,
      clearcoat: 0.35,
    }),
  );

  const velvetCurtainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b0b22,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );

  const royalBlueVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2959,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  const emeraldVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  const amethystVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4c1d95,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );

  const crystalGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d1,
      emissive: 0xffb74d,
      emissiveIntensity: 1.55,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );

  // Framed wall segment (local +Z faces inward)
  const addWallSegment = (
    cx: number,
    cz: number,
    length: number,
    rotY: number,
    height = WALL_HEIGHT,
  ) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(cx, 0, cz);
    wGroup.rotation.y = rotY;

    const wainscotH = 1.65;
    const upperH = Math.max(0.5, height - wainscotH);
    const span = length + 0.44;

    const upper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, upperH, 0.38)), wallMat);
    upper.position.set(0, wainscotH + upperH / 2, -0.19);
    upper.receiveShadow = true;
    wGroup.add(upper);

    const lower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, wainscotH, 0.46)), woodMat);
    lower.position.set(0, wainscotH / 2, -0.17);
    lower.receiveShadow = true;
    wGroup.add(lower);

    const dado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.14, 0.52)), goldMat);
    dado.position.set(0, wainscotH + 0.04, -0.15);
    wGroup.add(dado);

    const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.26, 0.58)), goldMat);
    crown.position.set(0, height - 0.13, -0.13);
    wGroup.add(crown);

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(span, 0.18, 0.52)), goldMat);
    base.position.set(0, 0.09, -0.16);
    wGroup.add(base);

    group.add(wGroup);
  };

  // Golden doorway archway spanning 8.0m wide
  const addDoorwayArch = (cx: number, cz: number, rotY: number) => {
    const dGroup = new THREE.Group();
    dGroup.position.set(cx, 0, cz);
    dGroup.rotation.y = rotY;

    const doorH = 5.25;
    const lintelH = WALL_HEIGHT - doorH;
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, lintelH, 8.4)), wallMat);
    lintel.position.set(0, doorH + lintelH / 2, 0);
    dGroup.add(lintel);

    const headerTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.28, 8.55)), goldMat);
    headerTrim.position.set(0, doorH + 0.1, 0);
    dGroup.add(headerTrim);

    for (const side of [-4.05, 4.05]) {
      const jamb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, doorH, 0.42)), goldMat);
      jamb.position.set(0, doorH / 2, side);
      dGroup.add(jamb);
    }

    const threshold = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.8, 0.02, 7.8)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xd99b26,
          roughness: 0.4,
          metalness: 0.7,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      ),
    );
    threshold.position.set(0, 0.015, 0);
    dGroup.add(threshold);

    group.add(dGroup);
  };

  // --- 1. Floors for All 10 Salons + 9 Grand Corridors ---
  const addFloorZone = (cx: number, cz: number, w: number, d: number, y = 0) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d, 1, 1)), carpetMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, y, cz);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  // 10 Salons
  addFloorZone(0, 0, 24, 22); // 1. Salon Central
  addFloorZone(-32, 0, 16, 22); // 2. Salon Royal · Ouest
  addFloorZone(-32, -28, 20, 14); // 3. Salon Saphir · Nord-Ouest
  addFloorZone(-32, 28, 20, 14); // 4. Salon Rubis · Sud-Ouest
  addFloorZone(32, 0, 16, 22); // 5. Salon Diamant · Est
  addFloorZone(32, -28, 20, 14); // 6. Salon Topaze · Nord-Est
  addFloorZone(32, 28, 20, 14); // 7. Salon Améthyste · Sud-Est
  addFloorZone(0, -30, 28, 14); // 8. Salon Impérial · Nord
  addFloorZone(0, -53, 24, 12); // 9. Salon d'Or · Sanctuaire
  addFloorZone(0, 30, 28, 14); // 10. Salon Émeraude · Sud

  // 9 Grand Corridors (8m wide x 10-12m long)
  addFloorZone(-18, 0, 12.4, 8); // Couloir Ouest
  addFloorZone(18, 0, 12.4, 8); // Couloir Est
  addFloorZone(0, -17, 8, 12.4); // Couloir Nord
  addFloorZone(0, -42, 8, 10.4); // Couloir du Trésor
  addFloorZone(0, 17, 8, 12.4); // Couloir Sud
  addFloorZone(-32, -16, 8, 10.4); // Couloir Nord-Ouest
  addFloorZone(-32, 16, 8, 10.4); // Couloir Sud-Ouest
  addFloorZone(32, -16, 8, 10.4); // Couloir Nord-Est
  addFloorZone(32, 16, 8, 10.4); // Couloir Sud-Est

  // Plush Velvet Runners along all 9 Corridors
  const runnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.85,
      metalness: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const addCorridorRunner = (cx: number, cz: number, w: number, d: number) => {
    const runner = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), runnerMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(cx, 0.018, cz);
    runner.receiveShadow = true;
    group.add(runner);
  };
  addCorridorRunner(-18, 0, 12.8, 3.4);
  addCorridorRunner(18, 0, 12.8, 3.4);
  addCorridorRunner(0, -17, 3.4, 12.8);
  addCorridorRunner(0, -42, 3.4, 10.8);
  addCorridorRunner(0, 17, 3.4, 12.8);
  addCorridorRunner(-32, -16, 3.4, 10.8);
  addCorridorRunner(-32, 16, 3.4, 10.8);
  addCorridorRunner(32, -16, 3.4, 10.8);
  addCorridorRunner(32, 16, 3.4, 10.8);
  // Grand south exit carpet through Salon Émeraude toward Candy City
  addCorridorRunner(0, 30, 3.4, 14.0);

  // Central Spawn Medallion
  const medallionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.medallionColor,
      transparent: true,
      roughness: 0.55,
      metalness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const medallion = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.35, 48)), medallionMat);
  medallion.rotation.x = -Math.PI / 2;
  medallion.position.set(0, 0.02, 1.2);
  medallion.receiveShadow = true;
  group.add(medallion);

  // --- 2. Perimeter & Dividing Walls (every doorway is 8m wide) ---
  // Salon Central (x [-12,12], z [-11,11])
  addWallSegment(-12, -7.5, 7.0, Math.PI / 2);
  addWallSegment(-12, 7.5, 7.0, Math.PI / 2);
  addWallSegment(12, -7.5, 7.0, -Math.PI / 2);
  addWallSegment(12, 7.5, 7.0, -Math.PI / 2);
  addWallSegment(-8.0, -11, 8.0, 0);
  addWallSegment(8.0, -11, 8.0, 0);
  addWallSegment(-8.0, 11, 8.0, Math.PI);
  addWallSegment(8.0, 11, 8.0, Math.PI);

  // West Wing · Salon Royal (x [-40,-24], z [-11,11]; east door z [-4,4], N/S doors x [-36,-28])
  addWallSegment(-40, 0, 22, Math.PI / 2);
  addWallSegment(-24, -7.5, 7.0, -Math.PI / 2);
  addWallSegment(-24, 7.5, 7.0, -Math.PI / 2);
  addWallSegment(-38, -11, 4.0, 0);
  addWallSegment(-26, -11, 4.0, 0);
  addWallSegment(-38, 11, 4.0, Math.PI);
  addWallSegment(-26, 11, 4.0, Math.PI);

  // East Wing · Salon Diamant (x [24,40], z [-11,11]; west door z [-4,4], N/S doors x [28,36],
  // east door z [-4,4] vers la Galerie Montante de l'étage Mezzanine)
  addWallSegment(40, -7.5, 7.0, -Math.PI / 2);
  addWallSegment(40, 7.5, 7.0, -Math.PI / 2);
  addDoorwayArch(40, 0, -Math.PI / 2);
  addWallSegment(24, -7.5, 7.0, Math.PI / 2);
  addWallSegment(24, 7.5, 7.0, Math.PI / 2);
  addWallSegment(26, -11, 4.0, 0);
  addWallSegment(38, -11, 4.0, 0);
  addWallSegment(26, 11, 4.0, Math.PI);
  addWallSegment(38, 11, 4.0, Math.PI);

  // Salon Saphir · NW (x [-42,-22], z [-35,-21]; south door x [-36,-28])
  addWallSegment(-32, -35, 20, 0);
  addWallSegment(-42, -28, 14, Math.PI / 2);
  addWallSegment(-22, -28, 14, -Math.PI / 2);
  addWallSegment(-39, -21, 6.0, Math.PI);
  addWallSegment(-25, -21, 6.0, Math.PI);

  // Salon Rubis · SW (x [-42,-22], z [21,35]; north door x [-36,-28])
  addWallSegment(-32, 35, 20, Math.PI);
  addWallSegment(-42, 28, 14, Math.PI / 2);
  addWallSegment(-22, 28, 14, -Math.PI / 2);
  addWallSegment(-39, 21, 6.0, 0);
  addWallSegment(-25, 21, 6.0, 0);

  // Salon Topaze · NE (x [22,42], z [-35,-21]; south door x [28,36])
  addWallSegment(32, -35, 20, 0);
  addWallSegment(22, -28, 14, Math.PI / 2);
  addWallSegment(42, -28, 14, -Math.PI / 2);
  addWallSegment(25, -21, 6.0, Math.PI);
  addWallSegment(39, -21, 6.0, Math.PI);

  // Salon Améthyste · SE (x [22,42], z [21,35]; north door x [28,36])
  addWallSegment(32, 35, 20, Math.PI);
  addWallSegment(22, 28, 14, Math.PI / 2);
  addWallSegment(42, 28, 14, -Math.PI / 2);
  addWallSegment(25, 21, 6.0, 0);
  addWallSegment(39, 21, 6.0, 0);

  // Salon Impérial · Nord (x [-14,14], z [-37,-23]; N/S doors x [-4,4])
  addWallSegment(-14, -30, 14, Math.PI / 2);
  addWallSegment(14, -30, 14, -Math.PI / 2);
  addWallSegment(-9, -23, 10, Math.PI);
  addWallSegment(9, -23, 10, Math.PI);
  addWallSegment(-9, -37, 10, 0);
  addWallSegment(9, -37, 10, 0);

  // Salon d'Or · Sanctuaire (x [-12,12], z [-59,-47]; south door x [-4,4])
  addWallSegment(0, -59, 24, 0);
  addWallSegment(-12, -53, 12, Math.PI / 2);
  addWallSegment(12, -53, 12, -Math.PI / 2);
  addWallSegment(-8, -47, 8, Math.PI);
  addWallSegment(8, -47, 8, Math.PI);

  // Salon Émeraude · Sud (x [-14,14], z [23,37]; north & south exit doors x [-4,4])
  addWallSegment(-9, 37, 10, Math.PI);
  addWallSegment(9, 37, 10, Math.PI);
  addWallSegment(-14, 30, 14, Math.PI / 2);
  addWallSegment(14, 30, 14, -Math.PI / 2);
  addWallSegment(-9, 23, 10, 0);
  addWallSegment(9, 23, 10, 0);

  // 9 Grand Corridor Side Walls (8m wide x 6.0m tall)
  addWallSegment(-18, -4.0, 12.2, 0, CORRIDOR_HEIGHT);
  addWallSegment(-18, 4.0, 12.2, Math.PI, CORRIDOR_HEIGHT);
  addWallSegment(18, -4.0, 12.2, 0, CORRIDOR_HEIGHT);
  addWallSegment(18, 4.0, 12.2, Math.PI, CORRIDOR_HEIGHT);
  addWallSegment(-4.0, -17, 12.2, Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(4.0, -17, 12.2, -Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(-4.0, -42, 10.2, Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(4.0, -42, 10.2, -Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(-4.0, 17, 12.2, Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(4.0, 17, 12.2, -Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(-36.0, -16, 10.2, Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(-28.0, -16, 10.2, -Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(-36.0, 16, 10.2, Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(-28.0, 16, 10.2, -Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(28.0, -16, 10.2, Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(36.0, -16, 10.2, -Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(28.0, 16, 10.2, Math.PI / 2, CORRIDOR_HEIGHT);
  addWallSegment(36.0, 16, 10.2, -Math.PI / 2, CORRIDOR_HEIGHT);

  // Golden Archways at all 18 corridor thresholds
  addDoorwayArch(-12, 0, 0);
  addDoorwayArch(-24, 0, 0);
  addDoorwayArch(12, 0, 0);
  addDoorwayArch(24, 0, 0);
  addDoorwayArch(0, -11, Math.PI / 2);
  addDoorwayArch(0, -23, Math.PI / 2);
  addDoorwayArch(0, -37, Math.PI / 2);
  addDoorwayArch(0, -47, Math.PI / 2);
  addDoorwayArch(0, 11, Math.PI / 2);
  addDoorwayArch(0, 23, Math.PI / 2);
  addDoorwayArch(-32, -11, Math.PI / 2);
  addDoorwayArch(-32, -21, Math.PI / 2);
  addDoorwayArch(-32, 11, Math.PI / 2);
  addDoorwayArch(-32, 21, Math.PI / 2);
  addDoorwayArch(32, -11, Math.PI / 2);
  addDoorwayArch(32, -21, Math.PI / 2);
  addDoorwayArch(32, 11, Math.PI / 2);
  addDoorwayArch(32, 21, Math.PI / 2);
  addDoorwayArch(0, 37, Math.PI / 2);

  // --- 3. Ceilings & Coffer Studs ---
  const addCeilingZone = (cx: number, cz: number, w: number, d: number, y = WALL_HEIGHT) => {
    const ceil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d, 1, 1)), ceilingMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(cx, y, cz);
    group.add(ceil);
  };
  addCeilingZone(0, 0, 24, 22, WALL_HEIGHT);
  addCeilingZone(-32, 0, 16, 22, WALL_HEIGHT);
  addCeilingZone(-32, -28, 20, 14, WALL_HEIGHT);
  addCeilingZone(-32, 28, 20, 14, WALL_HEIGHT);
  addCeilingZone(32, 0, 16, 22, WALL_HEIGHT);
  addCeilingZone(32, -28, 20, 14, WALL_HEIGHT);
  addCeilingZone(32, 28, 20, 14, WALL_HEIGHT);
  addCeilingZone(0, -30, 28, 14, WALL_HEIGHT);
  addCeilingZone(0, -53, 24, 12, WALL_HEIGHT);
  addCeilingZone(0, 30, 28, 14, WALL_HEIGHT);

  addCeilingZone(-18, 0, 12.4, 8.2, CORRIDOR_HEIGHT);
  addCeilingZone(18, 0, 12.4, 8.2, CORRIDOR_HEIGHT);
  addCeilingZone(0, -17, 8.2, 12.4, CORRIDOR_HEIGHT);
  addCeilingZone(0, -42, 8.2, 10.4, CORRIDOR_HEIGHT);
  addCeilingZone(0, 17, 8.2, 12.4, CORRIDOR_HEIGHT);
  addCeilingZone(-32, -16, 8.2, 10.4, CORRIDOR_HEIGHT);
  addCeilingZone(-32, 16, 8.2, 10.4, CORRIDOR_HEIGHT);
  addCeilingZone(32, -16, 8.2, 10.4, CORRIDOR_HEIGHT);
  addCeilingZone(32, 16, 8.2, 10.4, CORRIDOR_HEIGHT);

  const studGeo = trackGeo(new THREE.OctahedronGeometry(0.14, 0));
  const studCoords: Array<[number, number]> = [];
  for (let ix = -9; ix <= 9; ix += 4.5) {
    for (let iz = -8; iz <= 8; iz += 4) studCoords.push([ix, iz]);
  }
  for (const wx of [-36, -32, -28, 28, 32, 36]) {
    for (let iz = -8; iz <= 8; iz += 4) studCoords.push([wx, iz]);
    for (const cz of [-31, -25, 25, 31]) studCoords.push([wx, cz]);
  }
  for (let ix = -10; ix <= 10; ix += 5) {
    studCoords.push([ix, -27], [ix, -33], [ix, -50], [ix, -56], [ix, 27], [ix, 33]);
  }
  const studs = new THREE.InstancedMesh(studGeo, goldMat, studCoords.length);
  const dummy = new THREE.Object3D();
  studCoords.forEach(([sx, sz], idx) => {
    dummy.position.set(sx, WALL_HEIGHT - 0.06, sz);
    dummy.scale.set(1, 0.45, 1);
    dummy.updateMatrix();
    studs.setMatrixAt(idx, dummy.matrix);
  });
  studs.instanceMatrix.needsUpdate = true;
  studs.computeBoundingSphere();
  group.add(studs);

  // --- 4. Architectural Columns ---
  const plinthGeo = trackGeo(new THREE.BoxGeometry(1.2, 0.45, 1.2));
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.45, 0.08, 10, 24));
  const shaftGeo = trackGeo(new THREE.CylinderGeometry(0.39, 0.44, WALL_HEIGHT - 0.9, 16));
  const capGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.4, 1.18));

  for (const p of PILLAR_POSITIONS) {
    const col = new THREE.Group();
    col.position.set(p.x, 0, p.z);

    const plinth = new THREE.Mesh(plinthGeo, woodMat);
    plinth.position.y = 0.225;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    col.add(plinth);

    const lowerCollar = new THREE.Mesh(collarGeo, goldMat);
    lowerCollar.rotation.x = Math.PI / 2;
    lowerCollar.position.y = 0.48;
    col.add(lowerCollar);

    const shaft = new THREE.Mesh(shaftGeo, woodMat);
    shaft.position.y = WALL_HEIGHT / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    col.add(shaft);

    const upperCollar = new THREE.Mesh(collarGeo, goldMat);
    upperCollar.rotation.x = Math.PI / 2;
    upperCollar.position.y = WALL_HEIGHT - 0.48;
    col.add(upperCollar);

    const cap = new THREE.Mesh(capGeo, goldMat);
    cap.position.y = WALL_HEIGHT - 0.22;
    col.add(cap);

    group.add(col);
  }

  // --- 5. Corridor Decorations: Velvet Stanchions & Glowing Candy Urns ---
  const postPoleGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.92, 10));
  const postBaseGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 12));
  const postOrbGeo = trackGeo(new THREE.SphereGeometry(0.09, 10, 10));
  const ropeGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.55, 8));
  const urnPedGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 0.72, 12));
  const urnCrystalGeo = trackGeo(new THREE.OctahedronGeometry(0.28, 0));

  const addCorridorStanchionPair = (cx: number, cz: number, alongZ: boolean) => {
    const sGroup = new THREE.Group();
    sGroup.position.set(cx, 0, cz);
    if (alongZ) sGroup.rotation.y = Math.PI / 2;

    for (const dx of [-1.28, 1.28]) {
      const base = new THREE.Mesh(postBaseGeo, goldMat);
      base.position.set(dx, 0.04, 0);
      sGroup.add(base);
      const pole = new THREE.Mesh(postPoleGeo, goldMat);
      pole.position.set(dx, 0.48, 0);
      sGroup.add(pole);
      const orb = new THREE.Mesh(postOrbGeo, crystalGlowMat);
      orb.position.set(dx, 0.98, 0);
      sGroup.add(orb);
    }
    const rope = new THREE.Mesh(ropeGeo, velvetCurtainMat);
    rope.rotation.z = Math.PI / 2;
    rope.position.set(0, 0.76, 0);
    sGroup.add(rope);
    group.add(sGroup);
  };

  for (const cx of [-18, 18]) {
    addCorridorStanchionPair(cx, -3.5, false);
    addCorridorStanchionPair(cx, 3.5, false);
  }
  for (const cz of [-17, -42, 17]) {
    addCorridorStanchionPair(-3.5, cz, true);
    addCorridorStanchionPair(3.5, cz, true);
  }
  for (const cx of [-32, 32]) {
    for (const cz of [-16, 16]) {
      addCorridorStanchionPair(cx - 3.5, cz, true);
      addCorridorStanchionPair(cx + 3.5, cz, true);
    }
  }

  // Glowing Candy Urn Pedestals flanking doorway arches
  const urnSpots = [
    [-11.1, -4.6], [-11.1, 4.6], [11.1, -4.6], [11.1, 4.6],
    [-4.6, -10.1], [4.6, -10.1], [-4.6, 10.1], [4.6, 10.1],
    [-24.9, -4.6], [-24.9, 4.6], [24.9, -4.6], [24.9, 4.6],
    [-4.6, -47.9], [4.6, -47.9],
  ];
  for (const [ux, uz] of urnSpots) {
    const uGroup = new THREE.Group();
    uGroup.position.set(ux, 0, uz);
    const ped = new THREE.Mesh(urnPedGeo, woodMat);
    ped.position.y = 0.36;
    uGroup.add(ped);
    const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 12)), goldMat);
    rim.position.y = 0.76;
    uGroup.add(rim);
    const gem = new THREE.Mesh(urnCrystalGeo, crystalGlowMat);
    gem.position.y = 1.15;
    uGroup.add(gem);
    group.add(uGroup);
  }

  // --- 6. Framed Wall Paintings Across All 10 Salons & 9 Corridors ---
  const frameOuterGeo = trackGeo(new THREE.BoxGeometry(2.0, 2.45, 0.14));
  const artPlaneGeo = trackGeo(new THREE.PlaneGeometry(1.6, 2.04));
  const sconceBarGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 10));

  const paintingPlacements = [
    // Central Hall
    { x: -7.8, y: 3.6, z: -10.88, rotY: 0, variant: 0 },
    { x: 7.8, y: 3.6, z: -10.88, rotY: 0, variant: 1 },
    { x: -7.8, y: 3.6, z: 10.88, rotY: Math.PI, variant: 2 },
    { x: 7.8, y: 3.6, z: 10.88, rotY: Math.PI, variant: 3 },
    // Corridors
    { x: -18.0, y: 3.2, z: -3.88, rotY: 0, variant: 1 },
    { x: -18.0, y: 3.2, z: 3.88, rotY: Math.PI, variant: 2 },
    { x: 18.0, y: 3.2, z: -3.88, rotY: 0, variant: 3 },
    { x: 18.0, y: 3.2, z: 3.88, rotY: Math.PI, variant: 0 },
    { x: -3.88, y: 3.2, z: -17.0, rotY: Math.PI / 2, variant: 0 },
    { x: 3.88, y: 3.2, z: -17.0, rotY: -Math.PI / 2, variant: 2 },
    { x: -3.88, y: 3.2, z: -42.0, rotY: Math.PI / 2, variant: 1 },
    { x: 3.88, y: 3.2, z: -42.0, rotY: -Math.PI / 2, variant: 3 },
    { x: -3.88, y: 3.2, z: 17.0, rotY: Math.PI / 2, variant: 3 },
    { x: 3.88, y: 3.2, z: 17.0, rotY: -Math.PI / 2, variant: 1 },
    { x: -35.88, y: 3.2, z: -16.0, rotY: Math.PI / 2, variant: 2 },
    { x: -28.12, y: 3.2, z: -16.0, rotY: -Math.PI / 2, variant: 0 },
    { x: 28.12, y: 3.2, z: -16.0, rotY: Math.PI / 2, variant: 3 },
    { x: 35.88, y: 3.2, z: -16.0, rotY: -Math.PI / 2, variant: 1 },
    // Royal West & Diamond East
    { x: -39.88, y: 3.6, z: -5.5, rotY: Math.PI / 2, variant: 0 },
    { x: -39.88, y: 3.6, z: 5.5, rotY: Math.PI / 2, variant: 1 },
    { x: 39.88, y: 3.6, z: -5.5, rotY: -Math.PI / 2, variant: 2 },
    { x: 39.88, y: 3.6, z: 5.5, rotY: -Math.PI / 2, variant: 3 },
    // Corner Salons (Saphir, Rubis, Topaze, Améthyste)
    { x: -32.0, y: 3.6, z: -34.88, rotY: 0, variant: 0 },
    { x: -32.0, y: 3.6, z: 34.88, rotY: Math.PI, variant: 2 },
    { x: 32.0, y: 3.6, z: -34.88, rotY: 0, variant: 3 },
    { x: 32.0, y: 3.6, z: 34.88, rotY: Math.PI, variant: 1 },
    // North Imperial, Sanctuary & South Emerald
    { x: -13.88, y: 3.6, z: -30.0, rotY: Math.PI / 2, variant: 2 },
    { x: 13.88, y: 3.6, z: -30.0, rotY: -Math.PI / 2, variant: 0 },
    { x: -6.5, y: 3.6, z: -58.88, rotY: 0, variant: 1 },
    { x: 6.5, y: 3.6, z: -58.88, rotY: 0, variant: 3 },
    { x: -13.88, y: 3.6, z: 30.0, rotY: Math.PI / 2, variant: 1 },
    { x: 13.88, y: 3.6, z: 30.0, rotY: -Math.PI / 2, variant: 3 },
  ];

  for (const pp of paintingPlacements) {
    const pGroup = new THREE.Group();
    pGroup.position.set(pp.x, pp.y, pp.z);
    pGroup.rotation.y = pp.rotY;

    const frame = new THREE.Mesh(frameOuterGeo, goldMat);
    frame.castShadow = true;
    pGroup.add(frame);

    const artMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: textures.paintings[pp.variant % textures.paintings.length],
        roughness: 0.45,
        metalness: 0.05,
      }),
    );
    const art = new THREE.Mesh(artPlaneGeo, artMat);
    art.position.z = 0.08;
    pGroup.add(art);

    const sconce = new THREE.Mesh(sconceBarGeo, crystalGlowMat);
    sconce.rotation.z = Math.PI / 2;
    sconce.position.set(0, 1.38, 0.22);
    pGroup.add(sconce);

    group.add(pGroup);
  }

  // --- 7. Velvet Draped Curtains ---
  const curtainFoldGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, WALL_HEIGHT - 0.5, 10));
  const curtainTieGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.05, 8, 16));
  const curtainSpots = [
    { x: -11.68, z: -5.5, rotY: Math.PI / 2 },
    { x: -11.68, z: 5.5, rotY: Math.PI / 2 },
    { x: 11.68, z: -5.5, rotY: -Math.PI / 2 },
    { x: 11.68, z: 5.5, rotY: -Math.PI / 2 },
    { x: -39.68, z: -2.6, rotY: Math.PI / 2 },
    { x: -39.68, z: 2.6, rotY: Math.PI / 2 },
    { x: 39.68, z: -2.6, rotY: -Math.PI / 2 },
    { x: 39.68, z: 2.6, rotY: -Math.PI / 2 },
    { x: -3.6, z: -58.68, rotY: 0 },
    { x: 3.6, z: -58.68, rotY: 0 },
    { x: -4.65, z: 36.68, rotY: Math.PI },
    { x: 4.65, z: 36.68, rotY: Math.PI },
  ];

  for (const cs of curtainSpots) {
    const cGroup = new THREE.Group();
    cGroup.position.set(cs.x, 0, cs.z);
    cGroup.rotation.y = cs.rotY;

    for (let f = -1; f <= 1; f++) {
      const fold = new THREE.Mesh(curtainFoldGeo, velvetCurtainMat);
      fold.position.set(f * 0.24, (WALL_HEIGHT - 0.5) / 2, 0);
      cGroup.add(fold);
    }
    const tie = new THREE.Mesh(curtainTieGeo, goldMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(0, 2.1, 0.05);
    cGroup.add(tie);

    group.add(cGroup);
  }

  // --- 8. Salon Centerpieces & Lounge Furniture ---
  const buildCandyBar = (x: number, z: number, rotY: number, jarColors: number[], barWidth = 4.2) => {
    const bar = new THREE.Group();
    bar.position.set(x, 0, z);
    bar.rotation.y = rotY;

    const barBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(barWidth, 1.15, 1.3)), woodMat);
    barBody.position.y = 0.575;
    barBody.castShadow = true;
    bar.add(barBody);

    const barTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(barWidth + 0.24, 0.14, 1.5)), goldMat);
    barTop.position.y = 1.22;
    bar.add(barTop);

    const jarGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.18, 0.48, 12));
    const jarLidGeo = trackGeo(new THREE.SphereGeometry(0.16, 10, 8));
    const glassJarMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.1,
        metalness: 0.05,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );

    jarColors.forEach((hex, idx) => {
      const span = barWidth - 1.1;
      const jx = -span / 2 + (idx * span) / Math.max(1, jarColors.length - 1);
      const candyCore = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.15, 10, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.3, roughness: 0.3 })),
      );
      candyCore.position.set(jx, 1.5, 0);
      bar.add(candyCore);

      const glass = new THREE.Mesh(jarGeo, glassJarMat);
      glass.position.set(jx, 1.54, 0);
      bar.add(glass);

      const lid = new THREE.Mesh(jarLidGeo, goldMat);
      lid.position.set(jx, 1.8, 0);
      lid.scale.y = 0.55;
      bar.add(lid);
    });
    group.add(bar);
  };

  // Salon Impérial · Nord dual VIP bars (flanking the Treasury corridor entrance)
  buildCandyBar(-8.6, -35.6, 0, [0xff4d79, 0x38d9a9, 0xffb830], 4.1);
  buildCandyBar(8.6, -35.6, 0, [0xb185ff, 0xfacc15, 0xfb7185], 4.1);
  // Salon Émeraude · Sud Dual Bars (flanking the Candy City exit)
  buildCandyBar(-8.2, 35.4, Math.PI, [0x22c55e, 0xfde047, 0x34d399], 3.8);
  buildCandyBar(8.2, 35.4, Math.PI, [0x67e8f9, 0xfde047, 0x22c55e], 3.8);

  // Salon Royal · Ouest Sofa (x = -35.8, z = 0)
  const westLounge = new THREE.Group();
  westLounge.position.set(-35.8, 0, 0);
  const sofaBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.45, 2.8)), woodMat);
  sofaBase.position.y = 0.225;
  westLounge.add(sofaBase);
  const sofaCushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.35, 2.6)), royalBlueVelvetMat);
  sofaCushion.position.set(0.06, 0.6, 0);
  westLounge.add(sofaCushion);
  const sofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.95, 2.75)), royalBlueVelvetMat);
  sofaBack.position.set(-0.42, 0.9, 0);
  westLounge.add(sofaBack);
  group.add(westLounge);

  // Salon Diamant · Est Golden Candy Fountain (x = 35.8, z = 0)
  const fountain = new THREE.Group();
  fountain.position.set(35.8, 0, 0);
  const fBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.8, 0.95, 0.55, 20)), woodMat);
  fBase.position.y = 0.275;
  fountain.add(fBase);
  const fTier1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.25, 0.4, 20)), goldMat);
  fTier1.position.y = 0.78;
  fountain.add(fTier1);
  const fTier2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.15, 0.45, 18)), goldMat);
  fTier2.position.y = 1.25;
  fountain.add(fTier2);
  const fGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.32, 0)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x14b8a6, emissiveIntensity: 0.7, roughness: 0.15 })),
  );
  fGem.position.y = 1.85;
  fountain.add(fGem);
  group.add(fountain);

  // Corner & Sanctuary Decorative Side Banquettes (flush with perimeter walls)
  const sideBanquettes: Array<{ x: number; z: number; mat: THREE.Material }> = [
    { x: -13.3, z: 30.0, mat: emeraldVelvetMat },
    { x: 13.3, z: 30.0, mat: emeraldVelvetMat },
    { x: -41.3, z: -28.0, mat: royalBlueVelvetMat },
    { x: 41.3, z: -28.0, mat: velvetCurtainMat },
    { x: -41.3, z: 28.0, mat: velvetCurtainMat },
    { x: 41.3, z: 28.0, mat: amethystVelvetMat },
    { x: -11.3, z: -53.0, mat: velvetCurtainMat },
    { x: 11.3, z: -53.0, mat: velvetCurtainMat },
  ];
  for (const sb of sideBanquettes) {
    const bq = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.58, 2.5)), sb.mat);
    bq.position.set(sb.x, 0.29, sb.z);
    group.add(bq);
  }

  // --- 9. Grand Crystal & Gold Chandeliers Across All 10 Salons ---
  const chandelierSpots = [
    { x: 0, z: 0 },
    { x: -32, z: 0 },
    { x: 32, z: 0 },
    { x: -32, z: -28 },
    { x: -32, z: 28 },
    { x: 32, z: -28 },
    { x: 32, z: 28 },
    { x: 0, z: -30 },
    { x: 0, z: -53 },
    { x: 0, z: 30 },
  ];
  const chainGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8));
  const ringLargeGeo = trackGeo(new THREE.TorusGeometry(1.35, 0.07, 10, 32));
  const ringSmallGeo = trackGeo(new THREE.TorusGeometry(0.82, 0.055, 10, 24));
  const dropGeo = trackGeo(new THREE.OctahedronGeometry(0.13, 0));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 10));

  for (const spot of chandelierSpots) {
    const chand = new THREE.Group();
    chand.position.set(spot.x, WALL_HEIGHT, spot.z);

    const chain = new THREE.Mesh(chainGeo, goldMat);
    chain.position.y = -0.9;
    chand.add(chain);

    const ringTop = new THREE.Mesh(ringSmallGeo, goldMat);
    ringTop.rotation.x = Math.PI / 2;
    ringTop.position.y = -1.45;
    chand.add(ringTop);

    const ringMain = new THREE.Mesh(ringLargeGeo, goldMat);
    ringMain.rotation.x = Math.PI / 2;
    ringMain.position.y = -1.95;
    chand.add(ringMain);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rx = Math.cos(a) * 1.35;
      const rz = Math.sin(a) * 1.35;

      const bulb = new THREE.Mesh(bulbGeo, crystalGlowMat);
      bulb.position.set(rx, -1.78, rz);
      chand.add(bulb);

      const drop = new THREE.Mesh(dropGeo, crystalGlowMat);
      drop.position.set(rx, -2.22, rz);
      drop.scale.set(0.8, 1.7, 0.8);
      chand.add(drop);
    }

    const centerDrop = new THREE.Mesh(dropGeo, crystalGlowMat);
    centerDrop.position.set(0, -2.38, 0);
    centerDrop.scale.set(1.5, 2.4, 1.5);
    chand.add(centerDrop);

    chandeliers.push(chand);
    group.add(chand);
  }

  return { group, chandeliers, disposables };
}
