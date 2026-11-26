import test from 'node:test';
import assert from 'node:assert/strict';
import {
  constrainToWalkableZones,
  findNearestBooth,
  findNearestHiddenChest,
  getRoomLabelAt,
  resolveCircleObstacles,
} from './collision';
import {
  BOOTHS,
  HIDDEN_CHESTS,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
  STATIC_OBSTACLES,
  WALKABLE_ZONES,
} from './config';

test('player spawn sits cleanly inside central hall with zero obstacle overlap', () => {
  const resolved = resolveCircleObstacles(
    { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z },
    PLAYER_RADIUS,
    STATIC_OBSTACLES,
  );
  assert.equal(resolved.x, PLAYER_SPAWN.x);
  assert.equal(resolved.z, PLAYER_SPAWN.z);
  assert.equal(getRoomLabelAt(resolved), 'Salon Central');
});

test('constrainToWalkableZones allows crossing through all 9 corridors into all 10 salons', () => {
  const samples: Array<{ x: number; z: number; expected: string }> = [
    { x: 0, z: 0, expected: 'Salon Central' },
    { x: -18, z: 0, expected: 'Couloir Ouest' },
    { x: -32, z: -4, expected: 'Salon Royal · Ouest' },
    { x: -32, z: -16, expected: 'Couloir Nord-Ouest' },
    { x: -32, z: -28, expected: 'Salon Saphir · Nord-Ouest' },
    { x: -32, z: 16, expected: 'Couloir Sud-Ouest' },
    { x: -32, z: 28, expected: 'Salon Rubis · Sud-Ouest' },
    { x: 18, z: 0, expected: 'Couloir Est' },
    { x: 32, z: 4, expected: 'Salon Diamant · Est' },
    { x: 32, z: -16, expected: 'Couloir Nord-Est' },
    { x: 32, z: -28, expected: 'Salon Topaze · Nord-Est' },
    { x: 32, z: 16, expected: 'Couloir Sud-Est' },
    { x: 32, z: 28, expected: 'Salon Améthyste · Sud-Est' },
    { x: 0, z: -17, expected: 'Couloir Nord' },
    { x: -5, z: -30, expected: 'Salon Impérial · Nord' },
    { x: 0, z: -42, expected: 'Couloir du Trésor' },
    { x: 0, z: -52, expected: "Salon d'Or · Sanctuaire" },
    { x: 0, z: 17, expected: 'Couloir Sud' },
    { x: 5, z: 30, expected: 'Salon Émeraude · Sud' },
  ];

  for (const s of samples) {
    const pos = constrainToWalkableZones({ x: s.x, z: s.z }, PLAYER_RADIUS, WALKABLE_ZONES);
    assert.equal(pos.x, s.x);
    assert.equal(pos.z, s.z);
    assert.equal(getRoomLabelAt(pos), s.expected);
  }

  // Cannot walk outside corridor walls
  const clampedCorridorWall = constrainToWalkableZones({ x: -18, z: -8 }, PLAYER_RADIUS, WALKABLE_ZONES);
  assert.ok(clampedCorridorWall.z >= -4.0);
});

test('resolveCircleObstacles pushes player out of booth collision box', () => {
  const slotBooth = BOOTHS[0];
  const resolved = resolveCircleObstacles(
    { x: slotBooth.x, z: slotBooth.z + 0.1 },
    PLAYER_RADIUS,
    STATIC_OBSTACLES,
  );
  const insideX = Math.abs(resolved.x - slotBooth.x) < slotBooth.halfW;
  const insideZ = Math.abs(resolved.z - slotBooth.z) < slotBooth.halfD;
  assert.equal(insideX && insideZ, false);
});

test('findNearestBooth detects booths across all 10 salons', () => {
  for (const id of ['slots', 'blackjack', 'plinko', 'mines', 'chest', 'crash', 'rps', 'scratch', 'tower', 'keno'] as const) {
    const b = BOOTHS.find((item) => item.id === id)!;
    const near = findNearestBooth({ x: b.x + 1.1, z: b.z + 1.1 }, BOOTHS);
    assert.ok(near !== null, `Expected near booth for ${id}`);
    assert.equal(near.booth.id, id);
  }
  const far = findNearestBooth({ x: 0, z: 0 }, BOOTHS);
  assert.equal(far, null);
});

test('findNearestHiddenChest detects unopened chests and ignores opened ones', () => {
  const firstChest = HIDDEN_CHESTS[0];
  const near = findNearestHiddenChest({ x: firstChest.x - 1.0, z: firstChest.z + 1.0 }, HIDDEN_CHESTS, new Set());
  assert.ok(near !== null);
  assert.equal(near.chest.id, firstChest.id);

  const ignored = findNearestHiddenChest(
    { x: firstChest.x - 1.0, z: firstChest.z + 1.0 },
    HIDDEN_CHESTS,
    new Set([firstChest.id]),
  );
  assert.equal(ignored, null);
});
