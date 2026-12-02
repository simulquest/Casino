import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AIRPORT_OBSTACLES,
  AIRPORT_WALKABLE_ZONES,
  HELI_SPAWN,
  PLANE_SPAWN,
  RUNWAY_RECT,
  getAirportGroundY,
  isInAirportRegion,
} from './airportLayout';
import { CITY_DRIVABLE_ZONES } from './cityLayout';
import { ALL_STATIC_OBSTACLES, ALL_WALKABLE_ZONES, getRoomLabelAt, resolveCircleObstacles } from './collision';
import { DRIVE_ZONES } from './raceLayout';
import {
  createAircraftState,
  createCarPhysicsState,
  stepAircraftPhysics,
  stepCarPhysics,
} from './vehiclePhysics';
import { getGroundYAt } from './worldGround';
import { stepSpringArmCamera, createCameraRigState } from './cameraSystem';

test('reworked car physics accelerates smoothly, drifts on sharp turns, and boosts faster with nitro gauge drain/recharge', () => {
  const car = createCarPhysicsState(0, 56, 0);
  assert.equal(car.boostCharge, 100);

  // Normal acceleration
  for (let i = 0; i < 60; i++) {
    stepCarPhysics(car, {
      throttle: 1,
      steer: 0,
      handbrake: false,
      wantsBoost: false,
      maxSpeed: 20,
      accel: 18,
      turnSpeed: 3.0,
      dt: 0.05,
    });
  }
  assert.ok(car.speed > 18 && car.speed <= 20.01, `normal top speed should plateau near 20, got ${car.speed}`);
  assert.equal(car.boostActive, false);

  // Engage Nitro Boost
  for (let i = 0; i < 20; i++) {
    stepCarPhysics(car, {
      throttle: 1,
      steer: 0.6,
      handbrake: false,
      wantsBoost: true,
      maxSpeed: 20,
      accel: 18,
      turnSpeed: 3.0,
      dt: 0.05,
    });
  }
  assert.equal(car.boostActive, true);
  assert.ok(car.speed > 24.5, `boosted speed must exceed normal maxSpeed (got ${car.speed})`);
  assert.ok(car.boostCharge < 100, 'boost gauge must drain while active');
  assert.ok(Math.abs(car.bodyRoll) > 0.01, 'turning at speed should induce chassis roll');

  // Empty Nitro -> hysteresis prevents instant flicker until recharge >= 18
  for (let i = 0; i < 60 && !car.boostExhausted; i++) {
    stepCarPhysics(car, {
      throttle: 1,
      steer: 0,
      handbrake: false,
      wantsBoost: true,
      maxSpeed: 20,
      accel: 18,
      turnSpeed: 3.0,
      dt: 0.05,
    });
  }
  assert.equal(car.boostExhausted, true);
  assert.equal(car.boostActive, false);

  // Even holding boost, it stays blocked while boostCharge < 18
  stepCarPhysics(car, {
    throttle: 1,
    steer: 0,
    handbrake: false,
    wantsBoost: true,
    maxSpeed: 20,
    accel: 18,
    turnSpeed: 3.0,
    dt: 0.05,
  });
  assert.equal(car.boostExhausted, true);
  assert.equal(car.boostActive, false);

  // Recharge when released
  for (let i = 0; i < 30; i++) {
    stepCarPhysics(car, {
      throttle: 0,
      steer: 0,
      handbrake: false,
      wantsBoost: false,
      maxSpeed: 20,
      accel: 18,
      turnSpeed: 3.0,
      dt: 0.05,
    });
  }
  assert.equal(car.boostExhausted, false);
  assert.ok(car.boostCharge >= 18);
});

test('helicopter lifts off vertically from helipad (VTOL), hovers, and lands cleanly', () => {
  const heli = createAircraftState('helicopter', HELI_SPAWN.x, 0.02, HELI_SPAWN.z, HELI_SPAWN.yaw);
  assert.equal(heli.onGround, true);

  // Climb vertically with zero horizontal throttle
  for (let i = 0; i < 30; i++) {
    stepAircraftPhysics(heli, {
      throttle: 0,
      steer: 0,
      vertical: 1,
      wantsBoost: false,
      groundY: 0.02,
      dt: 0.05,
    });
  }
  assert.equal(heli.onGround, false);
  assert.ok(heli.y > 10, `helicopter should climb vertically from rest (y=${heli.y})`);

  // Fly forward & turn
  const startX = heli.x;
  for (let i = 0; i < 20; i++) {
    stepAircraftPhysics(heli, {
      throttle: 1,
      steer: 0.4,
      vertical: 0,
      wantsBoost: true,
      groundY: 0.02,
      dt: 0.05,
    });
  }
  assert.ok(Math.hypot(heli.x - startX, heli.z - HELI_SPAWN.z) > 10, 'helicopter should cover distance in flight');

  // Descend and touch down safely
  for (let i = 0; i < 60; i++) {
    stepAircraftPhysics(heli, {
      throttle: 0,
      steer: 0,
      vertical: -1,
      wantsBoost: false,
      groundY: 0.02,
      dt: 0.05,
    });
  }
  assert.equal(heli.onGround, true);
  assert.equal(heli.y, 0.02);
});

test('airplane requires runway takeoff speed before lifting off and flies across Candy City airspace', () => {
  const plane = createAircraftState('plane', PLANE_SPAWN.x, 0.02, PLANE_SPAWN.z, PLANE_SPAWN.yaw);

  // Trying to pull up while stationary stays on ground
  stepAircraftPhysics(plane, {
    throttle: 0,
    steer: 0,
    vertical: 1,
    wantsBoost: false,
    groundY: 0.02,
    dt: 0.1,
  });
  assert.equal(plane.onGround, true);
  assert.equal(plane.y, 0.02);

  // Accelerate along runway with boost + climb
  for (let i = 0; i < 45; i++) {
    stepAircraftPhysics(plane, {
      throttle: 1,
      steer: 0,
      vertical: 1,
      wantsBoost: true,
      groundY: 0.02,
      dt: 0.05,
    });
  }
  assert.equal(plane.onGround, false);
  assert.ok(plane.forwardSpeed >= plane.config.takeoffSpeed);
  assert.ok(plane.y > 5, `airplane should climb after reaching takeoffSpeed (y=${plane.y})`);
  assert.ok(plane.z < PLANE_SPAWN.z - 25, 'airplane should roll/fly north down runway');
});

test('airport runway, helipad, and boulevard east connector are drivable & collision-free', () => {
  assert.equal(isInAirportRegion(PLANE_SPAWN.x, PLANE_SPAWN.z), true);
  assert.equal(isInAirportRegion(HELI_SPAWN.x, HELI_SPAWN.z), true);
  assert.equal(getAirportGroundY(PLANE_SPAWN.x, PLANE_SPAWN.z), 0.02);
  assert.equal(getGroundYAt(HELI_SPAWN.x, HELI_SPAWN.z), 0.02);
  assert.equal(getRoomLabelAt({ x: PLANE_SPAWN.x, z: PLANE_SPAWN.z }), 'Piste de Décollage · 18/36');
  assert.equal(getRoomLabelAt({ x: HELI_SPAWN.x, z: HELI_SPAWN.z }), 'Héliport Candy Wing');

  // Verify car can drive smoothly from South Boulevard east across connector (x=78, z=100) onto runway
  const roadZones = [...CITY_DRIVABLE_ZONES, ...DRIVE_ZONES];
  const atConnector = resolveCircleObstacles({ x: 78, z: 100 }, 1.28, ALL_STATIC_OBSTACLES, undefined, undefined, roadZones);
  assert.ok(Math.abs(atConnector.x - 78) < 0.01 && Math.abs(atConnector.z - 100) < 0.01);

  // Verify runway path has zero obstacle overlap
  for (let z = RUNWAY_RECT.minZ + 2; z <= RUNWAY_RECT.maxZ - 2; z += 10) {
    const p = resolveCircleObstacles({ x: RUNWAY_RECT.centerX, z }, 1.5, ALL_STATIC_OBSTACLES, undefined, undefined, ALL_WALKABLE_ZONES);
    assert.ok(Math.hypot(p.x - RUNWAY_RECT.centerX, p.z - z) < 0.01, `runway blocked near z=${z}`);
  }
  assert.ok(AIRPORT_WALKABLE_ZONES.length >= 2);
  assert.ok(AIRPORT_OBSTACLES.length >= 5);
});

test('spring-arm camera supports high-altitude flight over Candy City without ground/ceiling clipping', () => {
  const rig = createCameraRigState(PLANE_SPAWN.x, 35, PLANE_SPAWN.z);
  const out = stepSpringArmCamera(rig, {
    playerX: 40,
    playerZ: 90,
    groundY: 35,
    camGroundY: getGroundYAt,
    cameraYaw: 0,
    cameraPitch: 0.3,
    desiredDistance: 18,
    isDriving: false,
    isFlying: true,
    isOutdoors: true,
    blockers: [],
    dt: 0.05,
  });
  assert.ok(out.camY > 36 && out.camY <= 140);
  assert.equal(out.indoorMix, 1);
});
