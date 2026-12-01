import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialNpcAgents, stepNpcAgent } from './npcLogic';
import { ALL_WALKABLE_ZONES, constrainToWalkableZones } from './collision';
import { NPC_RADIUS } from './config';

test('all NPC agents spawn on valid walkable positions and roam smoothly across rooms', () => {
  const npcs = createInitialNpcAgents(() => 0.35);
  assert.ok(npcs.length >= 14);

  const initialPositions = npcs.map((n) => ({ x: n.x, z: n.z }));
  const maxDist = npcs.map(() => 0);

  // Simulate 12 seconds of roaming
  for (let frame = 0; frame < 240; frame++) {
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      stepNpcAgent(npc, 0.05, () => 0.5);
      const clamped = constrainToWalkableZones({ x: npc.x, z: npc.z }, NPC_RADIUS, ALL_WALKABLE_ZONES);
      assert.ok(Math.abs(clamped.x - npc.x) < 0.05, `${npc.id} stayed in walkable zones (x=${npc.x})`);
      assert.ok(Math.abs(clamped.z - npc.z) < 0.05, `${npc.id} stayed in walkable zones (z=${npc.z})`);
      maxDist[i] = Math.max(maxDist[i], Math.hypot(npc.x - initialPositions[i].x, npc.z - initialPositions[i].z));
    }
  }

  // Every NPC must have moved meaningfully during roaming
  const movedCount = maxDist.filter((d) => d > 1.0).length;
  assert.equal(movedCount, npcs.length);
});
