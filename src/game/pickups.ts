import { NPC_RADIUS } from './config';
import { NpcAgentState } from './npcLogic';

export interface WorldPickupConfig {
  id: string;
  x: number;
  z: number;
  value: number;
  colorHex: number;
}

export interface WorldPickupState {
  config: WorldPickupConfig;
  cooldownTimer: number; // 0 = available
}

export const PICKUP_COLLECT_RADIUS = 1.15;
export const PICKUP_RESPAWN_SECONDS = 25;
export const NPC_TALK_RADIUS = 2.35;

/**
 * 12 Golden Candy Crystals placed along corridors and salon hubs to reward movement & exploration.
 */
export const WORLD_PICKUPS: WorldPickupConfig[] = [
  { id: 'pk-c-w', x: -18.0, z: 0, value: 6, colorHex: 0xfde047 },
  { id: 'pk-c-e', x: 18.0, z: 0, value: 6, colorHex: 0xfde047 },
  { id: 'pk-c-n', x: 0, z: -17.0, value: 8, colorHex: 0xfb7185 },
  { id: 'pk-c-s', x: 0, z: 17.0, value: 8, colorHex: 0x34d399 },
  { id: 'pk-c-fn', x: 0, z: -42.0, value: 12, colorHex: 0xfde047 },
  { id: 'pk-nw-cor', x: -32.0, z: -16.0, value: 8, colorHex: 0x38bdf8 },
  { id: 'pk-sw-cor', x: -32.0, z: 16.0, value: 8, colorHex: 0xfb7185 },
  { id: 'pk-ne-cor', x: 32.0, z: -16.0, value: 8, colorHex: 0xfb923c },
  { id: 'pk-se-cor', x: 32.0, z: 16.0, value: 8, colorHex: 0xc084fc },
  { id: 'pk-west', x: -32.0, z: 0, value: 10, colorHex: 0x60a5fa },
  { id: 'pk-east', x: 32.0, z: 0, value: 10, colorHex: 0x2dd4bf },
  { id: 'pk-sanctuary', x: 0, z: -50.2, value: 15, colorHex: 0xfde047 },
];

export function createPickupStates(): WorldPickupState[] {
  return WORLD_PICKUPS.map((config) => ({ config, cooldownTimer: 0 }));
}

export function stepPickups(
  states: WorldPickupState[],
  playerPos: { x: number; z: number },
  dt: number,
  collectRadius = PICKUP_COLLECT_RADIUS,
): WorldPickupConfig[] {
  const collected: WorldPickupConfig[] = [];
  for (let i = 0; i < states.length; i++) {
    const s = states[i];
    if (s.cooldownTimer > 0) {
      s.cooldownTimer = Math.max(0, s.cooldownTimer - dt);
      continue;
    }
    const dist = Math.hypot(playerPos.x - s.config.x, playerPos.z - s.config.z);
    if (dist <= collectRadius) {
      s.cooldownTimer = PICKUP_RESPAWN_SECONDS;
      collected.push(s.config);
    }
  }
  return collected;
}

export function findNearestNpc(
  playerPos: { x: number; z: number },
  agents: NpcAgentState[],
  maxRadius = NPC_TALK_RADIUS + NPC_RADIUS * 0.2,
): { agent: NpcAgentState; distance: number } | null {
  let best: NpcAgentState | null = null;
  let bestDist = Infinity;

  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    const d = Math.hypot(playerPos.x - a.x, playerPos.z - a.z);
    if (d <= maxRadius && d < bestDist) {
      bestDist = d;
      best = a;
    }
  }

  return best ? { agent: best, distance: bestDist } : null;
}
