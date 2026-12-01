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

  // 11. Étage Mezzanine (Foyer, Salon Céleste & Salon Néon)
  { id: 'mz-foyer', x: 70.0, z: -1.5, neighbors: ['mz-foyer-east', 'mz-celeste-south', 'mz-neon-south'], pauseChance: 0.5 },
  { id: 'mz-foyer-east', x: 80.5, z: -3.0, neighbors: ['mz-foyer', 'mz-neon-south'], pauseChance: 0.55 },
  { id: 'mz-vip', x: 74.8, z: 3.3, neighbors: ['mz-foyer'], pauseChance: 0.75 },
  { id: 'mz-celeste-south', x: 65.0, z: -12.5, neighbors: ['mz-foyer', 'mz-celeste-mid', 'mz-bridge'], pauseChance: 0.4 },
  { id: 'mz-celeste-mid', x: 65.0, z: -38.5, neighbors: ['mz-celeste-south', 'mz-celeste-deep', 'mz-bridge'], pauseChance: 0.45 },
  { id: 'mz-celeste-deep', x: 65.0, z: -45.5, neighbors: ['mz-celeste-mid'], pauseChance: 0.6 },
  { id: 'mz-bridge', x: 72.5, z: -28.0, neighbors: ['mz-celeste-south', 'mz-celeste-mid', 'mz-neon-center'], pauseChance: 0.15 },
  { id: 'mz-neon-center', x: 80.5, z: -24.5, neighbors: ['mz-bridge', 'mz-neon-south', 'mz-neon-dance'], pauseChance: 0.45 },
  { id: 'mz-neon-south', x: 80.5, z: -13.0, neighbors: ['mz-foyer', 'mz-foyer-east', 'mz-neon-center'], pauseChance: 0.4 },
  { id: 'mz-neon-dance', x: 80.5, z: -39.5, neighbors: ['mz-neon-center', 'mz-neon-stage'], pauseChance: 0.5 },
  { id: 'mz-neon-stage', x: 80.5, z: -53.5, neighbors: ['mz-neon-dance'], pauseChance: 0.65 },

  // 12. Intérieurs de Candy City (Pâtisserie, Banque, Cinéma, Hôtel)
  { id: 'bk-front', x: -19.6, z: 78.0, neighbors: ['bk-back'], pauseChance: 0.55 },
  { id: 'bk-back', x: -25.6, z: 79.0, neighbors: ['bk-front'], pauseChance: 0.5 },
  { id: 'bk2-front', x: 47.8, z: 70.5, neighbors: ['bk2-vault'], pauseChance: 0.5 },
  { id: 'bk2-vault', x: 53.4, z: 71.6, neighbors: ['bk2-front'], pauseChance: 0.6 },
  { id: 'cn-front', x: 18.6, z: 78.0, neighbors: ['cn-screen'], pauseChance: 0.5 },
  { id: 'cn-screen', x: 26.2, z: 78.0, neighbors: ['cn-front'], pauseChance: 0.6 },
  { id: 'ht-desk', x: -47.6, z: 70.6, neighbors: ['ht-lounge'], pauseChance: 0.55 },
  { id: 'ht-lounge', x: -52.6, z: 74.6, neighbors: ['ht-desk'], pauseChance: 0.6 },

  // 13. Pavillon des Paris (Circuit Vitesse Bonbon)
  { id: 'pb-hall', x: 44.6, z: 156.0, neighbors: ['pb-board'], pauseChance: 0.45 },
  { id: 'pb-board', x: 48.2, z: 158.4, neighbors: ['pb-hall'], pauseChance: 0.55 },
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
  { id: 'npc-15', name: 'Dame Céleste', suitColor: 0x334155, accentColor: 0x7dd3fc, hatColor: 0x0f172a, startNodeId: 'mz-foyer', speed: 2.25 },
  { id: 'npc-16', name: 'Maître Boulanger', suitColor: 0x9a3412, accentColor: 0xfef3c7, hatColor: 0x7c2d12, startNodeId: 'bk-front', speed: 1.9 },
  { id: 'npc-17', name: 'Baron Cacahuète', suitColor: 0x1e3a8a, accentColor: 0xfde047, hatColor: 0x172554, startNodeId: 'bk2-front', speed: 1.85 },
  { id: 'npc-18', name: 'Demoiselle Éclaire', suitColor: 0x312e81, accentColor: 0xfbbf24, hatColor: 0x1e1b4b, startNodeId: 'cn-front', speed: 1.95 },
  { id: 'npc-19', name: 'Comte Réception', suitColor: 0x701a75, accentColor: 0xfacc15, hatColor: 0x4a044e, startNodeId: 'ht-desk', speed: 1.8 },
  { id: 'npc-20', name: 'Maître Pari', suitColor: 0x7c2d12, accentColor: 0xfb923c, hatColor: 0x431407, startNodeId: 'pb-hall', speed: 1.9 },
  { id: 'npc-21', name: 'Maître VIP', suitColor: 0x0c4a6e, accentColor: 0x7dd3fc, hatColor: 0x082f49, startNodeId: 'mz-vip', speed: 1.75 },
  { id: 'npc-22', name: 'Lady Néon', suitColor: 0x701a75, accentColor: 0x34d399, hatColor: 0x4a044e, startNodeId: 'mz-neon-dance', speed: 2.25 },
  { id: 'npc-23', name: 'Maestro Céleste', suitColor: 0x1e3a8a, accentColor: 0xfde047, hatColor: 0x0f172a, startNodeId: 'mz-celeste-mid', speed: 2.1 },
  { id: 'npc-24', name: 'DJ Bonbon', suitColor: 0x111827, accentColor: 0xec4899, hatColor: 0x312e81, startNodeId: 'mz-neon-stage', speed: 2.0 },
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
