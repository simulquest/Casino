import {
  ROOM_BOUNDARY_DEPTH,
  ROOM_BOUNDARY_WIDTH,
  WALKABLE_ZONES,
  WORLD_MIN_X,
  WORLD_MIN_Z,
  WalkableZone,
} from './config';

export interface MinimapSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  npcs: Array<{ x: number; z: number }>;
  cityCars?: Array<{ x: number; z: number }>;
  trainPos?: { x: number; z: number } | null;
  playerCarPos?: { x: number; z: number } | null;
  aircraft?: Array<{ id?: string; kind: 'plane' | 'helicopter'; x: number; z: number; isAi?: boolean }>;
  isFlying?: boolean;
  nearestBoothId: string | null;
  racers?: Array<{ x: number; z: number }>;
  nextGate?: { x: number; z: number } | null;
  skiRacers?: Array<{ x: number; z: number; color?: string }>;
  skiNextCheckpoint?: { x: number; z: number } | null;
}

export const CITY_MAP_MIN_X = -150;
export const CITY_MAP_MAX_X = 86;
export const CITY_MAP_MIN_Z = 2;
export const CITY_MAP_MAX_Z = 172;

export interface MapBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Bornes d'affichage de l'étage Mezzanine, Circuit, Aérodrome et Domaine Ski. */
export const MEZZANINE_MAP_BOUNDS = { minX: 38, maxX: 90, minZ: -64, maxZ: 6 };
export const CIRCUIT_MAP_BOUNDS = { minX: -52, maxX: 52, minZ: 123, maxZ: 188 };
export const AIRPORT_MAP_BOUNDS = { minX: 70, maxX: 218, minZ: 26, maxZ: 206 };
export const SKI_MAP_BOUNDS = { minX: -356, maxX: -140, minZ: -214, maxZ: 152 };
export const MOTO_PARK_MAP_BOUNDS = { minX: -162, maxX: -46, minZ: -116, maxZ: 20 };

/** Projette des coordonnées monde selon des bornes arbitraires (étage, circuit...). */
export function boundsToWorldToMinimap(
  worldX: number,
  worldZ: number,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  mapWidth: number,
  mapHeight: number,
  padding = 8,
): MinimapPoint {
  const usableW = mapWidth - padding * 2;
  const usableH = mapHeight - padding * 2;
  const nx = (worldX - bounds.minX) / (bounds.maxX - bounds.minX);
  const nz = (worldZ - bounds.minZ) / (bounds.maxZ - bounds.minZ);
  return {
    x: padding + Math.max(0, Math.min(1, nx)) * usableW,
    y: padding + Math.max(0, Math.min(1, nz)) * usableH,
  };
}

export function boundsToMinimapRect(
  minX: number,
  minZ: number,
  maxX: number,
  maxZ: number,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  mapWidth: number,
  mapHeight: number,
  padding = 8,
): { x: number; y: number; w: number; h: number } {
  const tl = boundsToWorldToMinimap(minX, minZ, bounds, mapWidth, mapHeight, padding);
  const br = boundsToWorldToMinimap(maxX, maxZ, bounds, mapWidth, mapHeight, padding);
  return { x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y };
}

export function cityWorldToMinimap(
  worldX: number,
  worldZ: number,
  mapWidth: number,
  mapHeight: number,
  padding = 8,
): MinimapPoint {
  const usableW = mapWidth - padding * 2;
  const usableH = mapHeight - padding * 2;
  const nx = (worldX - CITY_MAP_MIN_X) / (CITY_MAP_MAX_X - CITY_MAP_MIN_X);
  const nz = (worldZ - CITY_MAP_MIN_Z) / (CITY_MAP_MAX_Z - CITY_MAP_MIN_Z);
  return {
    x: padding + Math.max(0, Math.min(1, nx)) * usableW,
    y: padding + Math.max(0, Math.min(1, nz)) * usableH,
  };
}

export interface MinimapPoint {
  x: number;
  y: number;
}

export interface MinimapRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  isCorridor: boolean;
}

/**
 * Projects world (x, z) coordinates across the 84m x 96m 10-salon palace into SVG minimap space.
 */
export function worldToMinimap(
  worldX: number,
  worldZ: number,
  mapWidth: number,
  mapHeight: number,
  padding = 8,
): MinimapPoint {
  const usableW = mapWidth - padding * 2;
  const usableH = mapHeight - padding * 2;
  const nx = (worldX - WORLD_MIN_X) / ROOM_BOUNDARY_WIDTH;
  const nz = (worldZ - WORLD_MIN_Z) / ROOM_BOUNDARY_DEPTH;
  return {
    x: padding + Math.max(0, Math.min(1, nx)) * usableW,
    y: padding + Math.max(0, Math.min(1, nz)) * usableH,
  };
}

/**
 * Projects walkable rooms and corridors into SVG rectangles for minimap rendering.
 */
export function getMinimapRects(
  mapWidth: number,
  mapHeight: number,
  padding = 8,
  zones: WalkableZone[] = WALKABLE_ZONES,
): MinimapRect[] {
  return zones.map((z) => {
    const tl = worldToMinimap(z.minX, z.minZ, mapWidth, mapHeight, padding);
    const br = worldToMinimap(z.maxX, z.maxZ, mapWidth, mapHeight, padding);
    return {
      id: z.id,
      x: tl.x,
      y: tl.y,
      w: br.x - tl.x,
      h: br.y - tl.y,
      isCorridor: z.id.startsWith('corridor'),
    };
  });
}
