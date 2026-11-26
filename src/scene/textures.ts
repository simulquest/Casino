import * as THREE from 'three';

/**
 * Procedural CanvasTextures for the Candy Casino hall (zero external URLs).
 */

export interface CasinoTextureSet {
  carpetColor: THREE.CanvasTexture;
  carpetBump: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  woodRoughness: THREE.CanvasTexture;
  wallColor: THREE.CanvasTexture;
  ceilingColor: THREE.CanvasTexture;
  medallionColor: THREE.CanvasTexture;
  paintings: THREE.CanvasTexture[];
  dispose: () => void;
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createCarpetTextures(maxAnisotropy: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  // Rich royal crimson velvet base
  const grad = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size * 0.72);
  grad.addColorStop(0, '#780f27');
  grad.addColorStop(1, '#500819');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle woven velvet micro-dots
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % size;
    const y = (i * 139) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,215,140,0.035)' : 'rgba(20,0,5,0.12)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Ornate golden diamond filigree lattice
  ctx.strokeStyle = 'rgba(245, 196, 81, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size, size / 2);
  ctx.lineTo(size / 2, size);
  ctx.lineTo(0, size / 2);
  ctx.closePath();
  ctx.stroke();

  // Inner golden scroll rosette
  ctx.strokeStyle = 'rgba(255, 224, 130, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 108, 0, Math.PI * 2);
  ctx.stroke();

  // Candy diamond centerpiece inside carpet tile
  ctx.fillStyle = 'rgba(217, 155, 38, 0.35)';
  ctx.beginPath();
  ctx.moveTo(size / 2, size / 2 - 58);
  ctx.lineTo(size / 2 + 58, size / 2);
  ctx.lineTo(size / 2, size / 2 + 58);
  ctx.lineTo(size / 2 - 58, size / 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 232, 165, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Corner fleurons
  const corners = [
    [0, 0],
    [size, 0],
    [0, size],
    [size, size],
  ];
  for (const [cx, cy] of corners) {
    ctx.strokeStyle = 'rgba(245, 196, 81, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 70, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bump canvas
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const v = 115 + (((x * 13 + y * 29) % 27));
      bCtx.fillStyle = `rgb(${v},${v},${v})`;
      bCtx.fillRect(x, y, 4, 4);
    }
  }
  bCtx.strokeStyle = '#d4d4d4';
  bCtx.lineWidth = 3;
  bCtx.beginPath();
  bCtx.arc(128, 128, 54, 0, Math.PI * 2);
  bCtx.stroke();

  return {
    color: configureColorTexture(colorCanvas, maxAnisotropy, 9, 6),
    bump: configureDataTexture(bumpCanvas, maxAnisotropy, 9, 6),
  };
}

function createWoodTextures(maxAnisotropy: number): {
  color: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#331710';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const tone = Math.sin(y * 0.18) * 10 + Math.cos(y * 0.05) * 8;
    const r = Math.max(20, Math.min(85, Math.round(54 + tone)));
    const g = Math.max(10, Math.min(45, Math.round(24 + tone * 0.45)));
    const b = Math.max(8, Math.min(35, Math.round(16 + tone * 0.3)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, size, 2);
  }

  // Plank grooves
  ctx.fillStyle = '#1b0a06';
  for (let x = 0; x < size; x += 64) {
    ctx.fillRect(x, 0, 2, size);
  }

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#7a7a7a';
  rCtx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) {
    const val = 105 + Math.round(Math.sin(y * 0.25) * 24);
    rCtx.fillStyle = `rgb(${val},${val},${val})`;
    rCtx.fillRect(0, y, size, 2);
  }

  return {
    color: configureColorTexture(canvas, maxAnisotropy, 4, 2),
    roughness: configureDataTexture(rCanvas, maxAnisotropy, 4, 2),
  };
}

function createWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3d0b18';
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical damask stripes
  ctx.fillStyle = 'rgba(20, 3, 8, 0.28)';
  for (let x = 0; x < size; x += 32) {
    ctx.fillRect(x, 0, 14, size);
  }

  // Delicate gold pinstripe accents
  ctx.fillStyle = 'rgba(229, 178, 72, 0.16)';
  for (let x = 14; x < size; x += 32) {
    ctx.fillRect(x, 0, 2, size);
  }

  return configureColorTexture(canvas, maxAnisotropy, 8, 2);
}

function createCeilingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e0810';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(218, 165, 62, 0.42)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.strokeStyle = 'rgba(218, 165, 62, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  return configureColorTexture(canvas, maxAnisotropy, 6, 4);
}

function createMedallionTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer dark gold disc
  ctx.fillStyle = '#3c0916';
  ctx.beginPath();
  ctx.arc(c, c, 248, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#f5c451';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(c, c, 238, 0, Math.PI * 2);
  ctx.stroke();

  // Candy peppermint radial ring
  const segments = 16;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(245, 196, 81, 0.25)' : 'rgba(190, 18, 60, 0.35)';
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, 215, a0, a1);
    ctx.closePath();
    ctx.fill();
  }

  // Inner emblem circle
  ctx.fillStyle = '#29050f';
  ctx.beginPath();
  ctx.arc(c, c, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Stylized wrapped candy silhouette in center
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.ellipse(c, c, 52, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(c - 48, c);
  ctx.lineTo(c - 84, c - 26);
  ctx.lineTo(c - 84, c + 26);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(c + 48, c);
  ctx.lineTo(c + 84, c - 26);
  ctx.lineTo(c + 84, c + 26);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createPaintingTexture(variant: number, maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const palettes = [
    ['#2a0612', '#fbbf24', '#fb7185', '#fef3c7'],
    ['#0b1f1c', '#fbbf24', '#34d399', '#d1fae5'],
    ['#1e0a2b', '#fbbf24', '#c084fc', '#f5d0fe'],
    ['#291105', '#fbbf24', '#fb923c', '#ffedd5'],
  ];
  const [bg, gold, accent, light] = palettes[variant % palettes.length];

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, '#120308');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Art-deco sunburst rays
  ctx.save();
  ctx.translate(w / 2, h / 2);
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.14)' : 'rgba(255,255,255,0.03)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-18, -190);
    ctx.lineTo(18, -190);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Motif per variant
  if (variant % 4 === 0) {
    // Lollipop Crown
    ctx.strokeStyle = gold;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(w / 2, 175);
    ctx.lineTo(w / 2, 275);
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w / 2, 125, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = light;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, 125, 36, 0, Math.PI * 1.5);
    ctx.stroke();
  } else if (variant % 4 === 1) {
    // Golden Lucky Diamond & Mint Candy
    ctx.strokeStyle = gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 48);
    ctx.lineTo(w - 46, h / 2);
    ctx.lineTo(w / 2, h - 48);
    ctx.lineTo(46, h / 2);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant % 4 === 2) {
    // Abstract Candy Ribbons
    ctx.strokeStyle = accent;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 20, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 + 28, 46, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Golden Crown Silhouette
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(58, 210);
    ctx.lineTo(68, 105);
    ctx.lineTo(106, 155);
    ctx.lineTo(w / 2, 85);
    ctx.lineTo(150, 155);
    ctx.lineTo(188, 105);
    ctx.lineTo(198, 210);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w / 2, 175, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner painted gold border
  ctx.strokeStyle = gold;
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createCasinoTextures(maxAnisotropy: number): CasinoTextureSet {
  const carpet = createCarpetTextures(maxAnisotropy);
  const wood = createWoodTextures(maxAnisotropy);
  const wallColor = createWallTexture(maxAnisotropy);
  const ceilingColor = createCeilingTexture(maxAnisotropy);
  const medallionColor = createMedallionTexture(maxAnisotropy);
  const paintings = [0, 1, 2, 3].map((i) => createPaintingTexture(i, maxAnisotropy));

  return {
    carpetColor: carpet.color,
    carpetBump: carpet.bump,
    woodColor: wood.color,
    woodRoughness: wood.roughness,
    wallColor,
    ceilingColor,
    medallionColor,
    paintings,
    dispose: () => {
      carpet.color.dispose();
      carpet.bump.dispose();
      wood.color.dispose();
      wood.roughness.dispose();
      wallColor.dispose();
      ceilingColor.dispose();
      medallionColor.dispose();
      paintings.forEach((p) => p.dispose());
    },
  };
}
