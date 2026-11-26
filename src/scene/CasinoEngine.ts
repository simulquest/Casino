import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import {
  findNearestBooth,
  findNearestHiddenChest,
  getRoomLabelAt,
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
  STATIC_OBSTACLES,
  WALKABLE_ZONES,
  WALL_HEIGHT,
  WORLD_MAX_X,
  WORLD_MAX_Z,
  WORLD_MIN_X,
  WORLD_MIN_Z,
} from '../game/config';
import { MinimapSnapshot } from '../game/minimap';
import { NpcAgentState } from '../game/npcLogic';
import { WorldPickupConfig, findNearestNpc } from '../game/pickups';
import { AmbientParticleSystem } from './ambientParticles';
import { buildCasinoBooths, updateBoothAnimations } from './booths';
import { buildCandyPickupSystem } from './candyPickups';
import { buildCasinoRoom } from './casinoRoom';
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

export interface EngineCallbacks {
  initialOpenedChests?: string[];
  onNearestBoothChange: (booth: BoothConfig | null) => void;
  onInteractRequest: (booth: BoothConfig) => void;
  onNearestChestChange?: (chest: HiddenChestConfig | null) => void;
  onOpenChestRequest?: (chest: HiddenChestConfig) => void;
  onNearestNpcChange?: (npc: NpcAgentState | null) => void;
  onTalkNpcRequest?: (npc: NpcAgentState) => void;
  onPickupCollected?: (pickup: WorldPickupConfig) => void;
  onMovementHudUpdate?: (state: MovementHudState) => void;
  onRoomChange?: (roomLabel: string) => void;
  onMinimapUpdate?: (snapshot: MinimapSnapshot) => void;
}

const _moveDir = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTargetDesired = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3();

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
  private readonly boothsResult: ReturnType<typeof buildCasinoBooths>;
  private readonly hiddenChests: ReturnType<typeof buildHiddenChestSystem>;
  private readonly candyPickups: ReturnType<typeof buildCandyPickupSystem>;
  private readonly npcs: ReturnType<typeof buildNpcSystem>;
  private readonly player: ReturnType<typeof buildPlayerModel>;
  private readonly confetti: CandyConfettiPool;
  private readonly particles: AmbientParticleSystem;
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
  private talkingNpcId: string | null = null;
  private lastRoomLabel = '';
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
    this.scene.fog = new THREE.FogExp2(0x16050b, 0.011);

    this.baseFov = aspect < 0.85 ? 58 : 48;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.2, 135);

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

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x3b0a18, this.isSoftwareGl ? 1.2 : 1.0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe0a3, 1.5);
    keyLight.position.set(10, 14, 8);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 45;
    const d = 22;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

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

    this.boothsResult = buildCasinoBooths();
    this.scene.add(this.boothsResult.group);

    this.hiddenChests = buildHiddenChestSystem(this.openedChestIds);
    this.scene.add(this.hiddenChests.group);

    this.candyPickups = buildCandyPickupSystem();
    this.scene.add(this.candyPickups.group);

    this.npcs = buildNpcSystem();
    this.scene.add(this.npcs.group);

    this.player = buildPlayerModel();
    this.player.root.position.set(this.playerPos.x, 0, this.playerPos.z);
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
    if (this.screenState !== 'playing' || this.movementBlocked) return;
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

  public teleportToZone(zoneId: string): boolean {
    const zone = WALKABLE_ZONES.find((z) => z.id === zoneId && !z.id.startsWith('corridor'));
    if (!zone) return false;
    let tx = (zone.minX + zone.maxX) * 0.5;
    let tz = (zone.minZ + zone.maxZ) * 0.5;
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

    const safe = resolveCircleObstacles({ x: tx, z: tz }, PLAYER_RADIUS, STATIC_OBSTACLES);
    this.playerPos.x = safe.x;
    this.playerPos.z = safe.z;
    this.player.root.position.set(safe.x, 0, safe.z);
    this.confetti.burst(safe.x, 1.4, safe.z, 26);
    soundEngine.playTeleport();

    const roomLabel = getRoomLabelAt(this.playerPos);
    if (roomLabel !== this.lastRoomLabel) {
      this.lastRoomLabel = roomLabel;
      this.callbacks.onRoomChange?.(roomLabel);
    }
    this.emitMinimapSnapshot();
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
    const candidates: Array<{ type: 'booth' | 'chest' | 'npc'; dist: number }> = [];
    if (this.lastNearestId) candidates.push({ type: 'booth', dist: this.lastNearestDist });
    if (this.lastNearestChestId) candidates.push({ type: 'chest', dist: this.lastNearestChestDist });
    if (this.lastNearestNpcId) candidates.push({ type: 'npc', dist: this.lastNearestNpcDist + 0.35 });
    candidates.sort((a, b) => a.dist - b.dist);

    const best = candidates[0];
    if (!best) return;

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
      code === 'ShiftRight'
    ) {
      this.keysHeld.add(code);
    }

    if (code === 'Space' && !e.repeat && !this.movementBlocked) {
      e.preventDefault();
      this.triggerDash();
    }

    if (code === 'KeyE' && !e.repeat && !this.movementBlocked) {
      this.triggerContextInteract();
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
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.004, 0.45, 1.18);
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
    this.cameraDistance = THREE.MathUtils.clamp(this.cameraDistance + e.deltaY * 0.005, 7.5, 15.0);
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
    const camMargin = 1.15;
    let cx = THREE.MathUtils.clamp(rawCamX, WORLD_MIN_X + camMargin, WORLD_MAX_X - camMargin);
    let cz = THREE.MathUtils.clamp(rawCamZ, WORLD_MIN_Z + camMargin, WORLD_MAX_Z - camMargin);
    let cy = rawCamY;

    const px = this.playerPos.x;
    const pz = this.playerPos.z;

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
        this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + this.camJoystick.y * 1.1 * dt, 0.45, 1.18);
      }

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
            STATIC_OBSTACLES,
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

        this.player.root.position.set(this.playerPos.x, 0, this.playerPos.z);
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
    } else {
      this.stamina = Math.min(100, this.stamina + 22 * dt);
      this.player.updateAnimation(dt, 0, 0, this.elapsed);
    }

    this.npcs.update(dt, this.elapsed, this.talkingNpcId, this.playerPos);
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

    const horizDist = Math.cos(this.cameraPitch) * this.cameraDistance;
    const vertDist = Math.sin(this.cameraPitch) * this.cameraDistance;

    const clamped = this.clampCameraToPalace(
      this.playerPos.x + Math.sin(this.cameraYaw) * horizDist,
      Math.min(WALL_HEIGHT - 0.65, 1.1 + vertDist),
      this.playerPos.z + Math.cos(this.cameraYaw) * horizDist,
    );

    _camDesired.set(clamped.x, clamped.y, clamped.z);
    _camTargetDesired.set(this.playerPos.x, 1.05, this.playerPos.z);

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
    this.boothsResult.disposables.forEach((d) => d.dispose());
    this.hiddenChests.dispose();
    this.candyPickups.dispose();
    this.npcs.dispose();
    this.player.dispose();
    this.confetti.dispose();
    this.particles.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
