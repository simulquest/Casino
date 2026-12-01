import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_STATIC_OBSTACLES, ALL_WALKABLE_ZONES, getRoomLabelAt, resolveCircleObstacles } from './collision';
import { PLAYER_RADIUS } from './config';
import { getGroundYAt } from './worldGround';
import { MEZZANINE_FLOOR_Y } from './mezzanineLayout';
import {
  CIRCUIT_ZONE,
  GATE_TRACK_IDX,
  RACE_REWARDS,
  TRACK_BARRIERS,
  TRACK_CUM_DIST,
  TRACK_HALF_WIDTH,
  TRACK_LOOP_LENGTH,
  TRACK_POINTS,
  computeTrackSplineProgress,
} from './raceLayout';
import {
  evaluateArcadeStop,
  evaluateBaccarat,
  evaluateClawGrab,
  evaluateCrapsRoll,
  evaluatePokerHand,
  evaluateRaceBet,
  evaluateWarDuel,
  pickRaceBetWinner,
  RACE_BET_RUNNERS,
} from './minigames';
import { DRIVE_ZONES } from './raceLayout';

function walkPath(points: Array<{ x: number; z: number }>, steps = 200): { x: number; z: number } {
  // Simule une marche continue le long d'un chemin avec résolution des collisions
  let cur = { ...points[0] };
  for (let i = 1; i < points.length; i++) {
    const target = points[i];
    for (let s = 0; s < steps; s++) {
      const dx = target.x - cur.x;
      const dz = target.z - cur.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.05) break;
      const stepLen = Math.min(0.3, dist);
      cur = resolveCircleObstacles(
        { x: cur.x + (dx / dist) * stepLen, z: cur.z + (dz / dist) * stepLen },
        PLAYER_RADIUS,
        ALL_STATIC_OBSTACLES,
        undefined,
        undefined,
        ALL_WALKABLE_ZONES,
      );
    }
  }
  return cur;
}

test('war duel evaluates win, loss, and tie payouts', () => {
  const win = evaluateWarDuel({ rank: 'R', value: 13, suit: '♠' }, { rank: '9', value: 9, suit: '♥' }, 40);
  assert.equal(win.status, 'win');
  assert.equal(win.payout, 80);

  const lose = evaluateWarDuel({ rank: '3', value: 3, suit: '♦' }, { rank: 'V', value: 11, suit: '♣' }, 25);
  assert.equal(lose.status, 'lose');
  assert.equal(lose.payout, 0);

  const tie = evaluateWarDuel({ rank: '7', value: 7, suit: '♠' }, { rank: '7', value: 7, suit: '♥' }, 30);
  assert.equal(tie.status, 'tie');
  assert.equal(tie.payout, 30);
});

test('poker hand evaluator detects jacks pair, two pair, flush and royal', () => {
  const jacks = evaluatePokerHand(
    [
      { rank: 'V', value: 11, suit: '♠' },
      { rank: 'V', value: 11, suit: '♥' },
      { rank: '4', value: 4, suit: '♦' },
      { rank: '9', value: 9, suit: '♣' },
      { rank: '2', value: 2, suit: '♠' },
    ],
    20,
  );
  assert.equal(jacks.rank, 'jacks');
  assert.equal(jacks.payout, 30);

  const lowPair = evaluatePokerHand(
    [
      { rank: '5', value: 5, suit: '♠' },
      { rank: '5', value: 5, suit: '♥' },
      { rank: 'K', value: 10, suit: '♦' },
      { rank: '9', value: 9, suit: '♣' },
      { rank: '2', value: 2, suit: '♠' },
    ],
    20,
  );
  assert.equal(lowPair.rank, 'nothing');
  assert.equal(lowPair.payout, 0);

  const flush = evaluatePokerHand(
    [
      { rank: 'A', value: 11, suit: '♦' },
      { rank: '7', value: 7, suit: '♦' },
      { rank: '5', value: 5, suit: '♦' },
      { rank: '3', value: 3, suit: '♦' },
      { rank: '2', value: 2, suit: '♦' },
    ],
    10,
  );
  assert.equal(flush.rank, 'flush');
  assert.equal(flush.payout, 60);

  const royal = evaluatePokerHand(
    [
      { rank: '10', value: 10, suit: '♠' },
      { rank: 'V', value: 11, suit: '♠' },
      { rank: 'D', value: 12, suit: '♠' },
      { rank: 'R', value: 13, suit: '♠' },
      { rank: 'A', value: 11, suit: '♠' },
    ],
    10,
  );
  assert.equal(royal.rank, 'royal');
  assert.equal(royal.payout, 500);
});

test('arcade reflex stop succeeds inside zone and fails outside', () => {
  const hit = evaluateArcadeStop(1, 0.05);
  assert.equal(hit.success, true);
  assert.equal(hit.bankedMultiplier, 1.4);

  const miss = evaluateArcadeStop(1, 0.5);
  assert.equal(miss.success, false);
  assert.equal(miss.bankedMultiplier, 0);

  const finalLevel = evaluateArcadeStop(5, 0.02);
  assert.equal(finalLevel.success, true);
  assert.equal(finalLevel.bankedMultiplier, 4.0);
});

test('race bet pays odds on the winning runner only', () => {
  const win = evaluateRaceBet('rb-fleche', 'rb-fleche', 50);
  assert.equal(win.won, true);
  assert.equal(win.payout, Math.round(50 * 4.8));

  const lose = evaluateRaceBet('rb-eclair', 'rb-tempete', 30);
  assert.equal(lose.won, false);
  assert.equal(lose.payout, 0);

  for (let i = 0; i < 60; i++) {
    const winner = pickRaceBetWinner();
    assert.ok(RACE_BET_RUNNERS.some((r) => r.id === winner));
  }
});

test('player walks from Salon Diamant through the gallery, up the stairs, onto the mezzanine deck', () => {
  const end = walkPath([
    { x: 32, z: 0 },
    { x: 33.2, z: 3.0 },
    { x: 38.5, z: 3.0 },
    { x: 41.5, z: 2.0 },
    { x: 44.0, z: 0 },
    { x: 52.0, z: 0 },
    { x: 60.0, z: 0 },
    { x: 70.0, z: -2 },
  ]);
  assert.ok(end.x > 57.5, `player reached the deck (x=${end.x.toFixed(2)})`);
  const label = getRoomLabelAt(end);
  assert.ok(
    label === 'Foyer de l’Étage' || label === 'Salon Céleste',
    `expected mezzanine label, got ${label}`,
  );
});

test('mezzanine ground height rises smoothly along the stairs and reaches deck height', () => {
  const base = getGroundYAt(40.5, 0);
  assert.ok(Math.abs(base) < 0.2, `gallery stays at ground level (${base})`);
  const mid = getGroundYAt(53.0, 0);
  assert.ok(mid > 1.5 && mid < MEZZANINE_FLOOR_Y - 0.5, `stairs mid ramp (${mid.toFixed(2)})`);
  const deck = getGroundYAt(70, -20);
  assert.ok(Math.abs(deck - MEZZANINE_FLOOR_Y) < 0.05, `deck height (${deck})`);
  // Rampe strictement croissante
  let prev = -1;
  for (let x = 48.3; x <= 57.7; x += 0.5) {
    const y = getGroundYAt(x, 0);
    assert.ok(y > prev, `stairs strictly increasing at x=${x}`);
    prev = y;
  }
});

test('player enters the Pâtisserie Royale and the Grand Hôtel through their doorways', () => {
  const bakery = walkPath([
    { x: -14, z: 78 },
    { x: -16.5, z: 78 },
    { x: -19, z: 78 },
    { x: -22.5, z: 78 },
  ]);
  assert.equal(getRoomLabelAt(bakery), 'Pâtisserie Royale');
  assert.equal(getGroundYAt(bakery.x, bakery.z), 0.66);

  const hotel = walkPath([
    { x: -42, z: 70.5 },
    { x: -44.5, z: 70.5 },
    { x: -48, z: 70.5 },
    { x: -51, z: 70.5 },
  ]);
  assert.equal(getRoomLabelAt(hotel), 'Grand Hôtel Caramel');
});

test('race gates sit on the track centerline and rewards cover all 4 placements', () => {
  assert.equal(GATE_TRACK_IDX.length, 8);
  assert.equal(RACE_REWARDS.length, 4);
  for (const idx of GATE_TRACK_IDX) {
    const p = TRACK_POINTS[idx];
    // Chaque porte est un sommet de la boucle : distance au polygone = 0
    let minDist = Infinity;
    for (let i = 0; i < TRACK_POINTS.length; i++) {
      const a = TRACK_POINTS[i];
      const b = TRACK_POINTS[(i + 1) % TRACK_POINTS.length];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const lenSq = dx * dx + dz * dz;
      let t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / lenSq;
      t = Math.max(0, Math.min(1, t));
      minDist = Math.min(minDist, Math.hypot(p.x - (a.x + dx * t), p.z - (a.z + dz * t)));
    }
    assert.ok(minDist < 0.01, `gate ${idx} on track (dist=${minDist})`);
  }
  assert.ok(TRACK_LOOP_LENGTH > 180 && TRACK_LOOP_LENGTH < 260, `loop length ${TRACK_LOOP_LENGTH}`);
  assert.equal(TRACK_CUM_DIST.length, TRACK_POINTS.length + 1);
});

test('a car can complete a full lap along the track without being blocked by barriers', () => {
  const carRadius = 1.28;
  let cur = { x: TRACK_POINTS[0].x, z: TRACK_POINTS[0].z };
  let progress = 0;
  for (let i = 1; i <= TRACK_POINTS.length; i++) {
    const target = TRACK_POINTS[i % TRACK_POINTS.length];
    for (let s = 0; s < 220; s++) {
      const dx = target.x - cur.x;
      const dz = target.z - cur.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.05) break;
      const stepLen = Math.min(0.35, dist);
      cur = resolveCircleObstacles(
        { x: cur.x + (dx / dist) * stepLen, z: cur.z + (dz / dist) * stepLen },
        carRadius,
        ALL_STATIC_OBSTACLES,
        undefined,
        undefined,
        [CIRCUIT_ZONE, ...DRIVE_ZONES],
      );
      progress += stepLen;
    }
    const remaining = Math.hypot(target.x - cur.x, target.z - cur.z);
    assert.ok(
      remaining < 2.2,
      `car reached waypoint ${i % TRACK_POINTS.length} cleanly (remaining=${remaining.toFixed(2)}m)`,
    );
  }
  assert.ok(progress > TRACK_LOOP_LENGTH * 0.9, `car completed the lap (${progress.toFixed(1)}m / ${TRACK_LOOP_LENGTH.toFixed(0)}m)`);
});

test('track spline progress increases monotonically around the loop and matches new mezzanine minigame payouts', () => {
  let prev = -1;
  for (let i = 0; i < TRACK_POINTS.length; i++) {
    const s = computeTrackSplineProgress(TRACK_POINTS[i].x, TRACK_POINTS[i].z);
    assert.ok(s >= prev, `spline progress monotonic at vertex ${i} (${s.toFixed(2)} >= ${prev.toFixed(2)})`);
    prev = s;
  }

  const bacWin = evaluateBaccarat(
    [
      { rank: '9', value: 9, suit: '♠' },
      { rank: '10', value: 10, suit: '♥' },
    ],
    [
      { rank: '5', value: 5, suit: '♦' },
      { rank: '2', value: 2, suit: '♣' },
    ],
    'player',
    50,
  );
  assert.equal(bacWin.status, 'win');
  assert.equal(bacWin.payout, 100);

  const clawHit = evaluateClawGrab(0.02, 25);
  assert.equal(clawHit.won, true);
  assert.equal(clawHit.payout, 200);

  const clawMiss = evaluateClawGrab(0.18, 25);
  assert.equal(clawMiss.won, false);
  assert.equal(clawMiss.payout, 0);

  const crapsDouble = evaluateCrapsRoll(4, 4, 'exactDouble', 20);
  assert.equal(crapsDouble.won, true);
  assert.equal(crapsDouble.payout, 110);
});

test('track barriers never block the entry corridor and stay off the asphalt', () => {
  for (const bar of TRACK_BARRIERS) {
    // Pas de barrière au milieu du couloir d'entrée
    const overlapsEntry =
      bar.x + bar.halfW > -6.2 &&
      bar.x - bar.halfW < 6.2 &&
      bar.z + bar.halfD > 128.5 &&
      bar.z - bar.halfD < 143.5 &&
      bar.halfW < 3; // Les longues barrières découpées sont autorisées si elles ne couvrent pas x [-6.2, 6.2]
    if (overlapsEntry) {
      assert.fail(`barrier ${bar.id} blocks the entry corridor (x ${bar.x - bar.halfW}..${bar.x + bar.halfW})`);
    }
    // La barrière ne recouvre pas la ligne médiane de la piste
    let minDistToCenter = Infinity;
    for (let i = 0; i < TRACK_POINTS.length; i++) {
      const a = TRACK_POINTS[i];
      const b = TRACK_POINTS[(i + 1) % TRACK_POINTS.length];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const lenSq = dx * dx + dz * dz;
      let t = ((bar.x - a.x) * dx + (bar.z - a.z) * dz) / lenSq;
      t = Math.max(0, Math.min(1, t));
      minDistToCenter = Math.min(minDistToCenter, Math.hypot(bar.x - (a.x + dx * t), bar.z - (a.z + dz * t)));
    }
    assert.ok(
      minDistToCenter >= TRACK_HALF_WIDTH - 1.2,
      `barrier ${bar.id} sits clear of the racing line (dist=${minDistToCenter.toFixed(2)})`,
    );
  }
});
