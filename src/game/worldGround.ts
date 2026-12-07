import { getAirportGroundY, isInAirportRegion } from './airportLayout';
import {
  CITY_ROADS,
  GARAGE_BOUNDS,
  ENTERABLE_INTERIORS,
  ICE_RINK_BOUNDS,
  isOutdoorCityCoord,
} from './cityLayout';
import { getMezzanineGroundY } from './mezzanineLayout';
import { getMotoParkGroundY, isInMotoParkRegion } from './motoPark';
import { isInCircuitRegion, getCircuitGroundY } from './raceLayout';
import { getSkiGroundY, isInSkiRegion } from './skiPhysics';

/** Hauteur du plancher intérieur des bâtiments accessibles (dessus du socle). */
export const INTERIOR_FLOOR_Y = 0.66;

function getInteriorGroundY(x: number, z: number): number | null {
  for (const int of ENTERABLE_INTERIORS) {
    const dzN = int.door.centerZ - int.door.halfWidth;
    const dzS = int.door.centerZ + int.door.halfWidth;
    // Intérieur
    if (x >= int.minX + 0.4 && x <= int.maxX - 0.4 && z >= int.minZ + 0.4 && z <= int.maxZ - 0.4) {
      return INTERIOR_FLOOR_Y;
    }
    // Bande de seuil devant la porte
    const nearDoorX =
      int.door.side === 'east'
        ? x >= int.maxX - 1.3 && x <= int.maxX + 1.3
        : x >= int.minX - 1.3 && x <= int.minX + 1.3;
    if (nearDoorX && z >= dzN - 0.4 && z <= dzS + 0.4) {
      return INTERIOR_FLOOR_Y;
    }
  }
  return null;
}

/**
 * Hauteur du sol (Y) en fonction de la position XZ :
 * rez-de-chaussée du palais, ville, garage, intérieurs accessibles,
 * patinoire, étage mezzanine (rampe d'escalier incluse), circuit, aérodrome, terrain moto et piste de ski.
 */
export function getGroundYAt(x: number, z: number): number {
  const mezz = getMezzanineGroundY(x, z);
  if (mezz !== null) return mezz;
  if (isInSkiRegion(x, z)) return getSkiGroundY(x, z);
  if (isInMotoParkRegion(x, z)) return getMotoParkGroundY(x, z);
  if (isInAirportRegion(x, z)) return getAirportGroundY(x, z);
  if (isInCircuitRegion(x, z)) return getCircuitGroundY(x, z);
  const interior = getInteriorGroundY(x, z);
  if (interior !== null) return interior;
  if (!isOutdoorCityCoord(x, z)) return 0;
  if (
    x >= GARAGE_BOUNDS.minX &&
    x <= GARAGE_BOUNDS.maxX &&
    z >= GARAGE_BOUNDS.minZ &&
    z <= GARAGE_BOUNDS.maxZ
  ) {
    return 0.112;
  }
  if (x >= GARAGE_BOUNDS.doorMinX - 0.3 && x <= GARAGE_BOUNDS.doorMaxX + 0.3 && z > GARAGE_BOUNDS.maxZ && z <= 51.0) {
    return 0.085;
  }
  for (let i = 0; i < CITY_ROADS.length; i++) {
    const r = CITY_ROADS[i];
    if (Math.abs(x - r.x) <= r.width * 0.5 && Math.abs(z - r.z) <= r.depth * 0.5) {
      return 0.02;
    }
  }
  if (
    x >= ICE_RINK_BOUNDS.minX &&
    x <= ICE_RINK_BOUNDS.maxX &&
    z >= ICE_RINK_BOUNDS.minZ &&
    z <= ICE_RINK_BOUNDS.maxZ
  ) {
    return 0.095;
  }
  if (z >= 37 && z < 50.8 && Math.abs(x) < 14) return 0.092;
  if (Math.abs(x) <= 12.5 && z >= 65.5 && z <= 90.5) return 0.095;
  return 0.08;
}
