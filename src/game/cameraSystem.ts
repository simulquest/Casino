import { MEZZANINE_DECK, MEZZANINE_FLOOR_Y, MEZZ_CORRIDOR, STAIRS, isInMezzanineRegion, isOnMezzanineDeck } from './mezzanineLayout';
import { GARAGE_BOUNDS, isInsideInterior, isOutdoorCityCoord } from './cityLayout';
import { CORRIDOR_HEIGHT, WALL_HEIGHT } from './config';
import { isInMotoParkRegion } from './motoPark';

export interface CameraBlocker {
  id?: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  y0: number;
  h: number;
}

/**
 * Seuls les éléments architecturaux pleins (murs, cloisons, façades, bâtiments, tribune)
 * bloquent la caméra. Les bornes de jeu, tables, arbres, lampadaires, fontaines, piliers
 * et barrières basses laissent la caméra glisser au-dessus/autour sans à-coups.
 */
export function isArchitecturalCameraBlockerId(id: string): boolean {
  if (id.startsWith('wall-')) return true;
  if (id.startsWith('mezz-corridor-wall') || id.startsWith('mezz-stairs-wall')) return true;
  if (id.startsWith('mezz-wall-') || id.startsWith('mezz-divider')) return true;
  if (id.startsWith('pav-wall-') || id === 'circ-grandstand') return true;
  if (id.startsWith('garage-wall-') || id.startsWith('ext-casino-wing-')) return true;
  if (id === 'air-tower' || id === 'air-hangar' || id === 'air-hangar-east' || id === 'air-terminal' || id === 'ski-lodge') return true;
  if (id.startsWith('bld-') || id.includes('-wall-')) return true;
  return false;
}

export function inferArchitecturalBlockHeight(id: string): { y0: number; h: number } {
  if (id.startsWith('mezz-corridor-wall') || id.startsWith('mezz-stairs-wall')) return { y0: 0, h: 3.8 };
  if (id.startsWith('mezz-wall-') || id.startsWith('mezz-divider')) return { y0: MEZZANINE_FLOOR_Y - 0.1, h: 4.8 };
  if (id.startsWith('pav-wall-')) return { y0: 0, h: 4.4 };
  if (id === 'circ-grandstand') return { y0: 0, h: 4.8 };
  if (id.startsWith('garage-wall-')) return { y0: 0, h: 4.6 };
  if (id === 'air-tower') return { y0: 0, h: 15.5 };
  if (id === 'air-hangar' || id === 'air-hangar-east') return { y0: 0, h: 8.2 };
  if (id === 'air-terminal') return { y0: 0, h: 7.2 };
  if (id === 'ski-lodge') return { y0: 0, h: 6.2 };
  if (id.includes('-wall-')) return { y0: 0, h: 4.3 };
  if (id.startsWith('bld-')) return { y0: 0, h: 9.6 };
  return { y0: 0, h: WALL_HEIGHT + 0.4 };
}

/** Dalles architecturales horizontales (plancher/plafond mezzanine, plafond galerie). */
export const ARCHITECTURAL_SLAB_BLOCKERS: CameraBlocker[] = [
  {
    id: 'arch-mezz-deck-slab',
    x: (MEZZANINE_DECK.minX + MEZZANINE_DECK.maxX) * 0.5,
    z: (MEZZANINE_DECK.minZ + MEZZANINE_DECK.maxZ) * 0.5,
    halfW: (MEZZANINE_DECK.maxX - MEZZANINE_DECK.minX) * 0.5,
    halfD: (MEZZANINE_DECK.maxZ - MEZZANINE_DECK.minZ) * 0.5,
    y0: MEZZANINE_FLOOR_Y - 0.42,
    h: 0.44,
  },
  {
    id: 'arch-mezz-ceiling',
    x: (MEZZANINE_DECK.minX + MEZZANINE_DECK.maxX) * 0.5,
    z: (MEZZANINE_DECK.minZ + MEZZANINE_DECK.maxZ) * 0.5,
    halfW: (MEZZANINE_DECK.maxX - MEZZANINE_DECK.minX) * 0.5 + 0.4,
    halfD: (MEZZANINE_DECK.maxZ - MEZZANINE_DECK.minZ) * 0.5 + 0.4,
    y0: 8.95,
    h: 0.35,
  },
  {
    id: 'arch-mezz-corridor-ceil',
    x: (MEZZ_CORRIDOR.minX + MEZZ_CORRIDOR.maxX) * 0.5,
    z: 0,
    halfW: (MEZZ_CORRIDOR.maxX - MEZZ_CORRIDOR.minX) * 0.5,
    halfD: 4.3,
    y0: 3.38,
    h: 0.32,
  },
];

/**
 * Intersection exacte (algorithme des tranches 3D) entre le segment [A -> B]
 * et une boîte AABB étendue d'une marge horizontale `margin`.
 * Retourne `t in [0, 1]` du premier point de contact, ou null s'il n'y a pas collision.
 */
export function intersectSegmentAABB(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  box: CameraBlocker,
  margin = 0.34,
): number | null {
  const minX = box.x - box.halfW - margin;
  const maxX = box.x + box.halfW + margin;
  const minY = box.y0 - 0.12;
  const maxY = box.y0 + box.h + 0.12;
  const minZ = box.z - box.halfD - margin;
  const maxZ = box.z + box.halfD + margin;

  // Si le point de départ (foyer joueur) est déjà dans l'AABB étendue, on l'ignore
  // pour éviter de coincer la caméra à distance zéro quand le joueur longe un mur.
  if (ax >= minX && ax <= maxX && ay >= minY && ay <= maxY && az >= minZ && az <= maxZ) {
    return null;
  }

  let tMin = 0;
  let tMax = 1;

  const axes: Array<[number, number, number, number]> = [
    [ax, bx - ax, minX, maxX],
    [ay, by - ay, minY, maxY],
    [az, bz - az, minZ, maxZ],
  ];

  for (let i = 0; i < 3; i++) {
    const [o, d, lo, hi] = axes[i];
    if (Math.abs(d) < 1e-8) {
      if (o < lo || o > hi) return null;
    } else {
      let t1 = (lo - o) / d;
      let t2 = (hi - o) / d;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }

  return tMin >= 0 && tMin <= 1 ? tMin : null;
}

/**
 * Calcule le facteur maximal libre `t in [minT, 1]` le long du bras caméra sans traverser de mur.
 */
export function computeMaxUnobstructedT(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  blockers: CameraBlocker[],
  minArmDistance = 1.65,
  wallPullback = 0.36,
): number {
  const segLen = Math.hypot(bx - ax, by - ay, bz - az);
  if (segLen < 0.05) return 1;

  let bestT = 1;
  for (let i = 0; i < blockers.length; i++) {
    const hitT = intersectSegmentAABB(ax, ay, az, bx, by, bz, blockers[i], 0.32);
    if (hitT !== null && hitT < bestT) {
      bestT = hitT;
    }
  }

  if (bestT >= 1) return 1;

  const pullbackT = wallPullback / segLen;
  const minT = Math.min(1, minArmDistance / segLen);
  return Math.max(minT, Math.min(1, bestT - pullbackT));
}

/**
 * Hauteur maximale autorisée (plafond) à la position caméra (cx, cz).
 * Lisse entre galerie montante, escalier, mezzanine, intérieurs de ville et palais.
 */
export function getCameraCeilingAt(
  px: number,
  pz: number,
  camX: number,
  camZ: number,
  groundY: number,
  isFlying = false,
): number {
  if (isFlying) {
    return 140.0;
  }
  // Extérieur Candy City, Aérodrome & Circuit
  if (isOutdoorCityCoord(px, pz) && isOutdoorCityCoord(camX, camZ)) {
    const interior = isInsideInterior({ x: px, z: pz });
    if (interior) return 3.35;
    if (px >= GARAGE_BOUNDS.minX - 0.6 && px <= GARAGE_BOUNDS.maxX + 0.6 && pz >= 37.5 && pz <= GARAGE_BOUNDS.maxZ + 0.4) {
      return 3.65;
    }
    if (
      px >= 40 &&
      px <= 50.4 &&
      pz >= 148 &&
      pz <= 164
    ) {
      return 3.65; // Pavillon des Paris
    }
    if (px < -144 || camX < -144) return 118.0;
    return 44.0;
  }

  // Étage Mezzanine (deck)
  if (isOnMezzanineDeck(camX, camZ) || isOnMezzanineDeck(px, pz)) {
    if (camX >= MEZZANINE_DECK.minX - 0.3) {
      return 8.65;
    }
  }

  // Galerie Montante & Grand Escalier (rampe continue sans à-coup !)
  if (
    (px >= MEZZ_CORRIDOR.minX - 0.5 && px <= STAIRS.maxX + 0.5 && Math.abs(pz) <= 4.4 && pz <= 37.0) ||
    (camX >= MEZZ_CORRIDOR.minX - 0.3 && camX <= STAIRS.maxX + 0.3 && Math.abs(camZ) <= 4.4 && camZ <= 37.0)
  ) {
    // Au-dessus de l'escalier, le plafond ouvre progressivement jusqu'au plateau (y ~ 8.65)
    const stairT = Math.max(0, Math.min(1, (Math.max(px, camX) - MEZZ_CORRIDOR.maxX) / (STAIRS.maxX - MEZZ_CORRIDOR.maxX)));
    return Math.max(groundY + 2.95, 3.25 + stairT * 5.2);
  }

  // Couloirs du rez-de-chaussée (plafond CORRIDOR_HEIGHT = 6.0)
  const inHorizCorridor = Math.abs(camX) > 12.0 && Math.abs(camX) < 24.0 && Math.abs(camZ) <= 4.3;
  const inVertCorridor =
    (Math.abs(camX) <= 4.3 && ((camZ > -23.2 && camZ < -10.8) || (camZ > -47.2 && camZ < -36.8) || (camZ > 10.8 && camZ < 23.2))) ||
    (Math.abs(camX + 32) <= 4.3 && ((camZ > -21.2 && camZ < -10.8) || (camZ > 10.8 && camZ < 21.2))) ||
    (Math.abs(camX - 32) <= 4.3 && ((camZ > -21.2 && camZ < -10.8) || (camZ > 10.8 && camZ < 21.2)));
  if (inHorizCorridor || inVertCorridor) {
    return CORRIDOR_HEIGHT - 0.55;
  }

  // Grands salons du palais
  return WALL_HEIGHT - 0.65;
}

export interface CameraRigState {
  initialized: boolean;
  smoothedGroundY: number;
  smoothedFocusX: number;
  smoothedFocusY: number;
  smoothedFocusZ: number;
  currentArmDist: number;
  indoorMix: number; // 0 = intérieur, 1 = extérieur
  camX: number;
  camY: number;
  camZ: number;
}

export function createCameraRigState(x = 0, groundY = 0, z = 0): CameraRigState {
  return {
    initialized: false,
    smoothedGroundY: groundY,
    smoothedFocusX: x,
    smoothedFocusY: groundY + 1.4,
    smoothedFocusZ: z,
    currentArmDist: 9.4,
    indoorMix: isOutdoorCityCoord(x, z) ? 1 : 0,
    camX: x,
    camY: groundY + 5.2,
    camZ: z + 7.2,
  };
}

export interface StepCameraInput {
  playerX: number;
  playerZ: number;
  groundY: number;
  camGroundY: (cx: number, cz: number) => number;
  cameraYaw: number;
  cameraPitch: number;
  desiredDistance: number;
  isDriving: boolean;
  isFlying?: boolean;
  isOutdoors: boolean;
  blockers: CameraBlocker[];
  dt: number;
}

export interface StepCameraOutput {
  camX: number;
  camY: number;
  camZ: number;
  focusX: number;
  focusY: number;
  focusZ: number;
  indoorMix: number;
}

/**
 * Caméra à bras amorti (spring-arm) :
 * - Lissage vertical continu sur les escaliers, rampes et seuils (zéro saut d'étage).
 * - Rétraction rapide quand un mur/plafond obstrue la vue, extension douce une fois dégagée.
 * - Aucune collision contre le mobilier bas, les bornes de jeux, les arbres ou les lampadaires.
 */
export function stepSpringArmCamera(rig: CameraRigState, input: StepCameraInput): StepCameraOutput {
  const dt = Math.min(Math.max(input.dt, 0.001), 0.1);
  const { playerX: px, playerZ: pz, groundY } = input;

  const groundLambda = 12.5;
  const focusPosLambda = 16.0;
  const focusYLambda = 12.0;
  const envLambda = 5.0;

  const targetIndoorMix = input.isOutdoors || input.isFlying ? 1 : 0;
  const targetFocusYOffset = input.isFlying ? 1.7 : input.isDriving ? 1.45 : 1.38;

  if (!rig.initialized) {
    rig.initialized = true;
    rig.smoothedGroundY = groundY;
    rig.smoothedFocusX = px;
    rig.smoothedFocusY = groundY + targetFocusYOffset;
    rig.smoothedFocusZ = pz;
    rig.currentArmDist = input.desiredDistance;
    rig.indoorMix = targetIndoorMix;
  } else {
    const gd = 1 - Math.exp(-groundLambda * dt);
    const fd = 1 - Math.exp(-focusPosLambda * dt);
    const fyd = 1 - Math.exp(-focusYLambda * dt);
    const ed = 1 - Math.exp(-envLambda * dt);

    rig.smoothedGroundY += (groundY - rig.smoothedGroundY) * gd;
    rig.smoothedFocusX += (px - rig.smoothedFocusX) * fd;
    rig.smoothedFocusZ += (pz - rig.smoothedFocusZ) * fd;
    rig.smoothedFocusY += (rig.smoothedGroundY + targetFocusYOffset - rig.smoothedFocusY) * fyd;
    rig.indoorMix += (targetIndoorMix - rig.indoorMix) * ed;
  }

  const fx = rig.smoothedFocusX;
  const fy = rig.smoothedFocusY;
  const fz = rig.smoothedFocusZ;

  // Direction sphérique depuis le foyer vers la caméra désirée
  const cosP = Math.cos(input.cameraPitch);
  const sinP = Math.sin(input.cameraPitch);
  const dirX = Math.sin(input.cameraYaw) * cosP;
  const dirY = sinP * (0.94 + 0.12 * rig.indoorMix);
  const dirZ = Math.cos(input.cameraYaw) * cosP;

  // Normalise la direction
  const dirLen = Math.hypot(dirX, dirY, dirZ) || 1;
  const nx = dirX / dirLen;
  const ny = dirY / dirLen;
  const nz = dirZ / dirLen;

  const idealX = fx + nx * input.desiredDistance;
  const idealY = fy + ny * input.desiredDistance;
  const idealZ = fz + nz * input.desiredDistance;

  // 1) Raycast continu contre murs pleins & dalles mezzanine/plafonds (skip en vol libre haute altitude)
  const isAirborne = Boolean(input.isFlying && groundY > 8.5);
  const unobstructedT = isAirborne
    ? 1
    : computeMaxUnobstructedT(
        fx,
        fy,
        fz,
        idealX,
        idealY,
        idealZ,
        input.blockers,
        1.65,
        0.36,
      );
  let targetDist = Math.max(1.65, input.desiredDistance * unobstructedT);

  // 2) Pré-aperçu plafond : s'assure que le bras ne pousse pas dans un plafond bas (couloirs/escalier/intérieurs)
  const testX = fx + nx * targetDist;
  const testZ = fz + nz * targetDist;
  const ceilingY = getCameraCeilingAt(px, pz, testX, testZ, rig.smoothedGroundY, input.isFlying);
  if (ny > 0.05 && fy + ny * targetDist > ceilingY) {
    const maxDistBeforeCeil = Math.max(1.65, (ceilingY - fy) / ny);
    targetDist = Math.min(targetDist, maxDistBeforeCeil);
  }

  // Amortissement asymétrique du bras : rapide pour éviter les murs, doux pour reculer
  const armLambda = targetDist < rig.currentArmDist ? 18.0 : 5.8;
  rig.currentArmDist += (targetDist - rig.currentArmDist) * (1 - Math.exp(-armLambda * dt));

  let camX = fx + nx * rig.currentArmDist;
  let camY = fy + ny * rig.currentArmDist;
  let camZ = fz + nz * rig.currentArmDist;

  // Garde-fous doux d'environnement extérieur (façade du casino, toit du garage, aérodrome, montagne ski, ville agrandie)
  if (input.isFlying) {
    camX = Math.max(-375, Math.min(244, camX));
    camZ = Math.max(-232, Math.min(234, camZ));
  } else if (isOutdoorCityCoord(px, pz)) {
    if (isInMotoParkRegion(px, pz)) {
      // Grand Terrain de Ride Moto (Bosses, Tremplins & Figures)
      camX = Math.max(-166, Math.min(-44.5, camX));
      camZ = Math.max(-124, Math.min(24, camZ));
    } else if (px <= -144.5) {
      // Grand Domaine Alpin Mont Bonbon & sentier d'accès ski
      camX = Math.max(-364, Math.min(-134, camX));
      camZ = Math.max(-226, Math.min(162, camZ));
    } else if (px >= 71.0 && pz >= 26.0 && pz <= 208.0) {
      // Grand Aérodrome Candy Wing & raccordement Est
      camX = Math.max(58.0, Math.min(226.0, camX));
      camZ = Math.max(22.0, Math.min(212.0, camZ));
    } else if (pz > 122.8 && px >= -52.5 && px <= 52.5) {
      camX = Math.max(-51.4, Math.min(51.4, camX));
      camZ = Math.max(123.5, Math.min(187.4, camZ));
    } else {
      camX = Math.max(-158, Math.min(92, camX));
      camZ = Math.max(-6, Math.min(180, camZ));
      if (pz > GARAGE_BOUNDS.maxZ + 0.2 && camX >= 45.0 && camX <= 63.0 && camZ >= 37.5 && camZ <= 49.5) {
        camZ = 49.5;
      }
      if (pz > 43.5 && camZ < 41.8 && Math.abs(camX) < 43) {
        camZ = 41.8;
      } else if (pz > 38.5 && camZ < 38.4 && Math.abs(camX) < 43) {
        if (Math.abs(px) > 3.8) camZ = 38.4;
        else camX = Math.max(-3.4, Math.min(3.4, camX));
      } else if (px < -44.2 && camX > -43.2 && camZ < 37.2) {
        camX = -43.2;
      }
    }
  } else {
    const maxWorldX = isInMezzanineRegion(px, pz) || isInMezzanineRegion(camX, camZ) ? MEZZANINE_DECK.maxX - 0.5 : 41.6;
    camX = Math.max(-41.6, Math.min(maxWorldX, camX));
    camZ = Math.max(-61.5, Math.min(43.0, camZ));
  }

  // Plancher et plafond final sur la position résolue
  const camSurfaceY = input.camGroundY(camX, camZ);
  const floorClearance = input.isFlying
    ? camSurfaceY + 1.1
    : isOnMezzanineDeck(px, pz)
      ? MEZZANINE_FLOOR_Y + 0.75
      : Math.max(rig.smoothedGroundY + 0.7, camSurfaceY + 0.65);
  const finalCeiling = getCameraCeilingAt(px, pz, camX, camZ, rig.smoothedGroundY, input.isFlying);
  camY = Math.max(floorClearance, Math.min(finalCeiling, camY));

  rig.camX = camX;
  rig.camY = camY;
  rig.camZ = camZ;

  return {
    camX,
    camY,
    camZ,
    focusX: fx,
    focusY: fy,
    focusZ: fz,
    indoorMix: rig.indoorMix,
  };
}
