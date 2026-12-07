import { AIRPORT_WALKABLE_ZONES } from './airportLayout';
import { ObstacleBox, WalkableZone } from './config';
import { PlayerCarStyle } from './garage';
import { MOTO_PARK_WALKABLE_ZONES } from './motoPark';

/**
 * Circuit de Vitesse « Bonbon Ring » — au sud de Candy City (z > 124).
 * Piste en boucle octogonale de 10m de large, barrières roues/blancs,
 * tribune ouest, et Pavillon des Paris à l'est (paris sur les courses IA).
 */

export const CIRCUIT_CONNECTOR_ZONE: WalkableZone = {
  id: 'circuit-road',
  label: 'Route du Circuit',
  minX: -5.5,
  maxX: 5.5,
  minZ: 123.6,
  maxZ: 129.4,
};

export const CIRCUIT_ZONE: WalkableZone = {
  id: 'circuit-ring',
  label: 'Circuit Vitesse Bonbon',
  minX: -52,
  maxX: 52,
  minZ: 129.4,
  maxZ: 188,
};

/** Zones franchissables en voiture/moto (ville + route du circuit + circuit + aérodrome + terrain moto). */
export const DRIVE_ZONES: WalkableZone[] = [
  CIRCUIT_CONNECTOR_ZONE,
  CIRCUIT_ZONE,
  ...AIRPORT_WALKABLE_ZONES,
  ...MOTO_PARK_WALKABLE_ZONES,
];

export const TRACK_HALF_WIDTH = 5.0;

/**
 * Boucle de piste (points dans l'ordre de course, départ = point 0 sur la
 * ligne droite sud, direction ouest). Boucle refermée sur elle-même.
 */
export const TRACK_POINTS: Array<{ x: number; z: number }> = [
  { x: 0, z: 178 }, // 0 · Ligne de départ/arrivée
  { x: -20, z: 178 }, // 1
  { x: -34, z: 174 }, // 2 · Virage sud-ouest
  { x: -38, z: 160 }, // 3 · Ligne droite ouest
  { x: -34, z: 146 }, // 4 · Virage nord-ouest
  { x: -20, z: 136 }, // 5
  { x: 0, z: 136 }, // 6 · Ligne droite nord
  { x: 20, z: 136 }, // 7
  { x: 34, z: 146 }, // 8 · Virage nord-est
  { x: 38, z: 160 }, // 9 · Ligne droite est
  { x: 34, z: 174 }, // 10 · Virage sud-est
  { x: 20, z: 178 }, // 11
];

/** Index des points de piste servant de portes de passage (8 par tour, sur les 4 côtés). */
export const GATE_TRACK_IDX = [0, 2, 3, 5, 6, 8, 9, 10];

export const GATE_RADIUS = 9.5;

/** Distance cumulée le long de la boucle (mètres) à chaque point de piste. */
export const TRACK_CUM_DIST: number[] = (() => {
  const cum = [0];
  for (let i = 1; i < TRACK_POINTS.length; i++) {
    const a = TRACK_POINTS[i - 1];
    const b = TRACK_POINTS[i];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const last = TRACK_POINTS[TRACK_POINTS.length - 1];
  const first = TRACK_POINTS[0];
  cum.push(cum[cum.length - 1] + Math.hypot(first.x - last.x, first.z - last.z));
  return cum;
})();

export const TRACK_LOOP_LENGTH = TRACK_CUM_DIST[TRACK_CUM_DIST.length - 1];

/** Progression continue (0..TRACK_LOOP_LENGTH mètres) projetée sur la boucle de piste. */
export function computeTrackSplineProgress(x: number, z: number): number {
  let bestDistSq = Infinity;
  let bestProg = 0;
  const n = TRACK_POINTS.length;
  for (let i = 0; i < n; i++) {
    const a = TRACK_POINTS[i];
    const b = TRACK_POINTS[(i + 1) % n];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lenSq));
    const px = a.x + dx * t;
    const pz = a.z + dz * t;
    const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      const segLen = TRACK_CUM_DIST[i + 1] - TRACK_CUM_DIST[i];
      bestProg = TRACK_CUM_DIST[i] + t * segLen;
    }
  }
  return bestProg;
}

export const RACE_TOTAL_LAPS = 2;

export interface RaceRacerConfig {
  id: string;
  name: string;
  style: PlayerCarStyle;
  colorHex: number;
  /** Vitesse de croisière sur l'axe de course (m/s) */
  pace: number;
  /** Slots de grille (1..3, le joueur part 4e) */
  gridSlot: number;
}

export const RACE_RACERS: RaceRacerConfig[] = [
  { id: 'ai-framboise', name: 'Éclair Framboise', style: 'supercar', colorHex: 0xf43f5e, pace: 16.4, gridSlot: 1 },
  { id: 'ai-citron', name: 'Flèche Citron', style: 'coupe', colorHex: 0xfacc15, pace: 17.6, gridSlot: 2 },
  { id: 'ai-menthe', name: 'Tempête Menthe', style: 'van', colorHex: 0x10b981, pace: 18.8, gridSlot: 3 },
];

/** Le point XZ est-il sur l'asphalte de la piste ? */
export function isOnRaceTrack(x: number, z: number): boolean {
  for (let i = 0; i < TRACK_POINTS.length; i++) {
    const a = TRACK_POINTS[i];
    const b = TRACK_POINTS[(i + 1) % TRACK_POINTS.length];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz;
    let t = ((x - a.x) * dx + (z - a.z) * dz) / lenSq;
    t = Math.max(0, Math.min(1, t));
    if (Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)) <= TRACK_HALF_WIDTH + 0.8) return true;
  }
  return false;
}

/** Point d'interaction « départ de course » (côté sud de la ligne droite sud). */
export const RACE_START_SPOT = { x: 14, z: 178, radius: 7.5 };

/** Voiture de course prêtée, garée sur la route d'accès au circuit. */
export const RACE_LOANER = {
  spot: { x: 0, z: 126.4, yaw: 0 },
  config: {
    id: 'car-course-pretee',
    name: 'Monoplace Prêtée',
    tagline: 'Bolide de la maison prêté pour le Circuit Vitesse Bonbon.',
    style: 'supercar' as PlayerCarStyle,
    colorHex: 0xef4444,
    accentCss: '#ef4444',
    price: 0,
    maxSpeed: 23.0,
    accel: 23.0,
    turnSpeed: 3.45,
    speedRating: 5,
    handlingRating: 4,
  },
};

export const RACE_LOANER_BOARD_RADIUS = 4.6;

/** Récompenses de bonbons par place d'arrivée (1re → 4e). */
export const RACE_REWARDS = [220, 120, 70, 20];

/** Corridor d'entrée (traversée de la piste nord pour rejoindre la boucle). */
export const ENTRY_CORRIDOR = { minX: -6.2, maxX: 6.2, minZ: 128.5, maxZ: 143.5 };

function barrierForEdge(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  offset: number,
  id: string,
): ObstacleBox[] {
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 0.01) return [];
  const nx = -dz / len;
  const nz = dx / len;
  const ax2 = ax + nx * offset;
  const az2 = az + nz * offset;
  const bx2 = bx + nx * offset;
  const bz2 = bz + nz * offset;

  // Subdivise les segments obliques en petits tronçons fidèles à la courbe
  // afin que leurs coins AABB n'empiètent jamais sur la chaussée asphalte.
  const isDiagonal = Math.abs(bx2 - ax2) > 0.5 && Math.abs(bz2 - az2) > 0.5;
  const subCount = isDiagonal ? Math.max(2, Math.ceil(len / 1.65)) : 1;
  const boxes: ObstacleBox[] = [];

  for (let s = 0; s < subCount; s++) {
    const t0 = s / subCount;
    const t1 = (s + 1) / subCount;
    const sx0 = ax2 + (bx2 - ax2) * t0;
    const sz0 = az2 + (bz2 - az2) * t0;
    const sx1 = ax2 + (bx2 - ax2) * t1;
    const sz1 = az2 + (bz2 - az2) * t1;
    const cx = (sx0 + sx1) * 0.5;
    const cz = (sz0 + sz1) * 0.5;
    const halfW = Math.abs(sx1 - sx0) * 0.5 + 0.42;
    const halfD = Math.abs(sz1 - sz0) * 0.5 + 0.42;
    const segId = subCount === 1 ? id : `${id}-s${s}`;

    const minX = cx - halfW;
    const maxX = cx + halfW;
    if (
      cz + halfD > ENTRY_CORRIDOR.minZ &&
      cz - halfD < ENTRY_CORRIDOR.maxZ &&
      minX < ENTRY_CORRIDOR.maxX &&
      maxX > ENTRY_CORRIDOR.minX
    ) {
      const leftSpan = ENTRY_CORRIDOR.minX - minX;
      const rightSpan = maxX - ENTRY_CORRIDOR.maxX;
      if (leftSpan > 1.4) {
        boxes.push({
          id: `${segId}-l`,
          x: minX + leftSpan / 2,
          z: cz,
          halfW: leftSpan / 2,
          halfD,
        });
      }
      if (rightSpan > 1.4) {
        boxes.push({
          id: `${segId}-r`,
          x: ENTRY_CORRIDOR.maxX + rightSpan / 2,
          z: cz,
          halfW: rightSpan / 2,
          halfD,
        });
      }
      continue;
    }

    // Laisse libre l'accès et l'intérieur du Pavillon des Paris (x >= 39.2, z [147.5, 164.5])
    if (cx + halfW > 39.2 && cz + halfD > 147.5 && cz - halfD < 164.5) {
      continue;
    }

    boxes.push({ id: segId, x: cx, z: cz, halfW, halfD });
  }

  return boxes;
}

/** Barrières intérieures + extérieures de la piste (roues/blancs). */
export const TRACK_BARRIERS: ObstacleBox[] = (() => {
  const boxes: ObstacleBox[] = [];
  const n = TRACK_POINTS.length;
  for (let i = 0; i < n; i++) {
    const a = TRACK_POINTS[i];
    const b = TRACK_POINTS[(i + 1) % n];
    boxes.push(...barrierForEdge(a.x, a.z, b.x, b.z, TRACK_HALF_WIDTH + 1.05, `track-bar-outer-${i}`));
    boxes.push(...barrierForEdge(a.x, a.z, b.x, b.z, -(TRACK_HALF_WIDTH + 1.05), `track-bar-inner-${i}`));
  }
  return boxes;
})();

/** Enceinte extérieure du domaine du circuit (avec entrée nord x [-6, 6]). */
export const CIRCUIT_PERIMETER: ObstacleBox[] = [
  { id: 'circ-fence-w', x: -51.6, z: 158.5, halfW: 0.45, halfD: 29.2 },
  { id: 'circ-fence-e', x: 51.6, z: 158.5, halfW: 0.45, halfD: 29.2 },
  { id: 'circ-fence-s', x: 0, z: 187.5, halfW: 52.0, halfD: 0.45 },
  { id: 'circ-fence-nw', x: -29, z: 129.4, halfW: 22.8, halfD: 0.45 },
  { id: 'circ-fence-ne', x: 29, z: 129.4, halfW: 22.8, halfD: 0.45 },
  // Murs de la route d'accès
  { id: 'circ-road-wall-w', x: -5.9, z: 126.5, halfW: 0.4, halfD: 3.0 },
  { id: 'circ-road-wall-e', x: 5.9, z: 126.5, halfW: 0.4, halfD: 3.0 },
];

// --- Pavillon des Paris (x [40, 50.4], z [148, 164], porte ouest) ---
export const BET_PAVILION = {
  minX: 40.0,
  maxX: 50.4,
  minZ: 148.0,
  maxZ: 164.0,
  doorZ: 156.0,
  doorHalfWidth: 1.7,
};

export const PAVILION_OBSTACLES: ObstacleBox[] = (() => {
  const { minX, maxX, minZ, maxZ, doorZ, doorHalfWidth } = BET_PAVILION;
  const t = 0.4;
  const boxes: ObstacleBox[] = [
    { id: 'pav-wall-n', x: (minX + maxX) / 2, z: minZ, halfW: (maxX - minX) / 2 + t, halfD: t },
    { id: 'pav-wall-s', x: (minX + maxX) / 2, z: maxZ, halfW: (maxX - minX) / 2 + t, halfD: t },
    { id: 'pav-wall-e', x: maxX, z: (minZ + maxZ) / 2, halfW: t, halfD: (maxZ - minZ) / 2 + t },
    // Mur ouest percé de la porte (doorZ ± doorHalfWidth)
    { id: 'pav-wall-w-n', x: minX, z: (minZ + doorZ - doorHalfWidth) / 2, halfW: t, halfD: (doorZ - doorHalfWidth - minZ) / 2 + t * 0.5 },
    { id: 'pav-wall-w-s', x: minX, z: (maxZ + doorZ + doorHalfWidth) / 2, halfW: t, halfD: (maxZ - doorZ - doorHalfWidth) / 2 + t * 0.5 },
    // Comptoir du bookmaker (fond est)
    { id: 'pav-counter', x: 47.6, z: 159.6, halfW: 1.15, halfD: 0.75 },
    { id: 'pav-screen-base', x: 49.4, z: 152.4, halfW: 0.55, halfD: 1.9 },
  ];
  return boxes;
})();

/** Tribune ouest (visuelle + collision bloc). */
export const GRANDSTAND = {
  x: -47.0,
  z: 158.0,
  halfW: 3.6,
  halfD: 11.0,
};

export const CIRCUIT_OBSTACLES: ObstacleBox[] = [
  ...TRACK_BARRIERS,
  ...CIRCUIT_PERIMETER,
  ...PAVILION_OBSTACLES,
  { id: 'circ-grandstand', x: GRANDSTAND.x, z: GRANDSTAND.z, halfW: GRANDSTAND.halfW, halfD: GRANDSTAND.halfD },
];

/** Hauteur du sol côté circuit (route légèrement surélevée comme les avenues). */
export function getCircuitGroundY(x: number, z: number): number {
  // Piste asphalte
  for (let i = 0; i < TRACK_POINTS.length; i++) {
    const a = TRACK_POINTS[i];
    const b = TRACK_POINTS[(i + 1) % TRACK_POINTS.length];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz;
    let t = ((x - a.x) * dx + (z - a.z) * dz) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const px = a.x + dx * t;
    const pz = a.z + dz * t;
    if (Math.hypot(x - px, z - pz) <= TRACK_HALF_WIDTH) return 0.02;
  }
  if (x >= CIRCUIT_CONNECTOR_ZONE.minX && x <= CIRCUIT_CONNECTOR_ZONE.maxX && z >= 123 && z <= 129.6) return 0.02;
  return 0.08; // pelouse & abords
}

export function isInCircuitRegion(x: number, z: number): boolean {
  return z >= 123.0 && z <= 188.5 && x >= -52 && x <= 52;
}
