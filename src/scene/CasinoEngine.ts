import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import {
  ALL_STATIC_OBSTACLES,
  ALL_WALKABLE_ZONES,
  CAMERA_BLOCKERS,
  findNearestBooth,
  findNearestHiddenChest,
  getRoomLabelAt,
  isNearGarage,
  resolveCircleObstacles,
} from '../game/collision';
import {
  CameraRigState,
  createCameraRigState,
  stepSpringArmCamera,
} from '../game/cameraSystem';
import {
  BOOTHS,
  BoothConfig,
  GameScreenState,
  HIDDEN_CHESTS,
  HiddenChestConfig,
  MiniGameId,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
  WALKABLE_ZONES,
} from '../game/config';
import { CITY_DRIVABLE_ZONES, GARAGE_BOUNDS, isOutdoorCityCoord } from '../game/cityLayout';
import { GarageCarConfig } from '../game/garage';
import { MinimapSnapshot } from '../game/minimap';
import { NpcAgentState } from '../game/npcLogic';
import { WorldPickupConfig, findNearestNpc } from '../game/pickups';
import {
  DRIVE_ZONES,
  computeTrackSplineProgress,
  isInCircuitRegion,
  isOnRaceTrack,
  GATE_RADIUS,
  GATE_TRACK_IDX,
  RACE_LOANER,
  RACE_LOANER_BOARD_RADIUS,
  RACE_RACERS,
  RACE_REWARDS,
  RACE_START_SPOT,
  RACE_TOTAL_LAPS,
  TRACK_LOOP_LENGTH,
  TRACK_POINTS,
  RaceRacerConfig,
} from '../game/raceLayout';
import { getGroundYAt } from '../game/worldGround';
import { ShopConfig, ShopEffect, findNearestShop } from '../game/shop';
import {
  AIRCRAFT_BOARD_RADIUS,
  AIRPORT_SPAWN,
  HELI_SPAWN,
  PLANE_SPAWN,
  isInAirportRegion,
} from '../game/airportLayout';
import { AiAircraftState, createInitialAiAircrafts, stepAiAircraft } from '../game/aiFlight';
import {
  AircraftKind,
  AircraftState,
  CarPhysicsState,
  createAircraftState,
  createCarPhysicsState,
  stepAircraftPhysics,
  stepCarPhysics,
} from '../game/vehiclePhysics';
import {
  AiSkierState,
  SKI_BASE_SPAWN,
  SKI_LIFT_BOTTOM,
  SKI_LIFT_TOP,
  SKI_OLYMPIC_GATE_IDS,
  SKI_RACE_CHECKPOINTS,
  SKI_RACE_FINISH_Z,
  SKI_RACE_REWARDS,
  SKI_SUMMIT_SPAWN,
  SkiState,
  computeSkiRaceProgress,
  createAiSkierStates,
  createSkiState,
  getSkiGroundY,
  isInSkiRegion,
  isNearSkiRaceStart,
  isOnIceRink,
  isOnSkiRun,
  stepAiSkierState,
  stepIceSkatingVelocity,
  stepSkiPhysics,
} from '../game/skiPhysics';
import {
  MOTO_PARK_LOANER,
  MOTO_PARK_RINGS,
  MOTO_PARK_SPAWN,
  getMotoParkSlopePitch,
  isInMotoParkRegion,
} from '../game/motoPark';
import {
  TRAIN_STATIONS,
  TrainState,
  createTrainState,
  findNearestTrainStation,
  getTrainDeckPose,
  isPlayerNearMovingTrain,
  sampleTrainEnvelope,
  stepTrain,
} from '../game/trainSystem';
import { AmbientParticleSystem } from './ambientParticles';
import { AircraftMeshHandle, AirportWorldSystem, buildAirportWorld } from './airportWorld';
import { buildCasinoBooths, updateBoothAnimations } from './booths';
import { buildCandyPickupSystem } from './candyPickups';
import { buildCasinoRoom } from './casinoRoom';
import { CarModelHandle, buildCityActors, buildStandaloneCarMesh } from './cityActors';
import { buildCityWorld } from './cityWorld';
import { CandyConfettiPool } from './confettiPool';
import { buildHiddenChestSystem } from './hiddenChests';
import { buildMezzanineWorld } from './mezzanine';
import { MotoParkWorldResult, buildMotoParkWorld } from './motoParkWorld';
import { buildNpcSystem } from './npcSystem';
import { buildPlayerModel } from './playerModel';
import { buildRaceWorld } from './raceWorld';
import { SkiWorldSystem, buildSkiWorld } from './skiWorld';
import { createCasinoTextures } from './textures';
import { TrainWorldSystem, buildTrainWorld } from './trainWorld';

export interface JoystickInput {
  x: number; // -1..1
  y: number; // -1..1
}

export interface MovementHudState {
  stamina: number; // 0..100
  dashCooldownRatio: number; // 0 = ready, 1 = just dashed
  isSprinting: boolean;
}

export interface DrivingHudState {
  isDriving: boolean;
  isMoto: boolean;
  nearParkedCar: boolean;
  nearMotoLoaner: boolean;
  activeCarName: string | null;
  speedKmh: number;
  boostCharge: number;
  boostActive: boolean;
  isDrifting: boolean;
  airborne: boolean;
  activeTricks: string[];
  lastStuntText: string | null;
}

export interface FlyingHudState {
  isFlying: boolean;
  nearAircraftKind: AircraftKind | null;
  nearAircraftName: string | null;
  activeAircraftKind: AircraftKind | null;
  activeAircraftName: string | null;
  altitudeM: number;
  speedKmh: number;
  boostCharge: number;
  boostActive: boolean;
  canLandExit: boolean;
}

export interface RaceHudState {
  status: 'idle' | 'countdown' | 'racing' | 'finished';
  countdown: number;
  lap: number;
  totalLaps: number;
  nextGate: number;
  totalGates: number;
  position: number;
  racerCount: number;
  timeSec: number;
  placement: number | null;
  reward: number;
  standings: Array<{ name: string; isPlayer: boolean; place: number }>;
}

export interface CircuitNearState {
  nearRaceStart: boolean;
  nearLoaner: boolean;
  isDriving: boolean;
}

export interface TrainHudState {
  isRiding: boolean;
  nearTrain: boolean;
  nearStationId: string | null;
  nearStationName: string | null;
  stoppedStationName: string | null;
}

export interface SkiHudState {
  active: boolean;
  airborne: boolean;
  speedKmh: number;
  altitudeM: number;
  activeTricks: string[];
  nearChairlift: boolean;
  nearRaceStart: boolean;
  gatesPassed: number;
  totalGates: number;
  lastResultText: string | null;
}

export interface SkiRaceHudState {
  status: 'idle' | 'countdown' | 'racing' | 'finished';
  countdown: number;
  checkpoint: number;
  totalCheckpoints: number;
  gatesPassed: number;
  totalGates: number;
  position: number;
  racerCount: number;
  timeSec: number;
  placement: number | null;
  reward: number;
  standings: Array<{ name: string; isPlayer: boolean; place: number }>;
}

export interface EngineCallbacks {
  initialOpenedChests?: string[];
  onNearestBoothChange: (booth: BoothConfig | null) => void;
  onInteractRequest: (booth: BoothConfig) => void;
  onNearestChestChange?: (chest: HiddenChestConfig | null) => void;
  onOpenChestRequest?: (chest: HiddenChestConfig) => void;
  onNearestNpcChange?: (npc: NpcAgentState | null) => void;
  onTalkNpcRequest?: (npc: NpcAgentState) => void;
  onNearGarageChange?: (near: boolean) => void;
  onOpenGarageRequest?: () => void;
  onDrivingStateChange?: (state: DrivingHudState) => void;
  onFlyingStateChange?: (state: FlyingHudState) => void;
  onTrainStateChange?: (state: TrainHudState) => void;
  onOpenTrainModalRequest?: (stationId: string | null) => void;
  onSkiStateChange?: (state: SkiHudState) => void;
  onSkiBonus?: (bonbons: number, summary: string) => void;
  onSkiRaceStateChange?: (state: SkiRaceHudState) => void;
  onSkiRaceFinished?: (placement: number, reward: number) => void;
  onPickupCollected?: (pickup: WorldPickupConfig) => void;
  onMovementHudUpdate?: (state: MovementHudState) => void;
  onRoomChange?: (roomLabel: string) => void;
  onMinimapUpdate?: (snapshot: MinimapSnapshot) => void;
  onRaceStateChange?: (state: RaceHudState) => void;
  onRaceFinished?: (placement: number, reward: number) => void;
  onCircuitNearChange?: (state: CircuitNearState) => void;
  onNearShopChange?: (shop: ShopConfig | null) => void;
  onOpenShopRequest?: (shop: ShopConfig) => void;
  onMotoBonus?: (bonbons: number, summary: string) => void;
}

const _moveDir = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTargetDesired = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3();
const _indoorSkyColor = new THREE.Color(0x16050b);
const _outdoorSkyColor = new THREE.Color(0x1b2d4d);
const _indoorHemiSky = new THREE.Color(0xdbeafe);
const _outdoorHemiSky = new THREE.Color(0xe0f2fe);
const _indoorHemiGround = new THREE.Color(0x3b0a18);
const _outdoorHemiGround = new THREE.Color(0x64748b);

function isSoftwareRendererContext(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createSafeRenderer(): THREE.WebGLRenderer {
  try {
    return new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
  }
}

export class CasinoEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly envRT: THREE.WebGLRenderTarget | null;
  private readonly textures: ReturnType<typeof createCasinoTextures>;
  private readonly room: ReturnType<typeof buildCasinoRoom>;
  private readonly cityWorld: ReturnType<typeof buildCityWorld>;
  private readonly cityActors: ReturnType<typeof buildCityActors>;
  private readonly mezzWorld: ReturnType<typeof buildMezzanineWorld>;
  private readonly raceWorld: ReturnType<typeof buildRaceWorld>;
  private readonly airportWorld: AirportWorldSystem;
  private readonly trainWorld: TrainWorldSystem;
  private readonly skiWorld: SkiWorldSystem;
  private readonly motoParkWorld: MotoParkWorldResult;
  private readonly boothsResult: ReturnType<typeof buildCasinoBooths>;
  private readonly hiddenChests: ReturnType<typeof buildHiddenChestSystem>;
  private readonly candyPickups: ReturnType<typeof buildCandyPickupSystem>;
  private readonly npcs: ReturnType<typeof buildNpcSystem>;
  private readonly player: ReturnType<typeof buildPlayerModel>;
  private readonly confetti: CandyConfettiPool;
  private readonly particles: AmbientParticleSystem;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly sceneFog: THREE.FogExp2;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private readonly lastNpcMurmurTimes = new Map<string, number>();

  private screenState: GameScreenState = 'title';
  private movementBlocked = false;

  private playerPos = { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z };
  private playerYaw = PLAYER_SPAWN.rotationY;
  private currentSpeed = 0;

  private stamina = 100;
  private sprintExhausted = false;
  private sprintJoystick = false;
  private boostTouchHeld = false;
  private flightVerticalTouch = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDirX = 0;
  private dashDirZ = -1;
  private baseFov = 48;

  private cameraYaw = 0;
  private cameraPitch = 0.72;
  private cameraDistance = 9.4;
  private camRig: CameraRigState = createCameraRigState(PLAYER_SPAWN.x, 0, PLAYER_SPAWN.z);
  private isDraggingCamera = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;

  private keysHeld = new Set<string>();
  private moveJoystick: JoystickInput = { x: 0, y: 0 };
  private camJoystick: JoystickInput = { x: 0, y: 0 };

  private openedChestIds: Set<string>;
  private lastNearestId: MiniGameId | null = null;
  private lastNearestDist = Infinity;
  private lastNearestChestId: string | null = null;
  private lastNearestChestDist = Infinity;
  private lastNearestNpcId: string | null = null;
  private lastNearestNpcDist = Infinity;
  private lastNearGarage = false;
  private talkingNpcId: string | null = null;
  private playerCar: {
    config: GarageCarConfig;
    handle: CarModelHandle;
    physics: CarPhysicsState;
    isDrifting: boolean;
  } | null = null;
  private isDrivingCar = false;
  private loanerBoarded = false;
  private motoLoanerBoarded = false;
  private drivePedalThrottle = 0;
  private driveSteerButton = 0;
  private motoWheelieTouch: -1 | 0 | 1 = 0;
  private motoFlipTouch = 0;
  private motoSpinTouch = 0;
  private motoJumpJustPressed = false;
  private motoLastStuntText: string | null = null;
  private motoLastStuntTimer = 0;
  private readonly hitRingIdsInJump = new Set<string>();
  private planeState: AircraftState = createAircraftState(
    'plane',
    PLANE_SPAWN.x,
    getGroundYAt(PLANE_SPAWN.x, PLANE_SPAWN.z),
    PLANE_SPAWN.z,
    PLANE_SPAWN.yaw,
  );
  private heliState: AircraftState = createAircraftState(
    'helicopter',
    HELI_SPAWN.x,
    getGroundYAt(HELI_SPAWN.x, HELI_SPAWN.z),
    HELI_SPAWN.z,
    HELI_SPAWN.yaw,
  );
  private activeAircraft: AircraftKind | null = null;
  private aiAircrafts: [AiAircraftState, AiAircraftState] = createInitialAiAircrafts();
  private lastFlyingSig = '';
  private trainState: TrainState = createTrainState();
  private isRidingTrain = false;
  private lastTrainSig = '';
  private iceVel = { vx: 0, vz: 0 };
  private wasOnIce = false;
  private skiState: SkiState = createSkiState();
  private skiJumpJustPressed = false;
  private skiTouchGrab = false;
  private skiTouchFlip = 0;
  private skiTouchSpin = 0;
  private skiLastResultText: string | null = null;
  private skiLastResultTimer = 0;
  private lastSkiSig = '';
  private skiRaceStatus: 'idle' | 'countdown' | 'racing' | 'finished' = 'idle';
  private skiRaceCountdown = 0;
  private skiRaceTime = 0;
  private skiRaceCpIdx = 0;
  private skiRacePosition = 4;
  private skiRacePlacement: number | null = null;
  private skiRaceFinishTimer = 0;
  private skiRaceHudEmitTimer = 0;
  private skiRaceStandings: Array<{ name: string; isPlayer: boolean; place: number }> = [];
  private skiAiRacers: AiSkierState[] = createAiSkierStates('ambient');
  private buffs = {
    sprintDrainUntil: -1,
    sprintDrainMult: 1,
    dashCdUntil: -1,
    dashCdMult: 1,
    speedUntil: -1,
    speedMult: 1,
  };
  private lastNearShop: ShopConfig | null = null;
  private lastNearShopSig = '';
  private lastDrivingSig = '';
  private raceStatus: 'idle' | 'countdown' | 'racing' | 'finished' = 'idle';
  private raceCountdown = 0;
  private raceTime = 0;
  private raceLap = 1;
  private raceGateIdx = 1; // prochaine porte à franchir (cycle 1..7 puis 0)
  private racePosition = 4;
  private racePlacement: number | null = null;
  private raceFinishTimer = 0;
  private raceAICars: Array<{
    config: RaceRacerConfig;
    handle: CarModelHandle;
    trackIdx: number;
    progressDist: number;
    speed: number;
  }> = [];
  private lastCircuitSig = '';
  private lastRoomLabel = '';
  private wasOutdoors = false;
  private minimapTimer = 0;
  private hudSyncTimer = 0;
  private lastTimestamp = 0;
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.openedChestIds = new Set(callbacks.initialOpenedChests ?? []);
    this.renderer = createSafeRenderer();
    this.isSoftwareGl = isSoftwareRendererContext(this.renderer.getContext());
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 0.75 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    const aspect = width / height;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x16050b);
    this.sceneFog = new THREE.FogExp2(0x16050b, 0.011);
    this.scene.fog = this.sceneFog;

    this.baseFov = aspect < 0.85 ? 58 : 48;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.2, 760);

    let envRT: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = envRT.texture;
      pmrem.dispose();
    } catch {
      envRT = null;
    }
    this.envRT = envRT;

    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b0a18, this.isSoftwareGl ? 1.2 : 1.0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe0a3, 1.5);
    this.keyLight.position.set(12, 20, 10);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 75;
    const d = 26;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const chandelierSpots = [
      { x: 0, z: 0 },
      { x: -32, z: 0 },
      { x: 32, z: 0 },
      { x: 0, z: -38 },
      { x: 0, z: 29 },
    ];
    for (const spot of chandelierSpots) {
      const pLight = new THREE.PointLight(0xffbe6b, 28, 44, 1.3);
      pLight.position.set(spot.x, 5.4, spot.z);
      this.scene.add(pLight);
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createCasinoTextures(maxAniso);

    this.room = buildCasinoRoom(this.textures);
    this.scene.add(this.room.group);

    this.cityWorld = buildCityWorld();
    this.scene.add(this.cityWorld.group);

    this.cityActors = buildCityActors();
    this.scene.add(this.cityActors.group);

    this.mezzWorld = buildMezzanineWorld();
    this.scene.add(this.mezzWorld.group);

    this.raceWorld = buildRaceWorld();
    this.scene.add(this.raceWorld.group);
    this.spawnAmbientDemoRacers();

    this.airportWorld = buildAirportWorld();
    this.scene.add(this.airportWorld.group);
    this.syncAircraftVisuals();

    this.trainWorld = buildTrainWorld();
    this.scene.add(this.trainWorld.group);
    this.trainWorld.sync(this.trainState, 0, 0);

    this.skiWorld = buildSkiWorld();
    this.scene.add(this.skiWorld.group);

    this.motoParkWorld = buildMotoParkWorld();
    this.scene.add(this.motoParkWorld.group);

    this.boothsResult = buildCasinoBooths();
    this.scene.add(this.boothsResult.group);

    this.hiddenChests = buildHiddenChestSystem(this.openedChestIds);
    this.scene.add(this.hiddenChests.group);

    this.candyPickups = buildCandyPickupSystem();
    this.scene.add(this.candyPickups.group);

    this.npcs = buildNpcSystem();
    this.scene.add(this.npcs.group);

    this.player = buildPlayerModel();
    this.player.root.position.set(this.playerPos.x, getGroundYAt(this.playerPos.x, this.playerPos.z), this.playerPos.z);
    this.player.root.rotation.y = this.playerYaw;
    this.scene.add(this.player.root);

    this.confetti = new CandyConfettiPool();
    this.scene.add(this.confetti.mesh);

    this.particles = new AmbientParticleSystem();
    this.scene.add(this.particles.group);

    this.lastRoomLabel = getRoomLabelAt(this.playerPos);
    this.callbacks.onRoomChange?.(this.lastRoomLabel);
    this.emitMinimapSnapshot();

    this.camera.position.set(0, 5.4, 6.8);
    _camLookCurrent.set(0, 1.35, -1.2);
    this.camera.lookAt(_camLookCurrent);

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Defer compilation to first render pass if precompile fails
      }
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  public setScreenState(state: GameScreenState): void {
    const prev = this.screenState;
    this.screenState = state;
    if (state !== 'playing') {
      this.clearInputs();
      soundEngine.silenceLoops();
    } else if (prev === 'title') {
      this.snapCameraRig(this.playerPos.x, this.playerPos.z);
    }
  }

  public setMovementBlocked(blocked: boolean): void {
    this.movementBlocked = blocked;
    if (blocked) {
      this.clearInputs();
    }
  }

  public setMoveJoystick(input: JoystickInput): void {
    this.moveJoystick.x = input.x;
    this.moveJoystick.y = input.y;
  }

  public setCameraJoystick(input: JoystickInput): void {
    this.camJoystick.x = input.x;
    this.camJoystick.y = input.y;
  }

  public setSprintHeld(held: boolean): void {
    this.sprintJoystick = held;
  }

  public setBoostHeld(held: boolean): void {
    this.boostTouchHeld = held;
  }

  public setFlightVertical(val: number): void {
    this.flightVerticalTouch = Math.max(-1, Math.min(1, val));
  }

  public setOutfitColors(suitHex: number, accentHex: number, hatHex: number): void {
    this.player.setOutfit(suitHex, accentHex, hatHex);
  }

  public setTalkingNpcId(npcId: string | null): void {
    this.talkingNpcId = npcId;
  }

  public triggerDash(): void {
    if (
      this.screenState !== 'playing' ||
      this.movementBlocked ||
      this.isDrivingCar ||
      this.activeAircraft ||
      this.isRidingTrain ||
      this.skiState.active
    ) {
      return;
    }
    if (this.dashCooldown > 0 || this.dashTimer > 0) return;

    const kb = this.getKeyboardMoveAxis();
    const inputX = kb.x + this.moveJoystick.x;
    const inputY = kb.y + this.moveJoystick.y;
    if (Math.hypot(inputX, inputY) > 0.1) {
      const cosY = Math.cos(this.cameraYaw);
      const sinY = Math.sin(this.cameraYaw);
      const wx = inputX * cosY + inputY * sinY;
      const wz = -inputX * sinY + inputY * cosY;
      const len = Math.hypot(wx, wz) || 1;
      this.dashDirX = wx / len;
      this.dashDirZ = wz / len;
    } else {
      this.dashDirX = Math.sin(this.playerYaw);
      this.dashDirZ = Math.cos(this.playerYaw);
    }

    this.dashTimer = 0.23;
    const cdMult = this.buffs.dashCdUntil > this.elapsed ? this.buffs.dashCdMult : 1;
    this.dashCooldown = 1.35 * cdMult;
    soundEngine.playDash();
    this.confetti.burst(this.playerPos.x, 0.9, this.playerPos.z, 12);
  }

  public setSkiTouchControls(opts: { grab?: boolean; flip?: number; spin?: number; jump?: boolean }): void {
    if (opts.grab !== undefined) this.skiTouchGrab = opts.grab;
    if (opts.flip !== undefined) this.skiTouchFlip = opts.flip;
    if (opts.spin !== undefined) this.skiTouchSpin = opts.spin;
    if (opts.jump && this.skiState.active && !this.skiState.airborne) {
      this.skiJumpJustPressed = true;
    }
  }

  public setDriveTouchControls(opts: { throttle?: number; steer?: number }): void {
    if (opts.throttle !== undefined) this.drivePedalThrottle = Math.max(-1, Math.min(1, opts.throttle));
    if (opts.steer !== undefined) this.driveSteerButton = Math.max(-1, Math.min(1, opts.steer));
  }

  public setMotoStuntControls(opts: { wheelie?: -1 | 0 | 1; flip?: number; spin?: number; jump?: boolean }): void {
    if (opts.wheelie !== undefined) this.motoWheelieTouch = opts.wheelie;
    if (opts.flip !== undefined) this.motoFlipTouch = Math.max(-1, Math.min(1, opts.flip));
    if (opts.spin !== undefined) this.motoSpinTouch = Math.max(-1, Math.min(1, opts.spin));
    if (opts.jump && this.isDrivingCar && this.playerCar?.config.style === 'moto' && !this.playerCar.physics.airborne) {
      this.motoJumpJustPressed = true;
    }
  }

  public spawnAndBoardCar(car: GarageCarConfig): void {
    if (this.activeAircraft) {
      this.exitAircraft(true);
    }
    if (this.playerCar) {
      this.scene.remove(this.playerCar.handle.root);
      this.playerCar.handle.dispose();
      this.playerCar = null;
    }
    if (this.loanerBoarded) {
      // La monoplace prêtée réapparaît à son emplacement d'origine
      this.loanerBoarded = false;
      this.raceWorld.loanerCar.root.visible = true;
    }
    if (this.motoLoanerBoarded) {
      this.motoLoanerBoarded = false;
      this.motoParkWorld.loanerMoto.root.visible = true;
    }
    const handle = buildStandaloneCarMesh(car.style, car.colorHex);
    const sx = GARAGE_BOUNDS.spawnX;
    const sz = GARAGE_BOUNDS.spawnZ;
    const startYaw = -Math.PI / 2; // Facing West along Boulevard du Casino toward Candy Casino & Fountain
    handle.root.position.set(sx, getGroundYAt(sx, sz), sz);
    handle.root.rotation.y = startYaw;
    this.scene.add(handle.root);

    this.playerCar = {
      config: car,
      handle,
      physics: createCarPhysicsState(sx, sz, startYaw),
      isDrifting: false,
    };
    this.isDrivingCar = true;
    this.player.root.visible = false;
    this.playerPos.x = sx;
    this.playerPos.z = sz;
    this.playerYaw = startYaw;
    this.cameraYaw = Math.PI / 2; // Chase camera behind the car looking West
    this.cameraPitch = 0.34;
    this.cameraDistance = 12.0;
    this.snapCameraRig(sx, sz);

    if (this.lastNearGarage) {
      this.lastNearGarage = false;
      this.callbacks.onNearGarageChange?.(false);
    }
    this.confetti.burst(sx, 1.3, sz, 24);
    soundEngine.playTeleport();
    this.syncDrivingHud(true);
    this.emitMinimapSnapshot();
  }

  /** Monte dans la monoplace prêtée au pied du circuit. */
  public boardRaceLoaner(): void {
    if (this.screenState !== 'playing' || this.movementBlocked) return;
    if (this.loanerBoarded || this.isDrivingCar || this.activeAircraft || !this.isNearLoaner()) return;

    if (this.playerCar) {
      this.scene.remove(this.playerCar.handle.root);
      this.playerCar.handle.dispose();
      this.playerCar = null;
    }

    if (this.motoLoanerBoarded) {
      this.motoLoanerBoarded = false;
      this.motoParkWorld.loanerMoto.root.visible = true;
    }

    const handle = buildStandaloneCarMesh(RACE_LOANER.config.style, RACE_LOANER.config.colorHex);
    const sx = RACE_LOANER.spot.x;
    const sz = RACE_LOANER.spot.z;
    const startYaw = RACE_LOANER.spot.yaw;
    handle.root.position.set(sx, getGroundYAt(sx, sz), sz);
    handle.root.rotation.y = startYaw;
    handle.root.scale.setScalar(1.04);
    this.scene.add(handle.root);

    this.raceWorld.loanerCar.root.visible = false;
    this.loanerBoarded = true;
    this.playerCar = {
      config: RACE_LOANER.config,
      handle,
      physics: createCarPhysicsState(sx, sz, startYaw),
      isDrifting: false,
    };
    this.isDrivingCar = true;
    this.player.root.visible = false;
    this.playerPos.x = sx;
    this.playerPos.z = sz;
    this.playerYaw = startYaw;
    this.cameraYaw = Math.PI; // Caméra derrière la voiture, regard vers le sud
    this.cameraPitch = 0.34;
    this.cameraDistance = 12.0;
    this.snapCameraRig(sx, sz);

    this.confetti.burst(sx, 1.3, sz, 20);
    soundEngine.playTeleport();
    this.syncDrivingHud(true);
    this.emitCircuitNear(true);
    this.emitMinimapSnapshot();
  }

  /** Monte sur la Moto Cross Bonbon prêtée à l'entrée du Terrain de Ride Moto. */
  public boardMotoLoaner(): void {
    if (this.screenState !== 'playing' || this.movementBlocked) return;
    if (this.activeAircraft) {
      this.exitAircraft(true);
    }
    if (this.isDrivingCar) {
      this.toggleBoardOrExitCar(true);
    }
    if (this.playerCar) {
      this.scene.remove(this.playerCar.handle.root);
      this.playerCar.handle.dispose();
      this.playerCar = null;
    }
    if (this.loanerBoarded) {
      this.loanerBoarded = false;
      this.raceWorld.loanerCar.root.visible = true;
    }

    const handle = buildStandaloneCarMesh(MOTO_PARK_LOANER.config.style, MOTO_PARK_LOANER.config.colorHex);
    const sx = MOTO_PARK_LOANER.spot.x;
    const sz = MOTO_PARK_LOANER.spot.z;
    const startYaw = MOTO_PARK_LOANER.spot.yaw;
    const sy = getGroundYAt(sx, sz);
    handle.root.position.set(sx, sy, sz);
    handle.root.rotation.y = startYaw;
    this.scene.add(handle.root);

    this.motoParkWorld.loanerMoto.root.visible = false;
    this.motoLoanerBoarded = true;
    this.playerCar = {
      config: MOTO_PARK_LOANER.config,
      handle,
      physics: createCarPhysicsState(sx, sz, startYaw, sy),
      isDrifting: false,
    };
    this.isDrivingCar = true;
    this.player.root.visible = false;
    this.playerPos.x = sx;
    this.playerPos.z = sz;
    this.playerYaw = startYaw;
    this.cameraYaw = 0; // Moto orientée Nord (Math.PI) -> caméra derrière regarde vers -Z
    this.cameraPitch = 0.34;
    this.cameraDistance = 12.2;
    this.wasOutdoors = true;
    this.cityWorld.setCasinoRoofVisible(true);
    this.snapCameraRig(sx, sz);

    this.confetti.burst(sx, sy + 1.2, sz, 22);
    soundEngine.playTeleport();
    this.syncDrivingHud(true);
    this.emitMinimapSnapshot();
  }

  public isNearMotoLoaner(): boolean {
    return (
      !this.motoLoanerBoarded &&
      Math.hypot(this.playerPos.x - MOTO_PARK_LOANER.spot.x, this.playerPos.z - MOTO_PARK_LOANER.spot.z) <=
        MOTO_PARK_LOANER.radius
    );
  }

  public isNearRaceStart(): boolean {
    return (
      Math.hypot(this.playerPos.x - RACE_START_SPOT.x, this.playerPos.z - RACE_START_SPOT.z) <=
      RACE_START_SPOT.radius
    );
  }

  public isNearLoaner(): boolean {
    return (
      !this.loanerBoarded &&
      Math.hypot(this.playerPos.x - RACE_LOANER.spot.x, this.playerPos.z - RACE_LOANER.spot.z) <=
        RACE_LOANER_BOARD_RADIUS
    );
  }

  public startRaceCountdown(): void {
    if (this.raceStatus !== 'idle' || !this.isDrivingCar || !this.isNearRaceStart()) return;
    this.raceStatus = 'countdown';
    this.raceCountdown = 3.6;
    this.raceTime = 0;
    this.raceLap = 1;
    this.raceGateIdx = 1;
    this.racePosition = 4;
    this.racePlacement = null;
    this.raceFinishTimer = 0;

    // Nettoie d'éventuelles IA d'une course précédente
    this.clearRaceAICars();

    // Grille de départ : 3 IA devant, le joueur 4e (direction ouest)
    const gridSlots: Array<{ x: number; z: number }> = [
      { x: 6, z: 176.6 },
      { x: 12, z: 179.4 },
      { x: 18, z: 176.6 },
    ];
    RACE_RACERS.forEach((cfg, i) => {
      const handle = buildStandaloneCarMesh(cfg.style, cfg.colorHex);
      const slot = gridSlots[i];
      handle.root.position.set(slot.x, getGroundYAt(slot.x, slot.z), slot.z);
      handle.root.rotation.y = -Math.PI / 2;
      handle.root.scale.setScalar(1.04);
      this.scene.add(handle.root);
      this.raceAICars.push({
        config: cfg,
        handle,
        trackIdx: 0,
        progressDist: -slot.x,
        speed: cfg.pace,
      });
    });

    // Le joueur se place en 4e position de grille
    if (this.playerCar) {
      this.playerCar.physics.x = 24;
      this.playerCar.physics.z = 179.4;
      this.playerCar.physics.yaw = -Math.PI / 2;
      this.playerCar.physics.speed = 0;
      this.playerCar.physics.lateralSpeed = 0;
      this.playerCar.handle.root.position.set(24, getGroundYAt(24, 179.4), 179.4);
      this.playerCar.handle.root.rotation.y = -Math.PI / 2;
      this.playerPos.x = 24;
      this.playerPos.z = 179.4;
      this.playerYaw = -Math.PI / 2;
      this.cameraYaw = -Math.PI / 2 + Math.PI; // derrière la voiture
      this.cameraPitch = 0.34;
      this.snapCameraRig(24, 179.4);
    }

    soundEngine.playClick();
    this.emitRaceHud(true);
  }

  private clearRaceAICars(): void {
    for (const ai of this.raceAICars) {
      this.scene.remove(ai.handle.root);
      ai.handle.dispose();
    }
    this.raceAICars = [];
  }

  /** Fait tourner 3 bolides de démonstration en continu sur le circuit hors course. */
  private spawnAmbientDemoRacers(): void {
    this.clearRaceAICars();
    const startIndices = [1, 5, 9];
    RACE_RACERS.forEach((cfg, i) => {
      const idx = startIndices[i % startIndices.length];
      const pt = TRACK_POINTS[idx];
      const next = TRACK_POINTS[(idx + 1) % TRACK_POINTS.length];
      const yaw = Math.atan2(next.x - pt.x, next.z - pt.z);
      const handle = buildStandaloneCarMesh(cfg.style, cfg.colorHex);
      handle.root.position.set(pt.x, getGroundYAt(pt.x, pt.z), pt.z);
      handle.root.rotation.y = yaw;
      handle.root.scale.setScalar(1.04);
      this.scene.add(handle.root);
      this.raceAICars.push({
        config: cfg,
        handle,
        trackIdx: idx,
        progressDist: 0,
        speed: cfg.pace * 0.78,
      });
    });
  }

  public resetRace(): void {
    this.raceStatus = 'idle';
    this.raceCountdown = 0;
    this.raceTime = 0;
    this.raceLap = 1;
    this.raceGateIdx = 1;
    this.racePlacement = null;
    this.raceFinishTimer = 0;
    this.raceStandings = [];
    this.raceWorld.setGateBeacon(null);
    this.raceWorld.setStartLights('off');
    this.spawnAmbientDemoRacers();
    this.emitRaceHud(true);
  }

  private playerRaceProgressDist(): number {
    const s = computeTrackSplineProgress(this.playerPos.x, this.playerPos.z);
    let lapProg = s;
    if (this.raceGateIdx === 1 && s > TRACK_LOOP_LENGTH * 0.75) {
      lapProg = s - TRACK_LOOP_LENGTH;
    } else if (this.raceGateIdx === 0 && s < TRACK_LOOP_LENGTH * 0.25) {
      lapProg = TRACK_LOOP_LENGTH + s;
    }
    return (this.raceLap - 1) * TRACK_LOOP_LENGTH + lapProg;
  }

  private stepRaceAICars(dt: number, playerProgress: number, useRubberBand: boolean): void {
    for (const ai of this.raceAICars) {
      const target = TRACK_POINTS[(ai.trackIdx + 1) % TRACK_POINTS.length];
      const cur = TRACK_POINTS[ai.trackIdx % TRACK_POINTS.length];
      const dx = target.x - cur.x;
      const dz = target.z - cur.z;
      const segLen = Math.hypot(dx, dz) || 1;
      const nextTarget = TRACK_POINTS[(ai.trackIdx + 2) % TRACK_POINTS.length];
      const d2x = nextTarget.x - target.x;
      const d2z = nextTarget.z - target.z;
      const dot = (dx * d2x + dz * d2z) / (segLen * (Math.hypot(d2x, d2z) || 1));
      const cornerFactor = 0.64 + 0.36 * Math.max(0, dot);
      const rubber = useRubberBand
        ? Math.max(0.86, Math.min(1.16, 1 + (playerProgress - ai.progressDist) * 0.02))
        : 1.0;
      const step = ai.speed * cornerFactor * rubber * dt;
      ai.progressDist += step;

      const targetDist = Math.hypot(target.x - ai.handle.root.position.x, target.z - ai.handle.root.position.z);
      if (targetDist < 2.2) {
        ai.trackIdx = (ai.trackIdx + 1) % TRACK_POINTS.length;
      }
      const dirX = (target.x - ai.handle.root.position.x) / (targetDist || 1);
      const dirZ = (target.z - ai.handle.root.position.z) / (targetDist || 1);
      const nx = ai.handle.root.position.x + dirX * step;
      const nz = ai.handle.root.position.z + dirZ * step;
      const desiredYaw = Math.atan2(dirX, dirZ);
      let dyaw = desiredYaw - ai.handle.root.rotation.y;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      ai.handle.root.rotation.y += dyaw * Math.min(1, 7 * dt);
      ai.handle.root.position.set(nx, getGroundYAt(nx, nz), nz);
      for (const wheel of ai.handle.wheels) {
        wheel.rotation.x += step / 0.34;
      }

      if (this.playerCar && this.isDrivingCar) {
        const pdx = this.playerCar.physics.x - nx;
        const pdz = this.playerCar.physics.z - nz;
        const pd = Math.hypot(pdx, pdz);
        if (pd > 0.001 && pd < 2.7) {
          const push = (2.7 - pd) * 0.55;
          this.playerCar.physics.x += (pdx / pd) * push;
          this.playerCar.physics.z += (pdz / pd) * push;
          this.playerCar.physics.speed *= 0.9;
        }
      }
    }
  }

  private updateRace(dt: number): void {
    if (this.raceStatus === 'idle') {
      // Bolides de démonstration en mouvement permanent pour animer la piste
      this.stepRaceAICars(dt, 0, false);
      return;
    }

    if (this.raceStatus === 'countdown') {
      const before = Math.ceil(this.raceCountdown);
      this.raceCountdown -= dt;
      const after = Math.ceil(this.raceCountdown);
      if (after !== before && after > 0) {
        soundEngine.playTick(1 + (3 - after) * 0.15);
      }
      if (this.raceCountdown <= 0) {
        this.raceStatus = 'racing';
        soundEngine.playDash();
        soundEngine.playWin(false);
        this.emitRaceHud(true);
      } else {
        this.raceWorld.setStartLights(this.raceCountdown > 2.4 ? 'red' : 'amber');
        const firstGate = TRACK_POINTS[GATE_TRACK_IDX[this.raceGateIdx]];
        this.raceWorld.setGateBeacon(firstGate.x, firstGate.z);
        this.emitRaceHud(false);
      }
      return;
    }

    this.raceTime += dt;
    this.raceWorld.setStartLights(this.raceTime < 2.5 ? 'green' : 'off');

    const playerProgress = this.playerRaceProgressDist();
    this.stepRaceAICars(dt, playerProgress, true);

    if (this.raceStatus !== 'racing') {
      if (this.raceStatus === 'finished') {
        this.raceFinishTimer -= dt;
        if (this.raceFinishTimer <= 0) {
          this.resetRace();
          return;
        }
      }
      this.emitRaceHud(false);
      return;
    }

    // --- Franchissement des portes du joueur ---
    const nextGateIdx = GATE_TRACK_IDX[this.raceGateIdx];
    const gate = TRACK_POINTS[nextGateIdx];
    this.raceWorld.setGateBeacon(gate.x, gate.z);
    const gateDist = Math.hypot(this.playerPos.x - gate.x, this.playerPos.z - gate.z);
    if (gateDist <= GATE_RADIUS) {
      if (this.raceGateIdx === 0) {
        this.raceLap += 1;
        if (this.raceLap > RACE_TOTAL_LAPS) {
          this.finishRace();
          return;
        }
        soundEngine.playTick(1.4);
      } else {
        soundEngine.playTick(1.0);
      }
      this.raceGateIdx = (this.raceGateIdx + 1) % GATE_TRACK_IDX.length;
    }

    // --- Classement ---
    const entries: Array<{ progress: number }> = this.raceAICars.map((ai) => ({ progress: ai.progressDist }));
    entries.push({ progress: playerProgress });
    entries.sort((a, b) => b.progress - a.progress);
    const playerRank = entries.findIndex((e) => e.progress === playerProgress) + 1;
    this.racePosition = Math.max(1, Math.min(4, playerRank || 4));

    this.raceHudEmitTimer -= dt;
    if (this.raceHudEmitTimer <= 0) {
      this.raceHudEmitTimer = 0.12;
      this.emitRaceHud(false);
    }
  }

  private raceHudEmitTimer = 0;
  private raceStandings: Array<{ name: string; isPlayer: boolean; place: number }> = [];

  private finishRace(): void {
    this.raceStatus = 'finished';
    this.racePlacement = this.racePosition;
    this.raceFinishTimer = 4.5;
    this.raceWorld.setStartLights('off');
    this.raceWorld.setGateBeacon(null);
    const reward = RACE_REWARDS[Math.max(0, Math.min(RACE_REWARDS.length - 1, this.racePosition - 1))];
    soundEngine.playWin(this.racePosition === 1);
    this.confetti.burst(this.playerPos.x, 1.6, this.playerPos.z, this.racePosition === 1 ? 40 : 22);

    // Classement figé au moment du passage de la ligne
    const entries: Array<{ progress: number; name: string; isPlayer: boolean }> = this.raceAICars.map((ai) => ({
      progress: ai.progressDist,
      name: ai.config.name,
      isPlayer: false,
    }));
    entries.push({ progress: this.playerRaceProgressDist(), name: 'Vous', isPlayer: true });
    entries.sort((a, b) => b.progress - a.progress);
    this.raceStandings = entries.map((e, idx) => ({ name: e.name, isPlayer: e.isPlayer, place: idx + 1 }));

    this.callbacks.onRaceFinished?.(this.racePosition, reward);
    this.emitRaceHud(true);
  }

  private emitRaceHud(force: boolean): void {
    if (!this.callbacks.onRaceStateChange) return;
    if (!force && this.raceStatus === 'idle') return;
    this.callbacks.onRaceStateChange({
      status: this.raceStatus,
      countdown: Math.max(0, Math.ceil(this.raceCountdown)),
      lap: Math.min(this.raceLap, RACE_TOTAL_LAPS),
      totalLaps: RACE_TOTAL_LAPS,
      nextGate: this.raceGateIdx + 1,
      totalGates: GATE_TRACK_IDX.length,
      position: this.racePosition,
      racerCount: this.raceAICars.length + 1,
      timeSec: Math.round(this.raceTime * 10) / 10,
      placement: this.racePlacement,
      reward: this.racePlacement !== null ? RACE_REWARDS[Math.max(0, Math.min(RACE_REWARDS.length - 1, this.racePlacement - 1))] : 0,
      standings: this.raceStandings,
    });
  }

  private emitCircuitNear(force = false): void {
    const nearRaceStart = this.isNearRaceStart();
    const nearLoaner = this.isNearLoaner();
    const sig = `${nearRaceStart ? 1 : 0}|${nearLoaner ? 1 : 0}|${this.isDrivingCar ? 1 : 0}`;
    if (force || sig !== this.lastCircuitSig) {
      this.lastCircuitSig = sig;
      this.callbacks.onCircuitNearChange?.({
        nearRaceStart,
        nearLoaner,
        isDriving: this.isDrivingCar,
      });
    }
  }

  /** Applique l'effet d'un objet acheté en boutique (boosts temporaires). */
  public applyShopEffect(effect: ShopEffect): void {
    const now = this.elapsed;
    switch (effect.kind) {
      case 'stamina-refill':
        this.stamina = 100;
        this.sprintExhausted = false;
        this.buffs.sprintDrainUntil = now + effect.seconds;
        this.buffs.sprintDrainMult = effect.sprintDrainMult;
        break;
      case 'dash-cooldown':
        this.buffs.dashCdUntil = now + effect.seconds;
        this.buffs.dashCdMult = effect.mult;
        break;
      case 'speed-boost':
        this.buffs.speedUntil = now + effect.seconds;
        this.buffs.speedMult = effect.mult;
        break;
      case 'full-rest':
        this.stamina = 100;
        this.sprintExhausted = false;
        this.buffs.sprintDrainUntil = now + effect.seconds;
        this.buffs.sprintDrainMult = 0.6;
        this.buffs.speedUntil = now + effect.seconds;
        this.buffs.speedMult = 1.15;
        break;
      case 'perk':
      case 'lottery':
        // Gérés côté App (progression / tirage)
        break;
    }
    this.confetti.burst(this.playerPos.x, 1.1, this.playerPos.z, 10);
  }

  /** Debug/QA : téléporte le joueur à pied vers une position donnée. */
  public debugPlacePlayer(x: number, z: number): void {
    if (this.activeAircraft) this.exitAircraft(true);
    if (this.isDrivingCar) this.toggleBoardOrExitCar();
    if (this.isRidingTrain) this.exitTrain(true);
    this.exitSkiMode();
    this.iceVel.vx = 0;
    this.iceVel.vz = 0;
    this.playerPos.x = x;
    this.playerPos.z = z;
    const ground = getGroundYAt(x, z);
    this.player.root.position.set(x, ground, z);
    this.snapCameraRig(x, z);
    this.emitMinimapSnapshot();
  }

  /** Debug/QA : place la voiture du joueur à une position donnée (cap ouest). */
  public debugPlaceCar(x: number, z: number): void {
    if (!this.playerCar || !this.isDrivingCar) return;
    this.playerCar.physics.x = x;
    this.playerCar.physics.z = z;
    this.playerCar.physics.yaw = -Math.PI / 2;
    this.playerCar.physics.speed = 0;
    this.playerCar.physics.lateralSpeed = 0;
    this.playerCar.handle.root.position.set(x, getGroundYAt(x, z), z);
    this.playerCar.handle.root.rotation.y = this.playerCar.physics.yaw;
    this.playerPos.x = x;
    this.playerPos.z = z;
    this.playerYaw = this.playerCar.physics.yaw;
    this.cameraYaw = Math.PI / 2;
    this.snapCameraRig(x, z);
    this.emitMinimapSnapshot();
  }

  private getAircraftState(kind: AircraftKind): AircraftState {
    return kind === 'plane' ? this.planeState : this.heliState;
  }

  private syncAircraftVisuals(): void {
    const syncOne = (craft: AircraftState, mesh: AircraftMeshHandle) => {
      const groundY = getGroundYAt(craft.x, craft.z);
      const alt = Math.max(0, craft.y - groundY);
      mesh.root.position.set(craft.x, groundY, craft.z);
      mesh.root.rotation.y = craft.yaw;

      mesh.craftGroup.position.y = alt;
      mesh.craftGroup.rotation.x = craft.pitch;
      mesh.craftGroup.rotation.z = craft.roll;

      // Ombre au sol dynamique proportionnelle à l'altitude
      const shadowScale = Math.max(0.42, 1 - alt * 0.015);
      mesh.shadow.scale.setScalar(shadowScale);
      (mesh.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.08, 0.32 - alt * 0.005);

      if (craft.config.kind === 'plane') {
        mesh.primaryRotor.rotation.z = craft.rotorPhase;
      } else {
        mesh.primaryRotor.rotation.y = craft.rotorPhase;
        if (mesh.secondaryRotor) {
          mesh.secondaryRotor.rotation.x = craft.rotorPhase * 2.2;
        }
      }

      const showFlame = craft.boostActive;
      for (let i = 0; i < mesh.boostFlames.length; i++) {
        mesh.boostFlames[i].visible = showFlame;
        if (showFlame) {
          mesh.boostFlames[i].scale.setScalar(0.88 + Math.sin(this.elapsed * 32 + i) * 0.24);
        }
      }
    };

    syncOne(
      this.planeState,
      this.airportWorld.controllableMeshes['plane-express'] ??
        Object.values(this.airportWorld.controllableMeshes)[0],
    );
    syncOne(
      this.heliState,
      this.airportWorld.controllableMeshes['heli-vip'] ??
        Object.values(this.airportWorld.controllableMeshes)[2],
    );

    for (let i = 0; i < this.aiAircrafts.length; i++) {
      const ai = this.aiAircrafts[i];
      const mesh = this.airportWorld.aiMeshes[ai.id];
      if (!mesh) continue;
      const groundY = getGroundYAt(ai.x, ai.z);
      const alt = Math.max(0, ai.y - groundY);
      mesh.root.position.set(ai.x, groundY, ai.z);
      mesh.root.rotation.y = ai.yaw;
      mesh.craftGroup.position.y = alt;
      mesh.craftGroup.rotation.x = ai.pitch;
      mesh.craftGroup.rotation.z = ai.roll;
      const shadowScale = Math.max(0.4, 1 - alt * 0.014);
      mesh.shadow.scale.setScalar(shadowScale);
      (mesh.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.06, 0.3 - alt * 0.005);
      if (ai.kind === 'plane') {
        mesh.primaryRotor.rotation.z = ai.rotorPhase;
      } else {
        mesh.primaryRotor.rotation.y = ai.rotorPhase;
        if (mesh.secondaryRotor) {
          mesh.secondaryRotor.rotation.x = ai.rotorPhase * 2.2;
        }
      }
    }
  }

  private findNearestParkedAircraft(): AircraftKind | null {
    if (this.isDrivingCar || this.activeAircraft) return null;
    const dp = Math.hypot(this.playerPos.x - this.planeState.x, this.playerPos.z - this.planeState.z);
    const dh = Math.hypot(this.playerPos.x - this.heliState.x, this.playerPos.z - this.heliState.z);
    if (dp <= dh && dp <= AIRCRAFT_BOARD_RADIUS) return 'plane';
    if (dh <= AIRCRAFT_BOARD_RADIUS) return 'helicopter';
    return null;
  }

  public boardAircraft(kind: AircraftKind): void {
    if (this.screenState !== 'playing' || this.movementBlocked) return;
    if (this.isDrivingCar) {
      this.toggleBoardOrExitCar();
    }
    const craft = this.getAircraftState(kind);
    this.activeAircraft = kind;
    this.flightVerticalTouch = 0;
    this.boostTouchHeld = false;
    this.player.root.visible = false;
    this.playerPos.x = craft.x;
    this.playerPos.z = craft.z;
    this.playerYaw = craft.yaw;
    this.cameraYaw = craft.yaw + Math.PI;
    this.cameraPitch = 0.30;
    this.cameraDistance = kind === 'plane' ? 17.5 : 15.5;
    this.snapCameraRig(craft.x, craft.z);
    this.confetti.burst(craft.x, craft.y + 1.5, craft.z, 22);
    soundEngine.playTeleport();
    this.syncFlyingHud(true);
    this.emitMinimapSnapshot();
  }

  public exitAircraft(force = false): void {
    if (!this.activeAircraft) return;
    const craft = this.getAircraftState(this.activeAircraft);
    const groundY = getGroundYAt(craft.x, craft.z);
    const alt = Math.max(0, craft.y - groundY);
    if (!force && alt > 3.2) {
      // Descente douce pour poser l'appareil avant de descendre si trop haut
      return;
    }

    craft.y = groundY;
    craft.forwardSpeed = 0;
    craft.verticalSpeed = 0;
    craft.pitch = 0;
    craft.roll = 0;
    craft.boostActive = false;
    craft.onGround = true;
    this.syncAircraftVisuals();

    this.activeAircraft = null;
    this.flightVerticalTouch = 0;
    this.boostTouchHeld = false;

    const sideX = craft.x - Math.cos(craft.yaw) * 3.4;
    const sideZ = craft.z + Math.sin(craft.yaw) * 3.4;
    const safe = resolveCircleObstacles(
      { x: sideX, z: sideZ },
      PLAYER_RADIUS,
      ALL_STATIC_OBSTACLES,
      undefined,
      undefined,
      ALL_WALKABLE_ZONES,
    );
    this.playerPos.x = safe.x;
    this.playerPos.z = safe.z;
    this.player.root.position.set(safe.x, getGroundYAt(safe.x, safe.z), safe.z);
    this.player.root.visible = true;
    const safeOutdoors = isOutdoorCityCoord(safe.x, safe.z);
    this.cameraDistance = safeOutdoors ? 14.0 : 9.4;
    this.cameraPitch = safeOutdoors ? 0.34 : 0.72;
    this.snapCameraRig(safe.x, safe.z);
    soundEngine.playClick();
    this.syncFlyingHud(true);
    this.emitMinimapSnapshot();
  }

  private isNearChairlift(): boolean {
    if (this.isDrivingCar || this.activeAircraft || this.isRidingTrain) return false;
    const dBot = Math.hypot(this.playerPos.x - SKI_LIFT_BOTTOM.x, this.playerPos.z - SKI_LIFT_BOTTOM.z);
    const dTop = Math.hypot(this.playerPos.x - SKI_LIFT_TOP.x, this.playerPos.z - SKI_LIFT_TOP.z);
    return dBot <= SKI_LIFT_BOTTOM.radius || dTop <= SKI_LIFT_TOP.radius;
  }

  private enterSkiMode(x: number, z: number, yaw = 0): void {
    this.skiState = createSkiState();
    this.skiState.active = true;
    this.skiState.x = x;
    this.skiState.z = z;
    this.skiState.y = getSkiGroundY(x, z);
    this.skiState.yaw = yaw;
    this.player.setSkisEquipped(true);
    this.player.bodyPivot.rotation.set(0, 0, 0);
    this.player.root.visible = true;
    this.player.root.position.set(x, this.skiState.y, z);
    this.player.root.rotation.y = yaw;
    this.syncSkiHud(true);
  }

  private exitSkiMode(): void {
    if (this.skiState.active) {
      this.skiState.active = false;
      this.skiState.airborne = false;
      this.skiState.airPitch = 0;
      this.skiState.airSpin = 0;
      this.skiState.vx = 0;
      this.skiState.vz = 0;
      this.skiState.trickLabels = [];
    }
    if (this.skiRaceStatus === 'countdown' || this.skiRaceStatus === 'racing') {
      this.resetSkiRace();
    }
    this.skiTouchGrab = false;
    this.skiTouchFlip = 0;
    this.skiTouchSpin = 0;
    this.skiJumpJustPressed = false;
    this.player.setSkisEquipped(false);
    this.player.bodyPivot.rotation.set(0, 0, 0);
    this.syncSkiHud(true);
  }

  public warpToSkiSummit(ignoreMovementBlock = false): void {
    if (this.screenState !== 'playing' || (this.movementBlocked && !ignoreMovementBlock)) return;
    if (this.activeAircraft) this.exitAircraft(true);
    if (this.isDrivingCar) this.toggleBoardOrExitCar(true);
    if (this.isRidingTrain) this.exitTrain(true);
    this.iceVel.vx = 0;
    this.iceVel.vz = 0;
    if (this.skiRaceStatus !== 'idle') {
      this.resetSkiRace();
    }

    this.playerPos.x = SKI_SUMMIT_SPAWN.x;
    this.playerPos.z = SKI_SUMMIT_SPAWN.z;
    this.playerYaw = SKI_SUMMIT_SPAWN.yaw;
    this.wasOutdoors = true;
    this.cityWorld.setCasinoRoofVisible(true);
    this.enterSkiMode(SKI_SUMMIT_SPAWN.x, SKI_SUMMIT_SPAWN.z, SKI_SUMMIT_SPAWN.yaw);

    this.cameraYaw = Math.PI;
    this.cameraPitch = 0.42;
    this.cameraDistance = 13.8;
    this.snapCameraRig(SKI_SUMMIT_SPAWN.x, SKI_SUMMIT_SPAWN.z);
    this.confetti.burst(SKI_SUMMIT_SPAWN.x, getSkiGroundY(SKI_SUMMIT_SPAWN.x, SKI_SUMMIT_SPAWN.z) + 1.4, SKI_SUMMIT_SPAWN.z, 22);
    soundEngine.playTeleport();
    const roomLabel = getRoomLabelAt(this.playerPos);
    if (roomLabel !== this.lastRoomLabel) {
      this.lastRoomLabel = roomLabel;
      this.callbacks.onRoomChange?.(roomLabel);
    }
    this.emitMinimapSnapshot();
  }

  public startSkiRace(ignoreMovementBlock = false): void {
    if (this.screenState !== 'playing' || (this.movementBlocked && !ignoreMovementBlock)) return;
    this.warpToSkiSummit(ignoreMovementBlock);
    this.skiRaceStatus = 'countdown';
    this.skiRaceCountdown = 3.1;
    this.skiRaceTime = 0;
    this.skiRaceCpIdx = 0;
    this.skiRacePosition = 4;
    this.skiRacePlacement = null;
    this.skiRaceStandings = [];
    this.skiAiRacers = createAiSkierStates('race');
    this.skiWorld.syncRacers(this.skiAiRacers, this.elapsed);
    this.skiWorld.setStartLights('red');
    const firstCp = SKI_RACE_CHECKPOINTS[0];
    this.skiWorld.setCheckpointBeacon(firstCp.x, firstCp.z);
    soundEngine.playTick(1.0);
    this.emitSkiRaceHud(true);
    this.emitMinimapSnapshot();
  }

  public resetSkiRace(): void {
    this.skiRaceStatus = 'idle';
    this.skiRaceCountdown = 0;
    this.skiRaceTime = 0;
    this.skiRaceCpIdx = 0;
    this.skiRacePosition = 4;
    this.skiRacePlacement = null;
    this.skiRaceStandings = [];
    this.skiAiRacers = createAiSkierStates('ambient');
    this.skiWorld.setStartLights('off');
    this.skiWorld.setCheckpointBeacon(null);
    this.emitSkiRaceHud(true);
  }

  private finishSkiRace(): void {
    this.skiRaceStatus = 'finished';
    this.skiRacePlacement = this.skiRacePosition;
    this.skiRaceFinishTimer = 4.8;
    this.skiWorld.setStartLights('off');
    this.skiWorld.setCheckpointBeacon(null);
    const reward = SKI_RACE_REWARDS[Math.max(0, Math.min(SKI_RACE_REWARDS.length - 1, this.skiRacePosition - 1))];
    soundEngine.playWin(this.skiRacePosition === 1);
    this.confetti.burst(this.skiState.x, this.skiState.y + 1.5, this.skiState.z, this.skiRacePosition === 1 ? 42 : 24);

    const playerProgress = computeSkiRaceProgress(this.skiState.z);
    const entries: Array<{ progress: number; name: string; isPlayer: boolean }> = this.skiAiRacers.map((ai) => ({
      progress: ai.finishProgress,
      name: ai.config.name,
      isPlayer: false,
    }));
    entries.push({ progress: playerProgress, name: 'Vous', isPlayer: true });
    entries.sort((a, b) => b.progress - a.progress);
    this.skiRaceStandings = entries.map((e, idx) => ({ name: e.name, isPlayer: e.isPlayer, place: idx + 1 }));

    this.callbacks.onSkiRaceFinished?.(this.skiRacePosition, reward);
    this.emitSkiRaceHud(true);
  }

  private updateSkiRace(dt: number): void {
    if (this.skiRaceStatus === 'idle') {
      for (let i = 0; i < this.skiAiRacers.length; i++) {
        stepAiSkierState(this.skiAiRacers[i], 'ambient', this.skiState.z, this.elapsed, dt);
      }
      this.skiWorld.syncRacers(this.skiAiRacers, this.elapsed);
      return;
    }

    if (this.skiRaceStatus === 'countdown') {
      const before = Math.ceil(this.skiRaceCountdown);
      this.skiRaceCountdown -= dt;
      const after = Math.ceil(this.skiRaceCountdown);
      if (after !== before && after > 0) {
        soundEngine.playTick(1 + (3 - after) * 0.15);
      }
      if (this.skiRaceCountdown <= 0) {
        this.skiRaceStatus = 'racing';
        soundEngine.playDash();
        soundEngine.playWin(false);
        this.skiWorld.setStartLights('green');
        this.emitSkiRaceHud(true);
      } else {
        this.skiWorld.setStartLights(this.skiRaceCountdown > 1.8 ? 'red' : 'amber');
        this.emitSkiRaceHud(false);
      }
      this.skiWorld.syncRacers(this.skiAiRacers, this.elapsed);
      return;
    }

    this.skiRaceTime += dt;
    this.skiWorld.setStartLights(this.skiRaceTime < 2.2 ? 'green' : 'off');

    for (let i = 0; i < this.skiAiRacers.length; i++) {
      stepAiSkierState(this.skiAiRacers[i], 'race', this.skiState.z, this.elapsed, dt);
    }
    this.skiWorld.syncRacers(this.skiAiRacers, this.elapsed);

    if (this.skiRaceStatus === 'finished') {
      this.skiRaceFinishTimer -= dt;
      if (this.skiRaceFinishTimer <= 0) {
        this.resetSkiRace();
      } else {
        this.emitSkiRaceHud(false);
      }
      return;
    }

    // Contrôle des checkpoints & ligne d'arrivée
    const cp = SKI_RACE_CHECKPOINTS[this.skiRaceCpIdx];
    if (cp) {
      this.skiWorld.setCheckpointBeacon(cp.x, cp.z);
      if (this.skiState.z >= cp.z) {
        if (this.skiRaceCpIdx >= SKI_RACE_CHECKPOINTS.length - 1 || this.skiState.z >= SKI_RACE_FINISH_Z) {
          this.finishSkiRace();
          return;
        }
        this.skiRaceCpIdx += 1;
        soundEngine.playTick(1.12);
      }
    }

    const playerProgress = computeSkiRaceProgress(this.skiState.z);
    const rankEntries: Array<{ progress: number }> = this.skiAiRacers.map((ai) => ({ progress: ai.finishProgress }));
    rankEntries.push({ progress: playerProgress });
    rankEntries.sort((a, b) => b.progress - a.progress);
    const rank = rankEntries.findIndex((e) => e.progress === playerProgress) + 1;
    this.skiRacePosition = Math.max(1, Math.min(4, rank || 4));

    this.skiRaceHudEmitTimer -= dt;
    if (this.skiRaceHudEmitTimer <= 0) {
      this.skiRaceHudEmitTimer = 0.12;
      this.emitSkiRaceHud(false);
    }
  }

  private emitSkiRaceHud(force: boolean): void {
    if (!this.callbacks.onSkiRaceStateChange) return;
    if (!force && this.skiRaceStatus === 'idle') return;
    const olympicPassed = this.skiState.passedGates.filter((id) => SKI_OLYMPIC_GATE_IDS.includes(id)).length;
    this.callbacks.onSkiRaceStateChange({
      status: this.skiRaceStatus,
      countdown: Math.max(0, Math.ceil(this.skiRaceCountdown)),
      checkpoint: Math.min(this.skiRaceCpIdx + 1, SKI_RACE_CHECKPOINTS.length),
      totalCheckpoints: SKI_RACE_CHECKPOINTS.length,
      gatesPassed: olympicPassed,
      totalGates: SKI_OLYMPIC_GATE_IDS.length,
      position: this.skiRacePosition,
      racerCount: this.skiAiRacers.length + 1,
      timeSec: Math.round(this.skiRaceTime * 10) / 10,
      placement: this.skiRacePlacement,
      reward:
        this.skiRacePlacement !== null
          ? SKI_RACE_REWARDS[Math.max(0, Math.min(SKI_RACE_REWARDS.length - 1, this.skiRacePlacement - 1))]
          : 0,
      standings: this.skiRaceStandings,
    });
  }

  public boardTrain(): boolean {
    if (this.screenState !== 'playing' || this.movementBlocked) return false;
    if (this.isDrivingCar || this.activeAircraft || this.isRidingTrain) return false;
    this.exitSkiMode();
    this.iceVel.vx = 0;
    this.iceVel.vz = 0;
    this.isRidingTrain = true;
    const pose = getTrainDeckPose(this.trainState, 0);
    this.playerPos.x = pose.x;
    this.playerPos.z = pose.z;
    this.playerYaw = pose.yaw;
    this.player.root.visible = true;
    this.player.root.position.set(pose.x, pose.y, pose.z);
    this.player.root.rotation.y = pose.yaw;
    this.cameraYaw = pose.yaw + Math.PI * 0.85;
    this.cameraPitch = 0.36;
    this.cameraDistance = 15.0;
    this.snapCameraRig(pose.x, pose.z);
    soundEngine.playTeleport();
    this.confetti.burst(pose.x, pose.y + 1.1, pose.z, 16);
    this.syncTrainHud(true);
    this.emitMinimapSnapshot();
    return true;
  }

  public exitTrain(silent = false): void {
    if (!this.isRidingTrain) return;
    this.isRidingTrain = false;
    const pose = getTrainDeckPose(this.trainState, 0);
    const sideX = pose.x + Math.cos(pose.yaw) * 3.1;
    const sideZ = pose.z - Math.sin(pose.yaw) * 3.1;
    const safe = resolveCircleObstacles(
      { x: sideX, z: sideZ },
      PLAYER_RADIUS,
      ALL_STATIC_OBSTACLES,
      undefined,
      undefined,
      ALL_WALKABLE_ZONES,
    );
    this.playerPos.x = safe.x;
    this.playerPos.z = safe.z;
    this.player.root.position.set(safe.x, getGroundYAt(safe.x, safe.z), safe.z);
    this.player.root.visible = true;
    if (!silent) {
      soundEngine.playClick();
    }
    this.syncTrainHud(true);
    this.emitMinimapSnapshot();
  }

  public travelToTrainStation(stationId: string): boolean {
    const st = TRAIN_STATIONS.find((s) => s.id === stationId);
    if (!st) return false;
    if (this.activeAircraft) this.exitAircraft(true);
    if (this.isDrivingCar) this.toggleBoardOrExitCar();
    if (this.isRidingTrain) this.isRidingTrain = false;
    this.exitSkiMode();
    this.iceVel.vx = 0;
    this.iceVel.vz = 0;

    const safe = resolveCircleObstacles(
      { x: st.dropoffX, z: st.dropoffZ },
      PLAYER_RADIUS,
      ALL_STATIC_OBSTACLES,
      undefined,
      undefined,
      ALL_WALKABLE_ZONES,
    );
    this.playerPos.x = safe.x;
    this.playerPos.z = safe.z;
    this.playerYaw = st.facingYaw;
    const gy = getGroundYAt(safe.x, safe.z);
    this.player.root.visible = true;
    this.player.root.position.set(safe.x, gy, safe.z);
    this.player.root.rotation.y = this.playerYaw;
    this.cameraYaw = st.facingYaw + Math.PI;
    this.cameraPitch = 0.34;
    this.cameraDistance = 14.2;
    this.wasOutdoors = true;
    this.cityWorld.setCasinoRoofVisible(true);
    this.snapCameraRig(safe.x, safe.z);
    this.confetti.burst(safe.x, gy + 1.3, safe.z, 22);
    soundEngine.playTeleport();
    this.syncTrainHud(true);
    const roomLabel = getRoomLabelAt(this.playerPos);
    if (roomLabel !== this.lastRoomLabel) {
      this.lastRoomLabel = roomLabel;
      this.callbacks.onRoomChange?.(roomLabel);
    }
    this.emitMinimapSnapshot();
    return true;
  }

  public toggleBoardOrExitCar(ignoreMovementBlock = false): void {
    if (this.screenState !== 'playing' || (this.movementBlocked && !ignoreMovementBlock)) return;
    if (this.isRidingTrain) {
      this.exitTrain(false);
      return;
    }
    if (this.activeAircraft) {
      this.exitAircraft(false);
      return;
    }
    if (!this.playerCar) {
      if (this.isNearMotoLoaner()) {
        this.boardMotoLoaner();
        return;
      }
      if (isPlayerNearMovingTrain(this.playerPos, this.trainState)) {
        this.boardTrain();
        return;
      }
      const nearAir = this.findNearestParkedAircraft();
      if (nearAir) {
        this.boardAircraft(nearAir);
      }
      return;
    }

    if (this.isDrivingCar) {
      this.isDrivingCar = false;
      this.drivePedalThrottle = 0;
      this.driveSteerButton = 0;
      this.motoWheelieTouch = 0;
      this.motoFlipTouch = 0;
      this.motoSpinTouch = 0;
      this.motoJumpJustPressed = false;
      this.hitRingIdsInJump.clear();
      this.playerCar.physics.speed = 0;
      this.playerCar.physics.lateralSpeed = 0;
      this.playerCar.physics.vy = 0;
      this.playerCar.physics.airborne = false;
      this.playerCar.physics.airTime = 0;
      this.playerCar.physics.airPitch = 0;
      this.playerCar.physics.airYawSpin = 0;
      this.playerCar.physics.wheeliePitch = 0;
      this.playerCar.physics.wheelieMode = 'none';
      this.playerCar.physics.wheelieTimer = 0;
      this.playerCar.physics.trickLabels = [];
      this.playerCar.physics.boostActive = false;
      this.playerCar.physics.bodyPitch = 0;
      this.playerCar.physics.bodyRoll = 0;
      this.playerCar.physics.y = getGroundYAt(this.playerCar.physics.x, this.playerCar.physics.z);
      this.playerCar.handle.root.position.y = this.playerCar.physics.y;
      this.playerCar.handle.bodyGroup.position.y = 0;
      this.playerCar.handle.bodyGroup.rotation.set(0, 0, 0);
      for (const flame of this.playerCar.handle.boostFlames) flame.visible = false;

      const sideX = this.playerCar.physics.x - Math.cos(this.playerCar.physics.yaw) * 2.15;
      const sideZ = this.playerCar.physics.z + Math.sin(this.playerCar.physics.yaw) * 2.15;
      const safe = resolveCircleObstacles(
        { x: sideX, z: sideZ },
        PLAYER_RADIUS,
        ALL_STATIC_OBSTACLES,
        undefined,
        undefined,
        ALL_WALKABLE_ZONES,
      );
      this.playerPos.x = safe.x;
      this.playerPos.z = safe.z;
      this.player.root.position.set(safe.x, getGroundYAt(safe.x, safe.z), safe.z);
      this.player.root.visible = true;
      soundEngine.playClick();
      this.syncDrivingHud(true);
    } else {
      const dist = Math.hypot(this.playerPos.x - this.playerCar.physics.x, this.playerPos.z - this.playerCar.physics.z);
      if (dist <= 4.3) {
        this.isDrivingCar = true;
        this.player.root.visible = false;
        this.playerPos.x = this.playerCar.physics.x;
        this.playerPos.z = this.playerCar.physics.z;
        this.playerYaw = this.playerCar.physics.yaw;
        soundEngine.playClick();
        this.syncDrivingHud(true);
      } else if (this.isNearMotoLoaner()) {
        this.boardMotoLoaner();
      } else if (isPlayerNearMovingTrain(this.playerPos, this.trainState)) {
        this.boardTrain();
      } else {
        const nearAir = this.findNearestParkedAircraft();
        if (nearAir) this.boardAircraft(nearAir);
      }
    }
  }

  private syncDrivingHud(force = false): void {
    const nearParkedCar = Boolean(
      this.playerCar &&
        !this.isDrivingCar &&
        !this.activeAircraft &&
        !this.isRidingTrain &&
        Math.hypot(this.playerPos.x - this.playerCar.physics.x, this.playerPos.z - this.playerCar.physics.z) <= 4.3,
    );
    const nearMotoLoaner =
      !this.isDrivingCar &&
      !this.activeAircraft &&
      !this.isRidingTrain &&
      !nearParkedCar &&
      this.isNearMotoLoaner();
    const phys = this.playerCar?.physics;
    const isMoto = Boolean(this.playerCar && this.playerCar.config.style === 'moto');
    const speedKmh = this.isDrivingCar && phys ? Math.round(Math.abs(phys.speed) * 4.5) : 0;
    const activeCarName = this.playerCar ? this.playerCar.config.name : null;
    const boostCharge = phys ? Math.round(phys.boostCharge) : 100;
    const boostActive = Boolean(this.isDrivingCar && phys?.boostActive);
    const isDrifting = Boolean(this.isDrivingCar && this.playerCar?.isDrifting);
    const airborne = Boolean(this.isDrivingCar && isMoto && phys?.airborne);
    const tricksList = this.isDrivingCar && isMoto && phys ? phys.trickLabels : [];
    const tricksStr = tricksList.join(' + ');
    const sig = `${this.isDrivingCar ? 1 : 0}|${isMoto ? 1 : 0}|${nearParkedCar ? 1 : 0}|${nearMotoLoaner ? 1 : 0}|${activeCarName ?? ''}|${speedKmh}|${boostCharge}|${boostActive ? 1 : 0}|${isDrifting ? 1 : 0}|${airborne ? 1 : 0}|${tricksStr}|${this.motoLastStuntText ?? ''}`;
    if (force || sig !== this.lastDrivingSig) {
      this.lastDrivingSig = sig;
      this.callbacks.onDrivingStateChange?.({
        isDriving: this.isDrivingCar,
        isMoto,
        nearParkedCar,
        nearMotoLoaner,
        activeCarName,
        speedKmh,
        boostCharge,
        boostActive,
        isDrifting,
        airborne,
        activeTricks: [...tricksList],
        lastStuntText: this.motoLastStuntText,
      });
    }
  }

  private syncFlyingHud(force = false): void {
    const nearKind = this.findNearestParkedAircraft();
    const nearCraft = nearKind ? this.getAircraftState(nearKind) : null;
    const activeCraft = this.activeAircraft ? this.getAircraftState(this.activeAircraft) : null;
    const groundY = activeCraft ? getGroundYAt(activeCraft.x, activeCraft.z) : 0;
    const altitudeM = activeCraft ? Math.max(0, Math.round(activeCraft.y - groundY)) : 0;
    const speedKmh = activeCraft ? Math.round(Math.abs(activeCraft.forwardSpeed) * 5.2) : 0;
    const boostCharge = activeCraft ? Math.round(activeCraft.boostCharge) : 100;
    const boostActive = Boolean(activeCraft?.boostActive);
    const canLandExit = Boolean(activeCraft && altitudeM <= 3);

    const sig = `${this.activeAircraft ?? ''}|${nearKind ?? ''}|${altitudeM}|${speedKmh}|${boostCharge}|${boostActive ? 1 : 0}|${canLandExit ? 1 : 0}`;
    if (force || sig !== this.lastFlyingSig) {
      this.lastFlyingSig = sig;
      this.callbacks.onFlyingStateChange?.({
        isFlying: Boolean(this.activeAircraft),
        nearAircraftKind: nearKind,
        nearAircraftName: nearCraft ? nearCraft.config.name : null,
        activeAircraftKind: this.activeAircraft,
        activeAircraftName: activeCraft ? activeCraft.config.name : null,
        altitudeM,
        speedKmh,
        boostCharge,
        boostActive,
        canLandExit,
      });
    }
  }

  private syncTrainHud(force = false): void {
    const nearStation = !this.isDrivingCar && !this.activeAircraft ? findNearestTrainStation(this.playerPos) : null;
    const nearTrain =
      !this.isDrivingCar &&
      !this.activeAircraft &&
      !this.isRidingTrain &&
      isPlayerNearMovingTrain(this.playerPos, this.trainState);
    const stoppedStation = this.trainState.stoppedStationId
      ? TRAIN_STATIONS.find((s) => s.id === this.trainState.stoppedStationId)?.shortName ?? null
      : null;
    const sig = `${this.isRidingTrain ? 1 : 0}|${nearTrain ? 1 : 0}|${nearStation?.station.id ?? ''}|${stoppedStation ?? ''}`;
    if (force || sig !== this.lastTrainSig) {
      this.lastTrainSig = sig;
      this.callbacks.onTrainStateChange?.({
        isRiding: this.isRidingTrain,
        nearTrain,
        nearStationId: nearStation?.station.id ?? null,
        nearStationName: nearStation?.station.name ?? null,
        stoppedStationName: stoppedStation,
      });
    }
  }

  private syncSkiHud(force = false): void {
    const nearChairlift = this.isNearChairlift();
    const nearRaceStart =
      this.skiState.active &&
      this.skiRaceStatus === 'idle' &&
      isNearSkiRaceStart(this.playerPos.x, this.playerPos.z);
    const active = this.skiState.active;
    const speedKmh = active ? Math.round(Math.hypot(this.skiState.vx, this.skiState.vz) * 3.8) : 0;
    const altitudeM = active ? Math.max(0, Math.round(this.skiState.y)) : 0;
    const gatesPassed = active
      ? this.skiState.passedGates.filter((id) => SKI_OLYMPIC_GATE_IDS.includes(id)).length
      : 0;
    const totalGates = SKI_OLYMPIC_GATE_IDS.length;
    const tricksStr = active ? this.skiState.trickLabels.join(' + ') : '';
    const sig = `${active ? 1 : 0}|${this.skiState.airborne ? 1 : 0}|${speedKmh}|${altitudeM}|${gatesPassed}|${tricksStr}|${nearChairlift ? 1 : 0}|${nearRaceStart ? 1 : 0}|${this.skiLastResultText ?? ''}`;
    if (force || sig !== this.lastSkiSig) {
      this.lastSkiSig = sig;
      this.callbacks.onSkiStateChange?.({
        active,
        airborne: this.skiState.airborne,
        speedKmh,
        altitudeM,
        activeTricks: active ? [...this.skiState.trickLabels] : [],
        nearChairlift,
        nearRaceStart,
        gatesPassed,
        totalGates,
        lastResultText: this.skiLastResultText,
      });
    }
  }

  public teleportToZone(zoneId: string): boolean {
    if (this.activeAircraft) {
      this.exitAircraft(true);
    }
    if (this.isDrivingCar) {
      this.toggleBoardOrExitCar(true);
    }
    if (this.isRidingTrain) {
      this.exitTrain(true);
    }
    this.exitSkiMode();
    this.iceVel.vx = 0;
    this.iceVel.vz = 0;

    if (zoneId.startsWith('station-')) {
      return this.travelToTrainStation(zoneId);
    }
    if (zoneId === 'ski-summit') {
      this.warpToSkiSummit(true);
      return true;
    }

    let tx = 0;
    let tz = 0;
    if (zoneId === 'city-plaza') {
      tx = 0;
      tz = 48.0;
      this.playerYaw = 0; // Face south toward Boulevard & Clock Tower
      this.cameraYaw = Math.PI; // Camera behind player looking south
    } else if (zoneId === 'garage') {
      tx = GARAGE_BOUNDS.spawnX;
      tz = 50.0;
      this.playerYaw = Math.PI; // Face north right inside the open Garage bay!
      this.cameraYaw = 0;
    } else if (zoneId === 'mezzanine') {
      tx = 70.0;
      tz = -2.0;
      this.playerYaw = Math.PI; // Face north toward the Foyer & salons
      this.cameraYaw = 0;
    } else if (zoneId === 'west-market') {
      tx = -101.8;
      tz = 78.0;
      this.playerYaw = -Math.PI * 0.5; // Face west across Marché de Noël chalets & Giant Tree
      this.cameraYaw = Math.PI * 0.5;
    } else if (zoneId === 'ice-rink') {
      tx = -111.0;
      tz = 116.5;
      this.playerYaw = 0; // Face south across Grande Patinoire de Noël
      this.cameraYaw = Math.PI;
    } else if (zoneId === 'nw-quarter') {
      tx = -102.5;
      tz = 36.0;
      this.playerYaw = -Math.PI * 0.68; // Face NW toward Chalet du Père Noël & Boulevard Étoile Polaire
      this.cameraYaw = Math.PI * 0.32;
    } else if (zoneId === 'ski-base') {
      tx = SKI_BASE_SPAWN.x;
      tz = SKI_BASE_SPAWN.z;
      this.playerYaw = SKI_BASE_SPAWN.yaw;
      this.cameraYaw = Math.PI * 0.5;
    } else if (zoneId === 'moto-park') {
      tx = MOTO_PARK_SPAWN.x;
      tz = MOTO_PARK_SPAWN.z;
      this.playerYaw = MOTO_PARK_SPAWN.yaw;
      this.cameraYaw = 0; // Face au Terrain de Ride Moto (Nord)
    } else if (zoneId === 'circuit') {
      tx = -3.4;
      tz = 126.4;
      this.playerYaw = Math.PI * 0.45; // À côté de la monoplace prêtée, tourné vers elle & le circuit
      this.cameraYaw = -Math.PI * 0.65;
    } else if (zoneId === 'airport') {
      tx = AIRPORT_SPAWN.x;
      tz = AIRPORT_SPAWN.z;
      this.playerYaw = AIRPORT_SPAWN.yaw;
      this.cameraYaw = -0.38; // Vue diagonale embrassant piste, avion, héliport, tour et hangar
    } else {
      const zone = WALKABLE_ZONES.find((z) => z.id === zoneId && !z.id.startsWith('corridor'));
      if (!zone) return false;
      tx = (zone.minX + zone.maxX) * 0.5;
      tz = (zone.minZ + zone.maxZ) * 0.5;
      if (zone.id === 'central') {
        tx = PLAYER_SPAWN.x;
        tz = PLAYER_SPAWN.z;
      } else if (zone.id === 'east') {
        tx = 32.0;
        tz = 0;
      } else if (zone.id === 'west') {
        tx = -32.0;
        tz = 0;
      } else if (zone.id === 'far-north') {
        tx = 0;
        tz = -50.2;
      }
    }

    const safe = resolveCircleObstacles(
      { x: tx, z: tz },
      PLAYER_RADIUS,
      ALL_STATIC_OBSTACLES,
      undefined,
      undefined,
      ALL_WALKABLE_ZONES,
    );
    this.playerPos.x = safe.x;
    this.playerPos.z = safe.z;
    const gy = getGroundYAt(safe.x, safe.z);
    this.player.root.position.set(safe.x, gy, safe.z);
    this.player.root.rotation.y = this.playerYaw;

    const outdoors = isOutdoorCityCoord(safe.x, safe.z) || isInAirportRegion(safe.x, safe.z) || isInSkiRegion(safe.x, safe.z);
    this.wasOutdoors = outdoors;
    this.cityWorld.setCasinoRoofVisible(outdoors);
    if (outdoors) {
      this.cameraPitch = 0.34;
      this.cameraDistance = 14.2;
    } else {
      this.cameraPitch = 0.72;
      this.cameraDistance = 9.4;
    }
    this.snapCameraRig(safe.x, safe.z);

    this.confetti.burst(safe.x, gy + 1.4, safe.z, 26);
    soundEngine.playTeleport();

    const roomLabel = getRoomLabelAt(this.playerPos);
    if (roomLabel !== this.lastRoomLabel) {
      this.lastRoomLabel = roomLabel;
      this.callbacks.onRoomChange?.(roomLabel);
    }
    this.emitMinimapSnapshot();
    this.renderer.render(this.scene, this.camera);
    return true;
  }

  private snapCameraRig(x: number, z: number): void {
    const activeCraft = this.activeAircraft ? this.getAircraftState(this.activeAircraft) : null;
    const gy = activeCraft ? activeCraft.y : this.skiState.active ? this.skiState.y : getGroundYAt(x, z);
    const isOutdoors =
      isOutdoorCityCoord(x, z) ||
      isInAirportRegion(x, z) ||
      isInSkiRegion(x, z) ||
      this.isRidingTrain ||
      Boolean(activeCraft);
    this.camRig = createCameraRigState(x, gy, z);
    const out = stepSpringArmCamera(this.camRig, {
      playerX: x,
      playerZ: z,
      groundY: gy,
      camGroundY: getGroundYAt,
      cameraYaw: this.cameraYaw,
      cameraPitch: this.cameraPitch,
      desiredDistance: this.cameraDistance,
      isDriving: this.isDrivingCar,
      isFlying: Boolean(activeCraft),
      isOutdoors,
      blockers: CAMERA_BLOCKERS,
      dt: 0.05,
    });
    this.camera.position.set(out.camX, out.camY, out.camZ);
    _camLookCurrent.set(out.focusX, out.focusY, out.focusZ);
    this.camera.lookAt(_camLookCurrent);
  }

  public triggerWinConfetti(boothId?: MiniGameId): void {
    const booth = BOOTHS.find((b) => b.id === boothId);
    if (booth) {
      this.confetti.burst(booth.x, 2.3, booth.z, 34);
    } else {
      this.confetti.burst(this.playerPos.x, 2.1, this.playerPos.z, 30);
    }
  }

  public markChestOpened(chestId: string): void {
    this.openedChestIds.add(chestId);
    this.hiddenChests.markOpened(chestId);
    const chest = HIDDEN_CHESTS.find((c) => c.id === chestId);
    if (chest) {
      this.confetti.burst(chest.x, 1.4, chest.z, 28);
    }
    if (this.lastNearestChestId === chestId) {
      this.lastNearestChestId = null;
      this.lastNearestChestDist = Infinity;
      this.callbacks.onNearestChestChange?.(null);
    }
  }

  public resetOpenedChests(): void {
    this.openedChestIds.clear();
    this.hiddenChests.resetAll();
    this.lastNearestChestId = null;
    this.lastNearestChestDist = Infinity;
    this.callbacks.onNearestChestChange?.(null);
  }

  public resetPlayerPosition(): void {
    if (this.activeAircraft) {
      this.exitAircraft(true);
    }
    if (this.isRidingTrain) {
      this.exitTrain(true);
    }
    this.exitSkiMode();
    this.iceVel.vx = 0;
    this.iceVel.vz = 0;
    this.isDrivingCar = false;
    if (this.playerCar) {
      this.scene.remove(this.playerCar.handle.root);
      this.playerCar.handle.dispose();
      this.playerCar = null;
    }
    if (this.loanerBoarded) {
      this.loanerBoarded = false;
      this.raceWorld.loanerCar.root.visible = true;
    }
    if (this.motoLoanerBoarded) {
      this.motoLoanerBoarded = false;
      this.motoParkWorld.loanerMoto.root.visible = true;
    }
    this.motoLastStuntText = null;
    this.motoLastStuntTimer = 0;
    this.hitRingIdsInJump.clear();
    this.resetRace();
    this.player.root.visible = true;
    this.syncDrivingHud(true);
    this.syncFlyingHud(true);
    this.syncTrainHud(true);
    this.playerPos.x = PLAYER_SPAWN.x;
    this.playerPos.z = PLAYER_SPAWN.z;
    this.playerYaw = PLAYER_SPAWN.rotationY;
    this.cameraYaw = 0;
    this.cameraPitch = 0.72;
    this.player.root.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.player.root.rotation.y = this.playerYaw;
    this.snapCameraRig(this.playerPos.x, this.playerPos.z);
    const roomLabel = getRoomLabelAt(this.playerPos);
    if (roomLabel !== this.lastRoomLabel) {
      this.lastRoomLabel = roomLabel;
      this.callbacks.onRoomChange?.(roomLabel);
    }
    this.emitMinimapSnapshot();
  }

  private emitMinimapSnapshot(): void {
    this.callbacks.onMinimapUpdate?.({
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      npcs: this.npcs.npcs.map((n) => ({ x: n.agent.x, z: n.agent.z })),
      cityCars: this.cityActors.cars.map((c) => ({ x: c.x, z: c.z })),
      trainPos: { x: this.trainState.locomotive.x, z: this.trainState.locomotive.z },
      playerCarPos: this.playerCar ? { x: this.playerCar.physics.x, z: this.playerCar.physics.z } : null,
      aircraft: [
        { kind: 'plane', x: this.planeState.x, z: this.planeState.z },
        { kind: 'helicopter', x: this.heliState.x, z: this.heliState.z },
        ...this.aiAircrafts.map((ai) => ({ id: ai.id, kind: ai.kind, x: ai.x, z: ai.z, isAi: true })),
      ],
      isFlying: Boolean(this.activeAircraft),
      nearestBoothId: this.lastNearestId,
      racers: this.raceAICars.map((ai) => ({
        x: ai.handle.root.position.x,
        z: ai.handle.root.position.z,
      })),
      nextGate:
        this.raceStatus === 'racing' || this.raceStatus === 'countdown'
          ? {
              x: TRACK_POINTS[GATE_TRACK_IDX[this.raceGateIdx]].x,
              z: TRACK_POINTS[GATE_TRACK_IDX[this.raceGateIdx]].z,
            }
          : null,
      skiRacers: isInSkiRegion(this.playerPos.x, this.playerPos.z)
        ? this.skiAiRacers.map((sr) => ({
            x: sr.x,
            z: sr.z,
            color: `#${sr.config.suitColor.toString(16).padStart(6, '0')}`,
          }))
        : undefined,
      skiNextCheckpoint:
        this.skiRaceStatus === 'racing' || this.skiRaceStatus === 'countdown'
          ? SKI_RACE_CHECKPOINTS[this.skiRaceCpIdx]
            ? { x: SKI_RACE_CHECKPOINTS[this.skiRaceCpIdx].x, z: SKI_RACE_CHECKPOINTS[this.skiRaceCpIdx].z }
            : null
          : null,
    });
  }

  public clearInputs(): void {
    this.keysHeld.clear();
    this.moveJoystick.x = 0;
    this.moveJoystick.y = 0;
    this.camJoystick.x = 0;
    this.camJoystick.y = 0;
    this.sprintJoystick = false;
    this.boostTouchHeld = false;
    this.flightVerticalTouch = 0;
    this.drivePedalThrottle = 0;
    this.driveSteerButton = 0;
    this.motoWheelieTouch = 0;
    this.motoFlipTouch = 0;
    this.motoSpinTouch = 0;
    this.motoJumpJustPressed = false;
    this.skiTouchGrab = false;
    this.skiTouchFlip = 0;
    this.skiTouchSpin = 0;
    this.skiJumpJustPressed = false;
    this.isDraggingCamera = false;
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.baseFov = aspect < 0.85 ? 58 : 48;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.render(this.scene, this.camera);
  };

  private triggerContextInteract(): void {
    if (this.activeAircraft) return;
    if (this.isRidingTrain) {
      this.callbacks.onOpenTrainModalRequest?.(this.trainState.stoppedStationId);
      return;
    }
    if (this.isDrivingCar) {
      // En voiture : la touche E lance le départ de course à la ligne
      if (this.isNearRaceStart()) {
        this.startRaceCountdown();
      }
      return;
    }
    if (this.skiState.active && isNearSkiRaceStart(this.playerPos.x, this.playerPos.z) && this.skiRaceStatus === 'idle') {
      this.startSkiRace();
      return;
    }
    const candidates: Array<{
      type: 'booth' | 'chest' | 'npc' | 'garage' | 'loaner' | 'moto-loaner' | 'shop' | 'aircraft' | 'train-station' | 'chairlift';
      dist: number;
    }> = [];
    if (this.lastNearestId) candidates.push({ type: 'booth', dist: this.lastNearestDist });
    if (this.lastNearestChestId) candidates.push({ type: 'chest', dist: this.lastNearestChestDist });
    if (this.lastNearGarage) candidates.push({ type: 'garage', dist: 0.4 });
    if (this.lastNearShop) candidates.push({ type: 'shop', dist: 0.42 });
    if (this.isNearMotoLoaner()) candidates.push({ type: 'moto-loaner', dist: 0.43 });
    if (this.isNearLoaner()) candidates.push({ type: 'loaner', dist: 0.45 });
    const nearAircraft = this.findNearestParkedAircraft();
    if (nearAircraft) candidates.push({ type: 'aircraft', dist: 0.44 });
    const nearStation = findNearestTrainStation(this.playerPos);
    if (nearStation) candidates.push({ type: 'train-station', dist: Math.min(0.46, nearStation.distance) });
    if (this.isNearChairlift()) candidates.push({ type: 'chairlift', dist: 0.47 });
    if (this.lastNearestNpcId) candidates.push({ type: 'npc', dist: this.lastNearestNpcDist + 0.35 });
    candidates.sort((a, b) => a.dist - b.dist);

    const best = candidates[0];
    if (!best) return;

    if (best.type === 'garage') {
      this.callbacks.onOpenGarageRequest?.();
      return;
    }
    if (best.type === 'aircraft' && nearAircraft) {
      this.boardAircraft(nearAircraft);
      return;
    }
    if (best.type === 'train-station' && nearStation) {
      this.callbacks.onOpenTrainModalRequest?.(nearStation.station.id);
      return;
    }
    if (best.type === 'chairlift') {
      this.warpToSkiSummit();
      return;
    }
    if (best.type === 'moto-loaner') {
      this.boardMotoLoaner();
      return;
    }
    if (best.type === 'loaner') {
      this.boardRaceLoaner();
      return;
    }
    if (best.type === 'shop' && this.lastNearShop) {
      this.callbacks.onOpenShopRequest?.(this.lastNearShop);
      return;
    }
    if (best.type === 'booth' && this.lastNearestId) {
      const booth = BOOTHS.find((b) => b.id === this.lastNearestId);
      if (booth) {
        this.callbacks.onInteractRequest(booth);
        return;
      }
    }
    if (best.type === 'chest' && this.lastNearestChestId) {
      const chest = HIDDEN_CHESTS.find((c) => c.id === this.lastNearestChestId);
      if (chest) {
        this.callbacks.onOpenChestRequest?.(chest);
        return;
      }
    }
    if (best.type === 'npc' && this.lastNearestNpcId) {
      const npc = this.npcs.npcs.find((n) => n.agent.id === this.lastNearestNpcId)?.agent;
      if (npc) {
        this.callbacks.onTalkNpcRequest?.(npc);
      }
    }
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.screenState !== 'playing') return;
    const code = e.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'KeyZ' ||
      code === 'KeyQ' ||
      code === 'KeyE' ||
      code === 'KeyC' ||
      code === 'KeyB' ||
      code === 'KeyR' ||
      code === 'KeyT' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight' ||
      code === 'ControlLeft' ||
      code === 'ControlRight' ||
      code === 'Space'
    ) {
      this.keysHeld.add(code);
    }

    if (code === 'Space' && !e.repeat && !this.movementBlocked && !this.isDrivingCar && !this.activeAircraft && !this.isRidingTrain) {
      e.preventDefault();
      if (this.skiState.active) {
        if (!this.skiState.airborne) {
          this.skiJumpJustPressed = true;
        }
      } else {
        this.triggerDash();
      }
    } else if (code === 'Space' && !e.repeat && !this.movementBlocked && this.isDrivingCar && this.playerCar?.config.style === 'moto') {
      e.preventDefault();
      if (!this.playerCar.physics.airborne) {
        this.motoJumpJustPressed = true;
      }
    } else if (code === 'Space' && (this.activeAircraft || this.skiState.active || this.isDrivingCar)) {
      e.preventDefault();
    }

    if (code === 'KeyE' && !e.repeat && !this.movementBlocked && !this.activeAircraft) {
      this.triggerContextInteract();
    }

    if (code === 'KeyF' && !e.repeat && !this.movementBlocked) {
      this.toggleBoardOrExitCar();
    }

    if (
      code === 'KeyR' &&
      !e.repeat &&
      !this.movementBlocked &&
      !this.isDrivingCar &&
      (this.skiState.active || isInSkiRegion(this.playerPos.x, this.playerPos.z))
    ) {
      this.warpToSkiSummit();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private onBlur = (): void => {
    this.clearInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.screenState !== 'playing' || this.movementBlocked) return;
    if (e.pointerType === 'touch') return;
    this.isDraggingCamera = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragMoved = false;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDraggingCamera || e.pointerType === 'touch') return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      this.dragMoved = true;
    }
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.cameraYaw -= dx * 0.006;
    const minPitch =
      isOutdoorCityCoord(this.playerPos.x, this.playerPos.z) ||
      isInAirportRegion(this.playerPos.x, this.playerPos.z) ||
      isInSkiRegion(this.playerPos.x, this.playerPos.z) ||
      this.isRidingTrain
        ? 0.24
        : 0.45;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.004, minPitch, 1.18);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    if (this.isDraggingCamera && !this.dragMoved && this.screenState === 'playing' && !this.movementBlocked) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);

      // Check booths first
      const boothRoots = this.boothsResult.booths.map((b) => b.root);
      const hits = this.raycaster.intersectObjects(boothRoots, true);
      if (hits.length > 0 && this.lastNearestId) {
        const hitObj = hits[0].object;
        const matched = this.boothsResult.booths.find((b) => {
          let cur: THREE.Object3D | null = hitObj;
          while (cur) {
            if (cur === b.root) return true;
            cur = cur.parent;
          }
          return false;
        });
        if (matched && matched.config.id === this.lastNearestId) {
          this.callbacks.onInteractRequest(matched.config);
          this.isDraggingCamera = false;
          return;
        }
      }

      // Check hidden chests
      const chestRoots = this.hiddenChests.chests.map((c) => c.root);
      const chestHits = this.raycaster.intersectObjects(chestRoots, true);
      if (chestHits.length > 0 && this.lastNearestChestId) {
        const hitObj = chestHits[0].object;
        const matchedChest = this.hiddenChests.chests.find((c) => {
          let cur: THREE.Object3D | null = hitObj;
          while (cur) {
            if (cur === c.root) return true;
            cur = cur.parent;
          }
          return false;
        });
        if (matchedChest && matchedChest.config.id === this.lastNearestChestId) {
          this.callbacks.onOpenChestRequest?.(matchedChest.config);
        }
      }
    }
    this.isDraggingCamera = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.screenState !== 'playing' || this.movementBlocked) return;
    const maxDist = this.activeAircraft
      ? 28.0
      : isOutdoorCityCoord(this.playerPos.x, this.playerPos.z) ||
          isInAirportRegion(this.playerPos.x, this.playerPos.z) ||
          isInSkiRegion(this.playerPos.x, this.playerPos.z) ||
          this.isRidingTrain
        ? 19.0
        : 15.0;
    this.cameraDistance = THREE.MathUtils.clamp(this.cameraDistance + e.deltaY * 0.005, 7.5, maxDist);
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
  }

  private getKeyboardMoveAxis(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('KeyZ') || this.keysHeld.has('ArrowUp')) y -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) y += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('KeyQ') || this.keysHeld.has('ArrowLeft')) x -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) x += 1;
    return { x, y };
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    for (let i = 0; i < this.room.chandeliers.length; i++) {
      this.room.chandeliers[i].rotation.z = Math.sin(this.elapsed * 0.9 + i) * 0.015;
    }

    this.confetti.update(dt);
    this.cityWorld.update(this.elapsed);
    this.mezzWorld.update(this.elapsed);
    this.raceWorld.update(this.elapsed);
    this.airportWorld.update(this.elapsed);
    stepTrain(this.trainState, dt);
    this.trainWorld.sync(this.trainState, this.elapsed, dt);
    this.skiWorld.update(this.elapsed);
    this.motoParkWorld.update(this.elapsed);

    const trainObs = sampleTrainEnvelope(this.trainState);

    if (this.screenState === 'title') {
      const tourAngle = this.elapsed * 0.16;
      _camDesired.set(
        Math.sin(tourAngle) * 8.4,
        5.2 + Math.sin(this.elapsed * 0.35) * 0.45,
        Math.cos(tourAngle) * 6.8,
      );
      _camTargetDesired.set(0, 1.35, -1.2);

      const damp = 1 - Math.exp(-3.5 * dt);
      this.camera.position.lerp(_camDesired, damp);
      _camLookCurrent.lerp(_camTargetDesired, damp);
      this.camera.lookAt(_camLookCurrent);

      this.cityWorld.setCasinoRoofVisible(false);
      this.npcs.update(dt, this.elapsed);
      this.cityActors.update(dt, this.elapsed, undefined, trainObs);
      this.hiddenChests.update(dt, this.elapsed, null);
      this.particles.update(dt, this.elapsed, 0, 0, false, false, false, 0);
      this.player.updateAnimation(dt, 0, 0, this.elapsed);
      updateBoothAnimations(this.boothsResult.booths, this.elapsed, null);
      for (const ai of this.aiAircrafts) {
        stepAiAircraft(ai, getGroundYAt(ai.x, ai.z), dt);
      }
      this.syncAircraftVisuals();
      return;
    }

    if (this.screenState === 'paused') {
      updateBoothAnimations(this.boothsResult.booths, this.elapsed, this.lastNearestId);
      this.hiddenChests.update(dt, this.elapsed, this.lastNearestChestId);
      return;
    }

    // --- Playing State ---
    if (this.dashCooldown > 0) {
      this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    }
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
    }

    let playerMoving = false;
    let isSprinting = false;

    if (this.skiLastResultTimer > 0) {
      this.skiLastResultTimer = Math.max(0, this.skiLastResultTimer - dt);
      if (this.skiLastResultTimer === 0) {
        this.skiLastResultText = null;
      }
    }
    if (this.motoLastStuntTimer > 0) {
      this.motoLastStuntTimer = Math.max(0, this.motoLastStuntTimer - dt);
      if (this.motoLastStuntTimer === 0) {
        this.motoLastStuntText = null;
      }
    }

    if (!this.movementBlocked) {
      if (Math.abs(this.camJoystick.x) > 0.04 || Math.abs(this.camJoystick.y) > 0.04) {
        this.cameraYaw -= this.camJoystick.x * 2.35 * dt;
        const minPitch =
          isOutdoorCityCoord(this.playerPos.x, this.playerPos.z) ||
          isInAirportRegion(this.playerPos.x, this.playerPos.z) ||
          isInSkiRegion(this.playerPos.x, this.playerPos.z) ||
          this.isRidingTrain ||
          this.activeAircraft
            ? 0.18
            : 0.45;
        this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + this.camJoystick.y * 1.1 * dt, minPitch, 1.18);
      }

      if (this.isRidingTrain) {
        // --- PASSAGER À BORD DU CANDY EXPRESS ---
        const pose = getTrainDeckPose(this.trainState, 0);
        this.playerPos.x = pose.x;
        this.playerPos.z = pose.z;
        this.playerYaw = pose.yaw;
        this.player.root.visible = true;
        this.player.root.position.set(pose.x, pose.y, pose.z);
        this.player.root.rotation.y = pose.yaw;
        this.player.bodyPivot.rotation.set(0, 0, 0);
        this.player.updateAnimation(dt, 0, 0, this.elapsed);
        playerMoving = this.trainState.speed > 0.5;
        if (!this.isDraggingCamera && Math.abs(this.camJoystick.x) < 0.05 && this.trainState.speed > 0.5) {
          const desiredCamYaw = pose.yaw + Math.PI * 0.85;
          let diff = desiredCamYaw - this.cameraYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.cameraYaw += diff * (1 - Math.exp(-2.4 * dt));
        }
      } else if (this.activeAircraft) {
        // --- PILOTAGE AVION OU HÉLICOPTÈRE ---
        const craft = this.getAircraftState(this.activeAircraft);
        const kb = this.getKeyboardMoveAxis();
        const rawSteer = Math.max(-1, Math.min(1, -(kb.x + this.moveJoystick.x)));
        const rawThrottle = Math.max(-1, Math.min(1, -(kb.y + this.moveJoystick.y)));
        const climbKey = this.keysHeld.has('Space') || this.keysHeld.has('KeyE');
        const descendKey =
          this.keysHeld.has('KeyC') || this.keysHeld.has('ControlLeft') || this.keysHeld.has('ControlRight');
        const verticalInput = this.flightVerticalTouch !== 0
          ? this.flightVerticalTouch
          : climbKey && !descendKey
            ? 1
            : descendKey && !climbKey
              ? -1
              : 0;
        const wantsBoost =
          this.keysHeld.has('ShiftLeft') ||
          this.keysHeld.has('ShiftRight') ||
          this.keysHeld.has('KeyB') ||
          this.sprintJoystick ||
          this.boostTouchHeld;

        stepAircraftPhysics(craft, {
          throttle: rawThrottle,
          steer: rawSteer,
          vertical: verticalInput,
          wantsBoost,
          groundY: getGroundYAt(craft.x, craft.z),
          dt,
        });
        isSprinting = craft.boostActive;

        this.playerPos.x = craft.x;
        this.playerPos.z = craft.z;
        this.playerYaw = craft.yaw;
        playerMoving = Math.abs(craft.forwardSpeed) > 0.5 || !craft.onGround;

        if (!this.isDraggingCamera && Math.abs(this.camJoystick.x) < 0.05) {
          const desiredCamYaw = craft.yaw + (craft.forwardSpeed >= -0.5 ? Math.PI : 0);
          let diff = desiredCamYaw - this.cameraYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.cameraYaw += diff * (1 - Math.exp(-3.2 * dt));
        }

        if (craft.boostActive && Math.random() < 0.45) {
          const fwdX = Math.sin(craft.yaw);
          const fwdZ = Math.cos(craft.yaw);
          this.confetti.burst(craft.x - fwdX * 3.4, craft.y + 1.2, craft.z - fwdZ * 3.4, 2);
        }
      } else if (this.isDrivingCar && this.playerCar) {
        // --- CONDUITE PÉDALES & BOUTONS + FIGURES MOTO + TERRAIN DE RIDE ---
        const car = this.playerCar;
        const phys = car.physics;
        const isMoto = car.config.style === 'moto';
        const kb = this.getKeyboardMoveAxis();
        const rawSteer = Math.max(-1, Math.min(1, -(kb.x + this.moveJoystick.x) + this.driveSteerButton));
        const rawThrottle = Math.max(-1, Math.min(1, -(kb.y + this.moveJoystick.y) + this.drivePedalThrottle));
        const handbrake = !isMoto && this.keysHeld.has('Space');
        const wantsBoost =
          this.keysHeld.has('ShiftLeft') ||
          this.keysHeld.has('ShiftRight') ||
          this.keysHeld.has('KeyB') ||
          this.sprintJoystick ||
          this.boostTouchHeld;
        const raceHoldsCar = this.raceStatus === 'countdown';

        const wheelieInput: -1 | 0 | 1 = !isMoto
          ? 0
          : this.motoWheelieTouch !== 0
            ? this.motoWheelieTouch
            : this.keysHeld.has('KeyR')
              ? 1
              : this.keysHeld.has('KeyC')
                ? -1
                : 0;
        const jumpPressed = isMoto && this.motoJumpJustPressed;
        this.motoJumpJustPressed = false;
        const flipInput = !isMoto
          ? 0
          : this.motoFlipTouch !== 0
            ? this.motoFlipTouch
            : this.keysHeld.has('KeyR')
              ? -1
              : this.keysHeld.has('KeyC')
                ? 1
                : 0;
        const spinInput = !isMoto
          ? 0
          : this.motoSpinTouch !== 0
            ? this.motoSpinTouch
            : this.keysHeld.has('KeyT') || this.keysHeld.has('Space')
              ? (rawSteer < -0.1 ? -1 : 1)
              : 0;

        const onGrassCircuit =
          this.raceStatus === 'racing' &&
          isInCircuitRegion(phys.x, phys.z) &&
          !isOnRaceTrack(phys.x, phys.z);
        const groundYHere = getGroundYAt(phys.x, phys.z);
        const slopePitchHere = isInMotoParkRegion(phys.x, phys.z) ? getMotoParkSlopePitch(phys.x, phys.z, phys.yaw) : 0;

        const stepRes = stepCarPhysics(phys, {
          throttle: raceHoldsCar ? 0 : rawThrottle,
          steer: raceHoldsCar ? 0 : rawSteer,
          handbrake: raceHoldsCar ? true : handbrake,
          wantsBoost: raceHoldsCar ? false : wantsBoost,
          maxSpeed: car.config.maxSpeed,
          accel: car.config.accel,
          turnSpeed: car.config.turnSpeed,
          speedLimit: onGrassCircuit ? 9.5 : undefined,
          isMoto,
          groundY: groundYHere,
          groundSlopePitch: slopePitchHere,
          wheelieInput,
          jumpPressed,
          flipInput,
          spinInput,
          dt,
        });
        car.isDrifting = stepRes.isDrifting;
        isSprinting = phys.boostActive;

        const stepDist = Math.hypot(stepRes.moveX, stepRes.moveZ);
        const subSteps = Math.max(1, Math.ceil(stepDist / 0.3));
        let cx = phys.x;
        let cz = phys.z;
        for (let s = 0; s < subSteps; s++) {
          const next = resolveCircleObstacles(
            { x: cx + stepRes.moveX / subSteps, z: cz + stepRes.moveZ / subSteps },
            isMoto ? 0.95 : 1.28,
            ALL_STATIC_OBSTACLES,
            undefined,
            undefined,
            [...CITY_DRIVABLE_ZONES, ...DRIVE_ZONES],
          );
          cx = next.x;
          cz = next.z;
        }

        // Séparation douce avec le trafic urbain (au sol)
        if (!phys.airborne) {
          for (let i = 0; i < this.cityActors.cars.length; i++) {
            const tc = this.cityActors.cars[i];
            const dx = cx - tc.x;
            const dz = cz - tc.z;
            const dist = Math.hypot(dx, dz);
            if (dist > 0.001 && dist < 2.6) {
              const push = (2.6 - dist) * 0.6;
              cx += (dx / dist) * push;
              cz += (dz / dist) * push;
              phys.speed *= 0.85;
              phys.lateralSpeed *= 0.6;
            }
          }
        }

        // Collision solide entre le véhicule du joueur et la rame du Candy Express
        for (let t = 0; t < trainObs.length; t++) {
          const tb = trainObs[t];
          const dx = cx - tb.x;
          const dz = cz - tb.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.001 && dist < 2.55) {
            const push = 2.55 - dist;
            cx += (dx / dist) * push;
            cz += (dz / dist) * push;
            phys.speed *= 0.45;
            phys.lateralSpeed *= 0.4;
          }
        }

        const moved = Math.hypot(cx - phys.x, cz - phys.z);
        if (stepDist > 0.04 && moved < stepDist * 0.4) {
          phys.speed *= this.raceStatus === 'racing' ? 0.68 : 0.55;
          phys.lateralSpeed *= 0.4;
        }

        phys.x = cx;
        phys.z = cz;
        if (!phys.airborne) {
          phys.y = getGroundYAt(phys.x, phys.z);
        }

        // Passage dans les anneaux stunt aériens du Terrain de Ride Moto
        if (isMoto && phys.airborne) {
          for (let r = 0; r < MOTO_PARK_RINGS.length; r++) {
            const ring = MOTO_PARK_RINGS[r];
            if (!this.hitRingIdsInJump.has(ring.id)) {
              const distRing = Math.hypot(phys.x - ring.x, phys.y + 0.8 - ring.y, phys.z - ring.z);
              if (distRing <= ring.radius + 1.15) {
                this.hitRingIdsInJump.add(ring.id);
                const msg = 'Anneau Aérien ! (+25 bonbons)';
                soundEngine.playPickup();
                this.confetti.burst(ring.x, ring.y, ring.z, 22);
                this.motoLastStuntText = msg;
                this.motoLastStuntTimer = 2.8;
                this.callbacks.onMotoBonus?.(25, msg);
              }
            }
          }
        } else if (!phys.airborne) {
          this.hitRingIdsInJump.clear();
        }

        if (stepRes.stuntBonbons > 0 && stepRes.stuntSummary) {
          soundEngine.playWin(stepRes.stuntBonbons >= 45);
          this.confetti.burst(phys.x, phys.y + 1.2, phys.z, 24);
          this.motoLastStuntText = stepRes.stuntSummary;
          this.motoLastStuntTimer = 3.0;
          this.callbacks.onMotoBonus?.(stepRes.stuntBonbons, stepRes.stuntSummary);
        } else if (stepRes.crashed && stepRes.stuntSummary) {
          soundEngine.playLoss();
          this.motoLastStuntText = stepRes.stuntSummary;
          this.motoLastStuntTimer = 2.4;
        }

        car.handle.root.position.set(phys.x, phys.y, phys.z);
        car.handle.root.rotation.y = phys.yaw;
        car.handle.bodyGroup.position.y = !phys.airborne && isMoto ? Math.abs(Math.sin(phys.wheeliePitch)) * 0.36 : 0;
        car.handle.bodyGroup.rotation.set(phys.bodyPitch, phys.airYawSpin, phys.bodyRoll);
        for (let w = 0; w < car.handle.wheels.length; w++) {
          car.handle.wheels[w].rotation.x = phys.wheelPhase;
        }
        for (let f = 0; f < car.handle.boostFlames.length; f++) {
          car.handle.boostFlames[f].visible = phys.boostActive;
          if (phys.boostActive) {
            car.handle.boostFlames[f].scale.setScalar(0.85 + Math.sin(this.elapsed * 30 + f) * 0.25);
          }
        }

        this.playerPos.x = phys.x;
        this.playerPos.z = phys.z;
        this.playerYaw = phys.yaw;
        playerMoving = Math.abs(phys.speed) > 0.4 || phys.airborne;

        if (!this.isDraggingCamera && Math.abs(this.camJoystick.x) < 0.05 && Math.abs(phys.speed) > 1.0) {
          const desiredCamYaw = phys.yaw + (phys.speed >= 0 ? Math.PI : 0);
          let diff = desiredCamYaw - this.cameraYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.cameraYaw += diff * (1 - Math.exp(-3.4 * dt));
        }

        if ((phys.boostActive || stepRes.isDrifting) && Math.random() < (phys.boostActive ? 0.48 : 0.22)) {
          const dirX = Math.sin(phys.yaw);
          const dirZ = Math.cos(phys.yaw);
          this.confetti.burst(phys.x - dirX * 1.95, phys.y + 0.48, phys.z - dirZ * 1.95, phys.boostActive ? 3 : 1);
        }
      } else {
        // Auto-équipement des skis sur la piste du Mont Bonbon
        if (!this.skiState.active && isOnSkiRun(this.playerPos.x, this.playerPos.z) && this.playerPos.x <= -170.8) {
          this.enterSkiMode(this.playerPos.x, this.playerPos.z, this.playerYaw);
        }

        if (this.skiState.active) {
          // Retour sur le sentier plat Est => retire automatiquement les skis
          if (this.playerPos.x > -168.5 && this.playerPos.z >= 92 && this.playerPos.z <= 112 && !this.skiState.airborne) {
            this.exitSkiMode();
          }
        }

        if (this.skiState.active) {
          // --- DESCENTE À SKI & FIGURES AÉRIENNES ---
          const kb = this.getKeyboardMoveAxis();
          const steerInput = Math.max(-1, Math.min(1, -(kb.x + this.moveJoystick.x) + this.skiTouchSpin));
          const throttleInput = Math.max(-1, Math.min(1, kb.y + this.moveJoystick.y + this.skiTouchFlip));
          const tuckHeld =
            this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') || this.sprintJoystick;
          const grabHeld = this.keysHeld.has('Space') || this.skiTouchGrab;
          const jumpNow = this.skiJumpJustPressed;
          this.skiJumpJustPressed = false;

          const skiRes = stepSkiPhysics(this.skiState, {
            steer: steerInput,
            throttle: throttleInput,
            tuck: tuckHeld,
            jumpOrGrab: grabHeld,
            jumpJustPressed: jumpNow,
            raceHold: this.skiRaceStatus === 'countdown',
            dt,
          });

          // Résolution d'obstacles au chalet & pylônes sans bloquer les virages
          if (!this.skiState.airborne) {
            const safe = resolveCircleObstacles(
              { x: this.skiState.x, z: this.skiState.z },
              PLAYER_RADIUS,
              ALL_STATIC_OBSTACLES,
              undefined,
              undefined,
              ALL_WALKABLE_ZONES,
            );
            this.skiState.x = safe.x;
            this.skiState.z = safe.z;
          }

          this.playerPos.x = this.skiState.x;
          this.playerPos.z = this.skiState.z;
          this.playerYaw = this.skiState.yaw;

          if (skiRes.landedBonbons > 0 && skiRes.landedSummary) {
            soundEngine.playWin(skiRes.landedBonbons >= 60);
            this.confetti.burst(this.skiState.x, this.skiState.y + 1.2, this.skiState.z, 28);
            const msg = `${skiRes.landedSummary} · +${skiRes.landedBonbons} bonbons !`;
            this.skiLastResultText = msg;
            this.skiLastResultTimer = 3.2;
            this.callbacks.onSkiBonus?.(skiRes.landedBonbons, msg);
          } else if (skiRes.crashed) {
            soundEngine.playLoss();
            this.skiLastResultText = 'Chute à la réception !';
            this.skiLastResultTimer = 2.4;
          }
          if (skiRes.gateReward > 0 && skiRes.gateLabel) {
            soundEngine.playPickup();
            this.confetti.burst(this.skiState.x, this.skiState.y + 1.0, this.skiState.z, 12);
            this.skiLastResultText = skiRes.gateLabel;
            this.skiLastResultTimer = 2.0;
            this.callbacks.onSkiBonus?.(skiRes.gateReward, skiRes.gateLabel);
          }
          if (skiRes.sweepBonus > 0) {
            soundEngine.playWin(true);
            this.confetti.burst(this.skiState.x, this.skiState.y + 1.4, this.skiState.z, 36);
            const sweepMsg = `Grand Chelem Slalom · +${skiRes.sweepBonus} bonbons !`;
            this.skiLastResultText = sweepMsg;
            this.skiLastResultTimer = 3.5;
            this.callbacks.onSkiBonus?.(skiRes.sweepBonus, sweepMsg);
          }

          this.player.root.position.set(this.skiState.x, this.skiState.y, this.skiState.z);
          this.player.root.rotation.y = this.skiState.yaw;
          if (this.skiState.airborne) {
            this.player.bodyPivot.rotation.set(this.skiState.airPitch, this.skiState.airSpin, 0);
          } else {
            this.player.bodyPivot.rotation.set(0, 0, 0);
          }
          const skiSpeed = Math.hypot(this.skiState.vx, this.skiState.vz);
          playerMoving = skiSpeed > 0.35 || this.skiState.airborne;
          isSprinting = this.skiState.tuckActive || skiSpeed > 18;
          this.player.updateAnimation(dt, this.skiState.airborne ? 0 : Math.min(1, skiSpeed / 12), 0, this.elapsed);

          if (!this.isDraggingCamera && Math.abs(this.camJoystick.x) < 0.05 && skiSpeed > 1.2) {
            const desiredCamYaw = Math.PI - this.skiState.yaw * 0.35;
            let diff = desiredCamYaw - this.cameraYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            this.cameraYaw += diff * (1 - Math.exp(-3.0 * dt));
          }
        } else {
          // --- DÉPLACEMENT À PIED + PATINOIRE GLISSANTE ---
          const kb = this.getKeyboardMoveAxis();
          let inputX = kb.x + this.moveJoystick.x;
          let inputY = kb.y + this.moveJoystick.y;
          const inputLen = Math.hypot(inputX, inputY);
          if (inputLen > 1) {
            inputX /= inputLen;
            inputY /= inputLen;
          }

          const moveMag = Math.min(1, Math.hypot(inputX, inputY));
          const wantsSprint =
            this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') || this.sprintJoystick;

          if (wantsSprint && moveMag > 0.08 && !this.sprintExhausted && this.stamina > 0.5) {
            isSprinting = true;
            const drainMultFoot = this.buffs.sprintDrainUntil > this.elapsed ? this.buffs.sprintDrainMult : 1;
            this.stamina = Math.max(0, this.stamina - 28 * dt * drainMultFoot);
            if (this.stamina <= 0.1) {
              this.sprintExhausted = true;
            }
          } else {
            this.stamina = Math.min(100, this.stamina + 20 * dt);
            if (this.sprintExhausted && this.stamina >= 25) {
              this.sprintExhausted = false;
            }
          }

          const onIce = isOnIceRink(this.playerPos.x, this.playerPos.z);
          if (onIce) {
            // Amorce l'élan initial lorsqu'on arrive sur la patinoire
            if (!this.wasOnIce && this.currentSpeed > 0.5) {
              this.iceVel.vx = Math.sin(this.playerYaw) * this.currentSpeed;
              this.iceVel.vz = Math.cos(this.playerYaw) * this.currentSpeed;
            }
            let dirX = 0;
            let dirZ = 0;
            if (this.dashTimer > 0) {
              dirX = this.dashDirX;
              dirZ = this.dashDirZ;
              this.iceVel.vx = dirX * 16.5;
              this.iceVel.vz = dirZ * 16.5;
            } else if (moveMag > 0.06) {
              const cosY = Math.cos(this.cameraYaw);
              const sinY = Math.sin(this.cameraYaw);
              const wx = inputX * cosY + inputY * sinY;
              const wz = -inputX * sinY + inputY * cosY;
              const wl = Math.hypot(wx, wz) || 1;
              dirX = wx / wl;
              dirZ = wz / wl;
            }
            stepIceSkatingVelocity(this.iceVel, dirX, dirZ, moveMag > 0.06, isSprinting, dt);

            const stepX = this.iceVel.vx * dt;
            const stepZ = this.iceVel.vz * dt;
            const stepLen = Math.hypot(stepX, stepZ);
            if (stepLen > 0.001) {
              const prevX = this.playerPos.x;
              const prevZ = this.playerPos.z;
              const subSteps = Math.max(1, Math.ceil(stepLen / 0.25));
              let curX = prevX;
              let curZ = prevZ;
              for (let s = 0; s < subSteps; s++) {
                const resolved = resolveCircleObstacles(
                  { x: curX + stepX / subSteps, z: curZ + stepZ / subSteps },
                  PLAYER_RADIUS,
                  ALL_STATIC_OBSTACLES,
                  undefined,
                  undefined,
                  ALL_WALKABLE_ZONES,
                );
                curX = resolved.x;
                curZ = resolved.z;
              }
              const actualDx = curX - prevX;
              const actualDz = curZ - prevZ;
              const actualDist = Math.hypot(actualDx, actualDz);
              if (actualDist < stepLen * 0.35) {
                if (Math.abs(actualDx) < Math.abs(stepX) * 0.3) this.iceVel.vx *= -0.2;
                if (Math.abs(actualDz) < Math.abs(stepZ) * 0.3) this.iceVel.vz *= -0.2;
              }
              this.playerPos.x = curX;
              this.playerPos.z = curZ;
              this.currentSpeed = Math.hypot(this.iceVel.vx, this.iceVel.vz);
              playerMoving = actualDist > 0.004;

              if (this.currentSpeed > 0.45) {
                const targetYaw = Math.atan2(this.iceVel.vx, this.iceVel.vz);
                let angleDiff = targetYaw - this.playerYaw;
                while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
                while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
                this.playerYaw += angleDiff * (1 - Math.exp(-8 * dt));
              }

              const groundY = getGroundYAt(this.playerPos.x, this.playerPos.z);
              this.player.root.position.set(this.playerPos.x, groundY, this.playerPos.z);
              this.player.root.rotation.y = this.playerYaw;
              this.player.bodyPivot.rotation.set(0, 0, Math.sin(this.elapsed * 3.5) * Math.min(0.08, this.currentSpeed * 0.006));
              this.player.updateAnimation(dt, Math.min(0.75, this.currentSpeed * 0.06), actualDist * 0.35, this.elapsed);
            } else {
              this.currentSpeed = 0;
              this.player.bodyPivot.rotation.set(0, 0, 0);
              this.player.updateAnimation(dt, 0, 0, this.elapsed);
            }
          } else {
            this.iceVel.vx = 0;
            this.iceVel.vz = 0;
            this.player.bodyPivot.rotation.set(0, 0, 0);

            const speedMult = this.buffs.speedUntil > this.elapsed ? this.buffs.speedMult : 1;
            const maxSpeed = (this.dashTimer > 0 ? 19.5 : isSprinting ? 12.2 : 7.6) * speedMult;

            if (this.dashTimer > 0 || moveMag > 0.06) {
              if (this.dashTimer > 0) {
                _moveDir.set(this.dashDirX, 0, this.dashDirZ).normalize();
              } else {
                const cosY = Math.cos(this.cameraYaw);
                const sinY = Math.sin(this.cameraYaw);
                const worldX = inputX * cosY + inputY * sinY;
                const worldZ = -inputX * sinY + inputY * cosY;
                _moveDir.set(worldX, 0, worldZ).normalize();
              }

              const prevX = this.playerPos.x;
              const prevZ = this.playerPos.z;

              const targetSpeed = this.dashTimer > 0 ? maxSpeed : maxSpeed * moveMag;
              this.currentSpeed = THREE.MathUtils.lerp(this.currentSpeed, targetSpeed, 1 - Math.exp(-16 * dt));

              const totalStep = this.currentSpeed * dt;
              const subSteps = Math.max(1, Math.ceil(totalStep / 0.25));
              const subStepDist = totalStep / subSteps;
              let curX = prevX;
              let curZ = prevZ;
              for (let s = 0; s < subSteps; s++) {
                const resolved = resolveCircleObstacles(
                  {
                    x: curX + _moveDir.x * subStepDist,
                    z: curZ + _moveDir.z * subStepDist,
                  },
                  PLAYER_RADIUS,
                  ALL_STATIC_OBSTACLES,
                  undefined,
                  undefined,
                  ALL_WALKABLE_ZONES,
                );
                curX = resolved.x;
                curZ = resolved.z;
              }

              for (let t = 0; t < trainObs.length; t++) {
                const tb = trainObs[t];
                const tdx = curX - tb.x;
                const tdz = curZ - tb.z;
                const distT = Math.hypot(tdx, tdz);
                if (distT > 0.001 && distT < 1.85) {
                  const push = 1.85 - distT;
                  curX += (tdx / distT) * push;
                  curZ += (tdz / distT) * push;
                }
              }

              const actualDist = Math.hypot(curX - prevX, curZ - prevZ);
              this.playerPos.x = curX;
              this.playerPos.z = curZ;
              playerMoving = actualDist > 0.008;

              const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
              let angleDiff = targetYaw - this.playerYaw;
              while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
              while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
              this.playerYaw += angleDiff * (1 - Math.exp(-15 * dt));

              const groundY = getGroundYAt(this.playerPos.x, this.playerPos.z);
              this.player.root.position.set(this.playerPos.x, groundY, this.playerPos.z);
              this.player.root.rotation.y = this.playerYaw;
              this.player.updateAnimation(
                dt,
                Math.min(1.35, actualDist / Math.max(0.001, 7.6 * dt)),
                actualDist,
                this.elapsed,
              );

              if (actualDist > 0.015) {
                soundEngine.playFootstep();
              }
            } else {
              this.currentSpeed = THREE.MathUtils.lerp(this.currentSpeed, 0, 1 - Math.exp(-14 * dt));
              this.player.updateAnimation(dt, 0, 0, this.elapsed);
            }
          }
          this.wasOnIce = onIce;
        }
      }
    } else {
      this.stamina = Math.min(100, this.stamina + 22 * dt);
      if (this.isRidingTrain) {
        const pose = getTrainDeckPose(this.trainState, 0);
        this.playerPos.x = pose.x;
        this.playerPos.z = pose.z;
        this.playerYaw = pose.yaw;
        this.player.root.position.set(pose.x, pose.y, pose.z);
        this.player.root.rotation.y = pose.yaw;
        this.player.updateAnimation(dt, 0, 0, this.elapsed);
      } else if (this.activeAircraft) {
        const craft = this.getAircraftState(this.activeAircraft);
        stepAircraftPhysics(craft, {
          throttle: 0,
          steer: 0,
          vertical: 0,
          wantsBoost: false,
          groundY: getGroundYAt(craft.x, craft.z),
          dt,
        });
      } else if (this.playerCar && this.isDrivingCar) {
        this.playerCar.physics.speed = THREE.MathUtils.lerp(this.playerCar.physics.speed, 0, 1 - Math.exp(-6 * dt));
        this.playerCar.physics.boostActive = false;
      } else {
        this.player.updateAnimation(dt, 0, 0, this.elapsed);
      }
    }

    // Fait tourner doucement les hélices/rotors des aéronefs garés ou pilotés et synchronise leurs meshes
    if (this.activeAircraft !== 'plane') {
      this.planeState.rotorPhase += 1.2 * dt;
    }
    if (this.activeAircraft !== 'helicopter') {
      this.heliState.rotorPhase += 1.8 * dt;
    }
    for (const ai of this.aiAircrafts) {
      stepAiAircraft(ai, getGroundYAt(ai.x, ai.z), dt);
    }
    this.syncAircraftVisuals();

    this.npcs.update(dt, this.elapsed, this.talkingNpcId, this.playerPos);
    for (const npcItem of this.npcs.npcs) {
      const dist = Math.hypot(this.playerPos.x - npcItem.agent.x, this.playerPos.z - npcItem.agent.z);
      if (dist <= 5.5) {
        const lastT = this.lastNpcMurmurTimes.get(npcItem.agent.id) ?? 0;
        if (this.elapsed - lastT > 9.5) {
          this.lastNpcMurmurTimes.set(npcItem.agent.id, this.elapsed);
          soundEngine.playNpcMurmur(npcItem.agent.id);
        }
      }
    }
    this.cityActors.update(dt, this.elapsed, this.playerPos, trainObs);
    const snowCraft = this.activeAircraft ? this.getAircraftState(this.activeAircraft) : null;
    const snowOutdoors =
      isOutdoorCityCoord(this.playerPos.x, this.playerPos.z) ||
      isInAirportRegion(this.playerPos.x, this.playerPos.z) ||
      isInSkiRegion(this.playerPos.x, this.playerPos.z) ||
      this.isRidingTrain ||
      Boolean(snowCraft);
    this.particles.update(
      dt,
      this.elapsed,
      this.playerPos.x,
      this.playerPos.z,
      playerMoving,
      isSprinting || this.dashTimer > 0,
      snowOutdoors,
      snowCraft ? snowCraft.y : this.skiState.active ? this.skiState.y : 0,
    );

    const collectedPickups = this.candyPickups.update(dt, this.elapsed, this.playerPos);
    for (let i = 0; i < collectedPickups.length; i++) {
      const pk = collectedPickups[i];
      soundEngine.playPickup();
      this.confetti.burst(pk.x, 0.9, pk.z, 14);
      this.callbacks.onPickupCollected?.(pk);
    }

    const roomLabel = getRoomLabelAt(this.playerPos);
    if (roomLabel !== this.lastRoomLabel) {
      this.lastRoomLabel = roomLabel;
      this.callbacks.onRoomChange?.(roomLabel);
    }

    const nearGarage = !this.isDrivingCar && isNearGarage(this.playerPos);
    if (nearGarage !== this.lastNearGarage) {
      this.lastNearGarage = nearGarage;
      this.callbacks.onNearGarageChange?.(nearGarage);
    }

    const nearShop = !this.isDrivingCar ? findNearestShop(this.playerPos) : null;
    const nearShopName = nearShop?.shop.id ?? '';
    if (nearShopName !== this.lastNearShopSig) {
      this.lastNearShopSig = nearShopName;
      this.lastNearShop = nearShop?.shop ?? null;
      this.callbacks.onNearShopChange?.(this.lastNearShop);
    }

    this.updateRace(dt);
    this.updateSkiRace(dt);
    this.emitCircuitNear();

    const nearest = findNearestBooth(this.playerPos, BOOTHS);
    const nearestId = nearest ? nearest.booth.id : null;
    this.lastNearestDist = nearest ? nearest.distance : Infinity;
    if (nearestId !== this.lastNearestId) {
      this.lastNearestId = nearestId;
      this.callbacks.onNearestBoothChange(nearest ? nearest.booth : null);
    }

    const nearestChest = findNearestHiddenChest(this.playerPos, HIDDEN_CHESTS, this.openedChestIds);
    const nearestChestId = nearestChest ? nearestChest.chest.id : null;
    this.lastNearestChestDist = nearestChest ? nearestChest.distance : Infinity;
    if (nearestChestId !== this.lastNearestChestId) {
      this.lastNearestChestId = nearestChestId;
      this.callbacks.onNearestChestChange?.(nearestChest ? nearestChest.chest : null);
    }

    const nearestNpc = findNearestNpc(
      this.playerPos,
      this.npcs.npcs.map((n) => n.agent),
    );
    const nearestNpcId = nearestNpc ? nearestNpc.agent.id : null;
    this.lastNearestNpcDist = nearestNpc ? nearestNpc.distance : Infinity;
    if (nearestNpcId !== this.lastNearestNpcId) {
      this.lastNearestNpcId = nearestNpcId;
      this.callbacks.onNearestNpcChange?.(nearestNpc ? nearestNpc.agent : null);
    }

    updateBoothAnimations(this.boothsResult.booths, this.elapsed, this.lastNearestId);
    this.hiddenChests.update(dt, this.elapsed, this.lastNearestChestId);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this.syncDrivingHud(false);
      this.syncFlyingHud(false);
      this.syncTrainHud(false);
      this.syncSkiHud(false);
      this.callbacks.onMovementHudUpdate?.({
        stamina: Math.round(this.stamina),
        dashCooldownRatio: Math.max(0, Math.min(1, this.dashCooldown / 1.35)),
        isSprinting,
      });
    }

    this.minimapTimer += dt;
    if (this.minimapTimer >= 0.08) {
      this.minimapTimer = 0;
      this.emitMinimapSnapshot();
    }

    // Speed-responsive FOV kick (sprint, dash, Nitro Boost, postcombustion avion)
    const desiredFov =
      this.baseFov +
      (this.activeAircraft && isSprinting
        ? 7.5
        : this.isDrivingCar && isSprinting
          ? 6.0
          : this.dashTimer > 0 || (this.skiState.active && isSprinting)
            ? 5.5
            : isSprinting
              ? 3.5
              : 0);
    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, desiredFov, 1 - Math.exp(-8 * dt));
      this.camera.updateProjectionMatrix();
    }

    // Smooth indoor/outdoor sky, fog, framing, and directional shadow target
    const activeCraft = this.activeAircraft ? this.getAircraftState(this.activeAircraft) : null;
    const isOutdoors =
      isOutdoorCityCoord(this.playerPos.x, this.playerPos.z) ||
      isInAirportRegion(this.playerPos.x, this.playerPos.z) ||
      isInSkiRegion(this.playerPos.x, this.playerPos.z) ||
      this.isRidingTrain ||
      Boolean(activeCraft);

    // Toit enneigé visible dès qu'on est dehors, en ville, en train, en avion ou sur la piste de ski
    this.cityWorld.setCasinoRoofVisible(isOutdoors);

    if (isOutdoors !== this.wasOutdoors) {
      this.wasOutdoors = isOutdoors;
      if (isOutdoors) {
        this.cameraPitch = Math.min(this.cameraPitch, 0.36);
        this.cameraDistance = Math.max(this.cameraDistance, 13.8);
      } else {
        this.cameraPitch = Math.max(this.cameraPitch, 0.72);
        this.cameraDistance = Math.min(this.cameraDistance, 11.4);
      }
    }

    const envDamp = 1 - Math.exp(-4.0 * dt);
    const bgColor = this.scene.background as THREE.Color;
    bgColor.lerp(isOutdoors ? _outdoorSkyColor : _indoorSkyColor, envDamp);
    this.sceneFog.color.copy(bgColor);
    const onSki = isInSkiRegion(this.playerPos.x, this.playerPos.z);
    const targetFogDensity = activeCraft || onSki ? 0.0020 : isOutdoors ? 0.0036 : 0.011;
    this.sceneFog.density = THREE.MathUtils.lerp(this.sceneFog.density, targetFogDensity, envDamp);
    this.hemiLight.color.lerp(isOutdoors ? _outdoorHemiSky : _indoorHemiSky, envDamp);
    this.hemiLight.groundColor.lerp(isOutdoors ? _outdoorHemiGround : _indoorHemiGround, envDamp);
    const targetHemiInt = this.isSoftwareGl ? 1.38 : isOutdoors ? 1.42 : 1.0;
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, targetHemiInt, envDamp);

    const targetGroundY = activeCraft
      ? activeCraft.y
      : this.skiState.active
        ? this.skiState.y
        : this.isRidingTrain
          ? 0.92
          : getGroundYAt(this.playerPos.x, this.playerPos.z);
    this.keyLight.target.position.set(this.playerPos.x, targetGroundY, this.playerPos.z);
    this.keyLight.position.set(this.playerPos.x + 14, targetGroundY + (isOutdoors ? 28 : 18), this.playerPos.z + 12);
    this.keyLight.target.updateMatrixWorld();

    const camOut = stepSpringArmCamera(this.camRig, {
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      groundY: targetGroundY,
      camGroundY: getGroundYAt,
      cameraYaw: this.cameraYaw,
      cameraPitch: this.cameraPitch,
      desiredDistance: this.cameraDistance,
      isDriving: this.isDrivingCar || this.isRidingTrain || this.skiState.active,
      isFlying: Boolean(activeCraft),
      isOutdoors,
      blockers: CAMERA_BLOCKERS,
      dt,
    });

    this.camera.position.set(camOut.camX, camOut.camY, camOut.camZ);
    _camLookCurrent.set(camOut.focusX, camOut.focusY, camOut.focusZ);
    this.camera.lookAt(_camLookCurrent);

    // Spatialized continuous engine / train / aircraft / ski audio mix
    let nearestAiCarDist = Infinity;
    let nearestAiCarSpeed = 0;
    for (let i = 0; i < this.cityActors.cars.length; i++) {
      const tc = this.cityActors.cars[i];
      const d = Math.hypot(tc.x - this.playerPos.x, tc.z - this.playerPos.z);
      if (d < nearestAiCarDist) {
        nearestAiCarDist = d;
        nearestAiCarSpeed = 8.5;
      }
    }
    let nearestCarriageDist = Infinity;
    for (let i = 0; i < trainObs.length; i++) {
      const d = Math.hypot(trainObs[i].x - this.playerPos.x, trainObs[i].z - this.playerPos.z);
      if (d < nearestCarriageDist) nearestCarriageDist = d;
    }
    const heliDist = Math.hypot(
      this.heliState.x - this.playerPos.x,
      (this.heliState.y - targetGroundY),
      this.heliState.z - this.playerPos.z,
    );
    const planeDist = Math.hypot(
      this.planeState.x - this.playerPos.x,
      (this.planeState.y - targetGroundY),
      this.planeState.z - this.playerPos.z,
    );

    soundEngine.updateWorldAudio({
      muted: soundEngine.isMuted(),
      playing: this.screenState === 'playing',
      listener: { x: this.playerPos.x, y: targetGroundY, z: this.playerPos.z },
      playerCar: {
        driving: this.isDrivingCar && Boolean(this.playerCar),
        speed: this.playerCar ? Math.abs(this.playerCar.physics.speed) : 0,
        maxSpeed: this.playerCar ? this.playerCar.config.maxSpeed : 20,
        boostActive: Boolean(this.playerCar?.physics.boostActive),
        drifting: Boolean(this.playerCar?.isDrifting),
      },
      nearestAiCarDist,
      nearestAiCarSpeed,
      train: {
        riding: this.isRidingTrain,
        speed: this.trainState.speed,
        nearestCarriageDist,
      },
      activeHelicopter: {
        active: this.activeAircraft === 'helicopter',
        forwardSpeed: this.heliState.forwardSpeed,
        verticalSpeed: this.heliState.verticalSpeed,
        onGround: this.heliState.onGround,
        boostActive: this.heliState.boostActive,
      },
      nearestAmbientHeli:
        this.activeAircraft !== 'helicopter'
          ? { dist: heliDist, airborne: !this.heliState.onGround, speed: Math.abs(this.heliState.forwardSpeed) }
          : null,
      activePlane: {
        active: this.activeAircraft === 'plane',
        forwardSpeed: this.planeState.forwardSpeed,
        maxSpeed: this.planeState.config.maxForwardSpeed,
        onGround: this.planeState.onGround,
        boostActive: this.planeState.boostActive,
      },
      nearestAmbientPlane:
        this.activeAircraft !== 'plane'
          ? { dist: planeDist, airborne: !this.planeState.onGround, speed: Math.abs(this.planeState.forwardSpeed) }
          : null,
      skiing: {
        active: this.skiState.active,
        airborne: this.skiState.airborne,
        speed: Math.hypot(this.skiState.vx, this.skiState.vz),
        carving: Math.abs(this.skiState.vx) > 2.2,
      },
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 16);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const maxDt = this.isSoftwareGl ? 0.15 : 0.05;
    const dt = Math.min(Math.max(rawDt, 0.001), maxDt);

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private scheduleNextFrame(): void {
    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(this.tick, 16);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.unbindEvents();

    this.textures.dispose();
    this.room.disposables.forEach((d) => d.dispose());
    this.cityWorld.dispose();
    this.cityActors.dispose();
    this.mezzWorld.dispose();
    this.raceWorld.dispose();
    this.airportWorld.dispose();
    this.trainWorld.dispose();
    this.skiWorld.dispose();
    this.motoParkWorld.dispose();
    soundEngine.silenceLoops();
    this.clearRaceAICars();
    this.boothsResult.disposables.forEach((d) => d.dispose());
    this.hiddenChests.dispose();
    this.candyPickups.dispose();
    this.npcs.dispose();
    this.player.dispose();
    if (this.playerCar) {
      this.playerCar.handle.dispose();
      this.playerCar = null;
    }
    this.confetti.dispose();
    this.particles.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
