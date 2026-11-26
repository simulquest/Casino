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
  nearestBoothId: string | null;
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
