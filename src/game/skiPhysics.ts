import { ICE_RINK_BOUNDS } from './cityLayout';
import { ObstacleBox, WalkableZone } from './config';

export interface SkiRampConfig {
  id: string;
  name: string;
  x: number;
  halfW: number;
  zStart: number;
  zEnd: number;
  heightBoost: number;
}

export interface SkiSlalomGateConfig {
  id: string;
  x: number;
  z: number;
  halfW: number;
  color: 'red' | 'blue';
  reward: number;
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
  minX: -234,
  maxX: -170,
  minZ: -44,
  maxZ: 146,
  summitEndZ: -24,
  baseStartZ: 118,
  summitHeight: 26.0,
  baseHeight: 0.08,
};

export const SKI_SLOPE_ZONE: WalkableZone = {
  id: 'ski-slope',
  label: 'Piste du Mont Bonbon',
  minX: SKI_SLOPE_BOUNDS.minX,
  maxX: SKI_SLOPE_BOUNDS.maxX,
  minZ: SKI_SLOPE_BOUNDS.minZ,
  maxZ: SKI_SLOPE_BOUNDS.maxZ,
};

export const SKI_WALKABLE_ZONES: WalkableZone[] = [SKI_CONNECTOR_ZONE, SKI_SLOPE_ZONE];

export const SKI_RAMPS: SkiRampConfig[] = [
  {
    id: 'ramp-sapin',
    name: 'Tremplin Sapin',
    x: -202,
    halfW: 6.5,
    zStart: 0,
    zEnd: 10,
    heightBoost: 1.65,
  },
  {
    id: 'ramp-etoile',
    name: 'Saut Étoile',
    x: -192,
    halfW: 6.5,
    zStart: 38,
    zEnd: 48,
    heightBoost: 1.95,
  },
  {
    id: 'ramp-bonbon',
    name: 'Méga Kicker Bonbon',
    x: -208,
    halfW: 7.5,
    zStart: 74,
    zEnd: 85,
    heightBoost: 2.35,
  },
];

export const SKI_SLALOM_GATES: SkiSlalomGateConfig[] = [
  { id: 'gate-1', x: -202, z: -10, halfW: 3.4, color: 'red', reward: 8 },
  { id: 'gate-2', x: -194, z: 22, halfW: 3.4, color: 'blue', reward: 8 },
  { id: 'gate-3', x: -208, z: 58, halfW: 3.4, color: 'red', reward: 10 },
  { id: 'gate-4', x: -196, z: 96, halfW: 3.4, color: 'blue', reward: 10 },
];

export const SKI_LIFT_BOTTOM = { x: -175.5, z: 120, radius: 4.6 };
export const SKI_LIFT_TOP = { x: -175.5, z: -30, radius: 4.6 };
export const SKI_SUMMIT_SPAWN = { x: -202, z: -33, yaw: 0 };
export const SKI_BASE_SPAWN = { x: -168, z: 102, yaw: -Math.PI / 2 };

export const SKI_STATIC_OBSTACLES: ObstacleBox[] = [
  // Chalet d'accueil ski en bas à l'ouest
  { id: 'ski-lodge', x: -222, z: 134, halfW: 6.0, halfD: 4.4 },
  // Pylônes du télésiège (bord Est)
  { id: 'ski-lift-pylon-1', x: -175.5, z: 125, halfW: 0.9, halfD: 0.9 },
  { id: 'ski-lift-pylon-2', x: -175.5, z: 75, halfW: 0.7, halfD: 0.7 },
  { id: 'ski-lift-pylon-3', x: -175.5, z: 25, halfW: 0.7, halfD: 0.7 },
  { id: 'ski-lift-pylon-4', x: -175.5, z: -34, halfW: 0.9, halfD: 0.9 },
  // Sapins de bord de piste (hors zone centrale)
  { id: 'ski-tree-w1', x: -230, z: -20, halfW: 0.8, halfD: 0.8 },
  { id: 'ski-tree-w2', x: -230, z: 14, halfW: 0.8, halfD: 0.8 },
  { id: 'ski-tree-w3', x: -230, z: 48, halfW: 0.8, halfD: 0.8 },
  { id: 'ski-tree-w4', x: -230, z: 84, halfW: 0.8, halfD: 0.8 },
  { id: 'ski-tree-w5', x: -230, z: 114, halfW: 0.8, halfD: 0.8 },
  { id: 'ski-tree-e1', x: -172, z: 4, halfW: 0.8, halfD: 0.8 },
  { id: 'ski-tree-e2', x: -172, z: 54, halfW: 0.8, halfD: 0.8 },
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
 * Élévation exacte du terrain alpin (utilisée à la fois pour la physique,
 * la caméra et la génération du mesh 3D de la montagne).
 */
export function getSkiGroundY(x: number, z: number): number {
  if (!isOnSkiRun(x, z)) {
    return SKI_SLOPE_BOUNDS.baseHeight;
  }
  let y = getBaseSkiSlopeY(z);
  const ramp = findRampAt(x, z);
  if (ramp) {
    const u = Math.max(0, Math.min(1, (z - ramp.zStart) / (ramp.zEnd - ramp.zStart)));
    // Atténuation douce sur les bords latéraux du tremplin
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

/**
 * Fait patiner/glisser le joueur sur la patinoire avec très faible friction
 * (conservation d'élan et prise de carre progressive).
 */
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
    // Très légère perte sur glace vive même en virage
    const turnDrag = Math.exp(-0.95 * clampedDt);
    vel.vx *= turnDrag;
    vel.vz *= turnDrag;
  } else {
    // Glisse libre persistante sur la glace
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

// --- Système de ski alpin & figures aériennes ---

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
  dt: number;
}

export interface SkiStepResult {
  landedBonbons: number;
  landedSummary: string | null;
  crashed: boolean;
  gateReward: number;
  gateLabel: string | null;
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

  if (state.crashTimer > 0) {
    state.crashTimer = Math.max(0, state.crashTimer - dt);
    state.vx *= Math.exp(-6 * dt);
    state.vz *= Math.exp(-6 * dt);
    state.airPitch = 0;
    state.airSpin = 0;
    return { landedBonbons, landedSummary, crashed, gateReward, gateLabel };
  }

  const groundBefore = getSkiGroundY(state.x, state.z);
  const prevRamp = findRampAt(state.x, state.z);

  if (!state.airborne) {
    state.tuckActive = input.tuck;
    // Gravité le long de la pente (pente descendante vers +Z)
    const slopeDz = getSkiSlopeGradientZ(state.z); // négatif sur la descente
    const downSlopePush = -slopeDz * (input.tuck ? 38.0 : 27.0);
    const paddleInput = -input.throttle; // +1 quand W/Up pressé, -1 quand S/Down

    // Accélération de glisse + patinage sur plat
    state.vz += downSlopePush * dt;
    if (paddleInput > 0.05) {
      state.vz += paddleInput * (input.tuck ? 20.0 : 14.5) * dt;
    } else if (paddleInput < -0.05) {
      // Chasse-neige / freinage
      state.vz += paddleInput * 18.0 * dt;
    }

    // Carving gauche / droite
    const steerAccel = 22.0;
    state.vx += input.steer * steerAccel * dt;
    if (Math.abs(input.steer) < 0.08) {
      state.vx *= Math.exp(-4.2 * dt);
    }

    // Frottement neige
    const snowDrag = input.tuck ? 0.24 : 0.42;
    state.vz *= Math.exp(-snowDrag * dt);
    state.vx *= Math.exp(-0.9 * dt);

    const maxDownSpeed = input.tuck ? 31.0 : 23.0;
    state.vz = Math.max(-6.5, Math.min(maxDownSpeed, state.vz));
    state.vx = Math.max(-13.5, Math.min(13.5, state.vx));

    const prevZ = state.z;
    state.x = Math.max(SKI_SLOPE_BOUNDS.minX + 1.2, Math.min(SKI_SLOPE_BOUNDS.maxX - 1.2, state.x + state.vx * dt));
    state.z = Math.max(SKI_SLOPE_BOUNDS.minZ + 1.2, Math.min(SKI_SLOPE_BOUNDS.maxZ - 1.2, state.z + state.vz * dt));

    // Vérification portes de slalom
    for (let i = 0; i < SKI_SLALOM_GATES.length; i++) {
      const g = SKI_SLALOM_GATES[i];
      if (!state.passedGates.includes(g.id)) {
        const crossed = (prevZ <= g.z && state.z >= g.z) || Math.abs(state.z - g.z) < 0.85;
        if (crossed && Math.abs(state.x - g.x) <= g.halfW + 0.5) {
          state.passedGates.push(g.id);
          gateReward += g.reward;
          gateLabel = `Porte de slalom (+${g.reward} bonbons)`;
        }
      }
    }

    const groundAfter = getSkiGroundY(state.x, state.z);
    const nowRamp = findRampAt(state.x, state.z);

    // Lancement automatique en sortie de tremplin OU saut manuel [Espace]
    const rampLaunch = Boolean(prevRamp && !nowRamp && state.vz > 4.2);
    if (rampLaunch) {
      const rampSlopeBoost = 6.8 + state.vz * 0.34;
      state.y = Math.max(state.y, groundBefore + 0.15);
      state.vy = Math.min(15.5, rampSlopeBoost);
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
      state.vy = 7.4;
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
    // --- PHASE AÉRIENNE & FIGURES ---
    state.airTime += dt;
    state.vy -= 17.5 * dt;

    // Légère dérive directionnelle en vol
    state.x = Math.max(SKI_SLOPE_BOUNDS.minX + 1.2, Math.min(SKI_SLOPE_BOUNDS.maxX - 1.2, state.x + state.vx * dt));
    state.z = Math.max(SKI_SLOPE_BOUNDS.minZ + 1.2, Math.min(SKI_SLOPE_BOUNDS.maxZ - 1.2, state.z + state.vz * dt));
    state.y += state.vy * dt;

    // Rotations figures en plein air
    const spinRate = 6.6; // rad/s -> ~1 tour/sec
    const flipRate = 6.8;
    if (Math.abs(input.steer) > 0.15) {
      state.airSpin += input.steer * spinRate * dt;
    }
    if (Math.abs(input.throttle) > 0.15) {
      // throttle < 0 (W/Up) => backflip (-); throttle > 0 (S/Down) => frontflip (+)
      state.airPitch += input.throttle * flipRate * dt;
    } else if (state.airTime > 0.25) {
      // Stabilisation automatique douce vers l'horizontale quand le joueur relâche le flip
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

    // Validation progressive des flips & spins
    const flipThreshold = Math.PI * 1.65;
    const totalFlips = Math.floor(Math.abs(state.airPitch) / flipThreshold);
    while (state.flipsAwarded < totalFlips) {
      state.flipsAwarded += 1;
      state.trickLabels.push(state.airPitch < 0 ? 'Backflip' : 'Frontflip');
    }

    const spinThreshold = Math.PI * 1.65;
    const totalSpins = Math.floor(Math.abs(state.airSpin) / spinThreshold);
    if (totalSpins > state.spinsAwarded) {
      // Remplace/ajoute le niveau de spin (360°, 720°, 1080°)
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
        // Angle résiduel de pitch pour juger la propreté de réception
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
  };
}
