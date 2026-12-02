import assert from 'node:assert/strict';
import test from 'node:test';
import { getRoomLabelAt, resolveCircleObstacles, ALL_STATIC_OBSTACLES, ALL_WALKABLE_ZONES } from './collision';
import { ICE_RINK_BOUNDS } from './cityLayout';
import {
  SKI_RAMPS,
  SKI_SLALOM_GATES,
  SKI_SUMMIT_SPAWN,
  createSkiState,
  getSkiGroundY,
  isInSkiRegion,
  isOnIceRink,
  stepIceSkatingVelocity,
  stepSkiPhysics,
} from './skiPhysics';
import {
  TRAIN_LOOP_LENGTH,
  TRAIN_STATIONS,
  createTrainState,
  findNearestTrainStation,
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

test('alpine ski mountain elevation, ramp launches, mid-air tricks, and clean landing bonbons', () => {
  assert.equal(isInSkiRegion(SKI_SUMMIT_SPAWN.x, SKI_SUMMIT_SPAWN.z), true);
  assert.ok(getGroundYAt(SKI_SUMMIT_SPAWN.x, SKI_SUMMIT_SPAWN.z) > 25.5);
  assert.ok(getGroundYAt(-202, 130) < 0.2);

  assert.equal(getRoomLabelAt({ x: SKI_SUMMIT_SPAWN.x, z: SKI_SUMMIT_SPAWN.z }), 'Sommet Mont Bonbon · Départ Ski');
  assert.equal(getRoomLabelAt({ x: -202, z: 45 }), 'Piste de Ski · Mont Bonbon');
  assert.equal(getRoomLabelAt({ x: -202, z: 128 }), 'Base Mont Bonbon · Télésiège');

  // Verify ramp height boost peaks cleanly above surrounding slope
  const ramp = SKI_RAMPS[0];
  const onRampTip = getSkiGroundY(ramp.x, ramp.zEnd - 0.1);
  const offRamp = getSkiGroundY(ramp.x + ramp.halfW + 3, ramp.zEnd - 0.1);
  assert.ok(onRampTip > offRamp + 1.2, `Expected ramp kicker elevation > 1.2m, got ${onRampTip - offRamp}`);

  // Simulate skiing over ramp 1, doing a Backflip + 360 + Candy Grab, and landing upright
  const ski = createSkiState();
  ski.active = true;
  ski.x = ramp.x;
  ski.z = ramp.zStart + 1.0;
  ski.y = getSkiGroundY(ski.x, ski.z);
  ski.vz = 15.5;

  let launched = false;
  let awardedBonbons = 0;
  let awardedSummary = '';

  for (let step = 0; step < 260; step++) {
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

  // Verify slalom gate passing awards bonbons
  const gate = SKI_SLALOM_GATES[0];
  const gateSki = createSkiState();
  gateSki.active = true;
  gateSki.x = gate.x;
  gateSki.z = gate.z - 0.5;
  gateSki.y = getSkiGroundY(gateSki.x, gateSki.z);
  gateSki.vz = 14.0;
  let gateBonus = 0;
  for (let i = 0; i < 15; i++) {
    const r = stepSkiPhysics(gateSki, { steer: 0, throttle: -1, tuck: false, jumpOrGrab: false, jumpJustPressed: false, dt: 0.02 });
    gateBonus += r.gateReward;
  }
  assert.ok(gateBonus >= gate.reward, 'Passing through slalom gate should award bonbons');

  // Verify upside-down crash awards 0 bonbons
  const crashSki = createSkiState();
  crashSki.active = true;
  crashSki.x = -200;
  crashSki.z = 50;
  crashSki.y = getSkiGroundY(-200, 50) + 1.8;
  crashSki.vz = 8;
  crashSki.vy = 0;
  crashSki.airborne = true;
  crashSki.airPitch = Math.PI; // completely upside down!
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
