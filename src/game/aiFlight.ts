import { HELIPAD_SPOT_AI, RUNWAY_EAST_RECT } from './airportLayout';
import type { AircraftKind } from './vehiclePhysics';

export type AiFlightPhase =
  | 'parked'
  | 'takeoff'
  | 'cruise'
  | 'approach'
  | 'landing';

export interface AiWaypoint {
  x: number;
  y: number;
  z: number;
  speed: number;
}

export interface AiAircraftState {
  id: string;
  name: string;
  kind: AircraftKind;
  livery: 'ai-cargo' | 'ai-patrol';
  phase: AiFlightPhase;
  phaseTimer: number;
  waypointIndex: number;
  waypoints: AiWaypoint[];
  homeX: number;
  homeZ: number;
  homeYaw: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  forwardSpeed: number;
  verticalSpeed: number;
  pitch: number;
  roll: number;
  rotorPhase: number;
  onGround: boolean;
}

function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function approachAngle(current: number, target: number, maxStep: number): number {
  const diff = normalizeAngle(target - current);
  if (Math.abs(diff) <= maxStep) return target;
  return normalizeAngle(current + Math.sign(diff) * maxStep);
}

const AI_PLANE_WAYPOINTS: AiWaypoint[] = [
  // Climb north over airport north fence
  { x: RUNWAY_EAST_RECT.centerX, y: 28, z: -20, speed: 30 },
  // Sweep west over Casino Roof & Candy City North
  { x: 18, y: 40, z: -28, speed: 32 },
  // Fly across Marché de Noël & Mont Bonbon edge
  { x: -125, y: 44, z: 32, speed: 32 },
  // Turn south over Patinoire & Circuit
  { x: -90, y: 38, z: 162, speed: 30 },
  { x: 25, y: 34, z: 196, speed: 29 },
  // Wide right turn onto final approach alignment South -> North of East Runway 18L/36R
  { x: 165, y: 24, z: 224, speed: 25 },
];

const AI_HELI_WAYPOINTS: AiWaypoint[] = [
  // Patrol over Candy City Plaza & Place Royale
  { x: 112, y: 28, z: 62, speed: 22 },
  { x: 0, y: 30, z: 74, speed: 23 },
  { x: -108, y: 32, z: 82, speed: 22 },
  { x: -106, y: 29, z: 136, speed: 21 },
  { x: 46, y: 28, z: 152, speed: 22 },
  { x: 152, y: 26, z: 132, speed: 19 },
];

export function createInitialAiAircrafts(): [AiAircraftState, AiAircraftState] {
  // Start AI Plane already rolling/climbing slightly after launch or ready at threshold for active sky spectacle
  const plane: AiAircraftState = {
    id: 'ai-plane-cargo',
    name: 'Avion Cargo Boréal (IA)',
    kind: 'plane',
    livery: 'ai-cargo',
    phase: 'takeoff',
    phaseTimer: 0,
    waypointIndex: 0,
    waypoints: AI_PLANE_WAYPOINTS,
    homeX: RUNWAY_EAST_RECT.centerX,
    homeZ: RUNWAY_EAST_RECT.maxZ - 14,
    homeYaw: Math.PI, // Facing North (-Z)
    x: RUNWAY_EAST_RECT.centerX,
    y: 0.02,
    z: RUNWAY_EAST_RECT.maxZ - 14,
    yaw: Math.PI,
    forwardSpeed: 5.5,
    verticalSpeed: 0,
    pitch: 0,
    roll: 0,
    rotorPhase: 0,
    onGround: true,
  };

  // Start AI Helicopter patrolling in the sky so the player immediately sees sky traffic while plane takes off!
  const heli: AiAircraftState = {
    id: 'ai-heli-patrol',
    name: 'Hélico Patrouille Polaire (IA)',
    kind: 'helicopter',
    livery: 'ai-patrol',
    phase: 'cruise',
    phaseTimer: 0,
    waypointIndex: 1,
    waypoints: AI_HELI_WAYPOINTS,
    homeX: HELIPAD_SPOT_AI.x,
    homeZ: HELIPAD_SPOT_AI.z,
    homeYaw: -Math.PI / 2,
    x: 68,
    y: 28,
    z: 66,
    yaw: -Math.PI * 0.45,
    forwardSpeed: 21,
    verticalSpeed: 0,
    pitch: 0.14,
    roll: 0,
    rotorPhase: 0,
    onGround: false,
  };

  return [plane, heli];
}

export interface StepAiFlightResult {
  justTouchedDown: boolean;
  justTookOff: boolean;
}

/**
 * Advances an autonomous AI airplane or helicopter through real takeoff, sky waypoint navigation,
 * aligned approach, and runway/helipad landing cycles.
 */
export function stepAiAircraft(
  ai: AiAircraftState,
  groundYAtPos: number,
  dtRaw: number,
): StepAiFlightResult {
  const dt = Math.min(Math.max(dtRaw, 0.001), 0.1);
  const wasOnGround = ai.onGround;
  ai.phaseTimer += dt;

  if (ai.kind === 'plane') {
    stepAiPlane(ai, groundYAtPos, dt);
  } else {
    stepAiHelicopter(ai, groundYAtPos, dt);
  }

  const rpm = ai.kind === 'helicopter'
    ? ai.phase === 'parked'
      ? 9.0
      : 30.0
    : ai.phase === 'parked'
      ? 6.0
      : 10.0 + Math.abs(ai.forwardSpeed) * 0.9;
  ai.rotorPhase += rpm * dt;

  return {
    justTouchedDown: !wasOnGround && ai.onGround,
    justTookOff: wasOnGround && !ai.onGround,
  };
}

function stepAiPlane(ai: AiAircraftState, groundY: number, dt: number): void {
  const runwayCenterX = RUNWAY_EAST_RECT.centerX;
  const thresholdZ = RUNWAY_EAST_RECT.maxZ - 14;
  const liftoffZ = RUNWAY_EAST_RECT.centerZ + 4;

  if (ai.phase === 'parked') {
    // Reposition smoothly / taxi back toward south departure threshold if needed
    ai.forwardSpeed = Math.max(0, ai.forwardSpeed - 12 * dt);
    ai.verticalSpeed = 0;
    ai.y = groundY;
    ai.onGround = true;
    ai.pitch += (0 - ai.pitch) * Math.min(1, 6 * dt);
    ai.roll += (0 - ai.roll) * Math.min(1, 6 * dt);

    if (ai.phaseTimer < 2.2) {
      // Short turnaround roll / hold on runway south threshold
      ai.x += (runwayCenterX - ai.x) * Math.min(1, 2.5 * dt);
      ai.z += (thresholdZ - ai.z) * Math.min(1, 2.5 * dt);
      ai.yaw = approachAngle(ai.yaw, Math.PI, 2.2 * dt);
    } else {
      ai.x = runwayCenterX;
      ai.z = thresholdZ;
      ai.yaw = Math.PI;
      ai.phase = 'takeoff';
      ai.phaseTimer = 0;
      ai.waypointIndex = 0;
    }
    return;
  }

  if (ai.phase === 'takeoff') {
    // Roll North (-Z) along East Runway, lift off once >= 16 m/s
    ai.yaw = approachAngle(ai.yaw, Math.PI, 2.0 * dt);
    ai.forwardSpeed = Math.min(31.0, ai.forwardSpeed + 9.2 * dt);
    const fwdX = Math.sin(ai.yaw);
    const fwdZ = Math.cos(ai.yaw);
    ai.x += fwdX * ai.forwardSpeed * dt;
    ai.z += fwdZ * ai.forwardSpeed * dt;

    if (ai.forwardSpeed >= 15.5 && ai.z <= liftoffZ + 22) {
      ai.onGround = false;
      ai.verticalSpeed += (9.5 - ai.verticalSpeed) * Math.min(1, 4.5 * dt);
      ai.y += ai.verticalSpeed * dt;
      ai.pitch += (0.28 - ai.pitch) * Math.min(1, 5 * dt);
    } else {
      ai.onGround = true;
      ai.y = groundY;
      ai.verticalSpeed = 0;
      ai.pitch += (0.04 - ai.pitch) * Math.min(1, 5 * dt);
    }
    ai.roll += (0 - ai.roll) * Math.min(1, 6 * dt);

    if (ai.y >= 18.0 || ai.z <= RUNWAY_EAST_RECT.minZ + 6) {
      ai.phase = 'cruise';
      ai.phaseTimer = 0;
      ai.waypointIndex = 0;
    }
    return;
  }

  if (ai.phase === 'cruise') {
    ai.onGround = false;
    const wp = ai.waypoints[ai.waypointIndex];
    const dx = wp.x - ai.x;
    const dz = wp.z - ai.z;
    const distXZ = Math.hypot(dx, dz);
    const desiredYaw = Math.atan2(dx, dz);
    const yawDiff = normalizeAngle(desiredYaw - ai.yaw);
    const turnStep = Math.sign(yawDiff) * Math.min(Math.abs(yawDiff), 1.05 * dt);
    ai.yaw = normalizeAngle(ai.yaw + turnStep);

    ai.forwardSpeed += (wp.speed - ai.forwardSpeed) * Math.min(1, 2.2 * dt);
    const dy = wp.y - ai.y;
    const targetVy = Math.max(-7.5, Math.min(9.0, dy * 1.1));
    ai.verticalSpeed += (targetVy - ai.verticalSpeed) * Math.min(1, 3.2 * dt);

    ai.x += Math.sin(ai.yaw) * ai.forwardSpeed * dt;
    ai.z += Math.cos(ai.yaw) * ai.forwardSpeed * dt;
    ai.y = Math.max(groundY + 6.0, ai.y + ai.verticalSpeed * dt);

    const targetRoll = Math.max(-0.52, Math.min(0.52, -yawDiff * 0.9));
    const targetPitch = Math.max(-0.32, Math.min(0.32, ai.verticalSpeed * 0.028));
    ai.roll += (targetRoll - ai.roll) * Math.min(1, 4.8 * dt);
    ai.pitch += (targetPitch - ai.pitch) * Math.min(1, 4.8 * dt);

    if (distXZ < 15.0) {
      if (ai.waypointIndex + 1 < ai.waypoints.length) {
        ai.waypointIndex += 1;
      } else {
        ai.phase = 'approach';
        ai.phaseTimer = 0;
      }
    }
    return;
  }

  if (ai.phase === 'approach') {
    ai.onGround = false;
    // Align onto East Runway South entry & descend steadily to touchdown zone
    const aimX = runwayCenterX;
    const aimZ = RUNWAY_EAST_RECT.maxZ - 26;
    const dx = aimX - ai.x;
    const dz = aimZ - ai.z;
    const distXZ = Math.hypot(dx, dz);
    const desiredYaw = Math.atan2(dx, dz);
    const yawDiff = normalizeAngle(desiredYaw - ai.yaw);
    ai.yaw = approachAngle(ai.yaw, desiredYaw, 1.35 * dt);

    const approachSpeed = Math.max(17.5, Math.min(24.0, distXZ * 0.55));
    ai.forwardSpeed += (approachSpeed - ai.forwardSpeed) * Math.min(1, 2.4 * dt);

    // Glide slope down toward runway elevation
    const desiredAlt = Math.max(groundY + 1.4, Math.min(22, distXZ * 0.28 + 1.2));
    const targetVy = Math.max(-7.2, Math.min(3.0, (desiredAlt - ai.y) * 1.8));
    ai.verticalSpeed += (targetVy - ai.verticalSpeed) * Math.min(1, 4.0 * dt);

    ai.x += Math.sin(ai.yaw) * ai.forwardSpeed * dt;
    ai.z += Math.cos(ai.yaw) * ai.forwardSpeed * dt;
    ai.y = Math.max(groundY + 0.3, ai.y + ai.verticalSpeed * dt);

    ai.roll += (Math.max(-0.38, Math.min(0.38, -yawDiff * 0.7)) - ai.roll) * Math.min(1, 5.5 * dt);
    ai.pitch += (-0.12 - ai.pitch) * Math.min(1, 5.0 * dt);

    if (
      Math.abs(ai.x - runwayCenterX) < 5.5 &&
      ai.z <= RUNWAY_EAST_RECT.maxZ + 6 &&
      ai.z >= RUNWAY_EAST_RECT.centerZ
    ) {
      ai.phase = 'landing';
      ai.phaseTimer = 0;
    }
    return;
  }

  // Landing rollout along East Runway (-Z)
  ai.yaw = approachAngle(ai.yaw, Math.PI, 2.5 * dt);
  ai.x += (runwayCenterX - ai.x) * Math.min(1, 4.5 * dt);

  if (!ai.onGround) {
    ai.verticalSpeed = -4.2;
    ai.y += ai.verticalSpeed * dt;
    if (ai.y <= groundY + 0.05) {
      ai.y = groundY;
      ai.verticalSpeed = 0;
      ai.onGround = true;
    }
  } else {
    ai.y = groundY;
    ai.verticalSpeed = 0;
  }

  const brakeRate = ai.onGround ? 11.5 : 3.0;
  ai.forwardSpeed = Math.max(0, ai.forwardSpeed - brakeRate * dt);
  ai.z = Math.max(RUNWAY_EAST_RECT.minZ + 12, ai.z + Math.cos(ai.yaw) * ai.forwardSpeed * dt);
  ai.roll += (0 - ai.roll) * Math.min(1, 7 * dt);
  ai.pitch += (0 - ai.pitch) * Math.min(1, 7 * dt);

  if (ai.onGround && (ai.forwardSpeed <= 0.6 || ai.phaseTimer > 6.5)) {
    ai.forwardSpeed = 0;
    ai.phase = 'parked';
    ai.phaseTimer = 0;
  }
}

function stepAiHelicopter(ai: AiAircraftState, groundY: number, dt: number): void {
  const padX = ai.homeX;
  const padZ = ai.homeZ;

  if (ai.phase === 'parked') {
    ai.x += (padX - ai.x) * Math.min(1, 4 * dt);
    ai.z += (padZ - ai.z) * Math.min(1, 4 * dt);
    ai.y = groundY;
    ai.forwardSpeed = 0;
    ai.verticalSpeed = 0;
    ai.onGround = true;
    ai.pitch += (0 - ai.pitch) * Math.min(1, 6 * dt);
    ai.roll += (0 - ai.roll) * Math.min(1, 6 * dt);
    ai.yaw = approachAngle(ai.yaw, ai.homeYaw, 1.5 * dt);

    if (ai.phaseTimer >= 3.2) {
      ai.phase = 'takeoff';
      ai.phaseTimer = 0;
      ai.waypointIndex = 0;
    }
    return;
  }

  if (ai.phase === 'takeoff') {
    // Vertical VTOL climb straight up from Helipad H3
    ai.onGround = false;
    ai.forwardSpeed = 0;
    ai.verticalSpeed += (7.8 - ai.verticalSpeed) * Math.min(1, 4.0 * dt);
    ai.y += ai.verticalSpeed * dt;
    ai.pitch += (0 - ai.pitch) * Math.min(1, 5 * dt);
    ai.roll += (0 - ai.roll) * Math.min(1, 5 * dt);
    ai.yaw = normalizeAngle(ai.yaw + 0.35 * dt);

    if (ai.y >= 22.0) {
      ai.phase = 'cruise';
      ai.phaseTimer = 0;
      ai.waypointIndex = 0;
    }
    return;
  }

  if (ai.phase === 'cruise') {
    ai.onGround = false;
    const wp = ai.waypoints[ai.waypointIndex];
    const dx = wp.x - ai.x;
    const dz = wp.z - ai.z;
    const distXZ = Math.hypot(dx, dz);
    const desiredYaw = Math.atan2(dx, dz);
    const yawDiff = normalizeAngle(desiredYaw - ai.yaw);
    ai.yaw = approachAngle(ai.yaw, desiredYaw, 1.65 * dt);

    ai.forwardSpeed += (wp.speed - ai.forwardSpeed) * Math.min(1, 2.5 * dt);
    const targetVy = Math.max(-5.5, Math.min(6.5, (wp.y - ai.y) * 1.4));
    ai.verticalSpeed += (targetVy - ai.verticalSpeed) * Math.min(1, 3.8 * dt);

    ai.x += Math.sin(ai.yaw) * ai.forwardSpeed * dt;
    ai.z += Math.cos(ai.yaw) * ai.forwardSpeed * dt;
    ai.y = Math.max(groundY + 5.0, ai.y + ai.verticalSpeed * dt);

    const targetPitch = Math.min(0.24, (ai.forwardSpeed / 26) * 0.22);
    const targetRoll = Math.max(-0.28, Math.min(0.28, -yawDiff * 0.45));
    ai.pitch += (targetPitch - ai.pitch) * Math.min(1, 5.5 * dt);
    ai.roll += (targetRoll - ai.roll) * Math.min(1, 5.5 * dt);

    if (distXZ < 10.0) {
      if (ai.waypointIndex + 1 < ai.waypoints.length) {
        ai.waypointIndex += 1;
      } else {
        ai.phase = 'approach';
        ai.phaseTimer = 0;
      }
    }
    return;
  }

  if (ai.phase === 'approach') {
    ai.onGround = false;
    const dx = padX - ai.x;
    const dz = padZ - ai.z;
    const distXZ = Math.hypot(dx, dz);
    const desiredYaw = Math.atan2(dx, dz);
    ai.yaw = approachAngle(ai.yaw, desiredYaw, 1.8 * dt);

    const targetSpeed = Math.max(2.5, Math.min(16.0, distXZ * 0.42));
    ai.forwardSpeed += (targetSpeed - ai.forwardSpeed) * Math.min(1, 3.2 * dt);
    const targetAlt = Math.max(groundY + 12.0, Math.min(24, groundY + 12 + distXZ * 0.22));
    const targetVy = Math.max(-5.0, Math.min(3.5, (targetAlt - ai.y) * 1.4));
    ai.verticalSpeed += (targetVy - ai.verticalSpeed) * Math.min(1, 4.0 * dt);

    ai.x += Math.sin(ai.yaw) * ai.forwardSpeed * dt;
    ai.z += Math.cos(ai.yaw) * ai.forwardSpeed * dt;
    ai.y = Math.max(groundY + 4.0, ai.y + ai.verticalSpeed * dt);

    ai.pitch += (0.06 - ai.pitch) * Math.min(1, 5 * dt);
    ai.roll += (0 - ai.roll) * Math.min(1, 5 * dt);

    if (distXZ < 3.5) {
      ai.phase = 'landing';
      ai.phaseTimer = 0;
    }
    return;
  }

  // Vertical landing descent right onto Helipad H3
  ai.x += (padX - ai.x) * Math.min(1, 4.0 * dt);
  ai.z += (padZ - ai.z) * Math.min(1, 4.0 * dt);
  ai.forwardSpeed = Math.max(0, ai.forwardSpeed - 12 * dt);
  ai.yaw = approachAngle(ai.yaw, ai.homeYaw, 1.8 * dt);
  ai.pitch += (0 - ai.pitch) * Math.min(1, 6 * dt);
  ai.roll += (0 - ai.roll) * Math.min(1, 6 * dt);

  const distGround = ai.y - groundY;
  const descentSpeed = distGround > 5 ? -5.8 : -2.6;
  ai.verticalSpeed += (descentSpeed - ai.verticalSpeed) * Math.min(1, 5 * dt);
  ai.y += ai.verticalSpeed * dt;

  if (ai.y <= groundY + 0.05) {
    ai.y = groundY;
    ai.verticalSpeed = 0;
    ai.forwardSpeed = 0;
    ai.onGround = true;
    ai.phase = 'parked';
    ai.phaseTimer = 0;
  }
}
