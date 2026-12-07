import {
  AIRPORT_OBSTACLES,
  AIRPORT_WALKABLE_ZONES,
  ALL_HELIPADS,
  HELIPAD_SPOT,
  RUNWAY_EAST_RECT,
  RUNWAY_RECT,
  isInAirportRegion,
} from './airportLayout';
import {
  CITY_STATIC_OBSTACLES,
  CITY_WALKABLE_ZONES,
  GARAGE_BOUNDS,
  GARAGE_INTERACT_SPOT,
  ICE_RINK_BOUNDS,
  isInsideInterior,
  isOutdoorCityCoord,
} from './cityLayout';
import {
  MEZZANINE_OBSTACLES,
  MEZZANINE_WALKABLE_ZONES,
  isOnMezzanineDeck,
  isInMezzanineRegion,
  MEZZANINE_DECK,
  STAIRS,
  MEZZ_CORRIDOR,
} from './mezzanineLayout';
import {
  BET_PAVILION,
  CIRCUIT_OBSTACLES,
  CIRCUIT_ZONE,
  isInCircuitRegion,
} from './raceLayout';
import {
  BoothConfig,
  HiddenChestConfig,
  ObstacleBox,
  STATIC_OBSTACLES,
  WALKABLE_ZONES,
  WalkableZone,
} from './config';

import {
  MOTO_PARK_CONNECTOR_ZONE,
  MOTO_PARK_OBSTACLES,
  MOTO_PARK_WALKABLE_ZONES,
  MOTO_WHOOPS_LANE,
  isInMotoParkRegion,
} from './motoPark';
import {
  SKI_CONNECTOR_ZONE,
  SKI_SLOPE_BOUNDS,
  SKI_STATIC_OBSTACLES,
  SKI_WALKABLE_ZONES,
  classifySkiRunAt,
  isInSkiRegion,
  isOnSkiRun,
} from './skiPhysics';
import { TRAIN_STATIONS } from './trainSystem';

import {
  ARCHITECTURAL_SLAB_BLOCKERS,
  CameraBlocker,
  inferArchitecturalBlockHeight,
  isArchitecturalCameraBlockerId,
} from './cameraSystem';

export type { CameraBlocker };

export const ALL_WALKABLE_ZONES: WalkableZone[] = [
  ...WALKABLE_ZONES,
  ...CITY_WALKABLE_ZONES,
  ...MEZZANINE_WALKABLE_ZONES,
  CIRCUIT_ZONE,
  ...AIRPORT_WALKABLE_ZONES,
  ...SKI_WALKABLE_ZONES,
  ...MOTO_PARK_WALKABLE_ZONES,
];
export const ALL_STATIC_OBSTACLES: ObstacleBox[] = [
  ...STATIC_OBSTACLES,
  ...CITY_STATIC_OBSTACLES,
  ...MEZZANINE_OBSTACLES,
  ...CIRCUIT_OBSTACLES,
  ...AIRPORT_OBSTACLES,
  ...SKI_STATIC_OBSTACLES,
  ...MOTO_PARK_OBSTACLES,
  ...TRAIN_STATIONS.map((st) => ({
    id: st.id,
    x: st.x,
    z: st.z,
    halfW: Math.abs(Math.sin(st.facingYaw)) > 0.5 ? 0.9 : 2.1,
    halfD: Math.abs(Math.sin(st.facingYaw)) > 0.5 ? 2.1 : 0.9,
  })),
];

/**
 * Seuls les murs architecturaux et dalles d'étage bloquent la ligne de vue caméra :
 * les bornes de jeu, meubles bas, arbres et barrières restent transparents pour la caméra.
 */
export const CAMERA_BLOCKERS: CameraBlocker[] = [
  ...ALL_STATIC_OBSTACLES.filter((box) => isArchitecturalCameraBlockerId(box.id)).map((box) => {
    const inferred = inferArchitecturalBlockHeight(box.id);
    return {
      id: box.id,
      x: box.x,
      z: box.z,
      halfW: box.halfW,
      halfD: box.halfD,
      y0: box.y0 ?? inferred.y0,
      h: box.h ?? inferred.h,
    };
  }),
  ...ARCHITECTURAL_SLAB_BLOCKERS,
];

export interface Vec2XZ {
  x: number;
  z: number;
}

/**
 * Legacy single-room clamp helper (kept for compatibility).
 */
export function clampToRoom(
  pos: Vec2XZ,
  radius: number,
  roomWidth: number,
  roomDepth: number,
  wallMargin = 0.35,
): Vec2XZ {
  const maxX = roomWidth * 0.5 - radius - wallMargin;
  const maxZ = roomDepth * 0.5 - radius - wallMargin;
  return {
    x: Math.max(-maxX, Math.min(maxX, pos.x)),
    z: Math.max(-maxZ, Math.min(maxZ, pos.z)),
  };
}

/**
 * Constrains a circular actor to the union of all 10 salons and 9 grand corridors.
 * Since STATIC_OBSTACLES already includes every solid wall AABB, this acts as a clean
 * safety net clamping out-of-bounds positions onto the nearest walkable rectangle.
 */
export function constrainToWalkableZones(
  pos: Vec2XZ,
  _radius: number,
  zones: WalkableZone[] = WALKABLE_ZONES,
): Vec2XZ {
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (pos.x >= z.minX && pos.x <= z.maxX && pos.z >= z.minZ && pos.z <= z.maxZ) {
      return pos;
    }
  }

  let bestX = pos.x;
  let bestZ = pos.z;
  let bestDistSq = Infinity;

  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const cx = Math.max(z.minX, Math.min(z.maxX, pos.x));
    const cz = Math.max(z.minZ, Math.min(z.maxZ, pos.z));
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }

  return { x: bestX, z: bestZ };
}

/**
 * Resolves circle-vs-AABB collisions and constrains actor inside multi-room floor zones.
 */
export function resolveCircleObstacles(
  pos: Vec2XZ,
  radius: number,
  obstacles: ObstacleBox[],
  _roomWidth?: number,
  _roomDepth?: number,
  zones: WalkableZone[] = WALKABLE_ZONES,
): Vec2XZ {
  let x = pos.x;
  let z = pos.z;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < obstacles.length; i++) {
      const box = obstacles[i];
      const minX = box.x - box.halfW;
      const maxX = box.x + box.halfW;
      const minZ = box.z - box.halfD;
      const maxZ = box.z + box.halfD;

      const closestX = Math.max(minX, Math.min(maxX, x));
      const closestZ = Math.max(minZ, Math.min(maxZ, z));

      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          x += (dx / dist) * overlap;
          z += (dz / dist) * overlap;
        } else {
          const penLeft = Math.abs(x - minX);
          const penRight = Math.abs(maxX - x);
          const penTop = Math.abs(z - minZ);
          const penBottom = Math.abs(maxZ - z);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);

          if (minPen === penLeft) x = minX - radius;
          else if (minPen === penRight) x = maxX + radius;
          else if (minPen === penTop) z = minZ - radius;
          else z = maxZ + radius;
        }
      }
    }

    const constrained = constrainToWalkableZones({ x, z }, radius, zones);
    x = constrained.x;
    z = constrained.z;
  }

  return { x, z };
}

/**
 * Returns the closest interactive booth within its interactRadius, or null.
 */
export function findNearestBooth(
  pos: Vec2XZ,
  booths: BoothConfig[],
): { booth: BoothConfig; distance: number } | null {
  let bestBooth: BoothConfig | null = null;
  let bestDist = Infinity;

  for (let i = 0; i < booths.length; i++) {
    const booth = booths[i];
    const dx = pos.x - booth.x;
    const dz = pos.z - booth.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist <= booth.interactRadius && dist < bestDist) {
      bestDist = dist;
      bestBooth = booth;
    }
  }

  return bestBooth ? { booth: bestBooth, distance: bestDist } : null;
}

/**
 * Returns the closest unopened hidden treasure chest within its interactRadius, or null.
 */
export function findNearestHiddenChest(
  pos: Vec2XZ,
  chests: HiddenChestConfig[],
  openedIds: Set<string>,
): { chest: HiddenChestConfig; distance: number } | null {
  let bestChest: HiddenChestConfig | null = null;
  let bestDist = Infinity;

  for (let i = 0; i < chests.length; i++) {
    const chest = chests[i];
    if (openedIds.has(chest.id)) continue;
    const dx = pos.x - chest.x;
    const dz = pos.z - chest.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist <= chest.interactRadius && dist < bestDist) {
      bestDist = dist;
      bestChest = chest;
    }
  }

  return bestChest ? { chest: bestChest, distance: bestDist } : null;
}

export function isNearGarage(pos: Vec2XZ): boolean {
  return (
    Math.hypot(pos.x - GARAGE_INTERACT_SPOT.x, pos.z - GARAGE_INTERACT_SPOT.z) <=
    GARAGE_INTERACT_SPOT.radius
  );
}

/**
 * Human-readable salon, corridor, city district, interior, mezzanine, or circuit label
 * for current XZ coordinates.
 */
export function getRoomLabelAt(pos: Vec2XZ): string {
  // Zone Alpine & Grand Domaine du Mont Bonbon
  if (isInSkiRegion(pos.x, pos.z)) {
    if (isOnSkiRun(pos.x, pos.z)) {
      if (pos.z <= SKI_SLOPE_BOUNDS.summitEndZ + 2) return 'Sommet Mont Bonbon · Départ Ski';
      if (pos.z >= SKI_SLOPE_BOUNDS.baseStartZ - 2) return 'Base Mont Bonbon · Arrivée & Télésiège';
      return classifySkiRunAt(pos.x, pos.z).name;
    }
    if (pos.x <= SKI_CONNECTOR_ZONE.maxX) return 'Sentier du Mont Bonbon';
  }

  // Terrain de Ride Moto (Bosses, Sauts & Figures)
  if (isInMotoParkRegion(pos.x, pos.z)) {
    if (pos.z > MOTO_PARK_CONNECTOR_ZONE.minZ && pos.z <= MOTO_PARK_CONNECTOR_ZONE.maxZ) {
      return 'Accès Terrain Moto';
    }
    if (
      pos.x >= MOTO_WHOOPS_LANE.minX &&
      pos.x <= MOTO_WHOOPS_LANE.maxX &&
      pos.z >= MOTO_WHOOPS_LANE.minZ &&
      pos.z <= MOTO_WHOOPS_LANE.maxZ
    ) {
      return 'Piste des Bosses · Moto Park';
    }
    return 'Terrain de Ride Moto';
  }

  // Exterior Candy City, Airport & Circuit districts
  if (isOutdoorCityCoord(pos.x, pos.z)) {
    if (isInAirportRegion(pos.x, pos.z)) {
      if (pos.x >= RUNWAY_RECT.minX && pos.x <= RUNWAY_RECT.maxX && pos.z >= RUNWAY_RECT.minZ && pos.z <= RUNWAY_RECT.maxZ) {
        return 'Piste de Décollage · 18/36';
      }
      if (
        pos.x >= RUNWAY_EAST_RECT.minX &&
        pos.x <= RUNWAY_EAST_RECT.maxX &&
        pos.z >= RUNWAY_EAST_RECT.minZ &&
        pos.z <= RUNWAY_EAST_RECT.maxZ
      ) {
        return 'Piste Est · 18L/36R';
      }
      if (Math.hypot(pos.x - HELIPAD_SPOT.x, pos.z - HELIPAD_SPOT.z) <= HELIPAD_SPOT.radius + 1.2) {
        return 'Héliport Candy Wing';
      }
      for (const hp of ALL_HELIPADS) {
        if (Math.hypot(pos.x - hp.x, pos.z - hp.z) <= hp.radius + 1.2) {
          return `Héliport ${hp.label}`;
        }
      }
      if (pos.x < 85) return "Route de l'Aérodrome";
      return 'Aérodrome Candy Wing';
    }
    if (isInCircuitRegion(pos.x, pos.z)) {
      if (
        pos.x >= BET_PAVILION.minX &&
        pos.x <= BET_PAVILION.maxX &&
        pos.z >= BET_PAVILION.minZ &&
        pos.z <= BET_PAVILION.maxZ
      ) {
        return 'Pavillon des Paris';
      }
      if (pos.z <= 129.6) return 'Route du Circuit';
      return 'Circuit Vitesse Bonbon';
    }
    if (
      pos.x >= GARAGE_BOUNDS.minX &&
      pos.x <= GARAGE_BOUNDS.maxX &&
      pos.z >= GARAGE_BOUNDS.minZ &&
      pos.z <= GARAGE_BOUNDS.maxZ
    ) {
      return 'Garage Candy Motors';
    }
    const interior = isInsideInterior(pos);
    if (interior) return interior.name;

    if (
      pos.x >= ICE_RINK_BOUNDS.minX &&
      pos.x <= ICE_RINK_BOUNDS.maxX &&
      pos.z >= ICE_RINK_BOUNDS.minZ &&
      pos.z <= ICE_RINK_BOUNDS.maxZ
    ) {
      return 'Grande Patinoire de Noël';
    }

    if (pos.x < -98 && pos.z >= 70 && pos.z <= 86 && pos.x >= -121) {
      return 'Place du Marché de Noël';
    }
    if (pos.x <= -72 && pos.z < 50.8) {
      if (pos.z >= 10.8 && pos.z <= 21.2) return "Boulevard de l'Étoile Polaire";
      return 'Quartier Nord-Ouest · Candy City';
    }
    if (pos.x <= -72 && pos.z > 105.2) {
      if (pos.z >= 142.8 && pos.z <= 153.2) return 'Boulevard des Sapins';
      return 'Quartier de la Patinoire';
    }
    if (pos.x <= -72) return 'Faubourg Polaire · Ouest';
    if (pos.x >= 53 && pos.z > 105.2) return 'Promenade des Aviateurs';
    if (pos.x < -44 && pos.z <= 38.5) return 'Parc Ouest du Casino';

    if (pos.z <= 38.2 && Math.abs(pos.x) <= 4.5) return 'Porte du Casino';
    if (pos.z < 50.8 && Math.abs(pos.x) < 26) return 'Parvis du Candy Casino';
    if (pos.z < 50.8) return 'Esplanade Nord';
    if (pos.z >= 50.8 && pos.z <= 61.2) return 'Boulevard du Casino';
    if (pos.z >= 94.8 && pos.z <= 105.2) return 'Avenue des Confiseries';
    if (pos.z > 105.2 && Math.abs(pos.x) <= 14) return "Place de l'Horloge";
    if (pos.z > 105.2) return 'Quartier Sud · Candy City';
    if (Math.abs(pos.x) <= 16.5 && pos.z >= 62 && pos.z <= 94) return 'Place de la Fontaine';
    if (pos.x < -16.5 && pos.x > -31 && pos.z >= 62 && pos.z <= 94) return 'Pâtisserie Royale';
    if (pos.x > 16.5 && pos.x < 31 && pos.z >= 62 && pos.z <= 94) return 'Cinéma Palace';
    if (pos.x <= -31) return 'Quartier Ouest · Hôtel';
    if (pos.x >= 31) return 'Quartier Est · Banque';
    return 'Candy City';
  }

  // Étage Mezzanine (aile Est surélevée du casino)
  if (isInMezzanineRegion(pos.x, pos.z)) {
    if (pos.x >= MEZZANINE_DECK.minX) {
      if (isOnMezzanineDeck(pos.x, pos.z)) {
        if (pos.z >= -9.6) return 'Foyer de l’Étage';
        if (pos.x <= 72.5) return 'Salon Céleste';
        return 'Salon Néon';
      }
      return 'Grand Escalier Doré';
    }
    return 'Galerie Montante';
  }
  if (pos.x >= STAIRS.minX - 0.4 && pos.x <= STAIRS.maxX && Math.abs(pos.z) <= 3.4) {
    return 'Grand Escalier Doré';
  }
  if (pos.x >= MEZZ_CORRIDOR.minX && pos.x <= MEZZ_CORRIDOR.maxX && Math.abs(pos.z) <= 4.4) {
    return 'Galerie Montante';
  }

  // Check exact salons first (non-overlapping), then corridors
  if (pos.x >= -12 && pos.x <= 12 && pos.z >= -11 && pos.z <= 11) return 'Salon Central';

  if (pos.x >= -42 && pos.x <= -22 && pos.z >= -35 && pos.z <= -21) return 'Salon Saphir · Nord-Ouest';
  if (pos.x >= -42 && pos.x <= -22 && pos.z >= 21 && pos.z <= 35) return 'Salon Rubis · Sud-Ouest';
  if (pos.x >= -40 && pos.x <= -24 && pos.z >= -11 && pos.z <= 11) return 'Salon Royal · Ouest';

  if (pos.x >= 22 && pos.x <= 42 && pos.z >= -35 && pos.z <= -21) return 'Salon Topaze · Nord-Est';
  if (pos.x >= 22 && pos.x <= 42 && pos.z >= 21 && pos.z <= 35) return 'Salon Améthyste · Sud-Est';
  if (pos.x >= 24 && pos.x <= 40 && pos.z >= -11 && pos.z <= 11) return 'Salon Diamant · Est';

  if (pos.z <= -47) return "Salon d'Or · Sanctuaire";
  if (pos.z >= -37 && pos.z <= -23 && pos.x >= -14 && pos.x <= 14) return 'Salon Impérial · Nord';
  if (pos.z >= 23 && pos.z <= 37 && pos.x >= -14 && pos.x <= 14) return 'Salon Émeraude · Sud';

  // Corridors
  if (pos.x < -12 && pos.z >= -4.2 && pos.z <= 4.2) return 'Couloir Ouest';
  if (pos.x > 12 && pos.z >= -4.2 && pos.z <= 4.2) return 'Couloir Est';
  if (pos.x < -20 && pos.z < -11) return 'Couloir Nord-Ouest';
  if (pos.x < -20 && pos.z > 11) return 'Couloir Sud-Ouest';
  if (pos.x > 20 && pos.z < -11) return 'Couloir Nord-Est';
  if (pos.x > 20 && pos.z > 11) return 'Couloir Sud-Est';
  if (pos.z < -37) return 'Couloir du Trésor';
  if (pos.z < -11) return 'Couloir Nord';
  if (pos.z > 11) return 'Couloir Sud';

  return 'Salon Central';
}
