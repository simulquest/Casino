import { CITY_BUILDINGS, GARAGE_BOUNDS } from './cityLayout';

export interface RoadNode {
  id: string;
  x: number;
  z: number;
  neighbors: string[];
}

export const ROAD_NODES: RoadNode[] = [
  { id: 'r-nw', x: -66, z: 56, neighbors: ['r-n1', 'r-sw'] },
  { id: 'r-n1', x: -36, z: 56, neighbors: ['r-nw', 'r-n2', 'r-s1'] },
  { id: 'r-n2', x: 36, z: 56, neighbors: ['r-n1', 'r-ne', 'r-s2'] },
  { id: 'r-ne', x: 66, z: 56, neighbors: ['r-n2', 'r-se'] },
  { id: 'r-sw', x: -66, z: 100, neighbors: ['r-nw', 'r-s1'] },
  { id: 'r-s1', x: -36, z: 100, neighbors: ['r-sw', 'r-s2', 'r-n1'] },
  { id: 'r-s2', x: 36, z: 100, neighbors: ['r-s1', 'r-se', 'r-n2'] },
  { id: 'r-se', x: 66, z: 100, neighbors: ['r-s2', 'r-ne'] },
];

const ROAD_NODE_MAP = new Map<string, RoadNode>(ROAD_NODES.map((n) => [n.id, n]));

export type CarStyle = 'sedan' | 'coupe' | 'taxi' | 'van';

export interface CityCarState {
  id: string;
  style: CarStyle;
  colorHex: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  maxSpeed: number;
  fromNodeId: string;
  toNodeId: string;
  wheelPhase: number;
  blockedTimer: number;
}

const LANE_OFFSET = 2.45; // Right-hand driving lane offset

function computeLanePoint(from: RoadNode, to: RoadNode): { x: number; z: number; dx: number; dz: number } {
  const vx = to.x - from.x;
  const vz = to.z - from.z;
  const len = Math.hypot(vx, vz) || 1;
  const fx = vx / len;
  const fz = vz / len;
  // Right-hand side perpendicular vector when facing (fx, fz): (-fz, fx)
  const rx = -fz;
  const rz = fx;
  return {
    x: to.x + rx * LANE_OFFSET,
    z: to.z + rz * LANE_OFFSET,
    dx: fx,
    dz: fz,
  };
}

function pickNextRoadNode(
  currentId: string,
  prevId: string,
  cars: CityCarState[],
  selfId: string,
  randFn = Math.random,
): RoadNode {
  const node = ROAD_NODE_MAP.get(currentId) ?? ROAD_NODES[0];
  const candidates = node.neighbors.filter((id) => id !== prevId);
  const pool = candidates.length > 0 ? candidates : node.neighbors;

  // Prefer less-crowded outgoing edges so cars spread naturally across all boulevards
  let bestPool = pool;
  let minCount = Infinity;
  for (const candId of pool) {
    let count = 0;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (c.id !== selfId && c.fromNodeId === currentId && c.toNodeId === candId) {
        count++;
      }
    }
    if (count < minCount) {
      minCount = count;
      bestPool = [candId];
    } else if (count === minCount) {
      bestPool.push(candId);
    }
  }

  const chosenId = bestPool[Math.floor(randFn() * bestPool.length) % bestPool.length];
  return ROAD_NODE_MAP.get(chosenId) ?? node;
}

const CAR_SEEDS: Array<{
  id: string;
  style: CarStyle;
  colorHex: number;
  from: string;
  to: string;
  progress: number;
  speed: number;
}> = [
  { id: 'car-01', style: 'taxi', colorHex: 0xfacc15, from: 'r-nw', to: 'r-n1', progress: 0.35, speed: 9.6 },
  { id: 'car-02', style: 'coupe', colorHex: 0xe11d48, from: 'r-n1', to: 'r-n2', progress: 0.25, speed: 10.6 },
  { id: 'car-03', style: 'sedan', colorHex: 0x2563eb, from: 'r-n2', to: 'r-n1', progress: 0.3, speed: 9.2 },
  { id: 'car-04', style: 'van', colorHex: 0x10b981, from: 'r-ne', to: 'r-se', progress: 0.45, speed: 8.8 },
  { id: 'car-05', style: 'coupe', colorHex: 0xf97316, from: 'r-s2', to: 'r-s1', progress: 0.35, speed: 10.2 },
  { id: 'car-06', style: 'sedan', colorHex: 0xf8fafc, from: 'r-s1', to: 'r-sw', progress: 0.4, speed: 9.1 },
  { id: 'car-07', style: 'taxi', colorHex: 0xfbbf24, from: 'r-sw', to: 'r-nw', progress: 0.5, speed: 9.6 },
  { id: 'car-08', style: 'van', colorHex: 0x8b5cf6, from: 'r-n1', to: 'r-s1', progress: 0.45, speed: 8.9 },
  { id: 'car-09', style: 'sedan', colorHex: 0x0ea5e9, from: 'r-s2', to: 'r-n2', progress: 0.5, speed: 9.4 },
  { id: 'car-10', style: 'coupe', colorHex: 0xec4899, from: 'r-n2', to: 'r-ne', progress: 0.45, speed: 10.2 },
];

export function createInitialCars(): CityCarState[] {
  return CAR_SEEDS.map((s) => {
    const from = ROAD_NODE_MAP.get(s.from)!;
    const to = ROAD_NODE_MAP.get(s.to)!;
    const lane = computeLanePoint(from, to);
    const startX = from.x + (lane.x - to.x) + (to.x - from.x) * s.progress;
    const startZ = from.z + (lane.z - to.z) + (to.z - from.z) * s.progress;
    return {
      id: s.id,
      style: s.style,
      colorHex: s.colorHex,
      x: startX,
      z: startZ,
      yaw: Math.atan2(lane.dx, lane.dz),
      speed: s.speed,
      maxSpeed: s.speed,
      fromNodeId: s.from,
      toNodeId: s.to,
      wheelPhase: 0,
      blockedTimer: 0,
    };
  });
}

export function stepCityCars(
  cars: CityCarState[],
  dt: number,
  playerPos?: { x: number; z: number },
  randFn = Math.random,
): void {
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i];
    const from = ROAD_NODE_MAP.get(car.fromNodeId);
    const to = ROAD_NODE_MAP.get(car.toNodeId);
    if (!from || !to) continue;

    const targetPt = computeLanePoint(from, to);
    const dx = targetPt.x - car.x;
    const dz = targetPt.z - car.z;
    const distToTarget = Math.hypot(dx, dz);

    const fwdX = Math.sin(car.yaw);
    const fwdZ = Math.cos(car.yaw);
    const rightX = -fwdZ;
    const rightZ = fwdX;

    let blockedByPlayer = false;
    let blockedByCar = false;
    let leadCarSpeed = car.maxSpeed;

    // 1. Brake politely if player is directly in our driving lane ahead
    if (playerPos) {
      const pdx = playerPos.x - car.x;
      const pdz = playerPos.z - car.z;
      const pFwd = pdx * fwdX + pdz * fwdZ;
      const pLat = pdx * rightX + pdz * rightZ;
      if (pFwd > 0.3 && pFwd < 4.6 && Math.abs(pLat) < 1.65) {
        blockedByPlayer = true;
      }
    }

    // 2. Lane headway check: only yield to cars directly ahead in our path, never create permanent intersection deadlocks
    if (!blockedByPlayer) {
      for (let j = 0; j < cars.length; j++) {
        if (i === j) continue;
        const other = cars[j];
        const odx = other.x - car.x;
        const odz = other.z - car.z;
        const oFwd = odx * fwdX + odz * fwdZ;
        const oLat = odx * rightX + odz * rightZ;

        if (oFwd > 0.3 && oFwd < 5.6 && Math.abs(oLat) < 1.75) {
          const otherFwdX = Math.sin(other.yaw);
          const otherFwdZ = Math.cos(other.yaw);
          const align = fwdX * otherFwdX + fwdZ * otherFwdZ;
          // If same lane direction, follow smoothly; if crossing at intersection, yield only briefly unless lower-index car passes first
          if (align > 0.45) {
            if (oFwd < 4.4 || other.speed < 1.0) {
              blockedByCar = true;
            } else {
              leadCarSpeed = Math.min(leadCarSpeed, Math.max(3.5, other.speed));
            }
          } else if (oFwd < 4.5 && i > j) {
            blockedByCar = true;
          }
        }
      }
    }

    // Deadlock breaker: if waiting behind another car for > 1.3s, smoothly creep forward to clear any intersection knot
    if (blockedByCar) {
      car.blockedTimer += dt;
      if (car.blockedTimer > 1.3) {
        blockedByCar = false;
        car.blockedTimer = 0;
        leadCarSpeed = car.maxSpeed * 0.65;
      }
    } else {
      car.blockedTimer = 0;
    }

    const desiredSpeed = blockedByPlayer || blockedByCar ? 0 : leadCarSpeed;
    car.speed += (desiredSpeed - car.speed) * Math.min(1, 7.0 * dt);

    if (distToTarget < 1.8) {
      const next = pickNextRoadNode(car.toNodeId, car.fromNodeId, cars, car.id, randFn);
      car.fromNodeId = car.toNodeId;
      car.toNodeId = next.id;
    } else if (car.speed > 0.05) {
      const nx = dx / distToTarget;
      const nz = dz / distToTarget;
      const step = Math.min(distToTarget, car.speed * dt);
      car.x += nx * step;
      car.z += nz * step;
      car.wheelPhase += step * 2.8;

      const desiredYaw = Math.atan2(nx, nz);
      let diff = desiredYaw - car.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      car.yaw += diff * Math.min(1, 9.5 * dt);
    }
  }
}

// --- City Pedestrian Sidewalk & Crosswalk Graph (Aligned with CITY_CROSSWALKS!) ---

export interface PedestrianNode {
  id: string;
  x: number;
  z: number;
  neighbors: string[];
  pauseChance: number;
}

export const PEDESTRIAN_NODES: PedestrianNode[] = [
  // Casino Parvis & Garage Frontage
  { id: 'p-parvis-c', x: 0, z: 45, neighbors: ['p-parvis-w', 'p-parvis-e', 'p-xwalk-c-n'], pauseChance: 0.4 },
  { id: 'p-parvis-w', x: -12, z: 46, neighbors: ['p-parvis-c', 'p-blvd-n-w1', 'p-parvis-far-w'], pauseChance: 0.35 },
  { id: 'p-parvis-e', x: 12, z: 46, neighbors: ['p-parvis-c', 'p-blvd-n-e1', 'p-parvis-far-e'], pauseChance: 0.35 },
  { id: 'p-parvis-far-w', x: -45, z: 49.5, neighbors: ['p-parvis-w', 'p-blvd-n-w2'], pauseChance: 0.45 },
  { id: 'p-parvis-far-e', x: 43.5, z: 49.5, neighbors: ['p-parvis-e', 'p-blvd-n-e2'], pauseChance: 0.45 },

  // North Boulevard Crosswalks (x = -24, 0, +24; North curb z = 49.5, South curb z = 62.5)
  { id: 'p-blvd-n-w2', x: -24, z: 49.5, neighbors: ['p-parvis-far-w', 'p-blvd-n-w1', 'p-blvd-s-w2'], pauseChance: 0.1 },
  { id: 'p-blvd-n-e2', x: 24, z: 49.5, neighbors: ['p-parvis-far-e', 'p-blvd-n-e1', 'p-blvd-s-e2'], pauseChance: 0.1 },
  { id: 'p-xwalk-c-n', x: 0, z: 49.5, neighbors: ['p-parvis-c', 'p-blvd-n-w1', 'p-blvd-n-e1', 'p-xwalk-c-s'], pauseChance: 0.05 },
  { id: 'p-xwalk-c-s', x: 0, z: 62.5, neighbors: ['p-xwalk-c-n', 'p-plaza-n', 'p-blvd-s-w2', 'p-blvd-s-e2'], pauseChance: 0.1 },
  { id: 'p-blvd-s-w2', x: -24, z: 62.5, neighbors: ['p-blvd-n-w2', 'p-xwalk-c-s', 'p-west-st-n'], pauseChance: 0.15 },
  { id: 'p-blvd-s-e2', x: 24, z: 62.5, neighbors: ['p-blvd-n-e2', 'p-xwalk-c-s', 'p-east-st-n'], pauseChance: 0.15 },
  { id: 'p-blvd-n-w1', x: -12, z: 49.5, neighbors: ['p-parvis-w', 'p-xwalk-c-n', 'p-blvd-n-w2'], pauseChance: 0.2 },
  { id: 'p-blvd-n-e1', x: 12, z: 49.5, neighbors: ['p-parvis-e', 'p-xwalk-c-n', 'p-blvd-n-e2'], pauseChance: 0.2 },

  // Place de la Fontaine & Cafe / Cinema
  { id: 'p-plaza-n', x: 0, z: 69, neighbors: ['p-xwalk-c-s', 'p-plaza-w', 'p-plaza-e'], pauseChance: 0.45 },
  { id: 'p-plaza-w', x: -11, z: 78, neighbors: ['p-plaza-n', 'p-plaza-s', 'p-cafe'], pauseChance: 0.5 },
  { id: 'p-cafe', x: -13.5, z: 78, neighbors: ['p-plaza-w'], pauseChance: 0.7 },
  { id: 'p-plaza-e', x: 11, z: 78, neighbors: ['p-plaza-n', 'p-plaza-s', 'p-cinema'], pauseChance: 0.5 },
  { id: 'p-cinema', x: 14.5, z: 78, neighbors: ['p-plaza-e'], pauseChance: 0.7 },
  { id: 'p-plaza-s', x: 0, z: 87, neighbors: ['p-plaza-w', 'p-plaza-e', 'p-south-xwalk-n'], pauseChance: 0.45 },

  // West & East Avenues Crosswalks (z = 65 & z = 91 across x = -36 & x = +36)
  { id: 'p-west-st-n', x: -29.5, z: 65, neighbors: ['p-blvd-s-w2', 'p-west-st-s', 'p-hotel-front'], pauseChance: 0.15 },
  { id: 'p-west-st-s', x: -29.5, z: 91, neighbors: ['p-west-st-n', 'p-south-xwalk-w-n', 'p-west-block-s'], pauseChance: 0.15 },
  { id: 'p-hotel-front', x: -42.5, z: 65, neighbors: ['p-west-st-n', 'p-west-block-s'], pauseChance: 0.45 },
  { id: 'p-west-block-s', x: -42.5, z: 91, neighbors: ['p-hotel-front', 'p-west-st-s'], pauseChance: 0.45 },

  { id: 'p-east-st-n', x: 29.5, z: 65, neighbors: ['p-blvd-s-e2', 'p-east-st-s', 'p-bank-front'], pauseChance: 0.15 },
  { id: 'p-east-st-s', x: 29.5, z: 91, neighbors: ['p-east-st-n', 'p-south-xwalk-e-n', 'p-east-block-s'], pauseChance: 0.15 },
  { id: 'p-bank-front', x: 42.5, z: 65, neighbors: ['p-east-st-n', 'p-east-block-s'], pauseChance: 0.45 },
  { id: 'p-east-block-s', x: 42.5, z: 91, neighbors: ['p-bank-front', 'p-east-st-s'], pauseChance: 0.45 },

  // South Avenue Crosswalks (x = -24, 0, +24 across z = 100)
  { id: 'p-south-xwalk-n', x: 0, z: 93.5, neighbors: ['p-plaza-s', 'p-south-xwalk-w-n', 'p-south-xwalk-e-n', 'p-south-xwalk-s'], pauseChance: 0.05 },
  { id: 'p-south-xwalk-s', x: 0, z: 106.5, neighbors: ['p-south-xwalk-n', 'p-south-w', 'p-south-e'], pauseChance: 0.25 },
  { id: 'p-south-xwalk-w-n', x: -24, z: 93.5, neighbors: ['p-west-st-s', 'p-south-xwalk-n', 'p-south-w'], pauseChance: 0.1 },
  { id: 'p-south-xwalk-e-n', x: 24, z: 93.5, neighbors: ['p-east-st-s', 'p-south-xwalk-n', 'p-south-e'], pauseChance: 0.1 },
  { id: 'p-south-w', x: -24, z: 106.5, neighbors: ['p-south-xwalk-s', 'p-south-xwalk-w-n', 'p-south-far-w'], pauseChance: 0.35 },
  { id: 'p-south-e', x: 24, z: 106.5, neighbors: ['p-south-xwalk-s', 'p-south-xwalk-e-n', 'p-south-far-e'], pauseChance: 0.35 },
  { id: 'p-south-far-w', x: -50, z: 107.5, neighbors: ['p-south-w'], pauseChance: 0.55 },
  { id: 'p-south-far-e', x: 50, z: 107.5, neighbors: ['p-south-e'], pauseChance: 0.55 },
];

const PED_NODE_MAP = new Map<string, PedestrianNode>(PEDESTRIAN_NODES.map((n) => [n.id, n]));

export interface CityPedestrianState {
  id: string;
  coatColor: number;
  pantsColor: number;
  hatColor: number | null;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  currentNodeId: string;
  prevNodeId: string;
  targetNodeId: string;
  pauseTimer: number;
  walkPhase: number;
}

const PED_SEEDS: Array<{ id: string; start: string; coat: number; pants: number; hat: number | null; speed: number }> = [
  { id: 'ped-1', start: 'p-parvis-w', coat: 0x2563eb, pants: 0x1e293b, hat: 0x0f172a, speed: 1.9 },
  { id: 'ped-2', start: 'p-parvis-e', coat: 0xbe123c, pants: 0x1f2937, hat: null, speed: 2.0 },
  { id: 'ped-3', start: 'p-plaza-n', coat: 0x059669, pants: 0x1e293b, hat: 0xfbbf24, speed: 1.85 },
  { id: 'ped-4', start: 'p-plaza-w', coat: 0xd97706, pants: 0x27272a, hat: null, speed: 1.75 },
  { id: 'ped-5', start: 'p-plaza-e', coat: 0x7c3aed, pants: 0x1e1b4b, hat: 0xf472b6, speed: 1.95 },
  { id: 'ped-6', start: 'p-plaza-s', coat: 0x0284c7, pants: 0x0f172a, hat: null, speed: 2.1 },
  { id: 'ped-7', start: 'p-cafe', coat: 0xf43f5e, pants: 0x334155, hat: 0xfef3c7, speed: 1.7 },
  { id: 'ped-8', start: 'p-cinema', coat: 0x4f46e5, pants: 0x18181b, hat: null, speed: 1.85 },
  { id: 'ped-9', start: 'p-blvd-s-w2', coat: 0x0d9488, pants: 0x1e293b, hat: 0x134e4a, speed: 2.05 },
  { id: 'ped-10', start: 'p-blvd-s-e2', coat: 0xb45309, pants: 0x292524, hat: null, speed: 1.9 },
  { id: 'ped-11', start: 'p-hotel-front', coat: 0x9333ea, pants: 0x1e1b4b, hat: 0xfde047, speed: 1.8 },
  { id: 'ped-12', start: 'p-bank-front', coat: 0x334155, pants: 0x0f172a, hat: 0x1e293b, speed: 2.0 },
  { id: 'ped-13', start: 'p-south-xwalk-s', coat: 0xe11d48, pants: 0x1e293b, hat: null, speed: 1.95 },
  { id: 'ped-14', start: 'p-south-w', coat: 0x15803d, pants: 0x1f2937, hat: 0xfbbf24, speed: 1.85 },
  { id: 'ped-15', start: 'p-south-e', coat: 0xc2410c, pants: 0x292524, hat: null, speed: 1.9 },
  { id: 'ped-16', start: 'p-parvis-far-w', coat: 0x1d4ed8, pants: 0x0f172a, hat: null, speed: 2.0 },
  { id: 'ped-17', start: 'p-parvis-far-e', coat: 0x047857, pants: 0x1e293b, hat: 0xfde047, speed: 1.85 },
  { id: 'ped-18', start: 'p-west-block-s', coat: 0x6d28d9, pants: 0x18181b, hat: null, speed: 1.95 },
];

function pickNextPedNode(currentId: string, prevId: string, randFn = Math.random): PedestrianNode {
  const node = PED_NODE_MAP.get(currentId) ?? PEDESTRIAN_NODES[0];
  const candidates = node.neighbors.filter((id) => id !== prevId);
  const pool = candidates.length > 0 ? candidates : node.neighbors;
  const chosenId = pool[Math.floor(randFn() * pool.length) % pool.length];
  return PED_NODE_MAP.get(chosenId) ?? node;
}

export function createInitialPedestrians(randFn = Math.random): CityPedestrianState[] {
  return PED_SEEDS.map((seed, idx) => {
    const start = PED_NODE_MAP.get(seed.start) ?? PEDESTRIAN_NODES[0];
    const next = pickNextPedNode(start.id, '', randFn);
    return {
      id: seed.id,
      coatColor: seed.coat,
      pantsColor: seed.pants,
      hatColor: seed.hat,
      x: start.x,
      z: start.z,
      yaw: Math.atan2(next.x - start.x, next.z - start.z),
      speed: seed.speed,
      currentNodeId: start.id,
      prevNodeId: '',
      targetNodeId: next.id,
      pauseTimer: 0,
      walkPhase: idx * 0.9,
    };
  });
}

export function stepCityPedestrians(
  peds: CityPedestrianState[],
  dt: number,
  randFn = Math.random,
): void {
  for (let i = 0; i < peds.length; i++) {
    const p = peds[i];
    if (p.pauseTimer > 0) {
      p.pauseTimer = Math.max(0, p.pauseTimer - dt);
      continue;
    }

    const target = PED_NODE_MAP.get(p.targetNodeId);
    if (!target) continue;

    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.14) {
      p.x = target.x;
      p.z = target.z;
      const prev = p.currentNodeId;
      p.currentNodeId = target.id;
      p.prevNodeId = prev;
      const next = pickNextPedNode(target.id, prev, randFn);
      p.targetNodeId = next.id;
      if (randFn() < target.pauseChance) {
        p.pauseTimer = 0.8 + randFn() * 2.0;
      }
      continue;
    }

    const step = Math.min(dist, p.speed * dt);
    const nx = dx / dist;
    const nz = dz / dist;
    p.x += nx * step;
    p.z += nz * step;
    p.walkPhase += step * 4.2;

    const desiredYaw = Math.atan2(nx, nz);
    let diff = desiredYaw - p.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.yaw += diff * Math.min(1, 10 * dt);
  }
}

export function isPointInsideAnyBuilding(x: number, z: number): boolean {
  for (const b of CITY_BUILDINGS) {
    if (Math.abs(x - b.x) < b.width * 0.5 && Math.abs(z - b.z) < b.depth * 0.5) {
      return true;
    }
  }
  if (
    x >= GARAGE_BOUNDS.minX &&
    x <= GARAGE_BOUNDS.maxX &&
    z >= GARAGE_BOUNDS.minZ &&
    z <= GARAGE_BOUNDS.maxZ
  ) {
    return true;
  }
  return false;
}
