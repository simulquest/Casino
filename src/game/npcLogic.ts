/**
 * Navigation waypoint graph and autonomous NPC roaming logic across all 10 casino salons and 9 grand corridors.
 */

export interface WaypointNode {
  id: string;
  x: number;
  z: number;
  neighbors: string[];
  pauseChance: number;
}

export const CASINO_WAYPOINTS: WaypointNode[] = [
  // 1. Salon Central
  { id: 'c-center', x: 0, z: 0, neighbors: ['c-north-door', 'c-south-door', 'c-west-door', 'c-east-door', 'c-nw', 'c-ne', 'c-sw', 'c-se'], pauseChance: 0.2 },
  { id: 'c-nw', x: -3.5, z: -3.4, neighbors: ['c-center', 'c-north-door', 'c-west-door'], pauseChance: 0.55 },
  { id: 'c-ne', x: 3.5, z: -3.4, neighbors: ['c-center', 'c-north-door', 'c-east-door'], pauseChance: 0.55 },
  { id: 'c-sw', x: -3.5, z: 3.4, neighbors: ['c-center', 'c-south-door', 'c-west-door'], pauseChance: 0.55 },
  { id: 'c-se', x: 3.5, z: 3.4, neighbors: ['c-center', 'c-south-door', 'c-east-door'], pauseChance: 0.55 },

  // 2. West Corridor -> Salon Royal · Ouest -> NW & SW Branches
  { id: 'c-west-door', x: -11.0, z: 0, neighbors: ['c-center', 'c-nw', 'c-sw', 'w-corridor'], pauseChance: 0.1 },
  { id: 'w-corridor', x: -18.0, z: 0, neighbors: ['c-west-door', 'w-door'], pauseChance: 0.05 },
  { id: 'w-door', x: -25.0, z: 0, neighbors: ['w-corridor', 'w-center', 'w-north', 'w-south'], pauseChance: 0.1 },
  { id: 'w-center', x: -32.0, z: 0, neighbors: ['w-door', 'w-north', 'w-south', 'nw-corridor', 'sw-corridor'], pauseChance: 0.35 },
  { id: 'w-north', x: -32.0, z: -7.5, neighbors: ['w-door', 'w-center', 'nw-corridor'], pauseChance: 0.45 },
  { id: 'w-south', x: -32.0, z: 7.5, neighbors: ['w-door', 'w-center', 'sw-corridor'], pauseChance: 0.45 },

  // 3. NW Corridor -> Salon Saphir · Nord-Ouest
  { id: 'nw-corridor', x: -32.0, z: -16.0, neighbors: ['w-north', 'w-center', 'nw-hall'], pauseChance: 0.05 },
  { id: 'nw-hall', x: -32.0, z: -24.5, neighbors: ['nw-corridor', 'nw-west', 'nw-east'], pauseChance: 0.5 },
  { id: 'nw-west', x: -36.5, z: -26.5, neighbors: ['nw-hall', 'nw-east'], pauseChance: 0.6 },
  { id: 'nw-east', x: -27.5, z: -26.5, neighbors: ['nw-hall', 'nw-west'], pauseChance: 0.6 },

  // 4. SW Corridor -> Salon Rubis · Sud-Ouest
  { id: 'sw-corridor', x: -32.0, z: 16.0, neighbors: ['w-south', 'w-center', 'sw-hall'], pauseChance: 0.05 },
  { id: 'sw-hall', x: -32.0, z: 24.5, neighbors: ['sw-corridor', 'sw-west', 'sw-east'], pauseChance: 0.5 },
  { id: 'sw-west', x: -36.5, z: 26.5, neighbors: ['sw-hall', 'sw-east'], pauseChance: 0.6 },
  { id: 'sw-east', x: -27.5, z: 26.5, neighbors: ['sw-hall', 'sw-west'], pauseChance: 0.6 },

  // 5. East Corridor -> Salon Diamant · Est -> NE & SE Branches
  { id: 'c-east-door', x: 11.0, z: 0, neighbors: ['c-center', 'c-ne', 'c-se', 'e-corridor'], pauseChance: 0.1 },
  { id: 'e-corridor', x: 18.0, z: 0, neighbors: ['c-east-door', 'e-door'], pauseChance: 0.05 },
  { id: 'e-door', x: 25.0, z: 0, neighbors: ['e-corridor', 'e-center', 'e-north', 'e-south'], pauseChance: 0.1 },
  { id: 'e-center', x: 32.0, z: 0, neighbors: ['e-door', 'e-north', 'e-south', 'ne-corridor', 'se-corridor'], pauseChance: 0.35 },
  { id: 'e-north', x: 32.0, z: -7.5, neighbors: ['e-door', 'e-center', 'ne-corridor'], pauseChance: 0.45 },
  { id: 'e-south', x: 32.0, z: 7.5, neighbors: ['e-door', 'e-center', 'se-corridor'], pauseChance: 0.45 },

  // 6. NE Corridor -> Salon Topaze · Nord-Est
  { id: 'ne-corridor', x: 32.0, z: -16.0, neighbors: ['e-north', 'e-center', 'ne-hall'], pauseChance: 0.05 },
  { id: 'ne-hall', x: 32.0, z: -24.5, neighbors: ['ne-corridor', 'ne-west', 'ne-east'], pauseChance: 0.5 },
  { id: 'ne-west', x: 27.5, z: -26.5, neighbors: ['ne-hall', 'ne-east'], pauseChance: 0.6 },
  { id: 'ne-east', x: 36.5, z: -26.5, neighbors: ['ne-hall', 'ne-west'], pauseChance: 0.6 },

  // 7. SE Corridor -> Salon Améthyste · Sud-Est
  { id: 'se-corridor', x: 32.0, z: 16.0, neighbors: ['e-south', 'e-center', 'se-hall'], pauseChance: 0.05 },
  { id: 'se-hall', x: 32.0, z: 24.5, neighbors: ['se-corridor', 'se-west', 'se-east'], pauseChance: 0.5 },
  { id: 'se-west', x: 27.5, z: 26.5, neighbors: ['se-hall', 'se-east'], pauseChance: 0.6 },
  { id: 'se-east', x: 36.5, z: 26.5, neighbors: ['se-hall', 'se-west'], pauseChance: 0.6 },

  // 8. North Corridor -> Salon Impérial · Nord -> 9. Couloir du Trésor -> Salon d'Or · Sanctuaire
  { id: 'c-north-door', x: 0, z: -10.2, neighbors: ['c-center', 'c-nw', 'c-ne', 'n-corridor'], pauseChance: 0.1 },
  { id: 'n-corridor', x: 0, z: -17.0, neighbors: ['c-north-door', 'n-center'], pauseChance: 0.05 },
  { id: 'n-center', x: 0, z: -30.0, neighbors: ['n-corridor', 'n-west', 'n-east', 'fn-corridor'], pauseChance: 0.35 },
  { id: 'n-west', x: -5.2, z: -29.0, neighbors: ['n-center', 'n-east'], pauseChance: 0.6 },
  { id: 'n-east', x: 5.2, z: -29.0, neighbors: ['n-center', 'n-west'], pauseChance: 0.6 },
  { id: 'fn-corridor', x: 0, z: -42.0, neighbors: ['n-center', 'fn-hall'], pauseChance: 0.05 },
  { id: 'fn-hall', x: 0, z: -50.5, neighbors: ['fn-corridor', 'fn-west', 'fn-east'], pauseChance: 0.5 },
  { id: 'fn-west', x: -5.0, z: -52.5, neighbors: ['fn-hall', 'fn-east'], pauseChance: 0.6 },
  { id: 'fn-east', x: 5.0, z: -52.5, neighbors: ['fn-hall', 'fn-west'], pauseChance: 0.6 },

  // 10. South Corridor -> Salon Émeraude · Sud
  { id: 'c-south-door', x: 0, z: 10.2, neighbors: ['c-center', 'c-sw', 'c-se', 's-corridor'], pauseChance: 0.1 },
  { id: 's-corridor', x: 0, z: 17.0, neighbors: ['c-south-door', 's-center'], pauseChance: 0.05 },
  { id: 's-center', x: 0, z: 29.0, neighbors: ['s-corridor', 's-west', 's-east'], pauseChance: 0.45 },
  { id: 's-west', x: -5.2, z: 29.0, neighbors: ['s-center', 's-east'], pauseChance: 0.6 },
  { id: 's-east', x: 5.2, z: 29.0, neighbors: ['s-center', 's-west'], pauseChance: 0.6 },
];

export interface NpcAgentState {
  id: string;
  name: string;
  suitColor: number;
  accentColor: number;
  hatColor: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  currentNodeId: string;
  prevNodeId: string;
  targetNodeId: string;
  pauseTimer: number;
}

export interface NpcSeed {
  id: string;
  name: string;
  suitColor: number;
  accentColor: number;
  hatColor: number;
  startNodeId: string;
  speed: number;
}

export const NPC_SEEDS: NpcSeed[] = [
  { id: 'npc-1', name: 'Lady Framboise', suitColor: 0x9d174d, accentColor: 0xfde047, hatColor: 0x4c0519, startNodeId: 'c-nw', speed: 2.35 },
  { id: 'npc-2', name: 'Baron Menthe', suitColor: 0x065f46, accentColor: 0xfbbf24, hatColor: 0x022c22, startNodeId: 'w-corridor', speed: 2.5 },
  { id: 'npc-3', name: 'Duchesse Myrtille', suitColor: 0x3730a3, accentColor: 0xf472b6, hatColor: 0x1e1b4b, startNodeId: 'w-north', speed: 2.15 },
  { id: 'npc-4', name: 'Comte Caramel', suitColor: 0x92400e, accentColor: 0xfef08a, hatColor: 0x451a03, startNodeId: 'e-corridor', speed: 2.55 },
  { id: 'npc-5', name: 'Princesse Citron', suitColor: 0x854d0e, accentColor: 0x34d399, hatColor: 0x422006, startNodeId: 'e-south', speed: 2.2 },
  { id: 'npc-6', name: 'Chevalier Praline', suitColor: 0x581c87, accentColor: 0xfbbf24, hatColor: 0x2e1065, startNodeId: 'c-se', speed: 2.4 },
  { id: 'npc-7', name: 'Croupier Émeraude', suitColor: 0x0f766e, accentColor: 0xfef3c7, hatColor: 0x134e4a, startNodeId: 'c-ne', speed: 2.25 },
  { id: 'npc-8', name: 'Marquis Nougat', suitColor: 0x7c2d12, accentColor: 0xfde047, hatColor: 0x431407, startNodeId: 'n-corridor', speed: 2.45 },
  { id: 'npc-9', name: 'Comtesse Violette', suitColor: 0x6b21a8, accentColor: 0x67e8f9, hatColor: 0x3b0764, startNodeId: 'n-west', speed: 2.2 },
  { id: 'npc-10', name: 'Lord Pistache', suitColor: 0x15803d, accentColor: 0xfef08a, hatColor: 0x052e16, startNodeId: 's-corridor', speed: 2.4 },
  { id: 'npc-11', name: 'Baronne Saphir', suitColor: 0x1d4ed8, accentColor: 0xfde047, hatColor: 0x1e3a8a, startNodeId: 'nw-hall', speed: 2.3 },
  { id: 'npc-12', name: 'Duc Rubis', suitColor: 0xbe123c, accentColor: 0xfef08a, hatColor: 0x4c0519, startNodeId: 'sw-hall', speed: 2.35 },
  { id: 'npc-13', name: 'Dame Topaze', suitColor: 0xb45309, accentColor: 0x67e8f9, hatColor: 0x451a03, startNodeId: 'ne-hall', speed: 2.25 },
  { id: 'npc-14', name: 'Maître Sanctuaire', suitColor: 0x78350f, accentColor: 0xfde047, hatColor: 0x271204, startNodeId: 'fn-hall', speed: 2.15 },
];

const WAYPOINT_MAP = new Map<string, WaypointNode>(CASINO_WAYPOINTS.map((w) => [w.id, w]));

export function pickNextWaypoint(
  currentId: string,
  prevId: string,
  randFn = Math.random,
): WaypointNode {
  const node = WAYPOINT_MAP.get(currentId) ?? CASINO_WAYPOINTS[0];
  const candidates = node.neighbors.filter((id) => id !== prevId);
  const pool = candidates.length > 0 ? candidates : node.neighbors;
  const chosenId = pool[Math.floor(randFn() * pool.length) % pool.length];
  return WAYPOINT_MAP.get(chosenId) ?? node;
}

export function createInitialNpcAgents(randFn = Math.random): NpcAgentState[] {
  return NPC_SEEDS.map((seed) => {
    const start = WAYPOINT_MAP.get(seed.startNodeId) ?? CASINO_WAYPOINTS[0];
    const next = pickNextWaypoint(start.id, '', randFn);
    const yaw = Math.atan2(next.x - start.x, next.z - start.z);
    return {
      id: seed.id,
      name: seed.name,
      suitColor: seed.suitColor,
      accentColor: seed.accentColor,
      hatColor: seed.hatColor,
      x: start.x,
      z: start.z,
      yaw,
      speed: seed.speed,
      currentNodeId: start.id,
      prevNodeId: '',
      targetNodeId: next.id,
      pauseTimer: 0,
    };
  });
}

/**
 * Advances one NPC agent by dt seconds along the waypoint graph.
 */
export function stepNpcAgent(
  agent: NpcAgentState,
  dt: number,
  randFn = Math.random,
): number {
  if (agent.pauseTimer > 0) {
    agent.pauseTimer = Math.max(0, agent.pauseTimer - dt);
    return 0;
  }

  const target = WAYPOINT_MAP.get(agent.targetNodeId);
  if (!target) return 0;

  const dx = target.x - agent.x;
  const dz = target.z - agent.z;
  const dist = Math.hypot(dx, dz);

  if (dist < 0.14) {
    agent.x = target.x;
    agent.z = target.z;
    const prev = agent.currentNodeId;
    agent.currentNodeId = target.id;
    agent.prevNodeId = prev;

    const next = pickNextWaypoint(target.id, prev, randFn);
    agent.targetNodeId = next.id;
    if (randFn() < target.pauseChance) {
      agent.pauseTimer = 1.0 + randFn() * 1.9;
    }
    return 0;
  }

  const step = Math.min(dist, agent.speed * dt);
  const nx = dx / dist;
  const nz = dz / dist;
  agent.x += nx * step;
  agent.z += nz * step;

  const desiredYaw = Math.atan2(nx, nz);
  let diff = desiredYaw - agent.yaw;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  agent.yaw += diff * Math.min(1, 10 * dt);

  return step;
}
