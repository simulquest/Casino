import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Bike,
  Car,
  Compass,
  Flag,
  Flame,
  Gem,
  Gift,
  MapPin,
  MessageCircle,
  Pause,
  Plane,
  RotateCcw,
  Settings,
  Shirt,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { BoothConfig, HiddenChestConfig, RESCUE_CANDIES } from '../game/config';
import { MinimapSnapshot } from '../game/minimap';
import { NpcAgentState } from '../game/npcLogic';
import { getStreakBonusPct, getVipRank } from '../game/progression';
import { AircraftKind } from '../game/vehiclePhysics';
import { CircuitNearState, DrivingHudState, FlyingHudState, MovementHudState, RaceHudState, SkiHudState, SkiRaceHudState, TrainHudState } from '../scene/CasinoEngine';
import { ShopConfig } from '../game/shop';
import { CandyCoinIcon } from './CandyIcons';
import { Minimap } from './Minimap';

interface GameHudProps {
  candies: number;
  lastDelta: { amount: number; key: number } | null;
  currentRoom: string;
  openedChestsCount: number;
  totalChestsCount: number;
  totalWon: number;
  winStreak: number;
  claimableQuestsCount: number;
  dailyGiftReady: boolean;
  movementHud: MovementHudState;
  hudToast: { message: string; key: number } | null;
  nearestBooth: BoothConfig | null;
  nearestChest: HiddenChestConfig | null;
  nearestNpc: NpcAgentState | null;
  nearGarage: boolean;
  drivingState: DrivingHudState;
  flyingState: FlyingHudState;
  trainState: TrainHudState;
  skiState: SkiHudState;
  minimapSnapshot: MinimapSnapshot;
  modalOpen: boolean;
  muted: boolean;
  raceState: RaceHudState | null;
  skiRaceState: SkiRaceHudState | null;
  circuitNear: CircuitNearState;
  nearShop: ShopConfig | null;
  onOpenShop: (shop: ShopConfig) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenPassport: () => void;
  onOpenWardrobe: () => void;
  onOpenMap: () => void;
  onOpenMobileInfo: () => void;
  onOpenMobileOptions: () => void;
  onOpenGarage: () => void;
  onToggleCar: () => void;
  onBoardAircraft: (kind: AircraftKind) => void;
  onExitAircraft: () => void;
  onOpenTrainModal: (stationId: string | null) => void;
  onBoardTrain: () => void;
  onExitTrain: () => void;
  onWarpSkiSummit: () => void;
  onStartSkiRace: () => void;
  onSkiTouchControls: (opts: { grab?: boolean; flip?: number; spin?: number; jump?: boolean }) => void;
  onBoostToggle: (held: boolean) => void;
  onFlightVertical: (val: number) => void;
  onOpenBooth: (booth: BoothConfig) => void;
  onOpenChest: (chest: HiddenChestConfig) => void;
  onTalkNpc: (npc: NpcAgentState) => void;
  onDash: () => void;
  onSprintToggle: (held: boolean) => void;
  onRescueCandies: () => void;
  onStartRace: () => void;
  onBoardLoaner: () => void;
  onBoardMotoLoaner: () => void;
  onDriveTouchControls: (opts: { throttle?: number; steer?: number }) => void;
  onMotoStuntControls: (opts: { wheelie?: -1 | 0 | 1; flip?: number; spin?: number; jump?: boolean }) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  candies,
  lastDelta,
  currentRoom,
  openedChestsCount,
  totalChestsCount,
  totalWon,
  winStreak,
  claimableQuestsCount,
  dailyGiftReady,
  movementHud,
  hudToast,
  nearestBooth,
  nearestChest,
  nearestNpc,
  nearGarage,
  drivingState,
  flyingState,
  trainState,
  skiState,
  minimapSnapshot,
  modalOpen,
  muted,
  raceState,
  skiRaceState,
  circuitNear,
  nearShop,
  onOpenShop,
  onToggleMute,
  onPause,
  onOpenPassport,
  onOpenWardrobe,
  onOpenMap,
  onOpenMobileInfo,
  onOpenMobileOptions,
  onOpenGarage,
  onToggleCar,
  onBoardAircraft,
  onExitAircraft,
  onOpenTrainModal,
  onBoardTrain,
  onExitTrain,
  onWarpSkiSummit,
  onStartSkiRace,
  onSkiTouchControls,
  onBoostToggle,
  onFlightVertical,
  onOpenBooth,
  onOpenChest,
  onTalkNpc,
  onDash,
  onSprintToggle,
  onRescueCandies,
  onStartRace,
  onBoardLoaner,
  onBoardMotoLoaner,
  onDriveTouchControls,
  onMotoStuntControls,
}) => {
  const vip = getVipRank(totalWon).current;
  const streakBonus = getStreakBonusPct(winStreak);
  const dashReady = movementHud.dashCooldownRatio <= 0.02;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 md:p-5">
      {/* Top Row: Minimalist 4-Button Strip on Phone (< md) / Full HUD on Desktop (>= md) */}
      <div className="flex flex-col items-stretch">
        {/* Phone Top Strip (<= 4 compact buttons opening navigable panels) */}
        <div
          data-testid="mobile-top-bar"
          className="flex md:hidden items-center justify-between gap-1.5 pointer-events-auto"
        >
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-btn-info"
            aria-label="Infos du joueur et bonbons"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMobileInfo();
            }}
            className="relative h-9 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-extrabold tabular-nums text-amber-300 cursor-pointer shrink-0"
            style={{
              background: 'rgba(26, 6, 12, 0.9)',
              border: '1.5px solid rgba(245, 196, 81, 0.6)',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.45)',
            }}
          >
            <CandyCoinIcon className="w-4 h-4 shrink-0" />
            <span>{candies}</span>
            {dailyGiftReady && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            )}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="mobile-btn-map"
              aria-label="Carte et téléportation"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              className="h-9 px-2.5 rounded-xl flex items-center gap-1 text-[11px] font-extrabold text-amber-200 cursor-pointer"
              style={{
                background: 'rgba(26, 6, 12, 0.9)',
                border: '1.5px solid rgba(245, 196, 81, 0.45)',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.45)',
              }}
            >
              <Compass className="w-3.5 h-3.5 text-amber-300" />
              <span>Carte</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="mobile-btn-passport"
              aria-label="Passeport et Défis"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenPassport();
              }}
              className="relative h-9 px-2.5 rounded-xl flex items-center gap-1 text-[11px] font-extrabold text-amber-200 cursor-pointer"
              style={{
                background: 'rgba(26, 6, 12, 0.9)',
                border:
                  claimableQuestsCount > 0 || dailyGiftReady
                    ? '1.5px solid #34d399'
                    : '1.5px solid rgba(245, 196, 81, 0.45)',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.45)',
              }}
            >
              <Award className="w-3.5 h-3.5 text-amber-300" />
              <span>Défis</span>
              {claimableQuestsCount > 0 && (
                <span className="min-w-[15px] h-[15px] px-1 rounded-full bg-emerald-400 text-[#052e16] text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                  {claimableQuestsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="mobile-btn-options"
              aria-label="Options et menu"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMobileOptions();
              }}
              className="h-9 px-2.5 rounded-xl flex items-center gap-1 text-[11px] font-extrabold text-amber-200 cursor-pointer"
              style={{
                background: 'rgba(26, 6, 12, 0.9)',
                border: '1.5px solid rgba(245, 196, 81, 0.45)',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.45)',
              }}
            >
              <Settings className="w-3.5 h-3.5 text-amber-300" />
              <span>Menu</span>
            </button>
          </div>
        </div>

        {hudToast && (
          <div
            key={`m-${hudToast.key}`}
            className={`md:hidden self-center ${
              drivingState.isDriving || flyingState.isFlying ? 'mt-14' : 'mt-1.5'
            } px-3 py-1 rounded-xl text-[11px] font-extrabold text-emerald-200 bg-emerald-950/95 border border-emerald-400/60 shadow-lg max-w-[92vw] text-center`}
          >
            {hudToast.message}
          </div>
        )}

        {/* Desktop Full HUD (hidden on phone) */}
        <div className="hidden md:flex items-start justify-between gap-3">
          <div className="flex flex-col items-start gap-2 pointer-events-auto max-w-[60vw]">
            <div
              data-testid="candy-counter"
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl"
              style={{
                background: 'rgba(26, 6, 12, 0.9)',
                border: '1.5px solid rgba(245, 196, 81, 0.6)',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
              }}
            >
              <CandyCoinIcon className="w-7 h-7 shrink-0" />
              <div className="leading-tight min-w-0">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] font-semibold truncate">
                  <span className="text-amber-200/75">Bonbons</span>
                  <span aria-hidden="true" className="text-amber-400/50">·</span>
                  <span style={{ color: vip.color }}>{vip.title}</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span
                    data-testid="candy-balance-value"
                    className="text-2xl font-extrabold tabular-nums text-amber-300"
                  >
                    {candies}
                  </span>
                  {winStreak >= 2 && (
                    <span data-testid="win-streak-badge" className="text-[11px] font-bold tabular-nums text-emerald-300">
                      Série ×{winStreak} (+{streakBonus}%)
                    </span>
                  )}
                </div>
              </div>
              {lastDelta && lastDelta.amount !== 0 && (
                <span
                  key={lastDelta.key}
                  className={`ml-1 text-xs font-bold tabular-nums px-1.5 py-0.5 rounded ${
                    lastDelta.amount > 0 ? 'bg-emerald-900/90 text-emerald-300' : 'bg-rose-950/90 text-rose-300'
                  }`}
                >
                  {lastDelta.amount > 0 ? `+${lastDelta.amount}` : lastDelta.amount}
                </span>
              )}
            </div>

            <div
              className="flex items-center gap-2 px-3 py-1 rounded-lg text-[11px] font-bold text-amber-200/90 tabular-nums"
              style={{
                background: 'rgba(26, 6, 12, 0.84)',
                border: '1px solid rgba(245, 196, 81, 0.35)',
              }}
            >
              <span data-testid="room-indicator" className="inline-flex items-center gap-1 leading-tight">
                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">{currentRoom}</span>
              </span>
              <span aria-hidden="true" className="text-amber-400/50">·</span>
              <span data-testid="chest-counter" className="inline-flex items-center gap-1 leading-tight">
                <Gem className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                Coffres {openedChestsCount}/{totalChestsCount}
              </span>
            </div>

            {!drivingState.isDriving && !flyingState.isFlying && !trainState.isRiding && !skiState.active && (
              <div
                className="w-44 px-2.5 py-1 rounded-lg flex items-center gap-2"
                style={{
                  background: 'rgba(26, 6, 12, 0.82)',
                  border: '1px solid rgba(245, 196, 81, 0.25)',
                }}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200/75 shrink-0">
                  Énergie
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-[#120408] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      movementHud.isSprinting ? 'bg-amber-300' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${movementHud.stamina}%` }}
                  />
                </div>
              </div>
            )}

            {dailyGiftReady && !modalOpen && (
              <button
                type="button"
                data-testid="hud-daily-gift-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenPassport();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-400 text-[#052e16] hover:bg-emerald-300 cursor-pointer shadow-lg"
              >
                <Gift className="w-3.5 h-3.5" />
                Cadeau du Palais prêt !
              </button>
            )}

            {hudToast && (
              <div
                key={hudToast.key}
                data-testid="chest-toast"
                className="px-3 py-1.5 rounded-xl text-xs font-extrabold text-emerald-200 bg-emerald-950/95 border border-emerald-400/60 shadow-lg"
              >
                {hudToast.message}
              </div>
            )}

            {candies <= 0 && !modalOpen && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRescueCandies();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer shadow-lg"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Bonus de secours (+{RESCUE_CANDIES})
              </button>
            )}
          </div>

          {/* Top-Right Compact Utility Controls + Clickable Live Minimap */}
          <div className="flex flex-col items-end gap-2 shrink-0">
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                data-testid="btn-open-passport"
                aria-label="Passeport VIP, Défis et Cadeau (J)"
                title="Passeport VIP & Défis [J]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenPassport();
                }}
                className="relative w-10 h-10 rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
                style={{
                  background: 'rgba(26, 6, 12, 0.88)',
                  border:
                    claimableQuestsCount > 0 || dailyGiftReady
                      ? '1.5px solid #34d399'
                      : '1.5px solid rgba(245, 196, 81, 0.45)',
                }}
              >
                <Award className="w-4 h-4" />
                {claimableQuestsCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-emerald-400 text-[#052e16] text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                    {claimableQuestsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-testid="btn-open-wardrobe"
                aria-label="Vestiaire du Baron (V)"
                title="Vestiaire du Baron [V]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenWardrobe();
                }}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
                style={{
                  background: 'rgba(26, 6, 12, 0.88)',
                  border: '1.5px solid rgba(245, 196, 81, 0.45)',
                }}
              >
                <Shirt className="w-4 h-4" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-testid="btn-open-map"
                aria-label="Grand Plan et Téléportation (Tab)"
                title="Grand Plan & Téléporteur [Tab]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenMap();
                }}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
                style={{
                  background: 'rgba(26, 6, 12, 0.88)',
                  border: '1.5px solid rgba(245, 196, 81, 0.45)',
                }}
              >
                <Compass className="w-4 h-4" />
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label={muted ? 'Activer le son (M)' : 'Couper le son (M)'}
                title={muted ? 'Activer le son [M]' : 'Couper le son [M]'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
                style={{
                  background: 'rgba(26, 6, 12, 0.88)',
                  border: '1.5px solid rgba(245, 196, 81, 0.45)',
                }}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label="Pause (P)"
                title="Pause [P]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
                style={{
                  background: 'rgba(26, 6, 12, 0.88)',
                  border: '1.5px solid rgba(245, 196, 81, 0.45)',
                }}
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>

            {!modalOpen && (
              <div className="mt-1">
                <Minimap
                  snapshot={minimapSnapshot}
                  onOpenMap={onOpenMap}
                />
              </div>
            )}
          </div>
        </div>

        {/* Race HUD : décompte, course en direct & résultat (ancré en haut au centre) */}
        {raceState && raceState.status !== 'idle' && !modalOpen && (
          <div className="pointer-events-none flex justify-center mt-2 md:fixed md:top-5 md:left-1/2 md:-translate-x-1/2 md:mt-0 md:z-20">
            <div
              data-testid="race-hud"
              className="px-4 py-2 rounded-2xl text-center min-w-[240px]"
              style={{
                background: 'rgba(26, 10, 6, 0.95)',
                border: '2px solid rgba(251, 146, 60, 0.8)',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
              }}
            >
              {raceState.status === 'countdown' && (
                <>
                  <div className="text-[10px] uppercase tracking-[0.18em] text-orange-200/80 font-bold">
                    Circuit Vitesse Bonbon
                  </div>
                  <div data-testid="race-countdown" className="text-3xl font-extrabold text-amber-300 tabular-nums leading-tight">
                    {raceState.countdown > 0 ? raceState.countdown : 'GO !'}
                  </div>
                </>
              )}
              {raceState.status === 'racing' && (
                <div className="flex items-center justify-center gap-3 sm:gap-5 text-[11px] sm:text-xs font-bold text-orange-100 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Flag className="w-3.5 h-3.5 text-orange-300" />
                    Tour <span className="text-amber-300 tabular-nums">{raceState.lap}/{raceState.totalLaps}</span>
                  </span>
                  <span>
                    Porte <span className="text-amber-300 tabular-nums">{raceState.nextGate}/{raceState.totalGates}</span>
                  </span>
                  <span>
                    Position <span className="text-amber-300 tabular-nums">{raceState.position}/{raceState.racerCount}</span>
                  </span>
                  <span className="tabular-nums text-sky-200">{raceState.timeSec.toFixed(1)}s</span>
                </div>
              )}
              {raceState.status === 'finished' && raceState.placement !== null && (
                <>
                  <div className="text-lg font-extrabold text-amber-300 leading-tight">
                    {raceState.placement === 1 ? '🥇 1re place !' : raceState.placement === 2 ? '🥈 2e place' : raceState.placement === 3 ? '🥉 3e place' : '4e place'}
                  </div>
                  <div className="text-xs font-bold text-emerald-300">
                    Récompense : +{raceState.reward} bonbons
                  </div>
                  {raceState.standings.length > 0 && (
                    <div data-testid="race-standings" className="mt-1.5 space-y-0.5">
                      {raceState.standings.map((s) => (
                        <div
                          key={s.place}
                          className={`flex items-center justify-between gap-4 text-[11px] font-bold px-2 py-0.5 rounded ${
                            s.isPlayer ? 'bg-amber-400/25 text-amber-200' : 'text-orange-100/80'
                          }`}
                        >
                          <span className="truncate">{s.place}. {s.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Ski Downhill Race HUD (ancré en haut au centre, vue 3D dégagée) */}
        {skiRaceState && skiRaceState.status !== 'idle' && !modalOpen && (
          <div className="pointer-events-none flex justify-center mt-2 md:fixed md:top-5 md:left-1/2 md:-translate-x-1/2 md:mt-0 md:z-20">
            <div
              data-testid="ski-race-hud"
              className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl text-center min-w-[220px]"
              style={{
                background: 'rgba(10, 26, 44, 0.95)',
                border: '2px solid rgba(56, 189, 248, 0.85)',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
              }}
            >
              {skiRaceState.status === 'countdown' && (
                <>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-cyan-200/85 font-bold">
                    Descente · Mont Bonbon
                  </div>
                  <div data-testid="ski-race-countdown" className="text-2xl sm:text-3xl font-extrabold text-amber-300 tabular-nums leading-tight">
                    {skiRaceState.countdown > 0 ? skiRaceState.countdown : 'GO !'}
                  </div>
                </>
              )}
              {skiRaceState.status === 'racing' && (
                <div className="flex items-center justify-center gap-2.5 sm:gap-4 text-[11px] sm:text-xs font-bold text-cyan-100 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Flag className="w-3.5 h-3.5 text-amber-300" />
                    Balise <span className="text-amber-300 tabular-nums">{skiRaceState.checkpoint}/{skiRaceState.totalCheckpoints}</span>
                  </span>
                  <span>
                    Slalom <span className="text-emerald-300 tabular-nums">{skiRaceState.gatesPassed}/{skiRaceState.totalGates}</span>
                  </span>
                  <span>
                    Pos <span className="text-amber-300 tabular-nums">{skiRaceState.position}/{skiRaceState.racerCount}</span>
                  </span>
                  <span className="tabular-nums text-sky-200">{skiRaceState.timeSec.toFixed(1)}s</span>
                </div>
              )}
              {skiRaceState.status === 'finished' && skiRaceState.placement !== null && (
                <>
                  <div className="text-base sm:text-lg font-extrabold text-amber-300 leading-tight">
                    {skiRaceState.placement === 1 ? '🥇 1re place !' : skiRaceState.placement === 2 ? '🥈 2e place' : skiRaceState.placement === 3 ? '🥉 3e place' : '4e place'}
                  </div>
                  <div className="text-xs font-bold text-emerald-300">
                    Récompense : +{skiRaceState.reward} bonbons
                  </div>
                  {skiRaceState.standings.length > 0 && (
                    <div data-testid="ski-race-standings" className="mt-1.5 space-y-0.5">
                      {skiRaceState.standings.map((s) => (
                        <div
                          key={s.place}
                          className={`flex items-center justify-between gap-4 text-[11px] font-bold px-2 py-0.5 rounded ${
                            s.isPlayer ? 'bg-amber-400/25 text-amber-200' : 'text-cyan-100/80'
                          }`}
                        >
                          <span className="truncate">{s.place}. {s.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Row: Contextual Interaction Prompt / Driving & Flight Bar (Center) + Mobility Controls (Right) */}
      <div className="relative flex flex-col sm:flex-row items-center sm:items-end justify-center gap-2 pb-1 sm:pb-4 min-h-[56px]">
        {!drivingState.isDriving && !flyingState.isFlying && nearestBooth && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="interact-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenBooth(nearestBooth);
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(36, 7, 16, 0.94)',
              border: '2px solid #f5c451',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-400 text-[#24060d] font-extrabold text-sm shadow">
              E
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-amber-200">
                Appuyez sur [E] pour jouer
              </span>
              <span className="block text-[11px] sm:text-xs text-rose-200/85 font-medium">
                {nearestBooth.name}
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !nearestBooth && nearestChest && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="chest-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenChest(nearestChest);
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(36, 7, 16, 0.94)',
              border: '2px solid #fde047',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-400 text-[#24060d] font-extrabold text-sm shadow">
              E
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-amber-200">
                Appuyez sur [E] pour ouvrir · Coffre secret
              </span>
              <span className="block text-[11px] sm:text-xs text-emerald-300 font-semibold">
                {nearestChest.label} (+{nearestChest.reward} bonbons)
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !nearestBooth && !nearestChest && nearGarage && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="garage-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenGarage();
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(12, 34, 58, 0.95)',
              border: '2px solid #38bdf8',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-400 text-slate-950 font-extrabold text-sm shadow">
              E
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-sky-200">
                Appuyez sur [E] · Garage Candy Motors
              </span>
              <span className="block text-[11px] sm:text-xs text-amber-300 font-semibold">
                Acheter & conduire une voiture
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !nearestBooth && !nearestChest && !nearGarage && nearShop && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="shop-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShop(nearShop);
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(36, 7, 16, 0.94)',
              border: `2px solid ${nearShop.accentCss}`,
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg font-extrabold text-sm shadow"
              style={{ background: nearShop.accentCss, color: '#24060d' }}
            >
              E
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-amber-200">
                Appuyez sur [E] pour acheter
              </span>
              <span className="block text-[11px] sm:text-xs font-semibold" style={{ color: nearShop.accentCss }}>
                {nearShop.name} · {nearShop.items.length} article(s)
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !nearestBooth && !nearestChest && !nearGarage && !nearShop && flyingState.nearAircraftKind && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="aircraft-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              if (flyingState.nearAircraftKind) {
                onBoardAircraft(flyingState.nearAircraftKind);
              }
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(10, 32, 42, 0.96)',
              border: '2px solid #2dd4bf',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-teal-400 text-slate-950 font-extrabold text-sm shadow">
              E
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-teal-200">
                Appuyez sur [E] pour piloter
              </span>
              <span className="block text-[11px] sm:text-xs text-amber-300 font-semibold">
                {flyingState.nearAircraftName} · Aérodrome Candy Wing
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !nearestBooth && !nearestChest && !nearGarage && !nearShop && !flyingState.nearAircraftKind && drivingState.nearMotoLoaner && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="moto-loaner-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onBoardMotoLoaner();
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(38, 10, 20, 0.95)',
              border: '2px solid #f43f5e',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-rose-500 text-white font-extrabold text-sm shadow">
              F
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-rose-200">
                Appuyez sur [E / F] pour rider
              </span>
              <span className="block text-[11px] sm:text-xs text-amber-300 font-semibold">
                Moto Cross Bonbon · Terrain de Ride Moto
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !nearestBooth && !nearestChest && !nearGarage && !nearShop && !flyingState.nearAircraftKind && !drivingState.nearMotoLoaner && circuitNear.nearLoaner && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="loaner-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onBoardLoaner();
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(26, 10, 6, 0.95)',
              border: '2px solid #fb923c',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-orange-400 text-[#24060d] font-extrabold text-sm shadow">
              E
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-orange-200">
                Appuyez sur [E] pour monter
              </span>
              <span className="block text-[11px] sm:text-xs text-amber-300 font-semibold">
                Monoplace Prêtée · Circuit Vitesse Bonbon
              </span>
            </div>
          </button>
        )}

        {drivingState.isDriving && circuitNear.nearRaceStart && (!raceState || raceState.status === 'idle') && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="race-start-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onStartRace();
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(26, 10, 6, 0.95)',
              border: '2px solid #fde047',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-400 text-[#24060d] font-extrabold text-sm shadow">
              <Flag className="w-4 h-4" />
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-amber-200">
                Appuyez sur [E] pour courir
              </span>
              <span className="block text-[11px] sm:text-xs text-orange-300 font-semibold">
                Grand Prix · 2 tours · Jusqu’à +220 bonbons
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !nearestBooth && !nearestChest && !nearGarage && !circuitNear.nearLoaner && !flyingState.nearAircraftKind && drivingState.nearParkedCar && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="board-car-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCar();
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(12, 34, 58, 0.95)',
              border: '2px solid #34d399',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-400 text-slate-950 font-extrabold text-sm shadow">
              F
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-emerald-200">
                Appuyez sur [F] pour monter
              </span>
              <span className="block text-[11px] sm:text-xs text-sky-200 font-semibold">
                {drivingState.activeCarName}
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !trainState.isRiding && !nearestBooth && !nearestChest && !nearGarage && !nearShop && !flyingState.nearAircraftKind && !circuitNear.nearLoaner && !drivingState.nearParkedCar && trainState.nearStationId && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="train-station-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenTrainModal(trainState.nearStationId);
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(28, 10, 16, 0.95)',
              border: '2px solid #fbbf24',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-400 text-[#24060d] font-extrabold text-sm shadow">
              E
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-amber-200">
                Appuyez sur [E] · {trainState.nearStationName}
              </span>
              <span className="block text-[11px] sm:text-xs text-rose-200 font-semibold">
                Réseau Candy Express · Choisir une gare
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !trainState.isRiding && !drivingState.nearParkedCar && trainState.nearTrain && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="board-train-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onBoardTrain();
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(14, 34, 52, 0.95)',
              border: '2px solid #38bdf8',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-400 text-slate-950 font-extrabold text-sm shadow">
              F
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-sky-200">
                Appuyez sur [F] · Monter dans le Train
              </span>
              <span className="block text-[11px] sm:text-xs text-amber-300 font-semibold">
                Candy Express panoramique
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !trainState.isRiding && !nearestBooth && !nearestChest && !nearGarage && !nearShop && !flyingState.nearAircraftKind && !trainState.nearStationId && skiState.nearChairlift && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="chairlift-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onWarpSkiSummit();
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(10, 30, 48, 0.95)',
              border: '2px solid #67e8f9',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-cyan-300 text-slate-950 font-extrabold text-sm shadow">
              E
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-cyan-200">
                Appuyez sur [E] · Télésiège du Mont Bonbon
              </span>
              <span className="block text-[11px] sm:text-xs text-amber-300 font-semibold">
                Monter au sommet pour skier
              </span>
            </div>
          </button>
        )}

        {!drivingState.isDriving && !flyingState.isFlying && !trainState.isRiding && !nearestBooth && !nearestChest && !nearGarage && !flyingState.nearAircraftKind && !drivingState.nearParkedCar && !trainState.nearStationId && !skiState.nearChairlift && nearestNpc && !modalOpen && (
          <button
            type="button"
            data-interact="true"
            data-testid="npc-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onTalkNpc(nearestNpc);
            }}
            className="pointer-events-auto animate-candy-float flex items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl cursor-pointer transition-transform active:scale-95"
            style={{
              background: 'rgba(36, 7, 16, 0.94)',
              border: '2px solid #f472b6',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-pink-400 text-[#24060d] font-extrabold text-sm shadow">
              <MessageCircle className="w-4 h-4" />
            </span>
            <div className="text-left">
              <span className="block text-xs sm:text-sm font-bold text-amber-200">
                Appuyez sur [E] pour discuter
              </span>
              <span className="block text-[11px] sm:text-xs text-pink-200 font-semibold">
                {nearestNpc.name}
              </span>
            </div>
          </button>
        )}

        {/* Compact Car & Moto Driving HUD + Stunt Banner */}
        {drivingState.isDriving && !modalOpen && (
          <div className="pointer-events-none fixed top-12 left-1/2 -translate-x-1/2 md:top-auto md:bottom-5 z-20 flex flex-col items-center gap-1.5 max-w-[94vw]">
            {drivingState.isMoto && (drivingState.activeTricks.length > 0 || drivingState.lastStuntText) && (
              <div
                data-testid={drivingState.activeTricks.length > 0 ? 'moto-active-tricks' : 'moto-last-stunt'}
                className="px-3.5 py-1 rounded-xl text-xs sm:text-sm font-extrabold shadow-lg border whitespace-nowrap"
                style={{
                  background: drivingState.activeTricks.length > 0 ? 'rgba(56, 12, 28, 0.96)' : 'rgba(6, 52, 34, 0.95)',
                  borderColor: drivingState.activeTricks.length > 0 ? '#fb7185' : '#34d399',
                  color: drivingState.activeTricks.length > 0 ? '#fde047' : '#a7f3d0',
                }}
              >
                {drivingState.activeTricks.length > 0
                  ? `Figure Moto : ${drivingState.activeTricks.join(' + ')}`
                  : drivingState.lastStuntText}
              </div>
            )}
            <div
              data-testid="driving-hud"
              className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-1.5 sm:py-2 rounded-2xl"
              style={{
                background: drivingState.isMoto ? 'rgba(28, 10, 20, 0.94)' : 'rgba(14, 23, 38, 0.94)',
                border: drivingState.boostActive
                  ? '2px solid #38bdf8'
                  : drivingState.isMoto
                    ? '2px solid rgba(244, 63, 94, 0.72)'
                    : '2px solid rgba(56, 189, 248, 0.65)',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
              }}
            >
              {drivingState.isMoto ? (
                <Bike className="w-5 h-5 text-rose-400 shrink-0 hidden sm:block" />
              ) : (
                <Car className="w-5 h-5 text-sky-400 shrink-0 hidden sm:block" />
              )}
              <div className="leading-tight min-w-[82px]">
                <span className="block text-[10px] font-bold text-sky-200 whitespace-nowrap">
                  {drivingState.activeCarName}
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span data-testid="driving-speed" className="text-sm sm:text-base font-extrabold tabular-nums text-amber-300">
                    {drivingState.speedKmh} km/h
                  </span>
                  {drivingState.airborne ? (
                    <span className="text-[9px] font-extrabold uppercase text-rose-300">Air</span>
                  ) : drivingState.isDrifting ? (
                    <span className="text-[9px] font-extrabold uppercase text-orange-300">Drift</span>
                  ) : null}
                </div>
              </div>

              <div className="w-16 sm:w-22">
                <div className="flex items-center justify-between text-[9px] font-extrabold uppercase text-sky-200/85 mb-0.5">
                  <span>Nitro</span>
                  <span className="tabular-nums">{drivingState.boostCharge}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden border border-sky-400/25">
                  <div
                    data-testid="car-boost-bar"
                    className={`h-full transition-all duration-100 ${
                      drivingState.boostActive ? 'bg-cyan-300' : 'bg-sky-400'
                    }`}
                    style={{ width: `${drivingState.boostCharge}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                tabIndex={-1}
                data-testid="btn-toggle-car"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleCar();
                }}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-rose-500/90 hover:bg-rose-400 text-white cursor-pointer shrink-0"
              >
                Sortir [F]
              </button>
            </div>
          </div>
        )}

        {/* Compact Flight HUD (Airplane & Helicopter) */}
        {flyingState.isFlying && !modalOpen && (
          <div
            data-testid="flying-hud"
            className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-2 rounded-2xl max-w-[94vw]"
            style={{
              background: 'rgba(10, 28, 38, 0.95)',
              border: flyingState.boostActive
                ? '2px solid #2dd4bf'
                : '2px solid rgba(45, 212, 191, 0.65)',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <Plane className="w-5 h-5 text-teal-300 shrink-0 hidden sm:block" />
            <div className="leading-tight min-w-[92px]">
              <span className="block text-[10px] font-bold text-teal-200 truncate max-w-[130px]">
                {flyingState.activeAircraftName}
              </span>
              <div className="flex items-baseline gap-2 text-xs sm:text-sm font-extrabold tabular-nums">
                <span data-testid="flight-speed" className="text-amber-300">
                  {flyingState.speedKmh} km/h
                </span>
                <span data-testid="flight-altitude" className="text-teal-300">
                  Alt {flyingState.altitudeM}m
                </span>
              </div>
            </div>

            <div className="w-16 sm:w-22">
              <div className="flex items-center justify-between text-[9px] font-extrabold uppercase text-teal-200/85 mb-0.5">
                <span>Boost</span>
                <span className="tabular-nums">{flyingState.boostCharge}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden border border-teal-400/25">
                <div
                  className={`h-full transition-all duration-100 ${
                    flyingState.boostActive ? 'bg-amber-300' : 'bg-teal-400'
                  }`}
                  style={{ width: `${flyingState.boostCharge}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              tabIndex={-1}
              data-testid="btn-exit-aircraft"
              disabled={!flyingState.canLandExit}
              onClick={(e) => {
                e.currentTarget.blur();
                onExitAircraft();
              }}
              title={flyingState.canLandExit ? 'Sortir de l’appareil [F]' : 'Descendez [C] près du sol pour sortir'}
              className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 ${
                flyingState.canLandExit
                  ? 'bg-rose-500/90 hover:bg-rose-400 text-white cursor-pointer'
                  : 'bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              {flyingState.canLandExit ? 'Sortir [F]' : 'En vol'}
            </button>
          </div>
        )}

        {/* Compact Train Passenger HUD */}
        {trainState.isRiding && !modalOpen && (
          <div
            data-testid="train-hud"
            className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-2 rounded-2xl max-w-[94vw]"
            style={{
              background: 'rgba(26, 9, 16, 0.95)',
              border: '2px solid rgba(251, 191, 36, 0.78)',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <div className="leading-tight min-w-[120px]">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-300">
                À bord du Candy Express
              </span>
              <span className="block text-xs sm:text-sm font-extrabold text-rose-100">
                {trainState.stoppedStationName ? `Arrêt : ${trainState.stoppedStationName}` : 'En circulation dans Candy City'}
              </span>
            </div>
            <button
              type="button"
              tabIndex={-1}
              data-testid="btn-train-stations"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenTrainModal(null);
              }}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer shrink-0"
            >
              Gares [E]
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="btn-exit-train"
              onClick={(e) => {
                e.currentTarget.blur();
                onExitTrain();
              }}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-rose-500/90 hover:bg-rose-400 text-white cursor-pointer shrink-0"
            >
              Descendre [F]
            </button>
          </div>
        )}

        {/* Compact Ski Slope & Tricks HUD */}
        {skiState.active && !trainState.isRiding && !modalOpen && (
          <div
            data-testid="ski-hud"
            className="pointer-events-auto flex flex-col items-center gap-1.5 max-w-[94vw]"
          >
            {(skiState.activeTricks.length > 0 || skiState.lastResultText) && (
              <div
                data-testid={skiState.activeTricks.length > 0 ? 'ski-active-tricks' : 'ski-last-result'}
                className="px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold shadow-lg border"
                style={{
                  background: skiState.activeTricks.length > 0 ? 'rgba(14, 52, 82, 0.96)' : 'rgba(6, 52, 34, 0.95)',
                  borderColor: skiState.activeTricks.length > 0 ? '#38bdf8' : '#34d399',
                  color: skiState.activeTricks.length > 0 ? '#fde047' : '#a7f3d0',
                }}
              >
                {skiState.activeTricks.length > 0
                  ? `Figure en vol : ${skiState.activeTricks.join(' + ')}`
                  : skiState.lastResultText}
              </div>
            )}
            <div
              className="flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl justify-center"
              style={{
                background: 'rgba(10, 26, 44, 0.94)',
                border: skiState.airborne ? '2px solid #38bdf8' : '2px solid rgba(103, 232, 249, 0.6)',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
              }}
            >
              <div className="leading-tight">
                <span className="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  Mont Bonbon {skiState.airborne ? '· En vol !' : '· 3 Pistes'}
                </span>
                <div className="flex items-baseline gap-1.5 sm:gap-2 text-[11px] sm:text-sm font-extrabold tabular-nums">
                  <span data-testid="ski-speed" className="text-amber-300">{skiState.speedKmh} km/h</span>
                  <span className="text-cyan-200">{skiState.altitudeM}m</span>
                  <span data-testid="ski-slalom-count" className="text-emerald-300">
                    {skiState.gatesPassed}/{skiState.totalGates}
                  </span>
                </div>
              </div>
              {(!skiRaceState || skiRaceState.status === 'idle') && (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="btn-ski-race-start"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onStartSkiRace();
                  }}
                  className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl text-[11px] font-extrabold bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer shrink-0"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Course</span>
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                data-testid="btn-ski-summit"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onWarpSkiSummit();
                }}
                className="px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl text-[11px] font-extrabold bg-cyan-300 text-slate-950 hover:bg-cyan-200 cursor-pointer shrink-0"
              >
                Sommet
              </button>
            </div>
          </div>
        )}

        {/* Bottom-Right Contextual Action Controls (Compact & Mobile-Friendly) */}
        {!modalOpen && (
          <div className="sm:absolute sm:right-0 sm:bottom-4 flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
            {skiState.active ? (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="btn-ski-flip"
                  onPointerDown={() => onSkiTouchControls({ flip: -1 })}
                  onPointerUp={() => onSkiTouchControls({ flip: 0 })}
                  onPointerLeave={() => onSkiTouchControls({ flip: 0 })}
                  onPointerCancel={() => onSkiTouchControls({ flip: 0 })}
                  className="px-2.5 sm:px-3 py-2 rounded-xl text-[11px] font-extrabold bg-[#0c233a]/92 text-cyan-200 border border-cyan-400/55 cursor-pointer select-none"
                >
                  Backflip
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="btn-ski-grab"
                  onPointerDown={() => onSkiTouchControls({ jump: true, grab: true })}
                  onPointerUp={() => onSkiTouchControls({ grab: false })}
                  onPointerLeave={() => onSkiTouchControls({ grab: false })}
                  onPointerCancel={() => onSkiTouchControls({ grab: false })}
                  className="px-2.5 sm:px-3 py-2 rounded-xl text-[11px] font-extrabold bg-amber-400 text-[#24060d] border border-amber-200 cursor-pointer select-none"
                >
                  Saut / Grab
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="btn-ski-spin"
                  onPointerDown={() => onSkiTouchControls({ spin: 1 })}
                  onPointerUp={() => onSkiTouchControls({ spin: 0 })}
                  onPointerLeave={() => onSkiTouchControls({ spin: 0 })}
                  onPointerCancel={() => onSkiTouchControls({ spin: 0 })}
                  className="px-2.5 sm:px-3 py-2 rounded-xl text-[11px] font-extrabold bg-[#0c233a]/92 text-amber-300 border border-amber-400/55 cursor-pointer select-none"
                >
                  360°
                </button>
              </>
            ) : flyingState.isFlying ? (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="btn-flight-climb"
                  onPointerDown={() => onFlightVertical(1)}
                  onPointerUp={() => onFlightVertical(0)}
                  onPointerLeave={() => onFlightVertical(0)}
                  onPointerCancel={() => onFlightVertical(0)}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl text-[11px] font-extrabold bg-teal-400 text-slate-950 border border-teal-200 cursor-pointer select-none active:scale-95"
                  title="Monter [E / Espace]"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  Monter
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="btn-flight-descend"
                  onPointerDown={() => onFlightVertical(-1)}
                  onPointerUp={() => onFlightVertical(0)}
                  onPointerLeave={() => onFlightVertical(0)}
                  onPointerCancel={() => onFlightVertical(0)}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl text-[11px] font-extrabold bg-[#0b1f29]/90 text-teal-200 border border-teal-400/50 cursor-pointer select-none active:scale-95"
                  title="Descendre [C / Ctrl]"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  Descendre
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="btn-flight-boost"
                  onPointerDown={() => onBoostToggle(true)}
                  onPointerUp={() => onBoostToggle(false)}
                  onPointerLeave={() => onBoostToggle(false)}
                  onPointerCancel={() => onBoostToggle(false)}
                  className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl text-[11px] font-extrabold border cursor-pointer select-none ${
                    flyingState.boostActive
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-[#0b1f29]/90 text-amber-300 border-amber-400/50'
                  }`}
                  title="Postcombustion / Boost [Maj / B]"
                >
                  <Flame className="w-3.5 h-3.5" />
                  Boost
                </button>
              </>
            ) : drivingState.isDriving ? null : trainState.isRiding ? null : (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  onPointerDown={() => onSprintToggle(true)}
                  onPointerUp={() => onSprintToggle(false)}
                  onPointerLeave={() => onSprintToggle(false)}
                  onPointerCancel={() => onSprintToggle(false)}
                  className={`hidden md:inline-flex px-3 py-2 rounded-xl text-[11px] font-bold border cursor-pointer select-none ${
                    movementHud.isSprinting
                      ? 'bg-amber-400 text-[#24060d] border-amber-200'
                      : 'bg-[#1a060c]/88 text-amber-200 border-amber-400/40 hover:border-amber-300'
                  }`}
                  title="Maintenir pour sprinter [Maj]"
                >
                  Sprint [Maj]
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="btn-dash"
                  disabled={!dashReady}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onDash();
                  }}
                  className={`hidden md:inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-extrabold border select-none ${
                    dashReady
                      ? 'bg-amber-400 text-[#24060d] border-amber-200 hover:bg-amber-300 cursor-pointer'
                      : 'bg-[#1a060c]/85 text-amber-200/45 border-amber-400/20 cursor-not-allowed'
                  }`}
                  title="Propulsion rapide [Espace]"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Dash [Espace]
                </button>
              </>
            )}
          </div>
        )}

        {/* Ergonomic Driving Steering Buttons (Bottom-Left) + Pedals (Bottom-Right) for Cars & Motos */}
        {drivingState.isDriving && !modalOpen && (
          <>
            <div
              data-testid="driving-steer-controls"
              data-ui-interactive="true"
              className="fixed left-2.5 sm:left-5 bottom-3 sm:bottom-5 z-20 pointer-events-auto flex flex-col items-start gap-1.5 select-none touch-none"
            >
              {drivingState.isMoto && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-ui-interactive="true"
                    data-testid="btn-moto-wheelie-rear"
                    onPointerDown={() => onMotoStuntControls({ wheelie: 1, flip: -1 })}
                    onPointerUp={() => onMotoStuntControls({ wheelie: 0, flip: 0 })}
                    onPointerLeave={() => onMotoStuntControls({ wheelie: 0, flip: 0 })}
                    onPointerCancel={() => onMotoStuntControls({ wheelie: 0, flip: 0 })}
                    title="Roue Arrière / Backflip [R]"
                    className="px-2.5 py-2 rounded-xl text-[11px] font-extrabold bg-[#3b0a1c]/95 text-amber-300 border border-rose-400/65 hover:border-rose-300 cursor-pointer active:scale-95 touch-none shadow-lg"
                  >
                    Cabrage
                    <span className="block text-[9px] font-bold text-rose-200/80">Backflip [R]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-ui-interactive="true"
                    data-testid="btn-moto-wheelie-front"
                    onPointerDown={() => onMotoStuntControls({ wheelie: -1, flip: 1 })}
                    onPointerUp={() => onMotoStuntControls({ wheelie: 0, flip: 0 })}
                    onPointerLeave={() => onMotoStuntControls({ wheelie: 0, flip: 0 })}
                    onPointerCancel={() => onMotoStuntControls({ wheelie: 0, flip: 0 })}
                    title="Roue Avant Stoppie / Frontflip [C]"
                    className="px-2.5 py-2 rounded-xl text-[11px] font-extrabold bg-[#3b0a1c]/95 text-cyan-200 border border-cyan-400/60 hover:border-cyan-300 cursor-pointer active:scale-95 touch-none shadow-lg"
                  >
                    Stoppie
                    <span className="block text-[9px] font-bold text-cyan-200/80">Frontflip [C]</span>
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  tabIndex={-1}
                  data-ui-interactive="true"
                  data-testid="btn-steer-left"
                  aria-label="Tourner à gauche"
                  onPointerDown={() => onDriveTouchControls({ steer: 1 })}
                  onPointerUp={() => onDriveTouchControls({ steer: 0 })}
                  onPointerLeave={() => onDriveTouchControls({ steer: 0 })}
                  onPointerCancel={() => onDriveTouchControls({ steer: 0 })}
                  className="w-[68px] sm:w-[76px] h-[54px] sm:h-[58px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold text-amber-100 cursor-pointer active:scale-95 touch-none"
                  style={{
                    background: 'linear-gradient(180deg, rgba(30, 41, 59, 0.94), rgba(15, 23, 42, 0.97))',
                    border: '2px solid rgba(251, 191, 36, 0.65)',
                    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.55)',
                  }}
                >
                  <ArrowLeft className="w-5 h-5 text-amber-300" />
                  <span>Gauche</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-ui-interactive="true"
                  data-testid="btn-steer-right"
                  aria-label="Tourner à droite"
                  onPointerDown={() => onDriveTouchControls({ steer: -1 })}
                  onPointerUp={() => onDriveTouchControls({ steer: 0 })}
                  onPointerLeave={() => onDriveTouchControls({ steer: 0 })}
                  onPointerCancel={() => onDriveTouchControls({ steer: 0 })}
                  className="w-[68px] sm:w-[76px] h-[54px] sm:h-[58px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold text-amber-100 cursor-pointer active:scale-95 touch-none"
                  style={{
                    background: 'linear-gradient(180deg, rgba(30, 41, 59, 0.94), rgba(15, 23, 42, 0.97))',
                    border: '2px solid rgba(251, 191, 36, 0.65)',
                    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.55)',
                  }}
                >
                  <ArrowRight className="w-5 h-5 text-amber-300" />
                  <span>Droite</span>
                </button>
              </div>
            </div>

            <div
              data-testid="driving-pedal-controls"
              data-ui-interactive="true"
              className="fixed right-2.5 sm:right-5 bottom-3 sm:bottom-5 z-20 pointer-events-auto flex flex-col items-end gap-1.5 select-none touch-none"
            >
              <div className="flex items-center gap-1.5">
                {drivingState.isMoto && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-ui-interactive="true"
                    data-testid="btn-moto-jump"
                    onPointerDown={() => onMotoStuntControls({ jump: true, spin: 1 })}
                    onPointerUp={() => onMotoStuntControls({ spin: 0 })}
                    onPointerLeave={() => onMotoStuntControls({ spin: 0 })}
                    onPointerCancel={() => onMotoStuntControls({ spin: 0 })}
                    title="Saut & 360° [Espace / T]"
                    className="px-2.5 py-2 rounded-xl text-[11px] font-extrabold bg-amber-400 text-[#24060d] border border-amber-200 cursor-pointer active:scale-95 touch-none shadow-lg"
                  >
                    Saut / 360°
                  </button>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  data-ui-interactive="true"
                  data-testid="btn-car-boost"
                  onPointerDown={() => onBoostToggle(true)}
                  onPointerUp={() => onBoostToggle(false)}
                  onPointerLeave={() => onBoostToggle(false)}
                  onPointerCancel={() => onBoostToggle(false)}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-extrabold border cursor-pointer select-none active:scale-95 touch-none shadow-lg ${
                    drivingState.boostActive
                      ? 'bg-cyan-300 text-slate-950 border-white'
                      : 'bg-[#0e1726]/94 text-sky-300 border-sky-400/65 hover:border-sky-300'
                  }`}
                  title="Maintenir pour Nitro Boost [Maj / B]"
                >
                  <Flame className="w-3.5 h-3.5" />
                  Nitro
                </button>
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  tabIndex={-1}
                  data-ui-interactive="true"
                  data-testid="btn-pedal-brake"
                  aria-label="Freiner ou reculer"
                  onPointerDown={() => onDriveTouchControls({ throttle: -1 })}
                  onPointerUp={() => onDriveTouchControls({ throttle: 0 })}
                  onPointerLeave={() => onDriveTouchControls({ throttle: 0 })}
                  onPointerCancel={() => onDriveTouchControls({ throttle: 0 })}
                  className="w-[66px] sm:w-[74px] h-[54px] sm:h-[60px] rounded-t-xl rounded-b-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold text-rose-100 cursor-pointer active:translate-y-0.5 touch-none"
                  style={{
                    background: 'linear-gradient(180deg, rgba(159, 18, 57, 0.94), rgba(76, 5, 25, 0.98))',
                    border: '2px solid rgba(251, 113, 133, 0.78)',
                    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.58), inset 0 2px 0 rgba(255,255,255,0.2)',
                  }}
                >
                  <ArrowDown className="w-4 h-4 text-rose-200" />
                  <span>Frein</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-ui-interactive="true"
                  data-testid="btn-pedal-gas"
                  aria-label="Accélérer"
                  onPointerDown={() => onDriveTouchControls({ throttle: 1 })}
                  onPointerUp={() => onDriveTouchControls({ throttle: 0 })}
                  onPointerLeave={() => onDriveTouchControls({ throttle: 0 })}
                  onPointerCancel={() => onDriveTouchControls({ throttle: 0 })}
                  className="w-[74px] sm:w-[82px] h-[68px] sm:h-[76px] rounded-t-2xl rounded-b-lg flex flex-col items-center justify-center gap-0.5 text-xs font-extrabold text-emerald-50 cursor-pointer active:translate-y-0.5 touch-none"
                  style={{
                    background: 'linear-gradient(180deg, rgba(5, 150, 105, 0.95), rgba(6, 78, 59, 0.98))',
                    border: '2px solid rgba(52, 211, 153, 0.85)',
                    boxShadow: '0 10px 24px rgba(0, 0, 0, 0.6), inset 0 2px 0 rgba(255,255,255,0.25)',
                  }}
                >
                  <ArrowUp className="w-5 h-5 text-emerald-200" />
                  <span>Gaz</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
