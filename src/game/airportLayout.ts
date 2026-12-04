import { ObstacleBox, WalkableZone } from './config';
import type { AircraftKind } from './vehiclePhysics';

/**
 * Grand Aérodrome International « Candy Wing » — situé à l'est de Candy City
 * (x in [84, 214], z in [28, 204]), relié au Boulevard Sud (z = 100) par la route d'accès.
 * Comprend 2 pistes parallèles (18R/36L & 18L/36R), 3 héliports lumineux (H1, H2, H3),
 * 2 hangars, un terminal panoramique et une flotte de 4 appareils pilotables + 2 vols IA.
 */

export const AIRPORT_CONNECTOR_ZONE: WalkableZone = {
  id: 'airport-connector',
  label: "Route de l'Aérodrome",
  minX: 71.0,
  maxX: 86.0,
  minZ: 94.8,
  maxZ: 105.2,
};

export const AIRPORT_ZONE: WalkableZone = {
  id: 'airport-apron',
  label: 'Aérodrome Candy Wing',
  minX: 84.0,
  maxX: 214.0,
  minZ: 28.0,
  maxZ: 204.0,
};

export const AIRPORT_WALKABLE_ZONES: WalkableZone[] = [AIRPORT_CONNECTOR_ZONE, AIRPORT_ZONE];

export const AIRPORT_BOUNDS = {
  minX: 84.0,
  maxX: 214.0,
  minZ: 28.0,
  maxZ: 204.0,
};

/** Piste principale Ouest 18R/36L (orientée Nord–Sud, 152 m de long × 16 m de large). */
export const RUNWAY_RECT = {
  centerX: 124.0,
  centerZ: 116.0,
  minX: 116.0,
  maxX: 132.0,
  minZ: 40.0,
  maxZ: 192.0,
  width: 16.0,
  length: 152.0,
};

/** Seconde piste parallèle Est 18L/36R (144 m × 16 m) pour trafic IA et vols simultanés. */
export const RUNWAY_EAST_RECT = {
  centerX: 176.0,
  centerZ: 116.0,
  minX: 168.0,
  maxX: 184.0,
  minZ: 44.0,
  maxZ: 188.0,
  width: 16.0,
  length: 144.0,
};

/** Grand tarmac Ouest et aire de stationnement devant hangars & héliports. */
export const APRON_RECT = {
  minX: 85.0,
  maxX: 116.0,
  minZ: 68.0,
  maxZ: 158.0,
};

/** Tarmac central & taxiway de liaison entre les deux pistes. */
export const APRON_CENTRAL_RECT = {
  minX: 132.0,
  maxX: 168.0,
  minZ: 88.0,
  maxZ: 154.0,
};

/** 3 Héliports « H » lumineux (H1 VIP, H2 Secours Alpin, H3 Patrouille IA). */
export const HELIPAD_SPOT = {
  x: 96.0,
  z: 120.0,
  radius: 7.4,
};

export const HELIPAD_SPOT_2 = {
  x: 96.0,
  z: 144.0,
  radius: 7.2,
};

export const HELIPAD_SPOT_AI = {
  x: 198.0,
  z: 116.0,
  radius: 7.4,
};

export const ALL_HELIPADS = [
  { id: 'H1', label: 'H1 · VIP', ...HELIPAD_SPOT, accentHex: 0x38bdf8 },
  { id: 'H2', label: 'H2 · Alpin', ...HELIPAD_SPOT_2, accentHex: 0x34d399 },
  { id: 'H3', label: 'H3 · Trafic IA', ...HELIPAD_SPOT_AI, accentHex: 0xf59e0b },
];

/** Tour de contrôle, 2 Hangars & Terminal Panoramique. */
export const CONTROL_TOWER = {
  id: 'air-tower',
  x: 94.0,
  z: 74.0,
  halfW: 3.3,
  halfD: 3.3,
};

export const HANGAR_BUILDING = {
  id: 'air-hangar',
  x: 95.0,
  z: 52.0,
  halfW: 7.4,
  halfD: 5.4,
};

export const HANGAR_EAST_BUILDING = {
  id: 'air-hangar-east',
  x: 150.0,
  z: 56.0,
  halfW: 8.2,
  halfD: 5.8,
};

export const TERMINAL_BUILDING = {
  id: 'air-terminal',
  x: 150.0,
  z: 106.0,
  halfW: 6.5,
  halfD: 9.2,
};

/** Point de téléportation / arrivée piéton sur l'esplanade centrale face à la flotte. */
export const AIRPORT_SPAWN = {
  x: 110.0,
  z: 168.0,
  yaw: Math.PI * 0.86,
};

/** Emplacements initiaux compatibilité & flotte complète (4 appareils pilotables). */
export const PLANE_SPAWN = {
  x: 124.0,
  z: 170.0,
  yaw: Math.PI, // Face au Nord (-Z) prêt pour le décollage sur piste Ouest
};

export const HELI_SPAWN = {
  x: HELIPAD_SPOT.x,
  z: HELIPAD_SPOT.z,
  yaw: -Math.PI / 2,
};

export interface ControllableAircraftSlot {
  id: string;
  kind: AircraftKind;
  name: string;
  livery: 'candy' | 'polar-jet' | 'vip-blue' | 'alpine-rescue';
  x: number;
  z: number;
  yaw: number;
  maxForwardSpeed: number;
  boostForwardSpeed: number;
  takeoffSpeed: number;
  climbRate: number;
  descendRate: number;
  turnSpeed: number;
}

export const CONTROLLABLE_AIRCRAFT_SLOTS: ControllableAircraftSlot[] = [
  {
    id: 'plane-express',
    kind: 'plane',
    name: 'Avion Bonbon Express',
    livery: 'candy',
    x: PLANE_SPAWN.x,
    z: PLANE_SPAWN.z,
    yaw: PLANE_SPAWN.yaw,
    maxForwardSpeed: 36.0,
    boostForwardSpeed: 52.0,
    takeoffSpeed: 14.5,
    climbRate: 16.0,
    descendRate: 12.0,
    turnSpeed: 1.55,
  },
  {
    id: 'plane-jet',
    kind: 'plane',
    name: 'Jet Étoile Polaire',
    livery: 'polar-jet',
    x: 150.0,
    z: 142.0,
    yaw: Math.PI,
    maxForwardSpeed: 44.0,
    boostForwardSpeed: 64.0,
    takeoffSpeed: 16.0,
    climbRate: 19.0,
    descendRate: 14.0,
    turnSpeed: 1.72,
  },
  {
    id: 'heli-vip',
    kind: 'helicopter',
    name: 'Hélico Guimauve VIP',
    livery: 'vip-blue',
    x: HELIPAD_SPOT.x,
    z: HELIPAD_SPOT.z,
    yaw: -Math.PI / 2,
    maxForwardSpeed: 28.0,
    boostForwardSpeed: 40.0,
    takeoffSpeed: 0,
    climbRate: 11.5,
    descendRate: 10.5,
    turnSpeed: 2.3,
  },
  {
    id: 'heli-rescue',
    kind: 'helicopter',
    name: 'Hélico Secours Alpin',
    livery: 'alpine-rescue',
    x: HELIPAD_SPOT_2.x,
    z: HELIPAD_SPOT_2.z,
    yaw: -Math.PI / 2,
    maxForwardSpeed: 32.0,
    boostForwardSpeed: 45.0,
    takeoffSpeed: 0,
    climbRate: 13.8,
    descendRate: 11.5,
    turnSpeed: 2.55,
  },
];

export const AIRCRAFT_BOARD_RADIUS = 5.6;

export const AIRPORT_OBSTACLES: ObstacleBox[] = [
  // Tour de contrôle
  {
    id: CONTROL_TOWER.id,
    x: CONTROL_TOWER.x,
    z: CONTROL_TOWER.z,
    halfW: CONTROL_TOWER.halfW,
    halfD: CONTROL_TOWER.halfD,
    y0: 0,
    h: 15.5,
  },
  // Hangar 1 Ouest
  {
    id: HANGAR_BUILDING.id,
    x: HANGAR_BUILDING.x,
    z: HANGAR_BUILDING.z,
    halfW: HANGAR_BUILDING.halfW,
    halfD: HANGAR_BUILDING.halfD,
    y0: 0,
    h: 7.6,
  },
  // Hangar 2 Central-Est
  {
    id: HANGAR_EAST_BUILDING.id,
    x: HANGAR_EAST_BUILDING.x,
    z: HANGAR_EAST_BUILDING.z,
    halfW: HANGAR_EAST_BUILDING.halfW,
    halfD: HANGAR_EAST_BUILDING.halfD,
    y0: 0,
    h: 8.2,
  },
  // Terminal Candy Wing (entre les deux pistes)
  {
    id: TERMINAL_BUILDING.id,
    x: TERMINAL_BUILDING.x,
    z: TERMINAL_BUILDING.z,
    halfW: TERMINAL_BUILDING.halfW,
    halfD: TERMINAL_BUILDING.halfD,
    y0: 0,
    h: 7.2,
  },
  // Clôtures périmétriques (laissant libre le raccordement z in [94.8, 105.2] sur le côté ouest)
  { id: 'air-fence-n', x: 149.0, z: 28.4, halfW: 64.5, halfD: 0.4 },
  { id: 'air-fence-s', x: 149.0, z: 203.6, halfW: 64.5, halfD: 0.4 },
  { id: 'air-fence-e', x: 213.6, z: 116.0, halfW: 0.4, halfD: 87.6 },
  { id: 'air-fence-wn', x: 84.3, z: 61.2, halfW: 0.4, halfD: 33.2 },
  { id: 'air-fence-ws', x: 84.3, z: 154.6, halfW: 0.4, halfD: 49.0 },
];

export function isInAirportRegion(x: number, z: number): boolean {
  if (
    x >= AIRPORT_CONNECTOR_ZONE.minX &&
    x <= AIRPORT_CONNECTOR_ZONE.maxX &&
    z >= AIRPORT_CONNECTOR_ZONE.minZ &&
    z <= AIRPORT_CONNECTOR_ZONE.maxZ
  ) {
    return true;
  }
  return (
    x >= AIRPORT_BOUNDS.minX &&
    x <= AIRPORT_BOUNDS.maxX &&
    z >= AIRPORT_BOUNDS.minZ &&
    z <= AIRPORT_BOUNDS.maxZ
  );
}

export function isOnRunwayOrApron(x: number, z: number): boolean {
  // Voie d'accès Est depuis Boulevard Sud
  if (
    x >= AIRPORT_CONNECTOR_ZONE.minX &&
    x <= AIRPORT_CONNECTOR_ZONE.maxX &&
    z >= AIRPORT_CONNECTOR_ZONE.minZ &&
    z <= AIRPORT_CONNECTOR_ZONE.maxZ
  ) {
    return true;
  }
  // Piste 1 Ouest
  if (x >= RUNWAY_RECT.minX && x <= RUNWAY_RECT.maxX && z >= RUNWAY_RECT.minZ && z <= RUNWAY_RECT.maxZ) {
    return true;
  }
  // Piste 2 Est
  if (
    x >= RUNWAY_EAST_RECT.minX &&
    x <= RUNWAY_EAST_RECT.maxX &&
    z >= RUNWAY_EAST_RECT.minZ &&
    z <= RUNWAY_EAST_RECT.maxZ
  ) {
    return true;
  }
  // Tarmac Ouest & Central
  if (x >= APRON_RECT.minX && x <= APRON_RECT.maxX && z >= APRON_RECT.minZ && z <= APRON_RECT.maxZ) {
    return true;
  }
  if (
    x >= APRON_CENTRAL_RECT.minX &&
    x <= APRON_CENTRAL_RECT.maxX &&
    z >= APRON_CENTRAL_RECT.minZ &&
    z <= APRON_CENTRAL_RECT.maxZ
  ) {
    return true;
  }
  // Taxiways Nord & Sud reliant les deux pistes
  if (x >= 104 && x <= 184 && z >= 46 && z <= 58) return true;
  if (x >= 104 && x <= 184 && z >= 164 && z <= 178) return true;
  // Héliports H1, H2, H3
  for (const hp of ALL_HELIPADS) {
    if (Math.hypot(x - hp.x, z - hp.z) <= hp.radius + 0.6) {
      return true;
    }
  }
  return false;
}

export function getAirportGroundY(x: number, z: number): number {
  return isOnRunwayOrApron(x, z) ? 0.02 : 0.08;
}
