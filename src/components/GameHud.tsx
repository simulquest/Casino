import React from 'react';
import {
  Award,
  Compass,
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
import { MovementHudState } from '../scene/CasinoEngine';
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
  minimapSnapshot: MinimapSnapshot;
  modalOpen: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenPassport: () => void;
  onOpenWardrobe: () => void;
  onOpenMap: () => void;
  onOpenBooth: (booth: BoothConfig) => void;
  onOpenChest: (chest: HiddenChestConfig) => void;
  onTalkNpc: (npc: NpcAgentState) => void;
  onDash: () => void;
  onSprintToggle: (held: boolean) => void;
  onRescueCandies: () => void;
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
  minimapSnapshot,
  modalOpen,
  muted,
  onToggleMute,
  onPause,
  onOpenPassport,
  onOpenWardrobe,
  onOpenMap,
  onOpenBooth,
  onOpenChest,
  onTalkNpc,
  onDash,
  onSprintToggle,
  onRescueCandies,
}) => {
  const vip = getVipRank(totalWon).current;
  const streakBonus = getStreakBonusPct(winStreak);
  const dashReady = movementHud.dashCooldownRatio <= 0.02;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Row: Candy Balance + VIP/Location (Left) & Utility Icons + Minimap (Right) */}
      <div className="flex items-start justify-between gap-3">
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
            <div className="leading-tight">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] font-semibold">
                <span className="text-amber-200/75">Bonbons</span>
                <span aria-hidden="true" className="text-amber-400/50">·</span>
                <span style={{ color: vip.color }}>{vip.title}</span>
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
        <div className="flex flex-col items-end gap-2">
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
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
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
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-400 text-[#052e16] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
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
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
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
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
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
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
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
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-amber-200 hover:text-amber-100 hover:border-amber-300 cursor-pointer"
              style={{
                background: 'rgba(26, 6, 12, 0.88)',
                border: '1.5px solid rgba(245, 196, 81, 0.45)',
              }}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {!modalOpen && (
            <div className="scale-90 origin-top-right sm:scale-100">
              <Minimap snapshot={minimapSnapshot} onOpenMap={onOpenMap} />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Contextual Interaction Prompt (Center) + Compact Sprint/Dash Buttons (Right) */}
      <div className="relative flex items-end justify-center pb-2 sm:pb-4 min-h-[56px]">
        {nearestBooth && !modalOpen && (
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

        {!nearestBooth && nearestChest && !modalOpen && (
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

        {!nearestBooth && !nearestChest && nearestNpc && !modalOpen && (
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

        {/* Bottom-Right Mobility Controls (Dash & Sprint) */}
        {!modalOpen && (
          <div className="absolute right-0 bottom-2 sm:bottom-4 flex items-center gap-2 pointer-events-auto">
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
          </div>
        )}
      </div>
    </div>
  );
};
