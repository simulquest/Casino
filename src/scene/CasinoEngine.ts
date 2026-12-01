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
  BOOTHS,
  BoothConfig,
  GameScreenState,
  HIDDEN_CHESTS,
  HiddenChestConfig,
  MiniGameId,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
  WALKABLE_ZONES,
  WALL_HEIGHT,
  WORLD_MAX_X,
  WORLD_MAX_Z,
  WORLD_MIN_X,
  WORLD_MIN_Z,
} from '../game/config';
import { CITY_MAIN_ZONE, GARAGE_BOUNDS, GARAGE_INTERACT_SPOT, isInsideInterior } from '../game/cityLayout';
import { GarageCarConfig } from '../game/garage';
import { MinimapSnapshot } from '../game/minimap';
import {
  MEZZANINE_DECK,
  STAIRS,
  MEZZ_CORRIDOR,
  isOnMezzanineDeck,
  MEZZANINE_FLOOR_Y,
} from '../game/mezzanineLayout';
import { NpcAgentState } from '../game/npcLogic';
import { WorldPickupConfig, findNearestNpc } from '../game/pickups';
import {
  DRIVE_ZONES,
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
  TRACK_CUM_DIST,
  TRACK_LOOP_LENGTH,
  TRACK_POINTS,
  RaceRacerConfig,
} from '../game/raceLayout';
import { getGroundYAt } from '../game/worldGround';
import { ShopConfig, ShopEffect, findNearestShop } from '../game/shop';
import { AmbientParticleSystem } from './ambientParticles';
import { buildCasinoBooths, updateBoothAnimations } from './booths';
import { buildCandyPickupSystem } from './candyPickups';
import { buildCasinoRoom } from './casinoRoom';
import { CarModelHandle, buildCityActors, buildStandaloneCarMesh } from './cityActors';
import { buildCityWorld } from './cityWorld';
import { CandyConfettiPool } from './confettiPool';
import { buildHiddenChestSystem } from './hiddenChests';
import { buildMezzanineWorld } from './mezzanine';
import { buildNpcSystem } from './npcSystem';
import { buildPlayerModel } from './playerModel';
import { buildRaceWorld } from './raceWorld';
import { createCasinoTextures } from './textures';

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
  nearParkedCar: boolean;
  activeCarName: string | null;
  speedKmh: number;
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
  onPickupCollected?: (pickup: WorldPickupConfig) => void;
  onMovementHudUpdate?: (state: MovementHudState) => void;
  onRoomChange?: (roomLabel: string) => void;
  onMinimapUpdate?: (snapshot: MinimapSnapshot) => void;
  onRaceStateChange?: (state: RaceHudState) => void;
  onRaceFinished?: (placement: number, reward: number) => void;
  onCircuitNearChange?: (state: CircuitNearState) => void;
  onNearShopChange?: (shop: ShopConfig | null) => void;
  onOpenShopRequest?: (shop: ShopConfig) => void;
}

const _moveDir = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTargetDesired = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3();
const _indoorSkyColor = new THREE.Color(0x16050b);
const _outdoorSkyColor = new THREE.Color(0x1e294a);
const _indoorHemiSky = new THREE.Color(0xdbeafe);
const _outdoorHemiSky = new THREE.Color(0xe0f2fe);
const _indoorHemiGround = new THREE.Color(0x3b0a18);
const _outdoorHemiGround = new THREE.Color(0x283630);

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

  private screenState: GameScreenState = 'title';
  private movementBlocked = false;

  private playerPos = { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z };
  private playerYaw = PLAYER_SPAWN.rotationY;
  private currentSpeed = 0;

  private stamina = 100;
  private sprintExhausted = false;
  private sprintJoystick = false;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDirX = 0;
  private dashDirZ = -1;
  private baseFov = 48;

  private cameraYaw = 0;
  private cameraPitch = 0.72;
  private cameraDistance = 9.4;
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
    x: number;
    z: number;
    yaw: number;
    speed: number;
    wheelPhase: number;
  } | null = null;
  private isDrivingCar = false;
  private loanerBoarded = false;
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
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.2, 260);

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
    this.screenState = state;
    if (state !== 'playing') {
      this.clearInputs();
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

  public setOutfitColors(suitHex: number, accentHex: number, hatHex: number): void {
    this.player.setOutfit(suitHex, accentHex, hatHex);
  }

  public setTalkingNpcId(npcId: string | null): void {
    this.talkingNpcId = npcId;
  }

  public triggerDash(): void {
    if (this.screenState !== 'playing' || this.movementBlocked || this.isDrivingCar) return;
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

  public spawnAndBoardCar(car: GarageCarConfig): void {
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
      x: sx,
      z: sz,
      yaw: startYaw,
      speed: 0,
      wheelPhase: 0,
    };
    this.isDrivingCar = true;
    this.player.root.visible = false;
    this.playerPos.x = sx;
    this.playerPos.z = sz;
    this.playerYaw = startYaw;
    this.cameraYaw = Math.PI / 2; // Chase camera behind the car looking West
    this.cameraPitch = 0.34;
    this.cameraDistance = 12.0;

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
    if (this.loanerBoarded || this.isDrivingCar || !this.isNearLoaner()) return;

    if (this.playerCar) {
      this.scene.remove(this.playerCar.handle.root);
      this.playerCar.handle.dispose();
      this.playerCar = null;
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
      x: sx,
      z: sz,
      yaw: startYaw,
      speed: 0,
      wheelPhase: 0,
    };
    this.isDrivingCar = true;
    this.player.root.visible = false;
    this.playerPos.x = sx;
    this.playerPos.z = sz;
    this.playerYaw = startYaw;
    this.cameraYaw = Math.PI; // Caméra derrière la voiture, regard vers le sud
    this.cameraPitch = 0.34;
    this.cameraDistance = 12.0;

    this.confetti.burst(sx, 1.3, sz, 20);
    soundEngine.playTeleport();
    this.syncDrivingHud(true);
    this.emitCircuitNear(true);
    this.emitMinimapSnapshot();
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
      this.playerCar.x = 24;
      this.playerCar.z = 179.4;
      this.playerCar.yaw = -Math.PI / 2;
      this.playerCar.speed = 0;
      this.playerCar.handle.root.position.set(24, getGroundYAt(24, 179.4), 179.4);
      this.playerCar.handle.root.rotation.y = -Math.PI / 2;
      this.playerPos.x = 24;
      this.playerPos.z = 179.4;
      this.playerYaw = -Math.PI / 2;
      this.cameraYaw = -Math.PI / 2 + Math.PI; // derrière la voiture
      this.cameraPitch = 0.34;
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
    this.clearRaceAICars();
    this.emitRaceHud(true);
  }

  private playerRaceProgressDist(): number {
    // distance cumulée de la dernière porte franchie + fraction vers la suivante
    const lastGate = (this.raceGateIdx + GATE_TRACK_IDX.length - 1) % GATE_TRACK_IDX.length;
    const nextGate = this.raceGateIdx;
    const lastIdx = GATE_TRACK_IDX[lastGate];
    const nextIdx = GATE_TRACK_IDX[nextGate];
    const lastCum = TRACK_CUM_DIST[lastIdx];
    let nextCum = TRACK_CUM_DIST[nextIdx];
    if (nextIdx <= lastIdx) nextCum = TRACK_LOOP_LENGTH; // passage par la ligne
    const gate = TRACK_POINTS[lastIdx];
    const dist = Math.hypot(this.playerPos.x - gate.x, this.playerPos.z - gate.z);
    const segLen = Math.max(1, nextCum - lastCum);
    const frac = Math.max(0, Math.min(1, 1 - dist / Math.max(1, GATE_RADIUS * 1.4)));
    return (this.raceLap - 1) * TRACK_LOOP_LENGTH + lastCum + frac * segLen * 0.4;
  }

  private updateRace(dt: number): void {
    if (this.raceStatus === 'idle') return;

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

    // --- IA : progression le long de la boucle ---
    const playerProgress = this.playerRaceProgressDist();
    for (const ai of this.raceAICars) {
      const target = TRACK_POINTS[(ai.trackIdx + 1) % TRACK_POINTS.length];
      const cur = TRACK_POINTS[ai.trackIdx % TRACK_POINTS.length];
      const dx = target.x - cur.x;
      const dz = target.z - cur.z;
      const segLen = Math.hypot(dx, dz) || 1;
      // Ralentissement dans les virages (angle entre segments)
      const nextTarget = TRACK_POINTS[(ai.trackIdx + 2) % TRACK_POINTS.length];
      const d2x = nextTarget.x - target.x;
      const d2z = nextTarget.z - target.z;
      const dot = (dx * d2x + dz * d2z) / (segLen * (Math.hypot(d2x, d2z) || 1));
      const cornerFactor = 0.62 + 0.38 * Math.max(0, dot);
      // Élastique : rattrape si loin derrière le joueur, lève le pied si loin devant
      const diff = playerProgress - ai.progressDist;
      const rubber = Math.max(0.86, Math.min(1.16, 1 + diff * 0.02));
      const step = ai.speed * cornerFactor * rubber * dt;
      ai.progressDist += step;

      // Avance vers le point suivant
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
        wheel.rotation.x += (step / 0.34);
      }

      // Évitement doux avec la voiture du joueur
      if (this.playerCar && this.raceStatus === 'racing') {
        const pdx = this.playerCar.x - nx;
        const pdz = this.playerCar.z - nz;
        const pd = Math.hypot(pdx, pdz);
        if (pd > 0.001 && pd < 2.7) {
          const push = (2.7 - pd) * 0.55;
          this.playerCar.x += (pdx / pd) * push;
          this.playerCar.z += (pdz / pd) * push;
          this.playerCar.speed *= 0.9;
        }
      }
    }

    if (this.raceStatus !== 'racing') {
      if (this.raceStatus === 'finished') {
        // Les résultats restent affichés quelques secondes, puis la course se réinitialise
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
    if (this.isDrivingCar) this.toggleBoardOrExitCar();
    this.playerPos.x = x;
    this.playerPos.z = z;
    const ground = getGroundYAt(x, z);
    this.player.root.position.set(x, ground, z);
    this.emitMinimapSnapshot();
  }

  /** Debug/QA : place la voiture du joueur à une position donnée (cap ouest). */
  public debugPlaceCar(x: number, z: number): void {
    if (!this.playerCar || !this.isDrivingCar) return;
    this.playerCar.x = x;
    this.playerCar.z = z;
    this.playerCar.yaw = -Math.PI / 2;
    this.playerCar.speed = 0;
    this.playerCar.handle.root.position.set(x, getGroundYAt(x, z), z);
    this.playerCar.handle.root.rotation.y = this.playerCar.yaw;
    this.playerPos.x = x;
    this.playerPos.z = z;
    this.playerYaw = this.playerCar.yaw;
    this.cameraYaw = Math.PI / 2;
    this.emitMinimapSnapshot();
  }

  public toggleBoardOrExitCar(): void {
    if (this.screenState !== 'playing' || this.movementBlocked) return;
    if (!this.playerCar) return;

    if (this.isDrivingCar) {
      this.isDrivingCar = false;
      this.playerCar.speed = 0;
      const sideX = this.playerCar.x - Math.cos(this.playerCar.yaw) * 2.15;
      const sideZ = this.playerCar.z + Math.sin(this.playerCar.yaw) * 2.15;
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
      const dist = Math.hypot(this.playerPos.x - this.playerCar.x, this.playerPos.z - this.playerCar.z);
      if (dist <= 4.3) {
        this.isDrivingCar = true;
        this.player.root.visible = false;
        this.playerPos.x = this.playerCar.x;
        this.playerPos.z = this.playerCar.z;
        this.playerYaw = this.playerCar.yaw;
        soundEngine.playClick();
        this.syncDrivingHud(true);
      }
    }
  }

  private syncDrivingHud(force = false): void {
    const nearParkedCar = Boolean(
      this.playerCar &&
        !this.isDrivingCar &&
        Math.hypot(this.playerPos.x - this.playerCar.x, this.playerPos.z - this.playerCar.z) <= 4.3,
    );
    const speedKmh = this.isDrivingCar && this.playerCar ? Math.round(Math.abs(this.playerCar.speed) * 4.5) : 0;
    const activeCarName = this.playerCar ? this.playerCar.config.name : null;
    const sig = `${this.isDrivingCar ? 1 : 0}|${nearParkedCar ? 1 : 0}|${activeCarName ?? ''}|${speedKmh}`;
    if (force || sig !== this.lastDrivingSig) {
      this.lastDrivingSig = sig;
      this.callbacks.onDrivingStateChange?.({
        isDriving: this.isDrivingCar,
        nearParkedCar,
        activeCarName,
        speedKmh,
      });
    }
  }

  public teleportToZone(zoneId: string): boolean {
    if (this.isDrivingCar) {
      this.toggleBoardOrExitCar();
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
    } else if (zoneId === 'circuit') {
      tx = 0;
      tz = 127.0;
      this.playerYaw = 0; // Face south toward the Circuit Vitesse Bonbon
      this.cameraYaw = 0; // Caméra au sud (évite la Tour de l'Horloge)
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

    const outdoors = safe.z > 37.0;
    this.wasOutdoors = outdoors;
    if (outdoors) {
      this.cameraPitch = 0.34;
      this.cameraDistance = 14.2;
    } else {
      this.cameraPitch = 0.72;
      this.cameraDistance = 9.4;
    }
    const hd = Math.cos(this.cameraPitch) * this.cameraDistance;
    const vd = Math.sin(this.cameraPitch) * this.cameraDistance;
    const tpOnDeck = isOnMezzanineDeck(safe.x, safe.z);
    const snapCam = this.clampCameraToPalace(
      safe.x + Math.sin(this.cameraYaw) * hd,
      tpOnDeck
        ? MEZZANINE_FLOOR_Y + 1.25 + vd * 0.9
        : outdoors
          ? 1.3 + vd * 1.1
          : Math.min(WALL_HEIGHT - 0.65, 1.1 + vd),
      safe.z + Math.cos(this.cameraYaw) * hd,
    );
    this.camera.position.set(snapCam.x, snapCam.y, snapCam.z);
    _camLookCurrent.set(safe.x, tpOnDeck ? MEZZANINE_FLOOR_Y + 1.05 : outdoors ? 2.0 : 1.05, safe.z);
    this.camera.lookAt(_camLookCurrent);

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
    this.resetRace();
    this.player.root.visible = true;
    this.syncDrivingHud(true);
    this.playerPos.x = PLAYER_SPAWN.x;
    this.playerPos.z = PLAYER_SPAWN.z;
    this.playerYaw = PLAYER_SPAWN.rotationY;
    this.cameraYaw = 0;
    this.cameraPitch = 0.72;
    this.player.root.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.player.root.rotation.y = this.playerYaw;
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
      playerCarPos: this.playerCar ? { x: this.playerCar.x, z: this.playerCar.z } : null,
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
    });
  }

  public clearInputs(): void {
    this.keysHeld.clear();
    this.moveJoystick.x = 0;
    this.moveJoystick.y = 0;
    this.camJoystick.x = 0;
    this.camJoystick.y = 0;
    this.sprintJoystick = false;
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
    if (this.isDrivingCar) {
      // En voiture : la touche E lance le départ de course à la ligne
      if (this.isNearRaceStart()) {
        this.startRaceCountdown();
      }
      return;
    }
    const candidates: Array<{ type: 'booth' | 'chest' | 'npc' | 'garage' | 'loaner' | 'shop'; dist: number }> = [];
    if (this.lastNearestId) candidates.push({ type: 'booth', dist: this.lastNearestDist });
    if (this.lastNearestChestId) candidates.push({ type: 'chest', dist: this.lastNearestChestDist });
    if (this.lastNearGarage) candidates.push({ type: 'garage', dist: 0.4 });
    if (this.lastNearShop) candidates.push({ type: 'shop', dist: 0.42 });
    if (this.isNearLoaner()) candidates.push({ type: 'loaner', dist: 0.45 });
    if (this.lastNearestNpcId) candidates.push({ type: 'npc', dist: this.lastNearestNpcDist + 0.35 });
    candidates.sort((a, b) => a.dist - b.dist);

    const best = candidates[0];
    if (!best) return;

    if (best.type === 'garage') {
      this.callbacks.onOpenGarageRequest?.();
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
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight' ||
      code === 'Space'
    ) {
      this.keysHeld.add(code);
    }

    if (code === 'Space' && !e.repeat && !this.movementBlocked && !this.isDrivingCar) {
      e.preventDefault();
      this.triggerDash();
    }

    if (code === 'KeyE' && !e.repeat && !this.movementBlocked) {
      this.triggerContextInteract();
    }

    if (code === 'KeyF' && !e.repeat && !this.movementBlocked) {
      this.toggleBoardOrExitCar();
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
    const minPitch = this.playerPos.z > 37.0 ? 0.24 : 0.45;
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
    const maxDist = this.playerPos.z > 37.0 ? 19.0 : 15.0;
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

  private clampCameraToPalace(rawCamX: number, rawCamY: number, rawCamZ: number): { x: number; y: number; z: number } {
    const px = this.playerPos.x;
    const pz = this.playerPos.z;

    // Étage Mezzanine — plateau surélevé
    if (isOnMezzanineDeck(px, pz)) {
      const cx = THREE.MathUtils.clamp(rawCamX, MEZZANINE_DECK.minX + 1.1, MEZZANINE_DECK.maxX - 1.0);
      const cz = THREE.MathUtils.clamp(rawCamZ, MEZZANINE_DECK.minZ + 1.0, MEZZANINE_DECK.maxZ - 1.0);
      const cy = THREE.MathUtils.clamp(
        Math.max(rawCamY, MEZZANINE_FLOOR_Y + 1.5),
        MEZZANINE_FLOOR_Y + 1.35,
        8.75,
      );
      return { x: cx, y: cy, z: cz };
    }

    // Galerie Montante & Grand Escalier (couloir étroit montant)
    if (px >= MEZZ_CORRIDOR.minX - 0.3 && px <= STAIRS.maxX + 0.3 && Math.abs(pz) <= 4.6 && pz <= 37.0) {
      const cx = THREE.MathUtils.clamp(rawCamX, MEZZ_CORRIDOR.minX + 0.8, STAIRS.maxX - 0.5);
      const cz = THREE.MathUtils.clamp(rawCamZ, -3.5, 3.5);
      const ground = getGroundYAt(px, pz);
      const cy = THREE.MathUtils.clamp(rawCamY, ground + 0.9, ground + 3.9);
      return { x: cx, y: cy, z: cz };
    }

    // Outside in Candy City: free twilight camera above ground, keeping clear of Casino facade & Garage roof
    if (pz > 37.0) {
      // Circuit Vitesse Bonbon (au sud de Candy City)
      if (pz > 122.8) {
        const cx = THREE.MathUtils.clamp(rawCamX, -51.0, 51.0);
        const cz = THREE.MathUtils.clamp(rawCamZ, 124.6, 187.0);
        const cy = Math.max(2.4, rawCamY);
        return { x: cx, y: cy, z: cz };
      }

      let cx = THREE.MathUtils.clamp(rawCamX, -82, 82);
      let cz = THREE.MathUtils.clamp(rawCamZ, 34, 132);
      let cy = Math.max(2.4, rawCamY);

      // Intérieurs visitables (Pâtisserie, Cinéma, Banque, Hôtel) : caméra basse confinée
      const interior = isInsideInterior({ x: px, z: pz });
      if (interior) {
        cx = THREE.MathUtils.clamp(cx, interior.minX + 0.9, interior.maxX - 0.9);
        cz = THREE.MathUtils.clamp(cz, interior.minZ + 0.9, interior.maxZ - 0.9);
        cy = Math.min(cy, 3.0);
        return { x: cx, y: cy, z: cz };
      }

      // Keep camera line-of-sight clear inside walk-in Garage Candy Motors
      if (px >= GARAGE_BOUNDS.minX - 0.5 && px <= GARAGE_BOUNDS.maxX + 0.5 && pz >= 38.0 && pz <= GARAGE_BOUNDS.maxZ + 0.2) {
        cy = Math.min(cy, 3.6);
        cz = THREE.MathUtils.clamp(cz, 39.2, 54.0);
        if (cz > 48.2) {
          cx = THREE.MathUtils.clamp(cx, GARAGE_BOUNDS.doorMinX + 0.8, GARAGE_BOUNDS.doorMaxX - 0.8);
        } else {
          cx = THREE.MathUtils.clamp(cx, GARAGE_BOUNDS.minX + 1.0, GARAGE_BOUNDS.maxX - 1.0);
        }
        return { x: cx, y: cy, z: cz };
      }

      // Prevent outdoor camera from clipping behind/inside the Garage building & doorway header
      if (pz > GARAGE_BOUNDS.maxZ + 0.2 && cx >= 45.0 && cx <= 63.0 && cz >= 37.5 && cz <= 49.5) {
        cz = 49.5;
      }

      if (pz > 43.5 && cz < 41.8 && Math.abs(cx) < 43) {
        cz = 41.8;
      } else if (pz > 38.5 && cz < 38.4 && Math.abs(cx) < 43) {
        if (Math.abs(px) > 3.8) {
          cz = 38.4;
        } else {
          cx = THREE.MathUtils.clamp(cx, -3.4, 3.4);
        }
      }
      return { x: cx, y: cy, z: cz };
    }

    const camMargin = 1.15;
    let cx = THREE.MathUtils.clamp(rawCamX, WORLD_MIN_X + camMargin, WORLD_MAX_X - camMargin);
    let cz = THREE.MathUtils.clamp(rawCamZ, WORLD_MIN_Z + camMargin, WORLD_MAX_Z + 12);
    let cy = Math.min(WALL_HEIGHT - 0.65, rawCamY);

    // 1. Keep camera clear of horizontal corridors (West/East: z in [-4, 4])
    const inHorizCorridor =
      (Math.abs(px) > 10.6 && Math.abs(px) < 25.4 && Math.abs(pz) < 4.2) ||
      (Math.abs(cx) > 11.2 && Math.abs(cx) < 24.8 && Math.abs(cz) < 4.4);
    if (inHorizCorridor) {
      cy = Math.min(cy, 4.55);
      cz = THREE.MathUtils.clamp(cz, -3.1, 3.1);
      if (Math.hypot(cx - px, cz - pz) < 3.8) {
        const sign = Math.abs(cx - px) > 0.25 ? Math.sign(cx - px) : -Math.sign(px || 1);
        cx = px + sign * 4.1;
      }
    }

    // 2. Keep camera clear of vertical corridors (axis x = 0, x = -32, x = 32)
    const verticalCorridors = [
      { axisX: 0, minZ: -23.8, maxZ: -10.2 },
      { axisX: 0, minZ: -47.8, maxZ: -36.2 },
      { axisX: 0, minZ: 10.2, maxZ: 23.8 },
      { axisX: -32, minZ: -21.8, maxZ: -10.2 },
      { axisX: -32, minZ: 10.2, maxZ: 21.8 },
      { axisX: 32, minZ: -21.8, maxZ: -10.2 },
      { axisX: 32, minZ: 10.2, maxZ: 21.8 },
    ];
    for (const vc of verticalCorridors) {
      const pNear = Math.abs(px - vc.axisX) < 4.2 && pz > vc.minZ - 1.0 && pz < vc.maxZ + 1.0;
      const cNear = Math.abs(cx - vc.axisX) < 4.4 && cz > vc.minZ - 0.5 && cz < vc.maxZ + 0.5;
      if (pNear || cNear) {
        cy = Math.min(cy, 4.55);
        cx = THREE.MathUtils.clamp(cx, vc.axisX - 3.1, vc.axisX + 3.1);
        if (Math.hypot(cx - px, cz - pz) < 3.8) {
          const sign = Math.abs(cz - pz) > 0.25 ? Math.sign(cz - pz) : 1;
          cz = pz + sign * 4.1;
        }
      }
    }

    // 3. Keep camera inside the player's current salon when off doorway axes
    for (const zone of WALKABLE_ZONES) {
      if (zone.id.startsWith('corridor')) continue;
      if (px >= zone.minX && px <= zone.maxX && pz >= zone.minZ && pz <= zone.maxZ) {
        const onHorizDoorAxis = Math.abs(pz) <= 3.3 && (zone.id === 'central' || zone.id === 'west' || zone.id === 'east');
        const onCenterVertAxis = Math.abs(px) <= 3.3 && (zone.id === 'central' || zone.id === 'north' || zone.id === 'far-north' || zone.id === 'south');
        const onWestVertAxis = Math.abs(px + 32) <= 3.3 && (zone.id === 'west' || zone.id === 'nw' || zone.id === 'sw');
        const onEastVertAxis = Math.abs(px - 32) <= 3.3 && (zone.id === 'east' || zone.id === 'ne' || zone.id === 'se');

        if (!onHorizDoorAxis) {
          cx = THREE.MathUtils.clamp(cx, zone.minX + camMargin, zone.maxX - camMargin);
        }
        if (!onCenterVertAxis && !onWestVertAxis && !onEastVertAxis) {
          cz = THREE.MathUtils.clamp(cz, zone.minZ + camMargin, zone.maxZ - camMargin);
        } else if (zone.id === 'south' && pz > 31 && Math.abs(px) <= 3.6) {
          // Allow camera to look smoothly out the south exit doorway
          cz = Math.min(cz, 43.0);
        }
        break;
      }
    }

    return { x: cx, y: cy, z: cz };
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

      this.npcs.update(dt, this.elapsed);
      this.cityActors.update(dt, this.elapsed);
      this.hiddenChests.update(dt, this.elapsed, null);
      this.particles.update(dt, this.elapsed, 0, 0, false);
      this.player.updateAnimation(dt, 0, 0, this.elapsed);
      updateBoothAnimations(this.boothsResult.booths, this.elapsed, null);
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

    if (!this.movementBlocked) {
      if (Math.abs(this.camJoystick.x) > 0.04 || Math.abs(this.camJoystick.y) > 0.04) {
        this.cameraYaw -= this.camJoystick.x * 2.35 * dt;
        const minPitch = this.playerPos.z > 37.0 ? 0.24 : 0.45;
        this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + this.camJoystick.y * 1.1 * dt, minPitch, 1.18);
      }

      if (this.isDrivingCar && this.playerCar) {
        const car = this.playerCar;
        const kb = this.getKeyboardMoveAxis();
        const rawSteer = Math.max(-1, Math.min(1, -(kb.x + this.moveJoystick.x)));
        const rawThrottle = Math.max(-1, Math.min(1, -(kb.y + this.moveJoystick.y)));
        const handbrake = this.keysHeld.has('Space');
        const wantsTurbo =
          this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') || this.sprintJoystick;
        const raceHoldsCar = this.raceStatus === 'countdown';

        if (raceHoldsCar) {
          car.speed = THREE.MathUtils.lerp(car.speed, 0, 1 - Math.exp(-9 * dt));
        } else if (wantsTurbo && Math.abs(rawThrottle) > 0.1 && !this.sprintExhausted && this.stamina > 0.5) {
          isSprinting = true;
          const drainMultDriving = this.buffs.sprintDrainUntil > this.elapsed ? this.buffs.sprintDrainMult : 1;
          this.stamina = Math.max(0, this.stamina - 24 * dt * drainMultDriving);
          if (this.stamina <= 0.1) this.sprintExhausted = true;
        } else {
          this.stamina = Math.min(100, this.stamina + 22 * dt);
          if (this.sprintExhausted && this.stamina >= 25) this.sprintExhausted = false;
        }

        const topSpeed = car.config.maxSpeed * (isSprinting ? 1.32 : 1.0);
        const reverseTop = -car.config.maxSpeed * 0.45;

        if (handbrake) {
          car.speed = THREE.MathUtils.lerp(car.speed, 0, 1 - Math.exp(-9 * dt));
        } else if (rawThrottle > 0.06) {
          car.speed = Math.min(topSpeed, car.speed + car.config.accel * (isSprinting ? 1.35 : 1) * rawThrottle * dt);
        } else if (rawThrottle < -0.06) {
          if (car.speed > 1.2) {
            car.speed = Math.max(0, car.speed - car.config.accel * 1.9 * dt);
          } else {
            car.speed = Math.max(reverseTop, car.speed + car.config.accel * 0.75 * rawThrottle * dt);
          }
        } else {
          car.speed = THREE.MathUtils.lerp(car.speed, 0, 1 - Math.exp(-3.4 * dt));
          if (Math.abs(car.speed) < 0.05) car.speed = 0;
        }

        const speedFactor = Math.min(1, Math.abs(car.speed) / 4.2);
        const steerSign = car.speed >= -0.2 ? 1 : -1;
        car.yaw += rawSteer * steerSign * car.config.turnSpeed * (0.35 + 0.65 * speedFactor) * dt;

        const dirX = Math.sin(car.yaw);
        const dirZ = Math.cos(car.yaw);
        const stepDist = car.speed * dt;
        const subSteps = Math.max(1, Math.ceil(Math.abs(stepDist) / 0.3));
        let cx = car.x;
        let cz = car.z;
        for (let s = 0; s < subSteps; s++) {
          const next = resolveCircleObstacles(
            { x: cx + (dirX * stepDist) / subSteps, z: cz + (dirZ * stepDist) / subSteps },
            1.28,
            ALL_STATIC_OBSTACLES,
            undefined,
            undefined,
            [CITY_MAIN_ZONE, ...DRIVE_ZONES],
          );
          cx = next.x;
          cz = next.z;
        }

        // Gentle traffic car separation so player car doesn't lock onto traffic
        for (let i = 0; i < this.cityActors.cars.length; i++) {
          const tc = this.cityActors.cars[i];
          const dx = cx - tc.x;
          const dz = cz - tc.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.001 && dist < 2.6) {
            const push = (2.6 - dist) * 0.6;
            cx += (dx / dist) * push;
            cz += (dz / dist) * push;
            car.speed *= 0.85;
          }
        }

        const moved = Math.hypot(cx - car.x, cz - car.z);
        if (Math.abs(stepDist) > 0.05 && moved < Math.abs(stepDist) * 0.35) {
          // Contact mur : pénalité douce (la voiture glisse au lieu de caler)
          car.speed *= this.raceStatus === 'racing' ? 0.62 : 0.45;
        }

        // Pelouse lente : hors piste sur le circuit, la voiture est freinée
        if (
          this.raceStatus === 'racing' &&
          isInCircuitRegion(car.x, car.z) &&
          !isOnRaceTrack(car.x, car.z)
        ) {
          car.speed = Math.min(car.speed, 8.5);
        }

        car.x = cx;
        car.z = cz;
        car.wheelPhase += (car.speed / 0.34) * dt;
        car.handle.root.position.set(car.x, getGroundYAt(car.x, car.z), car.z);
        car.handle.root.rotation.y = car.yaw;
        for (let w = 0; w < car.handle.wheels.length; w++) {
          car.handle.wheels[w].rotation.x = car.wheelPhase;
        }

        this.playerPos.x = car.x;
        this.playerPos.z = car.z;
        this.playerYaw = car.yaw;
        playerMoving = Math.abs(car.speed) > 0.4;

        if (!this.isDraggingCamera && Math.abs(this.camJoystick.x) < 0.05 && Math.abs(car.speed) > 1.2) {
          const desiredCamYaw = car.yaw + (car.speed >= 0 ? Math.PI : 0);
          let diff = desiredCamYaw - this.cameraYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.cameraYaw += diff * (1 - Math.exp(-2.8 * dt));
        }

        if (isSprinting && Math.random() < 0.35) {
          this.confetti.burst(car.x - dirX * 1.9, 0.45, car.z - dirZ * 1.9, 2);
        }
      } else {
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
    } else {
      this.stamina = Math.min(100, this.stamina + 22 * dt);
      if (this.playerCar && this.isDrivingCar) {
        this.playerCar.speed = THREE.MathUtils.lerp(this.playerCar.speed, 0, 1 - Math.exp(-6 * dt));
      } else {
        this.player.updateAnimation(dt, 0, 0, this.elapsed);
      }
    }

    this.npcs.update(dt, this.elapsed, this.talkingNpcId, this.playerPos);
    this.cityActors.update(dt, this.elapsed, this.playerPos);
    this.particles.update(
      dt,
      this.elapsed,
      this.playerPos.x,
      this.playerPos.z,
      playerMoving,
      isSprinting || this.dashTimer > 0,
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

    // Subtle speed-responsive FOV kick
    const desiredFov = this.baseFov + (this.dashTimer > 0 ? 5.5 : isSprinting ? 3.5 : 0);
    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, desiredFov, 1 - Math.exp(-8 * dt));
      this.camera.updateProjectionMatrix();
    }

    // Smooth indoor/outdoor sky, fog, framing, and directional shadow target
    const isOutdoors = this.playerPos.z > 37.0;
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
    const targetFogDensity = isOutdoors ? 0.0036 : 0.011;
    this.sceneFog.density = THREE.MathUtils.lerp(this.sceneFog.density, targetFogDensity, envDamp);
    this.hemiLight.color.lerp(isOutdoors ? _outdoorHemiSky : _indoorHemiSky, envDamp);
    this.hemiLight.groundColor.lerp(isOutdoors ? _outdoorHemiGround : _indoorHemiGround, envDamp);
    const targetHemiInt = this.isSoftwareGl ? 1.38 : isOutdoors ? 1.42 : 1.0;
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, targetHemiInt, envDamp);

    this.keyLight.target.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.keyLight.position.set(this.playerPos.x + 14, isOutdoors ? 24 : 18, this.playerPos.z + 12);
    this.keyLight.target.updateMatrixWorld();

    const horizDist = Math.cos(this.cameraPitch) * this.cameraDistance;
    const vertDist = Math.sin(this.cameraPitch) * this.cameraDistance;

    const onDeck = isOnMezzanineDeck(this.playerPos.x, this.playerPos.z);
    const headY = onDeck
      ? MEZZANINE_FLOOR_Y + 1.5
      : isOutdoors
        ? 1.9
        : getGroundYAt(this.playerPos.x, this.playerPos.z) + 1.5;
    const desiredX = this.playerPos.x + Math.sin(this.cameraYaw) * horizDist;
    const desiredY = onDeck
      ? MEZZANINE_FLOOR_Y + 1.25 + vertDist * 0.9
      : isOutdoors
        ? 1.3 + vertDist * 1.1
        : Math.min(WALL_HEIGHT - 0.65, 1.1 + vertDist);
    const desiredZ = this.playerPos.z + Math.cos(this.cameraYaw) * horizDist;
    // 1) Raycast anti-murs : la caméra se rapproche du joueur au lieu de traverser
    const unobstructed = this.resolveCameraObstruction(
      this.playerPos.x,
      headY,
      this.playerPos.z,
      desiredX,
      desiredY,
      desiredZ,
    );
    // 2) Garde-fous de carte (limites du monde, deck, circuit...)
    const clamped = this.clampCameraToPalace(unobstructed.x, unobstructed.y, unobstructed.z);

    _camDesired.set(clamped.x, clamped.y, clamped.z);
    _camTargetDesired.set(
      this.playerPos.x,
      onDeck ? MEZZANINE_FLOOR_Y + 1.05 : isOutdoors ? 2.0 : 1.05,
      this.playerPos.z,
    );

    const camDamp = 1 - Math.exp(-9.5 * dt);
    this.camera.position.lerp(_camDesired, camDamp);
    _camLookCurrent.lerp(_camTargetDesired, camDamp);
    this.camera.lookAt(_camLookCurrent);
  }

  /**
   * Retracte la caméra le long du segment joueur→position désirée dès qu'un mur
   * bloque la ligne de vue (échantillonnage sur les AABB de hauteur connue).
   */
  private resolveCameraObstruction(
    px: number,
    py: number,
    pz: number,
    camX: number,
    camY: number,
    camZ: number,
  ): { x: number; y: number; z: number } {
    const samples = 16;
    const margin = 0.32;
    const minDistance = 2.05;
    const totalDist = Math.hypot(camX - px, camZ - pz);
    let allowedT = 1;
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      const sx = px + (camX - px) * t;
      const sy = py + (camY - py) * t;
      const sz = pz + (camZ - pz) * t;
      let blocked = false;
      for (let b = 0; b < CAMERA_BLOCKERS.length; b++) {
        const box = CAMERA_BLOCKERS[b];
        if (sy < box.y0 + 0.15 || sy > box.y0 + box.h) continue;
        if (
          sx > box.x - box.halfW - margin &&
          sx < box.x + box.halfW + margin &&
          sz > box.z - box.halfD - margin &&
          sz < box.z + box.halfD + margin
        ) {
          blocked = true;
          break;
        }
      }
      if (blocked) {
        // Se rabat sur l'échantillon libre précédent, légèrement vers le joueur
        allowedT = Math.max((i - 1) / samples, totalDist > 0.1 ? minDistance / totalDist : 0);
        allowedT = Math.max(0.04, allowedT - 0.04);
        break;
      }
    }
    if (allowedT >= 1) {
      return { x: camX, y: camY, z: camZ };
    }
    return {
      x: px + (camX - px) * allowedT,
      y: py + (camY - py) * allowedT,
      z: pz + (camZ - pz) * allowedT,
    };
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
