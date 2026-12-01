import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import {
  ALL_STATIC_OBSTACLES,
  ALL_WALKABLE_ZONES,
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
import { CITY_MAIN_ZONE, CITY_ROADS, GARAGE_BOUNDS } from '../game/cityLayout';
import { GarageCarConfig } from '../game/garage';
import { MinimapSnapshot } from '../game/minimap';
import { NpcAgentState } from '../game/npcLogic';
import { WorldPickupConfig, findNearestNpc } from '../game/pickups';
import { AmbientParticleSystem } from './ambientParticles';
import { buildCasinoBooths, updateBoothAnimations } from './booths';
import { buildCandyPickupSystem } from './candyPickups';
import { buildCasinoRoom } from './casinoRoom';
import { CarModelHandle, buildCityActors, buildStandaloneCarMesh } from './cityActors';
import { buildCityWorld } from './cityWorld';
import { CandyConfettiPool } from './confettiPool';
import { buildHiddenChestSystem } from './hiddenChests';
import { buildNpcSystem } from './npcSystem';
import { buildPlayerModel } from './playerModel';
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

function getGroundYAt(x: number, z: number): number {
  if (z <= 37.05) return 0;
  if (
    x >= GARAGE_BOUNDS.minX &&
    x <= GARAGE_BOUNDS.maxX &&
    z >= GARAGE_BOUNDS.minZ &&
    z <= GARAGE_BOUNDS.maxZ
  ) {
    return 0.112;
  }
  if (x >= GARAGE_BOUNDS.doorMinX - 0.3 && x <= GARAGE_BOUNDS.doorMaxX + 0.3 && z > GARAGE_BOUNDS.maxZ && z <= 51.0) {
    return 0.085;
  }
  for (let i = 0; i < CITY_ROADS.length; i++) {
    const r = CITY_ROADS[i];
    if (Math.abs(x - r.x) <= r.width * 0.5 && Math.abs(z - r.z) <= r.depth * 0.5) {
      return 0.02;
    }
  }
  if (z < 50.8 && Math.abs(x) < 14) return 0.092;
  if (Math.abs(x) <= 12.5 && z >= 65.5 && z <= 90.5) return 0.095;
  return 0.08;
}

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
  private cameraPitch = 0.78;
  private cameraDistance = 10.6;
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
  private lastDrivingSig = '';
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
    this.dashCooldown = 1.35;
    soundEngine.playDash();
    this.confetti.burst(this.playerPos.x, 0.9, this.playerPos.z, 12);
  }

  public spawnAndBoardCar(car: GarageCarConfig): void {
    if (this.playerCar) {
      this.scene.remove(this.playerCar.handle.root);
      this.playerCar.handle.dispose();
      this.playerCar = null;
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
    this.cameraDistance = 13.5;

    if (this.lastNearGarage) {
      this.lastNearGarage = false;
      this.callbacks.onNearGarageChange?.(false);
    }
    this.confetti.burst(sx, 1.3, sz, 24);
    soundEngine.playTeleport();
    this.syncDrivingHud(true);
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
      this.cameraPitch = 0.78;
      this.cameraDistance = 10.6;
    }
    const hd = Math.cos(this.cameraPitch) * this.cameraDistance;
    const vd = Math.sin(this.cameraPitch) * this.cameraDistance;
    const snapCam = this.clampCameraToPalace(
      safe.x + Math.sin(this.cameraYaw) * hd,
      outdoors ? 1.3 + vd * 1.1 : Math.min(WALL_HEIGHT - 0.65, 1.1 + vd),
      safe.z + Math.cos(this.cameraYaw) * hd,
    );
    this.camera.position.set(snapCam.x, snapCam.y, snapCam.z);
    _camLookCurrent.set(safe.x, outdoors ? 2.0 : 1.05, safe.z);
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
    this.player.root.visible = true;
    this.syncDrivingHud(true);
    this.playerPos.x = PLAYER_SPAWN.x;
    this.playerPos.z = PLAYER_SPAWN.z;
    this.playerYaw = PLAYER_SPAWN.rotationY;
    this.cameraYaw = 0;
    this.cameraPitch = 0.78;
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
    if (this.isDrivingCar) return;
    const candidates: Array<{ type: 'booth' | 'chest' | 'npc' | 'garage'; dist: number }> = [];
    if (this.lastNearestId) candidates.push({ type: 'booth', dist: this.lastNearestDist });
    if (this.lastNearestChestId) candidates.push({ type: 'chest', dist: this.lastNearestChestDist });
    if (this.lastNearGarage) candidates.push({ type: 'garage', dist: 0.4 });
    if (this.lastNearestNpcId) candidates.push({ type: 'npc', dist: this.lastNearestNpcDist + 0.35 });
    candidates.sort((a, b) => a.dist - b.dist);

    const best = candidates[0];
    if (!best) return;

    if (best.type === 'garage') {
      this.callbacks.onOpenGarageRequest?.();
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

    // Outside in Candy City: free twilight camera above ground, keeping clear of Casino facade & Garage roof
    if (pz > 37.0) {
      let cx = THREE.MathUtils.clamp(rawCamX, -82, 82);
      let cz = THREE.MathUtils.clamp(rawCamZ, 34, 132);
      let cy = Math.max(2.4, rawCamY);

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

        if (wantsTurbo && Math.abs(rawThrottle) > 0.1 && !this.sprintExhausted && this.stamina > 0.5) {
          isSprinting = true;
          this.stamina = Math.max(0, this.stamina - 24 * dt);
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
            [CITY_MAIN_ZONE],
          );
          cx = THREE.MathUtils.clamp(next.x, CITY_MAIN_ZONE.minX + 1.4, CITY_MAIN_ZONE.maxX - 1.4);
          cz = THREE.MathUtils.clamp(next.z, 39.2, CITY_MAIN_ZONE.maxZ - 1.4);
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
          car.speed *= 0.45;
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
          this.stamina = Math.max(0, this.stamina - 28 * dt);
          if (this.stamina <= 0.1) {
            this.sprintExhausted = true;
          }
        } else {
          this.stamina = Math.min(100, this.stamina + 20 * dt);
          if (this.sprintExhausted && this.stamina >= 25) {
            this.sprintExhausted = false;
          }
        }

        const maxSpeed = this.dashTimer > 0 ? 19.5 : isSprinting ? 12.2 : 7.6;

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

    const clamped = this.clampCameraToPalace(
      this.playerPos.x + Math.sin(this.cameraYaw) * horizDist,
      isOutdoors ? 1.3 + vertDist * 1.1 : Math.min(WALL_HEIGHT - 0.65, 1.1 + vertDist),
      this.playerPos.z + Math.cos(this.cameraYaw) * horizDist,
    );

    _camDesired.set(clamped.x, clamped.y, clamped.z);
    _camTargetDesired.set(this.playerPos.x, isOutdoors ? 2.0 : 1.05, this.playerPos.z);

    const camDamp = 1 - Math.exp(-9.5 * dt);
    this.camera.position.lerp(_camDesired, camDamp);
    _camLookCurrent.lerp(_camTargetDesired, camDamp);
    this.camera.lookAt(_camLookCurrent);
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
