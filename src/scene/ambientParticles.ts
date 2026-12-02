import * as THREE from 'three';
import { ENTERABLE_INTERIORS, GARAGE_BOUNDS } from '../game/cityLayout';

function createSparkleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(255, 236, 170, 0.8)');
  grad.addColorStop(0.75, 'rgba(255, 196, 80, 0.18)');
  grad.addColorStop(1, 'rgba(255, 180, 60, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSnowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(241, 248, 255, 0.92)');
  grad.addColorStop(0.8, 'rgba(219, 234, 254, 0.35)');
  grad.addColorStop(1, 'rgba(219, 234, 254, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function isIndoorSnowExcluded(x: number, z: number): boolean {
  // Palais Candy Casino (salles intérieures z < 37.8)
  if (Math.abs(x) < 43.5 && z < 37.8) return true;
  // Garage Candy Motors
  if (
    x >= GARAGE_BOUNDS.minX - 0.3 &&
    x <= GARAGE_BOUNDS.maxX + 0.3 &&
    z >= GARAGE_BOUNDS.minZ - 0.3 &&
    z <= GARAGE_BOUNDS.maxZ + 0.3
  ) {
    return true;
  }
  // Bâtiments visitables de la ville
  for (let i = 0; i < ENTERABLE_INTERIORS.length; i++) {
    const b = ENTERABLE_INTERIORS[i];
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return true;
  }
  return false;
}

const AMBIENT_COUNT = 320;
const FOUNTAIN_COUNT = 120;
const TRAIL_COUNT = 48;
const SNOW_COUNT = 900;
const SNOW_BOX_HALF = 58;
const SNOW_BOX_SPAN = SNOW_BOX_HALF * 2;
const SNOW_MIN_Y = 0.25;
const SNOW_HEIGHT = 32;

const FOUNTAIN_HUBS = [
  { x: 0, z: 1.2 }, // Salon Central medallion
  { x: -35.8, z: 0 }, // Salon Royal · Ouest
  { x: 35.8, z: 0 }, // Salon Diamant · Est Fountain
  { x: -32, z: -28 }, // Salon Saphir · NW
  { x: -32, z: 28 }, // Salon Rubis · SW
  { x: 32, z: -28 }, // Salon Topaze · NE
  { x: 32, z: 28 }, // Salon Améthyste · SE
  { x: 0, z: -30 }, // Salon Impérial · Nord
  { x: 0, z: -53.8 }, // Salon d'Or · Sanctuaire
  { x: 0, z: 30 }, // Salon Émeraude · Sud
];

export class AmbientParticleSystem {
  public readonly group = new THREE.Group();
  private readonly spriteTex: THREE.CanvasTexture;
  private readonly snowTex: THREE.CanvasTexture;
  private readonly materials: THREE.Material[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];

  private readonly ambientPositions = new Float32Array(AMBIENT_COUNT * 3);
  private readonly ambientPhases = new Float32Array(AMBIENT_COUNT);
  private readonly ambientGeo: THREE.BufferGeometry;

  private readonly fountainPositions = new Float32Array(FOUNTAIN_COUNT * 3);
  private readonly fountainLifetimes = new Float32Array(FOUNTAIN_COUNT);
  private readonly fountainHubIdx = new Uint8Array(FOUNTAIN_COUNT);
  private readonly fountainGeo: THREE.BufferGeometry;

  private readonly trailPositions = new Float32Array(TRAIL_COUNT * 3);
  private readonly trailLife = new Float32Array(TRAIL_COUNT);
  private readonly trailGeo: THREE.BufferGeometry;
  private trailCursor = 0;
  private trailEmitTimer = 0;

  private readonly snowPositions = new Float32Array(SNOW_COUNT * 3);
  private readonly snowOffsetsX = new Float32Array(SNOW_COUNT);
  private readonly snowOffsetsZ = new Float32Array(SNOW_COUNT);
  private readonly snowRelY = new Float32Array(SNOW_COUNT);
  private readonly snowSpeeds = new Float32Array(SNOW_COUNT);
  private readonly snowPhases = new Float32Array(SNOW_COUNT);
  private readonly snowGeo: THREE.BufferGeometry;

  constructor() {
    this.spriteTex = createSparkleTexture();
    this.snowTex = createSnowTexture();

    const ambientPalette = [
      new THREE.Color(0xfde68a),
      new THREE.Color(0xfbbf24),
      new THREE.Color(0xfb7185),
      new THREE.Color(0x6ee7b7),
      new THREE.Color(0xf9a8d4),
    ];

    // --- 1. Ambient Motes distributed across all 10 salons (84m x 96m) ---
    const ambientColors = new Float32Array(AMBIENT_COUNT * 3);
    for (let i = 0; i < AMBIENT_COUNT; i++) {
      const i3 = i * 3;
      const hub = FOUNTAIN_HUBS[i % FOUNTAIN_HUBS.length];
      this.ambientPositions[i3] = hub.x + (Math.random() - 0.5) * 18;
      this.ambientPositions[i3 + 1] = 0.6 + Math.random() * 5.2;
      this.ambientPositions[i3 + 2] = hub.z + (Math.random() - 0.5) * 14;
      this.ambientPhases[i] = Math.random() * Math.PI * 2;

      const c = ambientPalette[i % ambientPalette.length];
      ambientColors[i3] = c.r;
      ambientColors[i3 + 1] = c.g;
      ambientColors[i3 + 2] = c.b;
    }

    this.ambientGeo = new THREE.BufferGeometry();
    this.ambientGeo.setAttribute('position', new THREE.BufferAttribute(this.ambientPositions, 3));
    this.ambientGeo.setAttribute('color', new THREE.BufferAttribute(ambientColors, 3));
    this.geometries.push(this.ambientGeo);

    const ambientMat = new THREE.PointsMaterial({
      size: 0.34,
      map: this.spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.materials.push(ambientMat);
    this.group.add(new THREE.Points(this.ambientGeo, ambientMat));

    // --- 2. Salon Centerpiece Rising Sparkles ---
    const fountainColors = new Float32Array(FOUNTAIN_COUNT * 3);
    for (let i = 0; i < FOUNTAIN_COUNT; i++) {
      this.fountainHubIdx[i] = i % FOUNTAIN_HUBS.length;
      this.fountainLifetimes[i] = Math.random();
      this.resetFountainParticle(i, Math.random());

      const c = ambientPalette[(i + 1) % ambientPalette.length];
      fountainColors[i * 3] = c.r;
      fountainColors[i * 3 + 1] = c.g;
      fountainColors[i * 3 + 2] = c.b;
    }

    this.fountainGeo = new THREE.BufferGeometry();
    this.fountainGeo.setAttribute('position', new THREE.BufferAttribute(this.fountainPositions, 3));
    this.fountainGeo.setAttribute('color', new THREE.BufferAttribute(fountainColors, 3));
    this.geometries.push(this.fountainGeo);

    const fountainMat = new THREE.PointsMaterial({
      size: 0.42,
      map: this.spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.materials.push(fountainMat);
    this.group.add(new THREE.Points(this.fountainGeo, fountainMat));

    // --- 3. Player Trail Sparkles ---
    for (let i = 0; i < TRAIL_COUNT; i++) {
      this.trailPositions[i * 3 + 1] = -20;
      this.trailLife[i] = 0;
    }
    this.trailGeo = new THREE.BufferGeometry();
    this.trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    this.geometries.push(this.trailGeo);

    const trailMat = new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.3,
      map: this.spriteTex,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.materials.push(trailMat);
    this.group.add(new THREE.Points(this.trailGeo, trailMat));

    // --- 4. Outdoor Winter Snowfall ---
    for (let i = 0; i < SNOW_COUNT; i++) {
      this.snowOffsetsX[i] = (Math.random() - 0.5) * SNOW_BOX_SPAN;
      this.snowOffsetsZ[i] = (Math.random() - 0.5) * SNOW_BOX_SPAN;
      this.snowRelY[i] = Math.random() * SNOW_HEIGHT;
      this.snowSpeeds[i] = 2.1 + Math.random() * 1.9;
      this.snowPhases[i] = Math.random() * Math.PI * 2;
      const i3 = i * 3;
      this.snowPositions[i3] = this.snowOffsetsX[i];
      this.snowPositions[i3 + 1] = SNOW_MIN_Y + this.snowRelY[i];
      this.snowPositions[i3 + 2] = 68 + this.snowOffsetsZ[i];
    }

    this.snowGeo = new THREE.BufferGeometry();
    this.snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    this.geometries.push(this.snowGeo);

    const snowMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.52,
      map: this.snowTex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.NormalBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.materials.push(snowMat);
    const snowPoints = new THREE.Points(this.snowGeo, snowMat);
    snowPoints.frustumCulled = false;
    this.group.add(snowPoints);
  }

  private resetFountainParticle(i: number, initialPhase = 0): void {
    const hub = FOUNTAIN_HUBS[this.fountainHubIdx[i]];
    const angle = i * 2.39996 + Math.random() * 0.5;
    const rad = 0.25 + Math.random() * 1.45;
    const i3 = i * 3;
    this.fountainPositions[i3] = hub.x + Math.cos(angle) * rad;
    this.fountainPositions[i3 + 1] = 0.35 + initialPhase * 3.4;
    this.fountainPositions[i3 + 2] = hub.z + Math.sin(angle) * rad;
    this.fountainLifetimes[i] = initialPhase;
  }

  public update(
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    playerMoving: boolean,
    boostMode = false,
    isOutdoors = false,
    playerY = 0,
  ): void {
    for (let i = 0; i < AMBIENT_COUNT; i++) {
      const i3 = i * 3;
      const phase = this.ambientPhases[i];
      this.ambientPositions[i3] += Math.sin(elapsed * 0.55 + phase) * 0.14 * dt;
      this.ambientPositions[i3 + 1] += 0.22 * dt;
      this.ambientPositions[i3 + 2] += Math.cos(elapsed * 0.45 + phase) * 0.14 * dt;
      if (this.ambientPositions[i3 + 1] > 6.2) {
        this.ambientPositions[i3 + 1] = 0.55;
      }
    }
    (this.ambientGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    for (let i = 0; i < FOUNTAIN_COUNT; i++) {
      this.fountainLifetimes[i] += dt * 0.42;
      if (this.fountainLifetimes[i] >= 1) {
        this.resetFountainParticle(i, 0);
      } else {
        const i3 = i * 3;
        this.fountainPositions[i3 + 1] += dt * 1.35;
        this.fountainPositions[i3] += Math.sin(elapsed * 2.1 + i) * 0.18 * dt;
      }
    }
    (this.fountainGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    if (playerMoving) {
      this.trailEmitTimer += dt;
      const emitInterval = boostMode ? 0.018 : 0.05;
      if (this.trailEmitTimer >= emitInterval) {
        this.trailEmitTimer = 0;
        const idx = this.trailCursor;
        this.trailCursor = (this.trailCursor + 1) % TRAIL_COUNT;
        const i3 = idx * 3;
        this.trailPositions[i3] = playerX + (Math.random() - 0.5) * (boostMode ? 0.65 : 0.42);
        this.trailPositions[i3 + 1] = 0.16 + Math.random() * (boostMode ? 0.42 : 0.18);
        this.trailPositions[i3 + 2] = playerZ + (Math.random() - 0.5) * (boostMode ? 0.65 : 0.42);
        this.trailLife[idx] = boostMode ? 0.95 : 0.75;
      }
    }

    for (let i = 0; i < TRAIL_COUNT; i++) {
      if (this.trailLife[i] > 0) {
        this.trailLife[i] -= dt;
        const i3 = i * 3;
        this.trailPositions[i3 + 1] += dt * 0.65;
        if (this.trailLife[i] <= 0) {
          this.trailPositions[i3 + 1] = -20;
        }
      }
    }
    (this.trailGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // --- 4. Snowfall outside (centered over Parvis when indoors so doorways see snow outside) ---
    const snowCenterX = isOutdoors ? playerX : 0;
    const snowCenterZ = isOutdoors ? playerZ : 74;
    const snowBaseY = isOutdoors ? Math.max(SNOW_MIN_Y, playerY - 10) : SNOW_MIN_Y;
    for (let i = 0; i < SNOW_COUNT; i++) {
      this.snowRelY[i] -= this.snowSpeeds[i] * dt;
      if (this.snowRelY[i] <= 0) {
        this.snowRelY[i] += SNOW_HEIGHT;
        this.snowOffsetsX[i] = (Math.random() - 0.5) * SNOW_BOX_SPAN;
        this.snowOffsetsZ[i] = (Math.random() - 0.5) * SNOW_BOX_SPAN;
      }
      const phase = this.snowPhases[i];
      const wx = snowCenterX + this.snowOffsetsX[i] + Math.sin(elapsed * 1.15 + phase) * 0.9;
      const wz = snowCenterZ + this.snowOffsetsZ[i] + Math.cos(elapsed * 0.95 + phase) * 0.75;
      const i3 = i * 3;
      if (isIndoorSnowExcluded(wx, wz)) {
        this.snowPositions[i3 + 1] = -40;
      } else {
        this.snowPositions[i3] = wx;
        this.snowPositions[i3 + 1] = snowBaseY + this.snowRelY[i];
        this.snowPositions[i3 + 2] = wz;
      }
    }
    (this.snowGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.spriteTex.dispose();
    this.snowTex.dispose();
  }
}
