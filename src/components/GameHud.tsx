import React from 'react';
import {
  Award,
  Car,
  Compass,
  Flag,
  Gem,
  Gift,
  MapPin,
  MessageCircle,
  Pause,
  RotateCcw,
  Shirt,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { BoothConfig, HiddenChestConfig, RESCUE_CANDIES } from '../game/config';
import { MinimapSnapshot } from '../game/minimap';
import { NpcAgentState } from '../game/npcLogic';
import { getStreakBonusPct, getVipRank } from '../game/progression';
import { CircuitNearState, DrivingHudState, MovementHudState, RaceHudState } from '../scene/CasinoEngine';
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
  minimapSnapshot: MinimapSnapshot;
  modalOpen: boolean;
  muted: boolean;
  raceState: RaceHudState | null;
  circuitNear: CircuitNearState;
  nearShop: ShopConfig | null;
  onOpenShop: (shop: ShopConfig) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenPassport: () => void;
  onOpenWardrobe: () => void;
  onOpenMap: () => void;
  onOpenGarage: () => void;
  onToggleCar: () => void;
  onOpenBooth: (booth: BoothConfig) => void;
  onOpenChest: (chest: HiddenChestConfig) => void;
  onTalkNpc: (npc: NpcAgentState) => void;
  onDash: () => void;
  onSprintToggle: (held: boolean) => void;
  onRescueCandies: () => void;
  onStartRace: () => void;
  onBoardLoaner: () => void;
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
  minimapSnapshot,
  modalOpen,
  muted,
  raceState,
  circuitNear,
  nearShop,
  onOpenShop,
  onToggleMute,
  onPause,
  onOpenPassport,
  onOpenWardrobe,
  onOpenMap,
  onOpenGarage,
  onToggleCar,
  onOpenBooth,
  onOpenChest,
  onTalkNpc,
  onDash,
  onSprintToggle,
  onRescueCandies,
  onStartRace,
  onBoardLoaner,
}) => {
  const vip = getVipRank(totalWon).current;
  const streakBonus = getStreakBonusPct(winStreak);
  const dashReady = movementHud.dashCooldownRatio <= 0.02;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2 sm:p-5">
      {/* Top Row: Candy Balance + VIP/Location (Left) & Utility Icons + Minimap (Right) */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="flex flex-col items-start gap-1.5 sm:gap-2 pointer-events-auto max-w-[50vw] sm:max-w-[60vw]">
          <div
            data-testid="candy-counter"
            className="flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl"
            style={{
              background: 'rgba(26, 6, 12, 0.9)',
              border: '1.5px solid rgba(245, 196, 81, 0.6)',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
            }}
          >
            <CandyCoinIcon className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
            <div className="leading-tight min-w-0">
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] uppercase tracking-[0.1em] sm:tracking-[0.14em] font-semibold truncate">
                <span className="text-amber-200/75">Bonbons</span>
                <span aria-hidden="true" className="text-amber-400/50 hidden sm:inline">·</span>
                <span className="hidden sm:inline" style={{ color: vip.color }}>{vip.title}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span
                  data-testid="candy-balance-value"
                  className="text-xl sm:text-2xl font-extrabold tabular-nums text-amber-300"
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

          {/* Clean unboxed location & chest progress line */}
          <div
            className="flex flex-wrap items-center gap-2 px-3 py-1 rounded-lg text-[11px] font-bold text-amber-200/90 tabular-nums"
            style={{
              background: 'rgba(26, 6, 12, 0.84)',
              border: '1px solid rgba(245, 196, 81, 0.35)',
            }}
          >
            <span data-testid="room-indicator" className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              {currentRoom}
            </span>
            <span aria-hidden="true" className="text-amber-400/50">·</span>
            <span data-testid="chest-counter" className="inline-flex items-center gap-1">
              <Gem className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              Coffres {openedChestsCount}/{totalChestsCount}
            </span>
          </div>

          {/* Sprint Stamina Bar (always concise) */}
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
        <div className="flex flex-col items-end gap-1.5 sm:gap-2 shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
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
              className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
              style={{
                background: 'rgba(26, 6, 12, 0.88)',
                border:
                  claimableQuestsCount > 0 || dailyGiftReady
                    ? '1.5px solid #34d399'
                    : '1.5px solid rgba(245, 196, 81, 0.45)',
              }}
            >
              <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
              style={{
                background: 'rgba(26, 6, 12, 0.88)',
                border: '1.5px solid rgba(245, 196, 81, 0.45)',
              }}
            >
              <Shirt className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
              style={{
                background: 'rgba(26, 6, 12, 0.88)',
                border: '1.5px solid rgba(245, 196, 81, 0.45)',
              }}
            >
              <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
              style={{
                background: 'rgba(26, 6, 12, 0.88)',
                border: '1.5px solid rgba(245, 196, 81, 0.45)',
              }}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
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
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
              style={{
                background: 'rgba(26, 6, 12, 0.88)',
                border: '1.5px solid rgba(245, 196, 81, 0.45)',
              }}
            >
              <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>

          {!modalOpen && (
            <div className="scale-[0.76] origin-top-right sm:scale-100">
              <Minimap snapshot={minimapSnapshot} onOpenMap={onOpenMap} />
            </div>
          )}
        </div>
      </div>

      {/* Race HUD : décompte, course en direct & résultat */}
      {raceState && raceState.status !== 'idle' && !modalOpen && (
        <div className="pointer-events-none flex justify-center mt-1">
          <div
            data-testid="race-hud"
            className="px-4 py-2.5 rounded-2xl text-center min-w-[240px]"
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

      {/* Bottom Row: Contextual Interaction Prompt / Driving Bar (Center) + Mobility Controls (Right) */}
      <div className="relative flex flex-col sm:flex-row items-center sm:items-end justify-center gap-2 pb-1 sm:pb-4 min-h-[56px]">
        {!drivingState.isDriving && nearestBooth && !modalOpen && (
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

        {!drivingState.isDriving && !nearestBooth && nearestChest && !modalOpen && (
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

        {!drivingState.isDriving && !nearestBooth && !nearestChest && nearGarage && !modalOpen && (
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

        {!drivingState.isDriving && !nearestBooth && !nearestChest && !nearGarage && nearShop && !modalOpen && (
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

        {!drivingState.isDriving && !nearestBooth && !nearestChest && !nearGarage && !nearShop && circuitNear.nearLoaner && !modalOpen && (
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

        {!drivingState.isDriving && !nearestBooth && !nearestChest && !nearGarage && !circuitNear.nearLoaner && drivingState.nearParkedCar && !modalOpen && (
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

        {!drivingState.isDriving && !nearestBooth && !nearestChest && !nearGarage && !drivingState.nearParkedCar && nearestNpc && !modalOpen && (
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

        {drivingState.isDriving && !modalOpen && (
          <div
            data-testid="driving-hud"
            className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-2xl"
            style={{
              background: 'rgba(14, 23, 38, 0.94)',
              border: '2px solid rgba(56, 189, 248, 0.72)',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
            }}
          >
            <Car className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="leading-tight">
              <span className="block text-[11px] font-bold text-sky-200 truncate max-w-[160px]">
                {drivingState.activeCarName}
              </span>
              <span data-testid="driving-speed" className="block text-sm font-extrabold tabular-nums text-amber-300">
                {drivingState.speedKmh} km/h
              </span>
            </div>
            <button
              type="button"
              tabIndex={-1}
              data-testid="btn-toggle-car"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCar();
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-rose-500/90 hover:bg-rose-400 text-white cursor-pointer"
            >
              Sortir [F]
            </button>
          </div>
        )}

        {/* Bottom-Right Mobility Controls (Sprint/Turbo & Dash/Brake) */}
        {!modalOpen && (
          <div className="sm:absolute sm:right-0 sm:bottom-4 flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              onPointerDown={() => onSprintToggle(true)}
              onPointerUp={() => onSprintToggle(false)}
              onPointerLeave={() => onSprintToggle(false)}
              onPointerCancel={() => onSprintToggle(false)}
              className={`px-3 py-2 rounded-xl text-[11px] font-bold border cursor-pointer select-none ${
                movementHud.isSprinting
                  ? 'bg-amber-400 text-[#24060d] border-amber-200'
                  : 'bg-[#1a060c]/88 text-amber-200 border-amber-400/40 hover:border-amber-300'
              }`}
              title={drivingState.isDriving ? 'Maintenir pour Turbo [Maj]' : 'Maintenir pour sprinter [Maj]'}
            >
              {drivingState.isDriving ? 'Turbo [Maj]' : 'Sprint [Maj]'}
            </button>

            {!drivingState.isDriving && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="btn-dash"
                disabled={!dashReady}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onDash();
                }}
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-extrabold border select-none ${
                  dashReady
                    ? 'bg-amber-400 text-[#24060d] border-amber-200 hover:bg-amber-300 cursor-pointer'
                    : 'bg-[#1a060c]/85 text-amber-200/45 border-amber-400/20 cursor-not-allowed'
                }`}
                title="Propulsion rapide [Espace]"
              >
                <Zap className="w-3.5 h-3.5" />
                Dash [Espace]
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
