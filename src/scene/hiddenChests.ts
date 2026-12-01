import * as THREE from 'three';
import { HIDDEN_CHESTS, HiddenChestConfig } from '../game/config';
import { getGroundYAt } from '../game/worldGround';

export interface HiddenChestInstance {
  config: HiddenChestConfig;
  root: THREE.Group;
  lidPivot: THREE.Group;
  candyCluster: THREE.Group;
  ringMaterial: THREE.MeshBasicMaterial;
  ringMesh: THREE.Mesh;
  opened: boolean;
  openAnim: number; // 0 = closed, 1 = open
}

export interface HiddenChestSystem {
  group: THREE.Group;
  chests: HiddenChestInstance[];
  markOpened: (id: string) => void;
  resetAll: () => void;
  update: (dt: number, elapsed: number, nearestId: string | null) => void;
  dispose: () => void;
}

export function buildHiddenChestSystem(initialOpenedIds: Set<string>): HiddenChestSystem {
  const group = new THREE.Group();
  const chests: HiddenChestInstance[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const chestWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c2410, roughness: 0.5, metalness: 0.12 }),
  );
  const goldMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.9, clearcoat: 0.35 }),
  );

  const bodyGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.52, 0.64));
  const bandGeo = trackGeo(new THREE.BoxGeometry(0.96, 0.08, 0.68));
  const lockGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.22, 0.08));
  const lidGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 14, 1, false, 0, Math.PI));
  const candyGeo = trackGeo(new THREE.OctahedronGeometry(0.13, 0));
  const ringGeo = trackGeo(new THREE.RingGeometry(0.75, 0.92, 28));

  const candyColors = [0xfb7185, 0x34d399, 0xfde047, 0xc084fc, 0x38bdf8];

  for (let i = 0; i < HIDDEN_CHESTS.length; i++) {
    const cfg = HIDDEN_CHESTS[i];
    const opened = initialOpenedIds.has(cfg.id);

    const root = new THREE.Group();
    root.position.set(cfg.x, getGroundYAt(cfg.x, cfg.z), cfg.z);
    root.rotation.y = cfg.rotationY;

    const ringMaterial = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: opened ? 0 : 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const ringMesh = new THREE.Mesh(ringGeo, ringMaterial);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.025;
    root.add(ringMesh);

    const body = new THREE.Mesh(bodyGeo, chestWoodMat);
    body.position.y = 0.26;
    body.castShadow = true;
    root.add(body);

    const lowerBand = new THREE.Mesh(bandGeo, goldMat);
    lowerBand.position.y = 0.48;
    root.add(lowerBand);

    const lock = new THREE.Mesh(lockGeo, goldMat);
    lock.position.set(0, 0.42, 0.34);
    root.add(lock);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.52, -0.32);

    const lid = new THREE.Mesh(lidGeo, goldMat);
    lid.rotation.z = Math.PI / 2;
    lid.position.set(0, 0, 0.32);
    lid.castShadow = true;
    lidPivot.add(lid);

    lidPivot.rotation.x = opened ? -Math.PI * 0.46 : 0;
    root.add(lidPivot);

    const candyCluster = new THREE.Group();
    candyCluster.position.set(0, 0.58, 0);
    candyColors.forEach((hex, cIdx) => {
      const gem = new THREE.Mesh(
        candyGeo,
        trackMat(
          new THREE.MeshStandardMaterial({
            color: hex,
            emissive: hex,
            emissiveIntensity: 0.75,
            roughness: 0.2,
          }),
        ),
      );
      gem.position.set((cIdx - 2) * 0.14, (cIdx % 2) * 0.08, ((cIdx * 3) % 2 - 0.5) * 0.12);
      candyCluster.add(gem);
    });
    candyCluster.visible = opened;
    root.add(candyCluster);

    group.add(root);
    chests.push({
      config: cfg,
      root,
      lidPivot,
      candyCluster,
      ringMaterial,
      ringMesh,
      opened,
      openAnim: opened ? 1 : 0,
    });
  }

  return {
    group,
    chests,
    markOpened: (id: string) => {
      const target = chests.find((c) => c.config.id === id);
      if (target) {
        target.opened = true;
        target.candyCluster.visible = true;
      }
    },
    resetAll: () => {
      for (const c of chests) {
        c.opened = false;
        c.openAnim = 0;
        c.lidPivot.rotation.x = 0;
        c.candyCluster.visible = false;
        c.ringMaterial.opacity = 0.3;
      }
    },
    update: (dt: number, elapsed: number, nearestId: string | null) => {
      for (let i = 0; i < chests.length; i++) {
        const c = chests[i];
        if (c.opened && c.openAnim < 1) {
          c.openAnim = Math.min(1, c.openAnim + dt * 3.8);
          c.lidPivot.rotation.x = -c.openAnim * Math.PI * 0.46;
        }
        if (c.opened) {
          c.candyCluster.rotation.y = elapsed * 1.2 + i;
          c.candyCluster.position.y = 0.6 + Math.sin(elapsed * 2.5 + i) * 0.05;
          c.ringMaterial.opacity = 0;
        } else {
          const isNear = c.config.id === nearestId;
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.2 + i);
          c.ringMaterial.opacity = isNear ? 0.72 + pulse * 0.24 : 0.18 + pulse * 0.12;
          const scale = isNear ? 1.15 : 1.0;
          c.ringMesh.scale.set(scale, scale, 1);
        }
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
