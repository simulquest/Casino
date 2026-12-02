import { ICE_RINK_BOUNDS } from './cityLayout';
import { ObstacleBox, WalkableZone } from './config';

export type SkiRunId = 'noire' | 'rouge' | 'bleue';

export interface SkiRunConfig {
  id: SkiRunId;
  name: string;
  difficulty: 'Noire' | 'Rouge' | 'Bleue';
  halfWidth: number;
  accentCss: string;
}

export interface SkiRampConfig {
  id: string;
  name: string;
  runId: SkiRunId;
  x: number;
  halfW: number;
  zStart: number;
  zEnd: number;
  heightBoost: number;
}

export interface SkiSlalomGateConfig {
  id: string;
  runId: SkiRunId;
  order: number;
  x: number;
  z: number;
  halfW: number;
  color: 'red' | 'blue';
  reward: number;
}

export interface SkiRaceCheckpoint {
  id: string;
  x: number;
  z: number;
  halfW: number;
}

export interface SkiRacerConfig {
  id: string;
  name: string;
  suitColor: number;
  accentColor: number;
  skiColor: number;
  baseSpeed: number;
  laneOffset: number;
  weaveAmp: number;
  weaveFreq: number;
}

export const SKI_CONNECTOR_ZONE: WalkableZone = {
  id: 'ski-connector',
  label: 'Sentier du Mont Bonbon',
  minX: -176,
  maxX: -144.5,
  minZ: 92,
  maxZ: 112,
};

export const SKI_SLOPE_BOUNDS = {
  minX: -350,
  maxX: -170,
  minZ: -210,
  maxZ: 148,
  summitEndZ: -170,
  baseStartZ: 112,
  summitHeight: 62.0,
  baseHeight: 0.08,
};

export const SKI_SLOPE_ZONE: WalkableZone = {
  id: 'ski-slope',
  label: 'Grand Domaine · Mont Bonbon',
  minX: SKI_SLOPE_BOUNDS.minX,
  maxX: SKI_SLOPE_BOUNDS.maxX,
  minZ: SKI_SLOPE_BOUNDS.minZ,
  maxZ: SKI_SLOPE_BOUNDS.maxZ,
};

export const SKI_WALKABLE_ZONES: WalkableZone[] = [SKI_CONNECTOR_ZONE, SKI_SLOPE_ZONE];

export const SKI_RUNS: SkiRunConfig[] = [
  {
    id: 'noire',
    name: 'Piste Noire · Freeride des Cimes',
    difficulty: 'Noire',
    halfWidth: 21,
    accentCss: '#94a3b8',
  },
  {
    id: 'rouge',
    name: 'Piste Rouge · Grand Slalom',
    difficulty: 'Rouge',
    halfWidth: 24,
    accentCss: '#f43f5e',
  },
  {
    id: 'bleue',
    name: 'Piste Bleue · Boulevard des Sapins',
    difficulty: 'Bleue',
    halfWidth: 20,
    accentCss: '#38bdf8',
  },
];

export function getSkiSlopeNormalizedZ(z: number): number {
  const { summitEndZ, baseStartZ } = SKI_SLOPE_BOUNDS;
  return Math.max(0, Math.min(1, (z - summitEndZ) / (baseStartZ - summitEndZ)));
}

/**
 * Ligne médiane X de chacune des 3 pistes alpines en fonction de Z.
 */
export function getSkiRunCenterX(runId: SkiRunId, z: number): number {
  const t = getSkiSlopeNormalizedZ(z);
  if (runId === 'noire') {
    return -318 + Math.sin(t * Math.PI * 2.15) * 14;
  }
  if (runId === 'rouge') {
    return -254 + Math.sin(t * Math.PI * 2.8) * 13;
  }
  return -198 + Math.sin(t * Math.PI * 2.0 + 0.5) * 10;
}

/**
 * Identifie la piste la plus proche à une position (x, z) donnée.
 */
export function classifySkiRunAt(x: number, z: number): SkiRunConfig {
  let best = SKI_RUNS[1];
  let bestDist = Infinity;
  for (let i = 0; i < SKI_RUNS.length; i++) {
    const run = SKI_RUNS[i];
    const cx = getSkiRunCenterX(run.id, z);
    const d = Math.abs(x - cx);
    if (d < bestDist) {
      bestDist = d;
      best = run;
    }
  }
  return best;
}

export const SKI_RAMPS: SkiRampConfig[] = [
  // Piste Bleue (2 tremplins accessibles)
  {
    id: 'ramp-bleue-1',
    name: 'Tremplin des Sapins',
    runId: 'bleue',
    x: getSkiRunCenterX('bleue', -89),
    halfW: 7.5,
    zStart: -95,
    zEnd: -83,
    heightBoost: 1.75,
  },
  {
    id: 'ramp-bleue-2',
    name: 'Saut Étoile Polaire',
    runId: 'bleue',
    x: getSkiRunCenterX('bleue', 36),
    halfW: 8.0,
    zStart: 30,
    zEnd: 42,
    heightBoost: 2.05,
  },
  // Piste Rouge · Compétition (2 tremplins rapides)
  {
    id: 'ramp-rouge-1',
    name: 'Tremplin Olympique',
    runId: 'rouge',
    x: getSkiRunCenterX('rouge', -51.5),
    halfW: 8.5,
    zStart: -58,
    zEnd: -45,
    heightBoost: 2.25,
  },
  {
    id: 'ramp-rouge-2',
    name: 'Saut du Glacier',
    runId: 'rouge',
    x: getSkiRunCenterX('rouge', 56.5),
    halfW: 8.5,
    zStart: 50,
    zEnd: 63,
    heightBoost: 2.45,
  },
  // Piste Noire · Freeride (3 Méga-Tremplins Big Air)
  {
    id: 'ramp-noire-1',
    name: 'Corniche des Cimes',
    runId: 'noire',
    x: getSkiRunCenterX('noire', -108),
    halfW: 8.5,
    zStart: -115,
    zEnd: -101,
    heightBoost: 2.75,
  },
  {
    id: 'ramp-noire-2',
    name: 'Méga Kicker Diamant',
    runId: 'noire',
    x: getSkiRunCenterX('noire', -14),
    halfW: 9.0,
    zStart: -22,
    zEnd: -6,
    heightBoost: 3.15,
  },
  {
    id: 'ramp-noire-3',
    name: 'Suprême Big Air Bonbon',
    runId: 'noire',
    x: getSkiRunCenterX('noire', 66),
    halfW: 9.5,
    zStart: 58,
    zEnd: 74,
    heightBoost: 3.35,
  },
];

// 12 portes olympiques sur la Piste Rouge + 4 portes sur la Bleue + 2 portes Extrême sur la Noire
const ROUGE_GATE_Z = [-148, -126, -104, -82, -62, -32, -10, 12, 34, 58, 78, 96];
const BLEUE_GATE_Z = [-126, -54, 4, 76];
const NOIRE_GATE_Z = [-66, 22];

export const SKI_SLALOM_GATES: SkiSlalomGateConfig[] = [
  ...ROUGE_GATE_Z.map((z, idx): SkiSlalomGateConfig => {
    const sideOffset = idx % 2 === 0 ? -7.2 : 7.2;
    return {
      id: `gate-rouge-${idx + 1}`,
      runId: 'rouge',
      order: idx + 1,
      x: getSkiRunCenterX('rouge', z) + sideOffset,
      z,
      halfW: 5.2,
      color: idx % 2 === 0 ? 'red' : 'blue',
      reward: idx >= 8 ? 15 : 10,
    };
  }),
  ...BLEUE_GATE_Z.map((z, idx): SkiSlalomGateConfig => {
    const sideOffset = idx % 2 === 0 ? -5.0 : 5.0;
    return {
      id: `gate-bleue-${idx + 1}`,
      runId: 'bleue',
      order: idx + 1,
      x: getSkiRunCenterX('bleue', z) + sideOffset,
      z,
      halfW: 5.4,
      color: idx % 2 === 0 ? 'blue' : 'red',
      reward: 10,
    };
  }),
  ...NOIRE_GATE_Z.map((z, idx): SkiSlalomGateConfig => {
    const sideOffset = idx % 2 === 0 ? -5.5 : 5.5;
    return {
      id: `gate-noire-${idx + 1}`,
      runId: 'noire',
      order: idx + 1,
      x: getSkiRunCenterX('noire', z) + sideOffset,
      z,
      halfW: 5.2,
      color: 'red',
      reward: 20,
    };
  }),
];

export const SKI_OLYMPIC_GATE_IDS: string[] = SKI_SLALOM_GATES.filter((g) => g.runId === 'rouge').map((g) => g.id);
export const SKI_SLALOM_SWEEP_BONUS = 120;

export const SKI_LIFT_BOTTOM = { x: -175.5, z: 122, radius: 5.2 };
export const SKI_LIFT_TOP = { x: -175.5, z: -186, radius: 5.5 };
export const SKI_SUMMIT_SPAWN = { x: -254, z: -180, yaw: 0 };
export const SKI_BASE_SPAWN = { x: -168, z: 102, yaw: -Math.PI / 2 };

export const SKI_RACE_START_SPOT = { x: -254, z: -177, radius: 14.0 };
export const SKI_RACE_FINISH_Z = 114;
export const SKI_RACE_REWARDS = [280, 160, 90, 30];

export const SKI_RACE_CHECKPOINTS: SkiRaceCheckpoint[] = [-132, -84, -36, 12, 64, SKI_RACE_FINISH_Z].map(
  (z, idx) => ({
    id: `ski-cp-${idx + 1}`,
    x: z >= SKI_RACE_FINISH_Z ? -254 : getSkiRunCenterX('rouge', z),
    z,
    halfW: z >= SKI_RACE_FINISH_Z ? 38 : 26,
  }),
);

export const SKI_RACE_RACERS: SkiRacerConfig[] = [
  {
    id: 'skier-rubis',
    name: 'Éclair Rubis',
    suitColor: 0xe11d48,
    accentColor: 0xfacc15,
    skiColor: 0xfde047,
    baseSpeed: 30.2,
    laneOffset: -5.0,
    weaveAmp: 6.0,
    weaveFreq: 0.048,
  },
  {
    id: 'skier-azur',
    name: 'Comète Azur',
    suitColor: 0x0284c7,
    accentColor: 0xe0f2fe,
    skiColor: 0x38bdf8,
    baseSpeed: 28.4,
    laneOffset: 5.0,
    weaveAmp: 5.4,
    weaveFreq: 0.042,
  },
  {
    id: 'skier-emeraude',
    name: 'Flocon Émeraude',
    suitColor: 0x059669,
    accentColor: 0xfef08a,
    skiColor: 0x34d399,
    baseSpeed: 26.6,
    laneOffset: -1.5,
    weaveAmp: 4.8,
    weaveFreq: 0.038,
  },
];

export const SKI_STATIC_OBSTACLES: ObstacleBox[] = [
  // Grand Chalet d'accueil ski en bas à l'Est-Centre du village d'arrivée
  { id: 'ski-lodge', x: -222, z: 136, halfW: 7.2, halfD: 4.8 },
  // Cabane de départ course au sommet (en retrait Ouest pour dégager la caméra arrière)
  { id: 'ski-summit-house', x: -272, z: -202, halfW: 6.5, halfD: 3.2 },
  // Pylônes du Télésiège Express (bord Est x = -175.5)
  ...[124, 72, 20, -32, -84, -136, -190].map((pz, idx) => ({
    id: `ski-lift-pylon-${idx + 1}`,
    x: -175.5,
    z: pz,
    halfW: 0.9,
    halfD: 0.9,
  })),
  // Sapins de bordure extrême Ouest (hors pistes)
  ...[-160, -100, -40, 20, 80].map((tz, idx) => ({
    id: `ski-tree-border-w-${idx + 1}`,
    x: -346,
    z: tz,
    halfW: 0.85,
    halfD: 0.85,
  })),
];

export function isInSkiConnector(x: number, z: number): boolean {
  return (
    x >= SKI_CONNECTOR_ZONE.minX &&
    x <= SKI_CONNECTOR_ZONE.maxX &&
    z >= SKI_CONNECTOR_ZONE.minZ &&
    z <= SKI_CONNECTOR_ZONE.maxZ
  );
}

export function isOnSkiRun(x: number, z: number): boolean {
  return (
    x >= SKI_SLOPE_BOUNDS.minX &&
    x <= SKI_SLOPE_BOUNDS.maxX &&
    z >= SKI_SLOPE_BOUNDS.minZ &&
    z <= SKI_SLOPE_BOUNDS.maxZ
  );
}

export function isInSkiRegion(x: number, z: number): boolean {
  return isOnSkiRun(x, z) || isInSkiConnector(x, z);
}

export function isNearSkiRaceStart(x: number, z: number): boolean {
  return Math.hypot(x - SKI_RACE_START_SPOT.x, z - SKI_RACE_START_SPOT.z) <= SKI_RACE_START_SPOT.radius;
}

export function findRampAt(x: number, z: number): SkiRampConfig | null {
  for (let i = 0; i < SKI_RAMPS.length; i++) {
    const r = SKI_RAMPS[i];
    if (Math.abs(x - r.x) <= r.halfW && z >= r.zStart && z <= r.zEnd) {
      return r;
    }
  }
  return null;
}

export function getBaseSkiSlopeY(z: number): number {
  const { summitEndZ, baseStartZ, summitHeight, baseHeight } = SKI_SLOPE_BOUNDS;
  if (z <= summitEndZ) return summitHeight;
  if (z >= baseStartZ) return baseHeight;
  const t = (z - summitEndZ) / (baseStartZ - summitEndZ);
  return baseHeight + (summitHeight - baseHeight) * 0.5 * (1 + Math.cos(Math.PI * t));
}

/**
 * Élévation du terrain alpin hors tremplins :
 * - Descente principale de 62m à 0.08m sur 282m de pente
 * - Crêtes douces séparant la Piste Noire, la Piste Rouge et la Piste Bleue
 * - Pentes rocheuses sur les bordures Ouest
 */
export function getSkiTerrainBaseY(x: number, z: number): number {
  if (!isOnSkiRun(x, z)) {
    return SKI_SLOPE_BOUNDS.baseHeight;
  }
  let y = getBaseSkiSlopeY(z);
  const t = getSkiSlopeNormalizedZ(z);
  const midMask = Math.sin(Math.PI * t);

  if (midMask > 0.001) {
    // Crêtes inter-pistes (lignes de séparation Noire/Rouge autour de -286, Rouge/Bleue autour de -226)
    const cxNoire = getSkiRunCenterX('noire', z);
    const cxRouge = getSkiRunCenterX('rouge', z);
    const cxBleue = getSkiRunCenterX('bleue', z);

    const ridgeNWX = (cxNoire + cxRouge) * 0.5;
    const ridgeNEX = (cxRouge + cxBleue) * 0.5;
    const d1 = (x - ridgeNWX) / 9.0;
    const d2 = (x - ridgeNEX) / 9.0;
    const ridgeHeight = 2.15 * (Math.exp(-d1 * d1) + Math.exp(-d2 * d2));

    // Légères bosses naturelles de freeride sur Piste Noire
    const dNoire = Math.abs(x - cxNoire) / 20.0;
    const noireFactor = Math.max(0, 1 - dNoire * dNoire);
    const rollers = 0.35 * Math.sin(z * 0.14) * noireFactor;

    // Légère pente plus raide au tiers supérieur sur Piste Noire
    const steepDip = -1.6 * Math.sin(Math.PI * t) * noireFactor;

    // Relèvement bord Ouest
    const westBank = x < -338 ? Math.min(6.5, ((-338 - x) / 12) * 3.8) : 0;

    y = Math.max(SKI_SLOPE_BOUNDS.baseHeight, y + (ridgeHeight + rollers + steepDip + westBank) * midMask);
  }

  return y;
}

/**
 * Élévation exacte du terrain alpin (terrain sculpté + tremplins).
 */
export function getSkiGroundY(x: number, z: number): number {
  if (!isOnSkiRun(x, z)) {
    return SKI_SLOPE_BOUNDS.baseHeight;
  }
  let y = getSkiTerrainBaseY(x, z);
  const ramp = findRampAt(x, z);
  if (ramp) {
    const u = Math.max(0, Math.min(1, (z - ramp.zStart) / (ramp.zEnd - ramp.zStart)));
    const latFrac = Math.abs(x - ramp.x) / ramp.halfW;
    const edgeWeight = latFrac > 0.82 ? Math.max(0, (1 - latFrac) / 0.18) : 1;
    y += ramp.heightBoost * Math.pow(u, 1.45) * edgeWeight;
  }
  return y;
}

export function getSkiSlopeGradientZ(z: number): number {
  const { summitEndZ, baseStartZ, summitHeight, baseHeight } = SKI_SLOPE_BOUNDS;
  if (z <= summitEndZ || z >= baseStartZ) return 0;
  const span = baseStartZ - summitEndZ;
  const t = (z - summitEndZ) / span;
  return -((summitHeight - baseHeight) * Math.PI * 0.5 * Math.sin(Math.PI * t)) / span;
}

export function getSkiTerrainGradientX(x: number, z: number): number {
  const eps = 0.7;
  return (getSkiTerrainBaseY(x + eps, z) - getSkiTerrainBaseY(x - eps, z)) / (2 * eps);
}

// --- Patinoire de Noël : glisse réaliste sur glace ---

export function isOnIceRink(x: number, z: number): boolean {
  return (
    x >= ICE_RINK_BOUNDS.minX + 0.3 &&
    x <= ICE_RINK_BOUNDS.maxX - 0.3 &&
    z >= ICE_RINK_BOUNDS.minZ + 0.3 &&
    z <= ICE_RINK_BOUNDS.maxZ - 0.3
  );
}

export interface IceVelocity {
  vx: number;
  vz: number;
}

export function stepIceSkatingVelocity(
  vel: IceVelocity,
  dirX: number,
  dirZ: number,
  hasInput: boolean,
  isSprinting: boolean,
  dt: number,
): void {
  const clampedDt = Math.min(Math.max(dt, 0.001), 0.1);
  const maxGlideSpeed = isSprinting ? 16.5 : 12.2;
  const pushAccel = isSprinting ? 22.0 : 16.5;

  if (hasInput) {
    vel.vx += dirX * pushAccel * clampedDt;
    vel.vz += dirZ * pushAccel * clampedDt;
    const turnDrag = Math.exp(-0.95 * clampedDt);
    vel.vx *= turnDrag;
    vel.vz *= turnDrag;
  } else {
    const glideDecay = Math.exp(-0.72 * clampedDt);
    vel.vx *= glideDecay;
    vel.vz *= glideDecay;
    if (Math.hypot(vel.vx, vel.vz) < 0.08) {
      vel.vx = 0;
      vel.vz = 0;
    }
  }

  const speed = Math.hypot(vel.vx, vel.vz);
  if (speed > maxGlideSpeed) {
    const scale = maxGlideSpeed / speed;
    vel.vx *= scale;
    vel.vz *= scale;
  }
}

// --- Système de ski alpin, slaloms & figures aériennes ---

export interface SkiState {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  airborne: boolean;
  airTime: number;
  airPitch: number;
  airSpin: number;
  grabTimer: number;
  grabAwarded: boolean;
  flipsAwarded: number;
  spinsAwarded: number;
  trickLabels: string[];
  onRampId: string | null;
  tuckActive: boolean;
  crashTimer: number;
  passedGates: string[];
  olympicSweepAwarded: boolean;
}

export function createSkiState(): SkiState {
  return {
    active: false,
    x: SKI_BASE_SPAWN.x,
    y: SKI_SLOPE_BOUNDS.baseHeight,
    z: SKI_BASE_SPAWN.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    airborne: false,
    airTime: 0,
    airPitch: 0,
    airSpin: 0,
    grabTimer: 0,
    grabAwarded: false,
    flipsAwarded: 0,
    spinsAwarded: 0,
    trickLabels: [],
    onRampId: null,
    tuckActive: false,
    crashTimer: 0,
    passedGates: [],
    olympicSweepAwarded: false,
  };
}

export interface SkiStepInput {
  /** Axe latéral (-1 gauche, +1 droite) */
  steer: number;
  /** Axe avant/arrière (-1 haut/accélérer, +1 freiner/frontflip) */
  throttle: number;
  /** Maintien de posture schuss / tuck */
  tuck: boolean;
  /** Touche figure / saut [Espace] */
  jumpOrGrab: boolean;
  /** Déclenchement ponctuel saut */
  jumpJustPressed: boolean;
  /** Maintien en position de départ lors du décompte de course */
  raceHold?: boolean;
  dt: number;
}

export interface SkiStepResult {
  landedBonbons: number;
  landedSummary: string | null;
  crashed: boolean;
  gateReward: number;
  gateLabel: string | null;
  sweepBonus: number;
}

const TRICK_POINTS: Record<string, number> = {
  Backflip: 35,
  Frontflip: 35,
  '360°': 25,
  '720°': 45,
  '1080°': 70,
  'Candy Grab': 22,
};

export function computeSkiTrickBonbons(labels: string[]): number {
  if (labels.length === 0) return 0;
  let base = 0;
  for (let i = 0; i < labels.length; i++) {
    base += TRICK_POINTS[labels[i]] ?? 25;
  }
  const comboMult = 1 + 0.35 * Math.max(0, labels.length - 1);
  return Math.round(base * comboMult);
}

export function stepSkiPhysics(state: SkiState, input: SkiStepInput): SkiStepResult {
  const dt = Math.min(Math.max(input.dt, 0.001), 0.1);
  let landedBonbons = 0;
  let landedSummary: string | null = null;
  let crashed = false;
  let gateReward = 0;
  let gateLabel: string | null = null;
  let sweepBonus = 0;

  if (input.raceHold) {
    state.vx = 0;
    state.vz = 0;
    state.vy = 0;
    state.airborne = false;
    state.y = getSkiGroundY(state.x, state.z);
    return { landedBonbons, landedSummary, crashed, gateReward, gateLabel, sweepBonus };
  }

  if (state.crashTimer > 0) {
    state.crashTimer = Math.max(0, state.crashTimer - dt);
    state.vx *= Math.exp(-6 * dt);
    state.vz *= Math.exp(-6 * dt);
    state.airPitch = 0;
    state.airSpin = 0;
    return { landedBonbons, landedSummary, crashed, gateReward, gateLabel, sweepBonus };
  }

  const groundBefore = getSkiGroundY(state.x, state.z);
  const prevRamp = findRampAt(state.x, state.z);

  if (!state.airborne) {
    state.tuckActive = input.tuck;
    const slopeDz = getSkiSlopeGradientZ(state.z);
    const slopeDx = getSkiTerrainGradientX(state.x, state.z);
    const downSlopePush = Math.max(0, -slopeDz) * (input.tuck ? 52.0 : 36.0);
    const bankPushX = -slopeDx * 9.5;
    const paddleInput = -input.throttle;

    state.vz += downSlopePush * dt;
    state.vx += bankPushX * dt;

    if (paddleInput > 0.05) {
      state.vz += paddleInput * (input.tuck ? 24.0 : 17.5) * dt;
    } else if (paddleInput < -0.05) {
      state.vz += paddleInput * 22.0 * dt;
    }

    // Carving gauche / droite vif pour enchaîner les slaloms
    const steerAccel = 30.0;
    state.vx += input.steer * steerAccel * dt;
    if (Math.abs(input.steer) < 0.08) {
      state.vx *= Math.exp(-4.4 * dt);
    }

    const snowDrag = input.tuck ? 0.18 : 0.34;
    state.vz *= Math.exp(-snowDrag * dt);
    state.vx *= Math.exp(-0.75 * dt);

    const maxDownSpeed = input.tuck ? 41.0 : 31.0;
    state.vz = Math.max(-7.5, Math.min(maxDownSpeed, state.vz));
    state.vx = Math.max(-21.0, Math.min(21.0, state.vx));

    const prevZ = state.z;
    state.x = Math.max(SKI_SLOPE_BOUNDS.minX + 1.2, Math.min(SKI_SLOPE_BOUNDS.maxX - 1.2, state.x + state.vx * dt));
    state.z = Math.max(SKI_SLOPE_BOUNDS.minZ + 1.2, Math.min(SKI_SLOPE_BOUNDS.maxZ - 1.2, state.z + state.vz * dt));

    // Vérification portes de slalom
    for (let i = 0; i < SKI_SLALOM_GATES.length; i++) {
      const g = SKI_SLALOM_GATES[i];
      if (!state.passedGates.includes(g.id)) {
        const crossed = (prevZ <= g.z && state.z >= g.z) || Math.abs(state.z - g.z) < 1.05;
        if (crossed && Math.abs(state.x - g.x) <= g.halfW + 0.6) {
          state.passedGates.push(g.id);
          gateReward += g.reward;
          gateLabel =
            g.runId === 'rouge'
              ? `Slalom ${g.order}/12 (+${g.reward} bonbons)`
              : `Porte de slalom (+${g.reward} bonbons)`;
        }
      }
    }

    if (
      gateReward > 0 &&
      !state.olympicSweepAwarded &&
      SKI_OLYMPIC_GATE_IDS.every((gid) => state.passedGates.includes(gid))
    ) {
      state.olympicSweepAwarded = true;
      sweepBonus = SKI_SLALOM_SWEEP_BONUS;
    }

    const groundAfter = getSkiGroundY(state.x, state.z);
    const nowRamp = findRampAt(state.x, state.z);

    const rampLaunch = Boolean(prevRamp && !nowRamp && state.vz > 4.2);
    if (rampLaunch) {
      const rampBonus = prevRamp ? prevRamp.heightBoost * 1.45 : 2.5;
      const rampSlopeBoost = 6.2 + state.vz * 0.28 + rampBonus;
      state.y = Math.max(state.y, groundBefore + 0.15);
      state.vy = Math.min(18.5, rampSlopeBoost);
      state.airborne = true;
      state.airTime = 0;
      state.airPitch = 0;
      state.airSpin = 0;
      state.grabTimer = 0;
      state.grabAwarded = false;
      state.flipsAwarded = 0;
      state.spinsAwarded = 0;
      state.trickLabels = [];
    } else if (input.jumpJustPressed) {
      state.y = groundAfter + 0.1;
      state.vy = 7.8;
      state.airborne = true;
      state.airTime = 0;
      state.airPitch = 0;
      state.airSpin = 0;
      state.grabTimer = 0;
      state.grabAwarded = false;
      state.flipsAwarded = 0;
      state.spinsAwarded = 0;
      state.trickLabels = [];
    } else {
      state.y = groundAfter;
      state.vy = 0;
    }

    state.onRampId = nowRamp?.id ?? null;

    if (!state.airborne) {
      const speed = Math.hypot(state.vx, state.vz);
      if (speed > 0.4) {
        const targetYaw = Math.atan2(state.vx, state.vz);
        let diff = targetYaw - state.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.yaw += diff * Math.min(1, 10 * dt);
      }
    }
  } else {
    state.airTime += dt;
    state.vy -= 16.5 * dt;

    state.x = Math.max(SKI_SLOPE_BOUNDS.minX + 1.2, Math.min(SKI_SLOPE_BOUNDS.maxX - 1.2, state.x + state.vx * dt));
    state.z = Math.max(SKI_SLOPE_BOUNDS.minZ + 1.2, Math.min(SKI_SLOPE_BOUNDS.maxZ - 1.2, state.z + state.vz * dt));
    state.y += state.vy * dt;

    const spinRate = 6.8;
    const flipRate = 7.0;
    if (Math.abs(input.steer) > 0.15) {
      state.airSpin += input.steer * spinRate * dt;
    }
    if (Math.abs(input.throttle) > 0.15) {
      state.airPitch += input.throttle * flipRate * dt;
    } else if (state.airTime > 0.25) {
      const wrapped = Math.atan2(Math.sin(state.airPitch), Math.cos(state.airPitch));
      if (Math.abs(wrapped) < 1.35) {
        state.airPitch -= wrapped * Math.min(1, 5.2 * dt);
      }
    }
    if (input.jumpOrGrab) {
      state.grabTimer += dt;
      if (!state.grabAwarded && state.grabTimer >= 0.18) {
        state.grabAwarded = true;
        state.trickLabels.push('Candy Grab');
      }
    }

    const flipThreshold = Math.PI * 1.65;
    const totalFlips = Math.floor(Math.abs(state.airPitch) / flipThreshold);
    while (state.flipsAwarded < totalFlips) {
      state.flipsAwarded += 1;
      state.trickLabels.push(state.airPitch < 0 ? 'Backflip' : 'Frontflip');
    }

    const spinThreshold = Math.PI * 1.65;
    const totalSpins = Math.floor(Math.abs(state.airSpin) / spinThreshold);
    if (totalSpins > state.spinsAwarded) {
      state.spinsAwarded = totalSpins;
      state.trickLabels = state.trickLabels.filter((l) => !l.endsWith('°'));
      const degLabel = totalSpins === 1 ? '360°' : totalSpins === 2 ? '720°' : `${totalSpins * 360}°`;
      state.trickLabels.push(degLabel);
    }

    const groundUnder = getSkiGroundY(state.x, state.z);
    if (state.y <= groundUnder) {
      state.y = groundUnder;
      state.vy = 0;
      state.airborne = false;

      if (state.trickLabels.length > 0) {
        const wrappedPitch = Math.atan2(Math.sin(state.airPitch), Math.cos(state.airPitch));
        if (Math.abs(wrappedPitch) < 1.22) {
          landedBonbons = computeSkiTrickBonbons(state.trickLabels);
          landedSummary = state.trickLabels.join(' + ');
        } else {
          crashed = true;
          state.crashTimer = 0.55;
          state.vx *= 0.25;
          state.vz *= 0.25;
        }
      }

      state.airPitch = 0;
      state.airSpin = 0;
      state.grabTimer = 0;
      state.grabAwarded = false;
      state.flipsAwarded = 0;
      state.spinsAwarded = 0;
      state.trickLabels = [];
    }
  }

  return {
    landedBonbons,
    landedSummary,
    crashed,
    gateReward,
    gateLabel,
    sweepBonus,
  };
}

// --- Course de Descente & IA Skieurs ---

export interface AiSkierState {
  config: SkiRacerConfig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  finished: boolean;
  finishProgress: number;
}

export function createAiSkierStates(mode: 'ambient' | 'race'): AiSkierState[] {
  const startZs = mode === 'ambient' ? [-140, -55, 25] : [-175, -175, -175];
  return SKI_RACE_RACERS.map((cfg, idx) => {
    const z = startZs[idx];
    const runId: SkiRunId = mode === 'ambient' ? (idx === 0 ? 'rouge' : idx === 1 ? 'bleue' : 'noire') : 'rouge';
    const x = getSkiRunCenterX(runId, z) + cfg.laneOffset;
    return {
      config: cfg,
      x,
      y: getSkiGroundY(x, z),
      z,
      yaw: 0,
      speed: cfg.baseSpeed,
      finished: false,
      finishProgress: Math.max(0, z - SKI_RACE_START_SPOT.z),
    };
  });
}

export function computeSkiRaceProgress(z: number): number {
  return Math.max(0, z - SKI_RACE_START_SPOT.z);
}

export function stepAiSkierState(
  ai: AiSkierState,
  mode: 'ambient' | 'race',
  playerZ: number,
  elapsed: number,
  dt: number,
): void {
  const clampedDt = Math.min(Math.max(dt, 0.001), 0.1);
  if (mode === 'race' && ai.finished) {
    ai.speed = Math.max(0, ai.speed - 22 * clampedDt);
    ai.z = Math.min(SKI_SLOPE_BOUNDS.maxZ - 8, ai.z + ai.speed * clampedDt);
    ai.y = getSkiGroundY(ai.x, ai.z);
    return;
  }

  let paceMult = 1.0;
  if (mode === 'race') {
    const gap = playerZ - ai.z; // positif si joueur devant
    paceMult = Math.max(0.92, Math.min(1.12, 1.0 + gap * 0.004));
  }

  const targetSpeed = (mode === 'ambient' ? 21.5 : ai.config.baseSpeed) * paceMult;
  ai.speed += (targetSpeed - ai.speed) * Math.min(1, 4.0 * clampedDt);

  const prevX = ai.x;
  const prevZ = ai.z;
  let nextZ = prevZ + ai.speed * clampedDt;

  if (mode === 'ambient' && nextZ >= 122) {
    nextZ = -182;
  } else if (mode === 'race' && nextZ >= SKI_RACE_FINISH_Z) {
    ai.finished = true;
    ai.finishProgress = computeSkiRaceProgress(nextZ);
  }

  const targetRun: SkiRunId =
    mode === 'ambient'
      ? ai.config.id === 'skier-azur'
        ? 'bleue'
        : ai.config.id === 'skier-emeraude'
          ? 'noire'
          : 'rouge'
      : 'rouge';

  const weave = Math.sin(nextZ * ai.config.weaveFreq + elapsed * 0.4) * ai.config.weaveAmp;
  const desiredX = getSkiRunCenterX(targetRun, nextZ) + ai.config.laneOffset * 0.55 + weave;
  const nextX = prevX + (desiredX - prevX) * Math.min(1, 5.5 * clampedDt);

  ai.x = Math.max(SKI_SLOPE_BOUNDS.minX + 4, Math.min(SKI_SLOPE_BOUNDS.maxX - 4, nextX));
  ai.z = nextZ;
  ai.y = getSkiGroundY(ai.x, ai.z);

  const dx = ai.x - prevX;
  const dz = ai.z - prevZ;
  if (Math.hypot(dx, dz) > 0.01) {
    const desiredYaw = Math.atan2(dx, dz);
    let diff = desiredYaw - ai.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ai.yaw += diff * Math.min(1, 10 * clampedDt);
  }
  if (!ai.finished) {
    ai.finishProgress = computeSkiRaceProgress(ai.z);
  }
}
