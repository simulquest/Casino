import * as THREE from 'three';
import { NpcAgentState, createInitialNpcAgents, stepNpcAgent } from '../game/npcLogic';
import { getGroundYAt } from '../game/worldGround';

interface NpcVisual {
  agent: NpcAgentState;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  walkPhase: number;
}

export interface NpcSystemHandles {
  group: THREE.Group;
  npcs: NpcVisual[];
  update: (
    dt: number,
    elapsed: number,
    talkingNpcId?: string | null,
    playerPos?: { x: number; z: number },
  ) => void;
  dispose: () => void;
}

function createNpcShadowTex(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(10, 2, 5, 0.58)');
  grad.addColorStop(1, 'rgba(10, 2, 5, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildNpcSystem(): NpcSystemHandles {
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

  // Shared geometries across all 7 NPCs
  const shadowTex = createNpcShadowTex();
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 }),
  );
  const shadowGeo = trackGeo(new THREE.CircleGeometry(0.56, 18));
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.095, 0.26, 4, 8));
  const torsoGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.29, 0.62, 12));
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.08, 0.3, 4, 8));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.23, 14, 12));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.032, 8, 8));
  const brimGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.045, 16));
  const crownGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.22, 0.28, 14));
  const bandGeo = trackGeo(new THREE.CylinderGeometry(0.225, 0.225, 0.07, 14));

  const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a070e, roughness: 0.85 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xefc09b, roughness: 0.62 }));
  const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x140409, roughness: 0.2 }));

  const agents = createInitialNpcAgents();
  const npcs: NpcVisual[] = agents.map((agent, idx) => {
    const root = new THREE.Group();
    root.position.set(agent.x, 0, agent.z);
    root.rotation.y = agent.yaw;

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.014;
    root.add(shadow);

    const suitMat = trackMat(new THREE.MeshStandardMaterial({ color: agent.suitColor, roughness: 0.65, metalness: 0.08 }));
    const accentMat = trackMat(new THREE.MeshStandardMaterial({ color: agent.accentColor, roughness: 0.25, metalness: 0.65 }));
    const hatMat = trackMat(new THREE.MeshStandardMaterial({ color: agent.hatColor, roughness: 0.75 }));

    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.12, 0.24, 0);
    leftLeg.castShadow = true;
    bodyPivot.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.12, 0.24, 0);
    rightLeg.castShadow = true;
    bodyPivot.add(rightLeg);

    const torso = new THREE.Mesh(torsoGeo, suitMat);
    torso.position.y = 0.74;
    torso.castShadow = true;
    bodyPivot.add(torso);

    const leftArm = new THREE.Mesh(armGeo, suitMat);
    leftArm.position.set(-0.31, 0.76, 0);
    bodyPivot.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, suitMat);
    rightArm.position.set(0.31, 0.76, 0);
    bodyPivot.add(rightArm);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 1.26;
    head.castShadow = true;
    bodyPivot.add(head);

    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.08, 1.29, 0.2);
    bodyPivot.add(eyeL);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.08, 1.29, 0.2);
    bodyPivot.add(eyeR);

    const brim = new THREE.Mesh(brimGeo, hatMat);
    brim.position.y = 1.45;
    bodyPivot.add(brim);

    const band = new THREE.Mesh(bandGeo, accentMat);
    band.position.y = 1.51;
    bodyPivot.add(band);

    const crown = new THREE.Mesh(crownGeo, hatMat);
    crown.position.y = 1.64;
    bodyPivot.add(crown);

    group.add(root);
    return {
      agent,
      root,
      bodyPivot,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      walkPhase: idx * 1.1,
    };
  });

  const update = (
    dt: number,
    elapsed: number,
    talkingNpcId?: string | null,
    playerPos?: { x: number; z: number },
  ): void => {
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      let moved = 0;
      if (talkingNpcId && n.agent.id === talkingNpcId && playerPos) {
        const dx = playerPos.x - n.agent.x;
        const dz = playerPos.z - n.agent.z;
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - n.agent.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.agent.yaw += diff * Math.min(1, 10 * dt);
      } else {
        moved = stepNpcAgent(n.agent, dt);
      }
      n.root.position.set(n.agent.x, getGroundYAt(n.agent.x, n.agent.z), n.agent.z);
      n.root.rotation.y = n.agent.yaw;

      const movingRatio = moved > 0.0005 ? 1 : 0;
      n.walkPhase += moved * 4.5;
      const swing = Math.sin(n.walkPhase) * 0.58 * movingRatio;
      n.leftLeg.rotation.x = swing;
      n.rightLeg.rotation.x = -swing;
      n.leftArm.rotation.x = -swing * 0.8;
      n.rightArm.rotation.x = swing * 0.8;

      const bob = movingRatio > 0 ? Math.abs(Math.sin(n.walkPhase)) * 0.06 : Math.sin(elapsed * 2.4 + i) * 0.02;
      n.bodyPivot.position.y = bob;
    }
  };

  const dispose = (): void => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    shadowTex.dispose();
  };

  return { group, npcs, update, dispose };
}
