export interface CarPhysicsState {
  x: number;
  z: number;
  yaw: number;
  /** Vitesse longitudinale signée le long de l'axe avant (m/s). */
  speed: number;
  /** Vitesse de dérive latérale signée (m/s) pour le feeling drift/virage. */
  lateralSpeed: number;
  /** Jauge de Nitro Boost dédiée (0..100). */
  boostCharge: number;
  /** Verrou d'hystérésis quand la jauge Nitro tombe à zéro (se débloque >= 18). */
  boostExhausted: boolean;
  /** Indique si le Nitro est actif sur cette frame. */
  boostActive: boolean;
  /** Assiette avant/arrière (rad) pour cabrage au boost et plongée au freinage. */
  bodyPitch: number;
  /** Roulis latéral (rad) dans les virages. */
  bodyRoll: number;
  wheelPhase: number;
}

export interface CarPhysicsInput {
  throttle: number; // -1..1
  steer: number; // -1..1 (+ = gauche)
  handbrake: boolean;
  wantsBoost: boolean;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
  speedLimit?: number; // ex. pelouse circuit
  dt: number;
}

export interface CarPhysicsStepResult {
  moveX: number;
  moveZ: number;
  speedDelta: number;
  isDrifting: boolean;
}

export function createCarPhysicsState(x: number, z: number, yaw: number): CarPhysicsState {
  return {
    x,
    z,
    yaw,
    speed: 0,
    lateralSpeed: 0,
    boostCharge: 100,
    boostExhausted: false,
    boostActive: false,
    bodyPitch: 0,
    bodyRoll: 0,
    wheelPhase: 0,
  };
}

/**
 * Cinématique retravaillée :
 * - Nitro Boost indépendant avec recharge fluide et coup de fouet (x1.45 vitesse max, x1.75 accélération).
 * - Adhérence latérale dynamique + glisse contrôlée (drift) en virage serré ou au frein à main.
 * - Suspension (cabrage / plongée / roulis) appliquée au châssis 3D.
 */
export function stepCarPhysics(car: CarPhysicsState, input: CarPhysicsInput): CarPhysicsStepResult {
  const dt = Math.min(Math.max(input.dt, 0.001), 0.1);
  const rawThrottle = Math.max(-1, Math.min(1, input.throttle));
  const rawSteer = Math.max(-1, Math.min(1, input.steer));

  // --- 1. Gestion dédiée du Nitro Boost ---
  const wantsForwardBoost = input.wantsBoost && !input.handbrake && rawThrottle >= -0.05 && !car.boostExhausted && car.boostCharge > 0.5;
  if (wantsForwardBoost) {
    car.boostActive = true;
    car.boostCharge = Math.max(0, car.boostCharge - 36 * dt);
    if (car.boostCharge <= 0.2) {
      car.boostExhausted = true;
      car.boostActive = false;
    }
  } else {
    car.boostActive = false;
    car.boostCharge = Math.min(100, car.boostCharge + 18 * dt);
    if (car.boostExhausted && car.boostCharge >= 18) {
      car.boostExhausted = false;
    }
  }

  // --- 2. Accélération / Freinage / Boost ---
  const boostMult = car.boostActive ? 1.45 : 1.0;
  const boostAccelMult = car.boostActive ? 1.75 : 1.0;
  const effectiveTop = Math.min(
    input.maxSpeed * boostMult,
    input.speedLimit ?? Number.POSITIVE_INFINITY,
  );
  const reverseTop = -input.maxSpeed * 0.48;
  const prevSpeed = car.speed;

  if (input.handbrake) {
    car.speed = car.speed + (0 - car.speed) * (1 - Math.exp(-8.2 * dt));
    if (Math.abs(car.speed) < 0.08) car.speed = 0;
  } else if (car.boostActive) {
    // Le Nitro pousse même sans maintenir Z/W tout en amplifiant la poussée si gaz à fond
    const driveThrust = Math.max(0.75, rawThrottle);
    car.speed = Math.min(effectiveTop, car.speed + input.accel * boostAccelMult * driveThrust * dt);
  } else if (rawThrottle > 0.05) {
    if (car.speed > effectiveTop) {
      // Décélération progressive si l'on vient de couper le Nitro
      car.speed = Math.max(effectiveTop, car.speed - input.accel * 0.55 * dt);
    } else {
      car.speed = Math.min(effectiveTop, car.speed + input.accel * rawThrottle * dt);
    }
  } else if (rawThrottle < -0.05) {
    if (car.speed > 1.0) {
      // Freinage mordant avant de passer la marche arrière
      car.speed = Math.max(0, car.speed - input.accel * 2.25 * dt);
    } else {
      car.speed = Math.max(reverseTop, car.speed + input.accel * 0.88 * rawThrottle * dt);
    }
  } else {
    const coastDamp = 1 - Math.exp(-3.1 * dt);
    car.speed += (0 - car.speed) * coastDamp;
    if (Math.abs(car.speed) < 0.05) car.speed = 0;
  }

  if (input.speedLimit !== undefined && car.speed > input.speedLimit && !car.boostActive) {
    car.speed += (input.speedLimit - car.speed) * (1 - Math.exp(-6 * dt));
  }

  // --- 3. Direction progressive & glisse latérale (drift) ---
  const absSpeed = Math.abs(car.speed);
  const speedRatio = Math.min(1, absSpeed / Math.max(6, input.maxSpeed));
  const minPivotFactor = absSpeed > 0.25 ? 0.38 : 0;
  const steerGain = minPivotFactor + (1 - minPivotFactor) * Math.min(1, absSpeed / 5.5);
  const highSpeedTrim = 1 - 0.16 * speedRatio;
  const steerSign = car.speed >= -0.15 ? 1 : -1;
  const yawRate = rawSteer * steerSign * input.turnSpeed * steerGain * highSpeedTrim;
  car.yaw += yawRate * dt;

  // Transfert latéral lors des virages appuyés
  const slipBuild = rawSteer * Math.abs(car.speed) * (input.handbrake ? 0.42 : 0.19) * steerSign;
  car.lateralSpeed += slipBuild * dt * 3.8;
  const lateralGrip = input.handbrake ? 3.2 : 9.2;
  car.lateralSpeed *= Math.exp(-lateralGrip * dt);
  const maxLat = Math.max(1.2, absSpeed * 0.36);
  car.lateralSpeed = Math.max(-maxLat, Math.min(maxLat, car.lateralSpeed));

  const isDrifting = Math.abs(car.lateralSpeed) > 1.45 && absSpeed > 6.5;

  // --- 4. Suspension visuelle (assiette & roulis) ---
  const accelInstant = (car.speed - prevSpeed) / dt;
  const targetPitch = Math.max(
    -0.085,
    Math.min(0.085, -accelInstant * 0.0028 + (car.boostActive ? -0.042 : 0)),
  );
  const targetRoll = Math.max(-0.11, Math.min(0.11, -rawSteer * speedRatio * (input.handbrake ? 0.11 : 0.075)));
  const suspDamp = 1 - Math.exp(-12 * dt);
  car.bodyPitch += (targetPitch - car.bodyPitch) * suspDamp;
  car.bodyRoll += (targetRoll - car.bodyRoll) * suspDamp;

  // --- 5. Vecteur de déplacement monde ---
  const fwdX = Math.sin(car.yaw);
  const fwdZ = Math.cos(car.yaw);
  const rightX = Math.cos(car.yaw);
  const rightZ = -Math.sin(car.yaw);

  const moveX = (fwdX * car.speed + rightX * car.lateralSpeed) * dt;
  const moveZ = (fwdZ * car.speed + rightZ * car.lateralSpeed) * dt;
  car.wheelPhase += (car.speed / 0.34) * dt;

  return {
    moveX,
    moveZ,
    speedDelta: car.speed - prevSpeed,
    isDrifting,
  };
}

// =====================================================================
//  PHYSIQUE AÉRONEFS : AVION & HÉLICOPTÈRE PILOTABLES
// =====================================================================

export type AircraftKind = 'plane' | 'helicopter';

export interface AircraftConfig {
  id: string;
  kind: AircraftKind;
  name: string;
  maxForwardSpeed: number;
  boostForwardSpeed: number;
  takeoffSpeed: number; // Vitesse de décollage pour l'avion (0 pour hélico VTOL)
  climbRate: number;
  descendRate: number;
  turnSpeed: number;
}

export const AIRCRAFT_CONFIGS: Record<AircraftKind, AircraftConfig> = {
  plane: {
    id: 'aircraft-plane',
    kind: 'plane',
    name: 'Avion Bonbon Express',
    maxForwardSpeed: 36.0,
    boostForwardSpeed: 52.0,
    takeoffSpeed: 14.5,
    climbRate: 16.0,
    descendRate: 12.0,
    turnSpeed: 1.55,
  },
  helicopter: {
    id: 'aircraft-helicopter',
    kind: 'helicopter',
    name: 'Hélico Guimauve VIP',
    maxForwardSpeed: 28.0,
    boostForwardSpeed: 40.0,
    takeoffSpeed: 0,
    climbRate: 11.5,
    descendRate: 10.5,
    turnSpeed: 2.3,
  },
};

export interface AircraftState {
  config: AircraftConfig;
  x: number;
  y: number;
  z: number;
  yaw: number;
  forwardSpeed: number;
  verticalSpeed: number;
  pitch: number;
  roll: number;
  rotorPhase: number;
  boostCharge: number;
  boostExhausted: boolean;
  boostActive: boolean;
  onGround: boolean;
}

export interface AircraftInput {
  throttle: number; // -1..1
  steer: number; // -1..1 (+ = gauche)
  vertical: number; // -1 (descendre) .. 0 .. +1 (monter)
  wantsBoost: boolean;
  groundY: number;
  dt: number;
}

export const AIRSPACE_BOUNDS = {
  minX: -345,
  maxX: 226,
  minZ: -210,
  maxZ: 218,
  maxY: 96,
};

export function createAircraftState(
  kind: AircraftKind,
  x: number,
  y: number,
  z: number,
  yaw: number,
  customConfig?: Partial<AircraftConfig>,
): AircraftState {
  const base = AIRCRAFT_CONFIGS[kind];
  return {
    config: {
      ...base,
      ...customConfig,
      kind,
    },
    x,
    y,
    z,
    yaw,
    forwardSpeed: 0,
    verticalSpeed: 0,
    pitch: 0,
    roll: 0,
    rotorPhase: 0,
    boostCharge: 100,
    boostExhausted: false,
    boostActive: false,
    onGround: true,
  };
}

/**
 * Simule un pas de physique pour Avion (décollage sur piste dès takeoffSpeed, plané, virages inclinés)
 * ou Hélicoptère (décollage vertical VTOL, vol stationnaire, tangage avant/arrière).
 */
export function stepAircraftPhysics(craft: AircraftState, input: AircraftInput): void {
  const dt = Math.min(Math.max(input.dt, 0.001), 0.1);
  const cfg = craft.config;
  const throttle = Math.max(-1, Math.min(1, input.throttle));
  const steer = Math.max(-1, Math.min(1, input.steer));
  const vertical = Math.max(-1, Math.min(1, input.vertical));

  // Boost / Postcombustion
  const canBoost = input.wantsBoost && !craft.boostExhausted && craft.boostCharge > 0.5;
  if (canBoost) {
    craft.boostActive = true;
    craft.boostCharge = Math.max(0, craft.boostCharge - 32 * dt);
    if (craft.boostCharge <= 0.2) {
      craft.boostExhausted = true;
      craft.boostActive = false;
    }
  } else {
    craft.boostActive = false;
    craft.boostCharge = Math.min(100, craft.boostCharge + 16 * dt);
    if (craft.boostExhausted && craft.boostCharge >= 18) {
      craft.boostExhausted = false;
    }
  }

  const maxHoriz = craft.boostActive ? cfg.boostForwardSpeed : cfg.maxForwardSpeed;

  if (cfg.kind === 'plane') {
    // --- AVION : poussée sur piste puis vol dynamique ---
    const targetSpeed = craft.boostActive
      ? maxHoriz
      : throttle > 0.05
        ? maxHoriz * throttle
        : throttle < -0.05
          ? craft.onGround
            ? -7.0 * Math.abs(throttle)
            : Math.max(12.5, craft.forwardSpeed - 12 * dt)
          : craft.onGround
            ? 0
            : Math.max(15.5, craft.forwardSpeed * 0.996);

    const accelLambda = throttle > 0.05 || craft.boostActive ? 1.9 : craft.onGround ? 2.4 : 0.7;
    craft.forwardSpeed += (targetSpeed - craft.forwardSpeed) * (1 - Math.exp(-accelLambda * dt));
    if (craft.onGround && Math.abs(throttle) <= 0.05 && Math.abs(craft.forwardSpeed) < 0.15) {
      craft.forwardSpeed = 0;
    }

    const canFly = craft.forwardSpeed >= cfg.takeoffSpeed;
    const turnAuthority = craft.onGround ? Math.min(1, Math.abs(craft.forwardSpeed) / 6.0) : 1.0;
    craft.yaw += steer * cfg.turnSpeed * turnAuthority * dt;

    let targetVy = 0;
    if (vertical > 0.05 && canFly) {
      targetVy = cfg.climbRate * vertical;
    } else if (vertical < -0.05 && !craft.onGround) {
      targetVy = cfg.descendRate * vertical;
    } else if (!craft.onGround) {
      // Portance automatique si vitesse >= takeoffSpeed, léger plané descendant en-dessous
      targetVy = canFly ? 0 : -4.8;
    }
    craft.verticalSpeed += (targetVy - craft.verticalSpeed) * (1 - Math.exp(-5.0 * dt));

    const targetPitch = !craft.onGround || canFly
      ? Math.max(-0.42, Math.min(0.42, craft.verticalSpeed * 0.032))
      : 0;
    const targetRoll = craft.onGround ? 0 : Math.max(-0.58, Math.min(0.58, -steer * 0.52));
    craft.pitch += (targetPitch - craft.pitch) * (1 - Math.exp(-6.5 * dt));
    craft.roll += (targetRoll - craft.roll) * (1 - Math.exp(-6.5 * dt));
  } else {
    // --- HÉLICOPTÈRE : VTOL, stationnaire stable & agilité ---
    const targetSpeed = craft.boostActive
      ? maxHoriz
      : Math.abs(throttle) > 0.05
        ? (throttle > 0 ? maxHoriz : maxHoriz * 0.55) * throttle
        : 0;
    craft.forwardSpeed += (targetSpeed - craft.forwardSpeed) * (1 - Math.exp(-2.8 * dt));
    if (Math.abs(throttle) <= 0.05 && Math.abs(craft.forwardSpeed) < 0.08) {
      craft.forwardSpeed = 0;
    }

    craft.yaw += steer * cfg.turnSpeed * dt;

    let targetVy = 0;
    if (vertical > 0.05) {
      targetVy = cfg.climbRate * vertical;
    } else if (vertical < -0.05 && !craft.onGround) {
      targetVy = cfg.descendRate * vertical;
    }
    craft.verticalSpeed += (targetVy - craft.verticalSpeed) * (1 - Math.exp(-6.0 * dt));

    // Cabrage avant quand l'hélico accélère vers l'avant
    const targetPitch = craft.onGround ? 0 : Math.max(-0.28, Math.min(0.28, (craft.forwardSpeed / maxHoriz) * 0.24));
    const targetRoll = craft.onGround ? 0 : Math.max(-0.34, Math.min(0.34, -steer * 0.28));
    craft.pitch += (targetPitch - craft.pitch) * (1 - Math.exp(-7.5 * dt));
    craft.roll += (targetRoll - craft.roll) * (1 - Math.exp(-7.5 * dt));
  }

  // Mouvement monde
  const fwdX = Math.sin(craft.yaw);
  const fwdZ = Math.cos(craft.yaw);
  craft.x = Math.max(AIRSPACE_BOUNDS.minX, Math.min(AIRSPACE_BOUNDS.maxX, craft.x + fwdX * craft.forwardSpeed * dt));
  craft.z = Math.max(AIRSPACE_BOUNDS.minZ, Math.min(AIRSPACE_BOUNDS.maxZ, craft.z + fwdZ * craft.forwardSpeed * dt));

  const nextY = craft.y + craft.verticalSpeed * dt;
  if (nextY <= input.groundY + 0.05 && craft.verticalSpeed <= 0.05) {
    craft.y = input.groundY;
    craft.verticalSpeed = 0;
    craft.onGround = true;
  } else {
    craft.y = Math.min(AIRSPACE_BOUNDS.maxY, Math.max(input.groundY, nextY));
    craft.onGround = craft.y <= input.groundY + 0.06 && vertical <= 0.05;
  }

  // Vitesse hélice/rotor proportionnelle au régime moteur
  const rpm =
    cfg.kind === 'helicopter'
      ? craft.onGround && Math.abs(vertical) < 0.05 && Math.abs(craft.forwardSpeed) < 0.5
        ? 4.0
        : 28.0
      : 6.0 + Math.abs(craft.forwardSpeed) * 0.9;
  craft.rotorPhase += rpm * dt;
}
