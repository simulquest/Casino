import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameHud } from './components/GameHud';
import { GarageModal } from './components/GarageModal';
import { ShopModal } from './components/ShopModal';
import { MiniGameModal } from './components/MiniGameModal';
import { NpcDialogueCard } from './components/NpcDialogueCard';
import { PassportModal } from './components/PassportModal';
import { PauseModal } from './components/PauseModal';
import { LoadingScreen } from './components/LoadingScreen';
import { TouchJoysticks } from './components/TouchJoysticks';
import { TrainModal } from './components/TrainModal';
import { WardrobeModal } from './components/WardrobeModal';
import { WorldMapModal } from './components/WorldMapModal';
import { MobileHubModal } from './components/MobileHubModal';
import { NavigableMobilePanel } from './components/MobilePanelNav';
import {
  BoothConfig,
  GameScreenState,
  HIDDEN_CHESTS,
  HiddenChestConfig,
  INITIAL_CANDIES,
  PLAYER_SPAWN,
  RESCUE_CANDIES,
} from './game/config';
import {
  applyHiddenChestReward,
  applyRescueBonus,
  applyWagerOutcome,
  loadCandies,
  loadOpenedChests,
  saveCandies,
  saveOpenedChests,
} from './game/minigames';
import { MinimapSnapshot } from './game/minimap';
import { NpcAgentState } from './game/npcLogic';
import { WorldPickupConfig } from './game/pickups';
import {
  OUTFITS,
  OutfitConfig,
  PlayerProgressionState,
  QUEST_DEFINITIONS,
  computeBoostedPayout,
  computeDailyGiftReward,
  getNpcDialogue,
  getQuestProgressValue,
  isDailyGiftReady,
  loadProgression,
  saveProgression,
} from './game/progression';
import {
  GarageCarConfig,
  GarageSaveState,
  loadGarageState,
  purchaseGarageCar,
  saveGarageState,
} from './game/garage';
import {
  CasinoEngine,
  CircuitNearState,
  DrivingHudState,
  FlyingHudState,
  JoystickInput,
  MovementHudState,
  RaceHudState,
  SkiHudState,
  SkiRaceHudState,
  TrainHudState,
} from './scene/CasinoEngine';
import { AircraftKind } from './game/vehiclePhysics';
import {
  ShopConfig,
  ShopItem,
  getPerkLevel,
  rollTicketOutcome,
  validatePurchase,
} from './game/shop';

type OverlayPanel = 'none' | 'info' | 'passport' | 'wardrobe' | 'map' | 'options' | 'garage' | 'shop' | 'train';

function getInitialScreenState(): GameScreenState {
  return 'playing';
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<CasinoEngine | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [screenState, setScreenState] = useState<GameScreenState>(getInitialScreenState);
  const [candies, setCandies] = useState<number>(() => loadCandies());
  const [openedChests, setOpenedChests] = useState<string[]>(() => loadOpenedChests());
  const [progression, setProgression] = useState<PlayerProgressionState>(() => loadProgression());
  const [garageState, setGarageState] = useState<GarageSaveState>(() => loadGarageState());
  const [lastDelta, setLastDelta] = useState<{ amount: number; key: number } | null>(null);
  const [hudToast, setHudToast] = useState<{ message: string; key: number } | null>(null);
  const [nearestBooth, setNearestBooth] = useState<BoothConfig | null>(null);
  const [nearestChest, setNearestChest] = useState<HiddenChestConfig | null>(null);
  const [nearestNpc, setNearestNpc] = useState<NpcAgentState | null>(null);
  const [nearGarage, setNearGarage] = useState(false);
  const [drivingState, setDrivingState] = useState<DrivingHudState>({
    isDriving: false,
    isMoto: false,
    nearParkedCar: false,
    nearMotoLoaner: false,
    activeCarName: null,
    speedKmh: 0,
    boostCharge: 100,
    boostActive: false,
    isDrifting: false,
    airborne: false,
    activeTricks: [],
    lastStuntText: null,
  });
  const [flyingState, setFlyingState] = useState<FlyingHudState>({
    isFlying: false,
    nearAircraftKind: null,
    nearAircraftName: null,
    activeAircraftKind: null,
    activeAircraftName: null,
    altitudeM: 0,
    speedKmh: 0,
    boostCharge: 100,
    boostActive: false,
    canLandExit: true,
  });
  const [raceState, setRaceState] = useState<RaceHudState | null>(null);
  const [circuitNear, setCircuitNear] = useState<CircuitNearState>({
    nearRaceStart: false,
    nearLoaner: false,
    isDriving: false,
  });
  const [trainState, setTrainState] = useState<TrainHudState>({
    isRiding: false,
    nearTrain: false,
    nearStationId: null,
    nearStationName: null,
    stoppedStationName: null,
  });
  const [trainStationFocus, setTrainStationFocus] = useState<string | null>(null);
  const [skiState, setSkiState] = useState<SkiHudState>({
    active: false,
    airborne: false,
    speedKmh: 0,
    altitudeM: 0,
    activeTricks: [],
    nearChairlift: false,
    nearRaceStart: false,
    gatesPassed: 0,
    totalGates: 12,
    lastResultText: null,
  });
  const [skiRaceState, setSkiRaceState] = useState<SkiRaceHudState | null>(null);
  const [activeNpc, setActiveNpc] = useState<{ npc: NpcAgentState; lineIndex: number; tipGranted: number | null } | null>(
    null,
  );
  const [currentRoom, setCurrentRoom] = useState<string>('Salon Central');
  const [movementHud, setMovementHud] = useState<MovementHudState>({
    stamina: 100,
    dashCooldownRatio: 0,
    isSprinting: false,
  });
  const [minimapSnapshot, setMinimapSnapshot] = useState<MinimapSnapshot>({
    playerX: PLAYER_SPAWN.x,
    playerZ: PLAYER_SPAWN.z,
    playerYaw: PLAYER_SPAWN.rotationY,
    npcs: [],
    nearestBoothId: null,
  });
  const [activeBooth, setActiveBooth] = useState<BoothConfig | null>(null);
  const [overlayPanel, setOverlayPanel] = useState<OverlayPanel>('none');
  const [nearShop, setNearShop] = useState<ShopConfig | null>(null);
  const [shopPanel, setShopPanel] = useState<ShopConfig | null>(null);
  const [muted, setMuted] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [webglError, setWebglError] = useState<string | null>(null);

  const screenStateRef = useRef(screenState);
  const activeBoothRef = useRef(activeBooth);
  const activeNpcRef = useRef(activeNpc);
  const overlayPanelRef = useRef(overlayPanel);
  const openedChestsRef = useRef(openedChests);
  const progressionRef = useRef(progression);
  const toastTimerRef = useRef<number | null>(null);

  screenStateRef.current = screenState;
  activeBoothRef.current = activeBooth;
  activeNpcRef.current = activeNpc;
  overlayPanelRef.current = overlayPanel;
  openedChestsRef.current = openedChests;
  progressionRef.current = progression;
  const shopPanelRef = useRef<ShopConfig | null>(null);
  shopPanelRef.current = shopPanel;
  const candiesRef = useRef(candies);
  candiesRef.current = candies;

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setHudToast({ message, key: Date.now() });
    toastTimerRef.current = window.setTimeout(() => {
      setHudToast(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  const openBooth = useCallback((booth: BoothConfig) => {
    if (screenStateRef.current !== 'playing' || activeBoothRef.current || overlayPanelRef.current !== 'none') return;
    setActiveNpc(null);
    engineRef.current?.setTalkingNpcId(null);
    soundEngine.playOpenBooth();
    setActiveBooth(booth);
  }, []);

  const closeBooth = useCallback(() => {
    if (!activeBoothRef.current) return;
    soundEngine.playCloseBooth();
    setActiveBooth(null);
  }, []);

  const handleOpenChest = useCallback(
    (chest: HiddenChestConfig) => {
      if (screenStateRef.current !== 'playing' || activeBoothRef.current || overlayPanelRef.current !== 'none') return;
      if (openedChestsRef.current.includes(chest.id)) return;

      const nextOpened = [...openedChestsRef.current, chest.id];
      openedChestsRef.current = nextOpened;
      setOpenedChests(nextOpened);
      setNearestChest(null);

      engineRef.current?.markChestOpened(chest.id);
      soundEngine.playWin(true);
      const coffreLevel = getPerkLevel(progressionRef.current.ownedPerks, 'coffre');
      const boostedReward = Math.round(chest.reward * (1 + 0.25 * coffreLevel));
      setCandies((prev) => applyHiddenChestReward(prev, boostedReward));
      setLastDelta({ amount: boostedReward, key: Date.now() });
      showToast(`${chest.label} ouvert ! +${boostedReward} bonbons`);
    },
    [showToast],
  );

  const handleTalkNpc = useCallback(
    (npc: NpcAgentState) => {
      if (screenStateRef.current !== 'playing' || activeBoothRef.current || overlayPanelRef.current !== 'none') return;
      soundEngine.playNpcGreet();
      engineRef.current?.setTalkingNpcId(npc.id);

      let tipGranted: number | null = null;
      if (!progressionRef.current.talkedNpcs.includes(npc.id)) {
        const entry = getNpcDialogue(npc.id);
        tipGranted = entry.tipReward;
        setCandies((prev) => prev + entry.tipReward);
        setLastDelta({ amount: entry.tipReward, key: Date.now() });
        setProgression((prev) =>
          prev.talkedNpcs.includes(npc.id)
            ? prev
            : { ...prev, talkedNpcs: [...prev.talkedNpcs, npc.id] },
        );
      }

      setActiveNpc({ npc, lineIndex: 0, tipGranted });
    },
    [],
  );

  const closeNpcDialogue = useCallback(() => {
    setActiveNpc(null);
    engineRef.current?.setTalkingNpcId(null);
  }, []);

  const handlePickupCollected = useCallback(
    (pickup: WorldPickupConfig) => {
      setCandies((prev) => prev + pickup.value);
      setLastDelta({ amount: pickup.value, key: Date.now() });
      setProgression((prev) => ({
        ...prev,
        pickupsCollected: prev.pickupsCollected + 1,
      }));
      showToast(`Cristal doré ramassé ! +${pickup.value} bonbons`);
    },
    [showToast],
  );

  const handleRaceFinished = useCallback(
    (placement: number, reward: number) => {
      soundEngine.playWin(placement === 1);
      setCandies((prev) => prev + reward);
      setLastDelta({ amount: reward, key: Date.now() });
      setConfettiKey((k) => k + 1);
      const placementLabel =
        placement === 1 ? '1re place 🥇' : placement === 2 ? '2e place 🥈' : placement === 3 ? '3e place 🥉' : '4e place';
      showToast(`Grand Prix terminé : ${placementLabel} ! +${reward} bonbons`);
    },
    [showToast],
  );

  const handleSkiRaceFinished = useCallback(
    (placement: number, reward: number) => {
      soundEngine.playWin(placement === 1);
      setCandies((prev) => prev + reward);
      setLastDelta({ amount: reward, key: Date.now() });
      setConfettiKey((k) => k + 1);
      setProgression((prev) => ({
        ...prev,
        totalWon: prev.totalWon + reward,
      }));
      const placementLabel =
        placement === 1 ? '1re place 🥇' : placement === 2 ? '2e place 🥈' : placement === 3 ? '3e place 🥉' : '4e place';
      showToast(`Descente du Mont Bonbon : ${placementLabel} ! +${reward} bonbons`);
    },
    [showToast],
  );

  const handleBuyShopItem = useCallback(
    (item: ShopItem) => {
      if (screenStateRef.current !== 'playing' || !shopPanelRef.current) return;
      const perkLevel =
        item.effect.kind === 'perk' ? getPerkLevel(progressionRef.current.ownedPerks, item.effect.perkId) : 0;
      const check = validatePurchase(candiesRef.current, item, perkLevel);
      if (!check.ok) {
        soundEngine.playLoss();
        showToast(check.reason ?? 'Achat impossible');
        return;
      }

      if (item.effect.kind === 'perk') {
        const perkId = item.effect.perkId;
        setProgression((prev) => ({
          ...prev,
          ownedPerks: {
            ...prev.ownedPerks,
            [perkId]: Math.min(item.maxLevel ?? 1, getPerkLevel(prev.ownedPerks, perkId) + 1),
          },
        }));
        setCandies((prev) => prev - check.cost);
        soundEngine.playWin(false);
        showToast(`${item.name} niveau ${perkLevel + 1} acquis ! (-${check.cost} bonbons)`);
        return;
      }

      setCandies((prev) => prev - check.cost);
      if (item.effect.kind === 'lottery') {
        const out = rollTicketOutcome();
        if (out.payout > 0) {
          setCandies((prev) => prev + out.payout);
          setLastDelta({ amount: out.payout - check.cost, key: Date.now() });
          setConfettiKey((k) => k + 1);
          soundEngine.playWin(out.payout >= 250);
        } else {
          soundEngine.playLoss();
        }
        showToast(out.label);
        return;
      }

      engineRef.current?.applyShopEffect(item.effect);
      soundEngine.playClick();
      showToast(`${item.name} consommé ! (-${check.cost} bonbons)`);
    },
    [showToast],
  );

  const handleStartRace = useCallback(() => {
    engineRef.current?.startRaceCountdown();
  }, []);

  const handleBoardLoaner = useCallback(() => {
    engineRef.current?.boardRaceLoaner();
    showToast('Monoplace Prêtée au volant ! Rendez-vous à la ligne de départ.');
  }, [showToast]);

  const handleBoardMotoLoaner = useCallback(() => {
    engineRef.current?.boardMotoLoaner();
    showToast('Moto Cross Bonbon prête ! Enchaînez bosses, sauts et figures.');
  }, [showToast]);

  const handleRoomChange = useCallback((roomLabel: string) => {
    setCurrentRoom(roomLabel);
    if (roomLabel.startsWith('Salon')) {
      setProgression((prev) =>
        prev.visitedRooms.includes(roomLabel)
          ? prev
          : { ...prev, visitedRooms: [...prev.visitedRooms, roomLabel] },
      );
    }
  }, []);

  const handleOpenGarage = useCallback(() => {
    if (screenStateRef.current !== 'playing' || activeBoothRef.current || overlayPanelRef.current !== 'none') return;
    setActiveNpc(null);
    engineRef.current?.setTalkingNpcId(null);
    soundEngine.playOpenBooth();
    setOverlayPanel('garage');
  }, []);

  useEffect(() => {
    document.body.dataset.state = screenState;
    engineRef.current?.setScreenState(screenState);
  }, [screenState]);

  const anyModalOpen = Boolean(activeBooth) || overlayPanel !== 'none' || Boolean(activeNpc);

  useEffect(() => {
    engineRef.current?.setMovementBlocked(anyModalOpen);
  }, [anyModalOpen]);

  useEffect(() => {
    saveCandies(candies);
  }, [candies]);

  useEffect(() => {
    saveOpenedChests(openedChests);
  }, [openedChests]);

  useEffect(() => {
    saveProgression(progression);
  }, [progression]);

  useEffect(() => {
    saveGarageState(garageState);
  }, [garageState]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: CasinoEngine | null = null;
    try {
      engine = new CasinoEngine(mount, {
        initialOpenedChests: openedChestsRef.current,
        onNearestBoothChange: setNearestBooth,
        onInteractRequest: openBooth,
        onNearestChestChange: setNearestChest,
        onOpenChestRequest: handleOpenChest,
        onNearestNpcChange: setNearestNpc,
        onTalkNpcRequest: handleTalkNpc,
        onNearGarageChange: setNearGarage,
        onOpenGarageRequest: handleOpenGarage,
        onDrivingStateChange: setDrivingState,
        onFlyingStateChange: setFlyingState,
        onTrainStateChange: setTrainState,
        onOpenTrainModalRequest: (stationId) => {
          setTrainStationFocus(stationId);
          setOverlayPanel('train');
        },
        onSkiStateChange: setSkiState,
        onSkiBonus: (bonbons, summary) => {
          setCandies((prev) => prev + bonbons);
          setLastDelta({ amount: bonbons, key: Date.now() });
          setConfettiKey((k) => k + 1);
          setProgression((prev) => ({
            ...prev,
            totalWon: prev.totalWon + bonbons,
          }));
          showToast(summary);
        },
        onSkiRaceStateChange: setSkiRaceState,
        onSkiRaceFinished: handleSkiRaceFinished,
        onPickupCollected: handlePickupCollected,
        onMovementHudUpdate: setMovementHud,
        onRoomChange: handleRoomChange,
        onMinimapUpdate: setMinimapSnapshot,
        onRaceStateChange: setRaceState,
        onRaceFinished: handleRaceFinished,
        onCircuitNearChange: setCircuitNear,
        onNearShopChange: setNearShop,
        onOpenShopRequest: (shop: ShopConfig) => {
          setShopPanel(shop);
          setOverlayPanel('shop');
        },
        onMotoBonus: (bonbons, summary) => {
          setCandies((prev) => prev + bonbons);
          setLastDelta({ amount: bonbons, key: Date.now() });
          setConfettiKey((k) => k + 1);
          setProgression((prev) => ({
            ...prev,
            totalWon: prev.totalWon + bonbons,
          }));
          showToast(summary);
        },
      });

      const initialOutfit =
        OUTFITS.find((o) => o.id === progressionRef.current.equippedOutfitId) ?? OUTFITS[0];
      engine.setOutfitColors(initialOutfit.suitHex, initialOutfit.accentHex, initialOutfit.hatHex);
      engine.setScreenState(screenStateRef.current);
      engineRef.current = engine;

      // Hook QA/debug (tests automatisés & support) — sans effet sur le gameplay normal
      (window as unknown as Record<string, unknown>).__casino = {
        teleport: (zoneId: string) => engineRef.current?.teleportToZone(zoneId),
        boardLoaner: () => engineRef.current?.boardRaceLoaner(),
        boardMotoLoaner: () => engineRef.current?.boardMotoLoaner(),
        boardAircraft: (kind: AircraftKind) => engineRef.current?.boardAircraft(kind),
        boardTrain: () => engineRef.current?.boardTrain(),
        travelStation: (stationId: string) => engineRef.current?.travelToTrainStation(stationId),
        warpSkiSummit: () => engineRef.current?.warpToSkiSummit(true),
        startSkiRace: () => engineRef.current?.startSkiRace(true),
        placeCar: (x: number, z: number) => engineRef.current?.debugPlaceCar(x, z),
        warp: (x: number, z: number) => engineRef.current?.debugPlacePlayer(x, z),
        startRace: () => engineRef.current?.startRaceCountdown(),
      };
      setWebglError(null);
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'WebGL indisponible');
    }

    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      engine?.dispose();
      engineRef.current = null;
    };
  }, [openBooth, handleOpenChest, handleTalkNpc, handleOpenGarage, handlePickupCollected, handleRoomChange, handleRaceFinished, handleSkiRaceFinished, showToast]);



  const handleLoadingComplete = useCallback(() => {
    setIsLoading(false);
    soundEngine.unlock();
    soundEngine.startBgm();
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (next) {
        soundEngine.stopBgm();
      } else {
        soundEngine.startBgm();
      }
      return next;
    });
  }, []);

  const handleApplyOutcome = useCallback(
    (bet: number, basePayout: number, wonBig: boolean) => {
      const prog = progressionRef.current;
      const boosted = computeBoostedPayout(bet, basePayout, prog.totalWon, prog.winStreak);
      const finalPayout = boosted.finalPayout;
      const trefleLevel = getPerkLevel(prog.ownedPerks, 'trefle');
      const trefleBonus =
        trefleLevel > 0 && finalPayout > bet ? Math.round((finalPayout - bet) * 0.03 * trefleLevel) : 0;

      setCandies((prev) => {
        const next = applyWagerOutcome(prev, bet, finalPayout) + trefleBonus;
        const net = next - prev;
        setLastDelta({ amount: net, key: Date.now() });
        return next;
      });

      const boothId = activeBoothRef.current?.id;
      setProgression((prev) => {
        const nextStreak = boosted.isWin ? prev.winStreak + 1 : boosted.isPush ? prev.winStreak : 0;
        const netProfit = Math.max(0, finalPayout - bet);
        const nextPlayed =
          boothId && !prev.playedGames.includes(boothId) ? [...prev.playedGames, boothId] : prev.playedGames;

        return {
          ...prev,
          totalRounds: prev.totalRounds + 1,
          totalWon: prev.totalWon + (finalPayout > 0 ? finalPayout : 0),
          winStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          biggestWin: Math.max(prev.biggestWin, netProfit),
          playedGames: nextPlayed,
        };
      });

      if (boosted.bonusCandies > 0) {
        showToast(`Bonus VIP & Série : +${boosted.bonusCandies} bonbons offerts !`);
      }

      if (finalPayout > 0) {
        if (wonBig || finalPayout >= bet) {
          setConfettiKey((k) => k + 1);
        }
        engineRef.current?.triggerWinConfetti(boothId);
      }
    },
    [showToast],
  );

  const handleClaimDailyGift = useCallback(() => {
    const now = Date.now();
    const prog = progressionRef.current;
    if (!isDailyGiftReady(prog.lastDailyGiftAt, now)) return;

    const reward = computeDailyGiftReward(prog.dailyStreak, prog.totalWon);
    soundEngine.playWin(true);
    setCandies((prev) => prev + reward);
    setLastDelta({ amount: reward, key: Date.now() });
    setProgression((prev) => ({
      ...prev,
      lastDailyGiftAt: now,
      dailyStreak: prev.dailyStreak + 1,
      totalWon: prev.totalWon + reward,
    }));
    showToast(`Cadeau quotidien réclamé : +${reward} bonbons !`);
  }, [showToast]);

  const handleClaimQuest = useCallback(
    (questId: string) => {
      const quest = QUEST_DEFINITIONS.find((q) => q.id === questId);
      if (!quest) return;
      const prog = progressionRef.current;
      if (prog.claimedQuests.includes(questId)) return;
      if (getQuestProgressValue(quest, prog, openedChestsRef.current.length) < quest.target) return;

      soundEngine.playWin(true);
      setCandies((prev) => prev + quest.reward);
      setLastDelta({ amount: quest.reward, key: Date.now() });
      setProgression((prev) => ({
        ...prev,
        claimedQuests: [...prev.claimedQuests, questId],
        totalWon: prev.totalWon + quest.reward,
      }));
      showToast(`Défi « ${quest.title} » validé : +${quest.reward} bonbons !`);
    },
    [showToast],
  );

  const handleSelectOrBuyOutfit = useCallback(
    (outfit: OutfitConfig) => {
      const prog = progressionRef.current;
      const unlocked = prog.unlockedOutfits.includes(outfit.id);
      if (!unlocked) {
        if (candies < outfit.cost) return;
        setCandies((prev) => prev - outfit.cost);
        setLastDelta({ amount: -outfit.cost, key: Date.now() });
      }
      soundEngine.playWin(false);
      engineRef.current?.setOutfitColors(outfit.suitHex, outfit.accentHex, outfit.hatHex);
      setProgression((prev) => ({
        ...prev,
        unlockedOutfits: prev.unlockedOutfits.includes(outfit.id)
          ? prev.unlockedOutfits
          : [...prev.unlockedOutfits, outfit.id],
        equippedOutfitId: outfit.id,
      }));
      showToast(`Tenue équipée : ${outfit.name}`);
    },
    [candies, showToast],
  );

  const handleTeleport = useCallback(
    (zoneId: string) => {
      if (engineRef.current?.teleportToZone(zoneId)) {
        setOverlayPanel('none');
        showToast('Téléportation VIP effectuée !');
      }
    },
    [showToast],
  );

  const handleBuyCar = useCallback(
    (car: GarageCarConfig) => {
      const result = purchaseGarageCar(candies, garageState.ownedCarIds, car.id);
      if (!result.ok) {
        if (result.reason) showToast(result.reason);
        return;
      }
      soundEngine.playWin(true);
      setCandies(result.nextCandies);
      setLastDelta({ amount: -car.price, key: Date.now() });
      setGarageState({
        ownedCarIds: result.nextOwnedCarIds,
        selectedCarId: car.id,
      });
      showToast(`${car.name} achetée ! Cliquez sur Conduire pour partir.`);
    },
    [candies, garageState.ownedCarIds, showToast],
  );

  const handleDriveCar = useCallback(
    (car: GarageCarConfig) => {
      if (!garageState.ownedCarIds.includes(car.id)) return;
      setGarageState((prev) => ({ ...prev, selectedCarId: car.id }));
      setOverlayPanel('none');
      engineRef.current?.spawnAndBoardCar(car);
      showToast(`Au volant : ${car.name} !`);
    },
    [garageState.ownedCarIds, showToast],
  );

  const handleRescueCandies = useCallback(() => {
    soundEngine.playWin(false);
    setCandies((prev) => applyRescueBonus(prev, RESCUE_CANDIES));
    setLastDelta({ amount: RESCUE_CANDIES, key: Date.now() });
  }, []);

  const handleResetCandies = useCallback(() => {
    soundEngine.playClick();
    setCandies(INITIAL_CANDIES);
    setLastDelta({ amount: INITIAL_CANDIES, key: Date.now() });
  }, []);

  const handleResetRun = useCallback(() => {
    soundEngine.playClick();
    setCandies(INITIAL_CANDIES);
    setOpenedChests([]);
    openedChestsRef.current = [];
    setLastDelta(null);
    setHudToast(null);
    setActiveBooth(null);
    setActiveNpc(null);
    setOverlayPanel('none');
    engineRef.current?.setTalkingNpcId(null);
    engineRef.current?.resetOpenedChests();
    engineRef.current?.resetPlayerPosition();
    setScreenState('playing');
  }, []);

  const handleMoveJoystick = useCallback((input: JoystickInput) => {
    engineRef.current?.setMoveJoystick(input);
  }, []);

  const handleCameraJoystick = useCallback((input: JoystickInput) => {
    engineRef.current?.setCameraJoystick(input);
  }, []);

  const claimableQuestsCount = useMemo(
    () =>
      QUEST_DEFINITIONS.filter(
        (q) =>
          !progression.claimedQuests.includes(q.id) &&
          getQuestProgressValue(q, progression, openedChests.length) >= q.target,
      ).length,
    [progression, openedChests.length],
  );

  const dailyReady = isDailyGiftReady(progression.lastDailyGiftAt);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && !e.repeat) {
        handleToggleMute();
        return;
      }

      if (e.code === 'Escape' && !e.repeat) {
        if (activeBoothRef.current) {
          closeBooth();
        } else if (overlayPanelRef.current !== 'none') {
          setOverlayPanel('none');
        } else if (activeNpcRef.current) {
          closeNpcDialogue();
        } else if (screenStateRef.current === 'playing') {
          setScreenState('paused');
        } else if (screenStateRef.current === 'paused') {
          setScreenState('playing');
        }
        return;
      }

      if (screenStateRef.current === 'playing' && !activeBoothRef.current && !e.repeat) {
        if (e.code === 'KeyJ') {
          setActiveNpc(null);
          engineRef.current?.setTalkingNpcId(null);
          setOverlayPanel((prev) => (prev === 'passport' ? 'none' : 'passport'));
          return;
        }
        if (e.code === 'KeyV') {
          setActiveNpc(null);
          engineRef.current?.setTalkingNpcId(null);
          setOverlayPanel((prev) => (prev === 'wardrobe' ? 'none' : 'wardrobe'));
          return;
        }
        if (e.code === 'Tab') {
          e.preventDefault();
          setActiveNpc(null);
          engineRef.current?.setTalkingNpcId(null);
          setOverlayPanel((prev) => (prev === 'map' ? 'none' : 'map'));
          return;
        }
        if (e.code === 'KeyP' && overlayPanelRef.current === 'none' && !activeNpcRef.current) {
          setScreenState('paused');
        }
      } else if (screenStateRef.current === 'paused' && e.code === 'KeyP' && !e.repeat) {
        setScreenState('playing');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeBooth, closeNpcDialogue, handleToggleMute]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#120408]">
      {isLoading && <LoadingScreen onComplete={handleLoadingComplete} />}
      <div ref={canvasMountRef} data-testid="casino-canvas-mount" className="fixed inset-0 z-0" />

      {webglError && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-xl p-4 bg-[#24060d] border border-amber-400/60 text-xs text-amber-100 shadow-2xl">
          <strong className="block text-amber-300 mb-1">Rendu 3D indisponible</strong>
          <span>Activez l’accélération matérielle / WebGL dans votre navigateur ({webglError}).</span>
        </div>
      )}

      {screenState === 'playing' && (
        <>
          <TouchJoysticks
            active={!anyModalOpen}
            disableMoveStick={drivingState.isDriving}
            onMoveChange={handleMoveJoystick}
            onCameraChange={handleCameraJoystick}
          />
          <GameHud
            candies={candies}
            lastDelta={lastDelta}
            currentRoom={currentRoom}
            openedChestsCount={openedChests.length}
            totalChestsCount={HIDDEN_CHESTS.length}
            totalWon={progression.totalWon}
            winStreak={progression.winStreak}
            claimableQuestsCount={claimableQuestsCount}
            dailyGiftReady={dailyReady}
            movementHud={movementHud}
            hudToast={hudToast}
            nearestBooth={nearestBooth}
            nearestChest={nearestChest}
            nearestNpc={nearestNpc}
            nearGarage={nearGarage}
            drivingState={drivingState}
            flyingState={flyingState}
            trainState={trainState}
            skiState={skiState}
            minimapSnapshot={minimapSnapshot}
            modalOpen={anyModalOpen}
            muted={muted}
            raceState={raceState}
            skiRaceState={skiRaceState}
            circuitNear={circuitNear}
            nearShop={nearShop}
            onOpenShop={(shop) => {
              setShopPanel(shop);
              setOverlayPanel('shop');
            }}
            onToggleMute={handleToggleMute}
            onPause={() => setScreenState('paused')}
            onOpenPassport={() => setOverlayPanel('passport')}
            onOpenWardrobe={() => setOverlayPanel('wardrobe')}
            onOpenMap={() => setOverlayPanel('map')}
            onOpenMobileInfo={() => setOverlayPanel('info')}
            onOpenMobileOptions={() => setOverlayPanel('options')}
            onOpenGarage={handleOpenGarage}
            onToggleCar={() => engineRef.current?.toggleBoardOrExitCar()}
            onBoardAircraft={(kind) => engineRef.current?.boardAircraft(kind)}
            onExitAircraft={() => engineRef.current?.exitAircraft(false)}
            onOpenTrainModal={(stationId) => {
              setTrainStationFocus(stationId);
              setOverlayPanel('train');
            }}
            onBoardTrain={() => {
              if (engineRef.current?.boardTrain()) {
                showToast('À bord du Candy Express !');
              }
            }}
            onExitTrain={() => engineRef.current?.exitTrain(false)}
            onWarpSkiSummit={() => engineRef.current?.warpToSkiSummit()}
            onStartSkiRace={() => engineRef.current?.startSkiRace()}
            onSkiTouchControls={(opts) => engineRef.current?.setSkiTouchControls(opts)}
            onBoostToggle={(held) => engineRef.current?.setBoostHeld(held)}
            onFlightVertical={(val) => engineRef.current?.setFlightVertical(val)}
            onOpenBooth={openBooth}
            onOpenChest={handleOpenChest}
            onTalkNpc={handleTalkNpc}
            onDash={() => engineRef.current?.triggerDash()}
            onSprintToggle={(held) => engineRef.current?.setSprintHeld(held)}
            onRescueCandies={handleRescueCandies}
            onStartRace={handleStartRace}
            onBoardLoaner={handleBoardLoaner}
            onBoardMotoLoaner={handleBoardMotoLoaner}
            onDriveTouchControls={(opts) => engineRef.current?.setDriveTouchControls(opts)}
            onMotoStuntControls={(opts) => engineRef.current?.setMotoStuntControls(opts)}
          />
        </>
      )}

      {screenState === 'playing' && activeNpc && !activeBooth && overlayPanel === 'none' && (
        <NpcDialogueCard
          npc={activeNpc.npc}
          lineIndex={activeNpc.lineIndex}
          tipGranted={activeNpc.tipGranted}
          onNextLine={() =>
            setActiveNpc((prev) => (prev ? { ...prev, lineIndex: prev.lineIndex + 1 } : null))
          }
          onClose={closeNpcDialogue}
        />
      )}

      {screenState === 'playing' && (overlayPanel === 'info' || overlayPanel === 'options') && (
        <MobileHubModal
          mode={overlayPanel}
          candies={candies}
          currentRoom={currentRoom}
          openedChestsCount={openedChests.length}
          totalChestsCount={HIDDEN_CHESTS.length}
          progression={progression}
          movementHud={movementHud}
          claimableQuestsCount={claimableQuestsCount}
          muted={muted}
          onSwitchPanel={(panel: NavigableMobilePanel) => setOverlayPanel(panel)}
          onClaimDailyGift={handleClaimDailyGift}
          onRescueCandies={handleRescueCandies}
          onToggleMute={handleToggleMute}
          onPause={() => setScreenState('paused')}
          onResetRun={handleResetRun}
          onReturnTitle={() => {
            setActiveBooth(null);
            setActiveNpc(null);
            setOverlayPanel('none');
            setScreenState('title');
          }}
          onClose={() => setOverlayPanel('none')}
        />
      )}

      {screenState === 'playing' && overlayPanel === 'passport' && (
        <PassportModal
          progression={progression}
          openedChestsCount={openedChests.length}
          claimableQuestsCount={claimableQuestsCount}
          onSwitchPanel={(panel: NavigableMobilePanel) => setOverlayPanel(panel)}
          onClaimDailyGift={handleClaimDailyGift}
          onClaimQuest={handleClaimQuest}
          onClose={() => setOverlayPanel('none')}
        />
      )}

      {screenState === 'playing' && overlayPanel === 'wardrobe' && (
        <WardrobeModal
          balance={candies}
          unlockedOutfits={progression.unlockedOutfits}
          equippedOutfitId={progression.equippedOutfitId}
          claimableQuestsCount={claimableQuestsCount}
          dailyGiftReady={dailyReady}
          onSwitchPanel={(panel: NavigableMobilePanel) => setOverlayPanel(panel)}
          onSelectOrBuy={handleSelectOrBuyOutfit}
          onClose={() => setOverlayPanel('none')}
        />
      )}

      {screenState === 'playing' && overlayPanel === 'map' && (
        <WorldMapModal
          snapshot={minimapSnapshot}
          visitedRooms={progression.visitedRooms}
          currentRoom={currentRoom}
          claimableQuestsCount={claimableQuestsCount}
          dailyGiftReady={dailyReady}
          onSwitchPanel={(panel: NavigableMobilePanel) => setOverlayPanel(panel)}
          onTeleport={handleTeleport}
          onClose={() => setOverlayPanel('none')}
        />
      )}

      {screenState === 'playing' && overlayPanel === 'garage' && (
        <GarageModal
          balance={candies}
          ownedCarIds={garageState.ownedCarIds}
          selectedCarId={garageState.selectedCarId}
          onBuyCar={handleBuyCar}
          onDriveCar={handleDriveCar}
          onClose={() => setOverlayPanel('none')}
        />
      )}

      {screenState === 'playing' && overlayPanel === 'shop' && shopPanel && (
        <ShopModal
          shop={shopPanel}
          balance={candies}
          perkLevels={progression.ownedPerks}
          onBuy={handleBuyShopItem}
          onClose={() => setOverlayPanel('none')}
        />
      )}

      {screenState === 'playing' && overlayPanel === 'train' && (
        <TrainModal
          currentStationId={trainStationFocus ?? trainState.nearStationId}
          isRidingTrain={trainState.isRiding}
          nearTrain={trainState.nearTrain}
          stoppedStationName={trainState.stoppedStationName}
          onTravelToStation={(stationId) => {
            if (engineRef.current?.travelToTrainStation(stationId)) {
              setOverlayPanel('none');
              showToast('Arrivée en gare du Candy Express !');
            }
          }}
          onBoardTrain={() => {
            if (engineRef.current?.boardTrain()) {
              setOverlayPanel('none');
              showToast('À bord du Candy Express !');
            }
          }}
          onClose={() => setOverlayPanel('none')}
        />
      )}

      {screenState === 'playing' && activeBooth && (
        <MiniGameModal
          booth={activeBooth}
          balance={candies}
          confettiBurstKey={confettiKey}
          onApplyOutcome={handleApplyOutcome}
          onRescueCandies={handleRescueCandies}
          onResetCandies={handleResetCandies}
          onClose={closeBooth}
        />
      )}

      {screenState === 'paused' && (
        <PauseModal
          candies={candies}
          onResume={() => setScreenState('playing')}
          onResetRun={handleResetRun}
          onReturnTitle={() => {
            setActiveBooth(null);
            setActiveNpc(null);
            setOverlayPanel('none');
            setScreenState('title');
          }}
        />
      )}
    </main>
  );
}
