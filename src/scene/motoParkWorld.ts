import * as THREE from 'three';
import {
  MOTO_PARK_BOUNDS,
  MOTO_PARK_CONNECTOR_ZONE,
  MOTO_PARK_LOANER,
  MOTO_PARK_RAMPS,
  MOTO_PARK_RINGS,
  MOTO_WEST_ROLLERS,
  MOTO_WHOOPS_LANE,
  getMotoParkGroundY,
} from '../game/motoPark';
import { CarModelHandle, buildStandaloneCarMesh } from './cityActors';

export interface MotoParkWorldResult {
  group: THREE.Group;
  loanerMoto: CarModelHandle;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function createMotoBannerTex(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#24060d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(title, canvas.width / 2, 46);
  ctx.fillStyle = '#fb7185';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 90);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildMotoParkWorld(): MotoParkWorldResult {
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

  // --- 1. Sol continu du Terrain de Ride Moto (maillage vertex-color échantillonné sur getMotoParkGroundY) ---
  const segX = 72;
  const segZ = 76;
  const spanX = MOTO_PARK_BOUNDS.maxX - MOTO_PARK_BOUNDS.minX;
  const spanZ = MOTO_PARK_BOUNDS.maxZ - MOTO_PARK_BOUNDS.minZ;
  const centerX = (MOTO_PARK_BOUNDS.minX + MOTO_PARK_BOUNDS.maxX) * 0.5;
  const centerZ = (MOTO_PARK_BOUNDS.minZ + MOTO_PARK_BOUNDS.maxZ) * 0.5;

  const terrainGeo = trackGeo(new THREE.PlaneGeometry(spanX, spanZ, segX, segZ));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cDirt = new THREE.Color(0x9a5b32);
  const cSnow = new THREE.Color(0xe6eff8);
  const cRamp = new THREE.Color(0xe11d48);
  const cWhoop = new THREE.Color(0xd97706);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const wx = posAttr.getX(i) + centerX;
    const wz = posAttr.getZ(i) + centerZ;
    const wy = getMotoParkGroundY(wx, wz);
    posAttr.setY(i, wy);

    const onRamp = MOTO_PARK_RAMPS.some(
      (r) =>
        Math.abs(wx - r.x) <= r.halfW &&
        wz >= Math.min(r.zStart, r.zEnd) &&
        wz <= Math.max(r.zStart, r.zEnd),
    );
    const onWhoops =
      (wx >= MOTO_WHOOPS_LANE.minX &&
        wx <= MOTO_WHOOPS_LANE.maxX &&
        wz >= MOTO_WHOOPS_LANE.minZ &&
        wz <= MOTO_WHOOPS_LANE.maxZ) ||
      (wx >= MOTO_WEST_ROLLERS.minX &&
        wx <= MOTO_WEST_ROLLERS.maxX &&
        wz >= MOTO_WEST_ROLLERS.minZ &&
        wz <= MOTO_WEST_ROLLERS.maxZ);

    if (onRamp) {
      tmpColor.copy(cRamp).lerp(cWhoop, Math.min(1, wy / 3.8));
    } else if (onWhoops) {
      tmpColor.copy(cWhoop).lerp(cDirt, 0.35);
    } else if (wx > -150 && wx < -56 && wz > -106 && wz < -0.5) {
      tmpColor.copy(cDirt);
    } else {
      tmpColor.copy(cSnow);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: true,
    }),
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.position.set(centerX, 0, centerZ);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // --- 2. Piste d'accès depuis Boulevard de l'Étoile Polaire ---
  const connW = MOTO_PARK_CONNECTOR_ZONE.maxX - MOTO_PARK_CONNECTOR_ZONE.minX;
  const connD = MOTO_PARK_CONNECTOR_ZONE.maxZ - MOTO_PARK_CONNECTOR_ZONE.minZ;
  const connX = (MOTO_PARK_CONNECTOR_ZONE.minX + MOTO_PARK_CONNECTOR_ZONE.maxX) * 0.5;
  const connZ = (MOTO_PARK_CONNECTOR_ZONE.minZ + MOTO_PARK_CONNECTOR_ZONE.maxZ) * 0.5;
  const asphaltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x262c3d, roughness: 0.88 }));
  const connectorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(connW, 0.14, connD)), asphaltMat);
  connectorMesh.position.set(connX, 0.02, connZ);
  connectorMesh.receiveShadow = true;
  group.add(connectorMesh);

  // Bandes blanches de guidage sur l'accès
  const stripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
  for (let z = 3.0; z <= 14.5; z += 3.2) {
    const dash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.03, 1.5)), stripeMat);
    dash.position.set(connX, 0.095, z);
    group.add(dash);
  }

  // --- 3. Bordures & chevrons lumineux sur chaque tremplin de saut ---
  const railWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
  const railRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }));
  const glowGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    }),
  );

  for (const ramp of MOTO_PARK_RAMPS) {
    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: ramp.accentHex,
        emissive: ramp.accentHex,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      }),
    );
    const minZ = Math.min(ramp.zStart, ramp.zEnd);
    const maxZ = Math.max(ramp.zStart, ramp.zEnd);
    for (const side of [-1, 1]) {
      const bx = ramp.x + side * (ramp.halfW - 0.3);
      for (let s = 0; s < 5; s++) {
        const z0 = minZ + ((maxZ - minZ) * s) / 4;
        const y0 = getMotoParkGroundY(ramp.x, z0);
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.68, 8)), accentMat);
        post.position.set(bx, y0 + 0.34, z0);
        group.add(post);
      }
    }
    // Ligne lumineuse en crête de tremplin
    const crestZ = ramp.bidirectional ? (ramp.zStart + ramp.zEnd) * 0.5 : ramp.zEnd;
    const crestY = getMotoParkGroundY(ramp.x, crestZ);
    const lipBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ramp.halfW * 1.88, 0.16, 0.4)), glowGoldMat);
    lipBar.position.set(ramp.x, crestY + 0.06, crestZ);
    group.add(lipBar);
  }

  // Jalons colorés le long de la piste des bosses (whoops)
  for (let i = 0; i <= MOTO_WHOOPS_LANE.bumpCount; i++) {
    const z = MOTO_WHOOPS_LANE.minZ + ((MOTO_WHOOPS_LANE.maxZ - MOTO_WHOOPS_LANE.minZ) * i) / MOTO_WHOOPS_LANE.bumpCount;
    for (const bx of [MOTO_WHOOPS_LANE.minX - 0.6, MOTO_WHOOPS_LANE.maxX + 0.6]) {
      const cone = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.38, 1.15, 8)),
        i % 2 === 0 ? railRedMat : glowGoldMat,
      );
      cone.position.set(bx, 0.65, z);
      group.add(cone);
    }
  }

  // --- 4. Anneaux Stunt Aériens rotatifs ---
  const ringMeshes: THREE.Mesh[] = [];
  for (const ring of MOTO_PARK_RINGS) {
    const rMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: ring.colorHex,
        emissive: ring.colorHex,
        emissiveIntensity: 1.25,
        roughness: 0.2,
        metalness: 0.3,
      }),
    );
    const torus = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(ring.radius, 0.24, 10, 28)), rMat);
    torus.position.set(ring.x, ring.y, ring.z);
    group.add(torus);
    ringMeshes.push(torus);
  }

  // --- 5. Arche d'entrée « CANDY MOTO PARK » (côté avenue, suffisamment haute pour ne jamais gêner la caméra) ---
  const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.52, 7.6, 12));
  const leftPillar = new THREE.Mesh(pillarGeo, railRedMat);
  leftPillar.position.set(-122.4, 3.8, 10.6);
  leftPillar.castShadow = true;
  group.add(leftPillar);

  const rightPillar = new THREE.Mesh(pillarGeo, railRedMat);
  rightPillar.position.set(-111.6, 3.8, 10.6);
  rightPillar.castShadow = true;
  group.add(rightPillar);

  const bannerTex = trackTex(createMotoBannerTex('CANDY MOTO PARK', 'BOSSES · SAUTS · FIGURES'));
  const bannerMat = trackMat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.35 }));
  const bannerBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.2, 2.0, 0.65)), bannerMat);
  bannerBox.position.set(-117.0, 7.0, 10.6);
  group.add(bannerBox);

  // --- 6. Clôture périphérique sucre d'orge & Tribune spectateurs ---
  const postGeo = trackGeo(new THREE.BoxGeometry(0.32, 1.15, 0.32));
  const addFenceSpan = (ax: number, az: number, bx: number, bz: number) => {
    const dist = Math.hypot(bx - ax, bz - az);
    const count = Math.max(2, Math.floor(dist / 6));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const fx = ax + (bx - ax) * t;
      const fz = az + (bz - az) * t;
      const post = new THREE.Mesh(postGeo, i % 2 === 0 ? railRedMat : railWhiteMat);
      post.position.set(fx, 0.62, fz);
      group.add(post);
    }
    const cx = (ax + bx) * 0.5;
    const cz = (az + bz) * 0.5;
    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(Math.abs(bx - ax) > 1 ? dist : 0.2, 0.16, Math.abs(bz - az) > 1 ? dist : 0.2)),
      railWhiteMat,
    );
    rail.position.set(cx, 0.95, cz);
    group.add(rail);
  };
  addFenceSpan(-155.5, 1.8, -123.0, 1.8);
  addFenceSpan(-111.0, 1.8, -50.5, 1.8);
  addFenceSpan(-155.5, 1.8, -155.5, -111.5);
  addFenceSpan(-50.5, 1.8, -50.5, -111.5);
  addFenceSpan(-155.5, -111.5, -50.5, -111.5);

  // Tribune spectateurs SE hors piste
  const standMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 }));
  const standDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 1.5, 4.0)), standMat);
  standDeck.position.set(-62, 0.8, -4.5);
  standDeck.castShadow = true;
  group.add(standDeck);

  // --- 7. Moto Stunt Prêtée à l'entrée du Terrain ---
  const loanerMoto = buildStandaloneCarMesh(MOTO_PARK_LOANER.config.style, MOTO_PARK_LOANER.config.colorHex);
  loanerMoto.root.position.set(
    MOTO_PARK_LOANER.spot.x,
    getMotoParkGroundY(MOTO_PARK_LOANER.spot.x, MOTO_PARK_LOANER.spot.z),
    MOTO_PARK_LOANER.spot.z,
  );
  loanerMoto.root.rotation.y = MOTO_PARK_LOANER.spot.yaw;
  group.add(loanerMoto.root);

  const haloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  const loanerHalo = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.4, 2.05, 28)), haloMat);
  loanerHalo.rotation.x = -Math.PI / 2;
  loanerHalo.position.set(MOTO_PARK_LOANER.spot.x, 0.11, MOTO_PARK_LOANER.spot.z);
  group.add(loanerHalo);

  return {
    group,
    loanerMoto,
    update(elapsed: number) {
      loanerHalo.scale.setScalar(0.95 + Math.sin(elapsed * 4.0) * 0.08);
      for (let i = 0; i < ringMeshes.length; i++) {
        ringMeshes[i].rotation.z = elapsed * 0.9 + i * 0.7;
      }
    },
    dispose() {
      loanerMoto.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
