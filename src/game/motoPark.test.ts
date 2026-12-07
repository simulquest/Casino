import assert from 'node:assert/strict';
import test from 'node:test';
import { stepSpringArmCamera, createCameraRigState } from './cameraSystem';
import { CITY_BUILDINGS, CITY_DRIVABLE_ZONES } from './cityLayout';
import { createInitialCars } from './cityTraffic';
import { ALL_STATIC_OBSTACLES, getRoomLabelAt, resolveCircleObstacles } from './collision';
import { GARAGE_CARS } from './garage';
import {
  MOTO_PARK_BOUNDS,
  MOTO_PARK_CONNECTOR_ZONE,
  MOTO_PARK_LOANER,
  MOTO_PARK_RAMPS,
  MOTO_PARK_RINGS,
  MOTO_PARK_SPAWN,
  MOTO_WEST_ROLLERS,
  MOTO_WHOOPS_LANE,
  getMotoParkGroundY,
  getMotoParkSlopePitch,
  isInMotoParkRegion,
} from './motoPark';
import { DRIVE_ZONES } from './raceLayout';
import { TRAIN_WAYPOINTS } from './trainSystem';
import { createCarPhysicsState, stepCarPhysics } from './vehiclePhysics';
import { getGroundYAt } from './worldGround';

test('Candy Moto Park connector, arena, bumps, and jump ramps are drivable and collision-free', () => {
  assert.equal(isInMotoParkRegion(MOTO_PARK_SPAWN.x, MOTO_PARK_SPAWN.z), true);
  assert.equal(isInMotoParkRegion(MOTO_PARK_LOANER.spot.x, MOTO_PARK_LOANER.spot.z), true);
  assert.equal(getRoomLabelAt({ x: MOTO_PARK_SPAWN.x, z: MOTO_PARK_SPAWN.z }), 'Terrain de Ride Moto');
  assert.equal(getRoomLabelAt({ x: -117, z: 8 }), 'Accès Terrain Moto');
  assert.equal(
    getRoomLabelAt({
      x: (MOTO_WHOOPS_LANE.minX + MOTO_WHOOPS_LANE.maxX) * 0.5,
      z: (MOTO_WHOOPS_LANE.minZ + MOTO_WHOOPS_LANE.maxZ) * 0.5,
    }),
    'Piste des Bosses · Moto Park',
  );

  // Vérifier le raccordement entre Boulevard de l'Étoile Polaire (z=16) et le parc
  const driveZones = [...CITY_DRIVABLE_ZONES, ...DRIVE_ZONES];
  for (let z = 16; z >= -20; z -= 4) {
    const p = resolveCircleObstacles({ x: -117, z }, 1.0, ALL_STATIC_OBSTACLES, undefined, undefined, driveZones);
    assert.ok(Math.hypot(p.x - -117, p.z - z) < 0.01, `moto connector/entrance blocked at z=${z}`);
  }

  // Vérifier les bosses (whoops) et les tremplins via getGroundYAt et la pente locale
  let maxWhoopY = 0;
  for (let z = MOTO_WHOOPS_LANE.minZ; z <= MOTO_WHOOPS_LANE.maxZ; z += 1.0) {
    const y = getGroundYAt((MOTO_WHOOPS_LANE.minX + MOTO_WHOOPS_LANE.maxX) * 0.5, z);
    if (y > maxWhoopY) maxWhoopY = y;
  }
  assert.ok(maxWhoopY > 1.0, `whoops bumps should raise terrain > 1m (got ${maxWhoopY})`);

  const ramp = MOTO_PARK_RAMPS[0]; // Tremplin Départ Sud
  const crestY = getGroundYAt(ramp.x, ramp.zEnd + 0.1);
  assert.ok(crestY > 2.0, `jump ramp crest should exceed 2m (got ${crestY})`);
  const slopePitch = getMotoParkSlopePitch(ramp.x, (ramp.zStart + ramp.zEnd) * 0.5, Math.PI);
  assert.ok(slopePitch > 0.05, `riding north up south ramp should report uphill slopePitch (got ${slopePitch})`);

  // Vérifier qu'aucun bâtiment de ville ni rail de train ne chevauche le parc moto
  for (const b of CITY_BUILDINGS) {
    const overlapPark =
      b.x + b.width * 0.5 > MOTO_PARK_BOUNDS.minX &&
      b.x - b.width * 0.5 < MOTO_PARK_BOUNDS.maxX &&
      b.z + b.depth * 0.5 > MOTO_PARK_BOUNDS.minZ &&
      b.z - b.depth * 0.5 < MOTO_PARK_BOUNDS.maxZ;
    assert.equal(overlapPark, false, `building ${b.id} overlaps Moto Park arena`);
  }
  for (const wp of TRAIN_WAYPOINTS) {
    assert.equal(isInMotoParkRegion(wp.x, wp.z), false, `train waypoint (${wp.x},${wp.z}) enters Moto Park`);
  }
  assert.ok(MOTO_PARK_RINGS.length >= 3);
  assert.ok(MOTO_WEST_ROLLERS.bumpCount >= 2);
});

test('driving pedal & steering inputs accelerate, reverse, and turn left/right smoothly', () => {
  const car = createCarPhysicsState(0, 56, 0);
  for (let i = 0; i < 20; i++) {
    stepCarPhysics(car, {
      throttle: 1, // Pédale Gaz
      steer: 1, // Bouton Gauche
      handbrake: false,
      wantsBoost: false,
      maxSpeed: 20,
      accel: 18,
      turnSpeed: 3.0,
      dt: 0.05,
    });
  }
  assert.ok(car.speed > 8, `gas pedal must accelerate forward (speed=${car.speed})`);
  assert.ok(car.yaw > 0.2, `left steering button must increase yaw (+), got ${car.yaw}`);

  const yawAfterLeft = car.yaw;
  for (let i = 0; i < 30; i++) {
    stepCarPhysics(car, {
      throttle: -1, // Pédale Frein / Recul
      steer: -1, // Bouton Droite
      handbrake: false,
      wantsBoost: false,
      maxSpeed: 20,
      accel: 18,
      turnSpeed: 3.0,
      dt: 0.05,
    });
  }
  assert.ok(car.speed < 0, `brake/reverse pedal held should brake into reverse (speed=${car.speed})`);
  assert.notEqual(car.yaw, yawAfterLeft);
});

test('motorcycle performs ground wheelies (rear & front) and mid-air flips/360s that award candies', () => {
  const moto = createCarPhysicsState(MOTO_PARK_SPAWN.x, MOTO_PARK_SPAWN.z, Math.PI, getMotoParkGroundY(MOTO_PARK_SPAWN.x, MOTO_PARK_SPAWN.z));

  // Prendre de l'élan puis effectuer une Roue Arrière
  for (let i = 0; i < 16; i++) {
    stepCarPhysics(moto, {
      throttle: 1,
      steer: 0,
      handbrake: false,
      wantsBoost: false,
      maxSpeed: MOTO_PARK_LOANER.config.maxSpeed,
      accel: MOTO_PARK_LOANER.config.accel,
      turnSpeed: MOTO_PARK_LOANER.config.turnSpeed,
      isMoto: true,
      groundY: 0.08,
      wheelieInput: 1,
      dt: 0.05,
    });
  }
  assert.equal(moto.wheelieMode, 'rear');
  assert.ok(moto.bodyPitch < -0.2, `rear wheelie should tilt nose up (negative pitch, got ${moto.bodyPitch})`);

  // Relâcher la roue arrière valide et paie la figure
  const rearPay = stepCarPhysics(moto, {
    throttle: 1,
    steer: 0,
    handbrake: false,
    wantsBoost: false,
    maxSpeed: MOTO_PARK_LOANER.config.maxSpeed,
    accel: MOTO_PARK_LOANER.config.accel,
    turnSpeed: MOTO_PARK_LOANER.config.turnSpeed,
    isMoto: true,
    groundY: 0.08,
    wheelieInput: 0,
    dt: 0.05,
  });
  assert.ok(rearPay.stuntBonbons > 0, 'releasing rear wheelie should award bonbons');
  assert.ok(rearPay.stuntSummary?.includes('Roue Arrière'));

  // Enchaîner une Roue Avant (stoppie) puis relâcher
  for (let i = 0; i < 14; i++) {
    stepCarPhysics(moto, {
      throttle: 0.3,
      steer: 0,
      handbrake: false,
      wantsBoost: false,
      maxSpeed: MOTO_PARK_LOANER.config.maxSpeed,
      accel: MOTO_PARK_LOANER.config.accel,
      turnSpeed: MOTO_PARK_LOANER.config.turnSpeed,
      isMoto: true,
      groundY: 0.08,
      wheelieInput: -1,
      dt: 0.05,
    });
  }
  assert.equal(moto.wheelieMode, 'front');
  assert.ok(moto.wheeliePitch > 0.15, `front stoppie should tilt forward (positive pitch, got ${moto.wheeliePitch})`);
  const frontPay = stepCarPhysics(moto, {
    throttle: 0.3,
    steer: 0,
    handbrake: false,
    wantsBoost: false,
    maxSpeed: MOTO_PARK_LOANER.config.maxSpeed,
    accel: MOTO_PARK_LOANER.config.accel,
    turnSpeed: MOTO_PARK_LOANER.config.turnSpeed,
    isMoto: true,
    groundY: 0.08,
    wheelieInput: 0,
    dt: 0.05,
  });
  assert.ok(frontPay.stuntBonbons > 0, 'releasing stoppie should award bonbons');
  assert.ok(frontPay.stuntSummary?.includes('Roue Avant'));

  // Saut en haut d'une bosse/rampe avec Backflip complet + atterrissage propre
  const jumper = createCarPhysicsState(-104, -27, Math.PI, 4.5);
  jumper.speed = 20;
  jumper.vy = 9.0;
  let flipEarned = 0;
  let flipLabel: string | null = null;
  for (let i = 0; i < 45; i++) {
    const res = stepCarPhysics(jumper, {
      throttle: 1,
      steer: 0,
      handbrake: false,
      wantsBoost: false,
      maxSpeed: 24.5,
      accel: 25,
      turnSpeed: 3.9,
      isMoto: true,
      groundY: 0.08,
      flipInput: Math.abs(jumper.airPitch) < Math.PI * 1.9 ? -1 : 0, // 1 backflip propre (~2*PI)
      spinInput: 0,
      jumpPressed: i === 0,
      dt: 0.04,
    });
    if (res.stuntBonbons > 0) {
      flipEarned += res.stuntBonbons;
      flipLabel = res.stuntSummary;
    }
  }
  assert.ok(flipEarned >= 35, `clean backflip landing should reward >= 35 bonbons, got ${flipEarned}`);
  assert.ok(flipLabel?.includes('Backflip'), `expected Backflip summary, got ${flipLabel}`);

  // Mauvais atterrissage sur la tête -> crash & 0 bonbon
  const crasher = createCarPhysicsState(-104, -27, Math.PI, 4.0);
  crasher.speed = 18;
  crasher.airborne = true;
  crasher.airTime = 0.6;
  crasher.airPitch = Math.PI; // à l'envers
  crasher.vy = -8;
  let sawCrash = false;
  for (let i = 0; i < 20; i++) {
    const res = stepCarPhysics(crasher, {
      throttle: 0,
      steer: 0,
      handbrake: false,
      wantsBoost: false,
      maxSpeed: 24.5,
      accel: 25,
      turnSpeed: 3.9,
      isMoto: true,
      groundY: 0.08,
      dt: 0.04,
    });
    if (res.crashed) {
      sawCrash = true;
      assert.equal(res.stuntBonbons, 0);
    }
  }
  assert.equal(sawCrash, true, 'upside-down landing must trigger crash');
});

test('spring-arm camera stays aligned inside Moto Park arena without south clamping', () => {
  const rig = createCameraRigState(-104, 0.5, -80);
  const out = stepSpringArmCamera(rig, {
    playerX: -104,
    playerZ: -80,
    groundY: 0.5,
    camGroundY: getGroundYAt,
    cameraYaw: 0,
    cameraPitch: 0.34,
    desiredDistance: 12.2,
    isDriving: true,
    isFlying: false,
    isOutdoors: true,
    blockers: [],
    dt: 0.05,
  });
  assert.ok(out.camZ < -60, `camera inside Moto Park should follow player north to z=-80 (got camZ=${out.camZ})`);
});

test('garage and city AI traffic include motorcycles', () => {
  assert.ok(GARAGE_CARS.some((c) => c.style === 'moto'));
  assert.ok(createInitialCars().some((c) => c.style === 'moto'));
  assert.ok(MOTO_PARK_CONNECTOR_ZONE.maxZ >= 16);
});
