export interface TrainWaypoint {
  x: number;
  z: number;
}

export interface TrainStationConfig {
  id: string;
  name: string;
  shortName: string;
  description: string;
  x: number;
  z: number;
  /** Direction face au quai (radians Yaw Three.js) */
  facingYaw: number;
  /** Distance curviligne le long de la boucle où s'arrête la locomotive */
  trackDist: number;
  /** Point d'arrivée piéton sûr sur le quai */
  dropoffX: number;
  dropoffZ: number;
  interactRadius: number;
}

/**
 * Boucle fermée non-intersectante empruntant le centre des boulevards de Candy City :
 * 1) (-126, 16) -> (-66, 16)  : Blvd de l'Étoile Polaire (Est)
 * 2) (-66, 16)  -> (-66, 56)  : Rue Ouest (Sud)
 * 3) (-66, 56)  -> (66, 56)   : Boulevard du Casino (Est, devant Parvis & Garage)
 * 4) (66, 56)   -> (66, 100)  : Avenue Est (Sud, côté Aérodrome)
 * 5) (66, 100)  -> (-66, 100) : Avenue des Confiseries (Ouest, Place Royale)
 * 6) (-66, 100) -> (-66, 148) : Rue Ouest (Sud)
 * 7) (-66, 148) -> (-126, 148): Boulevard des Sapins (Ouest, devant Patinoire)
 * 8) (-126, 148)-> (-126, 16) : Rue Polaire (Nord, devant Accès Ski & Marché)
 */
export const TRAIN_WAYPOINTS: TrainWaypoint[] = [
  { x: -126, z: 16 },
  { x: -66, z: 16 },
  { x: -66, z: 56 },
  { x: 66, z: 56 },
  { x: 66, z: 100 },
  { x: -66, z: 100 },
  { x: -66, z: 148 },
  { x: -126, z: 148 },
];

interface TrackSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  dx: number;
  dz: number;
  len: number;
  startS: number;
  yaw: number;
}

const TRACK_SEGMENTS: TrackSegment[] = (() => {
  const segs: TrackSegment[] = [];
  let acc = 0;
  for (let i = 0; i < TRAIN_WAYPOINTS.length; i++) {
    const a = TRAIN_WAYPOINTS[i];
    const b = TRAIN_WAYPOINTS[(i + 1) % TRAIN_WAYPOINTS.length];
    const vx = b.x - a.x;
    const vz = b.z - a.z;
    const len = Math.hypot(vx, vz) || 1;
    segs.push({
      ax: a.x,
      az: a.z,
      bx: b.x,
      bz: b.z,
      dx: vx / len,
      dz: vz / len,
      len,
      startS: acc,
      yaw: Math.atan2(vx, vz),
    });
    acc += len;
  }
  return segs;
})();

export const TRAIN_LOOP_LENGTH: number = TRACK_SEGMENTS.reduce((sum, s) => sum + s.len, 0);

export interface TrackSample {
  x: number;
  z: number;
  yaw: number;
  tangentX: number;
  tangentZ: number;
}

export function wrapTrackDist(s: number): number {
  const m = s % TRAIN_LOOP_LENGTH;
  return m < 0 ? m + TRAIN_LOOP_LENGTH : m;
}

export function sampleTrainTrack(s: number): TrackSample {
  const d = wrapTrackDist(s);
  let seg = TRACK_SEGMENTS[0];
  for (let i = 0; i < TRACK_SEGMENTS.length; i++) {
    const candidate = TRACK_SEGMENTS[i];
    if (d >= candidate.startS && d <= candidate.startS + candidate.len) {
      seg = candidate;
      break;
    }
  }
  const local = d - seg.startS;
  const x = seg.ax + seg.dx * local;
  const z = seg.az + seg.dz * local;

  // Lissage doux de l'orientation à l'approche des virages (rayon ~2.6m)
  const cornerBlend = 2.6;
  let yaw = seg.yaw;
  const segIdx = TRACK_SEGMENTS.indexOf(seg);
  if (local < cornerBlend) {
    const prev = TRACK_SEGMENTS[(segIdx - 1 + TRACK_SEGMENTS.length) % TRACK_SEGMENTS.length];
    const t = 0.5 + (local / cornerBlend) * 0.5;
    yaw = lerpAngle(prev.yaw, seg.yaw, t);
  } else if (seg.len - local < cornerBlend) {
    const next = TRACK_SEGMENTS[(segIdx + 1) % TRACK_SEGMENTS.length];
    const t = ((seg.len - local) / cornerBlend) * 0.5;
    yaw = lerpAngle(next.yaw, seg.yaw, t);
  }

  return {
    x,
    z,
    yaw,
    tangentX: seg.dx,
    tangentZ: seg.dz,
  };
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/**
 * 5 gares réparties dans toute la ville (aucun chevauchement bâtiment/arbre/lampe).
 * Distances trackDist exactes sur les segments de la boucle :
 * - Seg 0 (startS=0)   : (-126,16)->(-66,16)   [x=-93  -> s=33]
 * - Seg 2 (startS=100) : (-66,56)->(66,56)     [x=-20  -> s=146]
 * - Seg 3 (startS=232) : (66,56)->(66,100)     [z=78   -> s=254]
 * - Seg 6 (startS=456) : (-66,148)->(-126,148) [x=-96  -> s=486]
 * - Seg 7 (startS=516) : (-126,148)->(-126,16) [z=100.5-> s=563.5]
 */
export const TRAIN_STATIONS: TrainStationConfig[] = [
  {
    id: 'station-casino',
    name: 'Gare du Casino · Parvis',
    shortName: 'Casino & Garage',
    description: 'Parvis du Grand Palais & Garage Candy Motors',
    x: -20.0,
    z: 49.4,
    facingYaw: 0,
    trackDist: 146,
    dropoffX: -20.0,
    dropoffZ: 51.6,
    interactRadius: 5.5,
  },
  {
    id: 'station-aerodrome',
    name: "Gare de l'Aérodrome · Est",
    shortName: 'Aérodrome',
    description: 'Quartier Est, Banque des Bonbons & Piste d’aviation',
    x: 72.4,
    z: 78.0,
    facingYaw: -Math.PI / 2,
    trackDist: 254,
    dropoffX: 69.8,
    dropoffZ: 78.0,
    interactRadius: 5.5,
  },
  {
    id: 'station-patinoire',
    name: 'Gare de la Patinoire · Sud',
    shortName: 'Patinoire',
    description: 'Grande Patinoire de Noël & Refuge du Sapin',
    x: -96.0,
    z: 155.4,
    facingYaw: Math.PI,
    trackDist: 486,
    dropoffX: -96.0,
    dropoffZ: 152.2,
    interactRadius: 5.5,
  },
  {
    id: 'station-ski',
    name: 'Gare Polaire · Station de Ski',
    shortName: 'Station de Ski',
    description: 'Accès direct au Mont Bonbon, Tremplins & Télésiège',
    x: -133.2,
    z: 100.5,
    facingYaw: Math.PI / 2,
    trackDist: 563.5,
    dropoffX: -129.6,
    dropoffZ: 100.5,
    interactRadius: 5.5,
  },
  {
    id: 'station-pere-noel',
    name: 'Gare du Père Noël · Nord-Ouest',
    shortName: 'Chalet Père Noël',
    description: 'Chalet du Père Noël, Atelier des Jouets & Musée',
    x: -93.0,
    z: 8.4,
    facingYaw: 0,
    trackDist: 33,
    dropoffX: -93.0,
    dropoffZ: 11.4,
    interactRadius: 5.5,
  },
];

export interface TrainCarriagePose {
  x: number;
  z: number;
  yaw: number;
}

export interface TrainState {
  progress: number;
  speed: number;
  cruiseSpeed: number;
  stopTimer: number;
  stoppedStationId: string | null;
  lastPassedStationId: string | null;
  wheelPhase: number;
  locomotive: TrainCarriagePose;
  wagons: [TrainCarriagePose, TrainCarriagePose];
}

export function createTrainState(initialProgress = 122): TrainState {
  const s = wrapTrackDist(initialProgress);
  return {
    progress: s,
    speed: 12.5,
    cruiseSpeed: 12.5,
    stopTimer: 0,
    stoppedStationId: null,
    lastPassedStationId: null,
    wheelPhase: 0,
    locomotive: sampleTrainTrack(s),
    wagons: [sampleTrainTrack(s - 7.8), sampleTrainTrack(s - 15.2)],
  };
}

export function stepTrain(state: TrainState, dt: number): void {
  const clampedDt = Math.min(Math.max(dt, 0.001), 0.1);

  if (state.stopTimer > 0) {
    state.stopTimer = Math.max(0, state.stopTimer - clampedDt);
    state.speed = 0;
    if (state.stopTimer === 0) {
      state.stoppedStationId = null;
    }
    return;
  }

  // Ralentissement progressif si proche d'une gare à venir
  let desiredSpeed = state.cruiseSpeed;
  for (let i = 0; i < TRAIN_STATIONS.length; i++) {
    const st = TRAIN_STATIONS[i];
    if (st.id === state.lastPassedStationId) continue;
    const ahead = wrapTrackDist(st.trackDist - state.progress);
    if (ahead < 12) {
      desiredSpeed = Math.max(3.8, (ahead / 12) * state.cruiseSpeed);
    }
  }

  state.speed += (desiredSpeed - state.speed) * Math.min(1, 5.5 * clampedDt);
  const prevS = state.progress;
  const stepDist = state.speed * clampedDt;
  state.progress = wrapTrackDist(state.progress + stepDist);
  state.wheelPhase += stepDist * 2.2;

  // Vérifie si la locomotive vient de franchir le point d'arrêt d'une gare
  for (let i = 0; i < TRAIN_STATIONS.length; i++) {
    const st = TRAIN_STATIONS[i];
    if (st.id === state.lastPassedStationId) continue;
    const prevToSt = wrapTrackDist(st.trackDist - prevS);
    if (prevToSt <= stepDist + 0.35 && prevToSt >= 0) {
      state.progress = st.trackDist;
      state.speed = 0;
      state.stopTimer = 3.0;
      state.stoppedStationId = st.id;
      state.lastPassedStationId = st.id;
      break;
    }
  }

  // Réarme lastPassedStationId dès qu'on s'en est éloigné d'au moins 14m
  if (state.lastPassedStationId && state.stopTimer === 0) {
    const lastSt = TRAIN_STATIONS.find((x) => x.id === state.lastPassedStationId);
    if (lastSt) {
      const distSince = wrapTrackDist(state.progress - lastSt.trackDist);
      if (distSince > 14 && distSince < TRAIN_LOOP_LENGTH - 14) {
        state.lastPassedStationId = null;
      }
    }
  }

  const loco = sampleTrainTrack(state.progress);
  const wag1 = sampleTrainTrack(state.progress - 7.8);
  const wag2 = sampleTrainTrack(state.progress - 15.2);
  state.locomotive = { x: loco.x, z: loco.z, yaw: loco.yaw };
  state.wagons = [
    { x: wag1.x, z: wag1.z, yaw: wag1.yaw },
    { x: wag2.x, z: wag2.z, yaw: wag2.yaw },
  ];
}

export function findNearestTrainStation(pos: { x: number; z: number }): { station: TrainStationConfig; distance: number } | null {
  let best: TrainStationConfig | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < TRAIN_STATIONS.length; i++) {
    const st = TRAIN_STATIONS[i];
    const d = Math.hypot(pos.x - st.x, pos.z - st.z);
    const dd = Math.hypot(pos.x - st.dropoffX, pos.z - st.dropoffZ);
    const minD = Math.min(d, dd);
    if (minD <= st.interactRadius && minD < bestDist) {
      bestDist = minD;
      best = st;
    }
  }
  return best ? { station: best, distance: bestDist } : null;
}

export function isPlayerNearMovingTrain(pos: { x: number; z: number }, state: TrainState, maxRadius = 7.2): boolean {
  const targets = [state.locomotive, state.wagons[0], state.wagons[1]];
  for (const t of targets) {
    if (Math.hypot(pos.x - t.x, pos.z - t.z) <= maxRadius) {
      return true;
    }
  }
  return false;
}

export function getTrainDeckPose(state: TrainState, wagonIndex: 0 | 1 = 0): { x: number; y: number; z: number; yaw: number } {
  const w = state.wagons[wagonIndex];
  return {
    x: w.x,
    y: 0.92,
    z: w.z,
    yaw: w.yaw,
  };
}

/**
 * Retourne 9 points répartis tout le long de la rame (du chasse-neige avant à l'arrière du 2e wagon)
 * pour garantir une détection d'obstacle continue sans angle mort entre les voitures et le train.
 */
export function sampleTrainEnvelope(state: TrainState): Array<{ x: number; z: number }> {
  const offsets = [2.8, 0.4, -2.0, -4.8, -7.6, -10.2, -12.6, -15.2, -17.6];
  return offsets.map((off) => {
    const pt = sampleTrainTrack(state.progress + off);
    return { x: pt.x, z: pt.z };
  });
}

/**
 * Indique si une coordonnée XZ se trouve sur ou juste à côté de la voie ferrée du Candy Express.
 */
export function isPointNearTrainTrack(x: number, z: number, margin = 2.0): boolean {
  for (let i = 0; i < TRACK_SEGMENTS.length; i++) {
    const seg = TRACK_SEGMENTS[i];
    const vx = seg.bx - seg.ax;
    const vz = seg.bz - seg.az;
    const lenSq = vx * vx + vz * vz;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((x - seg.ax) * vx + (z - seg.az) * vz) / lenSq)) : 0;
    const cx = seg.ax + vx * t;
    const cz = seg.az + vz * t;
    if (Math.hypot(x - cx, z - cz) <= margin) {
      return true;
    }
  }
  return false;
}

