import * as THREE from 'three';

export interface PlayerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  updateAnimation: (dt: number, speedRatio: number, distanceDelta: number, elapsed: number) => void;
  setSkisEquipped: (equipped: boolean) => void;
  setOutfit: (suitHex: number, accentHex: number, hatHex: number) => void;
  dispose: () => void;
}

function createPlayerShadowTex(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 2, 5, 0.65)');
  grad.addColorStop(1, 'rgba(10, 2, 5, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the 10-part composite "Candy Baron" player character pivoted at bottom-center (y = 0).
 */
export function buildPlayerModel(): PlayerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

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

  const shadowTex = createPlayerShadowTex();
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.78 }),
  );
  const shadow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.65, 24)), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  // Materials with distinct roughness/metalness contrast
  const suitMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c0e2b, roughness: 0.7, metalness: 0.06 }));
  const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c0810, roughness: 0.82, metalness: 0.04 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf2c29b, roughness: 0.65, metalness: 0.02 }));
  const goldMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf5c451, roughness: 0.22, metalness: 0.9, clearcoat: 0.3 }),
  );
  const candyRedMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xff3b6b, roughness: 0.18, metalness: 0.1, clearcoat: 0.85 }),
  );
  const darkEyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x160409, roughness: 0.2 }));

  // 1-2. Legs (pivoted at hip y = 0.52)
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.3, 4, 10));
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.14, 0.28, 0);
  leftLeg.castShadow = true;
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.14, 0.28, 0);
  rightLeg.castShadow = true;
  bodyPivot.add(rightLeg);

  // 3. Velvet Tuxedo Torso + Golden Collar
  const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.68, 16)), suitMat);
  torso.position.y = 0.82;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.04, 8, 20)), goldMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.15;
  bodyPivot.add(collar);

  // 4. Golden Belt & Bowtie Accent
  const belt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.325, 0.335, 0.1, 16)), goldMat);
  belt.position.y = 0.55;
  bodyPivot.add(belt);

  const bowtie = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.1, 0)), goldMat);
  bowtie.scale.set(1.5, 0.7, 0.55);
  bowtie.position.set(0, 1.08, 0.29);
  bodyPivot.add(bowtie);

  // 5-6. Arms
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.09, 0.34, 4, 10));
  const leftArm = new THREE.Mesh(armGeo, suitMat);
  leftArm.position.set(-0.37, 0.84, 0);
  leftArm.castShadow = true;
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, suitMat);
  rightArm.position.set(0.37, 0.84, 0);
  rightArm.castShadow = true;
  bodyPivot.add(rightArm);

  // 7. Head
  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.27, 20, 18)), skinMat);
  head.position.y = 1.42;
  head.castShadow = true;
  bodyPivot.add(head);

  // 8. Eyes (facing +Z locally so rotation.y aligns clearly)
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.04, 10, 10));
  const leftEye = new THREE.Mesh(eyeGeo, darkEyeMat);
  leftEye.position.set(-0.095, 1.45, 0.235);
  bodyPivot.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, darkEyeMat);
  rightEye.position.set(0.095, 1.45, 0.235);
  bodyPivot.add(rightEye);

  // 9-10. Luxury Casino Top Hat with Candy Ribbon & Lollipop Pin
  const hatBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 22)), pantsMat);
  hatBrim.position.y = 1.64;
  hatBrim.castShadow = true;
  bodyPivot.add(hatBrim);

  const hatBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.255, 0.255, 0.09, 20)), candyRedMat);
  hatBand.position.y = 1.71;
  bodyPivot.add(hatBand);

  const hatCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.23, 0.25, 0.34, 20)), pantsMat);
  hatCrown.position.y = 1.88;
  hatCrown.castShadow = true;
  bodyPivot.add(hatCrown);

  const hatGem = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 12, 12)), goldMat);
  hatGem.position.set(0.16, 1.73, 0.21);
  bodyPivot.add(hatGem);

  // Skis alpins Candy & bâtons (affichés dans la zone Mont Bonbon)
  const skisGroup = new THREE.Group();
  const skiBoardGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.05, 1.55));
  const skiTipGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.05, 0.24));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 6));
  for (const sx of [-0.15, 0.15]) {
    const ski = new THREE.Mesh(skiBoardGeo, candyRedMat);
    ski.position.set(sx, 0.03, 0.05);
    skisGroup.add(ski);
    const tip = new THREE.Mesh(skiTipGeo, goldMat);
    tip.position.set(sx, 0.08, 0.86);
    tip.rotation.x = -0.45;
    skisGroup.add(tip);
  }
  for (const px of [-0.44, 0.44]) {
    const pole = new THREE.Mesh(poleGeo, goldMat);
    pole.position.set(px, 0.48, -0.05);
    pole.rotation.x = 0.22;
    skisGroup.add(pole);
  }
  skisGroup.visible = false;
  bodyPivot.add(skisGroup);

  let walkPhase = 0;

  const updateAnimation = (dt: number, speedRatio: number, distanceDelta: number, elapsed: number): void => {
    // Sync gait phase strictly to distance traveled so feet never skate
    walkPhase += distanceDelta * 4.4;

    const swing = skisGroup.visible ? 0 : Math.sin(walkPhase) * 0.65 * speedRatio;
    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;
    leftArm.rotation.x = skisGroup.visible ? -0.45 : -swing * 0.85;
    rightArm.rotation.x = skisGroup.visible ? -0.45 : swing * 0.85;

    // Subtle idle breathing vs crisp walk bounce
    const idleBob = Math.sin(elapsed * 2.6) * 0.025 * (1 - speedRatio);
    const walkBob = skisGroup.visible ? 0 : Math.abs(Math.sin(walkPhase)) * 0.075 * speedRatio;
    bodyPivot.position.y = idleBob + walkBob;

    // Gentle squash-and-stretch
    const targetScaleY = 1 + Math.sin(walkPhase * 2) * 0.04 * speedRatio;
    const targetScaleXZ = 1 / Math.sqrt(targetScaleY);
    const damp = 1 - Math.exp(-14 * dt);
    bodyPivot.scale.y = THREE.MathUtils.lerp(bodyPivot.scale.y, targetScaleY, damp);
    bodyPivot.scale.x = THREE.MathUtils.lerp(bodyPivot.scale.x, targetScaleXZ, damp);
    bodyPivot.scale.z = bodyPivot.scale.x;
  };

  const setSkisEquipped = (equipped: boolean): void => {
    skisGroup.visible = equipped;
  };

  const setOutfit = (suitHex: number, accentHex: number, hatHex: number): void => {
    suitMat.color.setHex(suitHex);
    goldMat.color.setHex(accentHex);
    candyRedMat.color.setHex(accentHex);
    pantsMat.color.setHex(hatHex);
  };

  const dispose = (): void => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    shadowTex.dispose();
  };

  return {
    root,
    bodyPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    updateAnimation,
    setSkisEquipped,
    setOutfit,
    dispose,
  };
}
