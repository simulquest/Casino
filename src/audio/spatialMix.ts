export type FootstepSurface = 'indoor' | 'asphalt' | 'snow' | 'ice' | 'ski';

export interface SpatialPoint3D {
  x: number;
  y?: number;
  z: number;
}

export interface WorldAudioSnapshot {
  muted: boolean;
  playing: boolean;
  listener: SpatialPoint3D;
  playerCar: {
    driving: boolean;
    speed: number;
    maxSpeed: number;
    boostActive: boolean;
    drifting: boolean;
  };
  nearestAiCarDist: number;
  nearestAiCarSpeed: number;
  train: {
    riding: boolean;
    speed: number;
    nearestCarriageDist: number;
  };
  activeHelicopter: {
    active: boolean;
    forwardSpeed: number;
    verticalSpeed: number;
    onGround: boolean;
    boostActive: boolean;
  };
  nearestAmbientHeli: {
    dist: number;
    airborne: boolean;
    speed: number;
  } | null;
  activePlane: {
    active: boolean;
    forwardSpeed: number;
    maxSpeed: number;
    onGround: boolean;
    boostActive: boolean;
  };
  nearestAmbientPlane: {
    dist: number;
    airborne: boolean;
    speed: number;
  } | null;
  skiing: {
    active: boolean;
    airborne: boolean;
    speed: number;
    carving: boolean;
  };
}

export interface WorldAudioTargets {
  carGain: number;
  carFreq: number;
  trainGain: number;
  trainFreq: number;
  heliGain: number;
  heliLfoFreq: number;
  planeGain: number;
  planeFreq: number;
  skiWindGain: number;
  skiWindFreq: number;
}

/**
 * Inverse-linear squared distance falloff between `innerRadius` (full volume 1) and `outerRadius` (0).
 */
export function computeDistanceAttenuation(
  distance: number,
  innerRadius: number,
  outerRadius: number,
): number {
  if (!Number.isFinite(distance) || distance >= outerRadius) return 0;
  if (distance <= innerRadius) return 1;
  const t = 1 - (distance - innerRadius) / Math.max(0.001, outerRadius - innerRadius);
  return Math.max(0, Math.min(1, t * t));
}

export function distance3D(a: SpatialPoint3D, b: SpatialPoint3D): number {
  const dx = a.x - b.x;
  const dy = (a.y ?? 0) - (b.y ?? 0);
  const dz = a.z - b.z;
  return Math.hypot(dx, dy, dz);
}

/**
 * Computes continuous Web Audio gain & pitch/frequency targets for all ambient & vehicle sound loops.
 */
export function computeWorldAudioTargets(s: WorldAudioSnapshot): WorldAudioTargets {
  if (s.muted || !s.playing) {
    return {
      carGain: 0,
      carFreq: 68,
      trainGain: 0,
      trainFreq: 52,
      heliGain: 0,
      heliLfoFreq: 8,
      planeGain: 0,
      planeFreq: 95,
      skiWindGain: 0,
      skiWindFreq: 420,
    };
  }

  // 1) Car / Traffic engine loop
  let carGain = 0;
  let carFreq = 68;
  if (s.playerCar.driving) {
    const speedRatio = Math.min(1.4, Math.abs(s.playerCar.speed) / Math.max(1, s.playerCar.maxSpeed));
    carGain = 0.032 + speedRatio * 0.048 + (s.playerCar.boostActive ? 0.03 : 0);
    carFreq = 62 + speedRatio * 96 + (s.playerCar.boostActive ? 34 : 0);
  } else {
    const trafficAtten = computeDistanceAttenuation(s.nearestAiCarDist, 3.0, 28.0);
    if (trafficAtten > 0.01) {
      const spRatio = Math.min(1, s.nearestAiCarSpeed / 12);
      carGain = trafficAtten * (0.018 + spRatio * 0.028);
      carFreq = 66 + spRatio * 48;
    }
  }

  // 2) Candy Express Train loop (active onboard or near track/locomotive/wagons)
  const trainMoving = s.train.speed > 0.25;
  const trainAtten = s.train.riding
    ? 1.0
    : computeDistanceAttenuation(s.train.nearestCarriageDist, 5.0, 52.0);
  const trainSpeedFactor = Math.min(1, s.train.speed / 12.5);
  const trainGain =
    trainAtten > 0.01
      ? trainAtten * (trainMoving ? 0.036 + trainSpeedFactor * 0.052 : 0.014)
      : 0;
  const trainFreq = 46 + trainSpeedFactor * 42;

  // 3) Helicopter Rotor loop (piloted or ambient/parked/AI)
  let heliGain = 0;
  let heliLfoFreq = 7.5;
  if (s.activeHelicopter.active) {
    const sp = Math.min(1, Math.abs(s.activeHelicopter.forwardSpeed) / 30);
    const climbing = Math.abs(s.activeHelicopter.verticalSpeed) > 0.5 || !s.activeHelicopter.onGround;
    heliGain = climbing ? 0.072 + sp * 0.028 + (s.activeHelicopter.boostActive ? 0.022 : 0) : 0.038;
    heliLfoFreq = climbing ? 11.5 + sp * 4.5 + (s.activeHelicopter.boostActive ? 2.5 : 0) : 6.8;
  } else if (s.nearestAmbientHeli) {
    const atten = computeDistanceAttenuation(s.nearestAmbientHeli.dist, 7.0, 82.0);
    if (atten > 0.01) {
      const sp = Math.min(1, Math.abs(s.nearestAmbientHeli.speed) / 26);
      heliGain = atten * (s.nearestAmbientHeli.airborne ? 0.068 + sp * 0.022 : 0.024);
      heliLfoFreq = s.nearestAmbientHeli.airborne ? 11.2 + sp * 3.8 : 6.4;
    }
  }

  // 4) Airplane Prop/Jet loop (piloted or ambient/AI flyover)
  let planeGain = 0;
  let planeFreq = 92;
  if (s.activePlane.active) {
    const sp = Math.min(1.4, Math.abs(s.activePlane.forwardSpeed) / Math.max(1, s.activePlane.maxSpeed));
    planeGain = 0.032 + sp * 0.054 + (s.activePlane.boostActive ? 0.03 : 0);
    planeFreq = 86 + sp * 115 + (s.activePlane.boostActive ? 42 : 0);
  } else if (s.nearestAmbientPlane) {
    const atten = computeDistanceAttenuation(s.nearestAmbientPlane.dist, 8.0, 96.0);
    if (atten > 0.01) {
      const sp = Math.min(1.2, Math.abs(s.nearestAmbientPlane.speed) / 36);
      planeGain = atten * (s.nearestAmbientPlane.airborne ? 0.024 + sp * 0.055 : 0.016 + sp * 0.03);
      planeFreq = 88 + sp * 98;
    }
  }

  // 5) Ski carving / snow hiss
  let skiWindGain = 0;
  let skiWindFreq = 460;
  if (s.skiing.active && s.skiing.speed > 2.2) {
    const sp = Math.min(1, s.skiing.speed / 28);
    skiWindGain = s.skiing.airborne ? sp * 0.035 : sp * (s.skiing.carving ? 0.062 : 0.038);
    skiWindFreq = s.skiing.airborne ? 360 + sp * 520 : 620 + sp * 950;
  }

  return {
    carGain,
    carFreq,
    trainGain,
    trainFreq,
    heliGain,
    heliLfoFreq,
    planeGain,
    planeFreq,
    skiWindGain,
    skiWindFreq,
  };
}
