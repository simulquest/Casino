import * as THREE from 'three';
import { WorldPickupConfig, WorldPickupState, createPickupStates, stepPickups } from '../game/pickups';
import { getGroundYAt } from '../game/worldGround';

interface PickupVisual {
  state: WorldPickupState;
  root: THREE.Group;
  crystal: THREE.Mesh;
  wrapperLeft: THREE.Mesh;
  wrapperRight: THREE.Mesh;
  ring: THREE.Mesh;
}

export interface CandyPickupSystem {
  group: THREE.Group;
  update: (dt: number, elapsed: number, playerPos: { x: number; z: number }) => WorldPickupConfig[];
  resetAll: () => void;
  dispose: () => void;
}

export function buildCandyPickupSystem(): CandyPickupSystem {
  const group = new THREE.Group();
  const states = createPickupStates();
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.28, 0));
  const wrapperGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.24, 6));
  const ringGeo = trackGeo(new THREE.RingGeometry(0.32, 0.45, 20));
  const goldMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xfde047, roughness: 0.2, metalness: 0.9, clearcoat: 0.4 }),
  );
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const visuals: PickupVisual[] = states.map((state) => {
    const root = new THREE.Group();
    root.position.set(state.config.x, getGroundYAt(state.config.x, state.config.z), state.config.z);

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    root.add(ring);

    const candyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: state.config.colorHex,
        emissive: state.config.colorHex,
        emissiveIntensity: 0.48,
        roughness: 0.16,
        metalness: 0.12,
        clearcoat: 0.85,
      }),
    );

    const candyBody = new THREE.Group();
    candyBody.position.y = 0.72;

    const crystal = new THREE.Mesh(crystalGeo, candyMat);
    crystal.scale.set(1.0, 1.2, 0.85);
    crystal.castShadow = true;
    candyBody.add(crystal);

    const wrapperLeft = new THREE.Mesh(wrapperGeo, goldMat);
    wrapperLeft.rotation.z = -Math.PI / 2;
    wrapperLeft.position.x = -0.32;
    candyBody.add(wrapperLeft);

    const wrapperRight = new THREE.Mesh(wrapperGeo, goldMat);
    wrapperRight.rotation.z = Math.PI / 2;
    wrapperRight.position.x = 0.32;
    candyBody.add(wrapperRight);

    root.add(candyBody);
    group.add(root);

    return { state, root, crystal, wrapperLeft, wrapperRight, ring };
  });

  return {
    group,
    update: (dt: number, elapsed: number, playerPos: { x: number; z: number }) => {
      const collected = stepPickups(states, playerPos, dt);
      for (let i = 0; i < visuals.length; i++) {
        const v = visuals[i];
        const available = v.state.cooldownTimer <= 0;
        v.root.visible = available;
        if (!available) continue;

        const body = v.crystal.parent!;
        body.position.y = 0.72 + Math.sin(elapsed * 2.8 + i) * 0.14;
        body.rotation.y = elapsed * 2.1 + i * 0.7;
        const pulse = 0.92 + Math.sin(elapsed * 4 + i) * 0.12;
        v.ring.scale.set(pulse, pulse, 1);
      }
      return collected;
    },
    resetAll: () => {
      for (const s of states) {
        s.cooldownTimer = 0;
      }
      for (const v of visuals) {
        v.root.visible = true;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
