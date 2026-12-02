import { ObstacleBox, WalkableZone } from './config';

/**
 * Aérodrome « Candy Wing » — situé à l'est de Candy City (x in [74, 150], z in [44, 186]),
 * relié directement au Boulevard Sud (z = 100) par une voie d'accès asphaltée.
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
  maxX: 148.0,
  minZ: 44.0,
  maxZ: 186.0,
};

export const AIRPORT_WALKABLE_ZONES: WalkableZone[] = [AIRPORT_CONNECTOR_ZONE, AIRPORT_ZONE];

export const AIRPORT_BOUNDS = {
  minX: 84.0,
  maxX: 148.0,
  minZ: 44.0,
  maxZ: 186.0,
};

/** Piste d'atterrissage & de décollage principale (orientée Nord–Sud, 126 m de long × 16 m de large). */
export const RUNWAY_RECT = {
  centerX: 124.0,
  centerZ: 115.0,
  minX: 116.0,
  maxX: 132.0,
  minZ: 52.0,
  maxZ: 178.0,
  width: 16.0,
  length: 126.0,
};

/** Voie de roulement (taxiway) et aire de stationnement devant le hangar et l'héliport. */
export const APRON_RECT = {
  minX: 85.0,
  maxX: 116.0,
  minZ: 88.0,
  maxZ: 132.0,
};

/** Héliport « H » lumineux. */
export const HELIPAD_SPOT = {
  x: 96.0,
  z: 120.0,
  radius: 7.4,
};

/** Tour de contrôle & Hangar (extrémité nord du tarmac, bien dégagés de la piste). */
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
  z: 56.0,
  halfW: 7.2,
  halfD: 5.4,
};

/** Point de téléportation / arrivée piéton sur l'esplanade de l'aérodrome. */
export const AIRPORT_SPAWN = {
  x: 108.0,
  z: 170.0,
  yaw: Math.PI * 0.86,
};

/** Emplacements initiaux des deux aéronefs pilotables. */
export const PLANE_SPAWN = {
  x: 124.0,
  z: 156.0,
  yaw: Math.PI, // Face au Nord (-Z) prêt pour la course d'élan de décollage sur toute la piste
};

export const HELI_SPAWN = {
  x: HELIPAD_SPOT.x,
  z: HELIPAD_SPOT.z,
  yaw: -Math.PI / 2, // Face à l'Ouest vers la skyline de Candy City
};

export const AIRCRAFT_BOARD_RADIUS = 5.4;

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
  // Hangar Candy Wing
  {
    id: HANGAR_BUILDING.id,
    x: HANGAR_BUILDING.x,
    z: HANGAR_BUILDING.z,
    halfW: HANGAR_BUILDING.halfW,
    halfD: HANGAR_BUILDING.halfD,
    y0: 0,
    h: 7.6,
  },
  // Clôtures périmétriques (laissant libre le raccordement z in [94.8, 105.2] sur le côté ouest)
  { id: 'air-fence-n', x: 116.0, z: 44.3, halfW: 31.8, halfD: 0.4 },
  { id: 'air-fence-s', x: 116.0, z: 185.7, halfW: 31.8, halfD: 0.4 },
  { id: 'air-fence-e', x: 147.6, z: 115.0, halfW: 0.4, halfD: 70.6 },
  { id: 'air-fence-wn', x: 84.3, z: 69.2, halfW: 0.4, halfD: 25.2 },
  { id: 'air-fence-ws', x: 84.3, z: 145.6, halfW: 0.4, halfD: 40.2 },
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
  // Piste N-S
  if (x >= RUNWAY_RECT.minX && x <= RUNWAY_RECT.maxX && z >= RUNWAY_RECT.minZ && z <= RUNWAY_RECT.maxZ) {
    return true;
  }
  // Tarmac & Taxiway
  if (x >= APRON_RECT.minX && x <= APRON_RECT.maxX && z >= APRON_RECT.minZ && z <= APRON_RECT.maxZ) {
    return true;
  }
  // Héliport
  if (Math.hypot(x - HELIPAD_SPOT.x, z - HELIPAD_SPOT.z) <= HELIPAD_SPOT.radius + 0.6) {
    return true;
  }
  return false;
}

export function getAirportGroundY(x: number, z: number): number {
  return isOnRunwayOrApron(x, z) ? 0.02 : 0.08;
}
