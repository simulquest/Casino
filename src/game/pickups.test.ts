import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialNpcAgents } from './npcLogic';
import {
  PICKUP_RESPAWN_SECONDS,
  WORLD_PICKUPS,
  createPickupStates,
  findNearestNpc,
  stepPickups,
} from './pickups';

test('world pickups collect on contact and respawn after cooldown', () => {
  const states = createPickupStates();
  assert.equal(states.length, WORLD_PICKUPS.length);

  const target = WORLD_PICKUPS[0];
  const collected = stepPickups(states, { x: target.x, z: target.z }, 0.016);
  assert.equal(collected.length, 1);
  assert.equal(collected[0].id, target.id);
  assert.ok(states[0].cooldownTimer > 0);

  // Immediately stepping again does not re-collect
  const second = stepPickups(states, { x: target.x, z: target.z }, 1);
  assert.equal(second.length, 0);

  // Advancing past respawn cooldown makes it available again
  stepPickups(states, { x: 99, z: 99 }, PICKUP_RESPAWN_SECONDS);
  const third = stepPickups(states, { x: target.x, z: target.z }, 0.016);
  assert.equal(third.length, 1);
});

test('findNearestNpc detects nearby NPC within talk radius', () => {
  const npcs = createInitialNpcAgents(() => 0.5);
  const first = npcs[0];
  const near = findNearestNpc({ x: first.x + 1.0, z: first.z }, npcs);
  assert.ok(near);
  assert.equal(near.agent.id, first.id);

  const far = findNearestNpc({ x: 999, z: 999 }, npcs);
  assert.equal(far, null);
});
