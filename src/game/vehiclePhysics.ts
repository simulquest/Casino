export interface CarPhysicsState {
  x: number;
  y: number;
  z: number;
  vy: number;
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
  /** Assiette avant/arrière totale appliquée au châssis (rad, négatif = nez levé). */
  bodyPitch: number;
  /** Roulis / inclinaison latérale (rad) dans les virages. */
  bodyRoll: number;
  wheelPhase: number;
  /** Cinématique aérienne & figures moto */
  airborne: boolean;
  airTime: number;
  airPitch: number;
  airYawSpin: number;
  wheeliePitch: number;
  wheelieMode: 'none' | 'rear' | 'front';
  wheelieTimer: number;
  trickLabels: string[];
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
  isMoto?: boolean;
  groundY?: number;
  groundSlopePitch?: number; // radians (>0 = montée devant)
  wheelieInput?: -1 | 0 | 1; // +1 = roue arrière, -1 = roue avant (stoppie)
  jumpPressed?: boolean;
  flipInput?: number; // -1 = backflip, +1 = frontflip
  spinInput?: number; // -1..1 = 360° en vol
  dt: number;
}

export interface CarPhysicsStepResult {
  moveX: number;
  moveZ: number;
  speedDelta: number;
  isDrifting: boolean;
  stuntBonbons: number;
  stuntSummary: string | null;
  crashed: boolean;
  landedAir: boolean;
}

export function createCarPhysicsState(x: number, z: number, yaw: number, y = 0.02): CarPhysicsState {
  return {
    x,
    y,
    z,
    vy: 0,
    yaw,
    speed: 0,
    lateralSpeed: 0,
    boostCharge: 100,
    boostExhausted: false,
    boostActive: false,
    bodyPitch: 0,
    bodyRoll: 0,
    wheelPhase: 0,
    airborne: false,
    airTime: 0,
    airPitch: 0,
    airYawSpin: 0,
    wheeliePitch: 0,
    wheelieMode: 'none',
    wheelieTimer: 0,
    trickLabels: [],
  };
}

function wrapAngleRad(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * Cinématique retravaillée :
 * - Nitro Boost indépendant avec recharge fluide et coup de fouet (x1.45 vitesse max, x1.75 accélération).
 * - Adhérence latérale dynamique + glisse contrôlée (drift) en virage serré ou au frein à main.
 * - Sauts sur bosses & tremplins + figures moto (roue arrière, roue avant, backflip, frontflip, 360°).
 */
export function stepCarPhysics(car: CarPhysicsState, input: CarPhysicsInput): CarPhysicsStepResult {
  const dt = Math.min(Math.max(input.dt, 0.001), 0.1);
  const rawThrottle = Math.max(-1, Math.min(1, input.throttle));
  const rawSteer = Math.max(-1, Math.min(1, input.steer));
  const isMoto = Boolean(input.isMoto);
  const groundY = input.groundY ?? 0.02;
  const slopePitch = input.groundSlopePitch ?? 0;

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

  if (!car.airborne) {
    if (input.handbrake) {
      car.speed = car.speed + (0 - car.speed) * (1 - Math.exp(-8.2 * dt));
      if (Math.abs(car.speed) < 0.08) car.speed = 0;
    } else if (car.boostActive) {
      const driveThrust = Math.max(0.75, rawThrottle);
      car.speed = Math.min(effectiveTop, car.speed + input.accel * boostAccelMult * driveThrust * dt);
    } else if (rawThrottle > 0.05) {
      if (car.speed > effectiveTop) {
        car.speed = Math.max(effectiveTop, car.speed - input.accel * 0.55 * dt);
      } else {
        car.speed = Math.min(effectiveTop, car.speed + input.accel * rawThrottle * dt);
      }
    } else if (rawThrottle < -0.05) {
      if (car.speed > 1.0) {
        car.speed = Math.max(0, car.speed - input.accel * 2.25 * dt);
      } else {
        car.speed = Math.max(reverseTop, car.speed + input.accel * 0.88 * rawThrottle * dt);
      }
    } else {
      const coastDamp = 1 - Math.exp(-3.1 * dt);
      car.speed += (0 - car.speed) * coastDamp;
      if (Math.abs(car.speed) < 0.05) car.speed = 0;
    }
  } else {
    // En vol : léger frottement de l'air seulement
    car.speed *= Math.exp(-0.18 * dt);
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
  const airSteerMult = car.airborne ? 0.32 : 1.0;
  const yawRate = rawSteer * steerSign * input.turnSpeed * steerGain * highSpeedTrim * airSteerMult;
  car.yaw += yawRate * dt;

  if (!car.airborne) {
    const slipBuild = rawSteer * Math.abs(car.speed) * (input.handbrake ? 0.42 : isMoto ? 0.12 : 0.19) * steerSign;
    car.lateralSpeed += slipBuild * dt * 3.8;
    const lateralGrip = input.handbrake ? 3.2 : isMoto ? 11.0 : 9.2;
    car.lateralSpeed *= Math.exp(-lateralGrip * dt);
    const maxLat = Math.max(1.2, absSpeed * (isMoto ? 0.26 : 0.36));
    car.lateralSpeed = Math.max(-maxLat, Math.min(maxLat, car.lateralSpeed));
  } else {
    car.lateralSpeed *= Math.exp(-1.5 * dt);
  }

  const isDrifting = !car.airborne && Math.abs(car.lateralSpeed) > 1.45 && absSpeed > 6.5;

  // --- 4. Cinématique verticale (tremplins, bosses, sauts) & figures moto ---
  let stuntBonbons = 0;
  let stuntSummary: string | null = null;
  let crashed = false;
  let landedAir = false;
  const labels: string[] = [];

  const clampedSlope = Math.max(-0.55, Math.min(0.75, slopePitch));
  const terrainFollowVy = car.speed * Math.tan(clampedSlope);

  if (!car.airborne) {
    if (input.groundY !== undefined) {
      // Décollage au sommet d'un tremplin / d'une bosse rapide ou saut manuel moto
      const dropBelow = car.y - groundY;
      if (isMoto && input.jumpPressed) {
        car.airborne = true;
        car.airTime = 0;
        car.airPitch = car.wheeliePitch;
        car.airYawSpin = 0;
        car.vy = Math.max(2.2, terrainFollowVy * 0.85) + 7.4;
      } else if (dropBelow > 0.22 && (car.vy > 1.35 || absSpeed > 8.5)) {
        car.airborne = true;
        car.airTime = 0;
        car.airPitch = car.wheeliePitch;
        car.airYawSpin = 0;
        car.vy = Math.max(1.4, car.vy * 1.05);
      } else {
        car.y = groundY;
        car.vy = terrainFollowVy;
      }
    } else {
      car.y = groundY;
      car.vy = 0;
    }

    // Roue arrière / roue avant (stoppie) sur le sol à moto
    let targetWheeliePitch = 0;
    if (isMoto && !car.airborne) {
      const wIn = input.wheelieInput ?? 0;
      const canRear = wIn > 0 && car.speed >= 3.2;
      const canFront = wIn < 0 && Math.abs(car.speed) >= 2.8;

      if (canRear) {
        if (car.wheelieMode === 'front' && car.wheelieTimer >= 0.45) {
          const reward = Math.min(55, 10 + Math.floor(car.wheelieTimer * 12));
          stuntBonbons += reward;
          stuntSummary = `Roue Avant (+${reward} bonbons !)`;
          car.wheelieTimer = 0;
        }
        car.wheelieMode = 'rear';
        targetWheeliePitch = -0.48;
        car.wheelieTimer += dt;
        labels.push('Roue Arrière');
      } else if (canFront) {
        if (car.wheelieMode === 'rear' && car.wheelieTimer >= 0.45) {
          const reward = Math.min(55, 10 + Math.floor(car.wheelieTimer * 12));
          stuntBonbons += reward;
          stuntSummary = `Roue Arrière (+${reward} bonbons !)`;
          car.wheelieTimer = 0;
        }
        car.wheelieMode = 'front';
        targetWheeliePitch = 0.38;
        car.wheelieTimer += dt;
        labels.push('Roue Avant');
      } else {
        if (car.wheelieMode !== 'none' && car.wheelieTimer >= 0.45) {
          const reward = Math.min(55, 10 + Math.floor(car.wheelieTimer * 12));
          const title = car.wheelieMode === 'rear' ? 'Roue Arrière' : 'Roue Avant';
          stuntBonbons += reward;
          stuntSummary = `${title} (+${reward} bonbons !)`;
        }
        car.wheelieMode = 'none';
        car.wheelieTimer = 0;
      }
    } else if (!car.airborne) {
      car.wheelieMode = 'none';
      car.wheelieTimer = 0;
    }

    car.wheeliePitch += (targetWheeliePitch - car.wheeliePitch) * (1 - Math.exp(-11 * dt));
  } else {
    // Phase aérienne : gravité + flips + vrilles 360°
    car.airTime += dt;
    car.vy -= 21.5 * dt;
    car.y += car.vy * dt;

    if (isMoto) {
      const flipIn = Math.max(-1, Math.min(1, input.flipInput ?? 0));
      const spinIn = Math.max(-1, Math.min(1, input.spinInput ?? 0));
      // flipIn < 0 => Backflip (pitch négatif), flipIn > 0 => Frontflip (pitch positif)
      car.airPitch += flipIn * 5.6 * dt;
      car.airYawSpin += spinIn * 6.0 * dt;

      const absPitch = Math.abs(car.airPitch);
      const flipCount = Math.floor((absPitch + 1.45) / (Math.PI * 2));
      if (flipCount >= 1) {
        const prefix = flipCount >= 2 ? 'Double ' : '';
        labels.push(car.airPitch < 0 ? `${prefix}Backflip` : `${prefix}Frontflip`);
      }
      const spinCount = Math.floor((Math.abs(car.airYawSpin) + 1.45) / (Math.PI * 2));
      if (spinCount >= 1) {
        labels.push(spinCount >= 2 ? '720°' : '360°');
      }
      if (car.airTime >= 0.85) {
        labels.push('Gros Saut');
      }
    }

    if (car.y <= groundY) {
      car.y = groundY;
      car.vy = 0;
      car.airborne = false;
      landedAir = true;

      if (isMoto) {
        const errPitch = Math.abs(wrapAngleRad(car.airPitch));
        if (errPitch > 1.32 && car.airTime > 0.35) {
          crashed = true;
          car.speed *= 0.42;
          car.lateralSpeed = 0;
          car.wheelieMode = 'none';
          car.wheelieTimer = 0;
          car.wheeliePitch = 0;
          stuntSummary = 'Chute ! Atterrissage raté';
        } else {
          const flipCount = Math.floor((Math.abs(car.airPitch) + 1.45) / (Math.PI * 2));
          const spinCount = Math.floor((Math.abs(car.airYawSpin) + 1.45) / (Math.PI * 2));
          const bigAirBonus = car.airTime >= 0.85 ? 20 : 0;
          const wheelieHoldBonus =
            car.wheelieMode !== 'none' && car.wheelieTimer >= 0.35
              ? Math.min(35, 8 + Math.floor(car.wheelieTimer * 10))
              : 0;
          const total = flipCount * 35 + spinCount * 25 + bigAirBonus + wheelieHoldBonus;
          if (total > 0) {
            const parts: string[] = [];
            if (flipCount >= 1) {
              const pfx = flipCount >= 2 ? 'Double ' : '';
              parts.push(car.airPitch < 0 ? `${pfx}Backflip` : `${pfx}Frontflip`);
            }
            if (spinCount >= 1) parts.push(spinCount >= 2 ? '720°' : '360°');
            if (bigAirBonus > 0) parts.push('Gros Saut');
            if (wheelieHoldBonus > 0) parts.push('Envol en Roue');
            stuntBonbons += total;
            stuntSummary = `${parts.join(' + ')} (+${total} bonbons !)`;
          }
          car.wheelieMode = 'none';
          car.wheelieTimer = 0;
          car.wheeliePitch = 0;
        }
      }

      car.airPitch = 0;
      car.airYawSpin = 0;
      car.airTime = 0;
    }
  }

  car.trickLabels = labels;

  // --- 5. Suspension visuelle (assiette & roulis) ---
  const accelInstant = (car.speed - prevSpeed) / dt;
  const suspPitch = Math.max(
    -0.085,
    Math.min(0.085, -accelInstant * 0.0028 + (car.boostActive ? -0.042 : 0)),
  );
  const terrainVisualPitch = car.airborne ? 0 : -clampedSlope * 0.85;
  const targetPitch = car.airborne
    ? car.airPitch
    : suspPitch + car.wheeliePitch + terrainVisualPitch;
  const maxRoll = isMoto ? 0.32 : 0.11;
  const targetRoll = car.airborne
    ? -rawSteer * 0.22
    : Math.max(-maxRoll, Math.min(maxRoll, -rawSteer * speedRatio * (isMoto ? 0.3 : input.handbrake ? 0.11 : 0.075)));
  const suspDamp = 1 - Math.exp(-12 * dt);
  if (car.airborne) {
    car.bodyPitch = car.airPitch;
  } else {
    car.bodyPitch += (targetPitch - car.bodyPitch) * suspDamp;
  }
  car.bodyRoll += (targetRoll - car.bodyRoll) * suspDamp;

  // --- 6. Vecteur de déplacement monde ---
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
    stuntBonbons,
    stuntSummary,
    crashed,
    landedAir,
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
