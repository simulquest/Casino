import { ObstacleBox, WalkableZone } from './config';
import { PlayerCarStyle } from './garage';

/**
 * Grand Terrain de Ride Moto « Candy Moto Park » — au nord-ouest de Candy City
 * (x in [-156, -50], z in [-112, 2]), relié au Boulevard de l'Étoile Polaire (z = 16)
 * par une piste d'accès dégagée (x in [-123, -111]).
 * Comprend : une piste de bosses rythmées (whoops), 4 tremplins de saut,
 * un table-top central bi-directionnel, des bermes relevées et une moto stunt prêtée.
 */

export const MOTO_PARK_CONNECTOR_ZONE: WalkableZone = {
  id: 'moto-park-connector',
  label: 'Accès Terrain Moto',
  minX: -123,
  maxX: -111,
  minZ: 1.0,
  maxZ: 16.0,
};

export const MOTO_PARK_ZONE: WalkableZone = {
  id: 'moto-park-arena',
  label: 'Terrain de Ride Moto',
  minX: -156,
  maxX: -50,
  minZ: -112,
  maxZ: 2.0,
};

export const MOTO_PARK_WALKABLE_ZONES: WalkableZone[] = [
  MOTO_PARK_CONNECTOR_ZONE,
  MOTO_PARK_ZONE,
];

export const MOTO_PARK_BOUNDS = {
  minX: -156,
  maxX: -50,
  minZ: -112,
  maxZ: 2.0,
};

export const MOTO_PARK_SPAWN = {
  x: -113.2,
  z: -7.2,
  yaw: Math.PI,
};

export const MOTO_PARK_LOANER = {
  spot: { x: -117.2, z: -8.2, yaw: Math.PI },
  radius: 4.8,
  config: {
    id: 'moto-park-loaner',
    name: 'Moto Cross Bonbon',
    tagline: 'Moto freestyle prêtée avec suspensions hautes pour figures et méga sauts.',
    style: 'moto' as PlayerCarStyle,
    colorHex: 0xf43f5e,
    accentCss: '#f43f5e',
    price: 0,
    maxSpeed: 24.5,
    accel: 25.0,
    turnSpeed: 3.95,
    speedRating: 5,
    handlingRating: 5,
  },
};

export interface MotoJumpRampConfig {
  id: string;
  name: string;
  x: number;
  halfW: number;
  zStart: number; // Base côté approche (ou sud)
  zEnd: number; // Crête / extrémité nord
  height: number;
  bidirectional?: boolean;
  accentHex: number;
}

export const MOTO_PARK_RAMPS: MotoJumpRampConfig[] = [
  {
    id: 'moto-ramp-south',
    name: 'Tremplin Départ Sud',
    x: -104,
    halfW: 7.5,
    zStart: -15,
    zEnd: -28,
    height: 2.55,
    bidirectional: false,
    accentHex: 0xfacc15,
  },
  {
    id: 'moto-ramp-tabletop',
    name: 'Table-Top Royal',
    x: -104,
    halfW: 8.5,
    zStart: -41,
    zEnd: -61,
    height: 2.35,
    bidirectional: true,
    accentHex: 0x38bdf8,
  },
  {
    id: 'moto-ramp-mega',
    name: 'Méga Kicker Nord',
    x: -104,
    halfW: 9.0,
    zStart: -73,
    zEnd: -90,
    height: 3.75,
    bidirectional: false,
    accentHex: 0xf43f5e,
  },
  {
    id: 'moto-ramp-west-return',
    name: 'Tremplin Retour Ouest',
    x: -135,
    halfW: 7.5,
    zStart: -76,
    zEnd: -58,
    height: 2.75,
    bidirectional: false,
    accentHex: 0xa855f7,
  },
  {
    id: 'moto-ramp-west-south',
    name: 'Saut Freestyle Ouest',
    x: -135,
    halfW: 7.5,
    zStart: -38,
    zEnd: -22,
    height: 2.4,
    bidirectional: false,
    accentHex: 0x10b981,
  },
];

export const MOTO_WHOOPS_LANE = {
  id: 'moto-whoops-east',
  name: 'Piste des Bosses · Whoops',
  minX: -85,
  maxX: -62,
  minZ: -90,
  maxZ: -18,
  bumpCount: 6,
  amplitude: 1.15,
};

export const MOTO_WEST_ROLLERS = {
  id: 'moto-rollers-west',
  name: 'Doubles Bosses Ouest',
  minX: -144,
  maxX: -126,
  minZ: -56,
  maxZ: -40,
  bumpCount: 2,
  amplitude: 0.95,
};

export interface MotoStuntRingConfig {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  colorHex: number;
}

export const MOTO_PARK_RINGS: MotoStuntRingConfig[] = [
  { id: 'ring-south', x: -104, y: 4.8, z: -31, radius: 3.2, colorHex: 0xfacc15 },
  { id: 'ring-tabletop', x: -104, y: 5.0, z: -51, radius: 3.4, colorHex: 0x38bdf8 },
  { id: 'ring-mega', x: -104, y: 6.4, z: -93, radius: 3.8, colorHex: 0xf43f5e },
  { id: 'ring-west', x: -135, y: 5.0, z: -55, radius: 3.2, colorHex: 0xa855f7 },
];

export function isInMotoParkRegion(x: number, z: number): boolean {
  if (
    x >= MOTO_PARK_CONNECTOR_ZONE.minX &&
    x <= MOTO_PARK_CONNECTOR_ZONE.maxX &&
    z >= MOTO_PARK_CONNECTOR_ZONE.minZ &&
    z <= MOTO_PARK_CONNECTOR_ZONE.maxZ
  ) {
    return true;
  }
  return (
    x >= MOTO_PARK_BOUNDS.minX &&
    x <= MOTO_PARK_BOUNDS.maxX &&
    z >= MOTO_PARK_BOUNDS.minZ &&
    z <= MOTO_PARK_BOUNDS.maxZ
  );
}

function evalRampElevation(x: number, z: number, ramp: MotoJumpRampConfig): number {
  const dx = Math.abs(x - ramp.x);
  if (dx > ramp.halfW) return 0;
  // Transition latérale douce sur les bords (1.2m)
  const edgeFade = dx > ramp.halfW - 1.2 ? Math.max(0, (ramp.halfW - dx) / 1.2) : 1;

  const minZ = Math.min(ramp.zStart, ramp.zEnd);
  const maxZ = Math.max(ramp.zStart, ramp.zEnd);
  if (z < minZ || z > maxZ) return 0;

  if (ramp.bidirectional) {
    // Table-top : montée, plateau central (40% du milieu), descente symétrique
    const t = (z - minZ) / (maxZ - minZ);
    let profile = 0;
    if (t < 0.3) {
      const u = t / 0.3;
      profile = u * u * (3 - 2 * u);
    } else if (t <= 0.7) {
      profile = 1;
    } else {
      const u = (1 - t) / 0.3;
      profile = u * u * (3 - 2 * u);
    }
    return ramp.height * profile * edgeFade;
  }

  // Tremplin directionnel de zStart -> zEnd (zEnd est la crête de décollage !)
  const span = ramp.zEnd - ramp.zStart;
  if (Math.abs(span) < 0.1) return 0;
  const u = (z - ramp.zStart) / span; // 0 à l'approche, 1 à la lèvre de saut
  if (u < 0 || u > 1) return 0;
  // Courbe kicker concave légèrement progressive pour un bel envol
  const curve = Math.pow(u, 1.35);
  return ramp.height * curve * edgeFade;
}

function evalWhoopsElevation(
  x: number,
  z: number,
  lane: { minX: number; maxX: number; minZ: number; maxZ: number; bumpCount: number; amplitude: number },
): number {
  if (x < lane.minX || x > lane.maxX || z < lane.minZ || z > lane.maxZ) return 0;
  const edgeX = Math.min(x - lane.minX, lane.maxX - x);
  const fadeX = edgeX < 1.8 ? Math.max(0, edgeX / 1.8) : 1;
  const t = (z - lane.minZ) / (lane.maxZ - lane.minZ);
  const wave = Math.sin(t * lane.bumpCount * Math.PI);
  return lane.amplitude * wave * wave * fadeX;
}

/**
 * Hauteur du sol (Y) dans le Terrain de Ride Moto (base 0.08m + bosses + tremplins + bermes).
 */
export function getMotoParkGroundY(x: number, z: number): number {
  const base = 0.08;
  if (z > 2.0) return base;

  let h = 0;

  for (let i = 0; i < MOTO_PARK_RAMPS.length; i++) {
    const r = evalRampElevation(x, z, MOTO_PARK_RAMPS[i]);
    if (r > h) h = r;
  }

  const wEast = evalWhoopsElevation(x, z, MOTO_WHOOPS_LANE);
  if (wEast > h) h = wEast;

  const wWest = evalWhoopsElevation(x, z, MOTO_WEST_ROLLERS);
  if (wWest > h) h = wWest;

  // Bermes relevées sur le pourtour Nord / Ouest / Est pour enchaîner les virages
  if (z < -102 && x > -152 && x < -54) {
    const t = Math.min(1, (-102 - z) / 8);
    h = Math.max(h, 1.65 * t * t);
  }
  if (x < -148 && z < -4 && z > -108) {
    const t = Math.min(1, (-148 - x) / 7);
    h = Math.max(h, 1.45 * t * t);
  }
  if (x > -58 && z < -4 && z > -108) {
    const t = Math.min(1, (x - -58) / 7);
    h = Math.max(h, 1.45 * t * t);
  }

  return base + h;
}

/**
 * Calcule la pente longitudinale locale le long du cap `yaw` (radians d'inclinaison du terrain).
 */
export function getMotoParkSlopePitch(x: number, z: number, yaw: number): number {
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const step = 0.75;
  const yBack = getMotoParkGroundY(x - fwdX * step, z - fwdZ * step);
  const yAhead = getMotoParkGroundY(x + fwdX * step, z + fwdZ * step);
  return Math.atan2(yAhead - yBack, step * 2);
}

/**
 * Obstacles périphériques du Terrain de Ride Moto (clôture, arche d'entrée, tribune).
 * Laisse le couloir d'accès x in [-123, -111] totalement ouvert.
 */
export const MOTO_PARK_OBSTACLES: ObstacleBox[] = [
  // Clôture Sud avec ouverture large pour l'entrée (x in [-123, -111])
  { id: 'moto-fence-sw', x: -139.5, z: 1.8, halfW: 16.5, halfD: 0.45 },
  { id: 'moto-fence-se', x: -80.5, z: 1.8, halfW: 30.5, halfD: 0.45 },
  // Clôtures Ouest, Est, Nord
  { id: 'moto-fence-w', x: -155.8, z: -55, halfW: 0.45, halfD: 57 },
  { id: 'moto-fence-e', x: -50.2, z: -55, halfW: 0.45, halfD: 57 },
  { id: 'moto-fence-n', x: -103, z: -111.8, halfW: 53, halfD: 0.45 },
  // Piliers de l'arche d'entrée côté avenue (x=-122.4 & x=-111.6 à z=10.6 — passage central de 9.6m libre)
  { id: 'moto-gate-l', x: -122.4, z: 10.6, halfW: 0.55, halfD: 0.55 },
  { id: 'moto-gate-r', x: -111.6, z: 10.6, halfW: 0.55, halfD: 0.55 },
  // Tribune spectateurs côté Sud-Est hors piste
  { id: 'moto-stand-se', x: -62, z: -4.5, halfW: 5.0, halfD: 2.2 },
];
