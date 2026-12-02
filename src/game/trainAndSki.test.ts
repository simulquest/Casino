import assert from 'node:assert/strict';
import test from 'node:test';
import { getRoomLabelAt, resolveCircleObstacles, ALL_STATIC_OBSTACLES, ALL_WALKABLE_ZONES } from './collision';
import { ICE_RINK_BOUNDS } from './cityLayout';
import {
  SKI_OLYMPIC_GATE_IDS,
  SKI_RACE_FINISH_Z,
  SKI_RAMPS,
  SKI_SLALOM_GATES,
  SKI_SLALOM_SWEEP_BONUS,
  SKI_SLOPE_BOUNDS,
  SKI_SUMMIT_SPAWN,
  createAiSkierStates,
  createSkiState,
  getSkiGroundY,
  getSkiRunCenterX,
  isInSkiRegion,
  isOnIceRink,
  stepAiSkierState,
  stepIceSkatingVelocity,
  stepSkiPhysics,
} from './skiPhysics';
import { ROAD_NODES, createInitialCars, stepCityCars } from './cityTraffic';
import {
  TRAIN_LOOP_LENGTH,
  TRAIN_STATIONS,
  createTrainState,
  findNearestTrainStation,
  isPointNearTrainTrack,
  sampleTrainEnvelope,
  sampleTrainTrack,
  stepTrain,
} from './trainSystem';
import { getGroundYAt } from './worldGround';

test('trainSystem completes closed city loop and visits all 5 stations', () => {
  const train = createTrainState(0);
  const visitedStations = new Set<string>();

  for (let i = 0; i < 4500; i++) {
    stepTrain(train, 0.02);
    assert.ok(Number.isFinite(train.locomotive.x) && Number.isFinite(train.locomotive.z));
    if (train.stoppedStationId) {
      visitedStations.add(train.stoppedStationId);
    }
  }

  assert.equal(visitedStations.size, TRAIN_STATIONS.length);
  for (const st of TRAIN_STATIONS) {
    assert.ok(visitedStations.has(st.id), `Expected train to visit ${st.id}`);
    const near = findNearestTrainStation({ x: st.dropoffX, z: st.dropoffZ });
    assert.equal(near?.station.id, st.id);
    const resolved = resolveCircleObstacles(
      { x: st.dropoffX, z: st.dropoffZ },
      0.55,
      ALL_STATIC_OBSTACLES,
      undefined,
      undefined,
      ALL_WALKABLE_ZONES,
    );
    assert.ok(Math.hypot(resolved.x - st.dropoffX, resolved.z - st.dropoffZ) < 0.25, `Station dropoff ${st.id} blocked`);
  }

  const endSample = sampleTrainTrack(TRAIN_LOOP_LENGTH);
  const startSample = sampleTrainTrack(0);
  assert.ok(Math.hypot(endSample.x - startSample.x, endSample.z - startSample.z) < 0.05);
});

test('ice rink skating preserves gliding momentum when coasting on ice', () => {
  assert.equal(isOnIceRink(ICE_RINK_BOUNDS.centerX, ICE_RINK_BOUNDS.centerZ), true);
  assert.equal(isOnIceRink(0, 56), false);

  const vel = { vx: 0, vz: 0 };
  for (let i = 0; i < 30; i++) {
    stepIceSkatingVelocity(vel, 0, 1, true, false, 0.02);
  }
  const peakSpeed = Math.hypot(vel.vx, vel.vz);
  assert.ok(peakSpeed > 6.5, `Expected strong skating build-up, got ${peakSpeed}`);

  // Coast for 0.5s with no input: ice retains > 65% of velocity
  for (let i = 0; i < 25; i++) {
    stepIceSkatingVelocity(vel, 0, 0, false, false, 0.02);
  }
  const coastSpeed = Math.hypot(vel.vx, vel.vz);
  assert.ok(coastSpeed > peakSpeed * 0.65, `Expected smooth ice glide retention, got ${coastSpeed}/${peakSpeed}`);
});

test('alpine ski mountain has 3 distinct runs, 62m summit, 7 ramps, and clean landing bonbons', () => {
  assert.equal(isInSkiRegion(SKI_SUMMIT_SPAWN.x, SKI_SUMMIT_SPAWN.z), true);
  assert.ok(getGroundYAt(SKI_SUMMIT_SPAWN.x, SKI_SUMMIT_SPAWN.z) >= SKI_SLOPE_BOUNDS.summitHeight - 0.5);
  assert.ok(getGroundYAt(-254, 130) < 0.2);

  // Verify zero overlap with Candy City (-146..83)
  assert.ok(SKI_SLOPE_BOUNDS.maxX <= -170, 'Ski mountain stays safely west of Candy City');
  assert.ok(SKI_SLOPE_BOUNDS.maxX - SKI_SLOPE_BOUNDS.minX >= 175, 'Ski domain should be >= 175m wide');
  assert.ok(SKI_SLOPE_BOUNDS.maxZ - SKI_SLOPE_BOUNDS.minZ >= 350, 'Ski domain should be >= 350m long');

  assert.equal(getRoomLabelAt({ x: SKI_SUMMIT_SPAWN.x, z: SKI_SUMMIT_SPAWN.z }), 'Sommet Mont Bonbon · Départ Ski');
  assert.equal(getRoomLabelAt({ x: getSkiRunCenterX('noire', 0), z: 0 }), 'Piste Noire · Freeride des Cimes');
  assert.equal(getRoomLabelAt({ x: getSkiRunCenterX('rouge', 0), z: 0 }), 'Piste Rouge · Grand Slalom');
  assert.equal(getRoomLabelAt({ x: getSkiRunCenterX('bleue', 0), z: 0 }), 'Piste Bleue · Boulevard des Sapins');
  assert.equal(getRoomLabelAt({ x: -254, z: 128 }), 'Base Mont Bonbon · Arrivée & Télésiège');

  // Verify ramp height boost peaks cleanly above surrounding slope on Piste Noire mega kicker
  const ramp = SKI_RAMPS[SKI_RAMPS.length - 1];
  const onRampTip = getSkiGroundY(ramp.x, ramp.zEnd - 0.1);
  const offRamp = getSkiGroundY(ramp.x + ramp.halfW + 3, ramp.zEnd - 0.1);
  assert.ok(onRampTip > offRamp + 2.0, `Expected mega ramp kicker > 2.0m, got ${onRampTip - offRamp}`);

  // Simulate skiing over a tremplin, doing Backflip + 360 + Candy Grab, and landing upright
  const ski = createSkiState();
  ski.active = true;
  ski.x = ramp.x;
  ski.z = ramp.zStart + 1.0;
  ski.y = getSkiGroundY(ski.x, ski.z);
  ski.vz = 24.0;

  let launched = false;
  let awardedBonbons = 0;
  let awardedSummary = '';

  for (let step = 0; step < 280; step++) {
    const dt = 0.02;
    const res = stepSkiPhysics(ski, {
      steer: ski.airborne && ski.spinsAwarded < 1 ? 1 : 0,
      throttle: ski.airborne ? (ski.flipsAwarded < 1 ? -1 : 0) : -0.4,
      tuck: !ski.airborne,
      jumpOrGrab: ski.airborne,
      jumpJustPressed: false,
      dt,
    });
    if (ski.airborne) launched = true;
    if (res.landedBonbons > 0) {
      awardedBonbons += res.landedBonbons;
      awardedSummary = res.landedSummary ?? '';
      break;
    }
  }

  assert.equal(launched, true, 'Skier should launch off the tremplin');
  assert.ok(awardedBonbons >= 35, `Expected trick bonbons >= 35, got ${awardedBonbons} (${awardedSummary})`);

  // Verify upside-down crash awards 0 bonbons
  const crashSki = createSkiState();
  crashSki.active = true;
  crashSki.x = getSkiRunCenterX('rouge', 40);
  crashSki.z = 40;
  crashSki.y = getSkiGroundY(crashSki.x, 40) + 1.8;
  crashSki.vz = 8;
  crashSki.vy = 0;
  crashSki.airborne = true;
  crashSki.airPitch = Math.PI;
  crashSki.flipsAwarded = 1;
  crashSki.trickLabels = ['Backflip'];

  let crashed = false;
  let crashBonbons = 0;
  for (let i = 0; i < 40; i++) {
    const r = stepSkiPhysics(crashSki, { steer: 0, throttle: 0, tuck: false, jumpOrGrab: false, jumpJustPressed: false, dt: 0.02 });
    if (r.crashed) crashed = true;
    crashBonbons += r.landedBonbons;
  }
  assert.equal(crashed, true, 'Upside-down landing should trigger crash');
  assert.equal(crashBonbons, 0, 'Crash should award 0 bonbons');
});

test('12-gate Olympic slalom clean sweep and AI ski racers finish downhill cleanly', () => {
  const olympicGates = SKI_SLALOM_GATES.filter((g) => SKI_OLYMPIC_GATE_IDS.includes(g.id));
  assert.equal(olympicGates.length, 12);

  const ski = createSkiState();
  ski.active = true;
  let gateRewards = 0;
  let sweepTotal = 0;

  for (const g of olympicGates) {
    ski.x = g.x;
    ski.z = g.z - 0.4;
    ski.y = getSkiGroundY(ski.x, ski.z);
    ski.vz = 22.0;
    ski.vx = 0;
    for (let i = 0; i < 8; i++) {
      const r = stepSkiPhysics(ski, { steer: 0, throttle: -1, tuck: true, jumpOrGrab: false, jumpJustPressed: false, dt: 0.02 });
      gateRewards += r.gateReward;
      sweepTotal += r.sweepBonus;
    }
  }

  assert.ok(gateRewards >= 120, `Expected total individual gate rewards >= 120, got ${gateRewards}`);
  assert.equal(sweepTotal, SKI_SLALOM_SWEEP_BONUS, 'Clearing all 12 Olympic slalom gates should award sweep bonus once');

  // Verify AI racers carve cleanly down from summit to finish line without sinking or NaN
  const racers = createAiSkierStates('race');
  assert.equal(racers.length, 3);
  for (let step = 0; step < 900; step++) {
    for (const r of racers) {
      stepAiSkierState(r, 'race', -100, step * 0.02, 0.02);
      assert.ok(Number.isFinite(r.x) && Number.isFinite(r.y) && Number.isFinite(r.z));
      assert.ok(r.x >= SKI_SLOPE_BOUNDS.minX && r.x <= SKI_SLOPE_BOUNDS.maxX);
    }
  }
  for (const r of racers) {
    assert.equal(r.finished, true, `AI skier ${r.config.name} should cross finish z=${SKI_RACE_FINISH_Z}`);
  }
});

test('city traffic stays in road lanes away from rails and never intersects the moving train', () => {
  const train = createTrainState(0);
  const cars = createInitialCars();
  let minCarTrainDist = Infinity;

  // Deterministic PRNG for repeatable junction choices
  let seed = 42;
  const detRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  for (let step = 0; step < 4000; step++) {
    stepTrain(train, 0.02);
    const envelope = sampleTrainEnvelope(train);
    stepCityCars(cars, 0.02, undefined, detRand, envelope);

    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      for (let t = 0; t < envelope.length; t++) {
        const d = Math.hypot(c.x - envelope[t].x, c.z - envelope[t].z);
        if (d < minCarTrainDist) minCarTrainDist = d;
        assert.ok(d >= 2.2, `Car ${c.id} collided with train envelope at step ${step}: d=${d.toFixed(2)}`);
      }

      // Outside of intersections (r=5.8m), cars stay strictly on road lanes and off center rails
      let nearIntersection = false;
      for (let n = 0; n < ROAD_NODES.length; n++) {
        if (Math.hypot(c.x - ROAD_NODES[n].x, c.z - ROAD_NODES[n].z) < 5.8) {
          nearIntersection = true;
          break;
        }
      }
      if (!nearIntersection) {
        assert.equal(
          isPointNearTrainTrack(c.x, c.z, 1.95),
          false,
          `Car ${c.id} drove onto train rails at (${c.x.toFixed(2)}, ${c.z.toFixed(2)}) step ${step}`,
        );
      }
    }
  }

  assert.ok(minCarTrainDist >= 2.2, `Expected minCarTrainDist >= 2.2, got ${minCarTrainDist}`);
});
