import * as THREE from 'three';
import {
  CityCarState,
  CityPedestrianState,
  createInitialCars,
  createInitialPedestrians,
  stepCityCars,
  stepCityPedestrians,
} from '../game/cityTraffic';
import { PlayerCarStyle } from '../game/garage';

export interface CityActorsSystem {
  group: THREE.Group;
  cars: CityCarState[];
  pedestrians: CityPedestrianState[];
  update: (
    dt: number,
    elapsed: number,
    playerPos?: { x: number; z: number },
    trainBodies?: Array<{ x: number; z: number }>,
  ) => void;
  dispose: () => void;
}

export interface CarModelHandle {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Mesh[];
  boostFlames: THREE.Mesh[];
  dispose: () => void;
}

interface CarVisual {
  state: CityCarState;
  root: THREE.Group;
  wheels: THREE.Mesh[];
}

interface PedVisual {
  state: CityPedestrianState;
  root: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
}

/**
 * Standalone composite low-poly car builder used for both the Garage showcase,
 * the player's drivable car, and city traffic.
 */
export function buildStandaloneCarMesh(style: PlayerCarStyle, colorHex: number): CarModelHandle {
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
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const isVan = style === 'van';
  const isCoupe = style === 'coupe';
  const isSupercar = style === 'supercar';

  const length = isVan ? 4.2 : isSupercar ? 4.15 : isCoupe ? 3.65 : 3.9;
  const width = isVan ? 1.85 : isSupercar ? 1.92 : 1.75;
  const bodyH = isVan ? 0.85 : isSupercar ? 0.56 : 0.68;

  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: isSupercar ? 0.28 : 0.42,
      metalness: isSupercar ? 0.55 : 0.25,
      flatShading: true,
    }),
  );
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }));
  const hubMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.65 }));
  const glassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.5 }));
  const bumperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.35, metalness: 0.55 }));
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 1.5, roughness: 0.2 }),
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfca5a5, emissive: 0xef4444, emissiveIntensity: 1.25, roughness: 0.25 }),
  );
  const flameMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 }),
  );
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x09040a, transparent: true, opacity: 0.24, depthWrite: false }),
  );

  const shadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width + 0.25, length + 0.1)), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.024;
  root.add(shadow);

  const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width, bodyH, length)), bodyMat);
  chassis.position.y = 0.34 + bodyH * 0.5;
  chassis.castShadow = true;
  bodyGroup.add(chassis);

  const cabinW = width * 0.84;
  const cabinH = isVan ? 0.82 : isSupercar ? 0.46 : isCoupe ? 0.52 : 0.62;
  const cabinL = isVan ? length * 0.72 : isSupercar ? length * 0.45 : isCoupe ? length * 0.48 : length * 0.54;
  const cabinZ = isVan ? -0.15 : -0.18;

  const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cabinW, cabinH, cabinL)), bodyMat);
  cabin.position.set(0, 0.34 + bodyH + cabinH * 0.5 - 0.02, cabinZ);
  cabin.castShadow = true;
  bodyGroup.add(cabin);

  const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cabinW + 0.04, cabinH * 0.68, cabinL + 0.04)), glassMat);
  glass.position.copy(cabin.position);
  bodyGroup.add(glass);

  const frontBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.08, 0.2, 0.16)), bumperMat);
  frontBumper.position.set(0, 0.42, length * 0.5 + 0.04);
  bodyGroup.add(frontBumper);
  const rearBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.08, 0.2, 0.16)), bumperMat);
  rearBumper.position.set(0, 0.42, -length * 0.5 - 0.04);
  bodyGroup.add(rearBumper);

  const hlGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.2, 0.12));
  for (const lx of [-width * 0.33, width * 0.33]) {
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.position.set(lx, 0.64, length * 0.5 + 0.02);
    bodyGroup.add(hl);
    const tl = new THREE.Mesh(hlGeo, taillightMat);
    tl.position.set(lx, 0.64, -length * 0.5 - 0.02);
    bodyGroup.add(tl);
  }

  // Twin Nitro boost exhaust flames (toggled visible during boost)
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.95, 7));
  flameGeo.rotateX(-Math.PI / 2);
  const boostFlames: THREE.Mesh[] = [];
  for (const ex of [-width * 0.24, width * 0.24]) {
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(ex, 0.44, -length * 0.5 - 0.48);
    flame.visible = false;
    bodyGroup.add(flame);
    boostFlames.push(flame);
  }

  if (style === 'taxi') {
    const roofSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.24, 0.38)), headlightMat);
    roofSign.position.set(0, 0.34 + bodyH + cabinH + 0.1, cabinZ);
    bodyGroup.add(roofSign);
  }

  if (isSupercar) {
    const spoilerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.3, metalness: 0.5 }));
    const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width * 0.96, 0.1, 0.45)), spoilerMat);
    wing.position.set(0, 0.34 + bodyH + 0.34, -length * 0.44);
    bodyGroup.add(wing);
    for (const sx of [-0.55, 0.55]) {
      const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.3, 0.16)), tireMat);
      strut.position.set(sx, 0.34 + bodyH + 0.16, -length * 0.44);
      bodyGroup.add(strut);
    }
  }

  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10));
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 8));
  hubGeo.rotateZ(Math.PI / 2);

  const wheels: THREE.Mesh[] = [];
  const wx = width * 0.48;
  const wz = length * 0.31;
  for (const [x, z] of [
    [-wx, wz],
    [wx, wz],
    [-wx, -wz],
    [wx, -wz],
  ]) {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.position.set(x, 0.34, z);
    const hub = new THREE.Mesh(hubGeo, hubMat);
    tire.add(hub);
    root.add(tire);
    wheels.push(tire);
  }

  return {
    root,
    bodyGroup,
    wheels,
    boostFlames,
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export function buildCityActors(): CityActorsSystem {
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

  // --- Shared Car Geometries & Materials ---
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10));
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 8));
  hubGeo.rotateZ(Math.PI / 2);

  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }));
  const hubMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.65 }));
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.5 }),
  );
  const bumperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.35, metalness: 0.55 }),
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde047,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      emissive: 0xef4444,
      emissiveIntensity: 1.25,
      roughness: 0.25,
    }),
  );
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x09040a,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );

  const carShadowGeo = trackGeo(new THREE.PlaneGeometry(1.95, 3.85));
  const headlightGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.2, 0.12));
  const taxiSignGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.24, 0.38));

  const cars = createInitialCars();
  const carVisuals: CarVisual[] = cars.map((car) => {
    const root = new THREE.Group();
    root.position.set(car.x, 0.02, car.z);
    root.rotation.y = car.yaw;

    const bodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: car.colorHex,
        roughness: 0.42,
        metalness: 0.25,
        flatShading: true,
      }),
    );

    const shadow = new THREE.Mesh(carShadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.024;
    root.add(shadow);

    const isVan = car.style === 'van';
    const isCoupe = car.style === 'coupe';
    const length = isVan ? 4.2 : isCoupe ? 3.65 : 3.9;
    const width = isVan ? 1.85 : 1.75;
    const bodyH = isVan ? 0.85 : 0.68;

    const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width, bodyH, length)), bodyMat);
    chassis.position.y = 0.34 + bodyH * 0.5;
    chassis.castShadow = true;
    root.add(chassis);

    const cabinW = width * 0.84;
    const cabinH = isVan ? 0.82 : isCoupe ? 0.52 : 0.62;
    const cabinL = isVan ? length * 0.72 : isCoupe ? length * 0.48 : length * 0.54;
    const cabinZ = isVan ? -0.15 : -0.18;

    const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cabinW, cabinH, cabinL)), bodyMat);
    cabin.position.set(0, 0.34 + bodyH + cabinH * 0.5 - 0.02, cabinZ);
    cabin.castShadow = true;
    root.add(cabin);

    const glass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cabinW + 0.04, cabinH * 0.68, cabinL + 0.04)),
      glassMat,
    );
    glass.position.copy(cabin.position);
    root.add(glass);

    const frontBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.08, 0.2, 0.16)), bumperMat);
    frontBumper.position.set(0, 0.42, length * 0.5 + 0.04);
    root.add(frontBumper);
    const rearBumper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.08, 0.2, 0.16)), bumperMat);
    rearBumper.position.set(0, 0.42, -length * 0.5 - 0.04);
    root.add(rearBumper);

    for (const lx of [-width * 0.33, width * 0.33]) {
      const hl = new THREE.Mesh(headlightGeo, headlightMat);
      hl.position.set(lx, 0.68, length * 0.5 + 0.02);
      root.add(hl);
      const tl = new THREE.Mesh(headlightGeo, taillightMat);
      tl.position.set(lx, 0.68, -length * 0.5 - 0.02);
      root.add(tl);
    }

    if (car.style === 'taxi') {
      const roofSign = new THREE.Mesh(taxiSignGeo, headlightMat);
      roofSign.position.set(0, 0.34 + bodyH + cabinH + 0.1, cabinZ);
      root.add(roofSign);
    }

    const wheels: THREE.Mesh[] = [];
    const wx = width * 0.48;
    const wz = length * 0.31;
    for (const [x, z] of [
      [-wx, wz],
      [wx, wz],
      [-wx, -wz],
      [wx, -wz],
    ]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.position.set(x, 0.34, z);
      const hub = new THREE.Mesh(hubGeo, hubMat);
      tire.add(hub);
      root.add(tire);
      wheels.push(tire);
    }

    group.add(root);
    return { state: car, root, wheels };
  });

  // --- Shared Pedestrian Geometries & Materials ---
  const pedShadowGeo = trackGeo(new THREE.CircleGeometry(0.36, 12));
  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.56, 0.28));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.2, 10, 8));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.46, 0.14));
  const legGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.52, 0.18));
  const hatGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 0.16, 8));

  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.68 }));

  const pedestrians = createInitialPedestrians();
  const pedVisuals: PedVisual[] = pedestrians.map((ped) => {
    const root = new THREE.Group();
    root.position.set(ped.x, 0.08, ped.z);
    root.rotation.y = ped.yaw;

    const coatMat = trackMat(
      new THREE.MeshStandardMaterial({ color: ped.coatColor, roughness: 0.72, flatShading: true }),
    );
    const pantsMat = trackMat(
      new THREE.MeshStandardMaterial({ color: ped.pantsColor, roughness: 0.8, flatShading: true }),
    );

    const shadow = new THREE.Mesh(pedShadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);

    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.11, 0.26, 0);
    leftLeg.castShadow = true;
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.11, 0.26, 0);
    rightLeg.castShadow = true;
    root.add(rightLeg);

    const torso = new THREE.Mesh(torsoGeo, coatMat);
    torso.position.y = 0.8;
    torso.castShadow = true;
    root.add(torso);

    const leftArm = new THREE.Mesh(armGeo, coatMat);
    leftArm.position.set(-0.31, 0.78, 0);
    root.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, coatMat);
    rightArm.position.set(0.31, 0.78, 0);
    root.add(rightArm);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 1.28;
    head.castShadow = true;
    root.add(head);

    if (ped.hatColor !== null) {
      const hatMat = trackMat(
        new THREE.MeshStandardMaterial({ color: ped.hatColor, roughness: 0.65, flatShading: true }),
      );
      const hat = new THREE.Mesh(hatGeo, hatMat);
      hat.position.y = 1.48;
      root.add(hat);
    }

    group.add(root);
    return { state: ped, root, leftArm, rightArm, leftLeg, rightLeg };
  });

  return {
    group,
    cars,
    pedestrians,
    update(
      dt: number,
      elapsed: number,
      playerPos?: { x: number; z: number },
      trainBodies?: Array<{ x: number; z: number }>,
    ) {
      stepCityCars(cars, dt, playerPos, Math.random, trainBodies);
      for (let i = 0; i < carVisuals.length; i++) {
        const cv = carVisuals[i];
        cv.root.position.set(cv.state.x, 0.02, cv.state.z);
        cv.root.rotation.y = cv.state.yaw;
        for (let w = 0; w < cv.wheels.length; w++) {
          cv.wheels[w].rotation.x = cv.state.wheelPhase;
        }
      }

      stepCityPedestrians(pedestrians, dt);
      for (let i = 0; i < pedVisuals.length; i++) {
        const pv = pedVisuals[i];
        const st = pv.state;
        const onRoad =
          Math.abs(st.z - 16) < 5.2 ||
          Math.abs(st.z - 56) < 5.2 ||
          Math.abs(st.z - 100) < 5.2 ||
          Math.abs(st.z - 148) < 5.2 ||
          Math.abs(st.x + 126) < 5.2 ||
          Math.abs(st.x + 96) < 5.2 ||
          Math.abs(st.x + 66) < 5.2 ||
          Math.abs(st.x + 36) < 5.2 ||
          Math.abs(st.x - 36) < 5.2 ||
          Math.abs(st.x - 66) < 5.2;
        const baseGroundY = onRoad ? 0.04 : 0.08;
        const walking = st.pauseTimer <= 0;
        const swing = walking ? Math.sin(st.walkPhase) * 0.52 : 0;
        const bob = walking ? Math.abs(Math.sin(st.walkPhase)) * 0.04 : Math.sin(elapsed * 2 + i) * 0.01;

        pv.root.position.set(st.x, baseGroundY + bob, st.z);
        pv.root.rotation.y = st.yaw;
        pv.leftLeg.rotation.x = swing;
        pv.rightLeg.rotation.x = -swing;
        pv.leftArm.rotation.x = -swing * 0.7;
        pv.rightArm.rotation.x = swing * 0.7;
      }
    },
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
