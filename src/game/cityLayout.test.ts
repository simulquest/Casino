import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CITY_BUILDINGS,
  CITY_ROADS,
  CITY_STATIC_OBSTACLES,
  CITY_TREES,
  CITY_WALKABLE_ZONES,
} from './cityLayout';
import {
  createInitialCars,
  createInitialPedestrians,
  isPointInsideAnyBuilding,
  stepCityCars,
  stepCityPedestrians,
} from './cityTraffic';
import { resolveCircleObstacles } from './collision';
import { PLAYER_RADIUS, STATIC_OBSTACLES, WALKABLE_ZONES } from './config';

test('city buildings and trees never overlap asphalt road surfaces', () => {
  for (const b of CITY_BUILDINGS) {
    for (const r of CITY_ROADS) {
      const overlapX = Math.abs(b.x - r.x) < b.width * 0.5 + r.width * 0.5;
      const overlapZ = Math.abs(b.z - r.z) < b.depth * 0.5 + r.depth * 0.5;
      assert.equal(
        overlapX && overlapZ,
        false,
        `Building ${b.id} overlaps road ${r.id}`,
      );
    }
  }

  for (const t of CITY_TREES) {
    for (const r of CITY_ROADS) {
      const insideRoad =
        Math.abs(t.x - r.x) < r.width * 0.5 && Math.abs(t.z - r.z) < r.depth * 0.5;
      assert.equal(insideRoad, false, `Tree at (${t.x}, ${t.z}) sits on road ${r.id}`);
    }
  }
});

test('player can walk cleanly out of Salon Emeraude doorway onto Candy City plaza', () => {
  const combinedZones = [...WALKABLE_ZONES, ...CITY_WALKABLE_ZONES];
  // Remove old solid south wall if testing combined world obstacles
  const combinedObstacles = [
    ...STATIC_OBSTACLES,
    ...CITY_STATIC_OBSTACLES,
  ];

  for (const z of [34, 36, 37, 39, 44, 52, 65]) {
    const resolved = resolveCircleObstacles(
      { x: 0, z },
      PLAYER_RADIUS,
      combinedObstacles,
      undefined,
      undefined,
      combinedZones,
    );
    assert.equal(resolved.x, 0, `Expected clear center X at z=${z}`);
    assert.equal(resolved.z, z, `Expected clear passage at z=${z}`);
  }
});

test('city cars drive smoothly across intersections and brake for player ahead', () => {
  const cars = createInitialCars();
  assert.equal(cars.length, 10);

  const initialX = cars[0].x;
  const initialZ = cars[0].z;
  for (let i = 0; i < 60; i++) {
    stepCityCars(cars, 0.05, undefined, () => 0.5);
  }
  const moved = Math.hypot(cars[0].x - initialX, cars[0].z - initialZ);
  assert.ok(moved > 2.0, 'Car should advance along boulevard');
  for (const c of cars) {
    assert.ok(Number.isFinite(c.x) && Number.isFinite(c.z));
    assert.ok(c.x >= -72 && c.x <= 72 && c.z >= 50 && c.z <= 106);
  }

  // Player standing directly in front of car-1 causes speed to drop
  const c0 = cars[0];
  const aheadX = c0.x + Math.sin(c0.yaw) * 2.5;
  const aheadZ = c0.z + Math.cos(c0.yaw) * 2.5;
  const prevSpeed = c0.speed;
  for (let i = 0; i < 15; i++) {
    stepCityCars(cars, 0.05, { x: aheadX, z: aheadZ }, () => 0.5);
  }
  assert.ok(c0.speed < prevSpeed, 'Car should decelerate when player stands ahead');
});

test('city traffic never deadlocks over extended simulation across intersections', () => {
  const cars = createInitialCars();
  const startPositions = cars.map((c) => ({ x: c.x, z: c.z }));

  // Run 600 steps (30 seconds of simulation)
  for (let step = 0; step < 600; step++) {
    stepCityCars(cars, 0.05);
  }

  let movingCount = 0;
  for (let i = 0; i < cars.length; i++) {
    if (cars[i].speed > 2.0) movingCount++;
    const displaced = Math.hypot(cars[i].x - startPositions[i].x, cars[i].z - startPositions[i].z);
    assert.ok(Number.isFinite(displaced));
  }
  assert.ok(movingCount >= 8, `Expected at least 8/10 cars moving smoothly, got ${movingCount}`);
});

test('player can walk cleanly into Garage Candy Motors through its open bay', () => {
  const combinedZones = [...WALKABLE_ZONES, ...CITY_WALKABLE_ZONES];
  const combinedObstacles = [...STATIC_OBSTACLES, ...CITY_STATIC_OBSTACLES];

  for (const z of [50.4, 48.6, 46.5, 44.5]) {
    const resolved = resolveCircleObstacles(
      { x: 54, z },
      PLAYER_RADIUS,
      combinedObstacles,
      undefined,
      undefined,
      combinedZones,
    );
    assert.equal(resolved.x, 54, `Expected clear garage entry X at z=${z}`);
    assert.equal(resolved.z, z, `Expected clear garage entry Z at z=${z}`);
  }
});

test('city pedestrians spawn clear of buildings and stroll smoothly', () => {
  const peds = createInitialPedestrians(() => 0.5);
  assert.equal(peds.length, 18);
  for (const p of peds) {
    assert.equal(isPointInsideAnyBuilding(p.x, p.z), false);
  }

  for (let i = 0; i < 50; i++) {
    stepCityPedestrians(peds, 0.05, () => 0.5);
  }
  for (const p of peds) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z));
    assert.equal(isPointInsideAnyBuilding(p.x, p.z), false);
  }
});
