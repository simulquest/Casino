import React from 'react';
import {
  Award,
  Gem,
  Gift,
  Home,
  Info,
  MapPin,
  Pause,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { RESCUE_CANDIES } from '../game/config';
import { PlayerProgressionState, getStreakBonusPct, getVipRank, isDailyGiftReady } from '../game/progression';
import { MovementHudState } from '../scene/CasinoEngine';
import { CandyCoinIcon } from './CandyIcons';
import { MobilePanelNav, NavigableMobilePanel } from './MobilePanelNav';

interface MobileHubModalProps {
  mode: 'info' | 'options';
  candies: number;
  currentRoom: string;
  openedChestsCount: number;
  totalChestsCount: number;
  progression: PlayerProgressionState;
  movementHud: MovementHudState;
  claimableQuestsCount: number;
  muted: boolean;
  onSwitchPanel: (panel: NavigableMobilePanel) => void;
  onClaimDailyGift: () => void;
  onRescueCandies: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onResetRun: () => void;
  onReturnTitle: () => void;
  onClose: () => void;
}

export const MobileHubModal: React.FC<MobileHubModalProps> = ({
  mode,
  candies,
  currentRoom,
  openedChestsCount,
  totalChestsCount,
  progression,
  movementHud,
  claimableQuestsCount,
  muted,
  onSwitchPanel,
  onClaimDailyGift,
  onRescueCandies,
  onToggleMute,
  onPause,
  onResetRun,
  onReturnTitle,
  onClose,
}) => {
  const vip = getVipRank(progression.totalWon).current;
  const streakBonus = getStreakBonusPct(progression.winStreak);
  const dailyReady = isDailyGiftReady(progression.lastDailyGiftAt);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-black/70"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        data-testid={mode === 'info' ? 'mobile-info-modal' : 'mobile-options-modal'}
        className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-2xl p-4 sm:p-6"
        style={{
          background: 'rgba(24, 6, 12, 0.98)',
          border: '2px solid rgba(245, 196, 81, 0.72)',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.85)',
        }}
      >
        <MobilePanelNav
          active={mode}
          claimableCount={claimableQuestsCount}
          dailyReady={dailyReady}
          onSelect={onSwitchPanel}
        />

        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-amber-300/80 font-bold">
              {mode === 'info' ? 'Tableau de bord' : 'Système & Audio'}
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-amber-300 flex items-center gap-2">
              {mode === 'info' ? <Info className="w-5 h-5" /> : <Settings className="w-5 h-5" />}
              {mode === 'info' ? 'Infos du Joueur' : 'Options du Jeu'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#3a0a18] hover:bg-[#521023] text-amber-200 border border-amber-400/35 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'info' ? (
          <div className="space-y-3">
            {/* Bonbons & VIP */}
            <div className="p-3.5 rounded-xl bg-[#340a16] border border-amber-400/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <CandyCoinIcon className="w-8 h-8 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wider font-bold text-amber-200/75">
                    Bonbons · <span style={{ color: vip.color }}>{vip.title}</span>
                  </div>
                  <div className="text-2xl font-extrabold tabular-nums text-amber-300">{candies}</div>
                </div>
              </div>
              {progression.winStreak >= 2 && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-400/40 text-xs font-extrabold text-emerald-300 shrink-0 tabular-nums">
                  Série ×{progression.winStreak} (+{streakBonus}%)
                </span>
              )}
            </div>

            {/* Position, Coffres & Énergie */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[#2a0712] border border-amber-400/25">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-200/75 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  Lieu actuel
                </div>
                <div className="text-xs font-extrabold text-amber-100 leading-snug">{currentRoom}</div>
              </div>

              <div className="p-3 rounded-xl bg-[#2a0712] border border-amber-400/25">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-200/75 mb-1">
                  <Gem className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  Coffres secrets
                </div>
                <div className="text-base font-extrabold tabular-nums text-amber-200">
                  {openedChestsCount} / {totalChestsCount}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#2a0712] border border-amber-400/25">
              <div className="flex items-center justify-between text-xs font-bold text-amber-200/85 mb-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  Énergie / Sprint
                </span>
                <span className="tabular-nums text-emerald-300">{Math.round(movementHud.stamina)}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#120408] overflow-hidden">
                <div className="h-full bg-emerald-400 transition-all" style={{ width: `${movementHud.stamina}%` }} />
              </div>
            </div>

            {/* Cadeau quotidien / Bonus de secours */}
            {dailyReady && (
              <button
                type="button"
                onClick={onClaimDailyGift}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold bg-emerald-400 text-[#052e16] hover:bg-emerald-300 cursor-pointer flex items-center justify-center gap-2"
              >
                <Gift className="w-4 h-4" />
                Réclamer votre Cadeau du Palais !
              </button>
            )}

            {candies <= 0 && (
              <button
                type="button"
                onClick={onRescueCandies}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Bonus de secours (+{RESCUE_CANDIES} bonbons)
              </button>
            )}

            {/* Raccourci Défis */}
            {claimableQuestsCount > 0 && (
              <button
                type="button"
                onClick={() => onSwitchPanel('passport')}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold bg-[#3a0f1f] border border-emerald-400/60 text-emerald-200 hover:bg-[#4c1429] cursor-pointer flex items-center justify-center gap-2"
              >
                <Award className="w-4 h-4 text-emerald-300" />
                {claimableQuestsCount} défi(s) prêt(s) à réclamer
              </button>
            )}

            {/* Guide rapide des activités */}
            <div className="p-3 rounded-xl bg-[#1b050b] border border-amber-400/20 text-[11px] text-rose-100/80 space-y-1">
              <div className="text-[10px] uppercase tracking-wider font-extrabold text-amber-300 mb-1">
                Activités de Candy City
              </div>
              <p>• <strong>Mont Bonbon (Ski)</strong> : Sautez des tremplins et réalisez Backflips, 360° & Candy Grabs.</p>
              <p>• <strong>Candy Express</strong> : Montez à bord du train ou choisissez une des 5 gares.</p>
              <p>• <strong>Patinoire & Marché</strong> : Glissez sur la glace de Noël à l’Ouest.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onToggleMute}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-[#340a16] hover:bg-[#490f20] text-amber-100 border border-amber-400/35 flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                Effets sonores & musique
              </span>
              <span className={`text-xs font-extrabold ${muted ? 'text-rose-300' : 'text-emerald-300'}`}>
                {muted ? 'Coupé' : 'Actif'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onPause();
              }}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-[#340a16] hover:bg-[#490f20] text-amber-100 border border-amber-400/35 flex items-center gap-2.5 cursor-pointer"
            >
              <Pause className="w-4 h-4 text-amber-300" />
              Mettre le jeu en Pause
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onResetRun();
              }}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-[#340a16] hover:bg-[#490f20] text-amber-100 border border-amber-400/35 flex items-center gap-2.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-amber-300" />
              Recommencer la partie
            </button>

            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-[#290710] hover:bg-[#3f0c1a] text-rose-200 border border-rose-400/35 flex items-center gap-2.5 cursor-pointer"
            >
              <Home className="w-4 h-4 text-rose-300" />
              Retourner à l’écran titre
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
