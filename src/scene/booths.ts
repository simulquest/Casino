import * as THREE from 'three';
import { BOOTHS, BoothConfig, MiniGameId } from '../game/config';

export interface BoothInstance {
  config: BoothConfig;
  root: THREE.Group;
  ringMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  animatedPart: THREE.Object3D;
  screenMaterial: THREE.MeshStandardMaterial;
  ringMaterial: THREE.MeshBasicMaterial;
  beaconMaterial: THREE.MeshStandardMaterial;
}

export interface BoothsBuildResult {
  group: THREE.Group;
  booths: BoothInstance[];
  disposables: Array<{ dispose: () => void }>;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(10, 2, 5, 0.65)');
  grad.addColorStop(0.6, 'rgba(10, 2, 5, 0.25)');
  grad.addColorStop(1, 'rgba(10, 2, 5, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWheelFaceTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  const colors = ['#f59e0b', '#3b0a18', '#e11d48', '#581c2c', '#fbbf24', '#2b0712', '#be123c', '#7f1d1d'];

  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2;
    const a1 = ((i + 1) / 8) * Math.PI * 2;
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, 122, a0, a1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(c, c, 24, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRouletteWheelTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  const pockets = 18;
  for (let i = 0; i < pockets; i++) {
    const a0 = (i / pockets) * Math.PI * 2;
    const a1 = ((i + 1) / pockets) * Math.PI * 2;
    ctx.fillStyle = i === 0 ? '#10b981' : i % 2 === 0 ? '#18181b' : '#be123c';
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, 120, a0, a1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(c, c, 36, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSlotScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b0610';
  ctx.fillRect(0, 0, 256, 160);

  const cols = ['#fbbf24', '#fb7185', '#34d399'];
  for (let i = 0; i < 3; i++) {
    const rx = 20 + i * 76;
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(rx, 24, 62, 112);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(rx, 24, 62, 112);

    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.arc(rx + 31, 80, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMemoryScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#140824';
  ctx.fillRect(0, 0, 256, 192);

  const cardColors = ['#fb7185', '#34d399', '#fbbf24', '#c084fc'];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const x = 18 + c * 56;
      const y = 26 + r * 74;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#5b21b6' : cardColors[(r * 4 + c) % 4];
      ctx.fillRect(x, y, 46, 62);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, 46, 62);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildCasinoBooths(): BoothsBuildResult {
  const group = new THREE.Group();
  const booths: BoothInstance[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  const shadowTex = trackTex(createContactShadowTexture());
  const wheelFaceTex = trackTex(createWheelFaceTexture());
  const rouletteTex = trackTex(createRouletteWheelTexture());
  const slotScreenTex = trackTex(createSlotScreenTexture());
  const memoryScreenTex = trackTex(createMemoryScreenTexture());

  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );

  const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2e120d, roughness: 0.55, metalness: 0.1 }));
  const crimsonLacquerMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x8f1131, roughness: 0.25, metalness: 0.15, clearcoat: 0.8 }),
  );
  const royalSapphireMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x1e3a8a, roughness: 0.28, metalness: 0.2, clearcoat: 0.75 }),
  );
  const amethystMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x5b21b6, roughness: 0.28, metalness: 0.2, clearcoat: 0.75 }),
  );
  const emeraldFeltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0b523e, roughness: 0.92, metalness: 0.02 }));
  const tealCabinetMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x0f766e, roughness: 0.25, metalness: 0.2, clearcoat: 0.7 }),
  );
  const goldTrimMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0xf4c44e, roughness: 0.2, metalness: 0.92, clearcoat: 0.3 }),
  );
  const whiteCandyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff5eb, roughness: 0.28, metalness: 0.05 }));

  const shadowDiscGeo = trackGeo(new THREE.CircleGeometry(1.75, 28));
  const ringGeo = trackGeo(new THREE.RingGeometry(2.05, 2.35, 48));
  const beaconGeo = trackGeo(new THREE.OctahedronGeometry(0.28, 0));

  for (const cfg of BOOTHS) {
    const root = new THREE.Group();
    root.position.set(cfg.x, cfg.baseY ?? 0, cfg.z);
    root.rotation.y = cfg.rotationY;

    const shadow = new THREE.Mesh(shadowDiscGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    root.add(shadow);

    const ringMaterial = trackMat(
      new THREE.MeshBasicMaterial({
        color: cfg.accentHex,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const ringMesh = new THREE.Mesh(ringGeo, ringMaterial);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.026;
    root.add(ringMesh);

    const screenMaterial = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: cfg.accentHex,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.1,
      }),
    );

    const beaconMaterial = trackMat(
      new THREE.MeshStandardMaterial({
        color: cfg.accentHex,
        emissive: cfg.accentHex,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.4,
      }),
    );

    let animatedPart: THREE.Object3D = new THREE.Group();
    let beaconHeight = 3.25;

    if (cfg.id === 'slots') {
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.28, 1.45)), darkWoodMat);
      plinth.position.y = 0.14;
      plinth.castShadow = true;
      root.add(plinth);

      const cabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 1.85, 1.1)), crimsonLacquerMat);
      cabinet.position.y = 1.2;
      cabinet.castShadow = true;
      root.add(cabinet);

      const topCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 0.82, 0.55, 20)), goldTrimMat);
      topCrown.position.y = 2.4;
      topCrown.castShadow = true;
      root.add(topCrown);

      screenMaterial.map = slotScreenTex;
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.22, 0.78)), screenMaterial);
      screen.position.set(0, 1.48, 0.56);
      root.add(screen);

      const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.9, 0.06)), goldTrimMat);
      bezel.position.set(0, 1.48, 0.525);
      root.add(bezel);

      const tray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.18, 0.28)), goldTrimMat);
      tray.position.set(0, 0.78, 0.64);
      root.add(tray);

      const leverPivot = new THREE.Group();
      leverPivot.position.set(0.88, 1.28, 0.1);
      const leverShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.78, 10)), goldTrimMat);
      leverShaft.position.y = 0.38;
      leverPivot.add(leverShaft);
      const leverKnob = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.14, 16, 16)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xff2a55, roughness: 0.15, metalness: 0.2 })),
      );
      leverKnob.position.y = 0.8;
      leverPivot.add(leverKnob);
      root.add(leverPivot);
      animatedPart = leverPivot;
      beaconHeight = 3.35;
    } else if (cfg.id === 'wheel') {
      const pedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.05, 1.25, 0.45, 24)), darkWoodMat);
      pedestal.position.y = 0.225;
      pedestal.castShadow = true;
      root.add(pedestal);

      const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 2.15, 0.45)), crimsonLacquerMat);
      pillar.position.set(0, 1.35, -0.25);
      pillar.castShadow = true;
      root.add(pillar);

      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(0, 1.9, 0.08);
      const wheelDiscMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xffffff, map: wheelFaceTex, roughness: 0.32, metalness: 0.18 }),
      );
      const wheelDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.08, 1.08, 0.16, 32)), [
        goldTrimMat,
        wheelDiscMat,
        goldTrimMat,
      ]);
      wheelDisc.rotation.x = Math.PI / 2;
      wheelDisc.castShadow = true;
      wheelGroup.add(wheelDisc);

      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.08, 0.08, 12, 36)), goldTrimMat);
      wheelGroup.add(rim);

      const hub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 16, 16)), goldTrimMat);
      hub.position.z = 0.1;
      wheelGroup.add(hub);

      root.add(wheelGroup);
      animatedPart = wheelGroup;

      const pointer = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.34, 8)), goldTrimMat);
      pointer.rotation.x = Math.PI;
      pointer.position.set(0, 3.12, 0.16);
      root.add(pointer);

      const podium = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.85, 0.55)), darkWoodMat);
      podium.position.set(0, 0.425, 0.65);
      root.add(podium);
      const podiumPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.08, 0.44)), screenMaterial);
      podiumPad.position.set(0, 0.88, 0.65);
      root.add(podiumPad);
      beaconHeight = 3.75;
    } else if (cfg.id === 'dice') {
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.85, 0.85, 16)), darkWoodMat);
      base.position.y = 0.425;
      base.castShadow = true;
      root.add(base);

      const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.32, 1.25, 0.24, 24)), goldTrimMat);
      rim.position.y = 0.96;
      rim.castShadow = true;
      root.add(rim);

      const felt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.18, 1.18, 0.26, 24)), emeraldFeltMat);
      felt.position.y = 0.98;
      felt.receiveShadow = true;
      root.add(felt);

      const diceCluster = new THREE.Group();
      diceCluster.position.set(0, 1.55, 0);
      const dieGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.42));
      const die1 = new THREE.Mesh(dieGeo, whiteCandyMat);
      die1.position.set(-0.28, 0.05, 0.08);
      die1.rotation.set(0.4, 0.6, 0.2);
      diceCluster.add(die1);

      const die2 = new THREE.Mesh(dieGeo, crimsonLacquerMat);
      die2.position.set(0.28, -0.04, -0.08);
      die2.rotation.set(-0.3, 0.2, 0.5);
      diceCluster.add(die2);

      const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.66, 0.035, 8, 28)), goldTrimMat);
      halo.rotation.x = Math.PI / 2;
      diceCluster.add(halo);

      root.add(diceCluster);
      animatedPart = diceCluster;

      const sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.24, 0.12)), screenMaterial);
      sign.position.set(0, 0.72, 1.02);
      root.add(sign);
      beaconHeight = 2.85;
    } else if (cfg.id === 'memory') {
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.3, 1.35)), darkWoodMat);
      base.position.y = 0.15;
      base.castShadow = true;
      root.add(base);

      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.8, 1.05)), crimsonLacquerMat);
      body.position.y = 1.2;
      body.castShadow = true;
      root.add(body);

      screenMaterial.map = memoryScreenTex;
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.24, 0.92)), screenMaterial);
      screen.position.set(0, 1.46, 0.54);
      root.add(screen);

      const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 1.04, 0.06)), goldTrimMat);
      bezel.position.set(0, 1.46, 0.505);
      root.add(bezel);

      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.16, 0.42)), darkWoodMat);
      deck.position.set(0, 0.88, 0.62);
      root.add(deck);

      const cardGroup = new THREE.Group();
      cardGroup.position.set(0, 2.48, 0);
      const card = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.72, 0.08)), goldTrimMat);
      cardGroup.add(card);
      const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.2, 0)), beaconMaterial);
      gem.position.z = 0.08;
      cardGroup.add(gem);
      root.add(cardGroup);
      animatedPart = cardGroup;
      beaconHeight = 3.45;
    } else if (cfg.id === 'blackjack') {
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.6, 0.9, 0.85, 16)), darkWoodMat);
      ped.position.y = 0.425;
      ped.castShadow = true;
      root.add(ped);

      const tableRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.22, 1.65)), darkWoodMat);
      tableRim.position.y = 0.96;
      tableRim.castShadow = true;
      root.add(tableRim);

      const felt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.24, 1.4)), emeraldFeltMat);
      felt.position.y = 0.98;
      root.add(felt);

      const cardShoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.24, 0.45)), goldTrimMat);
      cardShoe.position.set(-0.75, 1.2, -0.35);
      root.add(cardShoe);

      const cardFan = new THREE.Group();
      cardFan.position.set(0, 1.55, 0);
      const cGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.52, 0.04));
      const c1 = new THREE.Mesh(cGeo, whiteCandyMat);
      c1.position.x = -0.14;
      c1.rotation.z = 0.22;
      cardFan.add(c1);
      const c2 = new THREE.Mesh(cGeo, royalSapphireMat);
      c2.position.set(0.14, 0.04, 0.04);
      c2.rotation.z = -0.22;
      cardFan.add(c2);
      root.add(cardFan);
      animatedPart = cardFan;

      const sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.24, 0.1)), screenMaterial);
      sign.position.set(0, 0.72, 0.86);
      root.add(sign);
      beaconHeight = 2.85;
    } else if (cfg.id === 'roulette') {
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.95, 0.82, 18)), darkWoodMat);
      ped.position.y = 0.41;
      ped.castShadow = true;
      root.add(ped);

      const basin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.36, 1.24, 0.28, 28)), darkWoodMat);
      basin.position.y = 0.96;
      basin.castShadow = true;
      root.add(basin);

      const goldRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.32, 0.07, 10, 32)), goldTrimMat);
      goldRim.rotation.x = Math.PI / 2;
      goldRim.position.y = 1.1;
      root.add(goldRim);

      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(0, 1.12, 0);
      const rMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: rouletteTex, roughness: 0.3 }));
      const rDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 0.08, 28)), rMat);
      wheelGroup.add(rDisc);

      const turret = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.45, 12)), goldTrimMat);
      turret.position.y = 0.24;
      wheelGroup.add(turret);
      root.add(wheelGroup);
      animatedPart = wheelGroup;

      const sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.24, 0.12)), screenMaterial);
      sign.position.set(0, 0.7, 1.15);
      root.add(sign);
      beaconHeight = 2.75;
    } else if (cfg.id === 'chest') {
      const dais = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 0.55, 1.35)), darkWoodMat);
      dais.position.y = 0.275;
      dais.castShadow = true;
      root.add(dais);

      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 0.1, 1.45)), goldTrimMat);
      trim.position.y = 0.58;
      root.add(trim);

      const chestBodyGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.36, 0.42));
      const chestLidGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.56, 12, 1, false, 0, Math.PI));
      for (let c = -1; c <= 1; c++) {
        const cx = c * 0.72;
        const body = new THREE.Mesh(chestBodyGeo, crimsonLacquerMat);
        body.position.set(cx, 0.82, 0);
        body.castShadow = true;
        root.add(body);

        const lid = new THREE.Mesh(chestLidGeo, goldTrimMat);
        lid.rotation.z = Math.PI / 2;
        lid.position.set(cx, 1.0, 0);
        root.add(lid);
      }

      const crown = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.26, 0)), goldTrimMat);
      crown.position.set(0, 1.68, 0);
      root.add(crown);
      animatedPart = crown;
      beaconHeight = 2.85;
    } else if (cfg.id === 'plinko') {
      // Tall Saphir Plinko Pegboard Booth
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.35, 1.35)), darkWoodMat);
      base.position.y = 0.175;
      base.castShadow = true;
      root.add(base);

      const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 2.25, 0.35)), royalSapphireMat);
      board.position.set(0, 1.48, -0.1);
      board.castShadow = true;
      root.add(board);

      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 2.38, 0.24)), goldTrimMat);
      frame.position.set(0, 1.48, -0.16);
      root.add(frame);

      const pegGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 8));
      for (let row = 0; row < 4; row++) {
        for (let col = -row; col <= row; col++) {
          const peg = new THREE.Mesh(pegGeo, goldTrimMat);
          peg.position.set(col * 0.18, 2.15 - row * 0.36, 0.12);
          root.add(peg);
        }
      }

      const ballDrop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 14, 14)), beaconMaterial);
      ballDrop.position.set(0, 2.45, 0.18);
      root.add(ballDrop);
      animatedPart = ballDrop;
      beaconHeight = 3.45;
    } else if (cfg.id === 'mines') {
      // Ruby Minesweeper 3x3 Pedestal Table
      const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.78, 1.55)), darkWoodMat);
      ped.position.y = 0.39;
      ped.castShadow = true;
      root.add(ped);

      const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.12, 1.7)), goldTrimMat);
      rim.position.y = 0.84;
      root.add(rim);

      const tileGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.12, 0.42));
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const tile = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? crimsonLacquerMat : amethystMat);
          tile.position.set(c * 0.5, 0.96, r * 0.48);
          root.add(tile);
        }
      }

      const bombOrb = new THREE.Group();
      bombOrb.position.set(0, 1.65, 0);
      const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.3, 1)), crimsonLacquerMat);
      bombOrb.add(orb);
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.04, 8, 24)), goldTrimMat);
      ring.rotation.x = Math.PI / 2;
      bombOrb.add(ring);
      root.add(bombOrb);
      animatedPart = bombOrb;
      beaconHeight = 2.95;
    } else if (cfg.id === 'crash') {
      // Topaz Candy Rocket Launchpad
      const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.3, 0.4, 20)), darkWoodMat);
      pad.position.y = 0.2;
      pad.castShadow = true;
      root.add(pad);

      const padRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.08, 0.07, 8, 28)), goldTrimMat);
      padRing.rotation.x = Math.PI / 2;
      padRing.position.y = 0.42;
      root.add(padRing);

      const gantry = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 2.2, 0.24)), goldTrimMat);
      gantry.position.set(-0.68, 1.4, -0.35);
      root.add(gantry);

      const rocket = new THREE.Group();
      rocket.position.set(0, 1.55, 0);
      const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 1.1, 16)), crimsonLacquerMat);
      rocket.add(body);
      const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.55, 16)), goldTrimMat);
      nose.position.y = 0.82;
      rocket.add(nose);
      const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.45, 12)), beaconMaterial);
      flame.rotation.x = Math.PI;
      flame.position.y = -0.72;
      rocket.add(flame);
      root.add(rocket);
      animatedPart = rocket;
      beaconHeight = 3.55;
    } else if (cfg.id === 'rps') {
      // Amethyst Duel Arena Table
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.95, 0.85, 18)), darkWoodMat);
      ped.position.y = 0.425;
      ped.castShadow = true;
      root.add(ped);

      const top = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.25, 1.2, 0.22, 24)), amethystMat);
      top.position.y = 0.96;
      root.add(top);

      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.24, 0.06, 8, 28)), goldTrimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.07;
      root.add(rim);

      const duelGroup = new THREE.Group();
      duelGroup.position.set(0, 1.62, 0);
      const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.22, 0)), goldTrimMat);
      rock.position.set(-0.42, 0, 0);
      duelGroup.add(rock);
      const wafer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.4, 0.08)), whiteCandyMat);
      wafer.position.set(0, 0.14, 0);
      duelGroup.add(wafer);
      const blade = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), crimsonLacquerMat);
      blade.position.set(0.42, 0, 0);
      duelGroup.add(blade);
      root.add(duelGroup);
      animatedPart = duelGroup;
      beaconHeight = 2.95;
    } else if (cfg.id === 'tower') {
      // Sanctuary Golden Imperial Stairway Monument
      const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.45, 1.7)), darkWoodMat);
      step1.position.y = 0.225;
      step1.castShadow = true;
      root.add(step1);

      const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.45, 1.35)), crimsonLacquerMat);
      step2.position.y = 0.675;
      step2.castShadow = true;
      root.add(step2);

      const step3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.45, 1.0)), goldTrimMat);
      step3.position.y = 1.125;
      step3.castShadow = true;
      root.add(step3);

      const spire = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.85, 0.65)), goldTrimMat);
      spire.position.y = 1.78;
      root.add(spire);

      const crown = new THREE.Group();
      crown.position.set(0, 2.55, 0);
      const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.34, 0)), beaconMaterial);
      crown.add(gem);
      const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.045, 8, 28)), goldTrimMat);
      halo.rotation.x = Math.PI / 2;
      crown.add(halo);
      root.add(crown);
      animatedPart = crown;
      beaconHeight = 3.65;
    } else if (cfg.id === 'war') {
      // Table de duel octogonale « Guerre Sucrée »
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.6, 0.9, 0.85, 16)), darkWoodMat);
      ped.position.y = 0.425;
      ped.castShadow = true;
      root.add(ped);

      const tableRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.35, 1.35, 0.22, 8)), crimsonLacquerMat);
      tableRim.position.y = 0.98;
      tableRim.castShadow = true;
      root.add(tableRim);

      const felt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.14, 1.14, 0.24, 8)), trackMat(new THREE.MeshStandardMaterial({ color: 0x9d174d, roughness: 0.92 })));
      felt.position.y = 1.0;
      root.add(felt);

      const cardFan = new THREE.Group();
      cardFan.position.set(0, 1.6, 0);
      const warCardGeo = trackGeo(new THREE.BoxGeometry(0.4, 0.56, 0.05));
      const warC1 = new THREE.Mesh(warCardGeo, whiteCandyMat);
      warC1.position.x = -0.16;
      warC1.rotation.z = 0.3;
      cardFan.add(warC1);
      const warC2 = new THREE.Mesh(warCardGeo, trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.3 })));
      warC2.position.set(0.18, 0.05, 0.04);
      warC2.rotation.z = -0.3;
      cardFan.add(warC2);
      const warGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 0)), beaconMaterial);
      warGem.position.y = 0.34;
      cardFan.add(warGem);
      root.add(cardFan);
      animatedPart = cardFan;

      const sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.24, 0.1)), screenMaterial);
      sign.position.set(0, 0.72, 1.1);
      root.add(sign);
      beaconHeight = 2.9;
    } else if (cfg.id === 'arcade') {
      // Borne d'arcade rétro « Éclair Réflexe »
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.35, 1.15)), darkWoodMat);
      base.position.y = 0.175;
      base.castShadow = true;
      root.add(base);

      const cabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 1.95, 0.95)), tealCabinetMat);
      cabinet.position.y = 1.32;
      cabinet.castShadow = true;
      root.add(cabinet);

      const marquee = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.14, 0.4, 0.3)), goldTrimMat);
      marquee.position.set(0, 2.4, 0.1);
      root.add(marquee);

      screenMaterial.map = slotScreenTex;
      const angledScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.95, 0.7)), screenMaterial);
      angledScreen.position.set(0, 1.78, 0.42);
      angledScreen.rotation.x = -0.28;
      root.add(angledScreen);

      const controlPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.14, 0.5)), goldTrimMat);
      controlPanel.position.set(0, 1.28, 0.6);
      root.add(controlPanel);
      const joystick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 8)), crimsonLacquerMat);
      joystick.position.set(-0.22, 1.48, 0.6);
      root.add(joystick);
      const btn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 12)), beaconMaterial);
      btn.position.set(0.2, 1.37, 0.6);
      root.add(btn);

      const flasher = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.2, 0)), beaconMaterial);
      flasher.position.set(0, 2.85, 0.1);
      root.add(flasher);
      animatedPart = flasher;
      beaconHeight = 3.5;
    } else if (cfg.id === 'poker') {
      // Table de poker « Main Royale » avec tapis violet & jetons
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.95, 0.85, 16)), darkWoodMat);
      ped.position.y = 0.425;
      ped.castShadow = true;
      root.add(ped);

      const felt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.3, 1.3, 0.22, 20)), trackMat(new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.92 })));
      felt.position.y = 1.0;
      root.add(felt);

      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.3, 0.08, 10, 28)), goldTrimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.1;
      root.add(rim);

      const chipColors = [0xfbbf24, 0xf472b6, 0x38bdf8, 0x34d399];
      for (let c = 0; c < 4; c++) {
        const stack = new THREE.Group();
        const a = (c / 4) * Math.PI * 2 + 0.5;
        stack.position.set(Math.cos(a) * 0.78, 1.14, Math.sin(a) * 0.78);
        for (let chip = 0; chip < 5; chip++) {
          const chipMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 12)), trackMat(new THREE.MeshStandardMaterial({ color: chipColors[c], roughness: 0.4 })));
          chipMesh.position.y = chip * 0.04;
          stack.add(chipMesh);
        }
        root.add(stack);
        if (c === 0) animatedPart = stack;
      }

      const handFan = new THREE.Group();
      handFan.position.set(0, 1.35, 0.3);
      const pokerCardGeo = trackGeo(new THREE.BoxGeometry(0.3, 0.44, 0.04));
      for (let p = 0; p < 3; p++) {
        const card = new THREE.Mesh(pokerCardGeo, p === 1 ? amethystMat : whiteCandyMat);
        card.position.set((p - 1) * 0.18, 0, 0);
        card.rotation.z = (p - 1) * 0.3;
        card.rotation.x = 0.2;
        handFan.add(card);
      }
      root.add(handFan);

      const sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.24, 0.1)), screenMaterial);
      sign.position.set(0, 0.74, 1.15);
      root.add(sign);
      beaconHeight = 2.9;
    } else if (cfg.id === 'craps') {
      // Table de Craps Impérial : bassin feutre rubis avec rebord doré & dés jumeaux flottants
      const tub = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 0.85, 1.5)), darkWoodMat);
      tub.position.y = 0.425;
      tub.castShadow = true;
      root.add(tub);

      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.26, 1.65)), crimsonLacquerMat);
      rail.position.y = 0.96;
      root.add(rail);

      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.56, 0.08, 1.7)), goldTrimMat);
      trim.position.y = 1.1;
      root.add(trim);

      const felt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.05, 1.25)), trackMat(new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.9 })));
      felt.position.y = 0.92;
      root.add(felt);

      const dicePair = new THREE.Group();
      dicePair.position.set(0, 1.48, 0);
      const crapsDieGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.32));
      for (const s of [-0.26, 0.26]) {
        const die = new THREE.Mesh(crapsDieGeo, goldTrimMat);
        die.position.set(s, Math.abs(s) * 0.2, s * 0.3);
        die.rotation.set(0.4, 0.6, 0.2);
        dicePair.add(die);
      }
      root.add(dicePair);
      animatedPart = dicePair;
      beaconHeight = 2.9;
    } else if (cfg.id === 'baccarat') {
      // Table de Baccarat « Diamant Céleste » : demi-lune saphir & cristal diamant en rotation
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 1.0, 0.85, 16)), darkWoodMat);
      ped.position.y = 0.425;
      ped.castShadow = true;
      root.add(ped);

      const top = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.32, 1.32, 0.18, 20)), trackMat(new THREE.MeshStandardMaterial({ color: 0x0c4a6e, roughness: 0.88 })));
      top.position.y = 0.96;
      root.add(top);

      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.32, 0.075, 10, 28)), goldTrimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.05;
      root.add(rim);

      const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.22, 0.34)), darkWoodMat);
      shoe.position.set(0.62, 1.15, -0.3);
      shoe.rotation.y = -0.35;
      root.add(shoe);

      const diamond = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), beaconMaterial);
      diamond.position.set(0, 1.55, 0);
      root.add(diamond);
      animatedPart = diamond;
      beaconHeight = 2.95;
    } else if (cfg.id === 'claw') {
      // Grue Néon « Pince Dorée » : vitrine vitrée, capsules colorées & grappin oscillant
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.82, 1.45)), trackMat(new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.45 })));
      base.position.y = 0.41;
      base.castShadow = true;
      root.add(base);

      const pillarGeo = trackGeo(new THREE.BoxGeometry(0.12, 1.5, 0.12));
      for (const px of [-0.82, 0.82]) {
        for (const pz of [-0.62, 0.62]) {
          const p = new THREE.Mesh(pillarGeo, goldTrimMat);
          p.position.set(px, 1.55, pz);
          root.add(p);
        }
      }
      const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.32, 1.52)), amethystMat);
      canopy.position.y = 2.42;
      root.add(canopy);

      const capGeo = trackGeo(new THREE.SphereGeometry(0.16, 10, 10));
      const capColors = [0xfde047, 0xfb7185, 0x38bdf8, 0xc084fc];
      for (let k = 0; k < 4; k++) {
        const cap = new THREE.Mesh(capGeo, trackMat(new THREE.MeshStandardMaterial({ color: capColors[k], roughness: 0.25 })));
        cap.position.set(-0.48 + k * 0.32, 0.96, (k % 2 === 0 ? 0.15 : -0.15));
        root.add(cap);
      }

      const crane = new THREE.Group();
      crane.position.set(0, 1.85, 0);
      const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 8)), goldTrimMat);
      rod.position.y = 0.12;
      crane.add(rod);
      const clawHead = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.24, 4)), goldTrimMat);
      clawHead.position.y = -0.18;
      crane.add(clawHead);
      root.add(crane);
      animatedPart = crane;
      beaconHeight = 3.4;
    } else if (cfg.id === 'racebet') {
      // Totalisateur « Pari Sucré » : pupitre avec double écran de cotes
      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 1.05, 1.15)), darkWoodMat);
      desk.position.y = 0.525;
      desk.castShadow = true;
      root.add(desk);

      const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.14, 1.3)), goldTrimMat);
      deskTop.position.y = 1.14;
      root.add(deskTop);

      const toteFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 1.5, 0.14)), darkWoodMat);
      toteFrame.position.set(0, 2.0, -0.1);
      root.add(toteFrame);
      screenMaterial.map = slotScreenTex;
      const toteScreenL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.85, 1.2)), screenMaterial);
      toteScreenL.position.set(-0.5, 2.0, 0.02);
      root.add(toteScreenL);
      const toteScreenR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.85, 1.2)), screenMaterial);
      toteScreenR.position.set(0.5, 2.0, 0.02);
      root.add(toteScreenR);

      const oddsWheel = new THREE.Group();
      oddsWheel.position.set(0, 1.5, 0.55);
      const oddsDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 12)), trackMat(new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.4 })));
      oddsDisc.rotation.x = Math.PI / 2;
      oddsWheel.add(oddsDisc);
      const oddsPointer = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.28, 6)), goldTrimMat);
      oddsPointer.position.set(0, 0.55, 0);
      oddsWheel.add(oddsPointer);
      root.add(oddsWheel);
      animatedPart = oddsWheel;

      const ticketRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.1, 0.3)), goldTrimMat);
      ticketRail.position.set(0, 1.28, 0.68);
      root.add(ticketRail);
      beaconHeight = 3.3;
    } else {
      // Shared Cabinet Base for hilow, scratch, cups, keno, coinflip
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.3, 1.3)), darkWoodMat);
      base.position.y = 0.15;
      base.castShadow = true;
      root.add(base);

      const cabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 1.8, 1.0)), tealCabinetMat);
      cabinet.position.y = 1.2;
      cabinet.castShadow = true;
      root.add(cabinet);

      const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.96, 0.08)), goldTrimMat);
      bezel.position.set(0, 1.45, 0.51);
      root.add(bezel);

      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.12, 0.82)), screenMaterial);
      screen.position.set(0, 1.45, 0.56);
      root.add(screen);

      if (cfg.id === 'scratch') {
        const ticket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.45, 0.08)), goldTrimMat);
        ticket.position.set(0, 2.35, 0.12);
        root.add(ticket);
        animatedPart = ticket;
      } else if (cfg.id === 'cups') {
        const bellGroup = new THREE.Group();
        bellGroup.position.set(0, 2.35, 0);
        const bellGeo = trackGeo(new THREE.ConeGeometry(0.22, 0.42, 14));
        for (let k = -1; k <= 1; k++) {
          const bell = new THREE.Mesh(bellGeo, goldTrimMat);
          bell.position.set(k * 0.44, 0, 0.1);
          bellGroup.add(bell);
        }
        root.add(bellGroup);
        animatedPart = bellGroup;
      } else if (cfg.id === 'keno') {
        const ballGroup = new THREE.Group();
        ballGroup.position.set(0, 2.35, 0);
        const ballGeo = trackGeo(new THREE.SphereGeometry(0.16, 12, 12));
        for (let k = -1; k <= 1; k++) {
          const ball = new THREE.Mesh(ballGeo, beaconMaterial);
          ball.position.set(k * 0.36, 0, 0.1);
          ballGroup.add(ball);
        }
        root.add(ballGroup);
        animatedPart = ballGroup;
      } else if (cfg.id === 'coinflip') {
        const coin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 24)), goldTrimMat);
        coin.rotation.x = Math.PI / 2;
        coin.position.set(0, 2.55, 0);
        root.add(coin);
        animatedPart = coin;
      } else {
        const spinner = new THREE.Group();
        spinner.position.set(0, 2.48, 0);
        const arrowUp = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.36, 4)), goldTrimMat);
        arrowUp.position.y = 0.2;
        spinner.add(arrowUp);
        const arrowDown = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.36, 4)), crimsonLacquerMat);
        arrowDown.rotation.x = Math.PI;
        arrowDown.position.y = -0.2;
        spinner.add(arrowDown);
        root.add(spinner);
        animatedPart = spinner;
      }
      beaconHeight = 3.4;
    }

    const beaconMesh = new THREE.Mesh(beaconGeo, beaconMaterial);
    beaconMesh.position.set(0, beaconHeight, 0);
    root.add(beaconMesh);

    group.add(root);
    booths.push({
      config: cfg,
      root,
      ringMesh,
      beaconMesh,
      animatedPart,
      screenMaterial,
      ringMaterial,
      beaconMaterial,
    });
  }

  return { group, booths, disposables };
}

export function updateBoothAnimations(
  booths: BoothInstance[],
  elapsed: number,
  activeBoothId: MiniGameId | null,
): void {
  for (let i = 0; i < booths.length; i++) {
    const b = booths[i];
    const isNear = b.config.id === activeBoothId;

    if (b.config.id === 'wheel') {
      b.animatedPart.rotation.z = elapsed * (isNear ? 1.15 : 0.45);
    } else if (b.config.id === 'roulette') {
      b.animatedPart.rotation.y = elapsed * (isNear ? 1.9 : 0.85);
    } else if (b.config.id === 'dice') {
      b.animatedPart.rotation.y = elapsed * (isNear ? 1.4 : 0.7);
      b.animatedPart.position.y = 1.55 + Math.sin(elapsed * 2.4) * 0.08;
    } else if (b.config.id === 'plinko') {
      b.animatedPart.position.x = Math.sin(elapsed * 2.2) * 0.42;
      b.animatedPart.position.y = 2.45 - Math.abs(Math.sin(elapsed * 3.1)) * 0.95;
    } else if (b.config.id === 'crash') {
      b.animatedPart.position.y = 1.55 + Math.sin(elapsed * 2.6) * 0.16;
      b.animatedPart.rotation.y = elapsed * 1.1;
    } else if (b.config.id === 'tower') {
      b.animatedPart.position.y = 2.55 + Math.sin(elapsed * 2.2) * 0.1;
      b.animatedPart.rotation.y = elapsed * 1.4;
    } else if (b.config.id === 'chest') {
      b.animatedPart.rotation.y = elapsed * 1.4;
      b.animatedPart.position.y = 1.68 + Math.sin(elapsed * 2.8) * 0.09;
    } else if (b.config.id === 'slots') {
      b.animatedPart.rotation.x = Math.sin(elapsed * 1.8) * (isNear ? 0.25 : 0.08);
    } else if (b.config.id === 'war') {
      b.animatedPart.rotation.y = elapsed * (isNear ? 1.7 : 0.8);
      b.animatedPart.position.y = 1.6 + Math.sin(elapsed * 2.2) * 0.06;
    } else if (b.config.id === 'arcade') {
      b.animatedPart.rotation.y = elapsed * 2.1;
      b.animatedPart.scale.setScalar(isNear ? 1.3 : 1.0);
    } else if (b.config.id === 'poker') {
      b.animatedPart.position.y = 1.14 + Math.sin(elapsed * 3.0) * 0.05;
    } else if (b.config.id === 'craps') {
      b.animatedPart.rotation.y = elapsed * (isNear ? 2.2 : 1.0);
      b.animatedPart.position.y = 1.48 + Math.sin(elapsed * 2.8) * 0.08;
    } else if (b.config.id === 'baccarat') {
      b.animatedPart.rotation.y = elapsed * (isNear ? 2.4 : 1.1);
      b.animatedPart.position.y = 1.55 + Math.sin(elapsed * 2.5) * 0.09;
    } else if (b.config.id === 'claw') {
      b.animatedPart.position.x = Math.sin(elapsed * 2.1) * 0.45;
      b.animatedPart.position.y = 1.82 + Math.sin(elapsed * 3.2) * 0.08;
    } else if (b.config.id === 'racebet') {
      b.animatedPart.rotation.y = elapsed * (isNear ? 2.8 : 1.3);
    } else {
      b.animatedPart.rotation.y = elapsed * (isNear ? 1.9 : 0.95);
    }

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5 + i);
    b.ringMaterial.opacity = isNear ? 0.72 + pulse * 0.22 : 0.22 + pulse * 0.08;
    const ringScale = isNear ? 1.07 + pulse * 0.05 : 1.0;
    b.ringMesh.scale.set(ringScale, ringScale, 1);

    b.beaconMesh.rotation.y = elapsed * (isNear ? 2.8 : 1.2);
    const bScale = isNear ? 1.25 : 0.9;
    b.beaconMesh.scale.setScalar(bScale);
    b.beaconMaterial.emissiveIntensity = isNear ? 1.6 : 0.7;
    b.screenMaterial.emissiveIntensity = isNear ? 0.75 : 0.3;
  }
}
